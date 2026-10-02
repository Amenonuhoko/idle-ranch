import { fmt, fmtDuration } from '../game/format.ts';

export interface Sheet {
  /** Shows a bottom sheet; `render` returns its HTML and is re-run by `refresh`. */
  open(render: () => string): void;
  refresh(): void;
  close(): void;
  isOpen(): boolean;
  welcome(gain: number, awayMs: number): void;
}

/** One bottom sheet over the game. Buttons carry data-act (plus any data-*), delegated to `onAct`; data-close dismisses. */
export function createSheet(root: HTMLElement, onAct: (act: string, data: DOMStringMap) => void): Sheet {
  const el = document.createElement('div');
  el.id = 'sheet';
  el.hidden = true;
  root.appendChild(el);
  let render: (() => string) | null = null;
  let last = ''; // only touch the DOM when the markup changed, so a press is never swallowed by a re-render

  const close = () => { render = null; last = ''; el.hidden = true; el.innerHTML = ''; };
  const draw = (keepScroll: boolean) => {
    if (!render) return;
    const html = `<div class="backdrop" data-close></div><div class="panel"><div class="grab"></div>${render()}</div>`;
    if (html !== last) {
      const top = el.querySelector('.panel')?.scrollTop ?? 0; // a redraw must not throw the reader back to the top
      el.innerHTML = html; last = html;
      const p = el.querySelector('.panel');
      if (p && keepScroll) p.scrollTop = top;
    }
    el.hidden = false;
  };
  el.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.dataset.close !== undefined) return close();
    const b = t.closest<HTMLButtonElement>('[data-act]');
    if (b && !b.disabled) onAct(b.dataset.act!, b.dataset);
  });

  return {
    open(r) { render = r; last = ''; draw(false); },
    refresh() { draw(true); },
    close,
    isOpen: () => !el.hidden,
    welcome(gain, awayMs) {
      this.open(() => `<div class="welcome"><h2>Welcome back!</h2><p>Your ranch kept working for ${fmtDuration(awayMs)}.</p>
        <div class="gain">+${fmt(gain)} coins</div><button class="collect" data-close>Collect</button></div>`);
    },
  };
}
