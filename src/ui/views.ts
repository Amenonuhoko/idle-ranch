import { bulkCost, incomeOf, maxAffordable, type Producer, type State } from '../game/economy.ts';
import { cropOf, cropRate, cycleSec, MAX_PLOTS, plotCost, progress, type Crop, type Mods } from '../game/crops.ts';
import { fmt, fmtRate } from '../game/format.ts';
import creaturesJson from '../content/creatures.json';
import { portraitSrc } from '../scene/portraits.ts';
import './shop.css';

const base = import.meta.env.BASE_URL;
const creatures = creaturesJson as { id: string; art: string; producer?: string; quip?: string }[];
/** A producer's portrait, rendered from its 3D model; until that is ready, the SVG its creatures.json row names. */
const art = (p: Producer) => portraitSrc(p.kind, `${base}art/${creatures.find((c) => c.id === p.kind)?.art ?? p.kind}.svg`);

/** Each gate returns the ranch level that unlocks the thing, or 0 when it is already available. */
export interface Gate { producer(id: string): number; crop(id: string): number; plotCap(): number; plotLevel(n: number): number }
export interface Ctx { state: State; producers: Producer[]; crops: Crop[]; now: () => number; gate?: Gate; mods?: () => Mods }

/** What Barnaby Pocket says in the shop: the quip of the last creature bought (main sets `said` to its producer id), else a greeting. */
export const shopTalk = { said: '' };
const GREET: Record<string, string> = {
  creatures: 'Fresh critters! Barely sticky. Don\'t ask where I get them.',
  land: 'Dirt! Premium dirt, hand-patted. Plant something nice in it.',
};

