// Land and crops: pure logic, no DOM. A plot replants itself, so a crop is an upgrade you pay for once; harvesting is either a
// tap (instant, +25%) or automatic a few seconds after ripening. Timing is all timestamps, so offline time is just a bigger `now`.
import type { Config, Plot, State } from './economy.ts';

export interface Crop { id: string; name: string; kind: 'fruit' | 'flower'; seedCost: number; growSec: number; yield: number; xp: number }

export const AUTO_DELAY_SEC = 10; // ripe and untouched this long: harvested automatically
export const TAP_BONUS = 1.25; // tapping a ripe crop pays this much more than the automatic harvest
export const MAX_PLOTS = 12;

/** Everything a skill can change about crops. The defaults are the plain game. */
export interface Mods { yield: number; grow: number; autoDelay: number; tapBonus: number }
export const BASE_MODS: Mods = { yield: 1, grow: 1, autoDelay: AUTO_DELAY_SEC, tapBonus: TAP_BONUS };

/** Price of the next plot when you own `n`. */
export const plotCost = (n: number) => Math.round(50 * 1.5 ** n);
export const growSecOf = (c: Crop, m: Mods = BASE_MODS) => c.growSec * m.grow;
export const cycleSec = (c: Crop, m: Mods = BASE_MODS) => growSecOf(c, m) + m.autoDelay;
/** Average coins per second a planted plot earns with automatic harvest. */
export const cropRate = (c: Crop, m: Mods = BASE_MODS) => (c.yield * m.yield) / cycleSec(c, m);

export const cropOf = (cs: Crop[], p: Plot) => (p.crop ? cs.find((c) => c.id === p.crop) : undefined);
export const plotsRate = (cs: Crop[], s: State, m: Mods = BASE_MODS) => s.plots.reduce((a, p) => a + (cropOf(cs, p) ? cropRate(cropOf(cs, p)!, m) : 0), 0);

/** 0 to 1 growth. */
export const progress = (p: Plot, c: Crop, now: number, m: Mods = BASE_MODS) => Math.max(0, Math.min(1, (now - p.plantedAt) / (growSecOf(c, m) * 1000)));
export const isRipe = (p: Plot, c: Crop, now: number, m: Mods = BASE_MODS) => progress(p, c, now, m) >= 1;

/** Credits every whole cycle that has passed (capped by the offline limit) and restarts the plot. Returns coins earned and how many harvests that was. */
export function autoHarvest(p: Plot, c: Crop, now: number, cfg: Config, m: Mods = BASE_MODS): { coins: number; cycles: number } {
  const elapsed = now - p.plantedAt;
  if (elapsed < 0) { p.plantedAt = now; return { coins: 0, cycles: 0 }; } // clock moved back: resync, earn nothing
  const cyc = cycleSec(c, m) * 1000;
  const whole = Math.floor(elapsed / cyc);
  if (whole === 0) return { coins: 0, cycles: 0 };
  p.plantedAt += whole * cyc;
  const cycles = Math.min(whole, Math.floor((cfg.offlineCapHours * 3600_000) / cyc));
  return { coins: cycles * c.yield * m.yield * cfg.offlineEfficiency, cycles };
}

/** Tap on a plot: if ripe, harvest now with the bonus and replant. Returns coins (0 if not ripe). */
export function tapHarvest(p: Plot, c: Crop, now: number, m: Mods = BASE_MODS): number {
  if (!isRipe(p, c, now, m)) return 0;
  p.plantedAt = now;
  return c.yield * m.yield * m.tapBonus;
}

/** Plants (or replaces) the crop on plot `i`, paying the seed. */
export function plant(s: State, cs: Crop[], i: number, cropId: string, now: number): boolean {
  const c = cs.find((x) => x.id === cropId), p = s.plots[i];
  if (!c || !p || p.crop === c.id || s.coins < c.seedCost) return false;
  s.coins -= c.seedCost;
  p.crop = c.id;
  p.plantedAt = now;
  s.stats.planted++;
  return true;
}

/** `cap` is how many plots the player's ranch level allows. */
export function buyPlot(s: State, now: number, cap = MAX_PLOTS): boolean {
  const n = s.plots.length;
  if (n >= Math.min(MAX_PLOTS, cap) || s.coins < plotCost(n)) return false;
  s.coins -= plotCost(n);
  s.plots.push({ crop: null, plantedAt: now });
  s.stats.plotsBought++;
  return true;
}
