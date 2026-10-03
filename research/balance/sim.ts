// Throwaway pacing simulation (research only). Uses the real src/game logic and src/content numbers.
// Run: node research/balance/sim.ts [--sessions 5] [--min 5] [--tap 1] [--days 60] [--patient 2]
import { readFileSync } from 'node:fs';
import { bulkCost, incomeOf, milestoneMult, newState, offlineGain, totalIncome, unitCost, MILESTONES, type Config, type Producer, type State } from '../../src/game/economy.ts';
import { autoHarvest, buyPlot, cropRate, MAX_PLOTS, plant, plotCost, plotsRate, tapHarvest, isRipe, type Crop } from '../../src/game/crops.ts';
import { addXp, levelOf, plotCap, recordHarvest, unlockLevel, type Unlocks } from '../../src/game/progress.ts';
import { claimGoal, ensureGoals, statValue, tickGoals, type GoalTpl } from '../../src/game/goals.ts';
import { hatch, startEgg, canPair, ownedKey, type BreedCfg } from '../../src/game/breeding.ts';
import { buySkill, skillEffects, type Skill } from '../../src/game/skills.ts';
import { claimDaily, dayKey } from '../../src/game/daily.ts';
import { checkAchievements, type Achievement } from '../../src/game/achievements.ts';
import { syncOwned, XP_PER_DISCOVERY, type Species } from '../../src/game/book.ts';
import { XP_PER_STICKER } from '../../src/game/achievements.ts';

const J = (f: string) => JSON.parse(readFileSync(new URL('../../src/content/' + f, import.meta.url), 'utf8'));
const config: Config = J('game.json'), producers: Producer[] = J('producers.json'), crops: Crop[] = J('crops.json'), unlocks: Unlocks = J('levels.json');
const tpls: GoalTpl[] = J('goals.json'), species: Species[] = J('creatures.json'), breedCfg: BreedCfg = J('breeding.json'), skillDefs: Skill[] = J('skills.json'), achDefs: Achievement[] = J('achievements.json');

