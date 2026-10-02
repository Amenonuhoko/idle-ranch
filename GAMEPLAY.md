# Gamification spec

What the owner chose on the wall (2026-10-02): ranch goals, ranch level and reputation, the Creature Book, a guided start, achievements and stickers, a daily gift, the skill tree, breeding, Retirement (prestige), seasons and a weekly challenge, and reward feel. Not chosen: villager orders. Owner note: **outside villages are the prestige rewards.**

Rules that apply to everything here: cozy, nothing is ever lost, no punishing timers, no nagging notifications, sound off by default. Numbers are placeholders in `src/content/*.json` for a later balance pass. Build order and status are at the bottom.

## Shared state (additive on save v1; old saves load with defaults)

`xp`, `rep`, `stats` (harvests per crop, tap harvests, plants planted, creatures bought, plots bought, nights seen), `goals` (active goal list), `goalSeq`, `achieved` (id to time), `discovered` (creature id to time), `daily` (last date and streak), `skills` (id to rank), `retired` (count), `legacy` (points), `villages` (ids), `tutorial` (step, done), `eggs` (breeding in progress), `owned` also counts bred creatures.

## 1. Ranch level and reputation

- XP per harvest: `xpOf(crop)` from `crops.json`. Plot bought: 10 x plots owned. Creature bought: 2. Goal claimed: its `xp`. New creature discovered: 25. Achievement: 50.
- Level from total XP: `xpForLevel(n) = round(40 * 1.35^(n-1))` XP to go from level n to n+1. Level cap 50 for now.
- **Reputation** (the spendable currency from the design doc): +1 on every level-up, plus goal rewards. Spent in the skill tree.
- Level unlocks (data in `levels.json`): crops (Daisy L1, Strawberry L3, Pumpkin L6, Sunflower L10), creatures to buy (Slime L1, Drake L2, Unicorn L5, Phoenix L9), plot cap (4 at L1, +1 per level up to 12), features (Creature Book L2, goals L1, Skills L5, Breeding L8, Retirement L15).
- Locked things show in the shop greyed with "Level N". Nothing is hidden, so there is always a next thing to reach.

## 2. Ranch goals

- Three active goals. Claim a finished goal (a button with sparkles); a new one fills the slot. No deadlines.
- Templates (`goals.json`): harvest N of any crop or of one crop or kind; tap-harvest N times; own N of a creature; own N creatures in total; buy a plot; own N plots; plant a crop type; reach a coin total; discover a creature; sleep-watch a night (see a creature asleep). Each has a scaling target by ranch level.
- Reward: coins worth about 90 seconds of current income (min 25), 1 reputation, XP. Seeded choice (`goalSeq`) so it is stable across reloads and testable.
- Progress is computed from `stats` against a baseline taken when the goal appeared (pure function, tested).

## 3. Creature Book

- Species data in `src/content/creatures.json` (id, name, builder, palette overrides, rarity 1 to 3, habitat blurb, breeding hints). Discovered when you first own one (bought or bred); `discovered` records it.
- Screen (the layout the owner chose): grid of cards, silhouettes for undiscovered, tap for a field-guide page (portrait, rarity, blurb, "Breeds with"). A small reward (XP and a sparkle) for each new discovery.
- Lives behind the Creatures tab.

## 4. Guided first minutes

Steps, each shown as a small highlighted prompt (never blocking): 1 "Tap the + square to buy your first plot", 2 "Plant a daisy", 3 "Wait for the star, then tap the plot", 4 "Buy a creature in the Shop", 5 "Open your goals". Skippable, stored in `tutorial`. A returning player never sees it.

## 5. Achievements and stickers

Sticker book (second segment in the Creatures tab): ~30 stickers (First Harvest, Green Thumb 100 harvests, Night Owl, Rainy Day, Rainbow Seen, Full Barn, All Four Crops, Level 10...). Each is a small drawn sticker, earned silently with a toast. Pure delight, no gameplay effect.

