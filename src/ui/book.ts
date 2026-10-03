import type { State } from '../game/economy.ts';
import type { Species } from '../game/book.ts';
import type { Achievement } from '../game/achievements.ts';
import { stickerSvg } from './stickers.ts';
import { portraitSrc, turntable } from '../scene/portraits.ts';
import './book.css';

const base = import.meta.env.BASE_URL;
/** A species picture: rendered from its 3D model, the old SVG until that is ready. Unknown ones are blacked out by CSS. */
const pic = (s: Species) => portraitSrc(s.id, base + 'art/' + s.art + '.svg');

export interface BookCtx { state: State; species: Species[]; achievements: Achievement[]; partners: (id: string) => string[] }

const dots = (n: number) => '<span class="dots" aria-label="rarity ' + n + ' of 3">' + [1, 2, 3].map((i) => '<i' + (i <= n ? ' class="on"' : '') + '></i>').join('') + '</span>';
const seg = (tab: string) => '<div class="seg"><button data-act="booktab" data-tab="book"' + (tab === 'book' ? ' aria-pressed="true"' : '') + '>Creatures</button>' +
  '<button data-act="booktab" data-tab="stickers"' + (tab === 'stickers' ? ' aria-pressed="true"' : '') + '>Stickers</button></div>';

/** The collection grid: art for creatures you have met, silhouettes for the rest. */
export function bookView(c: BookCtx): string {
  const found = c.species.filter((s) => s.id in c.state.discovered).length;
  const cards = c.species.map((s) => {
    const img = '<img src="' + pic(s) + '" alt="" />';
    return s.id in c.state.discovered
      ? '<button class="bcard" data-act="species" data-id="' + s.id + '">' + img + '<b>' + s.name + '</b>' + dots(s.rarity) + '</button>'
      : '<button class="bcard unknown" data-act="species" data-id="' + s.id + '">' + img + '<b>???</b>' + dots(s.rarity) + '</button>';
  }).join('');
  return '<h2>Creature Book</h2>' + seg('book') + '<div class="bar big"><i style="width:' + (found / c.species.length) * 100 + '%"></i></div>' +
    '<p class="soon">Discovered ' + found + ' of ' + c.species.length + '. Tap a creature to read about it.</p><div class="bgrid">' + cards + '</div>';
}

// ---- the Codex page (M004 WP5, D046): a journal page with the 3D model on a turntable and Barnaby Pocket's lore ----
const FRAMES = 24, FPS = 10, DRAG_PX = 10; // one turn in 2.4 s; a finger moves one frame per 10 px
const ZOOM: Record<string, number> = { phoenix: 1.5, ash_phoenix: 1.5 }; // long tails make these small in a turntable
const RARITY = ['', 'common', 'uncommon', 'rare'];
const TEASER = 'Ooh, that one. I have heard rumours, and the rumours are not talking. Find the right pair and see for yourself.';

/** The running turntable. The sheet redraws the page four times a second and may swap the canvas node, so the timer looks the canvas up
 *  on every tick and keeps its own frame count; once no canvas for this creature is on screen (closed, Back, another page) it stops.
 *  Nothing goes into the game's per-frame loop. */
interface Spin { id: string; still: HTMLImageElement; frames: HTMLImageElement[] | null; i: number; timer: number; drawn?: HTMLImageElement; cv?: HTMLCanvasElement; drag?: { x: number; i: number } }
let spin: Spin | null = null;

function stopSpin() { if (spin) clearInterval(spin.timer); spin = null; }

function startSpin(s: Species) {
  if (spin?.id === s.id) return; // a redraw: keep turning
  stopSpin();
  const me: Spin = { id: s.id, still: new Image(), frames: null, i: 0, timer: 0 };
  me.still.src = pic(s); // shown until the frames are ready, and for good without WebGL
  turntable(s.id, FRAMES, ZOOM[s.id] ?? 1).then((urls) => { me.frames = urls.map((u) => Object.assign(new Image(), { src: u })); }, () => {});
  me.timer = window.setInterval(tick, 1000 / FPS);
  spin = me;
  hookDrag();
}

