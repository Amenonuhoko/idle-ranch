import * as THREE from 'three';
import { face, merge, part } from './toon.ts';

type V3 = [number, number, number];
interface Limb { name: string; pos: V3; geo: THREE.BufferGeometry }
export interface Spec { body: THREE.BufferGeometry; legs: Limb[]; wings: Limb[]; speed: number; gait: number; hops?: boolean; radius: number }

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
export const specOf = (kind: string) => specs.get(kind) ?? specs.set(kind, SPECS[kind]()).get(kind)!;

export const shadowGeo = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
export const shadowMat = new THREE.MeshBasicMaterial({ color: 0x2c1f3a, transparent: true, opacity: 0.22, depthWrite: false });

export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

