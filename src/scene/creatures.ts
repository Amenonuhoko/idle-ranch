import * as THREE from 'three';
import { face, inked, merge, part, toon } from './toon.ts';

type V3 = [number, number, number];
interface Limb { name: string; pos: V3; geo: THREE.BufferGeometry }
interface Spec { body: THREE.BufferGeometry; legs: Limb[]; wings: Limb[]; speed: number; gait: number; hops?: boolean; radius: number }

const leg = (name: string, x: number, y: number, z: number, len: number, r: number, color: string, hoof?: string): Limb => ({
  name, pos: [x, y, z],
  geo: merge([part('cyl', color, [0, -len / 2, 0], [r, len, r]), ...(hoof ? [part('cyl', hoof, [0, -len + 0.03, 0], [r * 1.1, 0.07, r * 1.1])] : [])]),
});
const wing = (name: string, side: 1 | -1, x: number, y: number, z: number, w: number, color: string): Limb => ({
  name, pos: [side * x, y, z], geo: part('sph', color, [side * w, 0, 0], [w, w * 0.55, 0.05]),
});

// Placeholder models built from primitives (the real ones are .glb files from the modeler; see DECISIONS.md). Facing +Z, feet at y = 0.
const SPECS: Record<string, () => Spec> = {
  slime: () => ({
    body: merge([
      part('sph', '#c7b5ee', [0, 0.38, 0], [0.55, 0.42, 0.55]),
      part('sph', '#e7defa', [0, 0.3, 0.12], [0.4, 0.28, 0.35]),
      part('sph', '#ffffff', [-0.2, 0.62, 0.22], [0.12, 0.06, 0.07]),
      part('oct', '#ffd166', [0, 0.86, 0], [0.11, 0.11, 0.05]),
      ...face(0.42, 0.5, 0.17, 0.065),
    ]),
    legs: [], wings: [], speed: 0.55, gait: 7, hops: true, radius: 0.55,
  }),
  dragon: () => ({
    body: merge([
      part('sph', '#8fcf9a', [0, 0.52, 0], [0.46, 0.42, 0.54]),
      part('sph', '#e6f4c6', [0, 0.46, 0.13], [0.34, 0.32, 0.4]),
      part('sph', '#8fcf9a', [0, 0.92, 0.3], [0.37, 0.33, 0.35]),
      part('sph', '#e6f4c6', [0, 0.84, 0.6], [0.2, 0.15, 0.17]),
      part('cone', '#f2a65a', [-0.17, 1.2, 0.26], [0.07, 0.22, 0.07], [0, 0, 0.35]),
      part('cone', '#f2a65a', [0.17, 1.2, 0.26], [0.07, 0.22, 0.07], [0, 0, -0.35]),
      part('cone', '#8fcf9a', [0, 0.4, -0.7], [0.17, 0.62, 0.17], [-Math.PI / 2 + 0.35, 0, 0]),
      part('sph', '#f2a65a', [0, 0.55, -1.0], [0.1, 0.1, 0.1]),
      ...[0, 1, 2].map((i) => part('cone', '#f2a65a', [0, 0.92 - i * 0.04, -0.12 - i * 0.2], [0.06, 0.13, 0.06])),
      ...face(0.97, 0.58, 0.15, 0.06),
    ]),
    legs: [
      leg('leg_fl', -0.22, 0.26, 0.24, 0.26, 0.09, '#7fbf8b'), leg('leg_fr', 0.22, 0.26, 0.24, 0.26, 0.09, '#7fbf8b'),
      leg('leg_bl', -0.22, 0.26, -0.22, 0.26, 0.09, '#7fbf8b'), leg('leg_br', 0.22, 0.26, -0.22, 0.26, 0.09, '#7fbf8b'),
    ],
    wings: [wing('wing_l', -1, 0.42, 0.78, -0.05, 0.3, '#f2a65a'), wing('wing_r', 1, 0.42, 0.78, -0.05, 0.3, '#f2a65a')],
    speed: 0.8, gait: 9, radius: 0.7,
  }),
  unicorn: () => ({
    body: merge([
      part('sph', '#fdf0f5', [0, 0.78, 0], [0.4, 0.38, 0.6]),
      part('sph', '#fdf0f5', [0, 1.12, 0.46], [0.29, 0.3, 0.31]),
      part('sph', '#ffe3ee', [0, 1.02, 0.74], [0.16, 0.13, 0.15]),
      part('cone', '#f4b6d2', [-0.14, 1.42, 0.4], [0.07, 0.17, 0.05], [0, 0, 0.2]),
      part('cone', '#f4b6d2', [0.14, 1.42, 0.4], [0.07, 0.17, 0.05], [0, 0, -0.2]),
      part('cone', '#ffd166', [0, 1.58, 0.52], [0.07, 0.38, 0.07], [0.3, 0, 0]),
      part('sph', '#f4b6d2', [0, 1.36, 0.28], [0.13, 0.13, 0.13]),
      part('sph', '#ffd166', [0, 1.2, 0.16], [0.13, 0.13, 0.13]),
      part('sph', '#8fd3e8', [0, 1.02, 0.08], [0.13, 0.13, 0.13]),
      part('sph', '#f4b6d2', [0, 0.86, -0.62], [0.13, 0.13, 0.13]),
      part('sph', '#ffd166', [0, 0.74, -0.74], [0.13, 0.13, 0.13]),
      part('sph', '#8fd3e8', [0, 0.62, -0.8], [0.13, 0.13, 0.13]),
      ...face(1.16, 0.74, 0.13, 0.06),
    ]),
    legs: [
      leg('leg_fl', -0.2, 0.46, 0.36, 0.46, 0.07, '#fdf0f5', '#f4b6d2'), leg('leg_fr', 0.2, 0.46, 0.36, 0.46, 0.07, '#fdf0f5', '#f4b6d2'),
      leg('leg_bl', -0.2, 0.46, -0.34, 0.46, 0.07, '#fdf0f5', '#f4b6d2'), leg('leg_br', 0.2, 0.46, -0.34, 0.46, 0.07, '#fdf0f5', '#f4b6d2'),
    ],
    wings: [], speed: 1.0, gait: 8, radius: 0.75,
  }),
  phoenix: () => ({
    body: merge([
      part('sph', '#f6a56b', [0, 0.55, 0], [0.4, 0.4, 0.4]),
      part('sph', '#ffd9a0', [0, 0.5, 0.14], [0.28, 0.28, 0.26]),
      part('sph', '#f6a56b', [0, 0.98, 0.1], [0.31, 0.29, 0.29]),
      part('cone', '#ffd166', [0, 0.92, 0.4], [0.08, 0.17, 0.08], [Math.PI / 2, 0, 0]),
      ...[-1, 0, 1].map((i) => part('cone', '#e8604c', [i * 0.09, 1.3 + (i === 0 ? 0.05 : 0), 0.06], [0.06, 0.2, 0.06], [0, 0, -i * 0.3])),
      ...[-1, 0, 1].map((i) => part('cone', i === 0 ? '#ffb347' : '#e8604c', [i * 0.12, 0.45, -0.5], [0.09, 0.5, 0.09], [-Math.PI / 2 + 0.5, 0, -i * 0.45])),
      ...face(1.0, 0.36, 0.13, 0.055),
    ]),
    legs: [leg('leg_l', -0.11, 0.24, 0.02, 0.24, 0.035, '#ffd166'), leg('leg_r', 0.11, 0.24, 0.02, 0.24, 0.035, '#ffd166')],
    wings: [wing('wing_l', -1, 0.36, 0.62, 0, 0.28, '#e8604c'), wing('wing_r', 1, 0.36, 0.62, 0, 0.28, '#e8604c')],
    speed: 0.9, gait: 10, radius: 0.6,
  }),
};

