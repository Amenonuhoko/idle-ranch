import { Application, Assets, Container, Graphics, Sprite, Texture } from 'pixi.js';
import tokens from './tokens.json';

// Colours live in design/tokens.json (single source); CSS reads them as variables.
for (const [k, v] of Object.entries(tokens.colors)) document.documentElement.style.setProperty(`--${k}`, v);

const base = import.meta.env.BASE_URL;
const SVG_RES = 3; // rasterise art at 3x; the ponytail ceiling is texture memory on very low-end phones

interface Placement { kind: string; x: number; y: number; s: number }
interface Ranch { width: number; height: number; creatures: Placement[] }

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

  // world = one design-space scene (390 x 800), scaled to the screen width, drag to scroll when taller
  const world = new Container();
  app.stage.addChild(world);
  const bg = new Sprite(bgTex);
  bg.width = ranch.width;
  bg.height = ranch.height;
  world.addChild(bg);

  const hoppers: { sp: Sprite; base: number; phase: number; hop: number }[] = [];
  for (const c of ranch.creatures) {
    const sp = new Sprite(byKind[c.kind]);
    sp.anchor.set(0.5, 100 / 120); // feet at the placement point
    sp.width = sp.height = 120 * c.s;
    sp.position.set(c.x, c.y);
    sp.eventMode = 'static';
    sp.cursor = 'pointer';
    const h = { sp, base: c.y, phase: Math.random() * 6.28, hop: 0 };
    sp.on('pointertap', () => (h.hop = 1));
    hoppers.push(h);
    world.addChild(sp);
  }

  // night: blue multiply overlay plus lit windows, over the art but under the HTML UI
  const nightG = new Graphics().rect(0, 0, ranch.width, ranch.height).fill(tokens.night.overlay);
  nightG.blendMode = tokens.night.blend as 'multiply';
  const lights = new Graphics();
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
  app.stage.on('pointerdown', (e) => (drag = { y: e.global.y, sy: scrollY }));
  app.stage.on('pointermove', (e) => { if (drag) { scrollY = drag.sy + e.global.y - drag.y; layout(); } });
  app.stage.on('pointerup', () => (drag = null));
  app.stage.on('pointerupoutside', () => (drag = null));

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

  let t = 0;
  app.ticker.add((tk) => {
    t += tk.deltaMS / 1000;
    for (const h of hoppers) {
      h.hop = Math.max(0, h.hop - tk.deltaMS / 450);
      h.sp.y = h.base - Math.sin(t * 2 + h.phase) * 1.2 - Math.sin(h.hop * Math.PI) * 14;
    }
  });

  // battery: no work while the app is hidden
  document.addEventListener('visibilitychange', () => (document.hidden ? app.ticker.stop() : app.ticker.start()));
}

main();
