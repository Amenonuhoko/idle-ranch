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

// Locomotion limits. A creature always walks the way it faces (never sideways), turns at a capped rate, and eases its speed in and out.
const MAX_TURN = 2.6;          // rad/s: about 1.2 s for a full about-turn (the old turn could swing 18 rad/s on a reversal)
const ACCEL = 1.1, DECEL = 1.8; // m/s/s: walks off over about half a second, pulls up a little quicker
const CELL = 0.4, CLEAR = 0.32; // path grid size, and how far the body keeps from a plot, the pond or the tree

// Room for a body, cached per field on a 0.2 m grid: blocked() can be slow (main.ts tests every plot) and a path search asks it thousands
// of times. Every 3 s a 1 m lattice of blocked() is compared with the last one and the cache is dropped only if it changed (a plot was bought).
// ponytail: a 1 m lattice catches anything 1 m or bigger (plots are 3.5 m, the pond and tree trunk well over 1 m); a smaller new obstacle
// would be walked round by the exact check in hard() until something else changes. Give Field a version number if that ever matters.
interface RoomCache { at: number; epoch: number; x0: number; z0: number; w: number; h: number; val: Uint8Array; ep: Uint32Array; sig: Uint8Array }
const rooms = new WeakMap<Field, RoomCache>();
const RES = 0.2;
// Path searches started this frame, across all walkers: capped so a crowd that sets off at once cannot stall a frame.
let frameT = NaN, searches = 0;
const MAX_SEARCHES = 2;

// Path search buffers, shared by every walker (a search runs only when a walk starts, never per frame).
let gw = 0, gh = 0, gx0 = 0, gz0 = 0, stamp = 0;
let gCost = new Float32Array(0), fCost = new Float32Array(0), came = new Int32Array(0), seen = new Uint32Array(0), shut = new Uint32Array(0), okAt = new Uint32Array(0), okVal = new Uint8Array(0);
const heap: number[] = [];
function heapPush(i: number) {
  let k = heap.push(i) - 1;
  while (k > 0) { const up = (k - 1) >> 1; if (fCost[heap[up]] <= fCost[i]) break; heap[k] = heap[up]; k = up; }
  heap[k] = i;
}
function heapPop() {
  const top = heap[0], last = heap.pop()!;
  if (heap.length) {
    let k = 0;
    for (;;) {
      const l = 2 * k + 1, r = l + 1;
      let m = k, fm = fCost[last];
      if (l < heap.length && fCost[heap[l]] < fm) { m = l; fm = fCost[heap[l]]; }
      if (r < heap.length && fCost[heap[r]] < fm) m = r;
      if (m === k) break;
      heap[k] = heap[m]; k = m;
    }
    heap[k] = last;
  }
  return top;
}

