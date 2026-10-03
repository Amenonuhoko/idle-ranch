// M003 pacing check. Plays the real src/game logic on the src/content numbers and judges it against src/content/pacing.json.
// Run: node scripts/pacing-test.ts   (node strips the types; seeded, deterministic). Exit 1 on any failed check.
import { readFileSync } from 'node:fs';
import { incomeOf, bulkCost, newState, offlineGain, totalIncome, MILESTONES, type Config, type Producer, type State } from '../src/game/economy.ts';
import { autoHarvest, buyPlot, cropRate, MAX_PLOTS, plant, plotCost, plotsRate, tapHarvest, isRipe, type Crop } from '../src/game/crops.ts';
import { addXp, levelOf, plotCap, recordHarvest, unlockLevel, xpForLevel, type Unlocks } from '../src/game/progress.ts';
import { claimGoal, ensureGoals, newGoal, statValue, targetFor, tickGoals, type GoalTpl } from '../src/game/goals.ts';
import { hatch, startEgg, canPair, type BreedCfg } from '../src/game/breeding.ts';
import { buySkill, skillEffects, type Skill } from '../src/game/skills.ts';
import { claimDaily, dayKey } from '../src/game/daily.ts';
import { checkAchievements, XP_PER_STICKER, type Achievement } from '../src/game/achievements.ts';
import { syncOwned, XP_PER_DISCOVERY, type Species } from '../src/game/book.ts';

const J = (f: string) => JSON.parse(readFileSync(new URL('../src/content/' + f, import.meta.url), 'utf8'));
const config: Config = J('game.json'), producers: Producer[] = J('producers.json'), crops: Crop[] = J('crops.json'), unlocks: Unlocks = J('levels.json');
const tpls: GoalTpl[] = J('goals.json'), species: Species[] = J('creatures.json'), breedCfg: BreedCfg = J('breeding.json'), skillDefs: Skill[] = J('skills.json'), achDefs: Achievement[] = J('achievements.json');
type Profile = { hours: number[]; minutes: number; days: number; stopAtLevel?: number };
type Target = { id: string; kind: string; at: string | number; minHours: number; maxHours: number; profile: string };
const pacing: { profiles: Record<string, Profile>; targets: Target[]; invariants: Record<string, number> } = J('pacing.json');
const inv = pacing.invariants;
const H = 3600_000, PATIENCE = 2;
const SKILL_ORDER = ['warm_hearts', 'green_thumb', 'quick_roots', 'long_naps', 'gentle_touch', 'good_plans', 'patient_hands', 'daily_cheer'];
// A "new thing" for criterion 3: first sight of a subject (unlock, crop planted, creature in the Book, egg of a species). Same subject counts once.
const NEW_KINDS = new Set(['unlock', 'crop', 'species', 'egg']);
// ponytail: copy of nightFactor in src/main.ts (not exported); the app counts sleepSeconds while night > 0.65 and a creature sleeps.
const nightFactor = (h: number) => (h < 5 || h >= 20.5 ? 1 : h < 7 ? 1 - (h - 5) / 2 : h < 18 ? 0 : (h - 18) / 2.5);
const subjectOfProducer = (pid: string) => species.find((s) => s.producer === pid)?.id ?? pid;

