# M002 save-survival
Kind: build
Goal: A ranch survives new builds, a bad write and a move to another device (D036: save code in Settings, a backup copy on the device, a message when a write fails, persistent storage). Cozy rule: nothing is ever lost.

Done criteria (testable):
1. `save()` returns false when the storage write throws, true otherwise. On the first false in a session the game shows one toast: "Could not save. Copy a save code in Settings to keep your ranch."
2. `load()`: a valid main save is returned and its raw text is copied to the backup key. An unreadable main save with a valid backup returns the backup, not a fresh game. Both unreadable: a fresh game.
3. `exportCode(state)` then `importCode(code, ...)` gives back an equal state. Whitespace and line breaks around or inside the code are tolerated.
4. `importCode` of an empty, truncated, garbage or wrong-version code returns null and writes nothing.
5. A successful `importCode` writes the new save to the main key and keeps the replaced one under the replaced key.
6. Settings has "Copy save code" and "Paste save code" (tap targets at least 44 px). A bad code shows "That code does not work" and changes nothing. A good code loads the ranch (save, then reload).
7. The game asks the browser for persistent storage once at start, guarded, with no error where the API is missing.
8. Review note 1 of M001: the context-loss view does not close a different sheet the player has open when the view comes back.
9. `npm test` runs `scripts/save-test.ts` and ends OK; `npm run build` is green; nothing added per frame; `src/scene/*` untouched.

Public types introduced (WP0 skeleton), all in `src/game/save.ts`; `store` defaults to `localStorage` and is a parameter so the test can pass a fake:
```ts
type Store = Pick<Storage, 'getItem' | 'setItem'>;
export const KEY = 'idle-ranch-save', BACKUP_KEY = 'idle-ranch-save-backup', REPLACED_KEY = 'idle-ranch-save-replaced';
export function save(s: State, store?: Store): boolean;
export function load(fresh: () => State, store?: Store): State;
export function exportCode(s: State): string;                 // starts with "IR1:", then base64 of the save JSON
export function importCode(code: string, fresh: () => State, store?: Store): State | null;
```
`parseSave` and `mergeDefaults` keep their signatures.

Work packages (one per Implementer):
- WP1 Tester: `scripts/save-test.ts` for criteria 1 to 5 against the signatures above (plain asserts, a Map-backed fake store, a store whose setItem throws). Red before WP2. Does not touch package.json or src/.
- WP2 Implementer: `src/game/save.ts` to the signatures, the toast and the persist call in `src/main.ts`, the two Settings buttons, criterion 8 in `src/bugreport.ts`, and `scripts/save-test.ts` added to the `test` script. Does not edit the test file.
- Reviewer after WP2 (behaviour change). Lead: tests and build on scratch, a render of Settings at 375 x 812.

Out of scope: an undo button for an import (the replaced save is kept under its key, no screen for it yet); two tabs overwriting each other; type checks on saved fields; cloud saves or accounts; a downloaded save file.
--- filled in by Lead at archive ---
Summary (10 lines max):
- Built test-first: Tester wrote scripts/save-test.ts (7 groups), a separate Implementer made it green.
- src/game/save.ts: save() reports a failed write; load() falls back to a backup copy; exportCode/importCode ("IR1:" + base64).
- Every ranch replaced by an import is kept on the device (dated keys); no screen to restore one yet.
- Settings has a Save section: Copy save code, Paste save code. One toast per session when a write fails.
- The game asks for persistent storage once at start. Context-loss view no longer closes another open sheet.
- Review PASS; notes 1, 3 (two gaps) and 5 fixed in the milestone; notes 2 and 4 are in KNOWN_ISSUES.
- Pushed with the plank headers: main = bcaa455, live 2026-10-03 after the owner's yes on both wall cards and in chat.
- Not verified: a real iPhone (paste, clipboard, persistent storage answer), the failed-write toast in a browser.
Gate: PASS for the merge, 2026-10-03 (db5a12d; tests and build green on scratch, review PASS, Lead render). Owner: yes on c_20261003191139 and c_20261003190620; pushed and live (bcaa455). Open: a real iPhone check.