function tick() {
  const me = spin!, cv = document.querySelector<HTMLCanvasElement>('#sheet canvas.spin');
  if (!cv || cv.dataset.id !== me.id) return stopSpin();
  if (me.frames && !me.drag && !matchMedia('(prefers-reduced-motion: reduce)').matches) me.i = (me.i + 1) % me.frames.length; // reduced motion: still, drag to turn
  const f = me.frames?.[me.i], im = f?.complete ? f : me.still;
  if (!im.complete || !im.naturalWidth || (im === me.drawn && cv === me.cv)) return;
  const g = cv.getContext('2d')!;
  g.clearRect(0, 0, cv.width, cv.height);
  g.drawImage(im, 0, 0, cv.width, cv.height);
  me.drawn = im; me.cv = cv;
}

/** Drag sideways on the model to turn it by hand (vertical drags still scroll the page: touch-action pan-y). Hooked once. */
let hooked = false;
function hookDrag() {
  if (hooked) return;
  hooked = true;
  document.addEventListener('pointerdown', (e) => {
    const t = e.target as Element;
    if (!spin?.frames || !t.matches?.('canvas.spin')) return;
    spin.drag = { x: e.clientX, i: spin.i };
    t.setPointerCapture(e.pointerId);
  });
  document.addEventListener('pointermove', (e) => {
    const d = spin?.drag, n = spin?.frames?.length;
    if (!d || !n) return;
    spin!.i = (((d.i - Math.round((e.clientX - d.x) / DRAG_PX)) % n) + n) % n;
  });
  const up = () => { if (spin) spin.drag = undefined; };
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
}

/** One Codex page: the creature turning on its plinth, Barnaby's pitch, three fun facts, habitat and breeding partners.
 *  Creatures not met yet get a silhouette, "???" and one teaser line instead. */
export function speciesView(c: BookCtx, id: string): string {
  const idx = c.species.findIndex((x) => x.id === id), s = c.species[idx];
  if (!s) return bookView(c);
  const known = (sp: Species) => sp.id in c.state.discovered;
  const top = '<div class="cx-top"><button class="back" data-act="bookback">&lsaquo; Book</button><span>No. ' + String(idx + 1).padStart(3, '0') + ' &middot; ' + RARITY[s.rarity] + '</span></div>';
  const says = '<p class="cx-says"><i class="cx-barnaby" aria-hidden="true"></i><span><b>Barnaby Pocket</b>, travelling merchant, says:</span></p>';
  if (!known(s)) {
    stopSpin();
    return '<h2>???</h2><div class="codex">' + top + '<div class="cx-stage unknown"><img src="' + pic(s) + '" alt="" /></div>' + says +
      '<p class="cx-lore">' + TEASER + '</p><p class="habitat"><b>Habitat</b> ???</p></div>';
  }
  startSpin(s);
  const owned = c.state.owned[s.producer ?? s.id] ?? 0;
  const chips = c.partners(id).map((pid) => c.species.find((x) => x.id === pid)).filter((p): p is Species => !!p).map((p) =>
    '<button class="cx-chip' + (known(p) ? '' : ' unknown') + '" data-act="species" data-id="' + p.id + '"><img src="' + pic(p) + '" alt="" />' + (known(p) ? p.name : '???') + '</button>').join('');
  return '<h2>' + s.name + '</h2><div class="codex">' + top +
    '<div class="cx-stage"><canvas class="spin" data-id="' + s.id + '" width="192" height="192" aria-label="' + s.name + ', turning"></canvas>' +
    '<span class="cx-hint">&#8634; drag to spin</span>' + (owned ? '<span class="cx-stamp">x' + owned + ' on ranch</span>' : '') + '</div>' + says +
    '<h3>Lore</h3><p class="cx-lore">' + s.lore + '</p><h3>Fun facts</h3><ol class="cx-facts">' + s.facts.map((f) => '<li>' + f + '</li>').join('') + '</ol>' +
    '<p class="habitat"><b>Habitat</b> ' + s.habitat + '</p><h3>Said to breed with</h3><div class="cx-chips">' + (chips || '???') + '</div></div>';
}

/** The sticker book. */
export function stickersView(c: BookCtx): string {
  const got = c.achievements.filter((a) => a.id in c.state.achieved).length;
  const cells = c.achievements.map((a) => {
    const ok = a.id in c.state.achieved;
    return '<div class="stk' + (ok ? '' : ' off') + '">' + stickerSvg(a.icon, a.id, ok, 60) + '<b>' + (ok ? a.name : '???') + '</b><small>' + a.desc + '</small></div>';
  }).join('');
  return '<h2>Sticker book</h2>' + seg('stickers') + '<p class="soon">' + got + ' of ' + c.achievements.length + ' stickers. They arrive on their own as you play.</p><div class="sgrid">' + cells + '</div>';
}
