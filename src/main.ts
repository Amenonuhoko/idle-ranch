import { Application, Assets, Container, Graphics, Sprite, Texture } from 'pixi.js';
import tokens from './tokens.json';
import producersJson from './content/producers.json';
import config from './content/game.json';
import { buy, maxAffordable, newState, offlineGain, totalIncome, type Producer, type State } from './game/economy.ts';
import { fmt, fmtRate } from './game/format.ts';
import { load, save } from './game/save.ts';
import { createSheet } from './ui/sheet.ts';

// Colours live in design/tokens.json (single source); CSS reads them as variables.
for (const [k, v] of Object.entries(tokens.colors)) document.documentElement.style.setProperty(`--${k}`, v);

const base = import.meta.env.BASE_URL;
const SVG_RES = 3; // rasterise art at 3x; the ponytail ceiling is texture memory on very low-end phones
const producers = producersJson as Producer[];

interface Placement { kind: string; x: number; y: number; s: number }
interface Node { name: string; x: number; y: number; r: number }
interface Ranch { width: number; height: number; creatures: Placement[]; nodes: Node[] }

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
  const app = new Application();
  await app.init({
    resizeTo: host,
    background: tokens.colors.bg,
    antialias: true,
    autoDensity: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    powerPreference: 'low-power',
    preference: 'webgl',
  });
  host.appendChild(app.canvas);
  app.ticker.maxFPS = 30; // battery: the ranch is calm, 30 fps is plenty

  const ranch: Ranch = await (await fetch(`${base}art/ranch.json`)).json();
  const kinds = [...new Set(ranch.creatures.map((c) => c.kind))];
  const [bgTex, ...tex] = await Promise.all([
    Assets.load<Texture>({ src: `${base}art/ranch-bg.svg`, data: { resolution: SVG_RES } }),
    ...kinds.map((k) => Assets.load<Texture>({ src: `${base}art/${k}.svg`, data: { resolution: SVG_RES } })),
  ]);
  const byKind = Object.fromEntries(kinds.map((k, i) => [k, tex[i]]));

  // ---- game state: load, then credit the time spent away ----
  const state: State = load(() => newState(producers, config, Date.now()));
  const rate = () => totalIncome(producers, state);
  const sheet = createSheet(root, producers, state, (id, k) => {
    const p = producers.find((x) => x.id === id)!;
    buy(producers, state, id, k === 'max' ? maxAffordable(p, state.owned[id] ?? 0, state.coins) : k);
    save(state);
    sheet.refresh();
    showCreatures();
    hud();
  });

  /** Moves time forward to `now`: small gaps are live play, big gaps are offline earnings (capped, clock-back safe). */
  const advance = (now: number) => {
    const dt = now - state.t;
    if (dt < 0) { state.t = now; return; } // clock moved back: earn nothing, resync
    if (dt > 5000) {
      const gain = offlineGain(rate(), dt, config);
      state.coins += gain; state.lifetime += gain; state.t = now;
      if (dt > 60_000 && gain > 0) sheet.welcome(gain, dt, () => {});
    } else {
      const gain = (rate() * dt) / 1000;
      state.coins += gain; state.lifetime += gain; state.t = now;
    }
  };

  // world = one design-space scene (390 x 800), scaled to the screen width, drag to scroll when taller
  const world = new Container();
  app.stage.addChild(world);
  const bg = new Sprite(bgTex);
  bg.width = ranch.width;
  bg.height = ranch.height;
  world.addChild(bg);

  // a creature shows once you own it; the nth placement of a kind needs n owned
  const seen: Record<string, number> = {};
  const stopOf = (pl: Placement) => ranch.nodes.reduce((a, n) => (Math.hypot(n.x - pl.x, n.y - pl.y) < Math.hypot(a.x - pl.x, a.y - pl.y) ? n : a)).name;
  const hoppers: { sp: Sprite; base: number; phase: number; hop: number; kind: string; need: number; stop: string }[] = [];
  for (const c of ranch.creatures) {
    const sp = new Sprite(byKind[c.kind]);
    sp.anchor.set(0.5, 100 / 120); // feet at the placement point
    sp.width = sp.height = 120 * c.s;
    sp.position.set(c.x, c.y);
    sp.eventMode = 'none'; // taps fall through to the stop underneath
    seen[c.kind] = (seen[c.kind] ?? 0) + 1;
    hoppers.push({ sp, base: c.y, phase: Math.random() * 6.28, hop: 0, kind: c.kind, need: seen[c.kind], stop: stopOf(c) });
    world.addChild(sp);
  }
  const ownedOfKind = (kind: string) => producers.filter((p) => p.kind === kind).reduce((a, p) => a + (state.owned[p.id] ?? 0), 0);
  const showCreatures = () => { for (const h of hoppers) h.sp.visible = ownedOfKind(h.kind) >= h.need; };
  showCreatures();

  // tapping a stop opens its sheet and makes its creatures hop (a tap that was really a drag is ignored)
  let dragged = false;
  for (const n of ranch.nodes) {
    const hit = new Graphics().circle(n.x, n.y, n.r + 6).fill({ color: 0xffffff, alpha: 0.001 });
    hit.eventMode = 'static';
    hit.cursor = 'pointer';
    hit.on('pointertap', () => {
      if (dragged) return;
      for (const h of hoppers) if (h.stop === n.name) h.hop = 1;
      sheet.open(n.name);
    });
    world.addChild(hit);
  }

  // night: blue multiply overlay plus lit windows, over the art but under the HTML UI
  const nightG = new Graphics().rect(0, 0, ranch.width, ranch.height).fill(tokens.night.overlay);
  nightG.blendMode = tokens.night.blend as 'multiply';
  nightG.eventMode = 'none';
  const lights = new Graphics();
  lights.eventMode = 'none';
  for (const [x, y] of [[94, 350], [126, 350]]) lights.roundRect(x, y, 7.5, 7.5, 2).fill(tokens.night.window);
  for (const [x, y] of [[60, 190], [330, 210]]) lights.circle(x, y, 2.5).fill(tokens.night.window);
  world.addChild(nightG, lights);

  let scrollY = 0;
  const layout = () => {
    const s = app.screen.width / ranch.width;
    world.scale.set(s);
    const min = Math.min(0, app.screen.height - ranch.height * s);
    scrollY = Math.max(min, Math.min(0, scrollY));
    world.y = scrollY;
  };
  layout();
  app.renderer.on('resize', layout);

  let drag: { y: number; sy: number } | null = null;
  app.stage.eventMode = 'static';
  app.stage.hitArea = app.screen;
  app.stage.on('pointerdown', (e) => { drag = { y: e.global.y, sy: scrollY }; dragged = false; });
  app.stage.on('pointermove', (e) => {
    if (!drag) return;
    if (Math.abs(e.global.y - drag.y) > 8) dragged = true;
    if (dragged) { scrollY = drag.sy + e.global.y - drag.y; layout(); }
  });
  app.stage.on('pointerup', () => (drag = null));
  app.stage.on('pointerupoutside', () => (drag = null));

  const coinsEl = document.getElementById('coins')!;
  const rateEl = document.getElementById('rate')!;
  const hud = () => { coinsEl.textContent = fmt(state.coins); rateEl.textContent = fmtRate(rate()); };

  const clockEl = document.getElementById('clock')!;
  const setTime = () => {
    const h = hourNow(), n = nightFactor(h);
    nightG.alpha = tokens.night.opacity * n;
    lights.alpha = n > 0.4 ? 1 : 0;
    const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    clockEl.textContent = `${n > 0.5 ? 'Night' : n > 0.05 ? 'Dusk' : 'Day'} ${hh}:${String(mm).padStart(2, '0')}`;
  };
  setTime();
  setInterval(setTime, 30000);

  advance(Date.now());
  hud();

  let t = 0, acc = 0, saveAcc = 0;
  app.ticker.add((tk) => {
    t += tk.deltaMS / 1000;
    for (const h of hoppers) {
      h.hop = Math.max(0, h.hop - tk.deltaMS / 450);
      h.sp.y = h.base - Math.sin(t * 2 + h.phase) * 1.2 - Math.sin(h.hop * Math.PI) * 14;
    }
    advance(Date.now());
    acc += tk.deltaMS; saveAcc += tk.deltaMS;
    if (acc > 250) { acc = 0; hud(); sheet.refresh(); }
    if (saveAcc > 10_000) { saveAcc = 0; save(state); }
  });

  // battery: no work while hidden; coming back credits the time as offline earnings
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { save(state); app.ticker.stop(); } else { app.ticker.start(); advance(Date.now()); hud(); }
  });
  window.addEventListener('pagehide', () => save(state));
}

main();
