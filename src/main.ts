import * as THREE from 'three';
import tokens from './tokens.json';
import producersJson from './content/producers.json';
import cropsJson from './content/crops.json';
import config from './content/game.json';
import { buy, maxAffordable, newState, offlineGain, totalIncome, type Producer, type State } from './game/economy.ts';
import { autoHarvest, buyPlot, cropOf, isRipe, MAX_PLOTS, plant, plotsRate, progress, tapHarvest, type Crop } from './game/crops.ts';
import { fmt, fmtRate } from './game/format.ts';
import { load, save } from './game/save.ts';
import { createSheet } from './ui/sheet.ts';
import { plotView, shopView, type Ctx } from './ui/views.ts';
import { createWorld, FIELD } from './scene/world.ts';
import { Walker } from './scene/creatures.ts';
import { forSaleMarker, onPlot, PlotView, slotPos } from './scene/plants.ts';
import { loadModel } from './scene/models.ts';

// Colours live in design/tokens.json (single source); CSS reads them as variables.
for (const [k, v] of Object.entries(tokens.colors)) document.documentElement.style.setProperty(`--${k}`, v);

const producers = producersJson as Producer[];
const crops = cropsJson as Crop[];
const VISIBLE_PER_KIND = 3; // mobile budget: more owned creatures than this still count for income but are not all drawn

/** 0 = full day, 1 = full night. ?hour=22 overrides the clock so night can be previewed. */
function nightFactor(h: number): number {
  if (h < 5 || h >= 20.5) return 1;
  if (h < 7) return 1 - (h - 5) / 2;
  if (h < 18) return 0;
  return (h - 18) / 2.5;
}
const hourNow = () => {
  const q = new URLSearchParams(location.search).get('hour');
  if (q !== null) return Number(q);
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
};

