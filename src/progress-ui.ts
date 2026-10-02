// Ranch level, goals and the little celebrations around them. Kept out of main.ts so the wiring there stays small:
// main calls the hooks (harvested, planted, ...) and `tick`, and routes sheet actions to `handle`.
import goalsJson from './content/goals.json';
import levelsJson from './content/levels.json';
import { type Producer, type State } from './game/economy.ts';
import { type Crop } from './game/crops.ts';
import { ensureGoals, claimGoal, progressOf, textOf, tickGoals, type GoalTpl } from './game/goals.ts';
import { addXp, isUnlocked, levelOf, plotCap, recordHarvest, type Unlocks } from './game/progress.ts';
import { fmt } from './game/format.ts';
import type { Sheet } from './ui/sheet.ts';

export const tpls = goalsJson as GoalTpl[];
export const unlocks = levelsJson as Unlocks;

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

const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

export function setupProgress(d: ProgressDeps) {
  const { root, state, sheet } = d;
  const $ = (id: string) => document.getElementById(id)!;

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
  const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };

  const whatUnlocks = (level: number): string[] => {
    const names = [
      ...d.crops.filter((c) => unlocks.crops[c.id] === level).map((c) => c.name + ' seeds'),
      ...d.producers.filter((p) => unlocks.producers[p.id] === level).map((p) => p.name),
      ...Object.entries(unlocks.features).filter(([, l]) => l === level).map(([f]) => ({ goals: 'Ranch goals', book: 'Creature Book', skills: 'Skill tree', breeding: 'Breeding', retire: 'Retirement' } as Record<string, string>)[f] ?? f),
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
    buzz(40);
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
  ensureGoals(state, tpls, income());

  const goalsView = () => {
    const rows = state.goals.map((g, i) => {
      const p = progressOf(g, tpls, state);
      return '<div class="goal' + (g.done ? ' done' : '') + '"><div class="info"><b>' + textOf(g, tpls) + '</b><div class="bar"><i style="width:' + (p / g.target) * 100 + '%"></i></div>' +
        '<span>' + fmt(p) + ' / ' + fmt(g.target) + ' · ' + fmt(g.coins) + ' coins · ' + g.rep + ' rep · ' + g.xp + ' xp</span></div>' +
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
  $('goalsChip').addEventListener('click', () => sheet.open(goalsView));
  $('lvl').addEventListener('click', () => sheet.open(levelView));

  const checkGoals = () => {
    for (const i of tickGoals(state, tpls)) { toast('Goal complete: ' + textOf(state.goals[i], tpls)); buzz(15); }
  };
  render();

  return {
    level: () => levelOf(state.xp).level,
    plotCap: () => plotCap(unlocks, levelOf(state.xp).level),
    isCropUnlocked: (id: string) => isUnlocked(unlocks.crops, id, levelOf(state.xp).level),
    isProducerUnlocked: (id: string) => isUnlocked(unlocks.producers, id, levelOf(state.xp).level),
    harvested(crop: Crop, cycles: number, tapped: boolean) { levelsGained(recordHarvest(state, crop, cycles, tapped)); checkGoals(); render(); },
    planted() { checkGoals(); render(); },
    plotBought() { levelsGained(addXp(state, 10 * state.plots.length)); checkGoals(); render(); },
    creaturesBought(n: number) { state.stats.creaturesBought += n; levelsGained(addXp(state, 2 * n)); checkGoals(); render(); },
    /** Called a few times a second: counts a night watched and refreshes the HUD and goal progress. */
    tick(night: number, someoneSleeping: boolean) {
      if (night > 0.65 && someoneSleeping && state.stats.nightDay !== today()) { state.stats.nightDay = today(); state.stats.nightsSeen++; }
      checkGoals();
      render();
    },
    /** Sheet button actions that belong to this module. Returns true if handled. */
    handle(act: string, data: DOMStringMap): boolean {
      if (act !== 'claim') return false;
      const paid = claimGoal(state, tpls, Number(data.i), income());
      if (paid) { toast('+' + fmt(paid.coins) + ' coins, +' + paid.rep + ' rep'); levelsGained(paid.levels); buzz(25); d.save(); d.hud(); render(); sheet.refresh(); }
      return true;
    },
    render,
  };
}