## 6. Daily gift

On opening the app on a new local date: a small gift (coins worth about 5 minutes of income, scaling with streak up to day 7, then a seed or a sticker). The streak softens: a missed day drops it by one, never to zero. One tap to collect, no pop-ups beyond that.

## 7. Skill tree

Spend reputation on permanent perks in three branches (data in `skills.json`): **Farming** (crop yield, faster growth, auto-harvest delay shorter, tap bonus larger), **Creatures** (income per creature, more visible creatures, cheaper purchases), **Cosy** (offline cap longer, offline efficiency, bigger welcome-back gift, daily gift larger). Each skill has ranks; rank cost = `base * 1.5^rank`. Skills survive Retirement. Tab: Skills.

## 8. Breeding

- Tab: Breed (the barn). Pick two creatures you own, put them in the barn; an egg appears and hatches after a time (`60 s * rarity`, finishing while away counts).
- Outcome from `breeding.json`: explicit recipes (A + B gives C), otherwise A + A gives a chance of a variant of A. Hatching discovers the creature and adds one to `owned` of its species.
- A species a player has never bred stays a mystery in the Book ("Breeds with ???") until discovered. Barn holds one egg at first; skills add slots.

## 9. Retirement and outside villages (the prestige)

- Unlocks at ranch level 15 and `lifetime coins >= 5e6 * 20^retired`. The button lives at the bottom of the Skills tab ("Retire the ranch").
- Retiring resets coins, plots, creatures owned and crops growing. It **keeps** ranch level, reputation, skills, the Creature Book, stickers, villages and legacy.
- Reward: `legacy = floor(sqrt(lifetime / 1e6))` points (permanent +5% income each) and **a new outside village**: pick one of the available villages to found. Each village is a place beyond the fence that grows on the horizon in 3D and gives a permanent perk plus an exclusive creature or crop to unlock:

| Village | Perk | Exclusive |
|---|---|---|
| Meadowbrook | +15% flower income | Rose Slime |
| Pinecrest | +15% creature income | Moss Drake |
| Lantern Harbor | offline cap +6 h | Ash Phoenix |
| Honeybee Hollow | goals pay +25% | a honey crop |
| Moonwater | night creatures give 2x | Moon unicorn |

- Villages appear as small clusters of cottages beyond the fence (placed in the 3D batch, item 5 of `HANDOFF-3D.md`; until then a card in the Skills tab shows them).

## 10. Seasons and the weekly challenge

- Real-date seasons (Spring, Summer, Autumn, Winter): small palette shifts in the field, seasonal crop bonus (+20% for the in-season crop kind), seasonal decorations later. No content is ever locked behind a season.
- Weekly challenge: one bigger goal that resets on Monday, a larger reward and a sticker. Missing it costs nothing.

## 11. Reward feel

Level-up fanfare overlay with sparkles, a reward sheet for goals and gifts, light haptics (`navigator.vibrate` where supported) for harvest, claim and level-up, and a sound hook (`audio.ts`, off by default, mute button already in the plan). No audio files yet.

## Build order and status

| # | System | Status |
|---|---|---|
| 1 | Shared state, stats, ranch level and reputation | Built, tested |
| 2 | Goals | Built, tested |
| 3 | Creature data and the Creature Book | Built, tested |
| 4 | Guided first minutes | Built, tested |
| 5 | Achievements and stickers | Built, tested (30 stickers) |
| 6 | Daily gift | Built, tested |
| 7 | Breeding | Built in the world (tap two creatures, tap the barn), tested |
| 8 | Skill tree | Built; tap the ranch tree in the field (or the Skills tab) to buy skills, the tree grows with the ranks |
| 9 | Retirement and villages | |
| 10 | Seasons and weekly challenge | |
| 11 | Reward feel | Built (sounds, vibration, confetti) |

Each group is committed, documented in `DECISIONS.md`, tested (pure logic lives in `src/game/` and is covered by `npm test`), and shown on the wall before the next group.
