import * as THREE from 'three';
import { CameraRig } from './camera.ts';
import { LOOK } from './season.ts';
import { BACK_GATE, createEnv, FENCE } from './env.ts';

export const FIELD = { minX: -6.5, maxX: 6.5, minZ: -8, maxZ: 8.5, backGate: [BACK_GATE, FENCE.z0] as [number, number] };

const DAY = { sky: new THREE.Color('#ffffff'), ground: new THREE.Color('#c9b8a8'), sun: new THREE.Color('#fff0d8'), hemi: 1.9, sunI: 1.7 };
const NIGHT = { sky: new THREE.Color('#6f84d8'), ground: new THREE.Color('#2a2f55'), sun: new THREE.Color('#9fb2ff'), hemi: 1.3, sunI: 0.8 };

export interface World {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  rig: CameraRig;
  /** night 0 to 1, wet 0 to 1 (rain), wind 0 to 1 (grass and windmill), mist 0 to 1 (morning fog close in). */
  setMood(night: number, wet: number, wind?: number, mist?: number): void;
  onFrame(fn: (dt: number, t: number) => void): void;
  /** First object under the pointer that carries one of `keys` in userData, or null. */
  pick(x: number, y: number, keys: string[]): THREE.Object3D | null;
  toScreen(p: THREE.Vector3): { x: number; y: number };
  /** 2 = shadows and full resolution, 1 = no shadows, 0 = also lower resolution. Drops by itself if the phone struggles. */
  quality(): number;
  canvas: HTMLCanvasElement;
  /** The one renderer; portraits.ts borrows it between frames for menu pictures. */
  renderer: THREE.WebGLRenderer;
  /** The barn (see Env): door position for effects, a bounce when tapped, eggs waiting beside the door. */
  barnPoint: THREE.Vector3;
  barnHop(): void;
  setBarnEggs(total: number, ready: number): void;
  /** The ranch tree (see Env): growth stage 0 to 5 from the skills bought, a wobble when tapped, its position for effects. */
  treePoint: THREE.Vector3;
  setRanchTree(stage: number): void;
  treeHop(): void;
  /** Stops the frame loop for good (frozen screenshots); `step` then advances by hand. */
  stop(): void;
  step(dt: number, t?: number, render?: boolean): void;
  /** What the last frame cost: draw calls and triangles (shadow pass included), live textures and geometries, CPU ms per frame (smoothed). */
  info(): { calls: number; triangles: number; textures: number; geometries: number; ms: number };
}

function groundTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = LOOK.ground[0]; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { // soft mottled patches; each is drawn wrapped around the edges so the texture tiles without seams
    g.fillStyle = Math.random() < 0.5 ? LOOK.ground[1] : LOOK.ground[2];
    const x = Math.random() * 256, y = Math.random() * 256, rx = 12 + Math.random() * 30, ry = 8 + Math.random() * 20, a = Math.random() * 3;
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, a, 0, 7); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(16, 16);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createWorld(host: HTMLElement, blocked: (x: number, z: number) => boolean, forceDpr?: number): World {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  const dpr = forceDpr ?? Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.shadowMap.type = THREE.PCFShadowMap; // filtered (soft) in this three.js version; the old PCFSoft type is gone
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf6e7e0, 55, 130);
  const camera = new THREE.PerspectiveCamera(38, 1, 1, 400);
  const rig = new CameraRig(camera, host);

  const hemi = new THREE.HemisphereLight(0xffffff, 0xc9b8a8, DAY.hemi);
  const sun = new THREE.DirectionalLight(0xfff0d8, DAY.sunI);
  sun.position.set(-8, 15, 10);
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 15, bottom: -15, near: 2, far: 50 });
  sun.shadow.bias = -0.0006;
  scene.add(hemi, sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: groundTexture() }));
  ground.receiveShadow = true;
  scene.add(ground);

  const env = createEnv(scene, blocked);

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const updaters: ((dt: number, t: number) => void)[] = [];
  const mood = { night: 0, wet: 0, wind: 0 };
  const MIST = new THREE.Color('#ffffff');

  const place = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, true);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    rig.apply();
  };
  new ResizeObserver(place).observe(host);

  // quality: starts high (override with ?q=0,1,2) and steps down by itself when frames take too long
  let level = Number(new URLSearchParams(location.search).get('q') ?? 2);
  const setLevel = (l: number) => {
    level = l;
    const shadows = l >= 2;
    renderer.shadowMap.enabled = shadows;
    sun.castShadow = shadows;
    renderer.setPixelRatio(l >= 1 ? dpr : 1);
    place();
    scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true; });
  };
  setLevel(level);

  // loop: 30 fps cap, stops while the page is hidden
  let raf = 0, last = 0, slow = 0, clock = 0, ms = 0, stopped = false;
  const tick = (dt: number, t = clock, render = true) => {
    clock = t;
    rig.update(dt);
    for (const u of updaters) u(dt, t);
    env.update(dt, t, mood);
    if (render) renderer.render(scene, camera);
  };
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (now - last < 33) return;
    const dt = Math.min((now - last) / 1000, 0.1);
    if (dt > 0.045 && last > 0) slow++; else slow = Math.max(0, slow - 2);
    if (slow > 90 && level > 0) { setLevel(level - 1); slow = 0; console.info('quality lowered to', level); }
    last = now;
    tick(dt, now / 1000);
    ms += (performance.now() - now - ms) * 0.1;
  };
  const start = () => { cancelAnimationFrame(raf); if (stopped) return; last = performance.now(); raf = requestAnimationFrame(loop); };
  start();
  document.addEventListener('visibilitychange', () => (document.hidden ? cancelAnimationFrame(raf) : start()));

  const grey = new THREE.Color('#aeb6c4');
  return {
    scene, camera, rig,
    setMood(n, w, wind = 0, mist = 0) {
      mood.night = n; mood.wet = w; mood.wind = wind;
      env.setNight(n, w);
      (scene.fog as THREE.Fog).color.copy(env.horizon);
      (scene.fog as THREE.Fog).color.lerp(MIST, mist * 0.45);
      (scene.fog as THREE.Fog).near = 55 - w * 25 - mist * 42;
      (scene.fog as THREE.Fog).far = 130 - mist * 72;
      hemi.color.copy(DAY.sky).lerp(NIGHT.sky, n);
      hemi.groundColor.copy(DAY.ground).lerp(NIGHT.ground, n);
      hemi.intensity = THREE.MathUtils.lerp(DAY.hemi, NIGHT.hemi, n) * (1 - w * 0.2);
      sun.color.copy(DAY.sun).lerp(NIGHT.sun, n).lerp(grey, w * 0.5);
      sun.intensity = THREE.MathUtils.lerp(DAY.sunI, NIGHT.sunI, n) * (1 - w * 0.45);
    },
    onFrame: (fn) => void updaters.push(fn),
    pick(x, y, keys) {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      for (const hit of raycaster.intersectObjects(scene.children, true)) {
        if (!hit.object.visible) continue;
        for (let o: THREE.Object3D | null = hit.object; o; o = o.parent) if (keys.some((k) => o!.userData[k] !== undefined)) return o;
      }
      return null;
    },
    toScreen(p) {
      const v = p.clone().project(camera), r = renderer.domElement.getBoundingClientRect();
      return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
    },
    quality: () => level,
    canvas: renderer.domElement, renderer,
    barnPoint: env.barnPoint, barnHop: env.barnHop, setBarnEggs: env.setEggs,
    treePoint: env.treePoint, setRanchTree: env.setTree, treeHop: env.treeHop,
    stop() { stopped = true; cancelAnimationFrame(raf); },
    step: tick,
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, ms }),
  };
}
