// Ranch goals: three cosy to-dos at a time. Progress is computed from the stats in the save, so it is stable across reloads.
import type { State } from './economy.ts';
import type { Goal } from './types.ts';
import { addXp, levelOf, xpForLevel } from './progress.ts';
import levels from '../content/levels.json' with { type: 'json' };

export interface GoalTpl {
  id: string;
  kind: 'delta' | 'level'; // delta: do N more since the goal appeared. level: reach N in total.
  stat: string;
  text: string; // {n} is replaced by the target
  n0: number;
  perLevel?: number; // target = n0 + perLevel * (level - 1)
  growth?: number; // or n0 * growth^(level - 1)
  minLevel?: number;
  max?: number; // targets stop growing here so late goals stay finishable (each about a day's play after L15, not a level's target)
  step?: number; // "own N" goals already met ask for this many more (default n0)
}
export const GOALS = 3;
export const GOAL_SECONDS = 90; // a goal pays about this many seconds of income

export function statValue(s: State, stat: string): number {
  const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
  switch (stat) {
    case 'harvestsTotal': return sum(s.stats.harvests);
    case 'plots': return s.plots.length;
    case 'creaturesTotal': return sum(s.owned);
    case 'coins': return s.coins;
    case 'discovered': return Object.keys(s.discovered).length;
    case 'level': return levelOf(s.xp).level;
    default: return (s.stats as unknown as Record<string, number>)[stat] ?? 0;
  }
}

export const targetFor = (t: GoalTpl, level: number) => Math.max(1, Math.round(Math.min(t.max ?? Infinity, t.growth ? t.n0 * t.growth ** (level - 1) : t.n0 + (t.perLevel ?? 0) * (level - 1))));
/** "{n}" becomes the target; "(s)" is dropped when the target is 1 ("crop(s)" reads "crop" or "crops"). */
export const textOf = (g: Goal, tpls: GoalTpl[]) => (tpls.find((t) => t.id === g.tpl)?.text ?? g.tpl).replace('{n}', String(g.target)).replace(/\(s\)/g, g.target === 1 ? '' : 's');
export const progressOf = (g: Goal, tpls: GoalTpl[], s: State) => {
  const t = tpls.find((x) => x.id === g.tpl);
  if (!t) return g.target;
  return Math.min(g.target, Math.max(0, t.kind === 'delta' ? statValue(s, t.stat) - g.base : statValue(s, t.stat)));
};

/** Small seeded generator so the same save always picks the same next goal (and tests can predict it). */
function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function newGoal(tpls: GoalTpl[], s: State, income: number, avoid: string[]): Goal {
  const level = levelOf(s.xp).level;
  // skip "reach N" goals the player has long outgrown (own 2 plots when they own 6)
  // a met plot goal is not offered: inflating it could ask for more plots than the level allows (the cap is not known here)
  const metPlots = (t: GoalTpl) => t.stat === 'plots' && targetFor(t, level) <= statValue(s, t.stat);
  const ok = tpls.filter((t) => (t.minLevel ?? 1) <= level && !avoid.includes(t.id) && !metPlots(t) && !(t.kind === 'level' && targetFor(t, level) < statValue(s, t.stat) * 0.5));
  const pool = ok.length ? ok : tpls.filter((t) => !metPlots(t));
  const t = pool[Math.floor(rng(++s.goalSeq)() * pool.length)];
  const now = statValue(s, t.stat);
  let target = targetFor(t, level);
  // "own N" must be something still to do: a small step past what is owned (coins come fast, so 1.4x)
  if (t.kind === 'level' && target <= now) target = t.stat === 'coins' ? Math.ceil(now * 1.4) + 1 : now + (t.step ?? t.n0);
  return { tpl: t.id, target, base: t.kind === 'delta' ? now : 0, coins: Math.max(25, Math.round(income * GOAL_SECONDS)), rep: 1, xp: Math.round(levels.xp.goalShareOfLevel * xpForLevel(level)), done: false };
}

/** Fills the list up to three goals. With the plot cap, first drops saved plot goals that ask for more plots than the level allows (old saves). */
export function ensureGoals(s: State, tpls: GoalTpl[], income: number, plotCap = Infinity) {
  s.goals = s.goals.filter((g) => !(tpls.find((t) => t.id === g.tpl)?.stat === 'plots' && g.target > plotCap));
  while (s.goals.length < GOALS) s.goals.push(newGoal(tpls, s, income, s.goals.map((g) => g.tpl)));
}

/** Marks goals whose target is reached. Returns the indexes that just finished. */
export function tickGoals(s: State, tpls: GoalTpl[]): number[] {
  const out: number[] = [];
  s.goals.forEach((g, i) => { if (!g.done && progressOf(g, tpls, s) >= g.target) { g.done = true; out.push(i); } });
  return out;
}

/** Pays a finished goal and replaces it with a fresh one. Returns what was paid, or null if it was not finished. */
export function claimGoal(s: State, tpls: GoalTpl[], i: number, income: number, coinMult = 1): { coins: number; rep: number; xp: number; levels: number } | null {
  const g = s.goals[i];
  if (!g || !g.done) return null;
  const coins = Math.round(g.coins * coinMult);
  s.coins += coins; s.lifetime += coins; s.rep += g.rep;
  const levels = addXp(s, g.xp);
  s.stats.goalsClaimed++;
  s.goals[i] = newGoal(tpls, s, income, s.goals.filter((_, k) => k !== i).map((x) => x.tpl).concat(g.tpl));
  return { coins, rep: g.rep, xp: g.xp, levels };
}
