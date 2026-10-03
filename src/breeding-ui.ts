// Breeding is played in the field: tap one creature, tap another, they walk to the barn and an egg appears; tap the barn when it glows.
// This module holds the rules glue (start an egg, hatch it, announce it) and the small status sheet behind the Breed tab.
import type { State } from './game/economy.ts';
import { canPair, eggLeftMs, hatch, outcome, ownedCount, startEgg, type BreedCfg } from './game/breeding.ts';
import type { Species } from './game/book.ts';
import { levelOf, unlockLevel, type Unlocks } from './game/progress.ts';
import type { Egg } from './game/types.ts';
import type { Effects } from './game/skills.ts';
import type { Sheet } from './ui/sheet.ts';
import { audio } from './audio.ts';
import { fmtDuration } from './game/format.ts';
import { portraitSrc } from './scene/portraits.ts';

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
  /** The player chose a pair in the barn menu: send two such creatures to the barn. Returns false if they could not be found. */
  onPair: (a: string, b: string) => boolean;
}

const mmss = (ms: number) => { if (ms >= 3600000) return fmtDuration(ms); const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

export function setupBarn(d: BarnDeps) {
  const { state, species, sheet } = d;
  let told = 0; // readyAt of the egg we already announced
  const pick: { a: string; b: string } = { a: '', b: '' }; // the two parents chosen in the menu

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

  const chips = (slot: 'a' | 'b') => {
    const mine = species.filter((s) => ownedCount(state, species, s.id) >= 1);
    return '<div class="chips">' + mine.map((s) => {
      const n = ownedCount(state, species, s.id);
      return '<button class="chip' + (pick[slot] === s.id ? ' on' : '') + '" data-act="parent" data-slot="' + slot + '" data-id="' + s.id + '"><img src="' + portraitSrc(s.id, import.meta.env.BASE_URL + 'art/' + s.art + '.svg') + '" alt="" />' + s.name + ' <i>x' + n + '</i></button>';
    }).join('') + '</div>';
  };
  const hint = () => {
    if (!pick.a || !pick.b) return 'Pick two creatures.';
    if (!canPair(state, species, pick.a, pick.b)) return pick.a === pick.b ? 'Two of the same kind need two creatures.' : 'You need to own both.';
    const known = outcome(d.cfg, pick.a, pick.b, () => 1); // a fixed roll: only a recipe or the parent shows, never a colour variant
    const seen = state.discovered[known] !== undefined && known !== pick.a && known !== pick.b;
    return seen ? 'Last time this made a ' + name(known) + '.' : 'Nobody knows what it will be yet.';
  };

  const view = () => {
    if (!unlocked()) return '<h2>The Barn</h2><p class="soon">Breeding unlocks at ranch level ' + need + '.</p>';
    const ok = !!pick.a && !!pick.b && canPair(state, species, pick.a, pick.b) && !full();
    return '<h2>The Barn</h2>' +
      (state.eggs.length ? state.eggs.map(eggLine).join('') : '') +
      '<h3>First parent</h3>' + chips('a') + '<h3>Second parent</h3>' + chips('b') +
      '<p class="soon">' + hint() + '</p>' +
      '<button class="collect pair" data-act="pair"' + (ok ? '' : ' disabled') + '>' + (full() ? 'The barn is full' : 'Send them to the barn') + '</button>' +
      '<p class="soon">Eggs at once: ' + state.eggs.length + ' of ' + slots() + '. You can also tap two creatures on the ranch.</p>';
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
    handle(act: string, data?: DOMStringMap): boolean {
      if (act === 'hatch') { hatchFirstReady(); sheet.refresh(); return true; }
      if (act === 'parent') { const o = data!; const slot = o.slot as 'a' | 'b'; pick[slot] = pick[slot] === o.id ? '' : o.id!; sheet.refresh(); return true; }
      if (act === 'pair') { if (d.onPair(pick.a, pick.b)) { pick.a = pick.b = ''; sheet.close(); } else d.toast('Those two could not be found on the ranch.'); return true; }
      return false;
    },
    /** Announces an egg that has become ready. */
    tick() {
      const e = state.eggs.find((x) => Date.now() >= x.readyAt);
      if (e && told !== e.readyAt) { told = e.readyAt; d.toast('An egg is ready to hatch in the barn!'); audio.sfx('eggready'); audio.haptic([20, 40, 20]); }
    },
  };
}
