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


# Part 1: Decisions


## Chapter 1: Vision and scope

The decisions that make every later decision cheap. If the loop and tone are right, art, sound and economy
mostly fall out of them. If they are vague, every later card becomes a taste argument.

Working assumption until you answer: **Idle Ranch** is a cozy-leaning, phone-first idle game where a ranch grows by itself,
you nudge it with small satisfying actions, and offline time is rewarded.


### 1.core_loop: What is the core loop?

*The loop is the thing you do 1000 times. It decides whether the game feels like a spreadsheet, a pet, or a toy.*

- **Classic incremental**: Producers on timers, spend to upgrade, numbers go up. Cookie Clicker / AdVenture Capitalist.
- **Idle plus light tending** ★: Mostly automatic, but small active touches (feed, pet, collect, tap to boost) give bonuses and feel good.
- **Idle plus layout building**: Place pens, barns and fields. Placement matters and the ranch visibly grows.
- **Idle plus collect and breed**: The hook is discovering and breeding rare animals and filling a catalogue. Income is secondary.

> **Decided:** Idle plus collect and breed


### 1.session: What session length are you designing for?

*Session length sets how many decisions a visit needs and how generous offline progress must be.*

- **Glance and go, 30 s to 2 min**: Open, collect, upgrade, close. Many times a day.
- **Medium, 5 to 10 min**: Enough choices per visit to feel engaged.
- **Long sit-down, 20 min and up**: Deeper systems, played like a real game.
- **Mixed** ★: Fine for a quick check, with depth for longer sits.

> **Decided:** Medium, 5 to 10 min


### 1.tone: What is the overall tone?

*Tone drives writing, colour, sound and even how upgrades are named.*

- **Cozy and wholesome**: Soft, warm, no pressure. Stardew and Animal Crossing energy.
- **Funny and absurd**: Weird animals, deadpan writing, escalating silliness.
- **Cozy with a dash of weird** ★: Wholesome surface, strange things creep in as you progress.
- **Business tycoon**: Margins, contracts, expansion. Drier and more numbers-forward.

> **Decided:** Cozy and wholesome


### 1.audience: Who is it for?

*Audience decides how much onboarding, polish, safety nets and hosting work are worth doing.*

- **Just me, on my phone**: Personal project. No need to explain it to strangers.
- **Me plus friends and family** ★: Share a link. Light onboarding.
- **Public release**: Needs onboarding, polish, hosting and maybe analytics.
- **Portfolio or learning piece**: Clean code and a good showpiece matter as much as the game.

> **Decided:** Just me, on my phone


### 1.ending: Does the game end?

*An ending changes pacing: with one, you pace toward a payoff; without one, you pace toward a treadmill.*

- **Endless**: No ending. Content just keeps unlocking slower.
- **Story ending, then keep playing** ★: A satisfying finale with credits, and the ranch carries on.
- **Hard ending**: A finite game of days or weeks, then done.

> **Decided:** Endless


### 1.pillars: Pick up to three design pillars: what must the game always deliver?

*Pillars are the tiebreaker when two good ideas conflict. Pick the three you would defend.*

- **Relaxing** ★: Calm to open, calm to close.
- **Satisfying numbers**: Big, juicy growth and milestones.
- **Discovery and surprise** ★: Always something new just over the hill.
- **Collecting**: A full catalogue to chase.
- **Making it yours**: Naming, decorating, personal choices.
- **Humour** ★: The writing makes you smile.
- **Respects my time**: A minute is enough.
- **Optimisation depth**: Clever builds beat brute force.
- **Shareable moments**: Screenshots and bragging rights.
- **A story to follow**: A reason to see what happens next.

> **Decided:** Collecting, Discovery and surprise, Relaxing


### 1.name: Title

*Needed for the manifest, icon and home screen label. Easy to change later.*

- **Keep Idle Ranch** ★: Working title is fine.
- **I want to rename it**: Say the name in the comment box or the channel.
- **Decide later**: Use Idle Ranch for now.

> **Decided:** Decide later


### 1.inspo: Games, apps or moments you love (and hate) for this: name any.

*References beat adjectives. Two or three names tell me more than a paragraph of tone words.*


> **Decided:** Hate cookie clicker
love Rusty's retirement, animal crossing, monster rancher, pokemon


## Chapter 2: Gameplay systems

This chapter covers what is on the ranch and what you do with it. The lazy default is a small number of systems
that interact well, rather than many systems that do not. Each added system is another screen, another save field and
another balance sheet.


### 2.producers: Which production sources should exist?

*Each source is a content tree of its own. More sources means more variety and more work.*

- **Animals** ★: Cows, chickens, sheep and beyond. Almost certainly yes.
- **Crops and fields** ★: Plant and harvest cycles.
- **Orchard and trees**: Slow, long-term producers.
- **Workshop and crafting** ★: Turn raw goods into higher-value goods (cheese, wool, jam).
- **Hired hands** ★: Workers who automate chores.
- **Pond and fishing**: A side system.
- **Quarry and mining**: Out-of-character for cozy, in-character for weird.

> **Decided:** Hired hands, Crops and fields, Animals, Quarry and mining, Workshop and crafting


### 2.animal_depth: How deep is the animal system?

*This is the biggest content and complexity decision in the game.*

- **Simple tiers**: A cow becomes a better cow. Buy and level up.
- **Species chains** ★: Each species has its own upgrades, products and unlock chain.
- **Individual animals**: Named animals with moods or traits you can notice.
- **Breeding and traits**: Genetics, rare variants, a catalogue to complete.

> **Decided:** Breeding and traits


### 2.active: What can you do by hand?

*Active actions make the game feel like a toy. They must stay optional and never required to progress.*

- **Tap to collect** ★: Pick up eggs, milk and wool.
- **Pet and feed** ★: Small bonuses and affection.
- **Short mini-games**: Ten seconds of skill for a bonus.
- **Chase escaped animals**: Surprise events.
- **Fulfil orders** ★: Customers ask for specific goods.
- **React to weather**: Cover crops, bring animals in.
- **Nothing, fully idle**: Pure watch-and-upgrade.