/** One wandering creature: ambles to a spot nearby, rests (grazes, watches a neighbour, fidgets, or looks at a tap), repeats.
 *  It walks the way it faces, turns at a capped rate, eases in and out of a walk, finds a way round plots, the pond, the tree and
 *  the back fence, and gives way to other creatures.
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
  private path: [number, number][] = []; private hold = false; private onArrive: (() => void) | null = null; // waypoints; held where it was sent (goTo)
  private trip = false; // sent somewhere (or walking back in): may use the back gate, walks a bit quicker, no dawdling
  private v = 0; private yawRate = 0; private pace = 1; // forward speed, turn speed, and this walk's pace (each walk differs a little)
  private waited = 0; // seconds it has been held up by someone in its way
  private braked = 0; // seconds it has been pulled up at an obstacle edge
  private seenEpoch = 0; // the field as it was when it planned (a plot bought since then may sit on its target)
  private fleeing = false; // walking off a plot bought under it: squeezes past anyone in the way rather than waiting
  private escapeIn = Math.random() * 0.5; // next check that it is not standing on a plot (twice a second, staggered)
  private dodge = 0; // which way it is stepping round someone in its way (-1 or 1), kept until they are passed so it does not dither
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
    this.trip = true; this.hold = true; this.onArrive = onArrive ?? null;
    if (!this.route(x, z)) this.path.push([x, z]);
  }
  /** Back to normal wandering (walking back in through the gate first if it is outside the field). */
  release() {
    this.hold = false; this.onArrive = null; this.path.length = 0; this.rest = 0.4;
    const g = this.field.backGate, p = this.group.position;
    this.trip = p.z < this.field.minZ;
    if (this.trip && g && !this.route(g[0], g[1] + 1.4)) this.path.push([g[0], g[1]], [g[0], g[1] + 1.4]);
  }
  /** Pops into the world at `from` (growing from nothing with a hop), then walks into the field. */
  emerge(from: THREE.Vector3) {
    this.group.position.set(from.x, 0, from.z);
    this.born = 0; this.hop = 1; this.sleeping = false;
    this.release();
  }
  /** Room for the body at (x, z): inside the field, clear of plots, the pond and the tree by CLEAR; behind the back fence only on a
   *  trip, and across the fence line only at its gate. */
  private free(x: number, z: number) {
    const f = this.field, g = f.backGate;
    if (x < f.minX || x > f.maxX || z > f.maxZ) return false;
    if (z < f.minZ) {
      if (!this.trip || !g || z < g[1] - 4) return false;
      if (Math.abs(z - g[1]) < 0.3 && Math.abs(x - g[0]) > 0.7) return false;
    }
    return this.room(x, z);
  }
  private room(x: number, z: number) {
    const f = this.field, bare = (x: number, z: number) => !f.blocked(x, z) && !f.blocked(x + CLEAR, z) && !f.blocked(x - CLEAR, z) && !f.blocked(x, z + CLEAR) && !f.blocked(x, z - CLEAR);
    let c = rooms.get(f);
    if (!c) {
      const z0 = Math.min(f.minZ, (f.backGate ? f.backGate[1] : f.minZ) - 4.5), w = Math.ceil((f.maxX - f.minX) / RES) + 1, h = Math.ceil((f.maxZ - z0) / RES) + 1;
      c = { at: 0, epoch: 1, x0: f.minX, z0, w, h, val: new Uint8Array(w * h), ep: new Uint32Array(w * h), sig: new Uint8Array(0) };
      rooms.set(f, c);
    }
    const i = Math.round((x - c.x0) / RES), j = Math.round((z - c.z0) / RES);
    if (i < 0 || j < 0 || i >= c.w || j >= c.h) return bare(x, z);
    const k = j * c.w + i;
    if (c.ep[k] !== c.epoch) { c.ep[k] = c.epoch; c.val[k] = bare(c.x0 + i * RES, c.z0 + j * RES) ? 1 : 0; }
    return c.val[k] === 1;
  }
  /** A real obstacle (not just the planning margin): a plot, the pond, the tree, the edge of the field, or the back fence away from its gate.
   *  Walking stops only for these, so brushing the margin on a bend does not make it brake. */
  private hard(x: number, z: number) {
    const f = this.field, g = f.backGate;
    if (f.blocked(x, z) || x < f.minX - 0.2 || x > f.maxX + 0.2 || z > f.maxZ + 0.2) return true;
    if (!this.trip) return z < f.minZ - 0.2;
    return !!g && Math.abs(z - g[1]) < 0.15 && Math.abs(x - g[0]) > 0.8;
  }
  /** A straight walk from a to b has room all the way. A start in the margin (a plot was just bought next to it) is let off until the
   *  line reaches open ground, but may not cut into the obstacle itself; only a start inside one (bought under it) may walk through it. */
  private clear(ax: number, az: number, bx: number, bz: number) {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2));
    let tight = !this.free(ax, az), inside = tight && this.field.blocked(ax, az);
    for (let i = 1; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
      if (this.free(x, z)) { tight = inside = false; continue; }
      if (!tight) return false;
      const b = this.field.blocked(x, z);
      if (b && !inside) return false;
      if (!b) inside = false;
    }
    return !tight;
  }
  /** Plans a way to (x, z): straight if there is room, otherwise A* on a 0.4 m grid with the corners pulled tight.
   *  Fills `path` and returns true, or returns false (and leaves `path` empty) if there is no way. */
  private route(x: number, z: number) {
    const f = this.field, p = this.group.position, g = f.backGate;
    this.path.length = 0;
    if (this.clear(p.x, p.z, x, z)) { this.path.push([x, z]); return true; }
    searches++;
    gx0 = f.minX; gz0 = Math.min(f.minZ, z - 1, g && this.trip ? g[1] - 4 : f.minZ);
    gw = Math.ceil((f.maxX - gx0) / CELL) + 1; gh = Math.ceil((f.maxZ - gz0) / CELL) + 1;
    const n = gw * gh;
    if (gCost.length < n) {
      gCost = new Float32Array(n); fCost = new Float32Array(n); came = new Int32Array(n);
      seen = new Uint32Array(n); shut = new Uint32Array(n); okAt = new Uint32Array(n); okVal = new Uint8Array(n);
    }
    stamp++;
    const ci = (v: number, lo: number, m: number) => Math.min(m - 1, Math.max(0, Math.round((v - lo) / CELL)));
    const start = ci(p.z, gz0, gh) * gw + ci(p.x, gx0, gw), end = ci(z, gz0, gh) * gw + ci(x, gx0, gw);
    const ok = (i: number) => {
      if (i === start || i === end) return true;
      if (okAt[i] !== stamp) { okAt[i] = stamp; okVal[i] = this.free(gx0 + (i % gw) * CELL, gz0 + Math.floor(i / gw) * CELL) ? 1 : 0; }
      return okVal[i] === 1;
    };
    const ex = end % gw, ez = Math.floor(end / gw);
    const h = (i: number) => { const dx = Math.abs((i % gw) - ex), dz = Math.abs(Math.floor(i / gw) - ez); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    heap.length = 0;
    gCost[start] = 0; fCost[start] = h(start); seen[start] = stamp; came[start] = -1; heapPush(start);
    let found = false, budget = this.trip ? Infinity : 700; // an amble that needs a long detour is not worth it: give up and pick another spot
    while (heap.length && budget-- > 0) {
      const c = heapPop();
      if (shut[c] === stamp) continue;
      shut[c] = stamp;
      if (c === end) { found = true; break; }
      const cx = c % gw, cz = Math.floor(c / gw);
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        const nx = cx + dx, nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= gw || nz >= gh) continue;
        const i = nz * gw + nx;
        if (shut[i] === stamp || !ok(i)) continue;
        if (dx && dz && (!ok(cz * gw + nx) || !ok(nz * gw + cx))) continue; // no cutting a corner
        const gc = gCost[c] + (dx && dz ? 1.414 : 1);
        if (seen[i] === stamp && gc >= gCost[i]) continue;
        seen[i] = stamp; gCost[i] = gc; fCost[i] = gc + h(i); came[i] = c; heapPush(i);
      }
    }
    if (!found) return false;
    const cells: [number, number][] = [];
    for (let c = came[end]; c !== -1 && c !== start; c = came[c]) cells.push([gx0 + (c % gw) * CELL, gz0 + Math.floor(c / gw) * CELL]);
    cells.reverse(); cells.push([x, z]);
    // pull the corners tight: from each waypoint, go straight to the furthest one that has room in a straight line
    let ax = p.x, az = p.z;
    for (let i = 0; i < cells.length;) {
      let j = i;
      while (j + 1 < cells.length && this.clear(ax, az, cells[j + 1][0], cells[j + 1][1])) j++;
      this.path.push(cells[j]); ax = cells[j][0]; az = cells[j][1]; i = j + 1;
    }
    return true;
  }
  /** Picks the next amble: somewhere 1.8 to 5.5 m away, mostly ahead (big turns are rarer), with room to stand and not on top of
   *  another creature or where one is heading. Straight if it can, else round whatever is in the way; waits a moment if boxed in. */
  private wander(life: Life) {
    const p = this.group.position, f = this.field;
    for (let i = 0; i < 18; i++) {
      const wide = i >= 10;
      const a = this.group.rotation.y + (Math.random() - 0.5) * (wide ? 6.28 : 2.4), r = 1.8 + Math.random() * (wide ? 6 : 3.7);
      const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      if (x < f.minX + 0.3 || x > f.maxX - 0.3 || z < f.minZ + 0.3 || z > f.maxZ - 0.3 || !this.free(x, z)) continue;
      if (this.crowded(x, z, life)) continue;
      if (this.clear(p.x, p.z, x, z)) { this.path.length = 0; this.path.push([x, z]); }
      else if (i < 6 || searches >= MAX_SEARCHES || !this.route(x, z)) continue;
      this.tx = x; this.tz = z; this.pace = 0.85 + Math.random() * 0.3;
      return;
    }
    this.rest = 0.4 + Math.random() * 0.8; // boxed in (or the frame's path searches are used up): look about, then try again
  }
  /** Asked to let someone past who is heading `way`: a wandering creature (resting or ambling) takes a couple of steps to one side,
   *  whichever has room. One that is itself sent somewhere, or asleep, stays put. */
  makeWay(way: number) {
    if (this.hold || this.trip || this.sleeping || this.fleeing) return;
    const p = this.group.position;
    for (const k of [1, -1]) {
      const a = way + k * Math.PI / 2, x = p.x + Math.sin(a) * 1.1, z = p.z + Math.cos(a) * 1.1;
      if (this.free(x, z) && this.clear(p.x, p.z, x, z)) { this.emote = ''; this.grazing = false; this.rest = 0; this.path.length = 0; this.path.push([x, z]); this.pace = 1; return; }
    }
  }
  /** Someone stands at (x, z), or is on their way there. */
  private crowded(x: number, z: number, life: Life) {
    const me = this.spec.radius * this.spec.size;
    for (const o of life.walkers) {
      if (o === this) continue;
      const room = me + o.spec.radius * o.spec.size + 0.35, op = o.group.position, ot = o.path.length ? o.path[o.path.length - 1] : null;
      if (Math.hypot(op.x - x, op.z - z) < room || (ot && Math.hypot(ot[0] - x, ot[1] - z) < room)) return true;
    }
    return false;
  }
  /** Standing on something it cannot be on (a plot was just bought under it): wake up and walk to the nearest open ground. */
  private escape(life: Life) {
    const p = this.group.position;
    for (let r = 0.6; r <= 7; r += 0.5) for (let k = 0; k < 16; k++) { // a block of plots can be 5 m to its edge
      const a = this.group.rotation.y + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 8), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      if (!this.free(x, z) || this.crowded(x, z, life) || !this.clear(p.x, p.z, x, z)) continue;
      this.sleeping = false; this.emote = ''; this.grazing = false; this.rest = 0;
      this.path.length = 0; this.path.push([x, z]); this.pace = 1.4; this.fleeing = true;
      return;
    }
  }
  /** Reached the end of its path: a sent creature waits there (and says so), a wanderer rests, grazes or looks about. */
  private arrive() {
    this.path.length = 0; this.fleeing = false;
    if (this.hold) { this.rest = Infinity; const cb = this.onArrive; this.onArrive = null; cb?.(); return; }
    if (this.trip) { this.trip = false; this.rest = 0.6 + Math.random(); return; }
    this.rest = 0.8 + Math.random() * 2; // the owner picked "livelier": about half the daytime walking (more on an open farm, less on a full one)
    this.grazing = !this.spec.hops && Math.random() < 0.4;
  }

  private play(e: Emote, len: number) { this.emote = e; this.emoteT = 0; this.emoteLen = len; this.grazing = false; this.rest = Math.max(this.rest, len + 0.3); }

  private place() {
    for (let i = 0; i < 30; i++) {
      const x = this.field.minX + Math.random() * (this.field.maxX - this.field.minX), z = this.field.minZ + Math.random() * (this.field.maxZ - this.field.minZ);
      if (this.free(x, z) || (i > 20 && !this.field.blocked(x, z))) { this.group.position.set(x, 0, z); return; }
    }
    this.group.position.set(this.field.maxX, 0, this.field.maxZ);
  }

  update(dt: number, t: number, life: Life) {
    const p = this.group.position, sp = this.spec;
    if (t !== frameT) { frameT = t; searches = 0; }
    const cache = rooms.get(this.field);
    if (cache && Math.abs(t - cache.at) > 3) {
      cache.at = t;
      const f = this.field, nx = Math.ceil(f.maxX - f.minX) + 1, nz = Math.ceil(f.maxZ - f.minZ) + 1;
      if (cache.sig.length !== nx * nz) cache.sig = new Uint8Array(nx * nz);
      let changed = false;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const b = f.blocked(f.minX + i, f.minZ + j) ? 1 : 0;
        if (cache.sig[j * nx + i] !== b) { cache.sig[j * nx + i] = b; changed = true; }
      }
      if (changed) cache.epoch++;
    }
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

    if (!this.hold && !this.trip && !this.path.length && (this.escapeIn -= dt) <= 0) {
      this.escapeIn = 0.5;
      if (this.hard(p.x, p.z)) {
        if (this.room(p.x, p.z) && cache) cache.epoch++; // the room cache has not seen the new plot yet: drop it now
        this.escape(life);
      }
    }

    if (cache && cache.epoch !== this.seenEpoch) { // the field changed: is the spot it is heading for now under a plot?
      this.seenEpoch = cache.epoch;
      const end = this.path[this.path.length - 1];
      if (end && !this.fleeing && !this.free(end[0], end[1])) {
        if (this.hold || this.trip) { if (!this.route(end[0], end[1])) { this.path.length = 0; this.path.push(end); } }
        else { this.path.length = 0; this.rest = 0.4 + Math.random() * 0.6; }
      }
    }

    // ---- where it wants to face and how fast it wants to go; the steering below turns that into motion ----
    const yaw = this.group.rotation.y, me = sp.radius * sp.size;
    let want = yaw, vT = 0;
    if (this.sleeping) { /* stays put */ }
    else if (this.path.length) {
      const g = this.path[0], dx = g[0] - p.x, dz = g[1] - p.z, d = Math.hypot(dx, dz), last = this.path.length === 1;
      if (d < (last ? 0.22 : 0.45)) { this.path.shift(); if (!this.path.length) this.arrive(); }
      else {
        const way = Math.atan2(dx, dz);
        want = way + (this.trip ? 0 : Math.sin(t * 0.8 + this.phase) * 0.12); // a lazy meander while ambling
        vT = sp.speed * (this.trip ? 1.35 : this.pace) * (last ? Math.min(1, Math.max(0.3, d / 0.9)) : 1); // slows as it arrives
        let inWay = false, slow = 1, blocker: Walker | null = null, near = Infinity;
        for (const o of life.walkers) { // give way: step round anyone in its way, slow down when close, stop short of one on its spot
          if (o === this) continue;
          const ox = o.group.position.x - p.x, oz = o.group.position.z - p.z, od = Math.hypot(ox, oz);
          if (od > 1.8 || od < 1e-4) continue;
          const ang = wrap(Math.atan2(ox, oz) - way), room = od - me - o.spec.radius * o.spec.size;
          if (last && !this.trip && Math.hypot(o.group.position.x - g[0], o.group.position.z - g[1]) < me + o.spec.radius * o.spec.size + 0.15 && d < 1.6) { this.arrive(); vT = 0; break; }
          if (Math.abs(ang) > 1.1) continue; // beside or behind the way it is going: not in the way
          inWay = true;
          if (Math.abs(ang) < 0.6 && od < near) { near = od; blocker = o; }
          if (!this.dodge) { // step round on the side away from them, unless that side is a plot edge or a fence: then the other side
            const side = ang >= 0 ? -1 : 1, look = (k: number) => this.free(p.x + Math.sin(way + k * 0.7) * 0.6, p.z + Math.cos(way + k * 0.7) * 0.6);
            this.dodge = look(side) ? side : look(-side) ? -side : 0;
          }
          want += this.dodge * (1 - od / 1.8) * 0.9;
          // right in the way: slow to a stop before touching; off to one side: only ease off a little
          slow = Math.min(slow, Math.abs(ang) < 0.6 ? Math.max(0, Math.min(1, room / 0.9)) : Math.max(0.5, Math.min(1, 0.5 + room / 0.9)));
        }
        if (!inWay) this.dodge = 0;
        vT *= this.fleeing ? Math.max(slow, 0.35) : slow;
        this.waited = slow < 0.25 ? this.waited + dt : 0;
        if (this.waited > 1.5 && !this.trip && !this.fleeing) { this.waited = 0; this.arrive(); vT = 0; } // someone will not budge: stop here and rest instead
        else if (this.trip && this.waited > 0.6 && blocker) { this.waited = 0; blocker.makeWay(way); } // sent somewhere: the one in the way steps aside
      }
    } else if (this.rest > 0) {
      this.rest -= dt;
      if (!this.hold && !this.emote && this.rest < Infinity) for (const o of life.walkers) { // standing on top of another: one of the two shuffles aside
        if (o === this || o.path.length || o.phase < this.phase) continue;
        const ox = p.x - o.group.position.x, oz = p.z - o.group.position.z, od = Math.hypot(ox, oz) || 1e-3;
        if (od > me + o.spec.radius * o.spec.size - 0.1) continue;
        const step = me + o.spec.radius * o.spec.size + 0.3 - od, away = Math.atan2(ox, oz);
        for (const k of [0, 0.8, -0.8, 1.6, -1.6]) { // straight away from them, or angled off if a fence or plot is that way
          const x = p.x + Math.sin(away + k) * step, z = p.z + Math.cos(away + k) * step;
          if (this.free(x, z) && this.clear(p.x, p.z, x, z)) { this.path.length = 0; this.path.push([x, z]); this.pace = 0.6; this.grazing = false; this.rest = 0; break; }
        }
        break;
      }
      if (t < this.lookUntil) want = this.heading;
      else for (const o of life.walkers) { // watching a neighbour
        if (o === this || o.sleeping || Math.hypot(o.group.position.x - p.x, o.group.position.z - p.z) >= 2.4) continue;
        want = Math.atan2(o.group.position.x - p.x, o.group.position.z - p.z);
        break;
      }
      if (!this.emote && !this.grazing && (this.fidgetIn -= dt) <= 0) { this.fidgetT = 1; this.fidgetIn = 3 + Math.random() * 6; }
      if (this.rest <= 0) { this.grazing = false; this.wander(life); }
    } else this.wander(life);

    // ---- steering: turn at a capped rate, only walk when roughly facing the way, ease the speed, move along the facing ----
    const err = wrap(want - yaw);
    this.yawRate += (Math.max(-MAX_TURN, Math.min(MAX_TURN, err * 3.5)) - this.yawRate) * Math.min(1, 8 * dt);
    this.group.rotation.y = wrap(yaw + this.yawRate * dt);
    if (vT > 0) vT *= Math.max(0, Math.cos(err)) ** 2; // facing away: turn on the spot first, then walk off
    this.v += Math.max(-DECEL * dt, Math.min(ACCEL * dt, vT - this.v));
    if (this.v > 1e-3) {
      const ry = this.group.rotation.y, step = this.v * dt, inside = this.hard(p.x, p.z); // (inside one, say a plot just bought under it: let it walk out)
      let nx = p.x + Math.sin(ry) * step, nz = p.z + Math.cos(ry) * step;
      let grazed = false;
      if (!inside && this.hard(nx, nz)) { // grazing a corner: slide along the edge for this step (a centimetre, not visible)
        grazed = true;
        if (!this.hard(nx, p.z)) nz = p.z; else if (!this.hard(p.x, nz)) nx = p.x;
      }
      if (!inside && this.hard(nx, nz)) {
        this.v = Math.max(0, this.v - 4 * DECEL * dt); // about to clip a plot corner: pull up and find another way
        const end = this.path[this.path.length - 1];
        if ((this.braked += dt) > 1.5 && !this.hold && !this.trip) { this.braked = 0; this.arrive(); } // still no way after 1.5 s: rest, then try elsewhere
        else if (end && !this.route(end[0], end[1])) { this.path.length = 0; if (this.hold || this.trip) this.path.push(end); else this.rest = 0.5; }
      } else {
        p.x = nx; p.z = nz; moving = true; this.walked += step;
        this.braked = grazed ? this.braked + dt : 0; // sliding along an edge is not progress: after 1.5 s of it, it gives up as if stopped
        if (this.braked > 1.5 && !this.hold && !this.trip) { this.braked = 0; this.arrive(); }
        this.printAcc += step;
        if (this.printAcc > 0.55) { this.printAcc = 0; life.fx.footprint(p.x, p.z, ry); }
      }
    }
    this.walked += Math.abs(this.yawRate) * dt * 0.25; // the feet step round when it turns on the spot

    // ---- pose: everything below only reads the state above ----
    const stride = Math.min(1, this.v / (sp.speed * 0.8) + (Math.abs(this.yawRate) / MAX_TURN) * 0.5);
    this.amp += ((moving || Math.abs(this.yawRate) > 0.05 ? stride : 0) - this.amp) * Math.min(1, 8 * dt);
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
