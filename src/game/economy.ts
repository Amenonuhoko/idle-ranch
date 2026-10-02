import { freshProgress, type Progress } from './types.ts';

// Pure economy maths (no DOM, no storage) so it can be tested from plain node. Formulas: design/DESIGN.md appendix B.
export interface Producer {
  id: string;
  name: string;
  kind: string; // creature art key
  baseCost: number;
  baseIncome: number; // coins per second for one unit
  growth: number; // cost multiplier per unit owned
  start?: number; // units owned in a new game
  bred?: boolean; // earns like the others but cannot be bought, only hatched in the barn
}
/** A bought piece of land. `crop` null = bare soil; `plantedAt` (ms epoch) restarts on every harvest. */
export interface Plot { crop: string | null; plantedAt: number }
export interface State extends Progress {
  v: 1;
  t: number; // ms epoch of the last update
  coins: number;
  lifetime: number;
  owned: Record<string, number>;
  plots: Plot[];
}
export interface Config { startCoins: number; offlineCapHours: number; offlineEfficiency: number }

/** Own this many and the unit's income doubles. */
export const MILESTONES = [25, 50, 100, 200, 400, 800];
export const milestoneMult = (n: number) => 2 ** MILESTONES.filter((m) => n >= m).length;

export const unitCost = (p: Producer, owned: number) => p.baseCost * p.growth ** owned;

/** Cost of buying k more units: geometric series. */
export function bulkCost(p: Producer, owned: number, k: number): number {
  if (k <= 0) return 0;
  return (unitCost(p, owned) * (p.growth ** k - 1)) / (p.growth - 1);
}

/** Most units affordable with `coins`. Closed form, then corrected for float error. */
export function maxAffordable(p: Producer, owned: number, coins: number): number {
  const first = unitCost(p, owned);
  if (!(coins >= first)) return 0;
  let k = Math.floor(Math.log((coins * (p.growth - 1)) / first + 1) / Math.log(p.growth));
  while (k > 0 && bulkCost(p, owned, k) > coins) k--;
  while (bulkCost(p, owned, k + 1) <= coins) k++;
  return k;
}

export const incomeOf = (p: Producer, owned: number) => owned * p.baseIncome * milestoneMult(owned);
export const totalIncome = (ps: Producer[], s: State) => ps.reduce((a, p) => a + incomeOf(p, s.owned[p.id] ?? 0), 0);

export function newState(ps: Producer[], cfg: Config, now: number): State {
  return { v: 1, t: now, coins: cfg.startCoins, lifetime: 0, owned: Object.fromEntries(ps.map((p) => [p.id, p.start ?? 0])), plots: [], ...freshProgress() };
}

/** Buys up to k units (fewer if unaffordable). Returns how many were bought. */
export function buy(ps: Producer[], s: State, id: string, k: number): number {
  const p = ps.find((x) => x.id === id);
  if (!p) return 0;
  const n = Math.min(k, maxAffordable(p, s.owned[id] ?? 0, s.coins));
  if (n <= 0) return 0;
  s.coins -= bulkCost(p, s.owned[id] ?? 0, n);
  s.owned[id] = (s.owned[id] ?? 0) + n;
  return n;
}

/** Coins earned while away: rate over the elapsed time, capped, scaled by efficiency. Negative elapsed (clock moved back) earns nothing. */
export function offlineGain(rate: number, elapsedMs: number, cfg: Config): number {
  const sec = Math.min(Math.max(elapsedMs / 1000, 0), cfg.offlineCapHours * 3600);
  return rate * sec * cfg.offlineEfficiency;
}
