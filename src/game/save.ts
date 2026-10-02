import type { State } from './economy.ts';

const KEY = 'idle-ranch-save';

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
/** Saved values win; anything the save lacks (a field added in a newer version) comes from the defaults, also inside nested objects. */
export function mergeDefaults<T>(defaults: T, saved: Record<string, unknown>): T {
  const out: Record<string, unknown> = { ...(defaults as Record<string, unknown>) };
  for (const k of Object.keys(saved)) out[k] = isObj(saved[k]) && isObj((defaults as Record<string, unknown>)[k]) ? mergeDefaults((defaults as Record<string, unknown>)[k], saved[k] as Record<string, unknown>) : saved[k];
  return out as T;
}

/** Turns stored text into a State. Anything unreadable falls back to a fresh game; new producers are filled in from `fresh`. */
export function parseSave(raw: string | null, fresh: () => State): State {
  try {
    const o = JSON.parse(raw ?? '');
    if (o && o.v === 1 && Number.isFinite(o.coins) && Number.isFinite(o.t)) {
      return mergeDefaults(fresh(), o);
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
