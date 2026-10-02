import * as THREE from 'three';
import creaturesJson from '../content/creatures.json';
import { face, merge, part } from './toon.ts';

/** One row of src/content/creatures.json, as far as the 3D scene cares. `builder` picks the species shape in SPECS; `palette` swaps
 *  colours (species hex to this creature's hex), `shape` scales features (1 = the species default), `size` scales the whole creature,
 *  `model` names its .glb when that is not `<id>.glb`. */
export interface Creature {
  id: string; name: string; builder: string; rarity: number;
  palette?: Record<string, string>; shape?: { horn?: number; wing?: number; tail?: number }; size?: number; model?: string;
}
export const CREATURES = creaturesJson as Creature[];
export const creatureOf = (id: string) => CREATURES.find((c) => c.id === id);

type V3 = [number, number, number];
/** A part that moves on its own. The name says how: leg_fl/fr/bl/br (or leg_l/r), wing_l/r, tail, ear_l/r. `pos` is the joint. */
interface Limb { name: string; pos: V3; geo: THREE.BufferGeometry }
/** `hip` is the height the body tilts about when it grazes, yawns or stretches, so the feet stay on the ground. */
export interface Spec { body: THREE.BufferGeometry; limbs: Limb[]; speed: number; gait: number; hops?: boolean; radius: number; hip: number; size: number }
/** What a species builder is given: `c` recolours a species hex for this creature, the numbers scale its features. */
interface Look { c: (hex: string) => string; horn: number; wing: number; tail: number }

// ---- shared pieces. Every colour goes through k.c() so a variant's palette reaches it; only species colours are used. ----
const INK = '#4a3b2d';
const ring = <T>(n: number, r: number, f: (x: number, z: number, i: number) => T, turn = 0) =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + turn; return f(Math.cos(a) * r, Math.sin(a) * r, i); });
/** A leg: a post from the joint down, with a hoof (a wider band at the bottom) or a toe pad (a soft bump in front). */
const leg = (name: string, x: number, y: number, z: number, len: number, r: number, color: string, hoof?: string, pad?: string): Limb => ({
  name, pos: [x, y, z],
  geo: merge([
    part('cyl', color, [0, -len / 2, 0], [r, len, r]),
    ...(hoof ? [part('cyl', hoof, [0, -len + 0.035, 0], [r * 1.15, 0.07, r * 1.15])] : []),
    ...(pad ? [part('oct', pad, [0, -len + 0.035, r * 0.9], [r * 1.25, 0.035, r * 1.3])] : []),
  ]),
});
/** A tail hangs off its joint toward -Z; `len` stretches it. */
const tail = (pos: V3, len: number, parts: THREE.BufferGeometry[]): Limb => ({ name: 'tail', pos, geo: merge(parts).scale(1, 1, len) });
const dir = (rx: number, rz: number, len: number): V3 => new THREE.Vector3(0, len, 0).applyEuler(new THREE.Euler(rx, 0, rz)).toArray() as V3;
/** A flat pointed feather starting at `at`, pointing along the direction given by rotations rx then rz. */
const feather = (color: string, at: V3, rx: number, rz: number, len: number, w = 0.07): THREE.BufferGeometry => {
  const c = dir(rx, rz, len / 2);
  return part('oct', color, [at[0] + c[0], at[1] + c[1], at[2] + c[2]], [w, len / 2, 0.03], [rx, 0, rz]);
};
/** Three little feathers lying down a bird's chest. */
const bib = (color: string, y: number, z: number, s = 1) => [-1, 0, 1].map((i) => feather(color, [i * 0.075 * s, y - Math.abs(i) * 0.02, z], Math.PI - 0.35, 0, (i === 0 ? 0.2 : 0.15) * s, 0.05 * s));
/** A little dragon wing: a rounded paddle reaching out from the shoulder, with a paler patch of skin on its front. A thin plate in
 *  the side-to-side plane, so flapping (a turn about the body's long axis) never swings it through the body. */
