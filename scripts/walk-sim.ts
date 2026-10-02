// Headless motion check for creature walking (src/scene/walker.ts): runs a field of walkers for a long stretch of game time (a day and a
// night every 10 min, a tap every 20 s, a trip through the back gate every 90 s) and counts what looks unnatural on screen.
// node scripts/walk-sim.ts [minutes=30] [--plots 8] [--count 12] [--seed 7] [--grow] [--day] [--no-trips] [--why] [--strict] [--root <checkout>]
// --grow buys plots under the creatures as it runs; --why prints each stuck / trapped / long-overlap moment with the creature's state;
// --strict exits 1 when a limit is broken; --root measures another checkout (the old walker) for a before/after.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';

const argv = process.argv.slice(2);
const opt = (k: string, d: string) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const minutes = Number(argv.find((a) => /^\d+(\.\d+)?$/.test(a)) ?? 30);
const root = resolve(opt('--root', join(import.meta.dirname, '..')));
let seed = Number(opt('--seed', '7'));
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// the scene modules read these at import (fx.ts draws a glow sprite on a canvas): a do-nothing stand-in is enough, nothing is drawn
const noop: any = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop, set: () => true });
Object.assign(globalThis, { location: new URL('http://localhost/'), localStorage: { getItem: () => null, setItem() {} }, document: { createElement: () => ({ width: 1, height: 1, getContext: () => noop }) } });
const vite = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { Walker } = await vite.ssrLoadModule('/src/scene/walker.ts');
const { onPlot } = await vite.ssrLoadModule('/src/scene/plants.ts');
const { POND, TREE } = await vite.ssrLoadModule('/src/scene/env.ts');
const { FIELD } = await vite.ssrLoadModule('/src/scene/world.ts');
const { specOf } = await vite.ssrLoadModule('/src/scene/creatures.ts');
const kinds: string[] = JSON.parse(readFileSync(join(root, 'src/content/creatures.json'), 'utf8')).map((c: { id: string }) => c.id).filter((k: string) => { try { specOf(k); return true; } catch { return false; } });

const plots = Number(opt('--plots', '8')), creatures = Number(opt('--count', '12'));
let plotsNow = argv.includes('--grow') ? 1 : plots; // --grow buys a plot every 2 minutes, under whoever is standing there
const field = { ...FIELD, blocked: (x: number, z: number) => onPlot(plotsNow, x, z) || Math.hypot((x - POND.x) / (POND.rx + 0.5), (z - POND.z) / (POND.rz + 0.5)) < 1 || Math.hypot(x - TREE.x, z - TREE.z) < 0.9 };
const walkers: any[] = Array.from({ length: creatures }, (_, i) => new Walker(kinds[i % kinds.length], field));
const life = { night: 0, walkers, attention: null as null | { x: number; z: number; at: number }, fx: { footprint() {}, zzz() {} } };

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const count: Record<string, number> = { slide: 0, jerk: 0, snapTurn: 0, zigzag: 0, stuck: 0, inPlot: 0, overlap: 0, overlapStill: 0, trapped: 0, onTile: 0, tileTrapped: 0, outside: 0, skate: 0 };
const st = walkers.map((w) => ({ x: w.group.position.x, z: w.group.position.z, yaw: w.group.rotation.y, v: 0, dirs: [] as number[], hist: [] as [number, number][], jerkOn: false, zigOn: false, stuckOn: false, slideOn: false, snapOn: false, wantT: 0 }));
const dt = 1 / 60, frames = Math.round(minutes * 60 / dt);
const pairT: number[] = [], pairSaid: boolean[] = [];
let sent: any = null, sentAt = 0, movingFrames = 0, cpu = 0, worst = 0, slow1 = 0, slow2 = 0;
const gate = FIELD.backGate as [number, number];
const edge = (k: string, on: boolean, s: any, flag: string) => { if (on && !s[flag]) count[k]++; s[flag] = on; };   // count events, not frames
const why = argv.includes('--why'), say = (tag: string, t: number, w: any) => why && console.log(tag, 't', t.toFixed(1), w.kind, 'at', w.group.position.x.toFixed(2), w.group.position.z.toFixed(2), 'path', JSON.stringify(w.path?.map((q: number[]) => q.map((v) => +v.toFixed(2)))), 'v', w.v?.toFixed(2), 'rest', w.rest?.toFixed(1), 'sleep', w.sleeping, 'emote', w.emote, 'hold', w.hold, 'trip', w.trip);