> **Decided:** Fulfil orders, Tap to collect


### 2.automation: How does automation arrive?

*Manual-to-auto is the classic idle satisfaction arc. The alternative keeps tending alive forever.*

- **Automatic from the start**: Nothing needs hands.
- **Manual first, unlock automation** ★: The classic arc: you hire the first farmhand and feel the relief.
- **Never fully automatic**: Tending always has some value.

> **Decided:** Automatic from the start


### 2.layout: How is the ranch shown?

*This decides art scope, UI and the whole feeling of place.*

- **Lists and cards**: No map. Fast to build, clean on a phone.
- **One illustrated scene with slots** ★: A picture of the ranch where things appear in fixed spots.
- **Free placement on a grid**: Build anywhere. Biggest scope.
- **Scrolling map of areas**: Pan around fields, barn, pond, hills.

> **Decided:** One illustrated scene with slots


### 2.prestige: Is there a prestige or reset layer?

*Prestige gives long-term pacing and replay. It also doubles the balance work.*

- **None**: Single long progression.
- **One prestige layer** ★: Sell the ranch, keep a legacy bonus, start again.
- **Several layers**: Deep incremental structure.
- **Seasons or years**: A natural cycle that resets some things.

> **Decided:** One prestige layer


### 2.offline: How generous is offline progress?

*Offline earnings are what make a game feel good to come back to. Too generous removes reasons to play.*

- **Generous, 12 h or more cap**: Rewarding. Upgrades raise the cap.
- **Moderate, 4 to 8 h** ★: A natural nudge to check in.
- **Tight, about 2 h**: Pushes active play.
- **No offline progress**: Real-time only.

> **Decided:** Generous, 12 h or more cap


### 2.fail: Can you fail or lose things?

*Failure creates tension and also frustration. Cozy and tycoon tones pull in opposite directions here.*

- **Never**: No loss of any kind.
- **Soft setbacks** ★: Animals get sad or production slows. Easy to recover.
- **Real risk**: Predators, storms, losses you must prevent.

> **Decided:** Never


### 2.events: Which events and recurring hooks?

*These bring people back. Each needs a calendar, content and a way to stay fair to late-comers.*

- **Daily gift** ★: A small reason to open the app.
- **Seasons and holidays**: Themed content by real date.
- **Random visitors** ★: A travelling merchant or stranger.
- **Weather**: Changes production or visuals.
- **Weekly challenge**: A goal with a bonus.
- **Achievements** ★: Milestone badges.

> **Decided:** Weekly challenge, Weather, Daily gift


## Chapter 3: Economy and progression

Idle games live or die on pacing. The standard model: each producer's cost rises geometrically
(`cost = base * growth^owned`) while income rises roughly linearly per unit, so there is always a next purchase just
out of reach. See Appendix B for the formulas and a worked pacing table.


### 3.numbers: How big do the numbers get?

*Number scale affects UI width, formatting code and how 'real' progress feels.*

- **Small and human**: Hundreds and thousands. Easy to read, every coin matters.
- **Millions to billions with names** ★: 1.2M, 3.4B. Familiar, readable.
- **Classic exponential**: e-notation. Needs big-number handling.

> **Decided:** Millions to billions with names


### 3.length: How long is the full journey?

*The target length tells me how many content tiers to plan and how steep the curves are.*

- **1 to 3 days**: Short, sweet, finishable.
- **2 to 4 weeks** ★: A proper idle game.
- **Months**: Large content, needs a lot of tuning.
- **Endless**: Content keeps coming slower.

> **Decided:** 2 to 4 weeks


### 3.currencies: Which currencies exist?

*Every extra currency is a new sink, source and screen. Two or three is a sweet spot.*

- **Coins** ★: The main currency. Certainly yes.
- **Rare gems (earned, not bought)**: For special unlocks.
- **Reputation or stars** ★: Gates areas and orders.
- **Materials (feed, wood, stone)**: Crafting inputs.
- **Prestige currency** ★: Earned when you reset.
- **Event tokens**: For limited-time content.

> **Decided:** Coins, Reputation or stars, Prestige currency


### 3.upgrades: How do upgrades work?

*This is the shape of the middle of the game.*

- **Buy more units with x1, x10, max buttons**: Classic. Simple.
- **Units plus milestone multipliers** ★: Own 25 cows and they double. Very satisfying.
- **A tech or skill tree**: Branching choices, more planning.
- **Perks you pick between**: Few choices that really matter.

> **Decided:** A tech or skill tree


### 3.money: Money: how, if at all?

*A PWA has no app store payment rail. Anything here is extra work and tone risk.*

- **None, ever** ★: A gift project.
- **Optional tip jar**: A link, no unlocks.
- **Optional rewarded ads**: Watch for a boost. Needs an ad network.
- **Cosmetic purchases**: Skins and hats. Needs payments.

> **Decided:** None, ever


### 3.prestige_name: What would you call the prestige or reset?

*A good name carries the tone ('Sell the Farm', 'New Season', 'Legacy'). Skip if unsure.*


> **Decided:** Retirement


## Chapter 4: Art direction

Art direction is the biggest lever on how the game feels, and also the biggest cost. The key practical
constraint: **who makes the art.** Code-drawn vector (SVG) and pixel art are practical for me to produce and iterate;
hand-painted illustration is not. After you answer, I will render real mockups (PNG, via headless Edge) and put each look
on the wall as its own card, so the final art choice is made from pictures, not words.


### 4.style: Visual style?

*Pick the closest. Mockups will refine it.*

- **Pixel art**: 16 to 32 px sprites. Charming, cheap to scale, crisp on phones.
- **Flat vector / geometric** ★: Clean shapes, bold colours. Easy to animate and theme.
- **Hand-drawn / storybook**: Textured and warm. Needs real illustration.
- **Low-poly or voxel 3D**: Cute diorama. Needs a 3D renderer.
- **Paper cut-out / felt**: Layered flat shapes with soft shadows.
- **Minimal emoji-and-text**: Almost no art. Fast, funny, limited.