const paddleWing = (name: string, side: 1 | -1, pos: V3, w: number, edge: string, web: string): Limb => ({
  name, pos: [side * pos[0], pos[1], pos[2]],
  geo: merge([
    part('ball', edge, [side * w, 0.02, 0], [w, w * 0.6, 0.05], [0, 0, side * 0.25]),
    part('dot', web, [side * w * 1.02, 0.02, 0.035], [w * 0.62, w * 0.34, 0.03], [0, 0, side * 0.25]),
  ]),
});
const FLAME = ['#ffd166', '#ffb347', '#f6a56b', '#e8604c', '#d9463a'];
/** A bird's leg with three toes. */
const foot = (name: string, x: number, len: number, color: string): Limb => ({
  name, pos: [x, len, 0.02],
  geo: merge([part('cyl', color, [0, -len / 2, 0], [0.035, len, 0.035]), ...[-0.5, 0, 0.5].map((a) => part('cone', color, [Math.sin(a) * 0.06, -len + 0.02, 0.05 + Math.cos(a) * 0.04], [0.028, 0.13, 0.028], [Math.PI / 2, 0, -a]))]),
});

// Placeholder models built from primitives (the real ones are .glb files from the modeler; see DECISIONS.md). Facing +Z, feet at y = 0.
// Budget: 1500 triangles each (sph 168, ball 80, dot 48, cyl 32, cone 16, oct 8); ?gallery prints the counts.
// Clipping rules followed here: moving parts start at the body's surface and point away from it; flat parts (wings, feathers, fins)
// are thin plates so their swing never passes through the body; nothing hangs lower than the feet in any pose (?gallery checks).
const SPECS: Record<string, (k: Look) => Omit<Spec, 'size'>> = {
  // Moon Slime: a jelly drop with a soft skirt of drips, a happy mouth and a star bobbing on a stalk.
  slime: (k) => ({
    body: merge([
      part('sph', k.c('#c7b5ee'), [0, 0.38, 0], [0.55, 0.42, 0.55]),
      part('sph', k.c('#e7defa'), [0, 0.3, 0.12], [0.4, 0.28, 0.35]),
      ...ring(5, 0.43, (x, z) => part('ball', k.c('#c7b5ee'), [x, 0.07, z], [0.17, 0.09, 0.17]), 0.3),
      part('dot', '#ffffff', [-0.2, 0.62, 0.22], [0.12, 0.06, 0.07]),
      part('oct', '#ffffff', [-0.33, 0.5, 0.3], [0.04, 0.04, 0.03]),
      part('cyl', k.c('#c7b5ee'), [0, 0.83, 0], [0.028, 0.14, 0.028]),
      part('oct', k.c('#ffd166'), [0, 0.9 + 0.07 * k.horn, 0], [0.12 * k.horn, 0.12 * k.horn, 0.055]),
      part('dot', INK, [0, 0.355, 0.535], [0.05, 0.035, 0.03]),
      part('oct', '#ff9db0', [0, 0.34, 0.552], [0.03, 0.016, 0.02]),
      ...face(0.44, 0.5, 0.17, 0.065),
    ]),
    limbs: [], speed: 0.55, gait: 7, hops: true, radius: 0.6, hip: 0,
  }),
  // Ember Drake: a chubby dragon with a striped tummy, one tooth showing, little paddle wings with pale skin, and a spade-tipped tail.
  dragon: (k) => ({
    body: merge([
      part('sph', k.c('#8fcf9a'), [0, 0.52, 0], [0.46, 0.42, 0.54]),
      part('ball', k.c('#e6f4c6'), [0, 0.46, 0.13], [0.34, 0.32, 0.4]),
      ...[0, 1, 2].map((i) => part('oct', k.c('#8fcf9a'), [0, 0.34 + i * 0.12, 0.505 - Math.abs(i - 1) * 0.035], [0.17 - Math.abs(i - 1) * 0.03, 0.022, 0.05])),
      part('sph', k.c('#8fcf9a'), [0, 0.92, 0.3], [0.37, 0.33, 0.35]),
      part('ball', k.c('#e6f4c6'), [0, 0.84, 0.6], [0.2, 0.15, 0.17]),
      part('oct', INK, [-0.085, 0.9, 0.745], [0.016, 0.02, 0.012]), part('oct', INK, [0.085, 0.9, 0.745], [0.016, 0.02, 0.012]),
      part('cone', '#ffffff', [0.09, 0.745, 0.7], [0.028, 0.07, 0.028], [Math.PI, 0, 0]),
      part('cone', k.c('#f2a65a'), [-0.17, 1.09 + 0.11 * k.horn, 0.26], [0.07, 0.22 * k.horn, 0.07], [0, 0, 0.35]),
      part('cone', k.c('#f2a65a'), [0.17, 1.09 + 0.11 * k.horn, 0.26], [0.07, 0.22 * k.horn, 0.07], [0, 0, -0.35]),
      ...[0, 1, 2].map((i) => part('cone', k.c('#f2a65a'), [0, 0.92 - i * 0.04, -0.12 - i * 0.2], [0.065, 0.14, 0.065])),
      ...face(0.97, 0.58, 0.15, 0.06),
    ]),
    limbs: [
      leg('leg_fl', -0.22, 0.26, 0.24, 0.26, 0.09, k.c('#7fbf8b'), undefined, k.c('#e6f4c6')), leg('leg_fr', 0.22, 0.26, 0.24, 0.26, 0.09, k.c('#7fbf8b'), undefined, k.c('#e6f4c6')),
      leg('leg_bl', -0.22, 0.26, -0.22, 0.26, 0.09, k.c('#7fbf8b'), undefined, k.c('#e6f4c6')), leg('leg_br', 0.22, 0.26, -0.22, 0.26, 0.09, k.c('#7fbf8b'), undefined, k.c('#e6f4c6')),
      paddleWing('wing_l', -1, [0.36, 0.8, -0.1], 0.3 * k.wing, k.c('#f2a65a'), k.c('#e6f4c6')), paddleWing('wing_r', 1, [0.36, 0.8, -0.1], 0.3 * k.wing, k.c('#f2a65a'), k.c('#e6f4c6')),
      tail([0, 0.29, -0.41], k.tail, [
        part('cone', k.c('#8fcf9a'), [0, 0.11, -0.29], [0.17, 0.62, 0.17], [-Math.PI / 2 + 0.35, 0, 0]),
        part('cone', k.c('#f2a65a'), [0, 0.215, -0.15], [0.045, 0.11, 0.045], [0.35, 0, 0]),
        part('cone', k.c('#f2a65a'), [0, 0.234, -0.346], [0.04, 0.09, 0.04], [0.35, 0, 0]),
        part('ball', k.c('#f2a65a'), [0, 0.225, -0.6], [0.13, 0.05, 0.14], [0.35, 0, 0]),
      ]),
    ],
    speed: 0.8, gait: 9, radius: 0.7, hip: 0.3,
  }),
  // Pearl Unicorn: a pony with a spiral horn, a forelock and a mane of soft curls down its neck, a curled tail and a star on each flank.
  unicorn: (k) => ({
    body: merge([
      part('sph', k.c('#fdf0f5'), [0, 0.78, 0], [0.4, 0.38, 0.6]),
      part('dot', k.c('#fdf0f5'), [0, 0.98, 0.3], [0.2, 0.26, 0.22]),
      part('sph', k.c('#fdf0f5'), [0, 1.14, 0.46], [0.29, 0.3, 0.31]),
      part('ball', k.c('#ffe3ee'), [0, 1.04, 0.74], [0.16, 0.13, 0.15]),
      part('oct', k.c('#f4b6d2'), [-0.05, 1.07, 0.885], [0.016, 0.02, 0.012]), part('oct', k.c('#f4b6d2'), [0.05, 1.07, 0.885], [0.016, 0.02, 0.012]),
      part('cone', k.c('#ffd166'), [0, 1.42 + 0.2 * k.horn, 0.48 + 0.062 * k.horn], [0.075, 0.42 * k.horn, 0.075], [0.3, 0, 0]),
      ...[0.34].map((f) => { const d = 0.42 * k.horn * f; return part('dot', k.c('#f4b6d2'), [0, 1.42 + 0.955 * d, 0.48 + 0.296 * d], [0.1 * (1 - f), 0.028, 0.1 * (1 - f)], [0.3, 0, 0]); }),
      part('dot', k.c('#f4b6d2'), [0, 1.37, 0.63], [0.1, 0.085, 0.09]),
      part('dot', k.c('#f4b6d2'), [0, 1.38, 0.27], [0.135, 0.135, 0.135]),
      part('dot', k.c('#ffd166'), [0, 1.25, 0.14], [0.13, 0.13, 0.13]),
      part('dot', k.c('#8fd3e8'), [0, 1.12, 0.03], [0.125, 0.125, 0.125]),
      part('oct', k.c('#ffd166'), [-0.375, 0.84, -0.25], [0.02, 0.075, 0.075]), part('oct', k.c('#ffd166'), [0.375, 0.84, -0.25], [0.02, 0.075, 0.075]),
      ...face(1.18, 0.74, 0.13, 0.06),
    ]),
    limbs: [
      leg('leg_fl', -0.2, 0.56, 0.36, 0.56, 0.07, k.c('#fdf0f5'), k.c('#f4b6d2')), leg('leg_fr', 0.2, 0.56, 0.36, 0.56, 0.07, k.c('#fdf0f5'), k.c('#f4b6d2')),
      leg('leg_bl', -0.2, 0.56, -0.34, 0.56, 0.07, k.c('#fdf0f5'), k.c('#f4b6d2')), leg('leg_br', 0.2, 0.56, -0.34, 0.56, 0.07, k.c('#fdf0f5'), k.c('#f4b6d2')),
      ...([-1, 1] as const).map((s): Limb => ({ name: s < 0 ? 'ear_l' : 'ear_r', pos: [s * 0.15, 1.38, 0.42], geo: merge([
        part('cone', k.c('#fdf0f5'), [0, 0.085, 0], [0.07, 0.17, 0.05], [0, 0, -s * 0.2]),
        part('oct', k.c('#f4b6d2'), [s * 0.012, 0.075, 0.035], [0.035, 0.065, 0.015], [0, 0, -s * 0.2]),
      ]) })),
      tail([0, 0.86, -0.55], k.tail, [
        part('dot', k.c('#f4b6d2'), [0, 0, -0.07], [0.14, 0.14, 0.14]),
        part('dot', k.c('#ffd166'), [0, -0.13, -0.2], [0.13, 0.13, 0.13]),
        part('dot', k.c('#8fd3e8'), [0, -0.27, -0.27], [0.115, 0.115, 0.115]),
        part('dot', k.c('#f4b6d2'), [0, -0.36, -0.4], [0.09, 0.09, 0.09]),
      ]),
    ],
    speed: 1.0, gait: 8, radius: 0.75, hip: 0.56,
  }),
  // The birds. The first phoenix was a ball with cones on it; the owner called it "too AI generated", picked the firebird from three
  // redesigns and asked to keep all three, so the fire chick and the ember rooster are species of their own.
  // Fire chick: one round body, tiny wings, a fan of flame feathers behind and a flame crest.
  chick: (k) => ({
    body: merge([
      part('sph', k.c('#f6a56b'), [0, 0.52, 0], [0.47, 0.5, 0.45]),
      part('sph', k.c('#ffd9a0'), [0, 0.42, 0.17], [0.33, 0.32, 0.31]),
      ...bib(k.c('#f6a56b'), 0.56, 0.47, 0.9),
      part('cone', k.c('#ffd166'), [0, 0.6, 0.48], [0.075, 0.15, 0.075], [Math.PI / 2, 0, 0]),
      part('dot', k.c('#ffd166'), [0, 1.0, 0.03], [0.1, 0.07, 0.1]),
      ...[-1, 0, 1].map((i) => part('cone', k.c(i === 0 ? '#ffb347' : '#e8604c'), [i * 0.1, 1.05 + (i === 0 ? 0.14 : 0.08) * k.horn, 0.02], [0.075, (i === 0 ? 0.32 : 0.2) * k.horn, 0.075], [0, 0, -i * 0.5])),
      ...face(0.7, 0.4, 0.16, 0.065),
    ]),
    limbs: [
      foot('leg_l', -0.14, 0.12, k.c('#ffd166')), foot('leg_r', 0.14, 0.12, k.c('#ffd166')),
      ...([-1, 1] as const).map((s): Limb => ({ name: s < 0 ? 'wing_l' : 'wing_r', pos: [s * 0.43, 0.62, 0], geo: merge([
        part('dot', k.c('#e8604c'), [s * 0.04, -0.14 * k.wing, 0], [0.07, 0.2 * k.wing, 0.17]),
        feather(k.c('#d9463a'), [s * 0.05, -0.2 * k.wing, -0.06], Math.PI, 0, 0.2 * k.wing, 0.05), feather(k.c('#d9463a'), [s * 0.05, -0.2 * k.wing, 0.06], Math.PI, 0, 0.17 * k.wing, 0.05),
      ]) })),
      tail([0, 0.38, -0.38], k.tail, [-2, -1, 0, 1, 2].map((i) => feather(k.c(FLAME[Math.abs(i) + 1]), [0, 0, 0], -0.28, -i * 0.42, 1.0 - Math.abs(i) * 0.13, 0.13))
        .concat([-1, 0, 1].map((i) => feather(k.c('#ffd166'), [0, 0.05, 0.035], -0.28, -i * 0.44, 0.55, 0.06)))),
    ],
    speed: 0.9, gait: 10, radius: 0.6, hip: 0.14,
  }),
  // Phoenix (the firebird): slim, long neck, swept-back crest, a bib of gold chest feathers, layered wings, three long trailing plumes with gold tips.
  phoenix: (k) => ({
    body: merge([
      part('sph', k.c('#f6a56b'), [0, 0.66, -0.05], [0.33, 0.3, 0.43]),
      part('sph', k.c('#ffd9a0'), [0, 0.62, 0.17], [0.23, 0.24, 0.24]),
      ...bib(k.c('#ffd166'), 0.76, 0.37),
      part('dot', k.c('#f6a56b'), [0, 0.92, 0.24], [0.15, 0.2, 0.15]),
      part('dot', k.c('#f6a56b'), [0, 1.12, 0.3], [0.13, 0.17, 0.13]),
      part('sph', k.c('#f6a56b'), [0, 1.3, 0.33], [0.2, 0.19, 0.2]),
      part('cone', k.c('#ffd166'), [0, 1.27, 0.6], [0.05, 0.2, 0.05], [Math.PI / 2, 0, 0]),
      ...[-1, 0, 1].map((i) => feather(k.c(i === 0 ? '#ffd166' : '#e8604c'), [i * 0.04, 1.44, 0.3], -0.95, -i * 0.3, (i === 0 ? 0.42 : 0.3) * k.horn, 0.045)),
      ...face(1.33, 0.5, 0.09, 0.045),
    ]),
    limbs: [
      foot('leg_l', -0.1, 0.42, k.c('#ffd166')), foot('leg_r', 0.1, 0.42, k.c('#ffd166')),
      ...([-1, 1] as const).map((s): Limb => ({ name: s < 0 ? 'wing_l' : 'wing_r', pos: [s * 0.3, 0.8, 0.08], geo: merge([
        part('dot', k.c('#e8604c'), [s * 0.04, -0.03, -0.16 * k.wing], [0.05, 0.14, 0.27 * k.wing]),
        part('oct', k.c('#d9463a'), [s * 0.06, -0.1, -0.34 * k.wing], [0.035, 0.1, 0.27 * k.wing]),
        part('oct', k.c('#ffd166'), [s * 0.07, -0.16, -0.52 * k.wing], [0.03, 0.06, 0.2 * k.wing]),
      ]) })),
      tail([0, 0.66, -0.42], k.tail, [-1, 0, 1].flatMap((i) => {
        const yaw = i * 0.42, L = i === 0 ? 1 : 0.82, at = (d: number, y: number): V3 => [Math.sin(yaw) * d * L, y * L, -Math.cos(yaw) * d * L];
        return [
          part('oct', k.c('#e8604c'), at(0.25, -0.06), [0.06, 0.03, 0.27 * L], [-0.3, -yaw, 0]),
          part('oct', k.c('#ffb347'), at(0.65, -0.22), [0.055, 0.03, 0.25 * L], [-0.45, -yaw, 0]),
          part('oct', k.c('#e8604c'), at(1.0, -0.4), [0.05, 0.03, 0.2 * L], [-0.4, -yaw, 0]),
          part('dot', k.c('#ffd166'), at(1.22, -0.46), [0.09, 0.05, 0.11]),
        ];
      })),
    ],
    speed: 0.9, gait: 9, radius: 0.6, hip: 0.42,
  }),
  // Ember rooster: stout farmyard bird with a red comb and wattle, a feather bib, shield wings and a tall tail of flame feathers.
  rooster: (k) => ({
    body: merge([
      part('sph', k.c('#f6a56b'), [0, 0.54, -0.02], [0.42, 0.4, 0.47]),
      part('sph', k.c('#ffd9a0'), [0, 0.5, 0.2], [0.3, 0.3, 0.27]),
      ...bib(k.c('#ffb347'), 0.68, 0.45),
      part('sph', k.c('#f6a56b'), [0, 1.0, 0.2], [0.26, 0.25, 0.25]),
      part('cone', k.c('#ffd166'), [0, 0.97, 0.5], [0.07, 0.16, 0.07], [Math.PI / 2, 0, 0]),
      part('dot', k.c('#d9463a'), [0, 0.84, 0.43], [0.045, 0.08, 0.045]),
      ...[0, 1, 2].map((i) => part('dot', k.c('#d9463a'), [0, 1.24 + (i === 1 ? 0.05 : 0) * k.horn, 0.31 - i * 0.11], [0.05, (i === 1 ? 0.1 : 0.08) * k.horn, 0.075])),
      ...face(1.02, 0.42, 0.13, 0.055),
    ]),
    limbs: [
      foot('leg_l', -0.13, 0.24, k.c('#ffd166')), foot('leg_r', 0.13, 0.24, k.c('#ffd166')),
      ...([-1, 1] as const).map((s): Limb => ({ name: s < 0 ? 'wing_l' : 'wing_r', pos: [s * 0.38, 0.66, -0.02], geo: merge([
        part('dot', k.c('#e8604c'), [s * 0.05, -0.1 * k.wing, -0.04], [0.07, 0.2 * k.wing, 0.24]),
        ...[0, 1, 2].map((i) => feather(k.c(i === 1 ? '#ffb347' : '#d9463a'), [s * 0.06, -0.2 * k.wing, 0.08 - i * 0.12], Math.PI - 0.25, 0, 0.16 * k.wing, 0.05)),
      ]) })),
      tail([0, 0.6, -0.36], k.tail, [0, 1, 2, 3, 4].map((i) => feather(k.c(FLAME[4 - i]), [0, 0, 0], -0.05 - i * 0.24, (i % 2 ? 1 : -1) * (0.1 + i * 0.05), 0.95 - i * 0.1, 0.1))),
    ],
    speed: 0.9, gait: 10, radius: 0.62, hip: 0.26,
  }),
};

const specs = new Map<string, Spec>();
/** The placeholder model of a creature id from creatures.json (a bare species name works too). Built once, shared by every copy. */
export function specOf(id: string): Spec {
  let s = specs.get(id);
  if (!s) {
    const cr = creatureOf(id), sh = cr?.shape ?? {};
    s = { ...SPECS[cr?.builder ?? id]({ c: (hex) => cr?.palette?.[hex] ?? hex, horn: sh.horn ?? 1, wing: sh.wing ?? 1, tail: sh.tail ?? 1 }), size: cr?.size ?? 1 };
    specs.set(id, s);
  }
  return s;
}
export const trianglesOf = (s: Spec) => [s.body, ...s.limbs.map((l) => l.geo)].reduce((a, g) => a + g.index!.count / 3, 0);

export const shadowGeo = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
export const shadowMat = new THREE.MeshBasicMaterial({ color: 0x2c1f3a, transparent: true, opacity: 0.22, depthWrite: false });

export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