const specs = new Map<string, Spec>();
const specOf = (kind: string) => specs.get(kind) ?? specs.set(kind, SPECS[kind]()).get(kind)!;

const shadowGeo = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({ color: 0x2c1f3a, transparent: true, opacity: 0.22, depthWrite: false });

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export interface Field { minX: number; maxX: number; minZ: number; maxZ: number; blocked: (x: number, z: number) => boolean }

/** One wandering creature: picks a spot, walks there (legs and wings animate), rests, repeats. Tap makes it hop. */
export class Walker {
  readonly group = new THREE.Group();
  readonly kind: string;
  hop = 0;
  private rig = new THREE.Group();
  private legs: THREE.Object3D[] = [];
  private wings: { o: THREE.Object3D; side: number }[] = [];
  private spec: Spec;
  private tx = 0; private tz = 0; private rest = Math.random() * 2; private phase = Math.random() * 6.28; private walked = 0;

  constructor(kind: string, private field: Field, model?: THREE.Object3D) {
    this.kind = kind;
    this.spec = specOf(kind);
    if (model) { // a real .glb replaces the placeholder; its named nodes are animated the same way
      this.rig.add(model);
      model.traverse((o) => {
        if (o.name.startsWith('leg_')) this.legs.push(o);
        if (o.name.startsWith('wing_')) this.wings.push({ o, side: o.name.endsWith('_l') ? -1 : 1 });
      });
    } else {
      this.rig.add(inked(this.spec.body));
      for (const l of this.spec.legs) { const m = new THREE.Mesh(l.geo, toon); m.name = l.name; m.position.set(...l.pos); this.rig.add(m); this.legs.push(m); }
      for (const w of this.spec.wings) { const m = new THREE.Mesh(w.geo, toon); m.name = w.name; m.position.set(...w.pos); this.rig.add(m); this.wings.push({ o: m, side: w.name.endsWith('_l') ? -1 : 1 }); }
    }
    const sh = new THREE.Mesh(shadowGeo, shadowMat);
    sh.scale.setScalar(this.spec.radius * 0.75);
    sh.position.y = 0.02;
    this.group.add(sh, this.rig);
    this.group.userData.walker = this;
    this.rig.traverse((o) => { o.userData.walker = this; });
    this.place();
    this.pick();
  }