type Ev = { key: string; h: number; play: number };
function simulate(p: Profile) {
  const HOURS = p.hours;
  let rs = 12345; const rand = () => (rs = (rs * 1664525 + 1013904223) >>> 0) / 4294967296;
  const state: State = newState(producers, config, 0);
  state.t = HOURS[0] * H;
  let play = 0, shown = 1, bredShare = NaN, goals7 = NaN, goals30 = NaN;
  const events = new Map<string, Ev>(), newThings: Ev[] = [], subjects = new Set<string>();
  // goal life spans for check 6: opened/closed in wall hours, like Ev.h
  const born = new Map<object, number>(), spans: { tpl: string; target: number; open: number; close: number }[] = [];
  const wallH = (now: number) => (now - HOURS[0] * H) / H;
  const log = (key: string, now: number, subject?: string) => {
    if (events.has(key)) return;
    const e = { key, h: (now - HOURS[0] * H) / H, play: play / 60 };
    events.set(key, e);
    const kind = key.split(' ')[0];
    if (NEW_KINDS.has(kind) && key !== 'egg first') { const s = subject ?? key.slice(kind.length + 1); if (!subjects.has(s)) { subjects.add(s); newThings.push(e); } }
  };
  const fx = () => skillEffects(state, skillDefs);
  const lvl = () => levelOf(state.xp).level;
  const rate = () => totalIncome(producers, state) * fx().creatureIncome + plotsRate(crops, state, fx().mods);
  const unlockAt = (L: number, now: number) => {
    for (const [id, l] of Object.entries(unlocks.crops)) if (l === L) log('unlock ' + id, now);
    for (const [id, l] of Object.entries(unlocks.producers)) if (l === L) log('unlock ' + id, now, subjectOfProducer(id));
    for (const [id, l] of Object.entries(unlocks.features)) if (l === L) log('unlock ' + id, now);
  };
  const levels = (now: number) => { for (; shown < lvl(); ) { shown++; log('level ' + shown, now); unlockAt(shown, now); } };
  unlockAt(1, HOURS[0] * H);
  for (const [id, n] of Object.entries(state.owned)) if (n > 0) log('species ' + subjectOfProducer(id), HOURS[0] * H);

  // ponytail: copies `advance` from src/main.ts (via research/balance/sim.ts) and can drift from it; upgrade = move advance, the buy policy and the per-step actions into src/game/ so the app and this test share one.
  function advance(now: number) {
    const dt = now - state.t; if (dt < 0) { state.t = now; return; }
    const offline = dt > 5000, e = fx();
    const cfg = offline ? { ...config, offlineCapHours: config.offlineCapHours + e.offlineCapBonus } : { ...config, offlineEfficiency: 1 };
    const income = totalIncome(producers, state) * e.creatureIncome;
    let gain = offline ? offlineGain(income, dt, cfg) : (income * dt) / 1000;
    for (const pl of state.plots) {
      const c = crops.find((x) => x.id === pl.crop); if (!c) continue;
      const h = autoHarvest(pl, c, now, cfg, e.mods); gain += h.coins;
      if (h.cycles > 0) recordHarvest(state, c, h.cycles, false);
    }
    state.coins += gain; state.lifetime += gain; state.t = now;
    levels(now);
  }

  // The bot does its goals like a casual player in a 5-minute visit: keeps one fruit (flower) plot while a fruit (flower) goal is open,
  // swaps a crop every 10 s while a planting goal is open, and watches the creatures sleep when the visit falls at night.
  const openGoal = (id: string) => state.goals.some((g) => g.tpl === id && !g.done);
  const cropAt = (i: number) => crops.find((x) => x.id === state.plots[i].crop);
  const GOAL_KINDS = ['fruit', 'flower'];
  const kindCount = (k: string) => state.plots.filter((pl) => crops.find((x) => x.id === pl.crop)?.kind === k).length;
  function worstPlot() {
    const m = fx().mods;
    let worst = -1, wr = Infinity;
    state.plots.forEach((_, i) => { const c = cropAt(i); if (c && GOAL_KINDS.includes(c.kind) && kindCount(c.kind) === 1 && openGoal('harvest_' + c.kind)) return; const r = c ? cropRate(c, m) : 0; if (r < wr) { wr = r; worst = i; } });
    return { worst, wr };
  }
  function plantBest(i: number, now: number, ok: (c: Crop) => boolean) {
    if (i < 0) return;
    const L = lvl(), m = fx().mods;
    const c = crops.filter((x) => L >= unlockLevel(unlocks.crops, x.id) && x.id !== state.plots[i].crop && x.seedCost <= state.coins && ok(x)).sort((a, b) => cropRate(b, m) - cropRate(a, m))[0];
    if (c && plant(state, crops, i, c.id, now)) log('crop ' + c.id, now);
  }
  function chores(now: number) {
    if (nightFactor((now / H) % 24) > 0.65 && statValue(state, 'creaturesTotal') > 0) state.stats.sleepSeconds++;
    if (worstPlot().worst < 0) return;
    for (const k of GOAL_KINDS) if (openGoal('harvest_' + k) && kindCount(k) === 0) plantBest(worstPlot().worst, now, (c) => c.kind === k);
    if (openGoal('plant_crops') && Math.floor(now / 1000) % 10 === 0) plantBest(worstPlot().worst, now, () => true);
  }

  type Cand = { cost: number; delta: number; run: () => void };
  function candidates(now: number): Cand[] {
    const out: Cand[] = [], L = lvl(), m = fx().mods, ci = fx().creatureIncome;
    const open = crops.filter((c) => L >= unlockLevel(unlocks.crops, c.id));
    const n = state.plots.length;
    if (n < Math.min(MAX_PLOTS, plotCap(unlocks, L))) for (const c of open) out.push({ cost: plotCost(n) + c.seedCost, delta: cropRate(c, m), run: () => { buyPlot(state, now, plotCap(unlocks, L)); addXp(state, 10 * state.plots.length); plant(state, crops, state.plots.length - 1, c.id, now); log('plot ' + state.plots.length, now); log('crop ' + c.id, now); } });
    const { worst, wr } = worstPlot();
    if (worst >= 0) for (const c of open) { const d = cropRate(c, m) - wr; if (d > 0) out.push({ cost: c.seedCost, delta: d, run: () => { plant(state, crops, worst, c.id, now); log('crop ' + c.id, now); } }); }
    for (const pr of producers) {
      if (pr.bred || L < unlockLevel(unlocks.producers, pr.id)) continue;
      const o = state.owned[pr.id] ?? 0, next = MILESTONES.find((x) => x > o);
      const ks = [1]; if (next && next - o > 1 && next - o <= 40) ks.push(next - o);
      for (const k of ks) out.push({ cost: bulkCost(pr, o, k), delta: (incomeOf(pr, o + k) - incomeOf(pr, o)) * ci, run: () => { state.coins -= bulkCost(pr, o, k); state.owned[pr.id] = o + k; state.stats.creaturesBought += k; addXp(state, 2 * k); log('producer ' + pr.id, now); } });
    }
    return out;
  }
  function shop(now: number) {
    for (let guard = 0; guard < 60; guard++) {
      const cs = candidates(now).filter((c) => c.delta > 0); if (!cs.length) return;
      const best = cs.reduce((a, b) => (a.cost / a.delta < b.cost / b.delta ? a : b));
      const aff = cs.filter((c) => c.cost <= state.coins && (c.cost / c.delta <= (best.cost / best.delta) * PATIENCE || c.cost <= state.coins * 0.1));
      if (!aff.length) return;
      aff.reduce((a, b) => (a.cost / a.delta < b.cost / b.delta ? a : b)).run();
    }
  }
  function act(now: number, first: boolean) {
    const L = lvl(), e = fx();
    for (const id of syncOwned(state, species, now)) { addXp(state, XP_PER_DISCOVERY); log('species ' + id, now); }
    for (const _ of checkAchievements(state, achDefs, species.length, now)) addXp(state, XP_PER_STICKER);
    state.plots.forEach((pl) => { const c = crops.find((x) => x.id === pl.crop); if (c && isRipe(pl, c, now, e.mods)) { const g = tapHarvest(pl, c, now, e.mods); state.coins += g; state.lifetime += g; recordHarvest(state, c, 1, true); } });
    if (first) claimDaily(state, rate(), dayKey(new Date(now)), e.daily);
    ensureGoals(state, tpls, rate()); chores(now); tickGoals(state, tpls);
    state.goals.forEach((g, i) => { if (g.done) { spans.push({ tpl: g.tpl, target: g.target, open: born.get(g)!, close: wallH(now) }); claimGoal(state, tpls, i, rate(), e.goalReward); } });
    for (const g of state.goals) if (!born.has(g)) born.set(g, wallH(now));
    if (L >= unlocks.features.skills) for (const id of SKILL_ORDER) while (buySkill(state, skillDefs, id));
    if (L >= unlocks.features.breeding) {
      for (let i = state.eggs.length - 1; i >= 0; i--) { const r = hatch(state, species, i, now); if (r) { log('species ' + r.child, now); if (r.isNew) addXp(state, XP_PER_DISCOVERY); } }
      if (state.eggs.length < e.barnSlots) {
        const inc = (id: string) => producers.find((x) => x.id === (species.find((s) => s.id === id)?.producer ?? id))?.baseIncome ?? 0;
        const isNew = (id: string) => Number(!(id in state.discovered));
        const ok = breedCfg.recipes.filter((r) => canPair(state, species, r.a, r.b)).sort((a, b) => isNew(a.child) === isNew(b.child) ? inc(b.child) - inc(a.child) : isNew(b.child) - isNew(a.child));
        if (ok[0]) { const egg = startEgg(state, breedCfg, species, ok[0].a, ok[0].b, now, rand, { slots: e.barnSlots, hatch: e.hatch }); if (egg) { log('egg first', now); log('egg ' + egg.child, now); } }
      }
    }
    shop(now);
    levels(now);
  }

  outer: for (let day = 0; day < p.days; day++) {
    for (let si = 0; si < HOURS.length; si++) {
      const start = day * 24 * H + HOURS[si] * H;
      if (day > 0 || si > 0) advance(start);
      state.t = Math.max(state.t, start);
      for (let s = 0; s < p.minutes * 60; s++) { const now = start + s * 1000; if (s > 0) advance(now); act(now, s === 0 && si === 0); play++; }
      if (p.stopAtLevel && lvl() >= p.stopAtLevel) break outer;
    }
    if (day === 6) goals7 = state.stats.goalsClaimed;
    if (day === 29) goals30 = state.stats.goalsClaimed;
    if (day === inv.bredShareDay - 1) {
      const bred = producers.filter((x) => x.bred).reduce((a, x) => a + incomeOf(x, state.owned[x.id] ?? 0), 0) * fx().creatureIncome;
      bredShare = bred / rate();
    }
  }
  for (const g of state.goals) spans.push({ tpl: g.tpl, target: g.target, open: born.get(g)!, close: wallH(state.t) });
  return { spans, events, newThings, bredShare, goals7, goals30, endH: (p.days * 24 - HOURS[0]), lvl: lvl() };
}

