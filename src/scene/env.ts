import * as THREE from 'three';
import { inked, merge, part, toon, bands } from './toon.ts';
import { glowSprite, glowTexture } from './fx.ts';
import { orchardPreview } from './plants.ts';

export const FENCE = { x: 7.3, z0: -8.7, z1: 9.2, gate: 1.5 };
/** Where the gap in the back fence is (x): in front of the barn door, so creatures can walk to the barn. */
export const BACK_GATE = -4.4;
export const POND = { x: -5.2, z: 7, rx: 1.9, rz: 1.3 };
/** Centre and half-size of the roped-off second paddock (visible at the top of the Corner view). */
export const PADDOCK = { x: -14, z: -17, hx: 5.8, hz: 3.4 };

const C = (h: string) => new THREE.Color(h);
const WHITE = C('#ffffff'), CLOUD_NIGHT = C('#7d89c0'), CLOUD_WET = C('#9aa4b4'), LAMP_OFF = C('#b79c6a'), LAMP_ON = C('#ffd27a');
const SKY = { dayTop: C('#bcd0f0'), dayBottom: C('#f6e7e0'), nightTop: C('#10163a'), nightBottom: C('#2b3566'), wetTop: C('#8e9bb3'), wetBottom: C('#aab3c0') };

export interface Env {
  setNight(n: number, wet: number): void;
  /** Colour at the horizon: the fog and the ground far away fade into it. */
  horizon: THREE.Color;
  update(dt: number, t: number, o: { night: number; wet: number }): void;
  /** The barn door, about a metre up: where hatch effects and popups go. */
  barnPoint: THREE.Vector3;
  /** A small squash and bounce, for when the barn is tapped. */
  barnHop(): void;
  /** Shows 0 to 2 eggs beside the barn door; the first `ready` of them glow and wobble. */
  setEggs(total: number, ready: number): void;
}

