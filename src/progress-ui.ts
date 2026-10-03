// Ranch level, goals, the Creature Book, stickers, the daily gift, the guided start and the little celebrations around them.
// Kept out of main.ts so the wiring there stays small: main calls the hooks (harvested, planted, ...) and `tick`, and routes sheet actions to `handle`.
import goalsJson from './content/goals.json';
import levelsJson from './content/levels.json';
import creaturesJson from './content/creatures.json';
import achievementsJson from './content/achievements.json';
import breedingJson from './content/breeding.json';
import skillsJson from './content/skills.json';
import { buySkill, rankOf, skillCost, skillEffects, type Skill } from './game/skills.ts';
import { partners, type BreedCfg } from './game/breeding.ts';
import { type Producer, type State } from './game/economy.ts';
import { type Crop } from './game/crops.ts';
import { ensureGoals, claimGoal, progressOf, textOf, tickGoals, type GoalTpl } from './game/goals.ts';
import { addXp, isUnlocked, levelOf, plotCap, recordHarvest, unlockLevel, type Unlocks } from './game/progress.ts';
import { syncOwned, XP_PER_DISCOVERY, type Species } from './game/book.ts';
import { checkAchievements, XP_PER_STICKER, type Achievement } from './game/achievements.ts';
import { claimDaily, dayKey, giftCoins, isDue, nextStreak, STREAK_CAP } from './game/daily.ts';
import { alreadyPlaying, currentStep, STEPS } from './game/tutorial.ts';
import { fmt } from './game/format.ts';
import { bookView, speciesView, stickersView, type BookCtx } from './ui/book.ts';
import type { Sheet } from './ui/sheet.ts';
import { audio } from './audio.ts';
import './ui/daily.css';

export const tpls = goalsJson as GoalTpl[];
export const unlocks = levelsJson as Unlocks;
export const species = creaturesJson as unknown as Species[];
export const achievementDefs = achievementsJson as Achievement[];
export const breedCfg = breedingJson as BreedCfg;
export const skillDefs = skillsJson as Skill[];

export interface ProgressDeps {
  root: HTMLElement;
  state: State;
  crops: Crop[];
  producers: Producer[];
  sheet: Sheet;
  rate: () => number;
  save: () => void;
  hud: () => void;
}

