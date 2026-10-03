import * as THREE from 'three';
import tokens from './tokens.json';
import producersJson from './content/producers.json';
import cropsJson from './content/crops.json';
import config from './content/game.json';
import { buy, maxAffordable, newState, offlineGain, totalIncome, type Producer, type State } from './game/economy.ts';
import { autoHarvest, buyPlot, cropOf, isRipe, MAX_PLOTS, plant, plotsRate, progress, tapHarvest, type Crop } from './game/crops.ts';
import { fmt, fmtRate } from './game/format.ts';
import { exportCode, importCode, load, save as saveGame } from './game/save.ts';
import { createSheet } from './ui/sheet.ts';
import { setupProgress, unlocks, species, breedCfg, skillDefs } from './progress-ui.ts';
import { skillEffects, totalRanks, treeStage } from './game/skills.ts';
import { setupBarn } from './breeding-ui.ts';
import { audio } from './audio.ts';
import { levelOf, plotCap, unlockLevel } from './game/progress.ts';
import { coinBurst, plotView, shopTalk, shopView, type Ctx } from './ui/views.ts';
import { createWorld, FIELD } from './scene/world.ts';
import { Walker, type Life } from './scene/walker.ts';
import { specOf } from './scene/creatures.ts';
import { forSaleMarker, geoOf, onPlot, PlotView, slotPos, usePlantModel } from './scene/plants.ts';
import { loadModel, loadPlantGeometry } from './scene/models.ts';
import { initPortraits, portraitSrc } from './scene/portraits.ts';
import { createFx } from './scene/fx.ts';
import { FENCE, POND, TREE } from './scene/env.ts';
import { captureHook, statsOverlay } from './debug.ts';
import { setupBugReport, watchErrors } from './bugreport.ts';

// Colours live in design/tokens.json (single source); CSS reads them as variables.
for (const [k, v] of Object.entries(tokens.colors)) document.documentElement.style.setProperty(`--${k}`, v);
watchErrors(); // from the first script onward, so a bug report can carry the errors of this visit

const producers = producersJson as Producer[];
const crops = cropsJson as Crop[];
const VISIBLE_PER_KIND = 3; // mobile budget: more owned creatures than this still count for income but are not all drawn
const params = new URLSearchParams(location.search);

