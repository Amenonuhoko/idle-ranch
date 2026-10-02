import * as THREE from 'three';
import { ink, inked, toon } from './toon.ts';
import { shadowGeo, shadowMat, specOf, wrap, type Spec } from './creatures.ts';

export interface Field { minX: number; maxX: number; minZ: number; maxZ: number; blocked: (x: number, z: number) => boolean }

/** What a creature can see of the world each frame. */
export interface Life {
  night: number;
  walkers: Walker[];
  /** The last tap on the field (seconds on the same clock as `t`), which nearby creatures notice. */
  attention: { x: number; z: number; at: number } | null;
  fx: { footprint(x: number, z: number, yaw: number): void; zzz(at: THREE.Vector3): void };
}

/** One wandering creature: walks to a spot, rests (grazes, watches a neighbour, or looks at a tap), repeats. Sleeps at night. Tap makes it hop. */
export class Walker {
  readonly group = new THREE.Group();
  readonly kind: string;
  hop = 0;
  sleeping = false;
  /** Seconds left standing still before the next walk (Infinity keeps it in place, as the gallery does). */
  rest = Math.random() * 2;
  private rig = new THREE.Group();
  private legs: THREE.Object3D[] = [];
  private wings: { o: THREE.Object3D; side: number }[] = [];
  private ears: { o: THREE.Object3D; side: number }[] = [];
  private tail: THREE.Object3D | null = null;
  private spec: Spec;
  private tx = 0; private tz = 0; private phase = Math.random() * 6.28; private walked = 0;
  private grazing = false; private graze = 0; private heading = 0; private printAcc = 0; private zT = Math.random() * 2; private seen = 0; private lookUntil = 0;

