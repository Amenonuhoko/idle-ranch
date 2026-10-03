// Breeding is played in the field: tap one creature, tap another, they walk to the barn and an egg appears; tap the barn when it glows.
// This module holds the rules glue (start an egg, hatch it, announce it) and the Barn menu behind the Breed tab: a matchmaker machine (D046).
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
import skillsJson from './content/skills.json';
import './ui/barn.css';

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
  let pulling = false; // the lever is down: the machine plays its little dance before the pair is sent

  const name = (id: string) => species.find((s) => s.id === id)?.name ?? id;
  const need = unlockLevel(d.unlocks.features, 'breeding');
  const unlocked = () => levelOf(state.xp).level >= need;
  const slots = () => d.effects().barnSlots;
  const full = () => state.eggs.length >= slots();
  const bigger = skillsJson.find((k) => k.effect === 'barnSlots');
  const maxSlots = 1 + (bigger ? bigger.per * bigger.max : 0); // every nest the Bigger Barn skill can add, shown as "to unlock"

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

  const pic = (id: string) => { const s = species.find((x) => x.id === id); return portraitSrc(id, import.meta.env.BASE_URL + 'art/' + (s?.art ?? id) + '.svg'); };
  const rarity = (id: string) => species.find((s) => s.id === id)?.rarity ?? 1;
  const hrs = (ms: number) => (ms >= 3600000 ? +(ms / 3600000).toFixed(1) + ' h' : Math.ceil(ms / 60000) + ' min');
  const recipe = (a: string, b: string) => d.cfg.recipes.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a));

  // The matchmaker machine (D046): two seats, a "?" egg with a hint, the match row, the chips, the lever, the nests.
  const seat = (slot: 'a' | 'b') => {
    const id = pick[slot];
    return '<button class="seat" data-act="unseat" data-slot="' + slot + '">' + (id ? '<span class="pic"><img src="' + pic(id) + '" alt="" /></span>' + name(id) : '<span class="pic empty">+</span>Pick one') + '</button>';
  };
  /** The child's name only when the pair is a recipe whose child is already in the Book. */
  const guess = () => {
    const r = pick.a && pick.b ? recipe(pick.a, pick.b) : undefined;
    return r && state.discovered[r.child] !== undefined ? name(r.child) + '?' : '???';
  };
  /** Hearts, egg time and odds for the seated pair; a recipe (the Book's "said to breed with") is a perfect match. */
  const match = () => {
    const { a, b } = pick;
    if (!a || !b) return 'Seat two to see the match';
    const r = recipe(a, b), v = d.cfg.variants[a] ?? [];
    const kids = r ? [r.child] : a === b ? [a, ...v] : [a, b];
    const ms = kids.map((k) => d.cfg.eggSecondsPerRarity * rarity(k) * d.effects().hatch * 1000);
    const lo = Math.min(...ms), hi = Math.max(...ms);
    const h = r ? 5 : a === b ? 4 : 3;
    const odds = r ? 'a special match!' : a === b ? (v.length ? '1 in ' + Math.round(1 / d.cfg.variantChance) + ' odd colour' : 'a baby just like them') : 'takes after one parent';
    return 'Match <span class="h">' + '❤'.repeat(h) + '♡'.repeat(5 - h) + '</span> · egg in ' + (lo === hi ? hrs(lo) : (lo >= 3600000 ? hrs(lo).replace(' h', '') : hrs(lo)) + '–' + hrs(hi)) + ' · ' + odds;
  };
  const chips = () => '<div class="row">' + species.filter((s) => ownedCount(state, species, s.id) >= 1).map((s) =>
    '<button class="c' + (pick.a === s.id || pick.b === s.id ? ' on' : '') + '" data-act="seat" data-id="' + s.id + '"><span class="pic"><img src="' + pic(s.id) + '" alt="" /></span>' +
    s.name.split(' ')[0] + '<small>x' + ownedCount(state, species, s.id) + '</small></button>').join('') + '</div>';
  const lever = (ok: boolean) => {
    const why = full() ? 'the nests are full' : !pick.a || !pick.b ? 'seat two creatures first'
      : !canPair(state, species, pick.a, pick.b) ? (pick.a === pick.b ? 'two of the same kind need two creatures' : 'you need to own both') : 'the machine does a little dance';
    return '<button class="lever' + (pulling ? ' down' : '') + '" data-act="pair"' + (ok ? '' : ' disabled') + '>Pull the lever!<small>' + why + '</small></button>';
  };
  const nests = () => {
    let h = '';
    for (let i = 0; i < Math.max(maxSlots, slots()); i++) {
      const e = state.eggs[i];
      h += '<span class="nest' + (i >= slots() ? ' locked' : e ? (Date.now() >= e.readyAt ? ' full ready' : ' full') : '') + '"></span>';
    }
    const free = Math.max(0, slots() - state.eggs.length), locked = maxSlots - slots();
    return '<div class="nests">Nests ' + h + '<span>' + free + ' free' + (locked > 0 ? ', ' + locked + ' to unlock' : '') + '</span></div>';
  };
  const puffs = '<i class="puff"></i><i class="puff"></i><i class="puff"></i><i class="puff"></i><i class="puff"></i>';

  const view = () => {
    if (!unlocked()) return '<h2>The Barn</h2><p class="soon">Breeding unlocks at ranch level ' + need + '.</p>';
    const ok = !!pick.a && !!pick.b && canPair(state, species, pick.a, pick.b) && !full();
    return '<h2>The Barn</h2><div class="barn"><div class="stage' + (pulling ? ' go' : '') + '">' + seat('a') +
      '<div class="mid"><div class="q">?</div><div class="guess">' + guess() + '</div>' + (pulling ? puffs : '') + '</div>' + seat('b') +
      '<div class="match">' + match() + '</div></div><div class="pick"><div class="lbl">TAP TWO TO SEAT THEM</div>' + chips() + lever(ok) + nests() +
      state.eggs.map(eggLine).join('') + '<p class="soon">You can also tap two creatures on the ranch.</p></div></div>';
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
      if (pulling && (act === 'seat' || act === 'unseat')) return true; // the pair is fixed while the lever is down
      if (act === 'unseat') { pick[data!.slot as 'a' | 'b'] = ''; sheet.refresh(); return true; }
      if (act === 'seat') { // fill the first free seat; a seated one comes off again unless it can still take the other seat (two of a kind)
        const id = data!.id!, on = pick.a === id || pick.b === id;
        if (on && ((pick.a && pick.b) || ownedCount(state, species, id) < 2)) { if (pick.b === id) pick.b = ''; else pick.a = ''; }
        else if (!pick.a) pick.a = id; else pick.b = id;
        sheet.refresh(); return true;
      }
      if (act === 'pair') { // the lever: the machine shakes and puffs hearts for half a second, then the pair walks to the barn
        if (pulling) return true;
        pulling = true; sheet.refresh();
        window.setTimeout(() => {
          pulling = false;
          if (d.onPair(pick.a, pick.b)) { pick.a = pick.b = ''; if (sheet.showing(view)) sheet.close(); } else { d.toast('Those two could not be found on the ranch.'); if (sheet.showing(view)) sheet.refresh(); }
        }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 520);
        return true;
      }
      return false;
    },
    /** Announces an egg that has become ready. */
    tick() {
      const e = state.eggs.find((x) => Date.now() >= x.readyAt);
      if (e && told !== e.readyAt) { told = e.readyAt; d.toast('An egg is ready to hatch in the barn!'); audio.sfx('eggready'); audio.haptic([20, 40, 20]); }
    },
  };
}
