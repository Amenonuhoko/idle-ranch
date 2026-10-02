import * as THREE from 'three';
import { hull, inked, merge, part, toon, bands } from './toon.ts';
import { glowSprite, glowTexture } from './fx.ts';
import { orchardPreview } from './plants.ts';
import { LOOK } from './season.ts';

export const FENCE = { x: 7.3, z0: -8.7, z1: 9.2, gate: 1.5 };
/** Where the gap in the back fence is (x): in front of the barn door, so creatures can walk to the barn. */
export const BACK_GATE = -4.4;
export const POND = { x: -5.2, z: 7, rx: 1.9, rz: 1.3 };
/** Centre and half-size of the roped-off second paddock (visible at the top of the Corner view). */
export const PADDOCK = { x: -14, z: -17, hx: 5.8, hz: 3.4 };

/** The ranch tree (the skill tree made real): inside the fence at the back-left corner, where the Corner view sees it. */
export const TREE = { x: -6.2, z: -7.2 };
/** The stream runs past the front of the ranch; this is its centre line. */
export const streamZ = (x: number) => 11.6 + 0.7 * Math.sin(x * 0.22) + 0.35 * Math.sin(x * 0.5 + 1);
/** The path from the front gate, over the bridge and away to the left (toward the villages, one day). */
const PATH: [number, number][] = [[0, 9.3], [0.2, 11.9], [-0.3, 14.2], [-1.6, 17], [-4, 20.5], [-8, 24.5], [-13, 29], [-19, 34], [-26, 40]];
const pathX = (z: number) => { for (let i = 1; i < PATH.length; i++) if (z <= PATH[i][1]) { const a = PATH[i - 1], b = PATH[i]; return a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]); } return PATH[PATH.length - 1][0]; };

/** A flat strip along a line of (x, z) points, with the same attributes as the unit shapes so it can be merged with them. */
function ribbon(pts: [number, number][], width: number, y: number, color: string): THREE.BufferGeometry {
  const n = pts.length, pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), col = new Float32Array(n * 6), idx: number[] = [], c = new THREE.Color(color);
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (-(b[1] - a[1]) / len) * (width / 2), nz = ((b[0] - a[0]) / len) * (width / 2);
    pos.set([pts[i][0] + nx, y, pts[i][1] + nz, pts[i][0] - nx, y, pts[i][1] - nz], i * 6);
    nor.set([0, 1, 0, 0, 1, 0], i * 6);
    col.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6);
    if (i < n - 1) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 4), 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** The ranch tree at a growth stage: 0 sapling, 1 young, 2 branching, 3 full crown, 4 in blossom, 5 bearing golden fruit. */
function ranchTree(stage: number): THREE.BufferGeometry {
  const h = [0.5, 0.9, 1.3, 1.6, 1.7, 1.8][stage], r = 0.06 + 0.035 * stage, crown = [0.3, 0.55, 0.7, 0.95, 1, 1.05][stage];
  const parts = [part('cyl', '#a5805e', [0, h / 2, 0], [r, h, r]), part('sph', '#9ccf8f', [0, h + crown * 0.6, 0], [crown, crown * 0.82, crown])];
  if (stage >= 2) parts.push(part('sph', '#8cc282', [crown * 0.75, h + crown * 0.25, 0.1], [crown * 0.6, crown * 0.5, crown * 0.6]));
  if (stage >= 3) parts.push(part('sph', '#8cc282', [-crown * 0.7, h + crown * 0.35, -0.15], [crown * 0.62, crown * 0.52, crown * 0.62]), part('dot', '#aedb9f', [0.1, h + crown * 1.25, 0], [crown * 0.55, crown * 0.4, crown * 0.55]));
  const around = (n: number, f: (x: number, y: number, z: number, i: number) => THREE.BufferGeometry) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 + stage; return f(Math.cos(a) * crown * 1.05, h + crown * (0.55 + Math.sin(i * 2.4) * 0.45), Math.sin(a) * crown * 1.05, i); });
  if (stage >= 4) parts.push(...around(8, (x, y, z) => part('dot', '#f7bfd8', [x, y, z], [0.13, 0.11, 0.13])));
  if (stage >= 5) parts.push(...around(6, (x, y, z) => part('oct', '#ffd166', [x * 0.95, y - 0.12, z * 0.95], [0.13, 0.15, 0.13])));
  return merge(parts);
}