async function main() {
  const root = document.getElementById('app')!;
  const host = document.getElementById('stage')!;
  const state: State = load(() => newState(producers, config, Date.now()));
  const live = { ...config, offlineEfficiency: 1 }; // while playing, harvests pay in full
  const ctx: Ctx = { state, producers, crops, now: Date.now };
  const rate = () => totalIncome(producers, state) + plotsRate(crops, state);

  const world = createWorld(host, (x, z) => onPlot(MAX_PLOTS, x, z, 0.3));
  const field = { ...FIELD, blocked: (x: number, z: number) => onPlot(state.plots.length, x, z) };

  // ---- creatures: real models if the modeler delivered them, otherwise the procedural placeholders ----
  const kinds = [...new Set(producers.map((p) => p.kind))];
  const models = Object.fromEntries(await Promise.all(kinds.map(async (k) => [k, await loadModel(k)] as const)));
  const walkers: Walker[] = [];
  const ownedOfKind = (k: string) => producers.filter((p) => p.kind === k).reduce((a, p) => a + (state.owned[p.id] ?? 0), 0);
  const syncWalkers = () => {
    for (const k of kinds) {
      let have = walkers.filter((w) => w.kind === k).length;
      for (; have < Math.min(ownedOfKind(k), VISIBLE_PER_KIND); have++) {
        const w = new Walker(k, field, models[k]?.clone(true));
        walkers.push(w);
        world.scene.add(w.group);
      }
    }
  };
  syncWalkers();

  // ---- plots ----
  const views: PlotView[] = [];
  const marker = forSaleMarker();
  world.scene.add(marker);
  const syncPlots = () => {
    while (views.length < state.plots.length) { const v = new PlotView(views.length); views.push(v); world.scene.add(v.group); }
    marker.visible = state.plots.length < MAX_PLOTS;
    if (marker.visible) { const [x, z] = slotPos(state.plots.length); marker.position.set(x, 0.04, z); }
  };
  syncPlots();

  // ---- HUD, popups, sheets ----
  const coinsEl = document.getElementById('coins')!;
  const rateEl = document.getElementById('rate')!;
  const hud = () => { coinsEl.textContent = fmt(state.coins); rateEl.textContent = fmtRate(rate()); };
  const popup = (text: string, at: THREE.Vector3) => {
    const p = world.toScreen(at), r = root.getBoundingClientRect(), el = document.createElement('div');
    el.className = 'pop';
    el.textContent = text;
    el.style.left = `${p.x - r.left}px`;
    el.style.top = `${p.y - r.top}px`;
    el.addEventListener('animationend', () => el.remove());
    root.appendChild(el);
  };
  const plotPoint = (i: number) => { const [x, z] = slotPos(i); return new THREE.Vector3(x, 1.2, z); };

  let shopTab = 'land';
  const openShop = (tab = shopTab) => { shopTab = tab; sheet.open(() => shopView(ctx, shopTab)); };
  const openPlot = (i: number) => sheet.open(() => plotView(ctx, i));
  const sheet = createSheet(root, (act, d) => {
    if (act === 'tab') { shopTab = d.tab!; sheet.refresh(); return; }
    if (act === 'buy') {
      const p = producers.find((x) => x.id === d.id)!;
      buy(producers, state, p.id, d.k === 'max' ? maxAffordable(p, state.owned[p.id] ?? 0, state.coins) : Number(d.k));
      syncWalkers();
    } else if (act === 'plot') {
      if (buyPlot(state, Date.now())) { syncPlots(); save(state); hud(); openPlot(state.plots.length - 1); return; }
    } else if (act === 'plant') plant(state, crops, Number(d.i), d.crop!, Date.now());
    else if (act === 'edit') { openPlot(Number(d.i)); return; }
    save(state); hud(); sheet.refresh();
  });
  document.querySelector('#tabs [data-nav="shop"]')!.addEventListener('click', () => openShop());

  // ---- time: live play, offline earnings, harvests ----
  /** Moves the game to `now`. Small gaps are live play; big gaps are offline earnings (capped, clock-back safe). */
  const advance = (now: number) => {
    const dt = now - state.t;
    if (dt < 0) { state.t = now; return; }
    const offline = dt > 5000;
    const cfg = offline ? config : live;
    let gain = offline ? offlineGain(totalIncome(producers, state), dt, config) : (totalIncome(producers, state) * dt) / 1000;
    state.plots.forEach((p, i) => {
      const cr = cropOf(crops, p);
      if (!cr) return;
      const g = autoHarvest(p, cr, now, cfg);
      gain += g;
      if (g > 0 && !offline) popup(`+${fmt(g)}`, plotPoint(i));
    });
    state.coins += gain; state.lifetime += gain; state.t = now;
    if (offline && dt > 60_000 && gain > 0) sheet.welcome(gain, dt);
  };

  // ---- input: drag pans a little, a tap picks a plot, the for-sale square or a creature ----
  let down: { x: number; y: number; moved: boolean } | null = null;
  host.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, moved: false }; host.setPointerCapture(e.pointerId); });
  host.addEventListener('pointermove', (e) => {
    if (!down) return;
    if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.moved = true;
    if (down.moved) { world.pan(e.clientX - down.x, e.clientY - down.y); down.x = e.clientX; down.y = e.clientY; }
  });
  host.addEventListener('pointerup', (e) => {
    const d = down; down = null;
    if (!d || d.moved) return;
    const hit = world.pick(e.clientX, e.clientY, ['plot', 'forSale', 'walker']);
    if (!hit) return;
    if (hit.userData.walker) { (hit.userData.walker as Walker).hop = 1; return; }
    if (hit.userData.forSale) return openShop('land');
    const i = hit.userData.plot as number, p = state.plots[i], cr = p && cropOf(crops, p);
    if (cr && isRipe(p, cr, Date.now())) {
      const g = tapHarvest(p, cr, Date.now());
      state.coins += g; state.lifetime += g;
      popup(`+${fmt(g)}`, plotPoint(i));
      save(state); hud();
    } else openPlot(i);
  });

  // ---- day and night ----
  const clockEl = document.getElementById('clock')!;
  const setTime = () => {
    const h = hourNow(), n = nightFactor(h);
    world.setNight(n);
    const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    clockEl.textContent = `${n > 0.5 ? 'Night' : n > 0.05 ? 'Dusk' : 'Day'} ${hh}:${String(mm).padStart(2, '0')}`;
  };
  setTime();
  setInterval(setTime, 30000);

  advance(Date.now());
  hud();

  let acc = 0, saveAcc = 0;
  world.onFrame((dt, t) => {
    for (const w of walkers) w.update(dt, t);
    const now = Date.now();
    advance(now);
    state.plots.forEach((p, i) => {
      const cr = cropOf(crops, p);
      views[i].update(cr?.id ?? null, cr ? progress(p, cr, now) : 0, cr ? isRipe(p, cr, now) : false, t);
    });
    acc += dt; saveAcc += dt;
    if (acc > 0.25) { acc = 0; hud(); if (sheet.isOpen()) sheet.refresh(); }
    if (saveAcc > 10) { saveAcc = 0; save(state); }
  });

  // battery: nothing runs while hidden (the render loop stops itself); coming back credits the gap as offline time
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(state); else { advance(Date.now()); hud(); } });
  window.addEventListener('pagehide', () => save(state));
}

main();
