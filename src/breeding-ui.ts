// Breeding is played in the field: tap one creature, tap another, they walk to the barn and an egg appears; tap the barn when it glows.
// This module holds the rules glue (start an egg, hatch it, announce it) and the small status sheet behind the Breed tab.
import type { State } from './game/economy.ts';
import { canPair, eggLeftMs, hatch, startEgg, type BreedCfg } from './game/breeding.ts';
import type { Species } from './game/book.ts';
import { levelOf, unlockLevel, type Unlocks } from './game/progress.ts';
import type { Egg } from './game/types.ts';
import type { Effects } from './game/skills.ts';
import type { Sheet } from './ui/sheet.ts';
import { audio } from './audio.ts';

export interface BarnDeps {
  state: State;
  species: Species[];
  cfg: BreedCfg;
  unlocks: Unlocks;
  sheet: Sheet;
  toast: (text: string) => void;
  effects: () => Effects;
  /** Called after an egg hatched: the child species id and whether it was new to the Book. */
  onHatched: (child: string, isNew: boolean) => void;
  save: () => void;
}

const mmss = (ms: number) => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

export function setupBarn(d: BarnDeps) {
  const { state, species, sheet } = d;
  let told = 0; // readyAt of the egg we already announced

  const name = (id: string) => species.find((s) => s.id === id)?.name ?? id;
  const need = unlockLevel(d.unlocks.features, 'breeding');
  const unlocked = () => levelOf(state.xp).level >= need;
  const slots = () => d.effects().barnSlots;
  const full = () => state.eggs.length >= slots();

  const hatchFirstReady = (): boolean => {
    const i = state.eggs.findIndex((e) => Date.now() >= e.readyAt);
    if (i < 0) return false;
    const out = hatch(state, species, i, Date.now());
    if (!out) return false;
    d.toast('Hatched: ' + name(out.child) + '!');
    d.onHatched(out.child, out.isNew);
    d.save();
    return true;
  };

  const eggLine = (e: Egg) => {
    const left = eggLeftMs(e, Date.now());
    return '<div class="egg"><div class="info"><b>' + (left <= 0 ? 'An egg is ready!' : 'An egg is hatching') + '</b><span>' + name(e.a) + ' + ' + name(e.b) +
      (left <= 0 ? '' : ' · ' + mmss(left) + ' left') + '</span><span>Nobody knows what it will be yet.</span></div>' +
      (left <= 0 ? '<button class="collect" data-act="hatch">Hatch</button>' : '') + '</div>';
  };

  const view = () => {
    if (!unlocked()) return '<h2>The Barn</h2><p class="soon">Breeding unlocks at ranch level ' + need + '. Then you tap two creatures on the ranch and they walk to the barn together.</p>';
    return '<h2>The Barn</h2><p class="soon">To breed: tap one creature, then another. They walk to the barn and an egg appears by the door. Tap the barn when the egg glows.</p>' +
      (state.eggs.length ? state.eggs.map(eggLine).join('') : '<p class="soon">No egg right now.</p>') +
      '<p class="soon">Eggs at once: ' + state.eggs.length + ' of ' + slots() + '</p>';
  };

  return {
    openBarn() { sheet.open(view); },
    unlocked,
    /** Whether a new egg can be started (level, a free slot). */
    canStart: () => unlocked() && !full(),
    isFull: full,
    /** Rules check for a pair the player has chosen in the field. */
    canPair: (a: string, b: string) => canPair(state, species, a, b),
    /** Puts the pair in the barn now (called when they arrive). Returns the egg or null. */
    startPair(a: string, b: string): Egg | null {
      const e = startEgg(state, d.cfg, species, a, b, Date.now(), Math.random, { slots: slots(), hatch: d.effects().hatch });
      if (e) { d.toast('An egg appeared in the barn!'); audio.sfx('heart'); d.save(); }
      return e;
    },
    /** Hatches the first ready egg. Returns false if none is ready. */
    hatchReady: hatchFirstReady,
    /** What the barn says when tapped with nothing to hatch. */
    status(): string {
      if (!unlocked()) return 'The barn is for breeding. It unlocks at ranch level ' + need + '.';
      const e = state.eggs[0];
      if (e) return 'An egg is hatching: ' + mmss(eggLeftMs(e, Date.now())) + ' left.';
      return 'Tap one creature, then another, to pair them.';
    },
    handle(act: string): boolean {
      if (act === 'hatch') { hatchFirstReady(); sheet.refresh(); return true; }
      return false;
    },
    /** Announces an egg that has become ready. */
    tick() {
      const e = state.eggs.find((x) => Date.now() >= x.readyAt);
      if (e && told !== e.readyAt) { told = e.readyAt; d.toast('An egg is ready to hatch in the barn!'); audio.sfx('eggready'); audio.haptic([20, 40, 20]); }
    },
  };
}
