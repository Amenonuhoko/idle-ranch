// Land and crops: pure logic, no DOM. A plot replants itself, so a crop is an upgrade you pay for once; harvesting is either a
// tap (instant, +25%) or automatic a few seconds after ripening. Timing is all timestamps, so offline time is just a bigger `now`.
import type { Config, Plot, State } from './economy.ts';

export interface Crop { id: string; name: string; kind: 'fruit' | 'flower'; seedCost: number; growSec: number; yield: number; xp: number }

export const AUTO_DELAY_SEC = 10; // ripe and untouched this long: harvested automatically
export const TAP_BONUS = 1.25; // tapping a ripe crop pays this much more than the automatic harvest
export const MAX_PLOTS = 12;

/** Price of the next plot when you own `n`. */
export const plotCost = (n: number) => Math.round(50 * 1.5 ** n);
export const cycleSec = (c: Crop) => c.growSec + AUTO_DELAY_SEC;
/** Average coins per second a planted plot earns with automatic harvest. */
export const cropRate = (c: Crop) => c.yield / cycleSec(c);

export const cropOf = (cs: Crop[], p: Plot) => (p.crop ? cs.find((c) => c.id === p.crop) : undefined);
export const plotsRate = (cs: Crop[], s: State) => s.plots.reduce((a, p) => a + (cropOf(cs, p) ? cropRate(cropOf(cs, p)!) : 0), 0);

/** 0 to 1 growth. */
export const progress = (p: Plot, c: Crop, now: number) => Math.max(0, Math.min(1, (now - p.plantedAt) / (c.growSec * 1000)));
export const isRipe = (p: Plot, c: Crop, now: number) => progress(p, c, now) >= 1;

/** Credits every whole cycle that has passed (capped by the offline limit) and restarts the plot. Returns coins earned and how many harvests that was. */
export function autoHarvest(p: Plot, c: Crop, now: number, cfg: Config): { coins: number; cycles: number } {
  const elapsed = now - p.plantedAt;
  if (elapsed < 0) { p.plantedAt = now; return { coins: 0, cycles: 0 }; } // clock moved back: resync, earn nothing
  const cyc = cycleSec(c) * 1000;
  const whole = Math.floor(elapsed / cyc);
  if (whole === 0) return { coins: 0, cycles: 0 };
  p.plantedAt += whole * cyc;
  const cycles = Math.min(whole, Math.floor((cfg.offlineCapHours * 3600_000) / cyc));
  return { coins: cycles * c.yield * cfg.offlineEfficiency, cycles };
}

/** Tap on a plot: if ripe, harvest now with the bonus and replant. Returns coins (0 if not ripe). */
export function tapHarvest(p: Plot, c: Crop, now: number): number {
  if (!isRipe(p, c, now)) return 0;
  p.plantedAt = now;
  return c.yield * TAP_BONUS;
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