> **Decided:** Flat vector / geometric


### 4.art_source: Where does the art come from?

*This decides the whole pipeline and what quality bar is realistic.*

- **Claude draws it as SVG or pixel data** ★: Fully iterable, consistent, no outside tools.
- **You draw it**: Fully yours. I build the pipeline around it.
- **Free asset packs**: Fast, but the look is shared with other games.
- **Mix of the above**: Packs or placeholders first, replaced later.

> **Decided:** Claude draws it as SVG or pixel data


### 4.palette: Colour mood?

*Palette is how tone becomes visible. Real swatches come with the mockups.*

- **Warm earthy pastels** ★: Cream, sage, barn red, butter yellow.
- **Saturated candy**: Bright, cheerful, high energy.
- **Muted sunset and dusk**: Moody, quiet, a bit weird.
- **Dark and high contrast**: Battery-friendly, tycoon-ish.
- **Player-selectable themes**: Several palettes to switch between.

> **Decided:** Warm earthy pastels


### 4.time: Does time of day show?

*A day/night cycle is cheap atmosphere and also a free way to reward return visits.*

- **Static**: Always daytime.
- **Real-time day and night** ★: The ranch follows your clock.
- **Real seasons**: Palette and content shift with the calendar.

> **Decided:** Real-time day and night


### 4.view: Camera angle?

*Only matters if the ranch is shown as a scene (see layout).*

- **Front-facing diorama** ★: Side-on cutaway of the ranch.
- **Top-down**: Fields and pens seen from above.
- **Isometric**: 3/4 view. Charming, more art effort.

> **Decided:** Top-down


### 4.animal_look: How do the animals look?

*Animals are the stars. Their look sets the mood more than anything else.*

- **Cute and round** ★: Big heads, tiny legs, simple faces.
- **Goofy and exaggerated**: Wide eyes, odd proportions.
- **Naturalistic**: Closer to real animals.
- **Simple shapes with faces**: Circles and rectangles with personality.

> **Decided:** Cute and round


### 4.avatar: Is there a player character?

*A character adds charm and also art, animation and writing cost.*

- **No character**: You are an unseen owner.
- **A fixed named character**: A rancher with a personality.
- **A customisable avatar**: Pick looks and outfits.
- **A companion animal** ★: A dog or cat who comments.

> **Decided:** No character


### 4.ui_style: UI look?

*The interface is where the player spends most of the time.*

- **Chunky game UI** ★: Wood and paper panels, big buttons.
- **Clean flat UI**: Modern, readable, neutral.
- **Notebook or ledger**: Handwritten, paper, stamps.
- **Minimal text-first**: Almost no chrome.

> **Decided:** Clean flat UI


### 4.juice: How much motion and feedback?

*Juice (bounces, particles, number pops) is a big part of the satisfying feeling. A reduce-motion setting is a given.*

- **Lots**: Particles, bounces, screen shake, floating numbers.
- **Balanced** ★: Clear feedback, nothing frantic.
- **Minimal**: Quiet, calm, mostly still.

> **Decided:** Balanced


### 4.font: Typography feel?

*Fonts are the cheapest way to add personality. Web fonts must be bundled for offline use.*

- **Rounded friendly display** ★: Soft, playful.
- **Pixel font**: Retro.
- **Handwritten**: Warm and personal.
- **Old-timey serif**: Almanac and county-fair.

> **Decided:** Rounded friendly display


### 4.art_refs: Any visual references?

*Names of games, artists, or describe a picture. You can also send images in the card's thread on the wall.*


> **Decided:** Animal crossing, fantasy life, story of seasons


## Chapter 5: Sound and music

Sound is half of why an idle game feels good: the click, the coin, the tiny reward chime.
Two local tools exist for it: a knob-panel synth (tweakable, synthetic, good for UI bloops) and a Stable Audio Open
pipeline (realistic one-shots: moo, clucks, footsteps, ambience). Browser rule: audio cannot start until the first tap,
so the game needs a first-interaction unlock.


### 5.music: Music?

*Music is mood. It is also file size and a licensing question.*

- **None**: Sound effects and ambience only.
- **Calm ambient loops** ★: Pastoral and unobtrusive.
- **Layers that grow with the ranch**: More instruments as you progress.
- **Chiptune**: Bright and retro.

> **Decided:** None


### 5.audio_source: How is audio made?

*Decides the toolchain and the bundle size.*

- **Synthesised in code (WebAudio)**: Tiny, tweakable, synthetic.
- **Generated with local Stable Audio Open**: Realistic one-shots, larger files.
- **Royalty-free packs**: Fast, check licences.
- **Mix** ★: Synth for UI, generated for foley.

> **Open.** Default if skipped: Mix


### 5.sfx_style: Sound effect character?

*The feel of every tap and coin.*

- **Realistic foley**: Moos, clucks, wood, hay.
- **Cartoony bloops**: Boings, pops, sparkles.
- **Soft wooden clicks and ASMR** ★: Gentle and tactile.
- **Retro 8-bit**: Squares and noise.

> **Open.** Default if skipped: Soft wooden clicks and ASMR


### 5.ambience: Ambience beds?

*Quiet loops under everything.*

- **Birdsong** ★
- **Wind in grass** ★
- **Night crickets** ★
- **Rain**
- **Barn creaks**
- **Stream or pond**

> **Open.** Default if skipped: Birdsong, Wind in grass, Night crickets


### 5.voices: Animal voices?

*Animals are characters. How do they speak?*

- **Real-ish animal sounds**
- **Funny voice-like noises**
- **Each species a musical note** ★: Tapping animals makes melodies.
- **No animal sounds**: Chimes only.

> **Open.** Default if skipped: Each species a musical note


### 5.audio_default: Default audio state?

*Phones are often used silently.*

- **Effects on, music off** ★: Safe default.
- **Everything on after first tap**
- **All off until enabled**

> **Decided:** All off until enabled


### 5.audio_controls: Audio and feedback controls?

*Minimum viable settings.*