const C = (h: string) => new THREE.Color(h);
const WHITE = C('#ffffff'), CLOUD_NIGHT = C('#7d89c0'), CLOUD_WET = C('#9aa4b4'), LAMP_OFF = C('#b79c6a'), LAMP_ON = C('#ffd27a');
const SKY = { dayTop: C('#bcd0f0'), dayBottom: C('#f6e7e0'), nightTop: C('#10163a'), nightBottom: C('#2b3566'), wetTop: C('#8e9bb3'), wetBottom: C('#aab3c0') };

export interface Env {
  setNight(n: number, wet: number): void;
  /** Colour at the horizon: the fog and the ground far away fade into it. */
  horizon: THREE.Color;
  update(dt: number, t: number, o: { night: number; wet: number; wind: number }): void;
  /** The barn door, about a metre up: where hatch effects and popups go. */
  barnPoint: THREE.Vector3;
  /** A small squash and bounce, for when the barn is tapped. */
  barnHop(): void;
  /** Shows 0 to 2 eggs beside the barn door; the first `ready` of them glow and wobble. */
  setEggs(total: number, ready: number): void;
  /** The ranch tree: where it stands (for effects), its growth stage 0 to 5, and a wobble for when it is tapped. */
  treePoint: THREE.Vector3;
  setTree(stage: number): void;
  treeHop(): void;
}