// ?shot=<name>: a frozen, repeatable picture for review (fixed random seed, demo ranch, named camera view, no HUD). `view` indexes VIEWS in camera.ts.
const SHOTS: Record<string, { view: number; hour: number; rain?: boolean; burst?: boolean; zoom?: number; at?: [number, number] }> = {
  'corner-day': { view: 1, hour: 12 }, 'corner-night': { view: 1, hour: 22 }, rain: { view: 1, hour: 14, rain: true },
  'front-day': { view: 0, hour: 12 }, 'top-day': { view: 2, hour: 12 }, 'low-day': { view: 3, hour: 12 }, 'low-sleep': { view: 3, hour: 23 },
  'harvest-burst': { view: 1, hour: 12, burst: true }, 'front-night': { view: 0, hour: 22 }, crops: { view: 1, hour: 12, zoom: 0.5 }, orchard: { view: 1, hour: 12, zoom: 0.8, at: [-14, -17] },
};
const shot = SHOTS[params.get('shot') ?? ''] as (typeof SHOTS)[string] | undefined;
/** ?demo (and every ?shot): a full ranch that is never saved, 12 plots with each crop at each stage and 3 of each shop creature. */
const demo = shot !== undefined || params.has('demo');
if (shot) { let s = 7; Math.random = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function demoState(now: number): State {
  const s = newState(producers, config, now);
  s.coins = 1e6;
  for (const p of producers) s.owned[p.id] = p.bred ? 0 : 3; // the four shop creatures; bred variants would crowd the picture
  s.plots = Array.from({ length: MAX_PLOTS }, (_, i) => {
    const c = crops[i % crops.length];
    return { crop: c.id, plantedAt: now - c.growSec * 1000 * [0.12, 0.55, 1.02][((i >> 2) + i) % 3] };
  });
  return s;
}

/** 0 = full day, 1 = full night. ?hour=22 overrides the clock so night can be previewed. */
function nightFactor(h: number): number {
  if (h < 5 || h >= 20.5) return 1;
  if (h < 7) return 1 - (h - 5) / 2;
  if (h < 18) return 0;
  return (h - 18) / 2.5;
}
const hourNow = () => {
  const q = shot ? String(shot.hour) : params.get('hour');
  if (q !== null) return Number(q);
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
};
const ORIGIN = new THREE.Vector3();
const HARVEST_COLORS = { flower: [0xffffff, 0xf4b6d2, 0xffd166, 0xb9a4f0], fruit: [0xe8604c, 0xf2a65a, 0x8ce99a, 0xffd166] };

async function main() {
  const root = document.getElementById('app')!;
  const host = document.getElementById('stage')!;
  if (params.has('gallery')) return (await import('./gallery.ts')).gallery(host);
  const state: State = demo ? demoState(Date.now()) : load(() => newState(producers, config, Date.now()));
  // importing: a loaded save code is on disk and the page is about to reload; the pagehide save must not overwrite it with the old ranch
  let importing = false, warned = false;
  const save = (s: State) => {
    if (demo || importing) return;
    if (!saveGame(s) && !warned) { warned = true; prog.toast('Could not save. Copy a save code in Settings to keep your ranch.'); }
  };
  if (!demo) try { void navigator.storage?.persist?.().catch(() => {}); } catch { /* no persistent storage here */ }
  const live = { ...config, offlineEfficiency: 1 }; // while playing, harvests pay in full
  const fxs = () => skillEffects(state, skillDefs); // what the bought skills change right now
  let barn!: ReturnType<typeof setupBarn>; // the breeding barn (breeding-ui.ts)
  let prog!: ReturnType<typeof setupProgress>; // ranch level, goals and celebrations (progress-ui.ts), created once the sheet exists
  let bugs!: ReturnType<typeof setupBugReport>; // Settings, "Report a bug" (bugreport.ts)
  const ctx: Ctx = {
    state, producers, crops, now: Date.now, mods: () => fxs().mods,
    gate: {
      producer: (id) => (prog.isProducerUnlocked(id) ? 0 : unlockLevel(unlocks.producers, id)),
      crop: (id) => (prog.isCropUnlocked(id) ? 0 : unlockLevel(unlocks.crops, id)),
      plotCap: () => prog.plotCap(),
      plotLevel: (n) => { let l = 1; while (plotCap(unlocks, l) < n && l < 50) l++; return l; },
    },
  };
  const rate = () => totalIncome(producers, state) * fxs().creatureIncome + plotsRate(crops, state, fxs().mods);

  const world = createWorld(host, (x, z) => onPlot(MAX_PLOTS, x, z, 0.3) || Math.abs(x) > FENCE.x + 0.5, shot ? 2 : undefined);
  const fx = createFx(world.scene);
  // where creatures cannot walk: plots, the pond and the trunk of the ranch tree
  const field = { ...FIELD, blocked: (x: number, z: number) => onPlot(state.plots.length, x, z) || Math.hypot((x - POND.x) / (POND.rx + 0.5), (z - POND.z) / (POND.rz + 0.5)) < 1 || Math.hypot(x - TREE.x, z - TREE.z) < 0.9 };

  // ---- creatures: real models if the modeler delivered them, otherwise the procedural placeholders ----
  const kinds = [...new Set(producers.map((p) => p.kind))];
  const models = Object.fromEntries(await Promise.all(kinds.map(async (k) => [k, await loadModel(k)] as const)));
  const walkers: Walker[] = [];
  // a species the model builders do not know yet (a bred colour variant) is drawn as the species it is a variant of
  const builderOf = (k: string) => species.find((s) => s.id === k)?.builder ?? k;
  const tag = new WeakMap<Walker, string>();
  initPortraits(world.renderer, (k) => models[k]); // menu pictures come from the same models
  const makeWalker = (k: string) => { try { return new Walker(k, field, models[k]?.clone(true)); } catch { return new Walker(builderOf(k), field, models[builderOf(k)]?.clone(true)); } };
  const ownedOfKind = (k: string) => producers.filter((p) => p.kind === k).reduce((a, p) => a + (state.owned[p.id] ?? 0), 0);
  const syncWalkers = () => {
    for (const k of kinds) {
      let have = walkers.filter((w) => tag.get(w) === k).length;
      for (; have < Math.min(ownedOfKind(k), VISIBLE_PER_KIND + fxs().visibleBonus); have++) {
        const w = makeWalker(k);
        tag.set(w, k);
        walkers.push(w);
        world.scene.add(w.group);
      }
    }
  };
  syncWalkers();
  const life: Life = { night: 0, walkers, attention: null, fx };

  // ---- plots (crop models swap in the same way as creature models) ----
  await Promise.all(crops.map(async (c) => { const g = await loadPlantGeometry(c.id); if (g) usePlantModel(c.id, g); }));
  const views: PlotView[] = [];
  const marker = forSaleMarker();
  world.scene.add(marker);
  const syncPlots = () => {
    while (views.length < state.plots.length) { const v = new PlotView(views.length); views.push(v); world.scene.add(v.group); }
    marker.visible = state.plots.length < MAX_PLOTS;
    if (marker.visible) { const [x, z] = slotPos(state.plots.length); marker.position.set(x, 0.04, z); }
  };
  syncPlots();

  // ---- HUD, popups, effects, sheets ----
  const coinsEl = document.getElementById('coins')!;
  const rateEl = document.getElementById('rate')!;
  const hud = () => { coinsEl.textContent = fmt(state.coins); rateEl.textContent = fmtRate(rate()); };
  const rel = (p: { x: number; y: number }) => { const r = root.getBoundingClientRect(); return { x: p.x - r.left, y: p.y - r.top }; };
  const popup = (text: string, at: THREE.Vector3) => {
    const p = rel(world.toScreen(at)), el = document.createElement('div');
    el.className = 'pop';
    el.textContent = text;
    el.style.left = `${p.x}px`;
    el.style.top = `${p.y}px`;
    el.addEventListener('animationend', () => el.remove());
    root.appendChild(el);
  };
  /** A few coins that fly from the plot up into the coin counter. */
  const flyCoins = (at: THREE.Vector3, n: number) => {
    const from = rel(world.toScreen(at)), pill = coinsEl.getBoundingClientRect(), to = rel({ x: pill.left - 14, y: pill.top + pill.height / 2 });
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div');
      c.className = 'coinfly';
      c.style.left = `${from.x}px`; c.style.top = `${from.y}px`;
      root.appendChild(c);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        c.style.transitionDelay = `${i * 70}ms`;
        c.style.transform = `translate(${to.x - from.x + (Math.random() - 0.5) * 16}px, ${to.y - from.y}px) scale(0.6)`;
        c.style.opacity = '0.2';
      }));
      c.addEventListener('transitionend', () => c.remove(), { once: true });
      setTimeout(() => c.remove(), 1500);
    }
  };
  const plotPoint = (i: number) => { const [x, z] = slotPos(i); return new THREE.Vector3(x, 1.2, z); };
  /** Everything that happens when a plot is harvested: petals or berries, a plant pop, a float-up number, coins into the HUD. */
  const harvestFx = (i: number, coins: number, tapped: boolean) => {
    const cr = cropOf(crops, state.plots[i]);
    const [x, z] = slotPos(i);
    fx.burst(new THREE.Vector3(x, 0.7, z), HARVEST_COLORS[cr?.kind ?? 'flower'], tapped ? 28 : 10);
    views[i]?.pop();
    for (const w of walkers) if (Math.hypot(w.group.position.x - x, w.group.position.z - z) < (tapped ? 5 : 3.2)) w.cheer(); // creatures close by are happy about it
    popup(`+${fmt(coins)}`, plotPoint(i));
    audio.sfx(tapped ? 'harvest' : 'coin');
    flyCoins(plotPoint(i), tapped ? 5 : 2);
  };

  /** A new planting gets watered: droplets fly and the soil goes dark for a few seconds. */
  const plantFx = (i: number) => { const [x, z] = slotPos(i); fx.burst(new THREE.Vector3(x, 0.5, z), [0x8fd3e8, 0xbfe6f5, 0xffffff], 14); views[i]?.water(); };

  let shopTab = 'land';
  const openShop = (tab = shopTab) => { shopTab = tab; sheet.open(() => shopView(ctx, shopTab)); };
  const openPlot = (i: number) => sheet.open(() => plotView(ctx, i));
  /** Ranch overview (D042): numbers the game already has, rows open the menu they belong to. */
  const ranchView = () => {
    const lv = levelOf(state.xp), row = (to: string, ico: string, name: string, val: string) => `<button class="plotrow" data-act="goto" data-to="${to}"><i class="ico">${ico}</i><b>${name}</b><span>${val}</span></button>`;
    const used = state.plots.filter((p) => cropOf(crops, p)).length, found = species.filter((s) => s.id in state.discovered).length;
    const owned = state.plots.length, more = prog.plotCap() - owned; // plotCap is the level's cap, not plots owned (D042)
    return '<h2>Ranch</h2><div class="ranch">' + row('level', '⭐', 'Level ' + lv.level, (lv.need ? `${fmt(lv.into)} / ${fmt(lv.need)} xp` : 'Top level') +
      `<i class="rp"><i style="width:${lv.need ? Math.floor((lv.into / lv.need) * 100) : 100}%"></i></i>`) +
      `<div class="plotrow"><i class="ico"><i class="cn"></i></i><b>Income</b><span>${fmtRate(rate())}</span></div>` +
      row('shop', '🌱', 'Plots', `${used} of ${owned} planted` + (more > 0 ? ` · ${more} more to buy` : '')) +
      row('book', `<img src="${portraitSrc('slime', import.meta.env.BASE_URL + 'art/slime.svg')}" alt="" />`, 'Creatures', `${Object.values(state.owned).reduce((a, b) => a + b, 0)} on the ranch · ${found} of ${species.length} found`) +
      row('goals', '🎯', 'Goals', `${state.goals.filter((g) => g.done).length} of ${state.goals.length} done`) + row('skills', '🌳', 'Skills', state.rep + ' reputation') + '</div>';
  };
  const sheet = createSheet(root, (act, d, el) => {
    if (act === 'toggle') { if (d.what === 'sound') audio.setSound(!audio.sound); else audio.setHaptics(!audio.haptics); sheet.refresh(); return; }
    audio.sfx(act === 'plant' ? 'plant' : act === 'buy' || act === 'plot' || act === 'skill' ? 'buy' : 'click');
    if (prog.handle(act, d) || barn.handle(act, d) || bugs.handle(act) || saveCodes(act)) return;
    if (act === 'goto') { const go: Record<string, () => void> = { shop: () => openShop('land'), book: prog.openBook, skills: prog.openSkills, level: () => document.getElementById('lvl')!.click(), goals: () => document.getElementById('goalsChip')!.click() }; go[d.to!](); return; }
    if (act === 'tab') { shopTab = d.tab!; sheet.refresh(); return; }
    if (act === 'buy') {
      const p = producers.find((x) => x.id === d.id)!;
      if (!prog.isProducerUnlocked(p.id)) return;
      const bought = buy(producers, state, p.id, d.k === 'max' ? maxAffordable(p, state.owned[p.id] ?? 0, state.coins) : Number(d.k));
      if (bought > 0) { prog.creaturesBought(bought); shopTalk.said = p.id; coinBurst(el.getBoundingClientRect(), `+${bought}!`); }
      syncWalkers();
    } else if (act === 'plot') {
      if (buyPlot(state, Date.now(), prog.plotCap())) { coinBurst(el.getBoundingClientRect(), '+1!'); prog.plotBought(); syncPlots(); save(state); hud(); openPlot(state.plots.length - 1); return; }
    } else if (act === 'plant') { if (prog.isCropUnlocked(d.crop!) && plant(state, crops, Number(d.i), d.crop!, Date.now())) { prog.planted(); plantFx(Number(d.i)); } }
    else if (act === 'edit') { openPlot(Number(d.i)); return; }
    save(state); hud(); sheet.refresh();
  });
  prog = setupProgress({ root, state, crops, producers, sheet, rate, save: () => save(state), hud });
  document.querySelector('#tabs [data-nav="ranch"]')!.addEventListener('click', () => { world.rig.home(); sheet.open(ranchView); });
  document.querySelector('#tabs [data-nav="shop"]')!.addEventListener('click', () => openShop());
  document.querySelector('#tabs [data-nav="creatures"]')!.addEventListener('click', () => prog.openBook());
  barn = setupBarn({
    state, species, cfg: breedCfg, unlocks, sheet, effects: fxs, toast: prog.toast, save: () => save(state), onPair: (a, b) => pairKinds(a, b),
    onHatched: (child, isNew) => {
      prog.hatched(child, isNew);
      const before = walkers.length;
      syncWalkers();
      walkers.slice(before).find((w) => tag.get(w) === child)?.emerge(world.barnPoint); // the hatchling walks out of the barn door
      fx.hatch(world.barnPoint);
      hud();
    },
  });
  document.querySelector('#tabs [data-nav="breed"]')!.addEventListener('click', () => barn.openBarn());
  document.querySelector('#tabs [data-nav="skills"]')!.addEventListener('click', () => prog.openSkills());
  // edge rails (D026): a tap on either handle or on empty ground (D039) opens both; they close after 4 s without a touch on them. Pure CSS transforms, one timer, no per-frame work.
  const rails = document.getElementById('tabs')!;
  const handles = rails.querySelectorAll<HTMLButtonElement>('.h');
  let railT = 0;
  const railOpen = (open: boolean) => {
    rails.classList.toggle('open', open);
    handles.forEach((h) => { h.setAttribute('aria-expanded', String(open)); h.setAttribute('aria-label', open ? 'Menu open' : 'Open menu'); });
    clearTimeout(railT);
    if (open) railT = window.setTimeout(() => railOpen(false), 4000);
  };
  handles.forEach((h) => h.addEventListener('click', () => railOpen(true)));
  rails.addEventListener('pointerdown', () => { if (rails.classList.contains('open')) railOpen(true); }); // any touch on a sign restarts the 4 s
  rails.addEventListener('focusin', () => { if (rails.classList.contains('open')) railOpen(true); });
  let eggKey = '';
  const syncEggs = () => { // eggs by the barn door: all of them, the ready ones glow
    const ready = state.eggs.filter((e) => Date.now() >= e.readyAt).length, key = state.eggs.length + ':' + ready;
    if (key !== eggKey) { eggKey = key; world.setBarnEggs(state.eggs.length, ready); }
  };
  syncEggs();
  let treeKey = -1;
  const syncTree = () => { const st = treeStage(totalRanks(state)); if (st !== treeKey) { treeKey = st; world.setRanchTree(st); } }; // the ranch tree grows with the skills bought
  syncTree();

  // ---- breeding in the field: tap one creature, then another; they walk to the barn together and an egg appears ----
  let picked: Walker | null = null;
  let pairing = false;
  const clearPick = () => { picked?.select(false); picked = null; };
  const tapCreature = (w: Walker) => {
    w.hop = 1;
    prog.petted();
    audio.note(tag.get(w) ?? w.kind);
    if (pairing || !barn.unlocked()) return;
    if (picked === w) { clearPick(); return; }
    if (!picked) {
      if (!barn.canStart()) { prog.toast(barn.status()); return; }
      picked = w;
      w.select(true);
      prog.toast('Now tap another creature to pair them.');
      return;
    }
    const first = picked, a = tag.get(first)!, b = tag.get(w)!;
    clearPick();
    if (!barn.canPair(a, b)) { prog.toast(a === b ? 'Two of the same kind need two creatures.' : 'You need to own both to pair them.'); return; }
    pairWalkers(first, w);
  };
  /** Sends two creatures to the barn door together; when both arrive an egg appears. */
  const pairWalkers = (first: Walker, w: Walker) => {
    const a = tag.get(first)!, b = tag.get(w)!;
    pairing = true;
    first.select(true);
    w.select(true);
    const door = world.barnPoint;
    let arrived = 0;
    const done = () => { pairing = false; first.select(false); w.select(false); first.release(); w.release(); };
    const arrive = () => {
      if (++arrived < 2) return;
      if (barn.startPair(a, b)) { world.barnHop(); fx.hearts(door); syncEggs(); }
      done();
    };
    first.goTo(door.x - 0.6, door.z + 0.7, arrive);
    w.goTo(door.x + 0.6, door.z + 0.7, arrive);
    window.setTimeout(() => { if (pairing) done(); }, 60_000); // safety: never leave them stuck
  };
  /** From the barn menu: finds one walker of each chosen kind (two different ones when both are the same kind). */
  const pairKinds = (a: string, b: string): boolean => {
    if (pairing || !barn.canStart() || !barn.canPair(a, b)) return false;
    const first = walkers.find((w) => tag.get(w) === a), second = walkers.find((w) => w !== first && tag.get(w) === b);
    if (!first || !second) return false;
    clearPick();
    pairWalkers(first, second);
    return true;
  };

  // ---- weather: now and then it rains; a rainbow follows ----
  const weather = { rain: 0, target: 0, until: 0, next: Date.now() + 8 * 60_000 + Math.random() * 8 * 60_000, rainbow: 0, rainbowUntil: 0, wind: 0, windTarget: 0, windNext: Date.now() + (2 + Math.random() * 5) * 60_000 };
  const wset = shot?.rain ? 'rain' : params.get('weather');
  if (wset === 'rain') { weather.target = 1; weather.until = Infinity; }
  if (wset === 'rainbow') { weather.rainbowUntil = Infinity; weather.rainbow = 1; }
  if (wset === 'wind') { weather.windTarget = 1; weather.windNext = Infinity; }
  /** Morning mist: thickest about six, gone by nine. */
  const mistAt = (h: number) => (wset === 'mist' ? 1 : h >= 4.5 && h < 9 ? Math.max(0, Math.min(1, (h - 4.5) / 1.5, (9 - h) / 2)) : 0);
  const weatherTick = () => {
    const now = Date.now();
    if (now > weather.windNext) { weather.windTarget = Math.random() < 0.4 ? 0.5 + Math.random() * 0.5 : 0; weather.windNext = now + (3 + Math.random() * 6) * 60_000; } // windy spells come and go
    if (weather.target === 1 && now > weather.until) { weather.target = 0; weather.rainbowUntil = now + 100_000; weather.next = now + 12 * 60_000 + Math.random() * 12 * 60_000; }
    else if (weather.target === 0 && now > weather.next) { if (Math.random() < 0.35) { weather.target = 1; weather.until = now + 60_000 + Math.random() * 60_000; } else weather.next = now + 8 * 60_000; }
  };

  // ---- time: live play, offline earnings, harvests ----
  /** Moves the game to `now`. Small gaps are live play; big gaps are offline earnings (capped, clock-back safe). */
  const advance = (now: number) => {
    const dt = now - state.t;
    if (dt < 0) { state.t = now; return; }
    const offline = dt > 5000;
    const e = fxs();
    const cfg = offline ? { ...config, offlineCapHours: config.offlineCapHours + e.offlineCapBonus } : live;
    const income = totalIncome(producers, state) * e.creatureIncome;
    let gain = offline ? offlineGain(income, dt, cfg) : (income * dt) / 1000;
    for (let i = 0; i < state.plots.length; i++) { // plain loops in everything that runs every frame: no closures to collect
      const p = state.plots[i], cr = cropOf(crops, p);
      if (!cr) continue;
      const h = autoHarvest(p, cr, now, cfg, e.mods);
      gain += h.coins;
      if (h.cycles > 0) prog.harvested(cr, h.cycles, false);
      if (h.coins > 0 && !offline) harvestFx(i, h.coins, false);
    }
    state.coins += gain; state.lifetime += gain; state.t = now;
    if (offline && dt > 60_000 && gain > 0) sheet.welcome(gain, dt);
  };

  // ---- input: one finger orbits, two pinch and pan, a tap picks a plot, the for-sale square or a creature ----
  host.addEventListener('pointerdown', (e) => { world.rig.down(e); host.setPointerCapture(e.pointerId); });
  host.addEventListener('pointermove', (e) => world.rig.move(e));
  host.addEventListener('wheel', (e) => { e.preventDefault(); world.rig.wheel(e); }, { passive: false });
  host.addEventListener('contextmenu', (e) => e.preventDefault());
  host.addEventListener('pointercancel', (e) => world.rig.up(e));
  host.addEventListener('pointerup', (e) => {
    const tap = world.rig.up(e);
    if (!tap) return;
    life.attention = { ...groundPoint(e.clientX, e.clientY), at: performance.now() / 1000 };
    const hit = world.pick(e.clientX, e.clientY, ['plot', 'forSale', 'walker', 'barn', 'tree']);
    if (!hit) { if (tap === 'double') world.rig.focus(life.attention.x, life.attention.z); else railOpen(true); return; } // tap the grass opens the rails (D039); double-tap zooms in there, again to come back
    if (hit.userData.walker) return tapCreature(hit.userData.walker as Walker);
    if (hit.userData.barn) { world.barnHop(); if (barn.hatchReady()) return; return prog.toast(barn.status()); }
    if (hit.userData.tree) { world.treeHop(); return prog.openSkills(); } // the ranch tree is where skills are bought
    if (hit.userData.forSale) return openShop('land');
    const i = hit.userData.plot as number, p = state.plots[i], cr = p && cropOf(crops, p);
    if (cr && isRipe(p, cr, Date.now(), fxs().mods)) {
      const g = tapHarvest(p, cr, Date.now(), fxs().mods);
      state.coins += g; state.lifetime += g;
      prog.harvested(cr, 1, true);
      harvestFx(i, g, true);
      save(state); hud();
    } else openPlot(i);
  });
  /** Where on the ground a screen point lands (for creatures that look toward a tap). */
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitPt = new THREE.Vector3();
  const groundPoint = (cx: number, cy: number) => {
    const r = host.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), world.camera);
    return ray.ray.intersectPlane(plane, hitPt) ? { x: hitPt.x, z: hitPt.z } : { x: 0, z: 0 };
  };

  // settings: the speaker button opens the sound and vibration switches (sound is off until the player turns it on) and the bug report
  const soundBtn = document.getElementById('sound')!;
  let codeUi: '' | 'show' | 'paste' = '', badCode = false, shownCode = '';
  const saveCodeView = () => demo ? '' : '<h3>Save</h3>' +
    '<button class="plotrow" data-act="codecopy"><b>Copy save code</b><span>Keep it safe or move it</span></button>' +
    (codeUi === 'show' ? '<p class="soon">Select all and copy this code:</p><textarea class="bugtext" rows="4" readonly>' + shownCode + '</textarea>' : '') +
    '<button class="plotrow" data-act="codepaste"><b>Paste save code</b><span>Load a ranch</span></button>' +
    (codeUi === 'paste' ? '<textarea id="codeText" class="bugtext" rows="4" placeholder="IR1:..."></textarea>' + (badCode ? '<p class="soon">That code does not work</p>' : '') + '<button class="collect" data-act="codeload">Load this ranch</button>' : '');
  const saveCodes = (act: string): boolean => {
    if (act === 'codecopy') {
      const code = exportCode(state);
      (navigator.clipboard?.writeText(code) ?? Promise.reject()).then(() => prog.toast('Save code copied'), () => { codeUi = 'show'; shownCode = code; sheet.refresh(); });
    } else if (act === 'codepaste') { codeUi = 'paste'; badCode = false; sheet.refresh(); }
    else if (act === 'codeload') {
      const text = (document.getElementById('codeText') as HTMLTextAreaElement | null)?.value ?? '';
      if (importCode(text, () => newState(producers, config, Date.now()))) { importing = true; location.reload(); }
      else { badCode = true; sheet.refresh(); }
    } else return false;
    return true;
  };
  const openSettings = () => { codeUi = ''; badCode = false; shownCode = ''; sheet.open(settingsView); };
  const settingsView = () => '<h2>Settings</h2>' +
    '<div class="toggle"><span>Sound<small>' + (audio.sound ? 'On: you should hear a chime when you turn it on. On an iPhone, check the ringer switch is not silent.' : 'Off. Turn it on to hear little sounds.') + '</small></span><button data-act="toggle" data-what="sound" aria-pressed="' + audio.sound + '">' + (audio.sound ? 'On' : 'Off') + '</button></div>' +
    '<div class="toggle"><span>Vibration<small>Little buzzes on rewards, where supported</small></span><button data-act="toggle" data-what="haptics" aria-pressed="' + audio.haptics + '">' + (audio.haptics ? 'On' : 'Off') + '</button></div>' +
    '<p class="soon">Everything is quiet while the app is in the background.</p>' +
    saveCodeView() +
    '<h3>Help</h3><button class="plotrow" data-act="bug"><b>Report a bug</b><span>Say what went wrong</span></button>' +
    '<p class="soon">Idle Ranch ' + __APP_VERSION__ + ', built ' + __BUILD_TIME__ + '</p>';
  bugs = setupBugReport({ state, producers, crops, world, sheet, toast: prog.toast, save: () => save(state), onBack: openSettings });
  const paintSound = () => soundBtn.classList.toggle('on', audio.sound);
  audio.onChange(paintSound);
  paintSound();
  soundBtn.addEventListener('click', openSettings);

  // view button: cycles Front, Corner, Top down, Low
  const viewBtn = document.getElementById('view')!;
  const toast = document.getElementById('toast')!;
  let toastT = 0;
  viewBtn.addEventListener('click', () => {
    toast.textContent = world.rig.nextView();
    try { navigator.vibrate?.(8); } catch { /* no haptics here */ }
    toast.classList.add('show');
    clearTimeout(toastT);
    toastT = window.setTimeout(() => toast.classList.remove('show'), 1100);
  });
  viewBtn.addEventListener('dblclick', () => world.rig.reset());
  // the view you left is the view you come back to
  const keepView = () => { if (!demo) try { localStorage.setItem('idle-ranch-view', JSON.stringify(world.rig.save())); } catch { /* storage blocked */ } };
  if (!demo) try { world.rig.restore(JSON.parse(localStorage.getItem('idle-ranch-view') ?? 'null')); } catch { /* nothing stored, or unreadable */ }

  // ---- day, night and weather ----
  const clockEl = document.getElementById('clock')!;
  let night = nightFactor(hourNow());
  const setTime = () => {
    const h = hourNow();
    night = nightFactor(h);
    const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    clockEl.textContent = `${weather.rain > 0.5 ? 'Rain' : night > 0.5 ? 'Night' : night > 0.05 ? 'Dusk' : 'Day'} ${hh}:${String(mm).padStart(2, '0')}`;
  };
  setTime();
  setInterval(() => { setTime(); weatherTick(); }, 1000);
  world.setMood(night, 0);

  advance(Date.now());
  hud();

  let acc = 0, saveAcc = 0;
  const fxState = { night: 0, rain: 0, target: ORIGIN, rainbow: 0, wind: 0 };
  world.onFrame((dt, t) => {
    weather.rain += (weather.target - weather.rain) * Math.min(1, dt * 0.6);
    weather.rainbow += ((weather.rain < 0.1 && Date.now() < weather.rainbowUntil ? 1 : 0) - weather.rainbow) * Math.min(1, dt * 0.5);
    weather.wind += (weather.windTarget - weather.wind) * Math.min(1, dt * 0.4);
    const wind = Math.max(weather.wind, weather.rain * 0.6);
    world.setMood(night, weather.rain, wind, mistAt(hourNow()));
    life.night = night;
    for (const w of walkers) w.update(dt, t, life);
    fxState.night = night; fxState.rain = weather.rain; fxState.rainbow = weather.rainbow; fxState.wind = wind;
    fx.update(dt, t, fxState);
    const now = Date.now();
    advance(now);
    const mods = fxs().mods;
    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i], cr = cropOf(crops, p);
      views[i].update(cr?.id ?? null, cr ? progress(p, cr, now, mods) : 0, cr ? isRipe(p, cr, now, mods) : false, t, dt, weather.rain);
    }
    acc += dt; saveAcc += dt;
    if (acc > 0.25) { acc = 0; hud(); prog.weather(weather.rain, weather.rainbow); barn.tick(); syncEggs(); syncTree(); prog.tick(night, walkers.some((w) => w.sleeping)); if (sheet.isOpen()) sheet.refresh(); }
    if (saveAcc > 10) { saveAcc = 0; save(state); }
  });

  if (params.has('stats')) statsOverlay(root, world);
  if (import.meta.env.DEV) captureHook(world, { state, walkers, fx, THREE, specOf, geoOf });
  if (shot) { // settle for 20 simulated seconds (creatures spread out, rain builds, sleepers lie down), then hold one frame
    world.stop();
    document.body.classList.add('shot');
    let t = 100;
    for (let i = 0; i < 600; i++) world.step(1 / 30, (t += 1 / 30), false);
    world.rig.setView(shot.view, shot.zoom, shot.at); // after settling: a live camera would drift back inside its pan limits
    if (shot.burst) {
      const [x, z] = slotPos(0);
      fx.burst(new THREE.Vector3(x, 0.7, z), HARVEST_COLORS.flower, 28);
      views[0].pop();
      for (let i = 0; i < 8; i++) world.step(1 / 30, (t += 1 / 30), false);
    }
    world.step(0);
    return;
  }

  // battery: nothing runs while hidden (the render loop stops itself); coming back credits the gap as offline time
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(state); keepView(); } else { advance(Date.now()); hud(); } });
  window.addEventListener('pagehide', () => { save(state); keepView(); });
}

main();