- **Separate music and effects sliders** ★
- **Mute button on the main screen** ★
- **Vibration (haptics) with a toggle** ★: Not available on iOS Safari.
- **Mute when the app is in the background** ★

> **Decided:** Vibration (haptics) with a toggle, Mute button on the main screen, Mute when the app is in the background


## Chapter 6: UX and PWA

A PWA is a website with a manifest and a service worker, so it can be installed and run offline.
Constraints worth knowing: iOS only allows web push after install to the home screen (iOS 16.4+), there is no vibration on
iOS Safari, and audio needs a first tap. Design phone-first, then let it stretch.


### 6.orientation: Orientation?

*Idle games are usually one-handed portrait.*

- **Portrait only** ★
- **Portrait and landscape**
- **Landscape**

> **Decided:** Portrait only


### 6.nav: Navigation?

*How you move between ranch, upgrades, orders and settings.*

- **Bottom tab bar**: Thumb-reachable and familiar.
- **One scrolling page**: Everything in one place.
- **Scene first with bottom sheets** ★: The ranch is always on screen.
- **Hub with modal menus**

> **Decided:** Bottom tab bar


### 6.desktop: Desktop browser?

*Do you also want it comfortable on a big screen?*

- **Phone column, centred on desktop** ★: Cheapest.
- **Responsive layout**
- **Fully separate desktop layout**

> **Open.** Default if skipped: Phone column, centred on desktop


### 6.install: Install prompt?

*How the game asks to be put on the home screen.*

- **A button in settings**: Quiet.
- **A gentle prompt after a few minutes of play** ★
- **Never prompt**

> **Decided:** A gentle prompt after a few minutes of play


### 6.notify: Notifications?

*Real push needs a server. Local only works while the app is open.*

- **None**
- **In-app welcome-back summary only** ★: No permission needed.
- **Real web push**: Needs a small server and permission. iOS needs home-screen install.
- **Decide later**

> **Decided:** None


### 6.offline_pwa: Offline play?

*Should the whole game work with no connection?*

- **Fully offline after first load** ★: Service worker caches everything.
- **Online-first**: Needs a connection to start.

> **Decided:** Fully offline after first load


### 6.a11y: Accessibility baseline?

*Cheap now, expensive to retrofit.*

- **Reduce-motion setting** ★
- **Colour-blind safe palette** ★
- **Scalable text** ★
- **High-contrast option**
- **Screen reader labels** ★
- **Large tap targets and thumb-zone layout** ★
- **No flashing** ★

> **Decided:** Reduce-motion setting, Scalable text, No flashing, Large tap targets and thumb-zone layout


### 6.lang: Languages?

*Adding translation later is painful if strings are hard-coded.*

- **English only**
- **English, with strings kept ready for translation** ★
- **Several languages at launch**

> **Decided:** English only


### 6.onboarding: Onboarding?

*The first two minutes decide whether anyone stays.*

- **None, discover it**
- **Short guided start** ★: A few tips, then free.
- **Story tutorial with a character**

> **Decided:** Short guided start


## Chapter 7: Setting, writing and content

Writing is where tone lives: upgrade names, animal descriptions, visitor lines, offline summaries.
It is cheap to produce and does a lot of work, so it is worth deciding the voice early.


### 7.setting: Setting?

*Where the ranch is, in time and space.*

- **A modern small farm**
- **Fantasy ranch**
- **Wild West frontier**
- **Space ranch**
- **Timeless fairytale**
- **Starts ordinary, escalates to absurd** ★

> **Decided:** Fantasy ranch


### 7.voice: How much writing?

*Flavour text is where humour lives, and also where most content effort goes.*

- **Minimal labels**
- **Light flavour text** ★: One-liners on animals and upgrades.
- **A chatty narrator**
- **Letters and notes from characters**

> **Decided:** Light flavour text


### 7.humour: Which kinds of humour?

*Pick what you actually enjoy.*

- **Dry and deadpan** ★
- **Puns**
- **Wholesome kindness** ★
- **Absurdist escalation** ★
- **Fourth wall**
- **None, keep it sincere**

> **Decided:** Wholesome kindness, Absurdist escalation


### 7.npcs: Which characters appear?

*Characters carry the writing. Each needs a look and a voice.*

- **A grumpy neighbour** ★
- **A vet**
- **A mysterious merchant** ★
- **A kid who helps**
- **A dog companion** ★
- **A travelling inspector**
- **A rival ranch**
- **No characters**

> **Decided:** A mysterious merchant


### 7.collect: Collecting?

*A catalogue gives completionists a goal.*

- **A catalogue of animals and items** ★
- **Achievements only**
- **Both**
- **Neither**

> **Decided:** A catalogue of animals and items


### 7.scale: How much content at launch?

*Content is the long pole. Data-driven content lets it grow after launch.*

- **Small: about 10 animals, 30 upgrades**
- **Medium: about 30 animals, 100 upgrades**
- **Large: 100 or more**
- **Small launch, designed to grow** ★

> **Decided:** Large: 100 or more


## Chapter 8: Data and saves

Idle games are state plus a tick. This card covers the data side: saves, backend, clock, analytics, repo.
Engine, stack and hosting are on card 8b. Anything that publishes or pushes remains gated on a wall card.


### 8.save: Saves?

*Where the player's ranch lives.*

- **On device only**: localStorage or IndexedDB.
- **On device, plus export and import a save code** ★: Cheap safety net.
- **Cloud sync with accounts**: Needs a backend.

> **Open.** Default if skipped: On device, plus export and import a save code


### 8.backend: Backend?

*Anything social, push or sync needs one.*

- **None, static files**
- **None now, leave room for one** ★
- **A small backend from the start**

> **Open.** Default if skipped: None now, leave room for one


### 8.clock: Clock cheating?

*Players can change the device clock to skip waits.*

- **Trust the clock**: Simple. It is a solo game.
- **Clamp negative time and cap gaps** ★: Light protection against bugs and mistakes.
- **Server time**: Needs a backend.

> **Open.** Default if skipped: Clamp negative time and cap gaps


### 8.analytics: Analytics?

*Privacy-friendly or none.*

