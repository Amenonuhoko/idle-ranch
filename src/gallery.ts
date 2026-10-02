// ?gallery: every creature in creatures.json side by side on a slow turntable, with its name and triangle count.
// A review view (no game, no HUD), loaded only when asked for. It also plays the emotes on a 14 second loop:
// idle, a happy hop at 2 s, the fidget at 5 s, dusk at 8 s (yawn, then sleep), morning at 12 s (wake and stretch).
import * as THREE from 'three';
import { createWorld } from './scene/world.ts';
import { createFx } from './scene/fx.ts';
import { Walker, type Life } from './scene/walker.ts';
import { CREATURES, creatureOf, specOf, trianglesOf } from './scene/creatures.ts';
import { captureHook } from './debug.ts';

const ROW = 3.6;
/** ?gallery=a,b,c shows just those ids (a creature id or a species builder name), bigger (for a close look, or to compare design options). */
const only = new URLSearchParams(location.search).get('gallery')?.split(',').filter(Boolean) ?? [];
const NAMES: Record<string, string> = { dragon: 'Now', drake_a: 'A. Chibi', drake_b: 'B. Storybook', drake_c: 'C. Gumdrop' }; // design options under review
const SHOWN = only.length ? only.map((id) => ({ id, name: NAMES[id] ?? creatureOf(id)?.name ?? id })) : CREATURES;
const COLS = only.length ? Math.min(2, only.length) : 3, GAP = only.length ? 2.4 : 3.1;
const turn = Number(new URLSearchParams(location.search).get('turn') ?? 0.5); // which way they face in a still picture
const ORIGIN = new THREE.Vector3();

function label(name: string, note: string): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 384; c.height = 96;
  const g = c.getContext('2d')!;
  g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.fillStyle = '#5b4636';
  g.font = '800 40px "Segoe UI", system-ui, sans-serif'; g.strokeText(name, 192, 42); g.fillText(name, 192, 42);
  g.font = '600 26px "Segoe UI", system-ui, sans-serif'; g.fillStyle = '#8a7667'; g.strokeText(note, 192, 80); g.fillText(note, 192, 80);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, fog: false }));
  s.scale.set(2.8, 0.7, 1).multiplyScalar(only.length ? 0.72 : 1);
  return s;
}

export function gallery(host: HTMLElement) {
  document.body.classList.add('shot');
  const rows = Math.ceil(SHOWN.length / COLS);
  const world = createWorld(host, (x, z) => Math.abs(x) < 6.5 && Math.abs(z) < 9);
  world.rig.setView(0, only.length === 1 ? 0.26 : only.length ? 0.42 : 0.8, [0, only.length ? 1.6 : 0.3]); // at 0.8 a creature is about 50 px wide on a phone, the size it has in play
  world.setMood(0, 0);
  const fx = createFx(world.scene);
  const life: Life = { night: 0, walkers: [], attention: null, fx };
  const spot = { minX: 0, maxX: 0, minZ: 0, maxZ: 0, blocked: () => false };
  const walkers = SHOWN.map((c, i) => {
    const w = new Walker(c.id, spot);
    w.rest = Infinity;
    const row = Math.floor(i / COLS), inRow = Math.min(COLS, SHOWN.length - row * COLS); // a short last row is centred
    w.group.position.set(((i % COLS) - (inRow - 1) / 2) * GAP, 0, (row - (rows - 1) / 2) * ROW + 0.8);
    const tris = trianglesOf(specOf(c.id)), l = label(c.name, `${tris} triangles`);
    l.position.set(w.group.position.x, 0.1, w.group.position.z + 1.05);
    world.scene.add(w.group, l);
    console.info(`gallery: ${c.id} ${tris} triangles${tris > 1500 ? ' OVER the 1500 budget' : ''}`);
    return w;
  });
  const fxState = { night: 0, rain: 0, target: ORIGIN, rainbow: 0 };
  let clock = 0, beat = -1;
  world.onFrame((dt, t) => {
    clock += dt;
    const c = clock % 14;
    if (Math.floor(c) !== beat) {
      beat = Math.floor(c);
      if (beat === 2) for (const w of walkers) w.cheer();
      if (beat === 5) for (const w of walkers) w.fidget();
    }
    life.night += ((c > 8 && c < 12 ? 1 : 0) - life.night) * Math.min(1, dt * 2.5);
    world.setMood(life.night * 0.75, 0);
    for (const w of walkers) { w.update(dt, t, life); w.group.rotation.y = turn + clock * 0.35; }
    fxState.night = life.night;
    fx.update(dt, t, fxState);
  });
  /** Clipping check: plays `sec` seconds of the emote loop and returns the lowest point each creature reached (below 0 is underground). */
  const lowest = (sec = 14) => {
    const box = new THREE.Box3(), low = SHOWN.map(() => 0);
    world.stop();
    for (let i = 0, t = 0; i < sec * 30; i++) { world.step(1 / 30, (t += 1 / 30), false); walkers.forEach((w, k) => { low[k] = Math.min(low[k], box.setFromObject(w.group, true).min.y); }); }
    return Object.fromEntries(SHOWN.map((c, k) => [c.id, +low[k].toFixed(3)]));
  };
  if (new URLSearchParams(location.search).has('sil')) { // &sil: black shapes on white, to judge the silhouettes alone
    const keep = new Set<THREE.Object3D>(walkers.map((w) => w.group));
    for (const c of world.scene.children) if (!keep.has(c)) c.visible = false;
    for (const w of walkers) w.group.children[0].visible = false; // the ground shadow
    world.scene.background = new THREE.Color(0xffffff);
    world.scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0x2c1f3a });
  }
  if (import.meta.env.DEV) captureHook(world, { walkers, lowest });
}
