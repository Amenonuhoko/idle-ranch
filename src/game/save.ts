import type { State } from './economy.ts';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
export const KEY = 'idle-ranch-save', BACKUP_KEY = 'idle-ranch-save-backup', REPLACED_KEY = 'idle-ranch-save-replaced';

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
/** Saved values win; anything the save lacks (a field added in a newer version) comes from the defaults, also inside nested objects. */
export function mergeDefaults<T>(defaults: T, saved: Record<string, unknown>): T {
  const out: Record<string, unknown> = { ...(defaults as Record<string, unknown>) };
  for (const k of Object.keys(saved)) if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') out[k] = isObj(saved[k]) && isObj((defaults as Record<string, unknown>)[k]) ? mergeDefaults((defaults as Record<string, unknown>)[k], saved[k] as Record<string, unknown>) : saved[k];
  return out as T;
}

/** The parsed save if it is one this version can read (v 1, finite coins and t), else null. */
const read = (raw: string | null): Record<string, unknown> | null => {
  try { const o = JSON.parse(raw ?? ''); return o && o.v === 1 && Number.isFinite(o.coins) && Number.isFinite(o.t) ? o : null; } catch { return null; }
};

/** Turns stored text into a State. Anything unreadable falls back to a fresh game; new producers are filled in from `fresh`. */
export function parseSave(raw: string | null, fresh: () => State): State {
  const o = read(raw);
  return o ? mergeDefaults(fresh(), o) : fresh();
}

/** The main save if readable (and a copy of it goes to the backup key), else the backup, else a fresh game. Never throws. */
export function load(fresh: () => State, store?: Store): State {
  try {
    const st = store ?? localStorage;
    const main = st.getItem(KEY);
    if (read(main)) { try { st.setItem(BACKUP_KEY, main!); } catch { /* backup is a bonus */ } return parseSave(main, fresh); }
    const bak = st.getItem(BACKUP_KEY);
    if (read(bak)) return parseSave(bak, fresh);
  } catch { /* storage blocked: fresh game */ }
  return fresh();
}

/** False when the write failed (storage full or blocked), so the game can tell the player. */
export function save(s: State, store?: Store): boolean {
  try { (store ?? localStorage).setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}

/** "IR1:" + base64 of the save as UTF-8, to copy by hand into another device. */
export function exportCode(s: State): string {
  let bin = '';
  for (const b of new TextEncoder().encode(JSON.stringify(s))) bin += String.fromCharCode(b);
  return 'IR1:' + btoa(bin);
}

/** Reads a pasted code (any whitespace is ignored). A good one is written as the main save, the replaced one kept under REPLACED_KEY. Null, and nothing written, for a bad one. */
export function importCode(code: string, fresh: () => State, store?: Store): State | null {
  try {
    const t = code.replace(/\s+/g, '');
    if (!t.startsWith('IR1:')) return null;
    const json = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(t.slice(4)), (c) => c.charCodeAt(0)));
    if (!read(json)) return null;
    const st = store ?? localStorage;
    const old = st.getItem(KEY);
    // ponytail: these dated keys are never cleaned up; add a cleanup or an undo screen when imports become common
    const older = st.getItem(REPLACED_KEY);
    if (older !== null) st.setItem(REPLACED_KEY + '-' + Date.now(), older);
    if (old !== null) st.setItem(REPLACED_KEY, old);
    st.setItem(KEY, json);
    return parseSave(json, fresh);
  } catch { return null; }
}