- **None**
- **A local stats screen only** ★
- **A privacy-friendly counter**

> **Open.** Default if skipped: A local stats screen only


### 8.repo: Version control?

*The folder is not a git repo yet.*

- **Local git repo** ★
- **Private GitHub repo**
- **No git**

> **Open.** Default if skipped: Local git repo


## Chapter 9: Engine and stack

**Hosting (decided in chat):** a GitHub repo that Cloudflare builds and serves, the same pipeline as `feather`:
Vite build, `vite-plugin-pwa` for the manifest and service worker, `wrangler.jsonc` with static assets from `dist`, and a
GitHub Actions check (`npm test` and `npm run build`). Nothing is created or pushed until a wall card approves it.

**The real choice is how the game is drawn and how the menus are built.** Ranch game screens are mostly menus (skill tree,
catalogue, breeding, orders, settings) around one animated top-down scene. Menus want real text (you asked for scalable text
and screen-reader support); the scene wants fast sprite rendering. That points at a split:
a canvas engine for the scene, plain HTML for the UI. Sizes below are approximate gzipped, so treat them as ballpark.

| Option | What it is | Size | Mobile fit | Cost |
|---|---|---|---|---|
| A. PixiJS scene + HTML UI | Renderer only (WebGL, falls back to canvas). I write the game loop and logic. | a few hundred KB | Excellent: GPU sprites, tiny, you control battery | I build breeding, saves, UI myself (which I would anyway) |
| B. Phaser 3 all-in-one | Full engine: scenes, input, tweens, audio, scale manager | about 1 MB | Good, but larger and menus drawn in canvas hurt text scaling and accessibility | Fastest to a moving scene, awkward for menu-heavy games |
| C. HTML and SVG only | No engine: DOM, CSS animation, SVG creatures | tiny | Fine for a few dozen creatures; battery grows with many animated elements | Simplest. Ceiling: crowded scenes, particles |
| D. Godot web export | A full desktop-class engine compiled to WebAssembly | tens of MB | Poor for PWA: slow first load, no DOM text, weak accessibility | Great tooling, wrong target |

Recommended: **A**, with plain Vite and the same plain-JS style as your other apps, and Preact for the menus only if
the screens get stateful (skill tree, catalogue). Phaser is the fallback if you want one library to do everything.


### 9.engine: How is the game drawn?

*This is the decision that is expensive to change later.*

- **A. PixiJS scene + HTML UI** ★: Fast GPU sprites for the ranch, real HTML for menus. Small.
- **B. Phaser 3 all-in-one**: One library for everything, bigger, menus in canvas.
- **C. HTML and SVG only**: No engine. Simplest, with a ceiling on busy scenes.
- **D. Godot web export**: Real engine, but heavy and poor on mobile PWA.

> **Decided:** A. PixiJS scene + HTML UI


### 9.code_lang: Language?

*Your other apps use plain JavaScript. TypeScript catches data mistakes in a game with lots of content and save files.*

- **Plain JavaScript (like your other apps)**
- **TypeScript** ★: Types for creatures, genes and save schema.

> **Decided:** TypeScript


### 9.ui: Menu layer (for A and C)?

*Skill tree, catalogue, breeding and orders are many stateful screens.*

- **Plain DOM, no library**: Matches your habit. Fine for simple screens.
- **Preact (about 3 KB)** ★: Components and state for many screens.
- **Svelte**: Compiled components, small output, new tool to learn.

> **Decided:** Preact (about 3 KB)


### 9.mobile: Which mobile qualities must it never compromise on?

*These become hard acceptance tests for the first playable, tested on a real phone.*

- **Battery friendly** ★: Pause when hidden, drop to low frame rate when idle.
- **Smooth 60 fps on mid-range phones** ★
- **Small first load (under about 2 MB)** ★
- **Works well on iOS Safari and Android Chrome** ★: Safe areas, audio unlock, no hover.
- **Runs on old, low-end phones**
- **Instant start offline** ★

> **Decided:** Battery friendly, Small first load (under about 2 MB), Works well on iOS Safari and Android Chrome, Runs on old, low-end phones, Instant start offline


## Chapter 10: Priorities and first milestone

Finally, scope. The aim of milestone one is a **playable ugly loop**: produce, spend, upgrade, save, offline,
install. Everything else is layered on a working core.


### 10.mvp: What goes into the first playable?

*Everything not ticked waits for later milestones. Fewer is faster to fun.*

- **Core loop with 3 producers** ★
- **Upgrades and milestones** ★
- **Offline earnings** ★
- **Saving and export** ★
- **Installable PWA** ★
- **Basic sound effects**
- **Real art, not placeholders**
- **First prestige**
- **Settings screen** ★
- **Short tutorial**

> **Open.** Default if skipped: Core loop with 3 producers, Upgrades and milestones, Offline earnings, Saving and export, Installable PWA, Settings screen


### 10.order: What should I do first after these answers?

*The next step on the wall.*

- **Render art mockups for you to pick from** ★: Visual cards next.
- **Write the full spec and architecture**: A tighter document from your answers.
- **Build the ugly playable loop**: Get something on your phone.
- **Make sound samples to audition**: Hear the tone first.

> **Open.** Default if skipped: Render art mockups for you to pick from


### 10.more: Anything we missed, or something you already know you want?

*A catch-all. Skip if nothing comes to mind.*


> **Open.** Default if skipped: (open, no default)


---

# Part 2: Supporting material

## Appendix A: Architecture (proposed defaults)

Assumes the lazy default: plain ES modules, no build. Revisit if the stack answer differs.

```
idle-ranch/
  index.html            shell, <link rel=manifest>, registers the service worker
  manifest.webmanifest  name, icons, display=standalone, orientation, theme_color
  sw.js                 cache-first for app shell, versioned cache name, update flow
  src/
    main.js             boot: load save, catch up offline time, start loop, mount UI
    state.js            the one mutable state object + save/load + version migrations
    loop.js             fixed-step tick, requestAnimationFrame render, visibility handling
    content/            data only: animals.json, upgrades.json, events.json, strings.json
    systems/            production.js, upgrades.js, orders.js, prestige.js, events.js
    ui/                 one file per screen or sheet; renders from state, no game logic
    audio.js            WebAudio unlock on first tap, buses (music, sfx), mute rules
    format.js           number formatting (K, M, B, T or e-notation), time formatting
  assets/               svg, png, audio (hashed names for cache busting)
  design/               this document and its tooling
```