export function createEnv(scene: THREE.Scene, blocked: (x: number, z: number) => boolean): Env {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const shadowed = <T extends THREE.Object3D>(o: T): T => { o.castShadow = true; return o; };

  // ---- sky dome with stars and a moon ----
  const skyU = { top: { value: SKY.dayTop.clone() }, bottom: { value: SKY.dayBottom.clone() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 16, 12), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying float vY; void main(){ vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying float vY; void main(){ gl_FragColor = vec4(mix(bottom, top, smoothstep(0.0, 0.6, vY)), 1.0); }',
  }));
  sky.renderOrder = -10;
  scene.add(sky);
  const starPos = new Float32Array(220 * 3);
  for (let i = 0; i < 220; i++) { const a = Math.random() * 6.28, y = 0.08 + Math.random() * 0.9, r = Math.sqrt(1 - y * y); starPos.set([Math.cos(a) * r * 170, y * 170, Math.sin(a) * r * 170], i * 3); }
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
  const tuft = merge([part('cone', '#a9c98a', [0, 0.14, 0], [0.05, 0.28, 0.05], [0.1, 0, 0.15]), part('cone', '#9bbf7c', [0.06, 0.1, 0.02], [0.045, 0.2, 0.045], [0, 0, -0.3]), part('cone', '#b5d296', [-0.05, 0.11, -0.03], [0.045, 0.22, 0.045], [0, 0, 0.3])]);
  const tufts = new THREE.InstancedMesh(tuft, grassMat, 520);
  for (let i = 0, n = 0; n < 520 && i < 4000; i++) {
    const x = rnd(-11, 11), z = rnd(-12, 13);
    if (blocked(x, z)) continue;
    const s = rnd(0.8, 1.7);
    tufts.setMatrixAt(n++, m4.compose(new THREE.Vector3(x, 0, z), q.setFromEuler(e.set(0, rnd(0, 6.28), 0)), new THREE.Vector3(s, s, s)));
  }
  scene.add(tufts);

  // ---- wildflowers: three colours, one draw call each ----
  const flowerGeo = (petal: string) => merge([part('cone', '#7fb069', [0, 0.12, 0], [0.016, 0.24, 0.016]), ...[0, 1, 2, 3, 4].map((k) => { const a = (k / 5) * 6.28; return part('oct', petal, [Math.cos(a) * 0.05, 0.26, Math.sin(a) * 0.05], [0.05, 0.02, 0.05]); }), part('oct', '#ffd166', [0, 0.275, 0], [0.03, 0.03, 0.03])]);
  for (const petal of ['#f4b6d2', '#ffffff', '#b9a4f0']) {
    const f = new THREE.InstancedMesh(flowerGeo(petal), toon, 60);
    for (let i = 0, n = 0; n < 60 && i < 1000; i++) {
      const x = rnd(-10.5, 10.5), z = rnd(-11, 12);
      if (blocked(x, z) || (Math.abs(x) < 7 && z > 8.2 && Math.abs(x) < 2)) continue;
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
  const fence = inked(merge(fp));
  fence.castShadow = true;
  scene.add(fence);

  // ---- stepping stones from the gate to the plots ----
  const stones = new THREE.InstancedMesh(merge([part('cyl', '#c9c1cf', [0, 0.04, 0], [0.5, 0.08, 0.4])]), toon, 8);
  [[0.1, 8.7], [-0.2, 7.8], [0.2, 6.9], [-0.1, 6.1], [0.15, 5.4], [BACK_GATE + 0.1, -8.1], [BACK_GATE - 0.15, -9], [BACK_GATE + 0.1, -9.9]].forEach(([x, z], i) => stones.setMatrixAt(i, m4.compose(new THREE.Vector3(x, 0, z), q.setFromEuler(e.set(0, rnd(0, 3), 0)), new THREE.Vector3(1, 1, 1))));
  scene.add(stones);

  // ---- trees: sides and corners, leaving the back clear for the barn and windmill ----
  const tree = merge([part('cyl', '#9c7a5a', [0, 0.5, 0], [0.16, 1, 0.16]), part('sph', '#8db58a', [0, 1.5, 0], [0.8, 0.75, 0.8]), part('sph', '#76a07a', [0.2, 2.05, 0.1], [0.55, 0.5, 0.55])]);
  const spots: [number, number, number][] = [[-9, -8, 1.2], [-9.6, -3.5, 1], [-9, 1.5, 1.3], [-9.4, 6, 1.1], [-9.2, 11, 1.2], [9.2, -8, 1.1], [9.6, -2.5, 1.3], [9, 3.5, 1], [9.4, 8, 1.2], [9.2, 12, 1.1], [-4.5, 12.5, 1], [4.2, 12.8, 1.3], [-14, -2, 1.5], [14, 3, 1.4]];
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
  const clouds = Array.from({ length: 6 }, (_, i) => { const c = new THREE.Mesh(cloudGeo, cloudMat); c.position.set(rnd(-45, 45), rnd(15, 22), rnd(-45, 10)); c.scale.setScalar(rnd(0.8, 1.5)); c.userData.speed = rnd(0.3, 0.8); scene.add(c); return c; });

  // ---- pond with ripples ----
  const pond = new THREE.Mesh(merge([part('cyl', '#f1deb0', [0, 0.02, 0], [POND.rx + 0.3, 0.04, POND.rz + 0.25]), part('cyl', '#b7cbe8', [0, 0.05, 0], [POND.rx, 0.04, POND.rz])]), toon);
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

  const horizon = SKY.dayBottom.clone();
  const mix = (a: THREE.Color, b: THREE.Color, t: number, out: THREE.Color) => out.copy(a).lerp(b, t);
  const tmp = new THREE.Color();
  return {
    horizon,
    barnPoint: barn.localToWorld(new THREE.Vector3(0, 1, 1.4)),
    barnHop() { barnHop = 1; },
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
      wind.uWind.value = 0.5 + o.wet * 0.9;
      blades.rotation.z -= dt * (0.5 + o.wet * 1.4);
      if (barnHop > 0) { barnHop = Math.max(0, barnHop - dt / 0.5); const s = Math.sin(barnHop * Math.PI * 3) * barnHop * 0.07; barn.scale.set(1 - s * 0.6, 1 + s, 1 - s * 0.6); }
      for (const { egg, glow } of eggs) egg.rotation.z = egg.visible && glow.visible ? Math.sin(t * 6 + egg.position.x) * 0.12 : 0;
      for (const c of clouds) { c.position.x += c.userData.speed * dt * (1 + o.wet); if (c.position.x > 55) c.position.x = -55; }
      for (let i = 0; i < ripples.length; i++) {
        const r = ripples[i], ph = ((t * 0.5 + i * 0.5) % 1);
        r.scale.set(POND.rx * (0.3 + ph * 0.8), 1, POND.rz * (0.3 + ph * 0.8));
        (r.material as THREE.MeshBasicMaterial).opacity = (1 - ph) * 0.5;
      }
    },
  };
}
