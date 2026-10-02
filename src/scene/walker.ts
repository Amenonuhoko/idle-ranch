import * as THREE from 'three';
import { ink, inked, toon } from './toon.ts';
import { shadowGeo, shadowMat, specOf, wrap, type Spec } from './creatures.ts';

export interface Field {
  minX: number; maxX: number; minZ: number; maxZ: number; blocked: (x: number, z: number) => boolean;
  /** The gap in the back fence. A creature sent to (or coming back from) somewhere behind the fence walks through it. */
  backGate?: [number, number];
}

/** What a creature can see of the world each frame. */
export interface Life {
  night: number;
  walkers: Walker[];
  /** The last tap on the field (seconds on the same clock as `t`), which nearby creatures notice. */
  attention: { x: number; z: number; at: number } | null;
  fx: { footprint(x: number, z: number, yaw: number): void; zzz(at: THREE.Vector3): void };
}

type Emote = '' | 'stretch' | 'yawn';
const zAt = new THREE.Vector3();
const ringGeo = new THREE.RingGeometry(0.82, 1, 28).rotateX(-Math.PI / 2);
const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9, depthWrite: false });

/** One wandering creature: walks to a spot, rests (grazes, watches a neighbour, fidgets, or looks at a tap), repeats.
 *  It yawns and settles down at night, stretches when it wakes, hops when tapped and cheers when a plot nearby is harvested.
 *  Everything is rotations and scales of the named parts, so it costs no extra draw calls and allocates nothing per frame. */
export class Walker {
  readonly group = new THREE.Group();
  readonly kind: string;
  hop = 0;
  sleeping = false;
  /** Seconds left standing still before the next walk (Infinity keeps it in place, as the gallery does). */
  rest = Math.random() * 2;
  private rig = new THREE.Group();
  private torso: THREE.Object3D = this.rig; // what tilts when it grazes, yawns or stretches (everything but the legs)
  private legs: THREE.Object3D[] = [];
  private wings: { o: THREE.Object3D; side: number }[] = [];
  private ears: { o: THREE.Object3D; side: number }[] = [];
  private tail: THREE.Object3D | null = null;
  private spec: Spec;
  private bird: boolean; // two legs and wings: it ruffles its feathers instead of wagging
  private tx = 0; private tz = 0; private phase = Math.random() * 6.28; private walked = 0;
  private grazing = false; private graze = 0; private heading = 0; private printAcc = 0; private zT = Math.random() * 2; private seen = 0; private lookUntil = 0;
  private amp = 0; // how much it is walking, eased 0 to 1, so legs and bob start and stop softly
  private emote: Emote = ''; private emoteT = 0; private emoteLen = 1;
  private fidgetT = 0; private fidgetIn = 2 + Math.random() * 5; private cheerIn = 0;
  private path: [number, number][] = []; private hold = false; private onArrive: (() => void) | null = null; // being sent somewhere (goTo)
  private ring: THREE.Mesh | null = null;
  private born = 1; // 0 to 1 while popping into the world (emerge)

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
    if (model) { // a real .glb replaces the placeholder (it tilts as a whole: its parts are not known)
      this.rig.add(model);
      this.torso = model;
      model.traverse((o) => { adopt(o); const m = o as THREE.Mesh; if (m.isMesh && m.material !== ink) m.castShadow = true; });
    } else {
      const hip = this.spec.hip, body = inked(this.spec.body), torso = this.torso = new THREE.Group();
      body.castShadow = true; // only the body: limbs are small, and each one would be another draw call in the shadow pass
      body.position.y = -hip; torso.position.y = hip; // the body tilts about hip height, so the legs stay planted and no foot sinks into the ground
      torso.add(body);
      this.rig.add(torso);
      for (const l of this.spec.limbs) {
        const isLeg = l.name.startsWith('leg_');
        const m = l.name === 'tail' || l.name.startsWith('wing_') ? inked(l.geo) : new THREE.Mesh(l.geo, toon); // the big parts get an outline
        m.name = l.name; m.position.set(l.pos[0], l.pos[1] - (isLeg ? 0 : hip), l.pos[2]);
        (isLeg ? this.rig : torso).add(m);
        adopt(m);
      }
    }
    this.bird = this.legs.length === 2 && this.wings.length > 0;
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

  /** A happy hop-spin a moment from now (staggered so a group does not jump as one). Sleepers stay asleep. */
  cheer() { if (this.cheerIn <= 0) this.cheerIn = 0.05 + Math.random() * 0.35; }
  /** Its idle habit right now: tail wag (drake, unicorn), feather ruffle (phoenix) or jiggle (slime). */
  fidget() { this.fidgetT = 1; }