export function setupProgress(d: ProgressDeps) {
  const { root, state, sheet } = d;
  const $ = (id: string) => document.getElementById(id)!;
  const bookCtx: BookCtx = { state, species, achievements: achievementDefs, partners: (id) => partners(breedCfg, id) };

  // ---- toasts and the level-up fanfare ----
  const toasts = document.createElement('div');
  toasts.id = 'toasts';
  root.appendChild(toasts);
  const toast = (text: string) => {
    const el = document.createElement('div');
    el.textContent = text;
    toasts.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  };
  const buzz = (ms: number | number[]) => audio.haptic(ms);
  /** A burst of confetti from a point on screen (percent of the app size). */
  const confetti = (x = 50, y = 40, n = 30) => {
    const box = document.createElement('div');
    box.className = 'confetti';
    box.style.left = x + '%'; box.style.top = y + '%';
    const colors = ['#f4b6d2', '#ffd166', '#8fcf9a', '#9fc4f0', '#c7b5ee', '#f6a56b'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('i'), a = Math.random() * 6.28, r = 60 + Math.random() * 150;
      c.style.background = colors[i % colors.length];
      c.style.setProperty('--dx', Math.cos(a) * r + 'px');
      c.style.setProperty('--dy', Math.sin(a) * r - 40 + 'px');
      c.style.setProperty('--r', Math.round(Math.random() * 720 - 360) + 'deg');
      c.style.animationDelay = Math.random() * 120 + 'ms';
      box.appendChild(c);
    }
    root.appendChild(box);
    setTimeout(() => box.remove(), 1800);
  };

  const featureNames: Record<string, string> = { goals: 'Ranch goals', book: 'Creature Book', skills: 'Skill tree', breeding: 'Breeding', retire: 'Retirement' };
  const whatUnlocks = (level: number): string[] => {
    const names = [
      ...d.crops.filter((c) => unlocks.crops[c.id] === level).map((c) => c.name + ' seeds'),
      ...d.producers.filter((p) => unlocks.producers[p.id] === level).map((p) => p.name),
      ...Object.entries(unlocks.features).filter(([, l]) => l === level).map(([f]) => featureNames[f] ?? f),
    ];
    if (level > 1 && plotCap(unlocks, level) > plotCap(unlocks, level - 1)) names.push('One more plot');
    return names;
  };
  const fanfare = (level: number) => {
    const el = document.createElement('div');
    el.className = 'fanfare';
    const items = whatUnlocks(level);
    el.innerHTML = '<div class="spark"></div><b>Level ' + level + '!</b><span>+1 reputation</span>' + (items.length ? '<small>Unlocked: ' + items.join(', ') + '</small>' : '');
    root.appendChild(el);
    confetti(50, 36, 36);
    audio.sfx('levelup');
    buzz([30, 40, 60]);
    setTimeout(() => el.remove(), 2600);
  };
  const levelsGained = (n: number) => { if (n > 0) fanfare(levelOf(state.xp).level); };

  // ---- HUD: level pill and goals chip ----
  const render = () => {
    const lv = levelOf(state.xp);
    $('lvlNum').textContent = 'Lv ' + lv.level;
    ($('xpFill') as HTMLElement).style.width = (lv.need ? (lv.into / lv.need) * 100 : 100) + '%';
    $('rep').textContent = String(state.rep);
    const done = state.goals.filter((g) => g.done).length;
    $('goalsN').textContent = done + '/' + state.goals.length;
    $('goalsChip').classList.toggle('ready', done > 0);
  };

  const income = () => d.rate();
  ensureGoals(state, tpls, income(), plotCap(unlocks, levelOf(state.xp).level));

  const goalsView = () => {
    const rows = state.goals.map((g, i) => {
      const p = progressOf(g, tpls, state);
      return '<div class="goal' + (g.done ? ' done' : '') + '"><div class="info"><b>' + textOf(g, tpls) + '</b><div class="bar"><i style="width:' + (p / g.target) * 100 + '%"></i></div>' +
        '<span>' + fmt(p) + ' / ' + fmt(g.target) + ' · ' + fmt(g.coins) + ' coins · ' + g.rep + ' rep · ' + fmt(g.xp) + ' xp</span></div>' +
        (g.done ? '<button data-act="claim" data-i="' + i + '"><b>Claim</b></button>' : '') + '</div>';
    }).join('');
    return '<h2>Ranch goals</h2><p class="soon">Finish a goal, claim it, and a new one appears. No deadlines.</p>' + rows;
  };
  const levelView = () => {
    const lv = levelOf(state.xp);
    const next = [lv.level + 1, lv.level + 2, lv.level + 3].map((l) => ({ l, items: whatUnlocks(l) })).filter((x) => x.items.length);
    return '<h2>Ranch level ' + lv.level + '</h2><div class="bar big"><i style="width:' + (lv.need ? (lv.into / lv.need) * 100 : 100) + '%"></i></div>' +
      '<p class="soon">' + (lv.need ? fmt(lv.into) + ' / ' + fmt(lv.need) + ' xp to level ' + (lv.level + 1) : 'Top level reached') + ' · Reputation: ' + state.rep + '</p>' +
      '<h3>Coming up</h3>' + (next.map((x) => '<div class="plotrow"><b>Level ' + x.l + '</b><span>' + x.items.join(', ') + '</span></div>').join('') || '<p class="soon">More to come.</p>');
  };

  // ---- Creature Book and stickers ----
  let bookTab = 'book';
  let page: string | null = null;
  const bookRender = () => (page ? speciesView(bookCtx, page) : bookTab === 'stickers' ? stickersView(bookCtx) : bookView(bookCtx));
  const openBook = () => {
    const need = unlockLevel(unlocks.features, 'book');
    if (levelOf(state.xp).level < need) { sheet.open(() => '<h2>Creature Book</h2><p class="soon">Unlocks at ranch level ' + need + '. Keep going, you are close.</p>'); return; }
    page = null;
    bookTab = 'book';
    sheet.open(bookRender);
  };

  const discoveries = () => {
    for (const id of syncOwned(state, species, Date.now())) {
      const sp = species.find((s) => s.id === id)!;
      toast('New creature discovered: ' + sp.name + '!');
      audio.sfx('discover');
      levelsGained(addXp(state, XP_PER_DISCOVERY));
      buzz(20);
    }
  };
  const stickers = () => {
    for (const a of checkAchievements(state, achievementDefs, species.length, Date.now())) {
      toast('Sticker earned: ' + a.name);
      audio.sfx('sticker');
      levelsGained(addXp(state, XP_PER_STICKER));
    }
  };
  const checkGoals = () => {
    for (const i of tickGoals(state, tpls)) { toast('Goal complete: ' + textOf(state.goals[i], tpls)); audio.sfx('sticker'); buzz(15); }
  };

  // ---- skills (a compact sheet for now; the ranch tree in the field will carry this later) ----
  const branchNames: Record<string, string> = { farming: 'Farming', creatures: 'Creatures', cosy: 'Cosy' };
  const skillsView = () => {
    const need = unlockLevel(unlocks.features, 'skills');
    if (levelOf(state.xp).level < need) return '<h2>Skills</h2><p class="soon">Unlocks at ranch level ' + need + '. Spend reputation on perks that last forever.</p>';
    const rows = (Object.keys(branchNames) as string[]).map((b) => '<h3 class="branch">' + branchNames[b] + '</h3>' + skillDefs.filter((s) => s.branch === b).map((sk) => {
      const r = rankOf(state, sk.id), maxed = r >= sk.max, cost = skillCost(sk, r);
      const dots = Array.from({ length: sk.max }, (_, i) => '<i' + (i < r ? ' class="on"' : '') + '></i>').join('');
      return '<div class="skill"><div class="info"><b>' + sk.name + '</b><span>' + sk.desc + '</span><span class="dots">' + dots + '</span></div>' +
        (maxed ? '<button disabled><b>Max</b></button>' : '<button data-act="skill" data-id="' + sk.id + '"' + (state.rep >= cost ? '' : ' disabled') + '><b>' + cost + ' rep</b><span>Rank ' + (r + 1) + '</span></button>') + '</div>';
    }).join('')).join('');
    return '<h2>Skills</h2><p class="soon">Reputation: ' + state.rep + '. You earn it from levels and goals. Skills last forever.</p>' + rows;
  };

  // ---- daily gift ----
  // A gift box the player taps open (lid pops, rays turn, coins burst, the amount rolls up), then Collect. All motion is CSS in ui/daily.css
  // and runs once; the open/closed state lives here so the sheet's redraws (four a second) keep it.
  let dailyOpen = false;
  const giftSvg = (w: number) => '<svg width="' + w + '" height="' + w + '" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="9" width="18" height="12" rx="2" class="b"/>' +
    '<rect x="2" y="6" width="20" height="5" rx="1.5" class="b"/><rect x="10.5" y="6" width="3" height="15" fill="#e98a8a"/></svg>';
  const BURST = [[-110, -70], [-80, -120], [-30, -140], [30, -135], [85, -115], [115, -60], [-120, 10], [120, 15], [-60, -95], [60, -90]];
  const dailyView = () => {
    const today = dayKey(new Date());
    const streak = nextStreak(state, today);
    const coins = fmt(giftCoins(income(), streak, skillEffects(state, skillDefs).daily));
    const gold = streak >= STREAK_CAP ? ' gold' : '';
    const at = Math.min(streak, STREAK_CAP); // the row's "today"; past the cap every day is the golden crate
    const row = Array.from({ length: STREAK_CAP }, (_, i) => {
      const day = i + 1, cls = (day < at ? ' past' : day === at ? ' now' : '') + (day === STREAK_CAP ? ' big' : '');
      return '<li class="d' + cls + '">' + giftSvg(day === STREAK_CAP ? 30 : 22) + (day === at ? 'TODAY' : 'DAY ' + day) + '</li>';
    }).join('');
    let n = 0; // digits roll up like an odometer; everything else in the number stays put
    const amount = '+' + coins.replace(/\d/g, (c) => '<span class="dg"><b style="--d:' + c + ';--i:' + n++ + '">0 1 2 3 4 5 6 7 8 9</b></span>');
    const box = '<svg viewBox="0 0 160 200" aria-hidden="true">' +
      '<circle cx="56" cy="74" r="12" class="c"/><circle cx="80" cy="64" r="14" class="c"/><circle cx="104" cy="76" r="12" class="c"/>' +
      '<rect x="22" y="84" width="116" height="100" rx="8" class="b"/><rect x="70" y="84" width="20" height="100" class="r"/>' +
      '<g class="lid"><rect x="12" y="62" width="136" height="28" rx="7" class="b"/><rect x="70" y="62" width="20" height="28" class="r"/>' +
      '<ellipse cx="66" cy="54" rx="15" ry="9" class="r"/><ellipse cx="94" cy="54" rx="15" ry="9" class="r"/><circle cx="80" cy="57" r="7" class="r"/></g></svg>';
    const burst = BURST.map(([x, y], i) => '<i style="--x:' + x + 'px;--y:' + y + 'px;--k:' + i + '"></i>').join('');
    return '<h2>Daily gift!</h2><div class="daily' + (dailyOpen ? ' open' : '') + gold + '">' +
      '<div class="stage"><div class="rays"></div><div class="burst">' + burst + '</div>' +
      '<button class="gift"' + (dailyOpen ? ' disabled' : ' data-act="dailyopen"') + ' aria-label="Open the gift">' + box + '</button></div>' +
      (dailyOpen ? '<div class="amt" aria-label="+' + coins + ' coins">' + amount + '</div>' : '<div class="amt tap">Tap the box!</div>') +
      '<p class="line">Day ' + streak + ' of your streak</p>' +
      '<div class="card"><ol class="row">' + row + '</ol><p class="note">' +
      (streak < STREAK_CAP ? "Tomorrow's box is bigger. Day 7: the golden crate." : 'Golden crate every day now. Lovely!') + '</p>' +
      (dailyOpen ? '<button class="collect" data-act="daily">Collect!</button>' : '<button class="collect" data-act="dailyopen">Open!</button>') + '</div></div>';
  };
  let dailyAt = Date.now() + 2500; // give the ranch a moment before offering the gift
  const maybeDaily = () => {
    if (Date.now() < dailyAt || sheet.isOpen() || !state.tutorial.done || !isDue(state, dayKey(new Date()))) return;
    dailyOpen = matchMedia('(prefers-reduced-motion: reduce)').matches; // reduced motion: no reveal, the open box at once
    sheet.open(dailyView);
  };

  // ---- guided first minutes ----
  if (!state.tutorial.seen) { state.tutorial.seen = true; if (alreadyPlaying(state)) state.tutorial.done = true; } // saves that predate the tutorial skip it
  const hint = document.createElement('div');
  hint.id = 'hint';
  hint.hidden = true;
  hint.innerHTML = '<span id="hintText"></span><button id="hintSkip">Skip</button>';
  root.appendChild(hint);
  $('hintSkip').addEventListener('click', () => { state.tutorial.done = true; hint.hidden = true; d.save(); });
  const tutorialTick = () => {
    if (state.tutorial.done) { hint.hidden = true; return; }
    const step = currentStep(state);
    state.tutorial.step = step;
    if (step >= STEPS.length) { state.tutorial.done = true; hint.hidden = true; toast('You are all set. Enjoy the ranch!'); return; }
    hint.hidden = sheet.isOpen();
    $('hintText').textContent = STEPS[step].text;
  };

  $('goalsChip').addEventListener('click', () => { state.tutorial.goalsOpened = true; sheet.open(goalsView); });
  $('lvl').addEventListener('click', () => sheet.open(levelView));
  let wasRaining = false, wasRainbow = false;
  render();

  return {
    level: () => levelOf(state.xp).level,
    plotCap: () => plotCap(unlocks, levelOf(state.xp).level),
    isCropUnlocked: (id: string) => isUnlocked(unlocks.crops, id, levelOf(state.xp).level),
    isProducerUnlocked: (id: string) => isUnlocked(unlocks.producers, id, levelOf(state.xp).level),
    harvested(crop: Crop, cycles: number, tapped: boolean) {
      levelsGained(recordHarvest(state, crop, cycles, tapped)); checkGoals(); render();
      if (!audio.sound && !audio.hinted) { audio.markHinted(); toast('Tip: tap the speaker button next to Goals to turn sound on'); } // sound is off until the player asks for it
    },
    planted() { checkGoals(); render(); },
    plotBought() { levelsGained(addXp(state, 10 * state.plots.length)); checkGoals(); render(); },
    creaturesBought(n: number) { state.stats.creaturesBought += n; levelsGained(addXp(state, 2 * n)); discoveries(); checkGoals(); render(); },
    /** A creature was tapped (petted). */
    petted() { state.stats.tapCreatures++; },
    /** Weather levels (0 to 1) so rain and rainbows are counted once each. */
    weather(rain: number, rainbow: number) {
      if (rain > 0.6 && !wasRaining) { wasRaining = true; state.stats.rainSeen++; }
      if (rain < 0.1) wasRaining = false;
      if (rainbow > 0.6 && !wasRainbow) { wasRainbow = true; state.stats.rainbowSeen++; }
      if (rainbow < 0.1) wasRainbow = false;
    },
    openBook,
    openSkills() { sheet.open(skillsView); },
    toast,
    /** A creature was hatched: celebrates a Book discovery (toast, XP) if it was new to the Book. */
    hatched(id: string, isNew: boolean) {
      const sp = species.find((s) => s.id === id);
      if (isNew && sp) { toast('New creature discovered: ' + sp.name + '!'); levelsGained(addXp(state, XP_PER_DISCOVERY)); }
      audio.sfx('hatch'); confetti(70, 30, 26); buzz([20, 30, 40]);
      checkGoals(); render();
    },
    /** Called a few times a second: counts a night watched and refreshes the HUD, goals, discoveries and stickers. */
    tick(night: number, someoneSleeping: boolean) {
      const today = dayKey(new Date());
      if (night > 0.65 && someoneSleeping && state.stats.nightDay !== today) { state.stats.nightDay = today; state.stats.nightsSeen++; }
      if (night > 0.65 && someoneSleeping) state.stats.sleepSeconds += 0.25; // called four times a second, only while the app is drawing
      discoveries(); stickers(); checkGoals(); maybeDaily(); tutorialTick();
      render();
    },
    /** Sheet button actions that belong to this module. Returns true if handled. */
    handle(act: string, data: DOMStringMap): boolean {
      if (act === 'claim') {
        const paid = claimGoal(state, tpls, Number(data.i), income(), skillEffects(state, skillDefs).goalReward);
        if (paid) { toast('+' + fmt(paid.coins) + ' coins, +' + paid.rep + ' rep'); audio.sfx('claim'); confetti(50, 70, 14); levelsGained(paid.levels); buzz(25); d.save(); d.hud(); render(); sheet.refresh(); }
        return true;
      }
      if (act === 'skill') {
        if (buySkill(state, skillDefs, data.id!)) { toast('Skill learned: ' + skillDefs.find((s) => s.id === data.id)!.name); audio.sfx('buy'); buzz(20); d.save(); d.hud(); render(); }
        sheet.refresh();
        return true;
      }
      if (act === 'booktab') { bookTab = data.tab!; page = null; sheet.open(bookRender); return true; }
      if (act === 'species') { page = data.id!; sheet.open(bookRender); return true; }
      if (act === 'bookback') { page = null; sheet.open(bookRender); return true; }
      if (act === 'dailyopen') { dailyOpen = true; buzz([15, 40, 30]); sheet.refresh(); return true; }
      if (act === 'daily') {
        const got = claimDaily(state, income(), dayKey(new Date()), skillEffects(state, skillDefs).daily);
        if (got) { toast('+' + fmt(got.coins) + ' coins. Day ' + got.streak + ' of your streak'); audio.sfx('gift'); confetti(50, 70, 24); buzz(25); d.save(); d.hud(); }
        sheet.close();
        return true;
      }
      return false;
    },
    render,
  };
}
