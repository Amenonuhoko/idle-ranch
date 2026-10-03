// Creature portraits taken from the game's own 3D models (M004 WP2, D046): one still per species for the menus, and turntable frames
// for the Codex page. Drawn on the game's renderer (no second WebGL context) into a small transparent render target, one picture per
// animation frame while any are waiting, read back without stalling the GPU and kept as blob URLs. Nothing runs when nothing waits.
// Until a picture is ready, or when WebGL is lost, callers keep showing their old SVG (portraitSrc).
import * as THREE from 'three';
import { Walker } from './walker.ts';

const SIZE = 192; // px, square
const TURN = 0.5; // radians: the three-quarter view the gallery uses for stills

let gl: THREE.WebGLRenderer | null = null;
let modelOf: (id: string) => THREE.Object3D | null | undefined = () => null;
const shots = new Map<string, Promise<string>>(); // `${id}:${frame}/${frames}` -> blob URL
const done = new Map<string, string>(); // finished stills, read synchronously by the menus
const queue: { id: string; n: number; zoom: number; turn: number; ok: (url: string) => void; no: (e: unknown) => void }[] = [];

/** Called once by main with the world's renderer and the loaded .glb models (if any), so portraits match what walks the ranch. */
export function initPortraits(renderer: THREE.WebGLRenderer, model: (id: string) => THREE.Object3D | null | undefined) {
  gl = renderer; modelOf = model;
}

// ---- the little photo studio: built on the first request ----
let studio: { scene: THREE.Scene; cam: THREE.PerspectiveCamera; rt: THREE.WebGLRenderTarget } | null = null;
let sitter: { key: string; w: Walker } | null = null;
const box = new THREE.Box3(), ball = new THREE.Sphere(), clear = new THREE.Color();
const SPOT = { minX: 0, maxX: 0, minZ: 0, maxZ: 0, blocked: () => false };

function setup() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf6e7e0, 55, 130); // as world.ts: far beyond the camera, so no visible effect, but the creatures reuse the world's compiled shaders
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.6); // the ranch's daylight, moved round to the front so faces are lit
  sun.position.set(-0.6, 1, 1.6);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9b8a8, 1.9), sun);
  const rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { samples: 4 });
  rt.texture.colorSpace = THREE.SRGBColorSpace; // the GPU encodes to sRGB on write, so the bytes read back match the screen
  return { scene, cam: new THREE.PerspectiveCamera(28, 1, 0.1, 50), rt };
}

/** Puts the creature in the studio and frames it: a still tightly at its portrait angle; a turntable so that it fits at every turn
 *  (one framing for all its frames, so it does not pulse), by bounding sphere so long tails and wings stay in the picture. `zoom` > 1
 *  sits the camera closer, for creatures whose long tail makes them small in a turntable (the tail may leave the frame as it swings). */
function sit(id: string, n: number, zoom: number) {
  const s = studio!;
  if (sitter) s.scene.remove(sitter.w.group);
  const w = new Walker(id, SPOT, modelOf(id)?.clone(true));
  w.group.position.set(0, 0, 0);
  w.group.rotation.y = n === 1 ? TURN : 0;
  s.scene.add(w.group);
  box.setFromObject(w.group, true).getBoundingSphere(ball);
  if (n > 1) { // round the turn axis instead
    ball.center.set(0, (box.max.y + box.min.y) / 2, 0);
    ball.radius = Math.hypot(Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z), (box.max.y - box.min.y) / 2);
  }
  const dist = (ball.radius / Math.sin(THREE.MathUtils.degToRad(s.cam.fov / 2))) * (n === 1 ? 0.8 : 1) / zoom; // a box's sphere is loose: stills sit closer
  s.cam.position.set(0, dist * 0.33, dist * 0.94).add(ball.center);
  s.cam.lookAt(ball.center);
  sitter = { key: id + '/' + n + '/' + zoom, w };
}

async function shoot(id: string, n: number, zoom: number, turn: number): Promise<string> {
  if (!gl || gl.getContext().isContextLost()) throw new Error('no WebGL');
  studio ??= setup();
  if (sitter?.key !== id + '/' + n + '/' + zoom) { sit(id, n, zoom); await gl.compileAsync(studio.scene, studio.cam); } // any new shader variant compiles without a stall where the GPU allows
  sitter!.w.group.rotation.y = turn;
  const { scene, cam, rt } = studio, prev = gl.getRenderTarget(), alpha = gl.getClearAlpha();
  gl.getClearColor(clear);
  gl.setRenderTarget(rt);
  gl.setClearColor(0x000000, 0);
  gl.render(scene, cam);
  gl.setRenderTarget(prev);
  gl.setClearColor(clear, alpha);
  const px = new Uint8Array(SIZE * SIZE * 4);
  await gl.readRenderTargetPixelsAsync(rt, 0, 0, SIZE, SIZE, px);
  const img = new ImageData(SIZE, SIZE), row = SIZE * 4;
  for (let y = 0; y < SIZE; y++) img.data.set(px.subarray((SIZE - 1 - y) * row, (SIZE - y) * row), y * row); // GL rows run bottom-up
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  c.getContext('2d')!.putImageData(img, 0, 0);
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok));
  if (!blob) throw new Error('no blob');
  return URL.createObjectURL(blob);
}

let busy = false;
/** One picture per animation frame while the queue has work; when it empties the studio lets go of the model and the GPU buffers. */
function pump() {
  if (busy) return;
  if (!queue.length) { if (sitter) studio!.scene.remove(sitter.w.group); sitter = null; studio?.rt.dispose(); return; }
  busy = true;
  requestAnimationFrame(async () => {
    const job = queue.shift()!;
    try { job.ok(await shoot(job.id, job.n, job.zoom, job.turn)); } catch (e) { job.no(e); }
    busy = false;
    pump();
  });
}

function frame(id: string, i: number, n: number, zoom = 1): Promise<string> {
  const key = `${id}:${i}/${n}` + (zoom === 1 ? '' : 'x' + zoom);
  let p = shots.get(key);
  if (!p) {
    p = new Promise<string>((ok, no) => queue.push({ id, n, zoom, turn: TURN + (i / n) * Math.PI * 2, ok, no }));
    shots.set(key, p);
    p.catch(() => shots.delete(key)); // a failed shot (WebGL lost) is asked again once the context is back
    pump();
  }
  return p;
}

/** The species' still portrait (a blob URL, 192 px, transparent), rendered the first time it is asked for. Rejects without WebGL. */
export const portrait = (id: string) => frame(id, 0, 1);

/** `n` frames of the species turning once round, from its portrait angle; rendered on first request, one per animation frame.
 *  `zoom` > 1 frames it closer (long tails). */
export const turntable = (id: string, n = 16, zoom = 1) => Promise.all(Array.from({ length: n }, (_, i) => frame(id, i, n, zoom)));

/** For HTML built as strings: the portrait if it is ready, else `fallback` (the old SVG), while the portrait is asked for. The menus
 *  redraw a few times a second, so the picture swaps in by itself. */
export function portraitSrc(id: string, fallback: string): string {
  const url = done.get(id);
  if (url) return url;
  if (gl && !shots.has(`${id}:0/1`)) portrait(id).then((u) => done.set(id, u), () => {});
  return fallback;
}