  /** Marks it as chosen: a gold ring on the ground and a little bounce. */
  select(on: boolean) {
    if (on && !this.ring) {
      this.ring = new THREE.Mesh(ringGeo, ringMat);
      this.ring.position.y = 0.04;
      this.ring.scale.setScalar(this.spec.radius * this.spec.size * 1.25);
      this.ring.userData.walker = this;
      this.group.add(this.ring);
    }
    if (this.ring) this.ring.visible = on;
    if (on && !this.sleeping) this.hop = Math.max(this.hop, 0.55);
  }

  /** Sends it to a point: it wakes, walks there (round plots, through the back gate if the point is behind the fence), then waits
   *  there and calls `onArrive`. `release` lets it wander again. */
  goTo(x: number, z: number, onArrive?: () => void) {
    this.sleeping = false; this.emote = ''; this.grazing = false;
    this.route(x, z);
    this.hold = true; this.onArrive = onArrive ?? null;
  }
  /** Back to normal wandering (walking back in through the gate first if it is outside the field). */
  release() {
    this.hold = false; this.onArrive = null; this.path.length = 0; this.rest = 0.4;
    const g = this.field.backGate;
    if (g && this.group.position.z < g[1]) this.path.push([g[0], g[1]], [g[0], g[1] + 1.2]);
  }
  /** Pops into the world at `from` (growing from nothing with a hop), then walks into the field. */
  emerge(from: THREE.Vector3) {
    this.group.position.set(from.x, 0, from.z);
    this.born = 0; this.hop = 1; this.sleeping = false;
    this.release();
  }
  private route(x: number, z: number) {
    const g = this.field.backGate;
    this.path.length = 0;
    if (g && (z < g[1]) !== (this.group.position.z < g[1])) this.path.push([g[0], g[1]]);
    this.path.push([x, z]);
  }

  private play(e: Emote, len: number) { this.emote = e; this.emoteT = 0; this.emoteLen = len; this.grazing = false; this.rest = Math.max(this.rest, len + 0.3); }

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
    const p = this.group.position, sp = this.spec;
    let moving = false;

    // night and morning: a sit-and-yawn before sleeping (the next time it rests), a stretch after waking when the sun is well up
    if (this.sleeping && life.night < 0.4) { this.sleeping = false; this.rest = 1 + Math.random() * 2; this.play('stretch', 1.3); }
    if (!this.sleeping && !this.emote && life.night > 0.65 && this.rest > 0 && !this.path.length && !this.hold) this.play('yawn', 1.9);
    if (this.emote && (this.emoteT += dt / this.emoteLen) >= 1) { if (this.emote === 'yawn') this.sleeping = true; this.emote = ''; }
    if (this.cheerIn > 0 && (this.cheerIn -= dt) <= 0 && !this.sleeping) this.hop = 1;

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

    if (this.path.length) { // sent somewhere: straight there, sliding along any plot in the way
      const g = this.path[0], dx = g[0] - p.x, dz = g[1] - p.z, d = Math.hypot(dx, dz);
      if (d < 0.25) {
        this.path.shift();
        if (!this.path.length) { if (this.hold) this.rest = Infinity; const cb = this.onArrive; this.onArrive = null; cb?.(); }
      } else {
        const step = Math.min(d, sp.speed * 1.5 * dt), nx = p.x + (dx / d) * step, nz = p.z + (dz / d) * step;
        if (!this.field.blocked(nx, nz)) { p.x = nx; p.z = nz; }
        else if (!this.field.blocked(nx, p.z) && Math.abs(dx) > 0.02) p.x += Math.sign(dx) * step;
        else if (!this.field.blocked(p.x, nz) && Math.abs(dz) > 0.02) p.z += Math.sign(dz) * step;
        else { p.x = nx; p.z = nz; }
        moving = true; this.walked += step;
        this.turnTo(Math.atan2(dx, dz), dt);
        this.printAcc += step;
        if (this.printAcc > 0.55) { this.printAcc = 0; life.fx.footprint(p.x, p.z, this.group.rotation.y); }
      }
    } else if (this.sleeping) { /* stays put */ }
    else if (this.rest > 0) {
      this.rest -= dt;
      if (t < this.lookUntil) this.turnTo(this.heading, dt);
      else for (const o of life.walkers) { // watching a neighbour
        if (o === this || o.sleeping || Math.hypot(o.group.position.x - p.x, o.group.position.z - p.z) >= 2.4) continue;
        this.turnTo(Math.atan2(o.group.position.x - p.x, o.group.position.z - p.z), dt);
        break;
      }
      if (!this.emote && !this.grazing && (this.fidgetIn -= dt) <= 0) { this.fidgetT = 1; this.fidgetIn = 3 + Math.random() * 6; }
      if (this.rest <= 0) this.pick();
    } else {
      const dx = this.tx - p.x, dz = this.tz - p.z, d = Math.hypot(dx, dz);
      if (d < 0.2) { this.rest = 1 + Math.random() * 3; this.grazing = !sp.hops && Math.random() < 0.55; }
      else {
        const step = Math.min(d, sp.speed * dt), nx = p.x + (dx / d) * step, nz = p.z + (dz / d) * step;
        if (this.field.blocked(nx, nz)) { this.pick(); } // ran into a plot: choose somewhere else
        else {
          p.x = nx; p.z = nz; moving = true; this.walked += step;
          this.turnTo(Math.atan2(dx, dz), dt);
          this.printAcc += step;
          if (this.printAcc > 0.55) { this.printAcc = 0; life.fx.footprint(p.x, p.z, this.group.rotation.y); }
        }
      }
    }