### Game loop

- Simulation runs at a fixed step (for example 10 ticks per second) from a time accumulator, independent of render rate.
- Rendering runs on `requestAnimationFrame`, reads state, never mutates it.
- When the page is hidden, the loop stops. On return, one **catch-up** call advances the simulation by the elapsed time in coarse steps (not one tick at a time), capped by the offline limit.
- All production is expressed as **rates** (units per second) so catch-up is a multiplication, not a replay. Anything that cannot be a rate (random events) is rolled once per catch-up.

### Save format

```json
{ "v": 1, "t": 1760000000000, "coins": 120, "owned": {"chicken": 12}, "upgrades": ["feed1"],
  "prestige": {"legacy": 0, "count": 0}, "stats": {}, "settings": {"music": 0, "sfx": 0.6}, "seen": {} }
```

- `v` is the schema version; `migrations[v]` upgrades older saves on load. Never delete a migration.
- Save on a timer (every 10 s), on `visibilitychange`, and after any purchase.
- Export/import is the same JSON, base64 encoded, with a checksum so typos are caught.

### Numbers

Plain JS doubles hold up to about 1e308 with 15 digits of precision, which is plenty for any readable idle game. Use a
big-number library only if the economy answer is "classic exponential" with values beyond e300.

### PWA

- Manifest: `display: standalone`, `orientation` per your answer, maskable icons 192 and 512, `theme_color` and `background_color` from the palette.
- Service worker: pre-cache the shell and content, versioned cache name, `skipWaiting` plus a small "update ready" toast.
- Audio unlock on first tap; haptics via `navigator.vibrate` where available (not iOS Safari).
- iOS notes: add `apple-touch-icon`, safe-area insets (`env(safe-area-inset-*)`), no `100vh` bugs (use `dvh`).

## Appendix B: Economy primer

The classic model (used by AdVenture Capitalist and its descendants):

```
cost(n)        = baseCost * growth^n                 // price of the (n+1)th unit, growth about 1.07 to 1.15
income(owned)  = owned * baseRate * multipliers      // per second
timeToBuy      = cost(owned) / totalIncome           // the "wait" the player feels
bulkCost(n,k)  = baseCost * growth^n * (growth^k - 1) / (growth - 1)
maxAffordable  = floor( log( coins*(growth-1)/(baseCost*growth^n) + 1 ) / log(growth) )
```

- **Milestone multipliers**: at owned = 25, 50, 100, 200 ... the unit's income doubles. Powerful feeling, cheap to implement.
- **Tier ratio**: each next producer costs about 10x to 12x the previous one and yields about 8x to 10x its income, so the new one is exciting but the old ones stay useful.
- **Wait target**: the first few purchases take 2 to 10 s, mid-game purchases take 30 s to 5 min, late-game 5 to 60 min.
- **Offline**: `earned = min(elapsed, cap) * incomeRate * offlineEfficiency` with efficiency around 0.5 to 1.0. Show it as a "welcome back" summary, never silently.
- **Prestige**: `legacy = floor( (lifetimeCoins / threshold)^0.5 )`, each legacy point giving +1% to +5% income. Sub-linear exponents keep the reset from running away.

### Worked pacing table (illustrative, growth 1.12, tier x11)

| Tier | Producer | Base cost | Base income/s | First purchase wait |
|---|---|---|---|---|
| 1 | Chicken | 10 | 0.2 | about 5 s (by tapping) |
| 2 | Goat | 110 | 2 | about 1 min |
| 3 | Cow | 1,200 | 22 | about 8 min |
| 4 | Orchard | 13,000 | 240 | about 1 h |
| 5 | Creamery | 145,000 | 2,640 | about 6 h |

These are placeholders to be tuned in a spreadsheet and then in play. Content lives in JSON so tuning never touches code.

## Appendix C: Art pipeline

1. Pick style and palette from the wall mockups.
2. Define a **style sheet**: palette tokens, outline weight, corner radius, shading rule, animal construction rules (head ratio, eye style).
3. Build one animal and one building end to end as the **style anchor**, then review on the wall at real phone size.
4. Produce the rest as SVG (or pixel data) generated or authored in code; one file per asset, hashed names.
5. Animate with CSS transforms and small sprite swaps; particles only where the juice answer allows.
6. QA on the wall with image cards; pins for anything off; fix; repeat.

## Appendix D: Audio pipeline

- **UI and reward sounds**: synthesised, tweaked with the knob panel until they feel right; export to small WAV or generate live with WebAudio.
- **Foley and ambience**: generated in batches with Stable Audio Open, auditioned on the wall (A/B), finalised to named WAVs.
- **Music**: loops of 60 to 120 s, crossfaded; if adaptive, stems of equal length that fade in with progression.
- **Budget**: aim for under 3 MB of audio in total so first load stays quick; compress to OGG or MP3 for shipping.
- Game rules: unlock on first tap, duck music under UI chimes, pause on background, respect mute and reduce-motion where relevant.

## Appendix E: Roadmap

| Milestone | Goal | Done when |
|---|---|---|
| M0 | Decisions | All wall cards answered and this document updated |
| M1 | Ugly playable loop | Produce, spend, upgrade, save, offline, installable on your phone |
| M2 | Feel pass | Juice, sound effects, first real art, tutorial |
| M3 | Depth | Second system (crafting or orders), events, achievements, prestige |
| M4 | Content | The planned animals, upgrades and writing in place |
| M5 | Polish and share | Accessibility pass, icons, onboarding, hosting decision |

Each milestone ends in a wall card (accept, redo or reject) before the next begins.

## Appendix F: Risks and mitigations

