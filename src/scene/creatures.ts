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
export interface Spec { body: THREE.BufferGeometry; limbs: Limb[]; speed: number; gait: number; hops?: boolean; radius: number; size: number }
/** What a species builder is given: `c` recolours a species hex for this creature, the numbers scale its features. */
interface Look { c: (hex: string) => string; horn: number; wing: number; tail: number }

const leg = (name: string, x: number, y: number, z: number, len: number, r: number, color: string, hoof?: string): Limb => ({
  name, pos: [x, y, z],
  geo: merge([part('cyl', color, [0, -len / 2, 0], [r, len, r]), ...(hoof ? [part('cyl', hoof, [0, -len + 0.03, 0], [r * 1.1, 0.07, r * 1.1])] : [])]),
});
const wing = (name: string, side: 1 | -1, x: number, y: number, z: number, w: number, color: string): Limb => ({
  name, pos: [side * x, y, z], geo: part('sph', color, [side * w, 0, 0], [w, w * 0.55, 0.05]),
});
/** A tail hangs off its joint toward -Z; `len` stretches it. */
const tail = (pos: V3, len: number, parts: THREE.BufferGeometry[]): Limb => ({ name: 'tail', pos, geo: merge(parts).scale(1, 1, len) });

// Placeholder models built from primitives (the real ones are .glb files from the modeler; see DECISIONS.md). Facing +Z, feet at y = 0.
// Budget: 1500 triangles each (sph 168, dot 48, cyl 32, cone 10, oct 8); ?gallery prints the counts.
const SPECS: Record<string, (k: Look) => Omit<Spec, 'size'>> = {
  slime: (k) => ({
    body: merge([
      part('sph', k.c('#c7b5ee'), [0, 0.38, 0], [0.55, 0.42, 0.55]),
      part('sph', k.c('#e7defa'), [0, 0.3, 0.12], [0.4, 0.28, 0.35]),
      part('dot', '#ffffff', [-0.2, 0.62, 0.22], [0.12, 0.06, 0.07]),
      part('oct', k.c('#ffd166'), [0, 0.8 + 0.06 * k.horn, 0], [0.11 * k.horn, 0.11 * k.horn, 0.05]),
      ...face(0.42, 0.5, 0.17, 0.065),
    ]),
    limbs: [], speed: 0.55, gait: 7, hops: true, radius: 0.55,
  }),
  dragon: (k) => ({
    body: merge([
      part('sph', k.c('#8fcf9a'), [0, 0.52, 0], [0.46, 0.42, 0.54]),
      part('sph', k.c('#e6f4c6'), [0, 0.46, 0.13], [0.34, 0.32, 0.4]),
      part('sph', k.c('#8fcf9a'), [0, 0.92, 0.3], [0.37, 0.33, 0.35]),
      part('sph', k.c('#e6f4c6'), [0, 0.84, 0.6], [0.2, 0.15, 0.17]),
      part('cone', k.c('#f2a65a'), [-0.17, 1.09 + 0.11 * k.horn, 0.26], [0.07, 0.22 * k.horn, 0.07], [0, 0, 0.35]),
      part('cone', k.c('#f2a65a'), [0.17, 1.09 + 0.11 * k.horn, 0.26], [0.07, 0.22 * k.horn, 0.07], [0, 0, -0.35]),
      ...[0, 1, 2].map((i) => part('cone', k.c('#f2a65a'), [0, 0.92 - i * 0.04, -0.12 - i * 0.2], [0.06, 0.13, 0.06])),
      ...face(0.97, 0.58, 0.15, 0.06),
    ]),
    limbs: [
      leg('leg_fl', -0.22, 0.26, 0.24, 0.26, 0.09, k.c('#7fbf8b')), leg('leg_fr', 0.22, 0.26, 0.24, 0.26, 0.09, k.c('#7fbf8b')),
      leg('leg_bl', -0.22, 0.26, -0.22, 0.26, 0.09, k.c('#7fbf8b')), leg('leg_br', 0.22, 0.26, -0.22, 0.26, 0.09, k.c('#7fbf8b')),
      wing('wing_l', -1, 0.42, 0.78, -0.05, 0.3 * k.wing, k.c('#f2a65a')), wing('wing_r', 1, 0.42, 0.78, -0.05, 0.3 * k.wing, k.c('#f2a65a')),
      tail([0, 0.29, -0.41], k.tail, [
        part('cone', k.c('#8fcf9a'), [0, 0.11, -0.29], [0.17, 0.62, 0.17], [-Math.PI / 2 + 0.35, 0, 0]),
        part('dot', k.c('#f2a65a'), [0, 0.26, -0.59], [0.1, 0.1, 0.1]),
      ]),
    ],
    speed: 0.8, gait: 9, radius: 0.7,
  }),
  unicorn: (k) => ({
    body: merge([
      part('sph', k.c('#fdf0f5'), [0, 0.78, 0], [0.4, 0.38, 0.6]),
      part('sph', k.c('#fdf0f5'), [0, 1.12, 0.46], [0.29, 0.3, 0.31]),
      part('sph', k.c('#ffe3ee'), [0, 1.02, 0.74], [0.16, 0.13, 0.15]),
      part('cone', k.c('#ffd166'), [0, 1.4 + 0.18 * k.horn, 0.46 + 0.06 * k.horn], [0.07, 0.38 * k.horn, 0.07], [0.3, 0, 0]),
      part('dot', k.c('#f4b6d2'), [0, 1.36, 0.28], [0.13, 0.13, 0.13]),
      part('dot', k.c('#ffd166'), [0, 1.2, 0.16], [0.13, 0.13, 0.13]),
      part('dot', k.c('#8fd3e8'), [0, 1.02, 0.08], [0.13, 0.13, 0.13]),
      ...face(1.16, 0.74, 0.13, 0.06),
    ]),
    limbs: [
      leg('leg_fl', -0.2, 0.46, 0.36, 0.46, 0.07, k.c('#fdf0f5'), k.c('#f4b6d2')), leg('leg_fr', 0.2, 0.46, 0.36, 0.46, 0.07, k.c('#fdf0f5'), k.c('#f4b6d2')),
      leg('leg_bl', -0.2, 0.46, -0.34, 0.46, 0.07, k.c('#fdf0f5'), k.c('#f4b6d2')), leg('leg_br', 0.2, 0.46, -0.34, 0.46, 0.07, k.c('#fdf0f5'), k.c('#f4b6d2')),
      { name: 'ear_l', pos: [-0.14, 1.34, 0.4], geo: part('cone', k.c('#f4b6d2'), [0, 0.085, 0], [0.07, 0.17, 0.05], [0, 0, 0.2]) },
      { name: 'ear_r', pos: [0.14, 1.34, 0.4], geo: part('cone', k.c('#f4b6d2'), [0, 0.085, 0], [0.07, 0.17, 0.05], [0, 0, -0.2]) },
      tail([0, 0.86, -0.55], k.tail, [
        part('dot', k.c('#f4b6d2'), [0, 0, -0.07], [0.13, 0.13, 0.13]),
        part('dot', k.c('#ffd166'), [0, -0.12, -0.19], [0.13, 0.13, 0.13]),
        part('dot', k.c('#8fd3e8'), [0, -0.24, -0.25], [0.13, 0.13, 0.13]),
      ]),
    ],
    speed: 1.0, gait: 8, radius: 0.75,
  }),
  phoenix: (k) => ({
    body: merge([
      part('sph', k.c('#f6a56b'), [0, 0.55, 0], [0.4, 0.4, 0.4]),
      part('sph', k.c('#ffd9a0'), [0, 0.5, 0.14], [0.28, 0.28, 0.26]),
      part('sph', k.c('#f6a56b'), [0, 0.98, 0.1], [0.31, 0.29, 0.29]),
      part('cone', k.c('#ffd166'), [0, 0.92, 0.4], [0.08, 0.17, 0.08], [Math.PI / 2, 0, 0]),
      ...[-1, 0, 1].map((i) => part('cone', k.c('#e8604c'), [i * 0.09, 1.2 + (0.1 + (i === 0 ? 0.05 : 0)) * k.horn, 0.06], [0.06, 0.2 * k.horn, 0.06], [0, 0, -i * 0.3])),
      ...face(1.0, 0.36, 0.13, 0.055),
    ]),
    limbs: [
      leg('leg_l', -0.11, 0.24, 0.02, 0.24, 0.035, k.c('#ffd166')), leg('leg_r', 0.11, 0.24, 0.02, 0.24, 0.035, k.c('#ffd166')),
      wing('wing_l', -1, 0.36, 0.62, 0, 0.28 * k.wing, k.c('#e8604c')), wing('wing_r', 1, 0.36, 0.62, 0, 0.28 * k.wing, k.c('#e8604c')),
      tail([0, 0.45, -0.3], k.tail, [-1, 0, 1].map((i) => part('cone', k.c(i === 0 ? '#ffb347' : '#e8604c'), [i * 0.12, 0, -0.2], [0.09, 0.5, 0.09], [-Math.PI / 2 + 0.5, 0, -i * 0.45]))),
    ],
    speed: 0.9, gait: 10, radius: 0.6,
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
