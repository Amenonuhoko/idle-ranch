// Skill tree: reputation buys permanent perks. Pure logic, data in src/content/skills.json.
import type { State } from './economy.ts';
import { AUTO_DELAY_SEC, TAP_BONUS, type Mods } from './crops.ts';

export interface Skill {
  id: string;
  branch: 'farming' | 'creatures' | 'cosy';
  name: string;
  desc: string;
  effect: string; // which number it changes, see skillEffects
  per: number; // size of one rank
  max: number;
  base: number; // reputation cost of the first rank
}

export const rankOf = (s: State, id: string) => s.skills[id] ?? 0;
/** Reputation cost of the next rank: base times 1.5 for every rank already bought, rounded up. */
export const skillCost = (sk: Skill, rank: number) => Math.ceil(sk.base * 1.5 ** rank);

/** Buys the next rank if there is one and the player has the reputation. Returns true if bought. */
export function buySkill(s: State, defs: Skill[], id: string): boolean {
  const sk = defs.find((x) => x.id === id);
  if (!sk) return false;
  const r = rankOf(s, id), cost = skillCost(sk, r);
  if (r >= sk.max || s.rep < cost) return false;
  s.rep -= cost;
  s.skills[id] = r + 1;
  return true;
}

export interface Effects {
  mods: Mods; // crops: yield, growth time, auto-harvest delay, tap bonus
  creatureIncome: number; // multiplier
  barnSlots: number;
  hatch: number; // multiplier on egg time (smaller is faster)
  visibleBonus: number; // extra creatures drawn per kind
  offlineCapBonus: number; // extra hours
  daily: number; // multiplier on the daily gift
  goalReward: number; // multiplier on goal coins
}

/** Adds up every bought skill into the numbers the game uses. */
export function skillEffects(s: State, defs: Skill[]): Effects {
  const e: Effects = { mods: { yield: 1, grow: 1, autoDelay: AUTO_DELAY_SEC, tapBonus: TAP_BONUS }, creatureIncome: 1, barnSlots: 1, hatch: 1, visibleBonus: 0, offlineCapBonus: 0, daily: 1, goalReward: 1 };
  for (const sk of defs) {
    const r = rankOf(s, sk.id);
    if (!r) continue;
    const t = sk.per * r;
    switch (sk.effect) {
      case 'yield': e.mods.yield += t; break;
      case 'grow': e.mods.grow = Math.max(0.4, e.mods.grow - t); break;
      case 'autoDelay': e.mods.autoDelay = Math.max(2, e.mods.autoDelay - t); break;
      case 'tapBonus': e.mods.tapBonus += t; break;
      case 'creatureIncome': e.creatureIncome += t; break;
      case 'barnSlots': e.barnSlots += t; break;
      case 'hatch': e.hatch = Math.max(0.4, e.hatch - t); break;
      case 'visible': e.visibleBonus += t; break;
      case 'offlineCap': e.offlineCapBonus += t; break;
      case 'daily': e.daily += t; break;
      case 'goalReward': e.goalReward += t; break;
    }
  }
  return e;
}

/** Total ranks bought: drives how big the ranch tree has grown. */
export const totalRanks = (s: State) => Object.values(s.skills).reduce((a, b) => a + b, 0);

/** Growth stage of the ranch tree in the field, 0 (sapling) to 5 (golden fruit), from the ranks bought. */
export const TREE_STAGES = [1, 6, 14, 26, 42];
export const treeStage = (ranks: number) => TREE_STAGES.filter((t) => ranks >= t).length;