const t0 = performance.now();
const casual = simulate(pacing.profiles.casual), light = simulate(pacing.profiles.light), keen = simulate(pacing.profiles.keen);
const runs: Record<string, ReturnType<typeof simulate>> = { casual, light, keen };
const fails: string[] = [], rows: string[][] = [];
const fmtH = (h: number | undefined) => (h === undefined ? 'never' : h < 1 ? (h * 60).toFixed(1) + 'm' : h.toFixed(1) + 'h');

// 2. target windows
for (const t of pacing.targets) {
  const e = runs[t.profile].events.get(t.kind + ' ' + t.at), ok = !!e && e.h >= t.minHours && e.h <= t.maxHours;
  rows.push([`${t.id} (${t.profile})`, fmtH(e?.h), e ? e.play.toFixed(1) + ' min' : '-', `${t.minHours} to ${t.maxHours} h`, ok ? 'ok' : 'FAIL']);
  if (!ok) fails.push(`${t.id}: ${fmtH(e?.h)} wall, window ${t.minHours} to ${t.maxHours} h`);
}
// goals claimed (casual), information only: D045 makes goals the main XP source
rows.push(['goals claimed casual day 7 / 30', `${casual.goals7} / ${casual.goals30}`, '', '', 'info']);
// 3a. longest gap between new things until L<gapUntilLevel> (or the end of the run if never reached)
{
  const end = casual.events.get('level ' + inv.gapUntilLevel)?.h ?? casual.endH;
  const pts = [0, ...casual.newThings.map((e) => e.h).filter((h) => h <= end), end].sort((a, b) => a - b);
  let gap = 0, at = 0; for (let i = 1; i < pts.length; i++) if (pts[i] - pts[i - 1] > gap) { gap = pts[i] - pts[i - 1]; at = pts[i - 1]; }
  const ok = gap <= inv.maxGapHours;
  rows.push([`longest gap to L${inv.gapUntilLevel}`, fmtH(gap), `from ${fmtH(at)}`, `<= ${inv.maxGapHours} h`, ok ? 'ok' : 'FAIL']);
  if (!ok) fails.push(`gap between new things: ${gap.toFixed(1)} h starting at ${fmtH(at)}, limit ${inv.maxGapHours} h`);
}
// 3b. bursts: new things inside any window of play minutes, after the first minutes of play
{
  const late = casual.newThings.filter((e) => e.play >= inv.burstAfterPlayMin).sort((a, b) => a.play - b.play);
  let most = 0, at = 0; for (let i = 0; i < late.length; i++) { let j = i; while (j < late.length && late[j].play - late[i].play < inv.burstWindowPlayMin) j++; if (j - i > most) { most = j - i; at = late[i].play; } }
  const ok = most <= inv.burstMax;
  rows.push([`most new things in ${inv.burstWindowPlayMin} min play`, String(most), `at ${at.toFixed(1)} min play`, `<= ${inv.burstMax}`, ok ? 'ok' : 'FAIL']);
  if (!ok) fails.push(`burst: ${most} new things within ${inv.burstWindowPlayMin} min of play from ${at.toFixed(1)} min play, limit ${inv.burstMax}`);
}
// 3c. bred share of income at day N
{
  const ok = casual.bredShare <= inv.bredShareMax;
  rows.push([`bred share of income day ${inv.bredShareDay}`, (100 * casual.bredShare).toFixed(1) + '%', '', `<= ${100 * inv.bredShareMax}%`, ok ? 'ok' : 'FAIL']);
  if (!ok) fails.push(`bred share day ${inv.bredShareDay}: ${(100 * casual.bredShare).toFixed(1)}%, limit ${100 * inv.bredShareMax}%`);
}
// 4. light vs keen
{
  const k = 'level ' + inv.lightVsKeenLevel, l = light.events.get(k)?.h, kn = keen.events.get(k)?.h;
  const ratio = l !== undefined && kn !== undefined ? l / Math.max(kn, 1 / 60) : Infinity, ok = ratio <= inv.lightVsKeenMax;
  rows.push([`L${inv.lightVsKeenLevel} light / keen`, ratio.toFixed(2) + 'x', `${fmtH(l)} / ${fmtH(kn)}`, `<= ${inv.lightVsKeenMax}x`, ok ? 'ok' : 'FAIL']);
  if (!ok) fails.push(`L${inv.lightVsKeenLevel} light ${fmtH(l)} vs keen ${fmtH(kn)}: ${ratio.toFixed(2)}x, limit ${inv.lightVsKeenMax}x`);
  // 4b. playing more is never slower: keen / light wall-clock to the level
  const r2 = l !== undefined && kn !== undefined ? kn / l : Infinity, ok2 = r2 <= inv.keenVsLightMax;
  rows.push([`L${inv.lightVsKeenLevel} keen / light`, r2.toFixed(2) + 'x', `${fmtH(kn)} / ${fmtH(l)}`, `<= ${inv.keenVsLightMax}x`, ok2 ? 'ok' : 'FAIL']);
  if (!ok2) fails.push(`L${inv.lightVsKeenLevel} keen ${fmtH(kn)} slower than light ${fmtH(l)}: ${r2.toFixed(2)}x, limit ${inv.keenVsLightMax}x`);
}
// 5. own_plots never asks for more plots than the cap: (a) the template, (b) what newGoal actually offers for every reachable plot count
{
  const t = tpls.find((x) => x.id === 'own_plots')!, others = tpls.filter((x) => x !== t).map((x) => x.id);
  const bad: string[] = [], badGoal: string[] = [];
  for (let L = 1; L <= 50; L++) {
    const cap = plotCap(unlocks, L, MAX_PLOTS);
    if (targetFor(t, L) > cap) bad.push(`L${L} asks ${targetFor(t, L)} cap ${cap}`);
    for (let n = 0; n <= cap; n++) {
      const s = newState(producers, config, 0); for (let l = 1; l < L; l++) s.xp += xpForLevel(l);
      s.plots = Array.from({ length: n }, () => ({ crop: null, plantedAt: 0 }));
      const g = newGoal(tpls, s, 1, others);
      if (g.tpl === t.id && g.target > cap) { badGoal.push(`L${L} with ${n} plots asks ${g.target} cap ${cap}`); break; }
    }
  }
  rows.push(['own_plots template <= cap L1-50', String(bad.length) + ' levels over', bad[0] ?? '', '0', bad.length ? 'FAIL' : 'ok']);
  rows.push(['own_plots offered goal <= cap', String(badGoal.length) + ' levels over', badGoal[0] ?? '', '0', badGoal.length ? 'FAIL' : 'ok']);
  if (bad.length) fails.push(`own_plots template over the plot cap at ${bad.length} levels, first: ${bad[0]}`);
  if (badGoal.length) fails.push(`own_plots offered goal over the plot cap at ${badGoal.length} levels, first: ${badGoal[0]}`);
}
// 6. after L15 no goal stays open longer than the limit (casual); hours count from max(opened, L15). Still-open goals count to the run end.
{
  const l15 = casual.events.get('level 15')?.h ?? Infinity, lim = inv.maxGoalOpenHoursAfterL15;
  const after = casual.spans.filter((s) => s.close > l15).map((s) => ({ ...s, hrs: s.close - Math.max(s.open, l15) }));
  const worst = after.reduce((a, b) => (b.hrs > a.hrs ? b : a), { tpl: '-', target: 0, open: 0, close: 0, hrs: 0 }), ok = worst.hrs <= lim;
  rows.push(['longest goal open after L15', fmtH(worst.hrs), `${worst.tpl} target ${worst.target}`, `<= ${lim} h`, ok ? 'ok' : 'FAIL']);
  if (!ok) fails.push(`goal ${worst.tpl} (target ${worst.target}) open ${worst.hrs.toFixed(1)} h after L15, limit ${lim} h`);
  // info: median open time per goal kind after L15
  const by = new Map<string, number[]>(); for (const s of after) by.set(s.tpl, [...(by.get(s.tpl) ?? []), s.hrs]);
  for (const [tpl, hs] of [...by].sort()) { hs.sort((a, b) => a - b); rows.push([`  median open after L15: ${tpl}`, fmtH(hs[hs.length >> 1]), `n=${hs.length}`, '', 'info']); }
}

const ms = performance.now() - t0;
const w = [0, 1, 2, 3].map((i) => Math.max(...rows.map((r) => r[i].length)));
console.log(rows.map((r) => r.slice(0, 4).map((c, i) => c.padEnd(w[i])).join(' | ') + ' | ' + r[4]).join('\n'));
console.log(`pacing-test ${ms.toFixed(0)} ms (casual L${casual.lvl} after ${pacing.profiles.casual.days} d)`);
if (ms > 3000) fails.push(`runtime ${ms.toFixed(0)} ms, limit 3000 ms`);
if (fails.length) { console.error('FAIL pacing:\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('OK pacing');
