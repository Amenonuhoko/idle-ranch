# Idle Ranch

A cozy idle game for your phone: a 3D grassy field where mythical creatures wander, you buy plots of land to grow fruit and flowers, and the ranch keeps earning while the app is closed. Installable PWA, works offline.

## Run it

```bash
npm install
npm run dev      # http://localhost:5174 (use the printed network address on your phone)
npm test         # type-check, the economy and crop tests, and a check of any .glb models
npm run build    # production build into dist/ (with the service worker)
```

Add `?hour=22` to the address to preview night.

## How it plays

- Coins come from **creatures** (buy more in Shop, Creatures) and from **crops**.
- **Shop, Land**: buy plots, then plant a flower or fruit on each. A plot replants itself after every harvest.
- **Tap a ripe plot** (a gold star floats above it) for an instant harvest worth 25% more; otherwise it harvests itself 10 seconds after ripening.
- Close the app and come back: offline earnings (up to 12 hours) show in a welcome sheet.
- **Speaker button** (top left, next to Goals): Settings, with the sound and vibration switches and **Report a bug**. A report is your note plus the app build, device, graphics, ranch state, the errors of this visit and the save; Share hands it to any app on the phone, Copy puts it on the clipboard. There is no server, so nothing is sent unless you send it.

## Where things are

```
src/main.ts            wiring: state, input, loop
src/game/              pure logic (economy.ts, crops.ts, save.ts, format.ts), no DOM
src/scene/             three.js: world.ts (field, camera, light), creatures.ts, plants.ts, toon.ts, models.ts
src/ui/                bottom sheets (sheet.ts) and their HTML (views.ts)
src/bugreport.ts       Settings, Report a bug: the facts attached, the error log of this visit, share or copy
src/content/           producers.json, crops.json, game.json: all tuning numbers
public/models/         .glb models from the modeler (optional, placeholders are used when missing)
design/                design doc sources (build.py renders ../DESIGN.md), mockups, art tokens
scripts/economy-test.ts   the tests `npm test` runs
DECISIONS.md           what was decided and why, newest first
DESIGN.md              the full game design document
```

## Adding things

- **A crop**: add a row to `src/content/crops.json` and an entry with the same id in `PLANTS` (`src/scene/plants.ts`) with a `grow` and a `ripe` shape, or drop a `.glb` named for it in `public/models/`.
- **A creature**: add a row to `src/content/creatures.json`. A variant of an existing species needs only `builder`, `palette` (species colour to new colour) and optionally `shape` and `size`; a new species also needs a builder in `SPECS` (`src/scene/creatures.ts`) or a `.glb` in `public/models/`. To sell it in the shop add a row to `src/content/producers.json` whose `kind` is the creature id. See them all at `?gallery`.
- **Tuning**: edit the numbers in `src/content/*.json`; nothing else needs to change.

## Hosting

Same pipeline as the other apps: a GitHub repo that Cloudflare builds (`wrangler.jsonc`, `.github/workflows/check.yml`). Not connected yet.

## Controls

- **One finger** turns the view (flick to coast), **two fingers** pinch to zoom, twist to rotate, drag to pan. Mouse: drag, wheel to zoom, shift-drag to pan.
- **Round button, top right**: cycles the views (Front, Corner, Top down, Low). Double-tap to reset. The view you leave is the view you come back to.
- **Double-tap the grass** to zoom in on that spot; double-tap again to go back.
- **Tap** a ripe plot to harvest, an empty plot to plant, the dashed square to buy land, a creature to make it hop. Tapping the grass makes nearby creatures look over. Tap the barn or the ranch tree (back-left corner) to open what lives there.

## Test switches (add to the address)

`?hour=22` night, `?weather=rain`, `?weather=rainbow`, `?weather=wind`, `?weather=mist`, `?season=spring|summer|autumn|winter`, `?q=0|1|2` forces the quality level (2 shadows, 1 none, 0 lower resolution).

`?gallery` every creature on a turntable (`?gallery=phoenix,ash_phoenix` for a close look at some), `?demo` a full ranch that is never saved, `?stats` a readout of fps, draw calls and triangles, `?shot=corner-day` (also `corner-night`, `rain`, `front-day`, `top-day`, `low-day`, `low-sleep`, `harvest-burst`, `crops`, `orchard`, `front-night`) a frozen, repeatable picture for review.