export function createEnv(scene: THREE.Scene, blocked: (x: number, z: number) => boolean): Env {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const taken = (x: number, z: number) => blocked(x, z) || Math.abs(z - streamZ(x)) < 1.3 || (z > 9 && Math.abs(x - pathX(z)) < 0.9) || Math.hypot(x - TREE.x, z - TREE.z) < 0.9;

  // ---- sky dome with stars and a moon ----
  const skyU = { top: { value: SKY.dayTop.clone() }, bottom: { value: SKY.dayBottom.clone() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 16, 12), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying float vY; void main(){ vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying float vY; void main(){ gl_FragColor = vec4(mix(bottom, top, smoothstep(0.0, 0.6, vY)), 1.0); }',
  }));
  sky.renderOrder = -10;
  scene.add(sky);
  const starPos = new Float32Array(420 * 3);
  for (let i = 0; i < 420; i++) { const a = Math.random() * 6.28, y = 0.08 + Math.random() * 0.9, r = Math.sqrt(1 - y * y); starPos.set([Math.cos(a) * r * 170, y * 170, Math.sin(a) * r * 170], i * 3); }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
  scene.add(new THREE.Points(starGeo, starMat));
  const moon = glowSprite(0xfff3c9, 26), moonDisc = glowSprite(0xffffff, 8);
  moon.position.set(-50, 75, -130); moonDisc.position.copy(moon.position);
  scene.add(moon, moonDisc);

  // ---- grass tufts that sway in the wind (one draw call) ----
  const wind = { uTime: { value: 0 }, uWind: { value: 0.5 } };
  const grassMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: bands });
  grassMat.onBeforeCompile = (s) => {
    s.uniforms.uTime = wind.uTime; s.uniforms.uWind = wind.uWind;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;')
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
        float ph = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.9;
        transformed.x += sin(uTime * 1.8 + ph) * position.y * 0.5 * uWind;
        transformed.z += cos(uTime * 1.3 + ph) * position.y * 0.3 * uWind;`);
  };
  const tuft = merge([part('blade', LOOK.grass[0], [0, 0.14, 0], [0.05, 0.28, 0.05], [0.1, 0, 0.15]), part('blade', LOOK.grass[1], [0.06, 0.1, 0.02], [0.045, 0.2, 0.045], [0, 0, -0.3]), part('blade', LOOK.grass[2], [-0.05, 0.11, -0.03], [0.045, 0.22, 0.045], [0, 0, 0.3])]);
  const tufts = new THREE.InstancedMesh(tuft, grassMat, 520);
  for (let i = 0, n = 0; n < 520 && i < 4000; i++) {
    const x = rnd(-11, 11), z = rnd(-12, 13);
    if (taken(x, z)) continue;
    const s = rnd(0.8, 1.7);
    tufts.setMatrixAt(n++, m4.compose(new THREE.Vector3(x, 0, z), q.setFromEuler(e.set(0, rnd(0, 6.28), 0)), new THREE.Vector3(s, s, s)));
  }
  scene.add(tufts);

  // ---- wildflowers: three colours, one draw call each ----
  const flowerGeo = (petal: string) => merge([part('blade', '#7fb069', [0, 0.12, 0], [0.016, 0.24, 0.016]), ...[0, 1, 2, 3, 4].map((k) => { const a = (k / 5) * 6.28; return part('oct', petal, [Math.cos(a) * 0.05, 0.26, Math.sin(a) * 0.05], [0.05, 0.02, 0.05]); }), part('oct', '#ffd166', [0, 0.275, 0], [0.03, 0.03, 0.03])]);
  for (const petal of ['#f4b6d2', '#ffffff', '#b9a4f0']) {
    if (!LOOK.flowers) break; // none in winter
    const f = new THREE.InstancedMesh(flowerGeo(petal), toon, LOOK.flowers);
    for (let i = 0, n = 0; n < LOOK.flowers && i < 1500; i++) {
      const x = rnd(-10.5, 10.5), z = rnd(-11, 12);
      if (taken(x, z)) continue;
      const s = rnd(0.9, 1.5);
      f.setMatrixAt(n++, m4.compose(new THREE.Vector3(x, 0, z), q.identity(), new THREE.Vector3(s, s, s)));
    }
    scene.add(f);
  }

  // ---- fence round the field, with a gate gap at the front ----
  const fp: THREE.BufferGeometry[] = [];
  const post = (x: number, z: number) => fp.push(part('box', '#b08968', [x, 0.45, z], [0.14, 0.9, 0.14]));
  const rail = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0);
    for (const y of [0.35, 0.7]) fp.push(part('box', '#c9a27c', [(x0 + x1) / 2, y, (z0 + z1) / 2], [0.07, 0.08, len], [0, ang, 0]));
  };
  const F = FENCE;
  const run = (x0: number, z0: number, x1: number, z1: number) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.6));
    for (let i = 0; i <= n; i++) post(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n);
    rail(x0, z0, x1, z1);
  };
  run(-F.x, F.z0, BACK_GATE - 1.1, F.z0); run(BACK_GATE + 1.1, F.z0, F.x, F.z0); run(-F.x, F.z0, -F.x, F.z1); run(F.x, F.z0, F.x, F.z1);
  run(-F.x, F.z1, -F.gate, F.z1); run(F.gate, F.z1, F.x, F.z1);
  // the second paddock is roped off: lighter posts, two ropes, and a sign by its near corner
  const P = PADDOCK, rope = (x0: number, z0: number, x1: number, z1: number) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.3)), len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i < n; i++) fp.push(part('cyl', '#d9c3a0', [x0 + ((x1 - x0) * i) / n, 0.4, z0 + ((z1 - z0) * i) / n], [0.07, 0.8, 0.07]));
    for (const y of [0.42, 0.7]) fp.push(part('box', '#f3e6c8', [(x0 + x1) / 2, y, (z0 + z1) / 2], [0.045, 0.045, len], [0, ang, 0]));
  };
  rope(P.x - P.hx, P.z - P.hz, P.x + P.hx, P.z - P.hz); rope(P.x + P.hx, P.z - P.hz, P.x + P.hx, P.z + P.hz);
  rope(P.x + P.hx, P.z + P.hz, P.x - P.hx, P.z + P.hz); rope(P.x - P.hx, P.z + P.hz, P.x - P.hx, P.z - P.hz);
  const SIGN = { x: P.x + P.hx + 0.2, z: P.z + P.hz + 1.1, yaw: Math.PI / 4 };
  for (const s of [-0.8, 0.8]) fp.push(part('box', '#b08968', [SIGN.x + Math.cos(SIGN.yaw) * s, 0.75, SIGN.z - Math.sin(SIGN.yaw) * s], [0.12, 1.5, 0.12], [0, SIGN.yaw, 0]));
  fp.push(part('box', '#c9a27c', [SIGN.x, 1.35, SIGN.z], [2.3, 1.05, 0.1], [0, SIGN.yaw, 0]));
  const fence = inked(merge(fp));
  fence.castShadow = true;
  scene.add(fence);
  const signC = document.createElement('canvas');
  signC.width = 256; signC.height = 112;
  const sg = signC.getContext('2d')!;
  sg.fillStyle = '#fff4e6'; sg.fillRect(0, 0, 256, 112);
  sg.fillStyle = '#5b4636'; sg.textAlign = 'center'; sg.font = '800 44px "Segoe UI", system-ui, sans-serif';
  sg.fillText('Coming', 128, 48); sg.fillText('soon', 128, 94);
  const signTex = new THREE.CanvasTexture(signC);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.9), new THREE.MeshLambertMaterial({ map: signTex }));
  sign.position.set(SIGN.x + Math.sin(SIGN.yaw) * 0.06, 1.35, SIGN.z + Math.cos(SIGN.yaw) * 0.06);
  sign.rotation.y = SIGN.yaw;
  scene.add(sign);

  // ---- beyond the fence: rolling hills (one draw call), the stream, the path from the gate and its bridge ----
  const HILLS: [number, number, number, number, string][] = [
    [-34, -34, 14, 5, '#b9d39e'], [-50, -22, 16, 6, '#aecb93'], [-22, -50, 15, 5.5, '#b4cf99'], [-54, -52, 21, 8, '#a4c38a'],
    [2, -47, 18, 6, '#b4cf99'], [24, -43, 14, 5, '#bcd5a2'], [42, -30, 16, 6, '#aecb93'], [47, 0, 16, 5, '#b9d39e'],
    [43, 25, 14, 4, '#bcd5a2'], [-47, 4, 15, 5, '#b4cf99'], [-43, 28, 14, 4, '#bcd5a2'], [-22, 46, 16, 4, '#b9d39e'], [17, 47, 18, 4.5, '#aecb93'], [0, 66, 24, 6, '#a4c38a'],
  ];
  const hills = new THREE.InstancedMesh(part('sph', '#ffffff'), toon, HILLS.length);
  HILLS.forEach(([x, z, r, h, c], i) => { hills.setMatrixAt(i, m4.compose(new THREE.Vector3(x, -0.2, z), q.identity(), new THREE.Vector3(r, h, r))); hills.setColorAt(i, new THREE.Color(c).lerp(new THREE.Color(LOOK.hillTint), LOOK.hillMix)); });
  hills.raycast = () => {};
  scene.add(hills);

  const streamPts = Array.from({ length: 61 }, (_, i): [number, number] => { const x = -45 + i * 1.5; return [x, streamZ(x)]; });
  const lay = new THREE.Mesh(merge([ribbon(streamPts, 2.3, 0.015, '#f1deb0'), ribbon(PATH, 1.15, 0.022, '#ecdcc0'), ribbon(streamPts, 1.6, 0.03, '#b7cbe8')]), toon);
  lay.receiveShadow = true;
  lay.raycast = () => {};
  scene.add(lay);
  const BR = '#c49a6c', RAIL = '#b08968';
  const bridge = inked(merge([
    part('box', BR, [0, 0.27, 0], [1.5, 0.1, 1.2]), part('box', BR, [0, 0.17, -1.07], [1.5, 0.1, 1.05], [-0.19, 0, 0]), part('box', BR, [0, 0.17, 1.07], [1.5, 0.1, 1.05], [0.19, 0, 0]),
    ...[-1, 1].flatMap((s) => [part('box', RAIL, [s * 0.72, 0.68, 0], [0.07, 0.07, 2.9]), ...[-1.3, 0, 1.3].map((z) => part('box', RAIL, [s * 0.72, 0.4, z], [0.1, 0.62, 0.1]))]),
  ]));
  bridge.position.set(PATH[1][0], 0, streamZ(PATH[1][0]));
  bridge.castShadow = true;
  scene.add(bridge);

  // ---- the ranch tree: grows with the skills bought (setTree), tappable ----
  const treeGeos: THREE.BufferGeometry[] = [];
  const ranch = inked(ranchTree(0));
  ranch.position.set(TREE.x, 0, TREE.z);
  ranch.castShadow = true;
  ranch.userData.tree = true; // world.pick(x, y, ['tree'])
  scene.add(ranch);
  let treeStage = 0, treeHop = 0;

  // ---- stepping stones from the gate to the plots ----
  const stones = new THREE.InstancedMesh(merge([part('cyl', '#c9c1cf', [0, 0.04, 0], [0.5, 0.08, 0.4])]), toon, 8);
  [[0.1, 8.7], [-0.2, 7.8], [0.2, 6.9], [-0.1, 6.1], [0.15, 5.4], [BACK_GATE + 0.1, -8.1], [BACK_GATE - 0.15, -9], [BACK_GATE + 0.1, -9.9]].forEach(([x, z], i) => stones.setMatrixAt(i, m4.compose(new THREE.Vector3(x, 0, z), q.setFromEuler(e.set(0, rnd(0, 3), 0)), new THREE.Vector3(1, 1, 1))));
  scene.add(stones);

  // ---- trees: sides and corners, leaving the back clear for the barn and windmill ----
  const tree = merge([part('cyl', '#9c7a5a', [0, 0.5, 0], [0.16, 1, 0.16]), part('sph', LOOK.crown[0], [0, 1.5, 0], [0.8, 0.75, 0.8]), part('sph', LOOK.crown[1], [0.2, 2.05, 0.1], [0.55, 0.5, 0.55]),
    ...(LOOK.blossom ? [0, 1, 2, 3, 4, 5, 6].map((i) => { const a = i * 0.9; return part('oct', LOOK.blossom, [Math.cos(a) * 0.72, 1.45 + Math.sin(i * 2.1) * 0.45, Math.sin(a) * 0.72], [0.13, 0.11, 0.13]); }) : [])]); // spring: blossom on every tree
  const spots: [number, number, number][] = [[-9, -8, 1.2], [-9.6, -3.5, 1], [-9, 1.5, 1.3], [-9.4, 6, 1.1], [-9.2, 14.4, 1.2], [9.2, -8, 1.1], [9.6, -2.5, 1.3], [9, 3.5, 1], [9.4, 8, 1.2], [9.2, 14.8, 1.1], [-5.2, 15, 1], [4.6, 15.4, 1.3], [-14, -2, 1.5], [14, 3, 1.4],
    [-23, -11, 1.4], [-19, -25, 1.5], [-5, -21, 1.2], [13, -18, 1.3], [19, -7, 1.2], [-21, 9, 1.3], [-12, 21, 1.2], [14, 22, 1.4]];
  const trees = new THREE.InstancedMesh(tree, toon, spots.length);
  spots.forEach(([x, z, s], i) => trees.setMatrixAt(i, m4.compose(new THREE.Vector3(x, 0, z), q.identity(), new THREE.Vector3(s, s, s))));
  trees.castShadow = true;
  scene.add(trees);

  // ---- barn and windmill behind the field ----
  const barnGeo = merge([
    part('box', '#c9655a', [0, 1.0, 0], [3.2, 2, 2.6]), part('box', '#a85248', [-0.9, 2.3, 0], [1.9, 0.14, 2.9], [0, 0, 0.62]), part('box', '#a85248', [0.9, 2.3, 0], [1.9, 0.14, 2.9], [0, 0, -0.62]),
    part('box', '#fdf0ea', [0, 0.8, 1.31], [1.1, 1.6, 0.06]), part('box', '#c9655a', [0, 0.8, 1.35], [0.12, 1.6, 0.04], [0, 0, 0.0]),
    part('box', '#fdf0ea', [0, 1.9, 1.32], [0.55, 0.55, 0.05]),
  ]);
  const barn = inked(barnGeo);
  barn.position.set(-4.6, 0, -12.2); barn.rotation.y = 0.15; barn.castShadow = true;
  barn.userData.barn = true; // tappable: world.pick(x, y, ['barn'])
  scene.add(barn);
  const eggGeo = merge([part('sph', '#fff4e0', [0, 0.27, 0], [0.21, 0.28, 0.21]), part('dot', '#f4b6d2', [0.1, 0.33, 0.15], [0.07, 0.07, 0.05]), part('dot', '#b9a4f0', [-0.12, 0.2, 0.13], [0.06, 0.06, 0.05])]);
  const eggs = [-1, 1].map((s) => {
    const egg = inked(eggGeo), glow = glowSprite(0xffd166, 1.5);
    egg.position.set(s * 0.95, 0, 1.75); egg.visible = false; egg.castShadow = true;
    glow.position.y = 0.3;
    egg.add(glow);
    barn.add(egg);
    return { egg, glow };
  });
  let barnHop = 0;
  const tower = inked(merge([part('cyl', '#fdf0ea', [0, 1.7, 0], [0.9, 3.4, 0.9]), part('cone', '#a98bc4', [0, 3.9, 0], [1.15, 1.2, 1.15]), part('box', '#8d6e63', [0, 0.5, 0.82], [0.5, 1.0, 0.1])]));
  tower.position.set(4.8, 0, -12.4); tower.castShadow = true;
  const blades = new THREE.Group();
  blades.position.set(0, 3.4, 1.0);
  blades.add(new THREE.Mesh(merge([0, 1, 2, 3].map((k) => part('box', '#ffffff', [0, 1.1, 0], [0.32, 2.2, 0.05]).rotateZ((k * Math.PI) / 2))), toon));
  tower.add(blades);
  scene.add(tower);

  // ---- the second paddock, behind and to the left of the field: an orchard that is not open yet ----
  const orchard = orchardPreview();
  orchard.position.set(PADDOCK.x, 0, PADDOCK.z);
  scene.add(orchard);

  // ---- clouds ----
  const cloudGeo = merge([part('sph', '#ffffff', [0, 0, 0], [3, 1.1, 1.6]), part('sph', '#ffffff', [2.2, 0.2, 0], [2.2, 1.0, 1.4]), part('sph', '#ffffff', [-2.2, 0.1, 0.2], [2.0, 0.9, 1.3]), part('sph', '#ffffff', [0.6, 0.8, 0], [1.8, 1.0, 1.2])]);
  const cloudMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, fog: false });
  // they circle far out beyond the hills, so they sit in the sky at low camera angles and never hang between the camera and the field
  const clouds = Array.from({ length: 7 }, (_, i) => { const c = new THREE.Mesh(cloudGeo, cloudMat); c.position.y = rnd(18, 36); c.scale.setScalar(rnd(2.2, 3.6)); c.userData.a = (i / 7) * 6.283 + rnd(0, 0.6); c.userData.r = rnd(95, 135); c.userData.speed = rnd(0.3, 0.8); scene.add(c); return c; });

  // ---- pond with ripples ----
  const disc = (color: string, y: number, rx: number, rz: number) => new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2).scale(rx, 1, rz).translate(0, y, 0).setAttribute('color', new THREE.BufferAttribute(new Float32Array(26 * 3).map((_, i) => new THREE.Color(color).toArray()[i % 3]), 3));
  const pond = new THREE.Mesh(merge([disc('#f1deb0', 0.02, POND.rx + 0.3, POND.rz + 0.25), disc('#b7cbe8', 0.045, POND.rx, POND.rz)]), toon);
  pond.position.set(POND.x, 0, POND.z);
  scene.add(pond);
  const ripples = [0, 1].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); r.position.set(POND.x, 0.08, POND.z); scene.add(r); return r; });

  // ---- lanterns: lit at night, with a halo and a pool of light on the ground ----
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xb79c6a });
  const poolMat = new THREE.MeshBasicMaterial({ map: glowTexture, color: 0xffd27a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  const haloMats: THREE.SpriteMaterial[] = [];
  for (const [x, z] of [[-4.6, -5.8], [4.6, -5.8], [-4.6, 5.9], [4.6, 5.9]]) {
    const p = new THREE.Mesh(merge([part('cyl', '#9c7a5a', [0, 0.55, 0], [0.07, 1.1, 0.07])]), toon);
    p.castShadow = true;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), lampMat);
    bulb.position.y = 1.2;
    const halo = glowSprite(0xffd27a, 1.9);
    halo.position.y = 1.2;
    haloMats.push(halo.material as THREE.SpriteMaterial);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), poolMat);
    pool.position.y = 0.05;
    p.add(bulb, halo, pool);
    p.position.set(x, 0, z);
    scene.add(p);
  }

  // ---- a shooting star now and then, and an owl on the back fence post, both only at night ----
  const streak = glowSprite(0xffffff, 1);
  streak.scale.set(16, 0.7, 1);
  streak.visible = false;
  scene.add(streak);
  let streakT = 9, streakIn = 6 + Math.random() * 14;
  const streakFrom = new THREE.Vector3(), streakDir = new THREE.Vector3();
  const owl = new THREE.Mesh(merge([
    part('ball', '#9c7a5a', [0, 0.17, 0], [0.15, 0.19, 0.14]), part('ball', '#b08968', [0, 0.36, 0.01], [0.14, 0.12, 0.13]),
    part('dot', '#f1deb0', [0, 0.15, 0.09], [0.09, 0.11, 0.07]),
    part('cone', '#9c7a5a', [-0.09, 0.47, 0], [0.035, 0.09, 0.035], [0, 0, 0.3]), part('cone', '#9c7a5a', [0.09, 0.47, 0], [0.035, 0.09, 0.035], [0, 0, -0.3]),
    part('cone', '#f2a65a', [0, 0.34, 0.13], [0.025, 0.05, 0.025], [Math.PI / 2, 0, 0]),
  ]), toon);
  const owlEyes = new THREE.Mesh(merge([part('oct', '#ffe9a0', [-0.055, 0.38, 0.115], [0.035, 0.035, 0.02]), part('oct', '#ffe9a0', [0.055, 0.38, 0.115], [0.035, 0.035, 0.02])]), new THREE.MeshBasicMaterial({ vertexColors: true }));
  owl.add(owlEyes);
  owl.position.set(-FENCE.x, 0.9, FENCE.z0);
  owl.visible = false;
  scene.add(owl);

  const horizon = SKY.dayBottom.clone();
  const mix = (a: THREE.Color, b: THREE.Color, t: number, out: THREE.Color) => out.copy(a).lerp(b, t);
  const tmp = new THREE.Color();
  return {
    horizon,
    barnPoint: barn.localToWorld(new THREE.Vector3(0, 1, 1.4)),
    barnHop() { barnHop = 1; },
    treePoint: new THREE.Vector3(TREE.x, 1.6, TREE.z),
    treeHop() { treeHop = 1; },
    setTree(stage) {
      const s = Math.max(0, Math.min(5, Math.round(stage)));
      if (s === treeStage) return;
      treeStage = s;
      ranch.geometry = treeGeos[s] ??= ranchTree(s);
      (ranch.children[0] as THREE.Mesh).geometry = hull(ranch.geometry);
      treeHop = 1; // a little shake as it grows
    },
    setEggs(total, ready) { eggs.forEach(({ egg, glow }, i) => { egg.visible = i < total; glow.visible = i < ready; }); },
    setNight(n, wet) {
      mix(SKY.dayTop, SKY.nightTop, n, skyU.top.value).lerp(tmp.copy(SKY.wetTop).lerp(SKY.nightTop, n), wet * 0.7);
      mix(SKY.dayBottom, SKY.nightBottom, n, skyU.bottom.value).lerp(tmp.copy(SKY.wetBottom).lerp(SKY.nightBottom, n), wet * 0.7);
      horizon.copy(skyU.bottom.value);
      starMat.opacity = Math.max(0, n - 0.3) * 1.4 * (1 - wet);
      moon.material.opacity = moonDisc.material.opacity = Math.max(0, n - 0.3) * 1.4 * (1 - wet);
      cloudMat.color.copy(WHITE).lerp(CLOUD_NIGHT, n).lerp(CLOUD_WET, wet * 0.6);
      lampMat.color.copy(LAMP_OFF).lerp(LAMP_ON, Math.min(1, n * 1.5));
      poolMat.opacity = Math.min(1, Math.max(0, n - 0.25) * 1.3) * 0.55;
      for (const h of haloMats) h.opacity = Math.min(1, Math.max(0, n - 0.25) * 1.3);
    },
    update(dt, t, o) {
      wind.uTime.value = t;
      wind.uWind.value = 0.5 + Math.max(o.wet, o.wind) * 0.9;
      owl.visible = o.night > 0.55;
      if (owl.visible) owl.rotation.y = 0.8 + Math.sin(t * 0.35) * 0.7; // looks slowly from side to side
      if (o.night > 0.6 && o.wet < 0.2 && (streakIn -= dt) <= 0) { // a new shooting star
        streakIn = 14 + Math.random() * 26; streakT = 0;
        const a = Math.random() * 6.283;
        streakFrom.set(Math.cos(a) * 110, 70 + Math.random() * 30, Math.sin(a) * 110);
        streakDir.set(-Math.sin(a), -0.35, Math.cos(a)).normalize();
        (streak.material as THREE.SpriteMaterial).rotation = Math.random() < 0.5 ? -0.35 : Math.PI + 0.35;
      }
      streak.visible = streakT < 0.9;
      if (streak.visible) { streakT += dt; streak.position.copy(streakFrom).addScaledVector(streakDir, streakT * 70); (streak.material as THREE.SpriteMaterial).opacity = Math.sin((streakT / 0.9) * Math.PI); }
      blades.rotation.z -= dt * (0.5 + Math.max(o.wet, o.wind) * 1.4);
      if (barnHop > 0) { barnHop = Math.max(0, barnHop - dt / 0.5); const s = Math.sin(barnHop * Math.PI * 3) * barnHop * 0.07; barn.scale.set(1 - s * 0.6, 1 + s, 1 - s * 0.6); }
      if (treeHop > 0) { treeHop = Math.max(0, treeHop - dt / 0.6); const s = Math.sin(treeHop * Math.PI * 3) * treeHop * 0.06; ranch.scale.set(1 - s * 0.5, 1 + s, 1 - s * 0.5); ranch.rotation.z = s * 0.6; }
      for (const { egg, glow } of eggs) egg.rotation.z = egg.visible && glow.visible ? Math.sin(t * 6 + egg.position.x) * 0.12 : 0;
      for (const c of clouds) { const a = (c.userData.a += c.userData.speed * dt * (1 + o.wet) * 0.006); c.position.x = Math.cos(a) * c.userData.r; c.position.z = Math.sin(a) * c.userData.r; }
      for (let i = 0; i < ripples.length; i++) {
        const r = ripples[i], ph = ((t * 0.5 + i * 0.5) % 1);
        r.scale.set(POND.rx * (0.3 + ph * 0.8), 1, POND.rz * (0.3 + ph * 0.8));
        (r.material as THREE.MeshBasicMaterial).opacity = (1 - ph) * 0.5;
      }
    },
  };
}
