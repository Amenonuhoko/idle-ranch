import * as THREE from 'three';
import { LOOK, SEASON, SNOW } from './season.ts';

/** Soft round glow: the cheap stand-in for bloom (additive sprites and points around bright things). */
export const glowTexture = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();

export function glowSprite(color: THREE.ColorRepresentation, size: number): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(size);
  return s;
}

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), e = new THREE.Euler();
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);

export interface Fx {
  /** Petals, berries and sparkles flying out of a harvest. */
  burst(at: THREE.Vector3, colors: number[], n: number): void;
  /** A few hearts floating up (two creatures pairing). */
  hearts(at: THREE.Vector3): void;
  /** An egg hatching: shell bits and sparkles. */
  hatch(at: THREE.Vector3): void;
  footprint(x: number, z: number, yaw: number): void;
  zzz(at: THREE.Vector3): void;
  update(dt: number, t: number, o: { night: number; rain: number; target: THREE.Vector3; rainbow: number; wind?: number }): void;
}

export function createFx(scene: THREE.Scene): Fx {
  // ---- harvest burst: a pool of tiny gems with simple physics ----
  const N = 90;
  const gems = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.08), new THREE.MeshBasicMaterial({ color: 0xffffff }), N);
  gems.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
  gems.frustumCulled = false;
  const gp = Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 }));
  for (let i = 0; i < N; i++) gems.setMatrixAt(i, HIDE);
  scene.add(gems);
  let gi = 0;
  const tint = new THREE.Color();

  // ---- footprints: a ring buffer of small prints that shrink away ----
  const F = 80;
  const prints = new THREE.InstancedMesh(new THREE.CircleGeometry(0.1, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9db77f, transparent: true, opacity: 0.7, depthWrite: false }), F);
  prints.frustumCulled = false;
  const fp = Array.from({ length: F }, () => ({ x: 0, z: 0, yaw: 0, age: 99 }));
  for (let i = 0; i < F; i++) prints.setMatrixAt(i, HIDE);
  scene.add(prints);
  let fi = 0, side = 1;

  // ---- sleepy Zs and hearts: small pools of sprites that drift up and fade ----
  const floaters = (glyph: string, fill: string, n: number) => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    g.font = 'bold 52px sans-serif'; g.fillStyle = fill; g.strokeStyle = '#5b4636'; g.lineWidth = 6; g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.strokeText(glyph, 32, 34); g.fillText(glyph, 32, 34);
    const tex = new THREE.CanvasTexture(c);
    return Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); return { s, age: 9 }; });
  };
  const zs = floaters('Z', '#ffffff', 6), hearts = floaters('\u2665', '#ff8fb0', 6);
  const drift = (pool: typeof zs, dt: number) => {
    for (const z of pool) {
      if (!z.s.visible) continue;
      z.age += dt;
      if (z.age > 2.2) { z.s.visible = false; continue; }
      if (z.age < 0) continue; // waiting its turn
      z.s.position.y += dt * 0.5; z.s.position.x += Math.sin(z.age * 3) * dt * 0.2;
      z.s.scale.setScalar(0.35 + z.age * 0.12);
      (z.s.material as THREE.SpriteMaterial).opacity = 1 - z.age / 2.2;
    }
  };

  // ---- fireflies: glowing points drifting around at night ----
  const FF = 30;
  const ffGeo = new THREE.BufferGeometry();
  const ffPos = new Float32Array(FF * 3), ffSeed = Array.from({ length: FF }, () => [Math.random() * 20 - 10, 0.5 + Math.random() * 2.2, Math.random() * 22 - 11, Math.random() * 6.28]);
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({ map: glowTexture, color: 0xd8ff7a, size: 0.55, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  const fireflies = new THREE.Points(ffGeo, ffMat);
  fireflies.frustumCulled = false;
  scene.add(fireflies);

  // ---- rain: short falling streaks around the camera target ----
  const R = 280, rainPos = new Float32Array(R * 6), drops = Array.from({ length: R }, () => [Math.random() * 20 - 10, Math.random() * 14, Math.random() * 20 - 10, 14 + Math.random() * 6]);
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: SNOW ? 0xffffff : 0xcfe0ff, transparent: true, opacity: 0 });
  const FALL = SNOW ? 0.14 : 1, STREAK = SNOW ? 0.07 : 0.55, SLANT = SNOW ? 0 : 0.05; // snowflakes are short and slow
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false;
  scene.add(rain);

  // ---- puddles: collect while it rains and dry out slowly afterwards ----
  const P = 9;
  const puddles = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xa9c0e0, transparent: true, opacity: 0.55, depthWrite: false }), P);
  const pd = Array.from({ length: P }, () => ({ x: (Math.random() - 0.5) * 12, z: (Math.random() - 0.5) * 14, r: 0.5 + Math.random() * 0.7, a: Math.random() * 3 }));
  puddles.frustumCulled = false;
  scene.add(puddles);
  let wetness = 0;

  // ---- rainbow: seven bands of a half ring, far behind the field ----
  const bands = ['#ff6b6b', '#ffa94d', '#ffe066', '#8ce99a', '#74c0fc', '#9775fa', '#e599f7'];
  const rb = new THREE.Group();
  bands.forEach((c, i) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(26 - i * 0.7, 26 - i * 0.7 + 0.7, 48, 1, 0, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    rb.add(m);
  });
  rb.position.set(0, -2, -48);
  scene.add(rb);

  // ---- things on the wing: one small flat shape, instanced. Leaves (or petals, or snowflakes) drift when it is windy; butterflies
  // potter about by day; a few birds cross high over the field. One draw call each, and only while they are showing. ----
  const flake = new THREE.OctahedronGeometry(1).scale(0.09, 0.008, 0.06);
  const flock = (n: number, colors: string[]) => {
    const m = new THREE.InstancedMesh(flake, new THREE.MeshLambertMaterial({ color: 0xffffff }), n);
    for (let i = 0; i < n; i++) { m.setColorAt(i, tint.set(colors[i % colors.length])); m.setMatrixAt(i, HIDE); }
    m.frustumCulled = false; m.visible = false; m.raycast = () => {};
    scene.add(m);
    return m;
  };
  const LEAVES = 26, leaves = flock(LEAVES, LOOK.drift);
  const lf = Array.from({ length: LEAVES }, () => ({ x: Math.random() * 26 - 13, y: Math.random() * 5, z: Math.random() * 24 - 12, p: Math.random() * 6.28, s: 0.7 + Math.random() * 0.8 }));
  const FLIES = 10, flies = flock(FLIES, ['#ffffff', '#f4b6d2', '#ffd166', '#b9a4f0', '#8fd3e8']);
  const bf = Array.from({ length: FLIES }, () => ({ x: Math.random() * 18 - 9, z: Math.random() * 20 - 10, p: Math.random() * 6.28 }));
  const BIRDS = 5, birds = flock(BIRDS, ['#fbf6ee', '#f1e6d6']);
  const calm = SEASON === 'autumn' ? 0.4 : SEASON === 'spring' ? 0.2 : 0; // autumn leaves and spring petals fall even on a still day

  return {
    burst(at, colors, n) {
      for (let k = 0; k < n; k++) {
        const g = gp[gi % N], a = Math.random() * 6.28, sp = 1.2 + Math.random() * 2.4;
        g.p.copy(at); g.v.set(Math.cos(a) * sp, 2.5 + Math.random() * 2.5, Math.sin(a) * sp); g.life = 0.7 + Math.random() * 0.5;
        gems.setColorAt(gi % N, tint.set(colors[k % colors.length]));
        gi++;
      }
      gems.instanceColor!.needsUpdate = true;
    },
    hearts(at) { // a little cluster, each starting a moment after the last
      hearts.forEach((h, i) => { h.age = -i * 0.12; h.s.position.set(at.x + (Math.random() - 0.5) * 0.9, at.y + Math.random() * 0.4, at.z + (Math.random() - 0.5) * 0.9); h.s.scale.setScalar(0.01); (h.s.material as THREE.SpriteMaterial).opacity = 0; h.s.visible = true; });
    },
    hatch(at) { this.burst(at, [0xfff4e0, 0xffffff, 0xffd166, 0xf4b6d2, 0xb9a4f0], 26); },
    footprint(x, z, yaw) {
      const f = fp[fi++ % F];
      side = -side;
      f.x = x + Math.cos(yaw) * 0.13 * side; f.z = z - Math.sin(yaw) * 0.13 * side; f.yaw = yaw; f.age = 0;
    },
    zzz(at) {
      const z = zs.find((o) => o.age > 2.2);
      if (z) { z.age = 0; z.s.position.copy(at); z.s.visible = true; }
    },
    update(dt, t, o) {
      for (let i = 0; i < N; i++) {
        const g = gp[i];
        if (g.life <= 0) continue;
        g.life -= dt; g.v.y -= 9 * dt; g.p.addScaledVector(g.v, dt);
        if (g.life <= 0 || g.p.y < 0) { g.life = 0; gems.setMatrixAt(i, HIDE); continue; }
        gems.setMatrixAt(i, m4.compose(g.p, q.identity(), s3.setScalar(Math.min(1, g.life * 2.5))));
      }
      gems.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < F; i++) {
        const f = fp[i];
        if (f.age > 8) continue;
        f.age += dt;
        const s = f.age > 8 ? 0 : 1 - f.age / 8;
        prints.setMatrixAt(i, f.age > 8 ? HIDE : m4.compose(v3.set(f.x, 0.03, f.z), q.setFromEuler(e.set(0, f.yaw, 0)), s3.set(s, s, s * 1.6)));
      }
      prints.instanceMatrix.needsUpdate = true;

      drift(zs, dt); drift(hearts, dt);

      ffMat.opacity = Math.max(0, (o.night - 0.35) * 1.5) * (1 - o.rain);
      fireflies.visible = ffMat.opacity > 0.01;
      if (fireflies.visible) {
        for (let i = 0; i < FF; i++) {
          const sd = ffSeed[i], ph = sd[3];
          ffPos[i * 3] = sd[0] + Math.sin(t * 0.5 + ph) * 1.4; ffPos[i * 3 + 1] = sd[1] + Math.sin(t * 0.9 + ph * 2) * 0.4; ffPos[i * 3 + 2] = sd[2] + Math.cos(t * 0.4 + ph) * 1.4;
        }
        ffGeo.attributes.position.needsUpdate = true;
        ffMat.size = 0.5 + Math.sin(t * 3) * 0.08;
      }

      rainMat.opacity = o.rain * 0.85;
      rain.visible = o.rain > 0.02;
      if (rain.visible) {
        const n = Math.floor(R * (0.4 + 0.6 * o.rain));
        for (let i = 0; i < R; i++) {
          const d = drops[i];
          d[1] -= d[3] * dt * FALL; if (d[1] < 0) d[1] += 14;
          const x = o.target.x + d[0], z = o.target.z + d[2], y = i < n ? d[1] : -50, k = i * 6;
          rainPos[k] = x; rainPos[k + 1] = y; rainPos[k + 2] = z; rainPos[k + 3] = x - SLANT; rainPos[k + 4] = y + STREAK; rainPos[k + 5] = z;
        }
        rainGeo.attributes.position.needsUpdate = true;
      }

      wetness = Math.max(0, Math.min(1, wetness + (o.rain > 0.3 ? dt / 20 : -dt / 90)));
      puddles.visible = wetness > 0.02;
      if (puddles.visible) {
        for (let i = 0; i < P; i++) { const d = pd[i]; puddles.setMatrixAt(i, m4.compose(v3.set(d.x, 0.035, d.z), q.setFromEuler(e.set(0, d.a, 0)), s3.set(d.r * wetness * 1.4, 1, d.r * wetness))); }
        puddles.instanceMatrix.needsUpdate = true;
      }

      const blow = Math.max(o.wind ?? 0, calm), day = o.night < 0.4 && o.rain < 0.3;
      leaves.visible = blow > 0.15;
      if (leaves.visible) {
        const shown = Math.ceil(LEAVES * Math.min(1, blow));
        for (let i = 0; i < LEAVES; i++) {
          const l = lf[i];
          l.x += (0.6 + blow * 3.2) * l.s * dt; l.y -= 0.35 * l.s * dt; l.z += Math.sin(t * 0.7 + l.p) * 0.4 * dt;
          if (l.x > 13 || l.y < 0.05) { l.x = l.y < 0.05 ? Math.random() * 26 - 13 : -13; l.y = 2 + Math.random() * 4; }
          leaves.setMatrixAt(i, i < shown ? m4.compose(v3.set(l.x, l.y, l.z), q.setFromEuler(e.set(t * 2.1 * l.s + l.p, t * 1.3 + l.p, 0)), s3.setScalar(1.3 * l.s)) : HIDE);
        }
        leaves.instanceMatrix.needsUpdate = true;
      }
      flies.visible = day && !SNOW;
      if (flies.visible) {
        for (let i = 0; i < FLIES; i++) {
          const b = bf[i], a = t * 0.5 + b.p, x = b.x + Math.sin(a) * 1.3 + Math.sin(a * 2.3) * 0.4, z = b.z + Math.cos(a * 0.8) * 1.3;
          flies.setMatrixAt(i, m4.compose(v3.set(x, 0.55 + Math.sin(t * 1.7 + b.p) * 0.22, z), q.setFromEuler(e.set(0, Math.atan2(Math.cos(a), -Math.sin(a * 0.8)), 0)), s3.set(0.25 + Math.abs(Math.sin(t * 13 + b.p)) * 0.95, 1, 1.2)));
        }
        flies.instanceMatrix.needsUpdate = true;
      }
      birds.visible = day;
      if (birds.visible) {
        const a = t * 0.11;
        for (let i = 0; i < BIRDS; i++) { // a loose V circling wide over the ranch
          const back = Math.ceil(i / 2) * 0.09, side = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.1, r = 17 + side;
          birds.setMatrixAt(i, m4.compose(v3.set(Math.cos(a - back) * r, 7.5 + Math.sin(t * 0.6 + i) * 0.3, Math.sin(a - back) * r), q.setFromEuler(e.set(0, -a + back, 0)), s3.set(1.6 + Math.sin(t * 7 + i) * 1.5, 3, 4.5)));
        }
        birds.instanceMatrix.needsUpdate = true;
      }

      rb.visible = o.rainbow > 0.01;
      if (rb.visible) for (const c of rb.children) ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = o.rainbow * 0.6;
    },
  };
}
