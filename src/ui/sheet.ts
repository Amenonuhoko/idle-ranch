import { fmt, fmtDuration } from '../game/format.ts';

export interface Sheet {
  /** Shows a floating panel; `render` returns its HTML and is re-run by `refresh`. */
  open(render: () => string): void;
  refresh(): void;
  close(): void;
  isOpen(): boolean;
  /** Whether `render` is the panel on screen now. */
  showing(render: () => string): boolean;
  welcome(gain: number, awayMs: number): void;
}

/** Turns the children of `cur` into those of `next` while keeping every node that has the same tag in the same place, so only the text
 *  and attributes that changed are written. A redraw then never replays the panel's pop, never loses the scroll position, and never
 *  replaces the button under a finger mid-press (which lost the press). */
function patch(cur: Node, next: Node) {
  const have = cur.childNodes, want = Array.from(next.childNodes);
  want.forEach((n, i) => {
    const o = have[i];
    if (!o) cur.appendChild(n);
    else if (o.nodeName !== n.nodeName) cur.replaceChild(n, o);
    else if (!(o instanceof Element)) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; }
    else {
      const e = n as Element;
      for (const a of Array.from(o.attributes)) if (!e.hasAttribute(a.name)) o.removeAttribute(a.name);
      for (const a of Array.from(e.attributes)) if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value);
      patch(o, n);
    }
  });
  while (have.length > want.length) cur.lastChild!.remove();
}

/** One floating wooden panel over the game. Buttons carry data-act (plus any data-*), delegated to `onAct`; data-close dismisses. */
export function createSheet(root: HTMLElement, onAct: (act: string, data: DOMStringMap, el: HTMLElement) => void): Sheet {
  const el = document.createElement('div');
  el.id = 'sheet';
  el.hidden = true;
  root.appendChild(el);
  let render: (() => string) | null = null;
  let last = ''; // the markup on screen; a redraw that would change nothing touches nothing

  const close = () => { render = null; last = ''; el.hidden = true; el.innerHTML = ''; };
  /** Opening builds the sheet new (it pops in, scrolled to the top). A redraw of the open sheet (four times a second while the game runs)
   *  patches the panel in place: rebuilding it made a growing plot's sheet, whose percentage changes nearly every redraw, keep jumping. */
  const draw = (fresh: boolean) => {
    if (!render) return;
    const html = '<button class="x" data-close aria-label="Close">✕</button>' + render();
    const panel = el.querySelector('.panel');
    if (fresh || !panel) el.innerHTML = '<div class="backdrop" data-close></div><div class="panel">' + html + '</div>';
    else if (html !== last) { const t = document.createElement('div'); t.innerHTML = html; patch(panel, t); }
    last = html;
    el.hidden = false;
  };
  el.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.dataset.close !== undefined) return close();
    const b = t.closest<HTMLButtonElement>('[data-act]');
    if (b && !b.disabled) onAct(b.dataset.act!, b.dataset, b);
  });

  return {
    open(r) { render = r; draw(true); },
    refresh() { draw(false); },
    close,
    isOpen: () => !el.hidden,
    showing: (r) => render === r,
    welcome(gain, awayMs) {
      this.open(() => `<h2>Welcome back!</h2><div class="welcome"><p>Your ranch kept working for ${fmtDuration(awayMs)}.</p>
        <div class="gain">+${fmt(gain)} coins</div><button class="collect" data-close>Collect</button></div>`);
    },
  };
}
