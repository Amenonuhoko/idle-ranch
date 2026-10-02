import * as THREE from 'three';
import { merge, part, toon } from './toon.ts';

const FIT_WIDTH = 12.5; // world units that must fit across the screen at the plot plane
const ELEV = THREE.MathUtils.degToRad(40); // camera tilt
export const FIELD = { minX: -6.5, maxX: 6.5, minZ: -8, maxZ: 8.5 };

const DAY = { bg: new THREE.Color('#f3e4dc'), hemiSky: new THREE.Color('#ffffff'), hemiGround: new THREE.Color('#c9b8a8'), sun: new THREE.Color('#fff0d8'), hemi: 1.9, sunI: 1.7 };
const NIGHT = { bg: new THREE.Color('#2b3566'), hemiSky: new THREE.Color('#6f84d8'), hemiGround: new THREE.Color('#2a2f55'), sun: new THREE.Color('#8fa4ff'), hemi: 1.3, sunI: 0.7 };

export interface World {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  setNight(n: number): void;
  onFrame(fn: (dt: number, t: number) => void): void;
  /** First object under the pointer that carries one of `keys` in userData, or null. */
  pick(x: number, y: number, keys: string[]): THREE.Object3D | null;
  toScreen(p: THREE.Vector3): { x: number; y: number };
  pan(dxPx: number, dyPx: number): void;
}

function groundTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c9dbae'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { // soft mottled patches; each is drawn wrapped around the edges so the texture tiles without seams
    g.fillStyle = Math.random() < 0.5 ? '#c3d6a8' : '#cfe0b4';
    const x = Math.random() * 256, y = Math.random() * 256, rx = 12 + Math.random() * 30, ry = 8 + Math.random() * 20, a = Math.random() * 3;
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, a, 0, 7); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(16, 16);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createWorld(host: HTMLElement, blocked: (x: number, z: number) => boolean): World {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = DAY.bg.clone();
  scene.fog = new THREE.Fog(DAY.bg.clone(), 55, 130);
  const camera = new THREE.PerspectiveCamera(38, 1, 1, 220);
  const target = new THREE.Vector3(0, 0, 0.3);

  const hemi = new THREE.HemisphereLight(0xffffff, 0xc9b8a8, 1.9);
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.7);
  sun.position.set(-6, 12, 8);
  scene.add(hemi, sun);

  // ground
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: groundTexture() }));
  scene.add(ground);

  // grass tufts (one instanced draw call), kept off the plots
  const tuft = merge([part('cone', '#a9c98a', [0, 0.14, 0], [0.05, 0.28, 0.05], [0.1, 0, 0.15]), part('cone', '#9bbf7c', [0.06, 0.1, 0.02], [0.045, 0.2, 0.045], [0, 0, -0.3]), part('cone', '#b5d296', [-0.05, 0.11, -0.03], [0.045, 0.22, 0.045], [0, 0, 0.3])]);
  const tufts = new THREE.InstancedMesh(tuft, toon, 520);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0, n = 0; n < 520 && i < 4000; i++) {
    const x = FIELD.minX - 4 + Math.random() * (FIELD.maxX - FIELD.minX + 8), z = FIELD.minZ - 4 + Math.random() * (FIELD.maxZ - FIELD.minZ + 8);
    if (blocked(x, z)) continue;
    const s = 0.8 + Math.random() * 0.9;
    m4.compose(new THREE.Vector3(x, 0, z), q.setFromEuler(e.set(0, Math.random() * 6.28, 0)), new THREE.Vector3(s, s, s));
    tufts.setMatrixAt(n++, m4);
  }
  scene.add(tufts);

  // trees around the edge (one instanced draw call)
  const tree = merge([part('cyl', '#9c7a5a', [0, 0.5, 0], [0.16, 1, 0.16]), part('sph', '#8db58a', [0, 1.5, 0], [0.8, 0.75, 0.8]), part('sph', '#76a07a', [0.2, 2.05, 0.1], [0.55, 0.5, 0.55])]);
  const spots: [number, number, number][] = [[-8.5, -9, 1.2], [-9, -4, 1], [-8.8, 1, 1.3], [-8.5, 6, 1.1], [8.7, -8, 1.1], [9, -2, 1.3], [8.6, 4, 1], [9, 8.5, 1.2], [-3, -11, 1], [3.5, -11.5, 1.3], [-4, 11.5, 1.1], [5, 11, 1]];
  const trees = new THREE.InstancedMesh(tree, toon, spots.length);
  spots.forEach(([x, z, s], i) => trees.setMatrixAt(i, m4.compose(new THREE.Vector3(x, 0, z), q.identity(), new THREE.Vector3(s, s, s))));
  scene.add(trees);

  // pond
  const pond = new THREE.Mesh(merge([part('cyl', '#f1deb0', [0, 0.02, 0], [2.1, 0.04, 1.5]), part('cyl', '#b7cbe8', [0, 0.05, 0], [1.8, 0.04, 1.25])]), toon);
  pond.position.set(-5.2, 0, 7);
  scene.add(pond);

  // lanterns: lit at night
  const lamps = new THREE.Group();
  for (const [x, z] of [[-4.6, -5.8], [4.6, -5.8], [-4.6, 5.9], [4.6, 5.9]]) {
    const p = new THREE.Mesh(merge([part('cyl', '#9c7a5a', [0, 0.55, 0], [0.07, 1.1, 0.07])]), toon);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
    bulb.position.y = 1.2;
    p.add(bulb);
    p.position.set(x, 0, z);
    lamps.add(p);
  }
  lamps.visible = false;
  scene.add(lamps);

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const updaters: ((dt: number, t: number) => void)[] = [];

  const place = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, true);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const hfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect);
    const dist = Math.max(FIT_WIDTH / (2 * Math.tan(hfov / 2)), 22);
    camera.position.set(target.x, target.y + Math.sin(ELEV) * dist, target.z + Math.cos(ELEV) * dist);
    camera.lookAt(target);
  };
  new ResizeObserver(place).observe(host);
  place();

  // loop: 30 fps cap, stops while the page is hidden
  let raf = 0, last = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (now - last < 33) return;
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    for (const u of updaters) u(dt, now / 1000);
    renderer.render(scene, camera);
  };
  const start = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); };
  start();
  document.addEventListener('visibilitychange', () => (document.hidden ? cancelAnimationFrame(raf) : start()));

  return {
    scene, camera,
    setNight(n) {
      (scene.background as THREE.Color).copy(DAY.bg).lerp(NIGHT.bg, n);
      scene.fog!.color.copy(scene.background as THREE.Color);
      hemi.color.copy(DAY.hemiSky).lerp(NIGHT.hemiSky, n);
      hemi.groundColor.copy(DAY.hemiGround).lerp(NIGHT.hemiGround, n);
      hemi.intensity = THREE.MathUtils.lerp(DAY.hemi, NIGHT.hemi, n);
      sun.color.copy(DAY.sun).lerp(NIGHT.sun, n);
      sun.intensity = THREE.MathUtils.lerp(DAY.sunI, NIGHT.sunI, n);
      lamps.visible = n > 0.4;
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
    pan(dx, dy) {
      const upp = FIT_WIDTH / (host.clientWidth || 1);
      target.x = THREE.MathUtils.clamp(target.x - dx * upp, -2.5, 2.5);
      target.z = THREE.MathUtils.clamp(target.z - (dy * upp) / Math.sin(ELEV), -4, 5);
      place();
    },
  };
}
