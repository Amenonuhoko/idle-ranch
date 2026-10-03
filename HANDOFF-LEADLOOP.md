# Handoff: Idle Ranch, new version of the development session (adopt the lead loop)

Written 2026-10-03 by the previous main session (context was ~200k tokens). You are the new Lead for Idle Ranch.
First job: adopt the `lead-loop` skill (user skill, global) for this project, then continue the game.

## The game in one paragraph
Idle Ranch is a cozy phone-first idle/collect-and-breed PWA: mythical creatures walk a 3D grassy field, the player buys plots and plants flowers and fruit, tends goals and levels, fills a Creature Book, breeds new species, and spends reputation on a skill tree. Stack: Vite + TypeScript + three.js (toon shading), vite-plugin-pwa, vanilla DOM bottom sheets. Pure game logic is in `src/game/*` (tested by `node scripts/economy-test.ts`); 3D is in `src/scene/*`. Live: https://idle-ranch-amenonuhokos-projects.vercel.app/ (Vercel project, git-connected: every push to `main` redeploys; behind Vercel login unless the owner says to make it public). Repo: github.com/Amenonuhoko/idle-ranch (private).

## Where things stand (main = 1456b36 or later)
- Built: levels and goals, Creature Book, 30 stickers, daily gift, tutorial, in-world breeding plus a parent-choosing menu on the Breed tab, skill tree (11 skills, ranch tree grows with it), sounds (18, off by default, master 0.55), haptics, 3D world with day/night, weather, seasons by the real calendar, wind, mist, wildlife.
- Just fixed after the owner's phone test: sheets keep their scroll on redraw; sleep goal counts 20 s of watching creatures sleep at night (`stats.sleepSeconds`); breeding menu.
- Not built (GAMEPLAY.md): 9 Retirement and outside villages (owner: "add outside villages as the prestige rewards", my pick is places beyond the fence along the new path), 10 Seasons and weekly challenge (seasons visuals are done by the 3D session).
- Open bug: iPhone, "part of the screen went blank after the first planting". Not reproduced in the phone-sized preview. Likely the WebGL canvas (memory/context) on iOS; ask the owner for iOS version and a screenshot, or add a recovery step (lower quality on `webglcontextlost`). Put a real iPhone check into the loop.
- Open owner question: real `.glb` creature models through the `model-pipeline` skill (project `Documents\Projects\model-pipeline`). Options offered, no pick yet: 1 all 12 creatures, 2 the four originals first (my pick), 3 crops and flowers first. `public/models` is empty; the game falls back to code-built creatures. Contract: +Y up, facing +Z, feet at origin, nodes `leg_*` and `wing_*` with pivots at the joints, no textures.
- Balance pass not done.

## Other sessions and branches (do not step on them)
- `ai-pathing` (own worktree): the model-pipeline session rewrote creature walking in `src/scene/walker.ts` (commits 1f5a1bc, 3015173, adds `scripts/walk-sim.ts` and a walk-sim step in `npm test`). The owner kept it on the wall (feel 4/5, "livelier"). NOT merged: the owner decides how it is merged. Do not merge unless the owner says so in chat. Avoid editing `walker.ts` until it is settled.
- `3d-batch` (own worktree, port 5175, the "Idle Ranch 3D handoff" session) owns `src/scene/*` visuals. Last merged: tip 87aa2f6 (seasons, wind, mist, wildlife, creature detail pass). Its owner-driven open item: creature silhouettes (Ember Drake options drake_a, drake_b, drake_c in `creatures.ts`, temporary) waiting on a wall card. Contracts between sessions are in `HANDOFF-3D.md`.
- Merging rule so far: the 3D session says "merge when your tree is clean"; the Lead merges, runs `npm test` and `npm run build`, then pushes.

## What the owner wants (standing preferences)
- Decisions on the Approval Wall (project `idle-ranch`, `http://127.0.0.1:8798/agents`), phone-first. Read `GET /api/feedback?status=accepted&brief=1` and kept processes before posting. One card per decision; tick-boxes (multi) so one, some or all can be picked; a note on redo.
- **Answer questions first with options, build after they pick** (owner wall note: "important always answer first before coding first").
- Play systems in the world, not in menus (the owner did choose a menu for breeding parents this time; follow what they pick).
- Mobile performance is the top technical priority. Sounds off by default. Cozy, nothing lost (no punishing loss).
- Models must not look generic; silhouettes first.
- Tokens are tight: the owner turned the big model off. Delegate wide searches, keep replies short.

## Your first task: adopt lead-loop
Invoke the `lead-loop` skill and follow "Adopt it (existing project)". The previous session already did step 1 (assessment) and the owner said go with a fresh session. Notes from that assessment:
- Docs live at the repo root and stay there. `DESIGN.md` (1212 lines) is generated from `design/*`: do not move it; write `docs/DESIGN.md` rev 1 as an index of what is built with links.
- `DECISIONS.md` is a 309-line running log: distil into `docs/decisions/D###-slug.md` (Decision, Why in 3 lines, Supersedes, Date), keep the log as a pointer.
- Step 2 (snapshot branch) is not needed: `main` exists and is pushed. Do not push anything for the structure before the owner accepts the structure card.
- Verification commands: `npm test` (tsc --noEmit, economy-test, check-models; plus walk-sim once ai-pathing merges) and `npm run build`. Run both once. Scratch copy: use a git worktree, not a directory copy (`node_modules` is large).
- Put a real-device (iPhone) run into the first three milestones; the owner tests on an iPhone and finds what the preview cannot.
- Map the peers: the 3D session and the pathing session are Implementers on their own branches; the Lead alone merges into `main` after tests are green and a review passes, then posts a "Build ready" card.
- Then: M000 audit (Researchers audit the build against GAMEPLAY.md, no code), then the march: iPhone blank-screen bug, models decision, Retirement and villages, weekly challenge, balance pass. Ask the owner what is next, not milestones early.

## Practical notes
- Dev server: preview config `idle-ranch-dev` in `.claude/launch.json` (port 5174). The preview pane is hidden, so rAF is paused: drive frames with `window.__ranch.world.stop()` then `world.step(dt, t, false)`; synthesize pointer events; to inject a save, override `Storage.prototype.setItem` before navigating (the pagehide autosave overwrites it otherwise). `?hour=23` previews night, `?season=` previews seasons.
- Keep the two per-frame loops in `src/main.ts` as plain `for` loops (3D session's rule).
- Save is localStorage `idle-ranch-save`, version 1, deep-merged defaults; add fields additively.
- Bash heredocs with backticks fail: write a script file with the Write tool and run it.
- PowerShell scripts need `-ExecutionPolicy Bypass` per process (design/mockups/render.ps1).
- Wall watcher: Monitor with `/c/Users/Scy/AppData/Local/Programs/Python/Python311/python.exe /c/Users/Scy/Documents/Projects/approval-wall/wall_watch.py` (Unix-style paths), timeout 1800000; re-arm only while a card of yours is pending. Card helpers: `design/mockups/wall_post.py`.
- Vercel: project `idle-ranch` (id prj_GhP5mQ4GsvM9bGWW8qikdLIKgqqC, team amenonuhokos-projects). The Vercel MCP connection returned 403 asking to re-authenticate in the last session; the owner would need to reconnect it. Making the site public (turning off deployment protection) needs the owner's explicit yes.
- Cloudflare config (`wrangler.jsonc`) exists but is unused.
- Memory folder for this project: `C:\Users\Scy\.claude\projects\C--Users-Scy-Documents-Projects-idle-ranch\memory\` (read MEMORY.md).
- Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