const arg = (k: string, d: number) => { const i = process.argv.indexOf('--' + k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const SESSIONS = arg('sessions', 5), SESSION_MIN = arg('min', 5), TAP = arg('tap', 1) === 1, DAYS = arg('days', 60), PATIENCE = arg('patient', 2), BREED = arg('breed', 1) === 1;
const PATTERN: Record<number, number[]> = { 1: [19], 2: [8, 20], 3: [8, 13, 20], 4: [8, 12, 17, 21], 5: [7.5, 10.5, 13, 17.5, 21], 8: [7, 9, 11, 13, 15, 17, 19, 21] };
const HOURS = PATTERN[SESSIONS];
const ALLGOALS = arg('allgoals', 0) === 1; // what-if: a player who also does the goals this bot cannot (watch the night from 20:00, replant every 10 s)
const INCX = arg('incx', 1), XPX = arg('xpx', 1); // what-if: divide every income by INCX (same as multiplying every price), multiply crop xp by XPX
for (const c of crops) { c.yield /= INCX; c.xp *= XPX; }
for (const p of producers) p.baseIncome /= INCX;
const H = 3600_000;

let rs = 12345; const rand = () => (rs = (rs * 1664525 + 1013904223) >>> 0) / 4294967296;
const state: State = newState(producers, config, 0);
state.t = HOURS[0] * H;
let play = 0, onlineGain = 0, offlineGainTot = 0, lastDay = '';
const events: { name: string; wallH: number; playMin: number }[] = [];
const seen = new Set<string>();
const xpBy = { goal: 0, crop: 0, plot: 0, buy: 0 }, xpShares: string[] = []; // where the XP came from, printed at L10 and L15
const log = (name: string, now: number) => { if (seen.has(name)) return; seen.add(name); if (name === 'level 10' || name === 'level 15') xpShares.push(`${name}: goals ${(100 * xpBy.goal / state.xp).toFixed(0)}% crops ${(100 * xpBy.crop / state.xp).toFixed(0)}% plots ${(100 * xpBy.plot / state.xp).toFixed(0)}% buys ${(100 * xpBy.buy / state.xp).toFixed(0)}% other ${(100 * (state.xp - xpBy.goal - xpBy.crop - xpBy.plot - xpBy.buy) / state.xp).toFixed(0)}% claimed ${state.stats.goalsClaimed}`); events.push({ name, wallH: (now - HOURS[0] * H) / H, playMin: play / 60 }); };
const fx = () => skillEffects(state, skillDefs);
const lvl = () => levelOf(state.xp).level;
const rate = () => totalIncome(producers, state) * fx().creatureIncome + plotsRate(crops, state, fx().mods);
let dayNo = 0;
const xp = (n: number, now: number) => { const before = lvl(); addXp(state, n); for (let l = before + 1; l <= lvl(); l++) log('level ' + l, now); };

function advance(now: number) {
  const dt = now - state.t; if (dt < 0) { state.t = now; return; }
  const offline = dt > 5000, e = fx();
  const cfg = offline ? { ...config, offlineCapHours: config.offlineCapHours + e.offlineCapBonus } : { ...config, offlineEfficiency: 1 };
  const income = totalIncome(producers, state) * e.creatureIncome;
  let gain = offline ? offlineGain(income, dt, cfg) : (income * dt) / 1000;
  for (const p of state.plots) {
    const c = crops.find((x) => x.id === p.crop); if (!c) continue;
    const h = autoHarvest(p, c, now, cfg, e.mods); gain += h.coins;
    if (h.cycles > 0) { const b = lvl(); xpBy.crop += c.xp * h.cycles; recordHarvest(state, c, h.cycles, false); for (let l = b + 1; l <= lvl(); l++) log('level ' + l, now); }
  }
  state.coins += gain; state.lifetime += gain; state.t = now;
  if (offline) offlineGainTot += gain; else onlineGain += gain;
}

// Goal chores, same rules as scripts/pacing-test.ts: keep one fruit (flower) plot while that goal is open, swap a crop every 10 s for plant_crops, watch the night.
const nightFactor = (h: number) => (h < 5 || h >= 20.5 ? 1 : h < 7 ? 1 - (h - 5) / 2 : h < 18 ? 0 : (h - 18) / 2.5);
const openGoal = (id: string) => state.goals.some((g) => g.tpl === id && !g.done);
const GOAL_KINDS = ['fruit', 'flower'];
const kindCount = (k: string) => state.plots.filter((pl) => crops.find((x) => x.id === pl.crop)?.kind === k).length;
function worstPlot() {
  const m = fx().mods; let worst = -1, wr = Infinity;
  state.plots.forEach((pl, i) => { const c = crops.find((x) => x.id === pl.crop); if (c && GOAL_KINDS.includes(c.kind) && kindCount(c.kind) === 1 && openGoal('harvest_' + c.kind)) return; const r = c ? cropRate(c, m) : 0; if (r < wr) { wr = r; worst = i; } });
  return { worst, wr };
}
function plantBest(i: number, now: number, ok: (c: Crop) => boolean) {
  if (i < 0) return;
  const L = lvl(), m = fx().mods;
  const c = crops.filter((x) => L >= unlockLevel(unlocks.crops, x.id) && x.id !== state.plots[i].crop && x.seedCost <= state.coins && ok(x)).sort((a, b) => cropRate(b, m) - cropRate(a, m))[0];
  if (c) plant(state, crops, i, c.id, now);
}
function chores(now: number) {
  if (nightFactor((now / H) % 24) > 0.65 && statValue(state, 'creaturesTotal') > 0) state.stats.sleepSeconds++;
  if (worstPlot().worst < 0) return;
  for (const k of GOAL_KINDS) if (openGoal('harvest_' + k) && kindCount(k) === 0) plantBest(worstPlot().worst, now, (c) => c.kind === k);
  if (openGoal('plant_crops') && Math.floor(now / 1000) % 10 === 0) plantBest(worstPlot().worst, now, () => true);
}

type Cand = { cost: number; delta: number; run: () => void; tag: string };
function candidates(now: number): Cand[] {
  const out: Cand[] = [], L = lvl(), e = fx(), m = e.mods;
  const crit = (id: string) => L >= unlockLevel(unlocks.crops, id);
  const open = crops.filter((c) => crit(c.id));
  const n = state.plots.length;
  if (n < Math.min(MAX_PLOTS, plotCap(unlocks, L))) for (const c of open) out.push({ tag: 'plot+' + c.id, cost: plotCost(n) + c.seedCost, delta: cropRate(c, m), run: () => { buyPlot(state, now, plotCap(unlocks, L)); xpBy.plot += 10 * state.plots.length; xp(10 * state.plots.length, now); state.stats.plotsBought; plant(state, crops, state.plots.length - 1, c.id, now); log('plot ' + state.plots.length, now); } });
  const { worst, wr } = worstPlot();
  if (worst >= 0) for (const c of open) { const d = cropRate(c, m) - wr; if (d > 0) out.push({ tag: 'crop ' + c.id, cost: c.seedCost, delta: d, run: () => { plant(state, crops, worst, c.id, now); log('first ' + c.id, now); } }); }
  for (const p of producers) {
    if (p.bred || L < unlockLevel(unlocks.producers, p.id)) continue;
    const o = state.owned[p.id] ?? 0, next = MILESTONES.find((x) => x > o);
    const ks = [1]; if (next && next - o > 1 && next - o <= 40) ks.push(next - o);
    for (const k of ks) out.push({ tag: p.id + 'x' + k, cost: bulkCost(p, o, k), delta: (incomeOf(p, o + k) - incomeOf(p, o)) * e.creatureIncome, run: () => { state.coins -= bulkCost(p, o, k); state.owned[p.id] = o + k; state.stats.creaturesBought += k; xpBy.buy += 2 * k; xp(2 * k, now); log('buy ' + p.id, now); } });
  }
  return out;
}
function shop(now: number) {
  for (let guard = 0; guard < 60; guard++) {
    const cs = candidates(now).filter((c) => c.delta > 0); if (!cs.length) return;
    const best = cs.reduce((a, b) => (a.cost / a.delta < b.cost / b.delta ? a : b));
    const aff = cs.filter((c) => c.cost <= state.coins && (c.cost / c.delta <= (best.cost / best.delta) * PATIENCE || c.cost <= state.coins * 0.1));
    if (!aff.length) return;
    const pick = aff.reduce((a, b) => (a.cost / a.delta < b.cost / b.delta ? a : b));
    pick.run();
  }
}
const SKILL_ORDER = ['warm_hearts', 'green_thumb', 'quick_roots', 'long_naps', 'gentle_touch', 'good_plans', 'patient_hands', 'daily_cheer'];
function act(now: number, first: boolean) {
  const L = lvl(), e = fx();
  for (const id of syncOwned(state, species, now)) { xp(XP_PER_DISCOVERY, now); log('discover ' + id, now); }
  for (const a of checkAchievements(state, achDefs, species.length, now)) { xp(XP_PER_STICKER, now); log('sticker ' + a.id, now); }
  if (TAP) state.plots.forEach((p) => { const c = crops.find((x) => x.id === p.crop); if (c && isRipe(p, c, now, e.mods)) { const g = tapHarvest(p, c, now, e.mods); state.coins += g; state.lifetime += g; const b = lvl(); xpBy.crop += c.xp; recordHarvest(state, c, 1, true); for (let l = b + 1; l <= lvl(); l++) log('level ' + l, now); } });
  if (first && claimDaily(state, rate(), dayKey(new Date(now)), e.daily)) log('daily d' + dayNo, now);
  if (ALLGOALS) { if ((now / H) % 24 >= 20) state.stats.sleepSeconds++; if (Math.floor(now / 1000) % 10 === 0) state.stats.planted++; }
  ensureGoals(state, tpls, rate()); if (!ALLGOALS) chores(now); tickGoals(state, tpls);
  state.goals.forEach((g, i) => { if (g.done) { const b = lvl(), r = claimGoal(state, tpls, i, rate(), e.goalReward); if (r) { xpBy.goal += r.xp; for (let l = b + 1; l <= lvl(); l++) log('level ' + l, now); log('goals claimed ' + state.stats.goalsClaimed, now); } } });
  if (L >= unlocks.features.skills) for (const id of SKILL_ORDER) while (buySkill(state, skillDefs, id)) log('skill ' + id, now);
  if (BREED && L >= unlocks.features.breeding) {
    for (let i = state.eggs.length - 1; i >= 0; i--) { const r = hatch(state, species, i, now); if (r) { log('hatch ' + r.child, now); if (r.isNew) xp(XP_PER_DISCOVERY, now); } }
    if (state.eggs.length < e.barnSlots) {
      const inc = (id: string) => producers.find((p) => p.id === (species.find((s) => s.id === id)?.producer ?? id))?.baseIncome ?? 0;
      const ok = breedCfg.recipes.filter((r) => canPair(state, species, r.a, r.b)).sort((a, b) => Number(!(a.child in state.discovered)) === Number(!(b.child in state.discovered)) ? inc(b.child) - inc(a.child) : Number(!(b.child in state.discovered)) - Number(!(a.child in state.discovered)));
      if (ok[0]) { startEgg(state, breedCfg, species, ok[0].a, ok[0].b, now, rand, { slots: e.barnSlots, hatch: e.hatch }); log('first egg', now); }
    }
  }
  shop(now);
  if (L >= unlocks.features.retire && state.lifetime >= 5e6) log('retire eligible', now);
}

const rows: string[] = [];
const snap = (label: string) => {
  const part = (bred: boolean) => producers.filter((p) => !!p.bred === bred).reduce((a, p) => a + incomeOf(p, state.owned[p.id] ?? 0), 0) * fx().creatureIncome; const mix = 'crops ' + plotsRate(crops, state, fx().mods).toExponential(1) + ' bought ' + part(false).toExponential(1) + ' bred ' + part(true).toExponential(1);
  const own = producers.map((p) => (state.owned[p.id] ?? 0)).join('/');
  rows.push(`${label.padEnd(8)} L${String(lvl()).padEnd(3)} plots ${String(state.plots.length).padEnd(2)} coins ${state.coins.toExponential(2).padEnd(9)} life ${state.lifetime.toExponential(2).padEnd(9)} rate ${rate().toExponential(2).padEnd(9)}/s own ${own} | ${mix} | rep ${state.rep} xp ${state.xp.toExponential(2)} goals ${state.stats.goalsClaimed}`);
};
const MARKS = new Set([0, 1, 2, 6, 13, 29, 59, 119, 364]);
for (dayNo = 0; dayNo < DAYS; dayNo++) {
  HOURS.forEach((h, si) => {
    if (dayNo === 0 && si === 0) { /* start */ } else advance(dayNo * 24 * H + h * H);
    const start = dayNo * 24 * H + h * H; state.t = Math.max(state.t, start);
    for (let s = 0; s < SESSION_MIN * 60; s++) { const now = start + s * 1000; if (s > 0) advance(now); act(now, s === 0 && si === 0); play++; }
  });
  if (MARKS.has(dayNo)) snap('end d' + (dayNo + 1));
  if (dayNo === 0) snap('day1');
}
console.log(`profile: ${SESSIONS} sessions/day x ${SESSION_MIN} min, tap=${TAP}, patience=${PATIENCE}, ${DAYS} days`);
console.log(rows.join('\n'));
console.log(`earned online ${onlineGain.toExponential(2)}  offline ${offlineGainTot.toExponential(2)}  (offline share ${(100 * offlineGainTot / (onlineGain + offlineGainTot)).toFixed(1)}%)`);
const KEY = /^(level (2|3|4|5|6|7|8|9|10|12|15|20|25|30|35|40|45|50)$|plot (1|4|8|12)$|first |buy |discover|hatch |retire|skill (warm|green))/;
const keep = events.filter((e) => KEY.test(e.name));
console.log(keep.map((e) => `${e.name}: ${e.wallH.toFixed(2)}h wall, ${e.playMin.toFixed(1)}min play`).join('\n'));
console.log('xp share', xpShares.join(' | '), '| open goals at end', state.goals.map((g) => g.tpl).join(','));
console.log('skills', JSON.stringify(state.skills), 'rep left', state.rep, 'goals claimed', state.stats.goalsClaimed, 'stickers', Object.keys(state.achieved).length);
const per = producers.map((p) => p.id + ':' + (incomeOf(p, state.owned[p.id] ?? 0) * fx().creatureIncome).toExponential(1)).join(' ');
console.log('income by producer', per);
