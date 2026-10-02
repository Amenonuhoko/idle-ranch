import type { State } from './economy.ts';

const KEY = 'idle-ranch-save';

/** Turns stored text into a State. Anything unreadable falls back to a fresh game; new producers are filled in from `fresh`. */
export function parseSave(raw: string | null, fresh: () => State): State {
  try {
    const o = JSON.parse(raw ?? '');
    if (o && o.v === 1 && Number.isFinite(o.coins) && Number.isFinite(o.t)) {
      const f = fresh();
      return { ...f, ...o, owned: { ...f.owned, ...o.owned } };
    }
  } catch { /* corrupt save: start fresh */ }
  return fresh();
}

export function load(fresh: () => State): State {
  try { return parseSave(localStorage.getItem(KEY), fresh); } catch { return fresh(); }
}

export function save(s: State): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked: play on without saving */ }
}