for (let f = 0, t = 0; f < frames; f++, t += dt) {
  if (plotsNow < plots && f % Math.round(120 / dt) === 0 && f > 0) plotsNow++;
  life.night = argv.includes('--day') ? 0 : 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 600); // a day and a night every 10 minutes (--day: always day)
  if (f % Math.round(20 / dt) === 0) life.attention = { x: FIELD.minX + Math.random() * (FIELD.maxX - FIELD.minX), z: FIELD.minZ + Math.random() * (FIELD.maxZ - FIELD.minZ), at: t };
  if (!argv.includes('--no-trips') && !sent && f % Math.round(90 / dt) === Math.round(45 / dt)) { sent = walkers[Math.floor(Math.random() * walkers.length)]; sent.goTo(gate[0], gate[1] - 1.6, () => { sentAt = t; }); sentAt = 0; }
  if (sent && sentAt && t - sentAt > 3) { sent.release(); sent = null; }
  const c0 = performance.now();
  for (const w of walkers) w.update(dt, t, life);
  const ms = performance.now() - c0; cpu += ms; if (f > 60) { worst = Math.max(worst, ms); if (ms > 1) slow1++; if (ms > 2) slow2++; }
  walkers.forEach((w, i) => {
    const s = st[i], p = w.group.position, yaw = w.group.rotation.y, dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), v = d / dt;
    const away = w.trip ?? (w.path?.length || w.hold);   // sent somewhere (it may leave the field through the gate); the old walker had no trip flag
    if (v > 0.05) {
      movingFrames++;
      const dir = Math.atan2(dx, dz);
      const sl = s.slideOn;
      edge('slide', Math.abs(wrap(dir - yaw)) > 0.6, s, 'slideOn');                       // moving more than 35 degrees off where it faces
      if (s.slideOn && !sl && count.slide <= 8) { say('slide:', t, w); why && console.log('   off by', wrap(dir - yaw).toFixed(2), 'v', v.toFixed(2), 'inside', w.hard(s.x, s.z), 'onTile', onPlot(plotsNow, p.x, p.z, 0), 'flee', w.fleeing, 'plots', plotsNow); }
      s.dirs.push(dir); if (s.dirs.length > 24) s.dirs.shift();
      edge('zigzag', s.dirs.length === 24 && Math.abs(wrap(dir - s.dirs[0])) > 1.75, s, 'zigOn'); // reversed (100+ degrees) inside 0.4 s
    } else { s.dirs.length = 0; s.slideOn = false; s.zigOn = false; }
    edge('jerk', Math.abs(v - s.v) / dt > 6, s, 'jerkOn');                                 // speed changed faster than 6 m/s/s: a pop start or a dead stop
    edge('snapTurn', Math.abs(wrap(yaw - s.yaw)) / dt > 6 && w.hop <= 0, s, 'snapOn');       // facing swung faster than 6 rad/s (not the hop spin)
    if (!away && onPlot(plotsNow, p.x, p.z, 0)) { count.onTile++; s.tileT = (s.tileT ?? 0) + dt; if (s.tileT > 6 && !s.tileOn && (!w.path?.length || Math.hypot(p.x - s.hist[0][0], p.z - s.hist[0][1]) < 0.3)) { count.tileTrapped++; s.tileOn = true; say('stuck on a plot tile (6 s, not walking off):', t, w); } } else { s.tileT = 0; s.tileOn = false; }
    if (!away && field.blocked(p.x, p.z)) { count.inPlot++; s.inT = (s.inT ?? 0) + dt; if (s.inT > 6 && !s.trappedOn) { count.trapped++; s.trappedOn = true; } } else { s.inT = 0; s.trappedOn = false; }
    if (!away && (p.x < FIELD.minX - 0.4 || p.x > FIELD.maxX + 0.4 || p.z < FIELD.minZ - 0.4 || p.z > FIELD.maxZ + 0.4)) count.outside++;
    const amp = w.amp ?? 0, cruise = w.spec?.speed ?? 0.8;
    if ((v > 0.35 * cruise && amp < 0.2) || (v < 0.02 && amp > 0.6)) count.skate++;          // legs not matching the ground speed (frames)
    s.hist.push([p.x, p.z]); if (s.hist.length > 180) s.hist.shift();
    const wantsToGo = !w.sleeping && !w.emote && (w.rest ?? 0) <= 0 && !(w.hold && !w.path?.length);
    const h0 = s.hist[0];
    s.wantT = wantsToGo ? (s.wantT ?? 0) + dt : 0;
    const was = s.stuckOn;
    edge('stuck', s.wantT > 3 && Math.hypot(p.x - h0[0], p.z - h0[1]) < 0.1, s, 'stuckOn'); // has meant to walk for 3 s and moved < 10 cm
    if (s.stuckOn && !was) say('stuck:', t, w);
    s.x = p.x; s.z = p.z; s.yaw = yaw; s.v = v;
  });
  for (let i = 0; i < walkers.length; i++) for (let j = i + 1; j < walkers.length; j++) {
    const a = walkers[i], b = walkers[j], ra = a.spec.radius * a.spec.size, rb = b.spec.radius * b.spec.size;
    const key = i * 64 + j;
    if (Math.hypot(a.group.position.x - b.group.position.x, a.group.position.z - b.group.position.z) < 0.6 * (ra + rb)) {
      count.overlap++; if (st[i].v < 0.05 && st[j].v < 0.05 && !(a.sleeping && b.sleeping)) count.overlapStill++; // a pile of sleepers is fine
      pairT[key] = (pairT[key] ?? 0) + dt;
      if (pairT[key] > 20 && !pairSaid[key]) { pairSaid[key] = true; say('overlapping 20 s:', t, a); say('            with:', t, b); }
    } else { pairT[key] = 0; pairSaid[key] = false; }
  }
}
await vite.close();