    // ---- pose: everything below only reads the state above ----
    this.amp += ((moving ? 1 : 0) - this.amp) * Math.min(1, 8 * dt);
    this.hop = Math.max(0, this.hop - dt / 0.5);
    this.fidgetT = Math.max(0, this.fidgetT - dt / 0.9);
    const amp = this.amp, ph = this.phase, asleep = this.sleeping;
    const w = this.walked * sp.gait + ph, s = Math.sin(w); // gait advances with distance, so feet never skate
    const e = this.emote ? Math.sin(this.emoteT * Math.PI) : 0; // rises and falls over the emote
    const stretch = this.emote === 'stretch' ? e : 0, yawn = this.emote === 'yawn' ? e : 0;
    const f = asleep ? 0 : this.fidgetT, breathe = Math.sin(t * 2 + ph);
    const snooze = asleep ? 0.8 + Math.sin(t * 1.5 + ph) * 0.022 : 1;

    let sx = 1, sy = snooze, sz = 1, y = Math.abs(s) * (sp.hops ? 0.22 : 0.06) * amp;
    if (sp.hops) { // slime: bounces along, breathes when idle, jiggles as its fidget
      const j = Math.sin(f * Math.PI * 4) * f * 0.12;
      sy += (asleep ? 0 : Math.cos(w) * 0.08 * amp + breathe * 0.03 * (1 - amp)) + j;
      sx = sz = 1 - Math.abs(s) * 0.05 * amp - j * 0.6;
    }
    sz += stretch * 0.16; sy += yawn * 0.07 - stretch * 0.1; sx += yawn * 0.05; // stretch: long and low. yawn: sits back and puffs up
    if (this.born < 1) this.born = Math.min(1, this.born + dt / 0.5);
    this.rig.scale.set(sx, sy, sz).multiplyScalar(sp.size * this.born);
    if (this.ring?.visible) this.ring.rotation.y = t * 1.5;
    this.rig.position.y = y + Math.sin(this.hop * Math.PI) * 0.8;
    this.rig.rotation.y = this.hop > 0 ? (1 - this.hop) * Math.PI * 2 : 0;
    // grazing: head down, nibbling
    this.graze += ((this.grazing && this.rest > 0 && !asleep ? 1 : 0) - this.graze) * Math.min(1, 6 * dt);
    this.torso.rotation.x = sp.hops ? 0 : this.graze * (0.42 + Math.sin(t * 7 + ph) * 0.06) + stretch * 0.22 - yawn * 0.3; // a slime has no hips to tilt on: it only squashes
    this.rig.rotation.z = s * amp * (this.bird ? 0.09 : 0.045) + (this.bird ? Math.sin(t * 38) * 0.05 * f : 0); // body roll (a waddle for birds), a shiver in a ruffle

    const four = this.legs.length === 4;
    for (let i = 0; i < this.legs.length; i++) {
      const front = i < 2;
      this.legs[i].rotation.x = s * 0.6 * amp * (i === 0 || i === 3 ? 1 : -1) + (four ? stretch * (front ? -0.55 : 0.4) : 0);
    }
    for (const wg of this.wings) {
      const idle = 0.12 + breathe * 0.05, flap = 0.25 + Math.sin(t * 9 + ph) * 0.35;
      wg.o.rotation.z = wg.side * (asleep ? 0.05 : idle + (flap - idle) * amp + Math.sin(t * (this.bird ? 30 : 20)) * (this.bird ? 0.45 : 0.15) * f + stretch * 0.5 + yawn * 0.35);
    }
    if (this.tail) {
      const wag = this.bird ? 0 : Math.sin(t * 16) * 0.55 * f;
      this.tail.rotation.y = asleep ? 0 : Math.sin(t * 2.2 + ph) * 0.14 * (1 - f) + s * 0.25 * amp + wag;
      this.tail.rotation.x = stretch * 0.3 + yawn * 0.35 + (this.bird ? Math.sin(t * 30) * 0.1 * f : 0); // lifts as the body leans back, so long plumes clear the ground
    }
    for (const ear of this.ears) ear.o.rotation.x = asleep ? -0.35 : Math.sin(t * 3 + ph + ear.side) * 0.07 + Math.sin(f * Math.PI * 3) * 0.35 * f - yawn * 0.4;
    if (asleep && (this.zT -= dt) <= 0) { this.zT = 2.6; life.fx.zzz(zAt.set(p.x, 1.5, p.z)); }
  }
}
