// The barn: pick two creatures, an egg appears, it hatches into something new. Sheet UI over src/game/breeding.ts.
import type { State } from './game/economy.ts';
import { canPair, eggLeftMs, hatch, ownedCount, startEgg, type BreedCfg } from './game/breeding.ts';
import type { Species } from './game/book.ts';
import { levelOf, unlockLevel, type Unlocks } from './game/progress.ts';
import type { Sheet } from './ui/sheet.ts';
import type { Effects } from './game/skills.ts';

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

const eggSvg = (pct: number, ready: boolean) =>
  '<svg viewBox="0 0 64 80" width="64" height="80" aria-hidden="true"><ellipse cx="32" cy="76" rx="20" ry="3.500" fill="#2c1f3a" opacity=".15"/>' +
  '<path d="M32 4C18 4 8 28 8 46a24 24 0 0 0 48 0C56 28 46 4 32 4z" fill="' + (ready ? '#ffe9a8' : '#e7defa') + '" stroke="#5b4636" stroke-width="3"/>' +
  '<circle cx="24" cy="38" r="4" fill="#c7b5ee"/><circle cx="40" cy="48" r="5" fill="#f4b6d2"/><circle cx="28" cy="58" r="3.500" fill="#8fd3e8"/>' +
  (ready ? '<path d="M18 30l8 6-6 6 10 4" fill="none" stroke="#5b4636" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/>' : '') +
  '<rect x="10" y="68" width="44" height="5" rx="2.500" fill="#d9d2cf"/><rect x="10" y="68" width="' + 44 * pct + '" height="5" rx="2.500" fill="#8fcf9a"/></svg>';

const mmss = (ms: number) => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

export function setupBarn(d: BarnDeps) {
  const { state, species, sheet } = d;
  let a = '', b = '';
  let told = 0; // readyAt of the egg we already announced

  const name = (id: string) => species.find((s) => s.id === id)?.name ?? id;
  const level = () => levelOf(state.xp).level;
  const need = unlockLevel(d.unlocks.features, 'breeding');

  const chips = (which: 'a' | 'b', sel: string) => {
    const mine = species.filter((s) => ownedCount(state, species, s.id) > 0);
    if (!mine.length) return '<p class="soon">You do not own any creatures yet.</p>';
    return '<div class="chips">' + mine.map((s) => '<button class="chip' + (s.id === sel ? ' on' : '') + '" data-act="pick' + which.toUpperCase() + '" data-id="' + s.id + '">' + s.name + ' <i>x' + ownedCount(state, species, s.id) + '</i></button>').join('') + '</div>';
  };

  const view = () => {
    if (level() < need) return '<h2>The Barn</h2><p class="soon">Unlocks at ranch level ' + need + '. Pair two creatures and an egg hatches into something new.</p>';
    const now = Date.now();
    const egg = state.eggs[0];
    if (egg) {
      const left = eggLeftMs(egg, now), ready = left <= 0;
      const total = d.cfg.eggSecondsPerRarity * (species.find((s) => s.id === egg.child)?.rarity ?? 1) * d.effects().hatch * 1000;
      const pct = ready ? 1 : 1 - left / total;
      return '<h2>The Barn</h2><div class="egg">' + eggSvg(Math.max(0.02, Math.min(1, pct)), ready) + '<div class="info"><b>' + (ready ? 'It is ready!' : 'Hatching...') + '</b>' +
        '<span>' + name(egg.a) + ' + ' + name(egg.b) + (ready ? '' : ' · ' + mmss(left) + ' left') + '</span><span>Nobody knows what it will be yet.</span></div>' +
        (ready ? '<button class="collect" data-act="hatch">Hatch</button>' : '') + '</div>';
    }
    const ok = a && b && canPair(state, species, a, b);
    return '<h2>The Barn</h2><p class="soon">Pick two creatures. Different kinds make something special; two of the same make a baby, sometimes in a new colour. Your creatures stay with you.</p>' +
      '<h3>First parent</h3>' + chips('a', a) + '<h3>Second parent</h3>' + chips('b', b) +
      '<button class="collect pair" data-act="pair" ' + (ok ? '' : 'disabled') + '>Pair them</button>' +
      (a && b && !ok ? '<p class="soon">Two of the same kind need two creatures.</p>' : '');
  };

  return {
    openBarn() { sheet.open(view); },
    handle(act: string, data: DOMStringMap): boolean {
      if (act === 'pickA') { a = data.id!; sheet.refresh(); return true; }
      if (act === 'pickB') { b = data.id!; sheet.refresh(); return true; }
      if (act === 'pair') {
        if (startEgg(state, d.cfg, species, a, b, Date.now(), Math.random, { slots: d.effects().barnSlots, hatch: d.effects().hatch })) { d.toast('An egg is in the barn!'); d.save(); a = ''; b = ''; }
        sheet.refresh();
        return true;
      }
      if (act === 'hatch') {
        const out = hatch(state, species, 0, Date.now());
        if (out) { d.toast('Hatched: ' + name(out.child) + '!'); d.onHatched(out.child, out.isNew); d.save(); }
        sheet.refresh();
        return true;
      }
      return false;
    },
    /** Announces an egg that has become ready. */
    tick() {
      const e = state.eggs[0];
      if (e && Date.now() >= e.readyAt && told !== e.readyAt) { told = e.readyAt; d.toast('An egg is ready to hatch in the barn!'); }
    },
  };
}