  private place() {
    for (let i = 0; i < 20; i++) {
      const x = this.field.minX + Math.random() * (this.field.maxX - this.field.minX), z = this.field.minZ + Math.random() * (this.field.maxZ - this.field.minZ);
      if (!this.field.blocked(x, z)) { this.group.position.set(x, 0, z); return; }
    }
    this.group.position.set(this.field.maxX, 0, this.field.maxZ);
  }

  private pick() {
    for (let i = 0; i < 20; i++) {
      this.tx = this.field.minX + Math.random() * (this.field.maxX - this.field.minX);
      this.tz = this.field.minZ + Math.random() * (this.field.maxZ - this.field.minZ);
      if (!this.field.blocked(this.tx, this.tz)) return;
    }
  }

  update(dt: number, t: number) {
    const p = this.group.position;
    let moving = false;
    if (this.rest > 0) this.rest -= dt;
    else {
      const dx = this.tx - p.x, dz = this.tz - p.z, d = Math.hypot(dx, dz);
      if (d < 0.2) { this.rest = 1 + Math.random() * 3; this.pick(); }
      else {
        const step = Math.min(d, this.spec.speed * dt), nx = p.x + (dx / d) * step, nz = p.z + (dz / d) * step;
        if (this.field.blocked(nx, nz)) { this.pick(); } // ran into a plot: choose somewhere else
        else {
          p.x = nx; p.z = nz; moving = true; this.walked += step;
          this.group.rotation.y += wrap(Math.atan2(dx, dz) - this.group.rotation.y) * Math.min(1, 6 * dt);
        }
      }
    }
    const w = this.walked * this.spec.gait + this.phase; // gait advances with distance, so feet never skate
    const s = Math.sin(w);
    this.hop = Math.max(0, this.hop - dt / 0.5);
    let y = 0;
    if (this.spec.hops) { // slime: bounces along, wobbles when idle
      y = moving ? Math.abs(s) * 0.22 : 0;
      this.rig.scale.set(1 - (moving ? Math.abs(s) * 0.05 : 0), 1 + (moving ? Math.cos(w) * 0.08 : Math.sin(t * 2 + this.phase) * 0.03), 1 - (moving ? Math.abs(s) * 0.05 : 0));
    } else y = moving ? Math.abs(s) * 0.06 : 0;
    y += Math.sin(this.hop * Math.PI) * 0.8;
    this.rig.position.y = y;
    this.rig.rotation.y = this.hop > 0 ? (1 - this.hop) * Math.PI * 2 : 0;
    this.legs.forEach((l, i) => { l.rotation.x = moving ? s * 0.6 * (i === 0 || i === 3 ? 1 : -1) : 0; });
    for (const wg of this.wings) wg.o.rotation.z = wg.side * (moving ? 0.25 + Math.sin(t * 9 + this.phase) * 0.35 : 0.12 + Math.sin(t * 2 + this.phase) * 0.05);
  }
}
