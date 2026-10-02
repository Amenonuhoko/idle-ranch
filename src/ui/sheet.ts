import { bulkCost, incomeOf, maxAffordable, unitCost, type Producer, type State } from '../game/economy.ts';
import { fmt, fmtDuration, fmtRate } from '../game/format.ts';

const base = import.meta.env.BASE_URL;

export interface Sheet {
  open(stop: string): void;
  refresh(): void;
  welcome(gain: number, awayMs: number, onCollect: () => void): void;
}

/** Bottom sheets over the ranch: buy creatures for a stop, and the welcome-back summary. Plain DOM, rendered from state. */
export function createSheet(root: HTMLElement, ps: Producer[], state: State, onBuy: (id: string, k: number | 'max') => void): Sheet {
  const el = document.createElement('div');
  el.id = 'sheet';
  el.hidden = true;
  root.appendChild(el);
  let stop: string | null = null;
  let modal = false;
  let last = ''; // only touch the DOM when the markup changed, so a press is never swallowed by a re-render

  const close = () => { stop = null; modal = false; last = ''; el.hidden = true; el.innerHTML = ''; };
  el.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.dataset.close !== undefined) return close();
    const b = t.closest<HTMLButtonElement>('button[data-buy]');
    if (b && !b.disabled) onBuy(b.dataset.buy!, b.dataset.k === 'max' ? 'max' : Number(b.dataset.k));
  });

  const row = (p: Producer) => {
    const n = state.owned[p.id] ?? 0;
    const buyBtn = (k: number | 'max') => {
      const cnt = k === 'max' ? maxAffordable(p, n, state.coins) : k;
      const cost = k === 'max' ? bulkCost(p, n, Math.max(cnt, 1)) : bulkCost(p, n, k);
      const ok = k === 'max' ? cnt > 0 : state.coins >= cost;
      return `<button data-buy="${p.id}" data-k="${k}" ${ok ? '' : 'disabled'}><b>${k === 'max' ? `Max${cnt ? ' ' + cnt : ''}` : 'x' + k}</b><span>${fmt(cost)}</span></button>`;
    };
    return `<div class="prod"><img src="${base}art/${p.kind}.svg" alt="" /><div class="info"><b>${p.name}</b>
      <span>Owned ${n} · ${fmtRate(incomeOf(p, n))} · next ${fmt(unitCost(p, n))}</span></div>
      <div class="buys">${buyBtn(1)}${buyBtn(10)}${buyBtn('max')}</div></div>`;
  };

  const render = () => {
    if (modal || stop === null) return;
    const mine = ps.filter((p) => p.stop === stop);
    const html = `<div class="backdrop" data-close></div><div class="panel"><div class="grab"></div><h2>${stop}</h2>` +
      (mine.length ? mine.map(row).join('') : '<p class="soon">Nothing lives here yet. This stop unlocks later.</p>') + '</div>';
    if (html !== last) { el.innerHTML = html; last = html; }
    el.hidden = false;
  };

  return {
    open(s) { stop = s; modal = false; render(); },
    refresh: render,
    welcome(gain, awayMs, onCollect) {
      modal = true; stop = null; last = '';
      el.innerHTML = `<div class="backdrop"></div><div class="panel welcome"><h2>Welcome back!</h2><p>Your ranch kept working for ${fmtDuration(awayMs)}.</p>
        <div class="gain">+${fmt(gain)} coins</div><button class="collect" data-collect>Collect</button></div>`;
      el.hidden = false;
      el.querySelector('[data-collect]')!.addEventListener('click', () => { onCollect(); close(); });
    },
  };
}
