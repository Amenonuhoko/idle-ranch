// Creature Book: which species the player has met. Pure logic.
import type { State } from './economy.ts';
import levels from '../content/levels.json' with { type: 'json' };

export interface Species {
  id: string;
  name: string;
  builder: string; // which creature model builder draws it
  art: string; // portrait file in public/art
  rarity: 1 | 2 | 3;
  producer?: string; // the shop creature this species is (bought ones); bred species have none
  habitat: string;
  blurb: string;
  lore: string; // M004: Barnaby Pocket's pitch (design/lore-merchant.md), shown on the Codex page
  facts: string[]; // three fun facts
  quip: string; // his one-liner for the Shop
  palette?: Record<string, string>; // optional recolour for the 3D model
}

export const XP_PER_DISCOVERY = levels.xp.discovery;

export const isDiscovered = (s: State, id: string) => id in s.discovered;

/** Records a discovery. Returns true if it was new. */
export function discover(s: State, id: string, now: number): boolean {
  if (id in s.discovered) return false;
  s.discovered[id] = now;
  return true;
}

/** Discovers every bought species the player now owns. Returns the ids that were new. */
export function syncOwned(s: State, species: Species[], now: number): string[] {
  const found: string[] = [];
  for (const sp of species) if (sp.producer && (s.owned[sp.producer] ?? 0) > 0 && discover(s, sp.id, now)) found.push(sp.id);
  return found;
}