| Risk | Why it matters | Mitigation |
|---|---|---|
| Scope creep | Many systems, one author | Pillars as tiebreaker; milestone cards; the "worth doing?" format for extras |
| Balance drift | Idle games break on one bad number | Content in JSON, tuning spreadsheet, a headless sim script that plays N hours in seconds |
| Save corruption | Losing a ranch ends the fun | Versioned saves, checksum, export code, back-up slot |
| Art inconsistency | Piecemeal assets look unrelated | Style sheet and style anchor first |
| iOS PWA quirks | No vibration, push only when installed, audio unlock | Feature-detect, graceful fallbacks, test on a real phone |
| Offline abuse or bugs | Clock changes, long gaps | Clamp negative time, cap gaps, log the adjustment |
| Audio licensing | Packs have varied licences | Prefer generated or synthesised; record the source of every file |

## Appendix G: Glossary

- **Idle / incremental game**: progress happens over time without input; the player makes spending decisions.
- **Producer**: something that generates currency per second.
- **Milestone multiplier**: a bonus at a count threshold (25, 50, 100 owned).
- **Prestige**: voluntarily resetting for a permanent bonus.
- **Offline progress**: calculating what happened while the app was closed.
- **Juice**: feedback polish that makes actions feel good (bounce, particles, sound).
- **Vertical slice**: one small part of the game finished to final quality, used to set the bar.
- **PWA**: a website with a manifest and a service worker that can install and run offline.
- **Style anchor**: the first fully finished asset that all others are matched to.

## Appendix H: Decision log

Generated from the wall by `build.py answers`. Open items show the recommendation that applies by default.

## Appendix I: Locked 2D art direction (confirmed on the wall, 2026-10-02; superseded by appendix J)

| Decision | Value |
|---|---|
| View and style | Top-down flat vector, drawn in code, rasterised to textures for PixiJS |
| Ranch layout | Winding path with circular plot stops; scrolls down as you unlock new stops |
| Creature style | Inked: warm brown outline `#5b4636`, about 3.4 px at a 120 px sprite, flat fills, blush cheeks, dot eyes |
| Palette | Peach and lavender (values in `design/tokens.json`) |
| Time of day | Real-time day and night; night is a blue multiply overlay (`#3a4fa8` at 60%) with warm lit windows |
| UI | Flat, light chrome that stays light at night; bottom tabs: Ranch, Creatures, Breed, Skills, Shop |
| Font | Open: placeholder Segoe UI until the font card (rounded web font to be bundled) |
| Creature Book | Grid of cards (3 columns, silhouettes for unfound); tapping opens a field-guide page with breeding hints |

Reference mockups: `design/mockups/out/ranch-day.png`, `ranch-night.png`. Source: `design/mockups/gen.py`.

## Appendix J: 3D grassy field (supersedes appendix I, 2026-10-02)

The ranch is now a 3D scene. The flat path map and the Pixi renderer are retired. Reasoning and the running log are in `DECISIONS.md`.