const RING: Record<string, string> = { slime: '#c7b5ee', drake: '#8fcf9a', unicorn: '#f4b6d2', phoenix: '#ffc08a' };
const CROP: Record<string, [string, string]> = { daisy: ['🌼', '#fff1a8'], strawberry: ['🍓', '#ffc9c9'], pumpkin: ['🎃', '#ffd9a8'], sunflower: ['🌻', '#ffe58a'] };
const coin = '<i class="cn"></i>';
const pic = (inner: string, ring: string) => `<span class="pic" style="--ring:${ring}"><i>${inner}</i></span>`;
const cropPic = (id: string) => pic(`<i class="emo">${CROP[id]?.[0] ?? '🌱'}</i>`, CROP[id]?.[1] ?? '#d9ecc4');
const bar = (pct: number) => `<i class="rp${pct >= 100 ? ' ripe' : ''}"><i style="width:${pct}%"></i></i>`;
const secs = (s: number) => (s < 120 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`);

const lockedRow = (picHtml: string, name: string, level: number, more = '') =>
  `<div class="card locked"><div class="top">${picHtml}<div class="info"><b>${name}</b><span>Unlocks at ranch level ${level}</span>${more}</div></div></div>`;

const tabs = (tab: string) => `<div class="seg"><button data-act="tab" data-tab="land" ${tab === 'land' ? 'aria-pressed="true"' : ''}>Land</button>
  <button data-act="tab" data-tab="creatures" ${tab === 'creatures' ? 'aria-pressed="true"' : ''}>Creatures</button></div>`;

const buyBtn = (act: string, attrs: string, label: string, cost: number, ok: boolean) =>
  `<button data-act="${act}" ${attrs} ${ok ? '' : 'disabled'}><b>${label}</b><span>${coin}${fmt(cost)}</span></button>`;

function creatureRow(c: Ctx, p: Producer): string {
  const need = c.gate?.producer(p.id) ?? 0;
  const face = pic(`<img src="${art(p)}" alt="" />`, RING[p.id] ?? '#c7b5ee');
  if (need) return lockedRow(face, p.name, need);
  const n = c.state.owned[p.id] ?? 0, coins = c.state.coins, inc = incomeOf(p, n);
  const btn = (k: number | 'max') => {
    const cnt = k === 'max' ? maxAffordable(p, n, coins) : k;
    const cost = bulkCost(p, n, Math.max(cnt, 1));
    return buyBtn('buy', `data-id="${p.id}" data-k="${k}"`, k === 'max' ? `Max${cnt ? ' ' + cnt : ''}` : 'x' + k, cost, k === 'max' ? cnt > 0 : coins >= cost);
  };
  return `<div class="card"><div class="top">${face}<div class="info"><b>${p.name}</b>
    <span>Owned ${n}${n ? ` · ${fmtRate(inc)} · ${fmtRate(inc / n)} each` : ` · ${fmtRate(incomeOf(p, 1))} each`}</span></div></div>
    <div class="buys">${btn(1)}${btn(10)}${btn('max')}</div></div>`;
}

function landTab(c: Ctx): string {
  const n = c.state.plots.length, m = c.mods?.(), now = c.now();
  const cap = c.gate?.plotCap() ?? MAX_PLOTS;
  const soil = pic('<i class="emo">🌱</i>', '#d9ecc4');
  const next = n >= MAX_PLOTS ? '<p class="soon">Every plot in the field is yours.</p>'
    : n >= cap ? lockedRow(soil, `Plot ${n + 1}`, c.gate!.plotLevel(n + 1))
    : `<div class="card"><div class="top">${soil}<div class="info"><b>Plot ${n + 1}</b><span>A square of soil to plant fruit or flowers</span></div></div>
       <div class="buys">${buyBtn('plot', '', 'Buy plot', plotCost(n), c.state.coins >= plotCost(n))}</div></div>`;
  const rows = c.state.plots.map((p, i) => {
    const cr = cropOf(c.crops, p);
    return `<button class="plotrow" data-act="edit" data-i="${i}">${cr ? cropPic(cr.id) : pic('<i class="emo">🟫</i>', '#e8d9c4')}<b>Plot ${i + 1}<span>${cr
      ? `${cr.name} · ${fmtRate(cropRate(cr, m))}` : 'Bare soil, tap to plant'}</span></b>${cr ? bar(Math.floor(progress(p, cr, now, m) * 100)) : ''}</button>`;
  }).join('');
  return next + (rows ? `<h3>Your plots</h3>${rows}` : '');
}

export function shopView(c: Ctx, tab: string): string {
  const quip = tab === 'creatures' && creatures.find((x) => x.producer === shopTalk.said)?.quip;
  return `<h2>Shop</h2><div class="shop"><div class="mer"><i class="cx-barnaby"></i><p>"${quip || GREET[tab] || GREET.creatures}"</p></div>${tabs(tab)}${
    tab === 'land' ? landTab(c) : c.producers.filter((p) => !p.bred).map((p) => creatureRow(c, p)).join('')}</div>`;
}

/** The maths of one crop made visual: a coin stack for the harvest, a bar for the wait, the rate, and how it compares to the first crop. */
function cropMaths(c: Ctx, cr: Crop, m: Mods | undefined, longest: number): string {
  const y = cr.yield * (m?.yield ?? 1), s = Math.round(cycleSec(cr, m)), first = c.crops[0];
  const x = cropRate(cr, m) / cropRate(first, m);
  const vs = cr === first ? 'The starter crop' : `x${x < 10 ? +x.toFixed(1) : fmt(Math.round(x))} more than ${first.name}`;
  return `<div class="math"><i class="stk">${coin.repeat(Math.min(5, Math.max(1, Math.ceil(Math.log10(y)))))}</i>
    <span><b>${fmt(y)}</b> coins every <b>${secs(s)}</b><i class="cyc"><i style="width:${Math.max(8, Math.round((s / longest) * 100))}%"></i></i></span></div>
    <div class="chips"><em>= ${fmtRate(cropRate(cr, m))}</em><em class="vs">${vs}</em></div>`;
}

/** Planting sheet for one plot: what is growing and the crops you can switch to. */
export function plotView(c: Ctx, i: number): string {
  const p = c.state.plots[i];
  if (!p) return '';
  const cur = cropOf(c.crops, p), m = c.mods?.();
  const pct = cur ? Math.floor(progress(p, cur, c.now(), m) * 100) : 0;
  const longest = Math.max(...c.crops.map((cr) => cycleSec(cr, m)));
  const head = cur ? `<div class="now">${cropPic(cur.id)}<p>${cur.name} is ${pct >= 100 ? 'ripe: tap the plot to harvest, or it harvests itself' : `growing, ${pct}%`}.${bar(pct)}</p></div>`
    : '<p class="soon">Pick something to plant. It replants itself after every harvest.</p>';
  const rows = c.crops.map((cr) => c.gate?.crop(cr.id) ? lockedRow(cropPic(cr.id), cr.name, c.gate.crop(cr.id), cropMaths(c, cr, m, longest))
    : `<div class="card${cur?.id === cr.id ? ' here' : ''}"><div class="top">${cropPic(cr.id)}<div class="info"><b>${cr.name} <i class="tag">${cr.kind}</i></b>${cropMaths(c, cr, m, longest)}</div></div>
    <div class="buys">${cur?.id === cr.id ? '<button disabled class="on"><b>Planted</b><span>growing here</span></button>'
      : buyBtn('plant', `data-i="${i}" data-crop="${cr.id}"`, cur ? 'Switch' : 'Plant', cr.seedCost, c.state.coins >= cr.seedCost)}</div></div>`).join('');
  return `<h2>Plot ${i + 1}</h2><div class="shop plot">${head}${rows}</div>`;
}

/** A little coin burst over a buy button that worked: plays once (CSS) and removes itself. Lives outside the sheet, so a redraw or the
 *  plot sheet opening right after a plot purchase does not cut it short. */
export function coinBurst(r: DOMRect, label: string) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const b = document.createElement('div');
  b.className = 'cburst';
  b.style.left = r.left + r.width / 2 + 'px';
  b.style.top = r.top + 'px';
  b.innerHTML = `<b>${label}</b>` + '<i></i>'.repeat(6);
  document.body.appendChild(b);
  window.setTimeout(() => b.remove(), 900);
}
