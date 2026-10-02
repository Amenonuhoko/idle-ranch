// Breeding in the barn: pair two creatures, an egg hatches into something new. Pure logic, data in src/content/breeding.json.
import type { State } from './economy.ts';
import type { Egg } from './types.ts';
import { discover, type Species } from './book.ts';

export interface Recipe { a: string; b: string; child: string }
export interface BreedCfg {
  eggSecondsPerRarity: number;
  variantChance: number; // chance that two of the same species produce one of its colour variants
  recipes: Recipe[];
  variants: Record<string, string[]>;
}

/** Key in `state.owned` for a species: bought ones are counted under their shop producer, bred ones under their own id. */
export const ownedKey = (sp: Species) => sp.producer ?? sp.id;
export const ownedCount = (s: State, species: Species[], id: string) => {
  const sp = species.find((x) => x.id === id);
  return sp ? s.owned[ownedKey(sp)] ?? 0 : 0;
};

/** How many eggs the barn can hold at once (skills will add more). */
export const barnSlots = (_s: State) => 1;

/** A pair is allowed when the player owns both; the same species needs two of them. */
export function canPair(s: State, species: Species[], a: string, b: string): boolean {
  if (!species.some((x) => x.id === a) || !species.some((x) => x.id === b)) return false;
  return a === b ? ownedCount(s, species, a) >= 2 : ownedCount(s, species, a) >= 1 && ownedCount(s, species, b) >= 1;
}

/** What a pair makes. A known recipe always wins; two of a kind give a baby (sometimes a colour variant); anything else gives a baby like one parent. */
export function outcome(cfg: BreedCfg, a: string, b: string, rand: () => number): string {
  const r = cfg.recipes.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  if (r) return r.child;
  if (a === b) {
    const v = cfg.variants[a];
    return v && v.length && rand() < cfg.variantChance ? v[Math.floor(rand() * v.length)] : a;
  }
  return rand() < 0.5 ? a : b;
}

/** Species that make something special with `id` (for the "said to breed with" line in the Book). */
export function partners(cfg: BreedCfg, id: string): string[] {
  const out = new Set<string>();
  for (const r of cfg.recipes) { if (r.a === id) out.add(r.b); if (r.b === id) out.add(r.a); }
  return [...out];
}

/** Puts a pair in the barn. The child is decided now (so a reload cannot reroll it) and revealed when it hatches. */
export function startEgg(s: State, cfg: BreedCfg, species: Species[], a: string, b: string, now: number, rand: () => number, opts: { slots?: number; hatch?: number } = {}): Egg | null {
  if (s.eggs.length >= (opts.slots ?? barnSlots(s)) || !canPair(s, species, a, b)) return null;
  const child = outcome(cfg, a, b, rand);
  const rarity = species.find((x) => x.id === child)?.rarity ?? 1;
  const egg: Egg = { a, b, child, readyAt: now + cfg.eggSecondsPerRarity * rarity * (opts.hatch ?? 1) * 1000 };
  s.eggs.push(egg);
  return egg;
}

export const eggLeftMs = (egg: Egg, now: number) => Math.max(0, egg.readyAt - now);

/** Hatches egg `i` if it is ready: one more of the child species and a Book discovery. Returns the child id and whether it was new to the Book. */
export function hatch(s: State, species: Species[], i: number, now: number): { child: string; isNew: boolean } | null {
  const e = s.eggs[i];
  if (!e || now < e.readyAt) return null;
  const sp = species.find((x) => x.id === e.child);
  if (!sp) return null;
  s.eggs.splice(i, 1);
  s.owned[ownedKey(sp)] = (s.owned[ownedKey(sp)] ?? 0) + 1;
  return { child: sp.id, isNew: discover(s, sp.id, now) };
}
