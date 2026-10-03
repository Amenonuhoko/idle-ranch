# M002 review
Verdict: PASS (Reviewer sub-agent, read-only, diff e421777..a6fd042: src/game/save.ts, src/main.ts, src/bugreport.ts, package.json, plus scripts/save-test.ts; 2026-10-03)
Lead's check on the scratch copy at a6fd042: `npm test` (0 tsc errors, save-test OK, ends OK) and `npm run build` green. Rendered at 375 x 812: Settings shows the Save section; Copy falls back to a read-only box when the clipboard refuses; a bad code shows "That code does not work" and the save is unchanged; a good code (with spaces and a line break in it) loaded, the page reloaded with its coins (4321), and the replaced ranch (181 coins) sat under the replaced key. Buttons measure 45 px high at rest.

Done criteria: 1 to 9 met (1 to 5 by test, 6 by code and the Lead's render, 7 and 8 by code only).

Blocking issues: none.

Non-blocking notes:
1. Two imports in a row lose the first replaced ranch (the replaced key is overwritten). Being fixed in this milestone: the older one moves to a dated key first.
2. If `location.reload()` is blocked or slow after an import, later play is not saved and no toast shows. The imported ranch is safe; a reload fixes it. Left as is (KNOWN_ISSUES).
3. Test gaps: backup untouched when main is corrupt; codes that are valid JSON but not a save; no test for the toast or criterion 8. The first two are being added.
4. importCode can write the replaced key and then fail on the main key when storage is failing. Main is untouched. Left as is.
5. `mergeDefaults` copies a `__proto__` key from a pasted code onto the state. Being fixed in this milestone, with a test.

Not verified: a real iPhone (paste, clipboard, reload, persistent storage answer); the failed-write toast in a browser; criterion 8 against a real context loss.
