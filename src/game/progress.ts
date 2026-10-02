// Ranch level, experience and reputation. Pure logic.
import type { State } from './economy.ts';
import type { Crop } from './crops.ts';

export const MAX_LEVEL = 50;
/** XP needed to go from level n to level n + 1. */
export const xpForLevel = (n: number) => Math.round(40 * 1.35 ** (n - 1));

/** `into` XP are in the current level; `need` is what the level takes (0 at the cap). */
export function levelOf(xp: number): { level: number; into: number; need: number } {
  let level = 1, left = Math.max(0, xp);
  while (level < MAX_LEVEL && left >= xpForLevel(level)) { left -= xpForLevel(level); level++; }
  return { level, into: left, need: level >= MAX_LEVEL ? 0 : xpForLevel(level) };
}

/** Adds XP; each level gained pays one reputation. Returns how many levels were gained. */
export function addXp(s: State, n: number): number {
  const before = levelOf(s.xp).level;
  s.xp += n;
  const gained = levelOf(s.xp).level - before;
  s.rep += gained;
  return gained;
}

export interface Unlocks {
  crops: Record<string, number>;
  producers: Record<string, number>;
  features: Record<string, number>;
  plots: { base: number; perLevel: number };
}
/** Level at which an id unlocks (1 if it is not listed). */
export const unlockLevel = (table: Record<string, number>, id: string) => table[id] ?? 1;
export const isUnlocked = (table: Record<string, number>, id: string, level: number) => level >= unlockLevel(table, id);
export const plotCap = (u: Unlocks, level: number, max = 12) => Math.min(max, u.plots.base + (level - 1) * u.plots.perLevel);

/** Counts one or more harvests of the crop, pays the XP, returns levels gained. */
export function recordHarvest(s: State, crop: Crop, cycles: number, tapped: boolean): number {
  if (cycles <= 0) return 0;
  s.stats.harvests[crop.id] = (s.stats.harvests[crop.id] ?? 0) + cycles;
  if (crop.kind === 'flower') s.stats.harvestsFlower += cycles; else s.stats.harvestsFruit += cycles;
  if (tapped) s.stats.tapHarvests += cycles;
  return addXp(s, crop.xp * cycles);
}