| Decision | Value |
|---|---|
| Engine | three.js 0.186 (same version as the owner's `feather`), WebGL, no shadow maps |
| View | Fixed 3/4 camera, 40 degrees above the ground, field fitted to the phone width; drag pans slightly |
| Look | Peach and lavender palette, three-band cel shading, inked outlines (back faces pushed out along normals), blob shadows |
| Field | Grass plane with a tiling mottled texture, 520 instanced grass tufts, 12 instanced trees, a pond, four lanterns that light at night |
| Creatures | Placeholder models built from primitives (slime, drake, unicorn, phoenix). They wander, rest, hop when tapped; legs swing with distance walked, wings flap. Real `.glb` models from the modeler replace them by id (`public/models/<id>.glb`) |
| Land | Shop, Land tab: plots cost 50 x 1.5^n coins, up to 12, filled from the middle row outward. The next free slot shows a dashed "+" square; tapping it opens the shop |
| Crops | Daisy, Strawberry, Pumpkin, Sunflower (two fruits, two flowers), values in `src/content/crops.json` |
| Harvest | Tap a ripe plot for an instant harvest, 25% more. Untouched, a ripe crop is harvested automatically 10 s later and the plot replants itself, also while the app is closed (offline cap 12 h) |
| Mobile budget | 30 fps cap, pixel ratio at most 2, at most 3 visible creatures per kind, shared geometries, instanced grass and trees, render loop stops when hidden. First load about 170 KB of script gzipped, 706 KB precached in total |

### Model contract for the modeler (project `model-pipeline`)

`public/models/<id>.glb` for drake, unicorn, phoenix, slime, daisy, strawberry, pumpkin, sunflower. +Y up, facing +Z, feet at the origin, flat colours or vertex colours, no textures, uncompressed. Creatures: 1500 triangles or fewer; crops 400 or fewer. Animated nodes named `leg_fl`, `leg_fr`, `leg_bl`, `leg_br` (or `leg_l`, `leg_r` for the phoenix) and `wing_l`, `wing_r`, with pivots at the joints. Optional and animated when present: `tail`, `ear_l`, `ear_r`. `npm test` checks every file in `public/models/` against this contract. The game dresses them in toon shading and an outline itself. Look note from the owner (2026-10-03): the models should be **less Play-Doh looking**: firm silhouettes, a few crisp edges and planes where a form turns, features that read as their own shapes and taper to a real point or edge, and some surface variety instead of one even matte tone; still cute and round in proportion (the full reading is in `HANDOFF-3D.md`, Look).

### Not built yet (next candidates)

Breeding, the skill tree, the Creature Book screen, crop models from `.glb` (crops still use the placeholder shapes), a pinch-to-zoom camera, and the font choice.

## Appendix K: 3D view pass (2026-10-02)

Camera, harvest effects, richer field, creature life, night, weather and shadows were added on top of appendix J. Details, limits and the reasons are in `DECISIONS.md`; the controls are in `README.md`. Summary of the player-facing behaviour: orbit and pinch camera with four preset views; harvest bursts and flying coins; a fenced field with barn, windmill, wildflowers, pond and lanterns; creatures that graze, watch each other, notice taps, leave footprints and sleep at night; fireflies, stars and a moon; occasional rain with puddles and a rainbow; soft sun shadows that switch off by themselves on slow phones.

## Appendix L: the big 3D batch (2026-10-02)

Seven items on top of appendices J and K; the reasons, limits and measurements are in `DECISIONS.md` ("the big 3D batch").

| Area | What is in the game now |
|---|---|
| Models | Creatures and crops both load `public/models/<id>.glb` when present and fall back to the placeholders. `npm test` checks triangle budgets (creatures 1,500, crops 400) and the named moving parts |
| Creatures | Twelve, described in `src/content/creatures.json` (shared with the Creature Book): Moon, Mint and Rose Slime; Ember, Frost and Moss Drake; Pearl and Sun Unicorn; Cinder and Ash Phoenix (the firebird the owner chose); Fire Chick; Ember Rooster. A variant is a row of data: `builder`, `palette`, `shape`, `size` |
| Animation | Happy hop when a plot nearby is harvested, sit-and-yawn before sleep, stretch after waking, one idle fidget per species (wag, ruffle, jiggle), eased walking with body roll, swaying tails and ears |
| Crops | Three stages each: a shared sprout, a growing shape, a fuller and brighter ripe shape. Soil darkens after a harvest or a planting and in rain. An apple tree (three stages) for a future orchard plot |
| World | Hills on the horizon, a stream with a bridge, a path from the front gate, a roped-off second paddock with the orchard, a back gate to the barn. The barn (breeding) and the ranch tree (grows in six stages, for skills) are tappable |
| Camera | Double-tap the grass to zoom in and again to return; the last view is remembered; a haptic tick on view change |
| Review tools | `?shot=<name>` frozen repeatable pictures, `?demo`, `?stats`, `?gallery` (also `?gallery=id,id` for a close look) |
| Budget | Demo ranch, Corner view: 177 draw calls and 100,000 triangles with shadows (277 and 658,000 before the batch); 195 KB of script gzipped, 789 KB precached |


| Question | Value | Source |
|---|---|---|
| 1.core_loop | Idle plus collect and breed | answered |
| 1.session | Medium, 5 to 10 min | answered |
| 1.tone | Cozy and wholesome | answered |
| 1.audience | Just me, on my phone | answered |
| 1.ending | Endless | answered |
| 1.pillars | Collecting, Discovery and surprise, Relaxing | answered |
| 1.name | Decide later | answered |
| 1.inspo | Hate cookie clicker
love Rusty's retirement, animal crossing, monster rancher, pokemon | answered |
| 2.producers | Hired hands, Crops and fields, Animals, Quarry and mining, Workshop and crafting | answered |
| 2.animal_depth | Breeding and traits | answered |
| 2.active | Fulfil orders, Tap to collect | answered |
| 2.automation | Automatic from the start | answered |
| 2.layout | One illustrated scene with slots | answered |
| 2.prestige | One prestige layer | answered |
| 2.offline | Generous, 12 h or more cap | answered |
| 2.fail | Never | answered |
| 2.events | Weekly challenge, Weather, Daily gift | answered |
| 3.numbers | Millions to billions with names | answered |
| 3.length | 2 to 4 weeks | answered |
| 3.currencies | Coins, Reputation or stars, Prestige currency | answered |
| 3.upgrades | A tech or skill tree | answered |
| 3.money | None, ever | answered |
| 3.prestige_name | Retirement | answered |
| 4.style | Flat vector / geometric | answered |
| 4.art_source | Claude draws it as SVG or pixel data | answered |
| 4.palette | Warm earthy pastels | answered |
| 4.time | Real-time day and night | answered |
| 4.view | Top-down | answered |
| 4.animal_look | Cute and round | answered |
| 4.avatar | No character | answered |
| 4.ui_style | Clean flat UI | answered |
| 4.juice | Balanced | answered |
| 4.font | Rounded friendly display | answered |
| 4.art_refs | Animal crossing, fantasy life, story of seasons | answered |
| 5.music | None | answered |
| 5.audio_source | Mix | default |
| 5.sfx_style | Soft wooden clicks and ASMR | default |
| 5.ambience | Birdsong, Wind in grass, Night crickets | default |
| 5.voices | Each species a musical note | default |
| 5.audio_default | All off until enabled | answered |
| 5.audio_controls | Vibration (haptics) with a toggle, Mute button on the main screen, Mute when the app is in the background | answered |
| 6.orientation | Portrait only | answered |
| 6.nav | Bottom tab bar | answered |
| 6.desktop | Phone column, centred on desktop | default |
| 6.install | A gentle prompt after a few minutes of play | answered |
| 6.notify | None | answered |
| 6.offline_pwa | Fully offline after first load | answered |
| 6.a11y | Reduce-motion setting, Scalable text, No flashing, Large tap targets and thumb-zone layout | answered |
| 6.lang | English only | answered |
| 6.onboarding | Short guided start | answered |
| 7.setting | Fantasy ranch | answered |
| 7.voice | Light flavour text | answered |
| 7.humour | Wholesome kindness, Absurdist escalation | answered |
| 7.npcs | A mysterious merchant | answered |
| 7.collect | A catalogue of animals and items | answered |
| 7.scale | Large: 100 or more | answered |
| 8.save | On device, plus export and import a save code | default |
| 8.backend | None now, leave room for one | default |
| 8.clock | Clamp negative time and cap gaps | default |
| 8.analytics | A local stats screen only | default |
| 8.repo | Local git repo | default |
| 9.engine | A. PixiJS scene + HTML UI | answered |
| 9.code_lang | TypeScript | answered |
| 9.ui | Preact (about 3 KB) | answered |
| 9.mobile | Battery friendly, Small first load (under about 2 MB), Works well on iOS Safari and Android Chrome, Runs on old, low-end phones, Instant start offline | answered |
| 10.mvp | Core loop with 3 producers, Upgrades and milestones, Offline earnings, Saving and export, Installable PWA, Settings screen | default |
| 10.order | Render art mockups for you to pick from | default |
| 10.more | (open, no default) | default |
