import { bulkCost, incomeOf, maxAffordable, unitCost, type Producer, type State } from '../game/economy.ts';
import { cropOf, cropRate, cycleSec, MAX_PLOTS, plotCost, progress, type Crop, type Mods } from '../game/crops.ts';
import { fmt, fmtRate } from '../game/format.ts';
import creaturesJson from '../content/creatures.json';
import { portraitSrc } from '../scene/portraits.ts';

const base = import.meta.env.BASE_URL;
/** A producer's portrait, rendered from its 3D model; until that is ready, the SVG its creatures.json row names. */
const art = (p: Producer) => portraitSrc(p.kind, `${base}art/${(creaturesJson as { id: string; art: string }[]).find((c) => c.id === p.kind)?.art ?? p.kind}.svg`);

/** Each gate returns the ranch level that unlocks the thing, or 0 when it is already available. */
export interface Gate { producer(id: string): number; crop(id: string): number; plotCap(): number; plotLevel(n: number): number }
export interface Ctx { state: State; producers: Producer[]; crops: Crop[]; now: () => number; gate?: Gate; mods?: () => Mods }

const lockedRow = (img: string, name: string, level: number) =>
  `<div class="prod locked"><img src="${img}" alt="" /><div class="info"><b>${name}</b><span>Unlocks at ranch level ${level}</span></div></div>`;

const tabs = (tab: string) => `<div class="seg"><button data-act="tab" data-tab="land" ${tab === 'land' ? 'aria-pressed="true"' : ''}>Land</button>
  <button data-act="tab" data-tab="creatures" ${tab === 'creatures' ? 'aria-pressed="true"' : ''}>Creatures</button></div>`;

const buyBtn = (act: string, attrs: string, label: string, cost: number, ok: boolean) =>
  `<button data-act="${act}" ${attrs} ${ok ? '' : 'disabled'}><b>${label}</b><span>${fmt(cost)}</span></button>`;

function creatureRow(c: Ctx, p: Producer): string {
  const need = c.gate?.producer(p.id) ?? 0;
  if (need) return lockedRow(art(p), p.name, need);
  const n = c.state.owned[p.id] ?? 0, coins = c.state.coins;
  const btn =(k: number | 'max') => {
    const cnt = k === 'max' ? maxAffordable(p, n, coins) : k;
    const cost = bulkCost(p, n, Math.max(cnt, 1));
    return buyBtn('buy', `data-id="${p.id}" data-k="${k}"`, k === 'max' ? `Max${cnt ? ' ' + cnt : ''}` : 'x' + k, cost, k === 'max' ? cnt > 0 : coins >= cost);
  };
  return `<div class="prod"><img src="${art(p)}" alt="" /><div class="info"><b>${p.name}</b>
    <span>Owned ${n} · ${fmtRate(incomeOf(p, n))} · next ${fmt(unitCost(p, n))}</span></div><div class="buys">${btn(1)}${btn(10)}${btn('max')}</div></div>`;
}

function landTab(c: Ctx): string {
  const n = c.state.plots.length;
  const cap = c.gate?.plotCap() ?? MAX_PLOTS;
  const next = n >= MAX_PLOTS ? '<p class="soon">Every plot in the field is yours.</p>'
    : n >= cap ? `<div class="prod locked"><div class="info"><b>Plot ${n + 1}</b><span>Unlocks at ranch level ${c.gate!.plotLevel(n + 1)}</span></div></div>`
    : `<div class="prod"><div class="info"><b>Plot ${n + 1}</b><span>A square of soil to plant fruit or flowers</span></div>
       <div class="buys">${buyBtn('plot', '', 'Buy plot', plotCost(n), c.state.coins >= plotCost(n))}</div></div>`;
  const rows = c.state.plots.map((p, i) => {
    const cr = cropOf(c.crops, p);
    return `<button class="plotrow" data-act="edit" data-i="${i}"><b>Plot ${i + 1}</b><span>${cr ? `${cr.name} · ${fmtRate(cropRate(cr, c.mods?.()))}` : 'Bare soil, tap to plant'}</span></button>`;
  }).join('');
  return next + (rows ? `<h3>Your plots</h3>${rows}` : '');
}

export function shopView(c: Ctx, tab: string): string {
  return `<h2>Shop</h2>${tabs(tab)}${tab === 'land' ? landTab(c) : c.producers.filter((p) => !p.bred).map((p) => creatureRow(c, p)).join('')}`;
}

/** Planting sheet for one plot: what is growing and the crops you can switch to. */
export function plotView(c: Ctx, i: number): string {
  const p = c.state.plots[i];
  if (!p) return '';
  const cur = cropOf(c.crops, p);
  const pct = cur ? Math.floor(progress(p, cur, c.now(), c.mods?.()) * 100) : 0;
  const head = cur ? `<p class="soon">${cur.name} is ${pct >= 100 ? 'ripe: tap the plot to harvest, or it harvests itself' : `growing, ${pct}%`}.</p>` : '<p class="soon">Pick something to plant. It replants itself after every harvest.</p>';
  const rows = c.crops.map((cr) => c.gate?.crop(cr.id) ? lockedRow('', cr.name, c.gate.crop(cr.id)) : `<div class="prod"><div class="info"><b>${cr.name} <i class="tag">${cr.kind}</i></b>
    <span>${fmt(cr.yield * (c.mods?.().yield ?? 1))} every ${Math.round(cycleSec(cr, c.mods?.()))}s · ${fmtRate(cropRate(cr, c.mods?.()))}</span></div>
    <div class="buys">${cur?.id === cr.id ? '<button disabled><b>Planted</b></button>' : buyBtn('plant', `data-i="${i}" data-crop="${cr.id}"`, cur ? 'Switch' : 'Plant', cr.seedCost, c.state.coins >= cr.seedCost)}</div></div>`).join('');
  return `<h2>Plot ${i + 1}</h2>${head}${rows}`;
}
