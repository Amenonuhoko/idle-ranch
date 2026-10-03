import type { State } from '../game/economy.ts';
import type { Species } from '../game/book.ts';
import type { Achievement } from '../game/achievements.ts';
import { stickerSvg } from './stickers.ts';
import { portraitSrc } from '../scene/portraits.ts';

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
      : '<div class="bcard unknown">' + img + '<b>???</b>' + dots(s.rarity) + '</div>';
  }).join('');
  return '<h2>Creature Book</h2>' + seg('book') + '<div class="bar big"><i style="width:' + (found / c.species.length) * 100 + '%"></i></div>' +
    '<p class="soon">Discovered ' + found + ' of ' + c.species.length + '. Tap a creature to read about it.</p><div class="bgrid">' + cards + '</div>';
}

/** One field-guide page. */
export function speciesView(c: BookCtx, id: string): string {
  const s = c.species.find((x) => x.id === id);
  if (!s) return bookView(c);
  const name = (sid: string) => { const o = c.species.find((x) => x.id === sid); return o && o.id in c.state.discovered ? o.name : '???'; };
  const owned = c.state.owned[s.producer ?? s.id] ?? 0;
  return '<h2>' + s.name + '</h2><button class="back" data-act="bookback">&lsaquo; Book</button><div class="page"><img class="portrait" src="' + pic(s) + '" alt="" />' + dots(s.rarity) +
    '<p class="habitat"><b>Habitat</b> ' + s.habitat + '</p><p class="blurb">' + s.blurb + '</p>' +
    (owned ? '<p class="habitat"><b>On your ranch</b> ' + owned + '</p>' : '') +
    '<p class="habitat"><b>Said to breed with</b> ' + (c.partners(id).map(name).join(', ') || '???') + '</p></div>';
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