const hours = (walkers.length * minutes) / 60, per = (k: string) => (count[k] / hours).toFixed(1);
console.log(`walk-sim ${root.split(/[\/]/).slice(-3).join('/')}: ${walkers.length} creatures, ${plots} plots, seed ${opt('--seed', '7')}, ${minutes} min, moving ${(100 * movingFrames / (walkers.length * frames)).toFixed(0)}% of the time; update cost ${((1000 * cpu) / frames).toFixed(0)} us/frame for all, worst frame ${worst.toFixed(2)} ms, frames over 1 ms: ${slow1}, over 2 ms: ${slow2} (of ${frames})`);
console.log('per creature-hour (events):  slide ' + per('slide') + '  jerk ' + per('jerk') + '  snapTurn ' + per('snapTurn') + '  zigzag ' + per('zigzag') + '  stuck ' + per('stuck'));
console.log('frames per creature-hour:     onTile ' + per('onTile') + ' (stuck on a tile 6 s: ' + count.tileTrapped + ')  inPlot+margin ' + per('inPlot') + ' (over 6 s: ' + count.trapped + ')' + '  outside ' + per('outside') + '  overlap(pairs) ' + per('overlap') + ' (both standing, awake ' + per('overlapStill') + ')' + '  skate ' + per('skate'));
if (argv.includes('--strict')) { // limits: under 2 events per creature-hour, never 6 s on a plot tile or off the field, little standing overlap
  const limit: Record<string, number> = { slide: 2, jerk: 2, snapTurn: 2, zigzag: 2, stuck: 2, outside: 0, overlapStill: 1000 };
  const bad = Object.keys(limit).filter((k) => count[k] / hours > limit[k]).concat(count.tileTrapped ? ['tileTrapped'] : []);
  if (bad.length) { console.log('FAIL: ' + bad.join(', ')); process.exit(1); }
  console.log('OK');
}
