# Idle Ranch: Game Design Document (draft 0)

Status: **questions open.** Every decision below is a question on the Approval Wall (project `idle-ranch`). Answers are
merged back into this document by `python design/build.py answers`. Anything you skip means "take my recommendation" (marked ★).

## How to read this

1. **Part 1 (chapters 1 to 9)** is one chapter per decision area, with each question, the options, why it matters and my recommendation.
2. **Part 2 (appendices A to H)** is the supporting material: economy maths, architecture, art and audio pipelines, roadmap, risks, glossary and the decision log.
3. The wall cards mirror the chapters one to one. Answer on your phone; this file updates from your answers.

## One-paragraph pitch (working)

You inherit a small, slightly strange ranch. Animals, crops and a few hired hands work it while you are away; when you
visit you pet, feed, collect and nudge, and each visit rewards you with a satisfying handful of numbers going up and a new
thing to look at. The ranch grows from a handful of chickens to a sprawling, increasingly absurd operation. The phone
is the home: install it, tap it for a minute, close it, and it keeps working.

## Assumptions in force until you answer

- Name: **Idle Ranch** (the folder name).
- Phone-first, portrait, installable PWA, works offline after first load.
- Solo project, no backend, no money, no accounts.
- Cozy tone with a streak of weirdness; short sessions with depth for longer ones.
- Plain JavaScript modules, JSON content, service worker, no build step (the lazy default).
- Art made in code (SVG or pixel data) so I can iterate quickly. Audio made with the local synth or sound pipeline.

## Out of scope for draft 0

Multiplayer, real-money purchases, native app store builds, accounts, server-side anything. These can be added later; none are assumed.