  constructor(kind: string, private field: Field, model?: THREE.Object3D) {
    this.kind = kind;
    this.spec = specOf(kind);
    const adopt = (o: THREE.Object3D) => { // moving parts are found by name, the same for placeholders and .glb models
      const side = o.name.endsWith('_l') ? -1 : 1;
      if (o.name.startsWith('leg_')) this.legs.push(o);
      else if (o.name.startsWith('wing_')) this.wings.push({ o, side });
      else if (o.name.startsWith('ear_')) this.ears.push({ o, side });
      else if (o.name === 'tail') this.tail = o;
    };
    if (model) { // a real .glb replaces the placeholder
      this.rig.add(model);
      model.traverse((o) => { adopt(o); const m = o as THREE.Mesh; if (m.isMesh && m.material !== ink) m.castShadow = true; });
    } else {
      const body = inked(this.spec.body);
      body.castShadow = true; // only the body: limbs are small, and each one would be another draw call in the shadow pass
      this.rig.add(body);
      for (const l of this.spec.limbs) {
        const m = l.name === 'tail' ? inked(l.geo) : new THREE.Mesh(l.geo, toon);
        m.name = l.name; m.position.set(...l.pos);
        this.rig.add(m);
        adopt(m);
      }
    }
    const sh = new THREE.Mesh(shadowGeo, shadowMat);
    sh.scale.setScalar(this.spec.radius * 0.75 * this.spec.size);
    sh.position.y = 0.02;
    this.group.add(sh, this.rig);
    this.group.userData.walker = this;
    this.rig.traverse((o) => { o.userData.walker = this; });
    this.place();
    this.pick();
    this.heading = this.group.rotation.y = Math.random() * 6.28;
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

  private turnTo(yaw: number, dt: number) { this.group.rotation.y += wrap(yaw - this.group.rotation.y) * Math.min(1, 6 * dt); }

  update(dt: number, t: number, life: Life) {
    const p = this.group.position;
    let moving = false;

    // sleep: at night a creature settles down the next time it rests, and wakes when the sun is well up
    if (this.sleeping && life.night < 0.4) { this.sleeping = false; this.rest = Math.random() * 3; }
    if (!this.sleeping && life.night > 0.65 && this.rest > 0) this.sleeping = true;

    // a tap nearby makes it look over (and sometimes bounce)
    const a = life.attention;
    if (a && a.at > this.seen && !this.sleeping) {
      this.seen = a.at;
      if (Math.hypot(a.x - p.x, a.z - p.z) < 7) {
        this.rest = Math.max(this.rest, 1.4); this.grazing = false;
        this.heading = Math.atan2(a.x - p.x, a.z - p.z); this.lookUntil = t + 1.4;
        if (Math.random() < 0.5) this.hop = Math.max(this.hop, 0.55);
      }
    }

    if (this.sleeping) { /* stays put */ }
    else if (this.rest > 0) {
      this.rest -= dt;
      if (t < this.lookUntil) this.turnTo(this.heading, dt);
      else {
        const near = life.walkers.find((o) => o !== this && !o.sleeping && Math.hypot(o.group.position.x - p.x, o.group.position.z - p.z) < 2.4);
        if (near) this.turnTo(Math.atan2(near.group.position.x - p.x, near.group.position.z - p.z), dt); // watching a neighbour
      }
      if (this.rest <= 0) this.pick();
    } else {
      const dx = this.tx - p.x, dz = this.tz - p.z, d = Math.hypot(dx, dz);
      if (d < 0.2) { this.rest = 1 + Math.random() * 3; this.grazing = !this.spec.hops && Math.random() < 0.55; }
      else {
        const step = Math.min(d, this.spec.speed * dt), nx = p.x + (dx / d) * step, nz = p.z + (dz / d) * step;
        if (this.field.blocked(nx, nz)) { this.pick(); } // ran into a plot: choose somewhere else
        else {
          p.x = nx; p.z = nz; moving = true; this.walked += step;
          this.turnTo(Math.atan2(dx, dz), dt);
          this.printAcc += step;
          if (this.printAcc > 0.55) { this.printAcc = 0; life.fx.footprint(p.x, p.z, this.group.rotation.y); }
        }
      }
    }

    const w = this.walked * this.spec.gait + this.phase; // gait advances with distance, so feet never skate
    const s = Math.sin(w);
    this.hop = Math.max(0, this.hop - dt / 0.5);
    let y = 0;
    if (this.spec.hops) { // slime: bounces along, wobbles when idle
      y = moving ? Math.abs(s) * 0.22 : 0;
      const sq = this.sleeping ? 0.8 + Math.sin(t * 1.5 + this.phase) * 0.025 : 1 + (moving ? Math.cos(w) * 0.08 : Math.sin(t * 2 + this.phase) * 0.03);
      const sx = 1 - (moving ? Math.abs(s) * 0.05 : 0);
      this.rig.scale.set(sx, sq, sx).multiplyScalar(this.spec.size);
    } else {
      y = moving ? Math.abs(s) * 0.06 : 0;
      this.rig.scale.set(1, this.sleeping ? 0.8 + Math.sin(t * 1.5 + this.phase) * 0.02 : 1, 1).multiplyScalar(this.spec.size);
    }
    y += Math.sin(this.hop * Math.PI) * 0.8;
    this.rig.position.y = y;
    this.rig.rotation.y = this.hop > 0 ? (1 - this.hop) * Math.PI * 2 : 0;
    // grazing: head down, nibbling
    this.graze += ((this.grazing && this.rest > 0 && !this.sleeping ? 1 : 0) - this.graze) * Math.min(1, 6 * dt);
    this.rig.rotation.x = this.graze * (0.42 + Math.sin(t * 7 + this.phase) * 0.06);
    this.legs.forEach((l, i) => { l.rotation.x = moving ? s * 0.6 * (i === 0 || i === 3 ? 1 : -1) : 0; });
    for (const wg of this.wings) wg.o.rotation.z = wg.side * (this.sleeping ? 0.05 : moving ? 0.25 + Math.sin(t * 9 + this.phase) * 0.35 : 0.12 + Math.sin(t * 2 + this.phase) * 0.05);
    if (this.sleeping && (this.zT -= dt) <= 0) { this.zT = 2.6; life.fx.zzz(new THREE.Vector3(p.x, 1.5, p.z)); }
  }
}
