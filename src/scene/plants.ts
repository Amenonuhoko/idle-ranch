import * as THREE from 'three';
import { inked, merge, part, toon } from './toon.ts';
import { glowSprite } from './fx.ts';

// ---- plot layout: a 3-wide grid, filled from the middle row outward ----
export const PITCH = 2.9; // distance between plot centres
export const HALF = 1.25; // half the size of a plot tile
const ORDER: [number, number][] = [[1, 1], [0, 1], [2, 1], [1, 2], [0, 2], [2, 2], [1, 0], [0, 0], [2, 0], [1, 3], [0, 3], [2, 3]];
export const slotPos = (i: number): [number, number] => [(ORDER[i][0] - 1) * PITCH, (ORDER[i][1] - 1.5) * PITCH];
/** True if (x, z) is inside any of the first `n` plot tiles (plus a margin) or the next slot's marker. */
export const onPlot = (n: number, x: number, z: number, margin = 0.5) =>
  Array.from({ length: Math.min(n + 1, ORDER.length) }, (_, i) => slotPos(i)).some(([px, pz]) => Math.abs(x - px) < HALF + margin && Math.abs(z - pz) < HALF + margin);

// ---- plant models: every crop has a growing shape and a ripe shape (fuller, brighter), and all share one sprout ----
// One merged mesh each, 400 triangles or fewer (sph 168, dot 48, cyl 32, cone 10, oct 8).
type Stage = 'sprout' | 'grow' | 'ripe';
const GREEN = '#6fa35c';
const ring = (n: number, r: number, f: (a: number, x: number, z: number) => THREE.BufferGeometry) =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return f(a, Math.cos(a) * r, Math.sin(a) * r); });
const leaf = (x: number, y: number, tilt: number, len = 0.12) => part('dot', GREEN, [x, y, 0], [len, 0.035, len * 0.5], [0, 0, tilt]);

const SPROUT = () => merge([
  part('cone', '#7fb069', [0, 0.09, 0], [0.025, 0.18, 0.025]),
  part('oct', '#9bd27f', [0.09, 0.2, 0], [0.11, 0.025, 0.06], [0, 0, 0.55]),
  part('oct', '#9bd27f', [-0.09, 0.2, 0], [0.11, 0.025, 0.06], [0, 0, -0.55]),
]);

const PLANTS: Record<string, Record<'grow' | 'ripe', () => THREE.BufferGeometry>> = {
  daisy: {
    grow: () => merge([ // a closed bud on a stem
      part('cyl', GREEN, [0, 0.2, 0], [0.025, 0.4, 0.025]), leaf(0.07, 0.12, 0.5, 0.09), leaf(-0.07, 0.2, -0.5, 0.09),
      part('dot', '#dfeccf', [0, 0.43, 0], [0.05, 0.075, 0.05]),
    ]),
    ripe: () => merge([ // open flower plus a second, smaller bloom
      part('cyl', GREEN, [0, 0.22, 0], [0.025, 0.44, 0.025]), leaf(0.07, 0.12, 0.5, 0.09),
      ...ring(8, 0.12, (a, x, z) => part('oct', '#ffffff', [x, 0.5, z], [0.095, 0.025, 0.055], [0, -a, 0])),
      part('dot', '#ffd166', [0, 0.51, 0], [0.065, 0.04, 0.065]),
      part('cone', GREEN, [-0.09, 0.15, 0.04], [0.018, 0.32, 0.018], [0, 0, 0.5]),
      ...ring(6, 0.075, (a, x, z) => part('oct', '#ffffff', [-0.17 + x, 0.3, 0.06 + z], [0.06, 0.02, 0.035], [0, -a, 0])),
      part('dot', '#ffd166', [-0.17, 0.31, 0.06], [0.04, 0.03, 0.04]),
    ]),
  },
  strawberry: {
    grow: () => merge([ // leafy bush with white blossom
      part('sph', '#7fb069', [0, 0.13, 0], [0.22, 0.14, 0.22]),
      ...ring(3, 0.19, (a, x, z) => part('dot', '#6a9a58', [x, 0.09, z], [0.11, 0.065, 0.11])),
      ...ring(3, 0.13, (a, x, z) => part('oct', '#ffffff', [x * 1.05, 0.24, z * 1.05 + 0.02], [0.05, 0.02, 0.05], [0, a, 0])),
    ]),
    ripe: () => merge([ // bigger bush hung with red berries
      part('sph', '#7fb069', [0, 0.15, 0], [0.25, 0.16, 0.25]),
      ...ring(3, 0.21, (a, x, z) => part('dot', '#6a9a58', [x, 0.1, z], [0.12, 0.07, 0.12])),
      ...ring(5, 0.2, (a, x, z) => part('oct', '#ef4f43', [x, 0.17 + (a > 3 ? 0.05 : 0), z], [0.08, 0.1, 0.08])),
      part('oct', '#ef4f43', [0.03, 0.31, -0.02], [0.07, 0.085, 0.07]),
    ]),
  },
  pumpkin: {
    grow: () => merge([ // vine leaves round a small green gourd
      ...ring(3, 0.17, (a, x, z) => part('dot', GREEN, [x, 0.05, z], [0.15, 0.03, 0.11], [0, -a, 0])),
      part('dot', '#a9cf7a', [0, 0.1, 0], [0.13, 0.1, 0.13]),
      part('cyl', GREEN, [0, 0.21, 0], [0.025, 0.06, 0.025]),
    ]),
    ripe: () => merge([ // fat orange pumpkin
      part('sph', '#f59a3c', [0, 0.19, 0], [0.31, 0.22, 0.31]),
      part('dot', '#f8b25f', [-0.15, 0.18, 0], [0.21, 0.2, 0.27]),
      part('dot', '#f8b25f', [0.15, 0.18, 0], [0.21, 0.2, 0.27]),
      part('cyl', GREEN, [0, 0.42, 0], [0.04, 0.1, 0.04]),
      part('dot', GREEN, [0.17, 0.33, 0.06], [0.13, 0.03, 0.09], [0, 0, -0.4]),
    ]),
  },
  sunflower: {
    grow: () => merge([ // tall stem with a green bud
      part('cyl', GREEN, [0, 0.36, 0], [0.035, 0.72, 0.035]), leaf(0.1, 0.25, 0.5), leaf(-0.1, 0.42, -0.5),
      part('dot', '#8fbf5f', [0, 0.76, 0], [0.09, 0.08, 0.09]),
    ]),
    ripe: () => merge([ // the full golden head
      part('cyl', GREEN, [0, 0.4, 0], [0.035, 0.8, 0.035]), leaf(0.1, 0.25, 0.5), leaf(-0.1, 0.42, -0.5), leaf(0.1, 0.58, 0.5, 0.1),
      ...ring(12, 0.21, (a, x, z) => part('oct', '#ffcf3d', [x, 0.88 + z, 0], [0.12, 0.06, 0.03], [0, 0, a])),
      part('dot', '#7a4a2b', [0, 0.88, 0.02], [0.15, 0.15, 0.05]),
    ]),
  },
  apple: { // the orchard tree: one per (larger) orchard plot. Not plantable yet: shown in the roped-off paddock.
    grow: () => merge([part('cyl', '#9c7a5a', [0, 0.45, 0], [0.07, 0.9, 0.07]), part('sph', '#8db58a', [0, 1.1, 0], [0.5, 0.45, 0.5])]),
    ripe: () => merge([
      part('cyl', '#9c7a5a', [0, 0.6, 0], [0.13, 1.2, 0.13]),
      part('sph', '#8db58a', [0, 1.75, 0], [0.95, 0.8, 0.95]),
      part('dot', '#76a07a', [0.25, 2.3, 0.1], [0.6, 0.5, 0.6]),
      ...ring(7, 0.86, (a, x, z) => part('oct', '#ef4f43', [x, 1.55 + Math.sin(a * 2.3) * 0.3, z], [0.11, 0.12, 0.11])),
    ]),
  },
};

const plantGeo = new Map<string, THREE.BufferGeometry>();
/** The shared geometry of a crop at a stage (built once). A real model, when one was loaded, stands in for both grown stages. */
export function geoOf(id: string, stage: Stage = 'ripe'): THREE.BufferGeometry {
  const key = stage === 'sprout' ? 'sprout' : plantGeo.has(id) ? id : `${id}:${stage}`;
  let g = plantGeo.get(key);
  if (!g) plantGeo.set(key, g = stage === 'sprout' ? SPROUT() : PLANTS[id][stage]());
  return g;
}
/** Swaps a crop's placeholder for a real model (see loadPlantGeometry). Call before the plots are built. */
export const usePlantModel = (id: string, geo: THREE.BufferGeometry) => void plantGeo.set(id, geo);

const soilGeo = merge([
  part('box', '#a9794f', [0, 0.08, 0], [2.5, 0.16, 2.5]),
  part('box', '#c49a6c', [0, 0.17, -1.2], [2.5, 0.04, 0.1]), part('box', '#c49a6c', [0, 0.17, 1.2], [2.5, 0.04, 0.1]),
  part('box', '#c49a6c', [-1.2, 0.17, 0], [0.1, 0.04, 2.5]), part('box', '#c49a6c', [1.2, 0.17, 0], [0.1, 0.04, 2.5]),
  part('box', '#8a5e3b', [0, 0.17, -0.55], [2.0, 0.03, 0.2]), part('box', '#8a5e3b', [0, 0.17, 0.55], [2.0, 0.03, 0.2]),
]);

const starMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
const starGeo = new THREE.OctahedronGeometry(0.16);
const SPOTS: [number, number][] = [[-0.6, -0.55], [0.6, -0.55], [-0.6, 0.55], [0.6, 0.55]];
const DAMP = new THREE.Color('#8f7d74'), RAIN = new THREE.Color('#a8a7b4'); // soil tints: just harvested or watered, and wet from rain
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), tint = new THREE.Color();

/** One bought plot: soil, four plants (one instanced mesh) that go sprout, growing, ripe, and a bobbing star when ripe.
 *  The soil darkens for a few seconds after a harvest or a planting, and while it rains. */
export class PlotView {
  readonly group = new THREE.Group();
  private plants = new THREE.InstancedMesh(geoOf('', 'sprout'), toon, SPOTS.length);
  private soilMat = toon.clone();
  private star = new THREE.Mesh(starGeo, starMat);
  private cropId: string | null = null;
  private stage: Stage | '' = '';
  private drawn = -1; // the scale the plants were last drawn at
  private popT = 0;
  private damp = 0;

  constructor(readonly index: number) {
    const [x, z] = slotPos(index);
    this.group.position.set(x, 0, z);
    const soil = inked(soilGeo);
    soil.material = this.soilMat;
    soil.receiveShadow = true;
    this.plants.visible = false;
    this.plants.castShadow = true;
    this.plants.frustumCulled = false; // its bounds are worked out once, while the plants are still tiny
    this.star.position.y = 1.5;
    this.star.visible = false;
    this.star.add(glowSprite(0xffd166, 1.3));
    this.group.add(soil, this.plants, this.star);
    this.group.traverse((o) => { o.userData.plot = index; });
  }

  /** Harvest pop: the plants swell for a moment before dropping back to sprouts, and the soil is left dark. */
  pop() { this.popT = 1; this.damp = 1; }
  /** Freshly planted and watered: the soil goes dark and dries out. */
  water() { this.damp = 1; }

  update(cropId: string | null, progress: number, ripe: boolean, t: number, dt = 0.033, wet = 0) {
    this.popT = Math.max(0, this.popT - dt / 0.35);
    this.damp = Math.max(0, this.damp - dt / 7);
    this.soilMat.color.setRGB(1, 1, 1).lerp(DAMP, this.damp * 0.75).multiply(tint.setRGB(1, 1, 1).lerp(RAIN, wet));

    const stage: Stage | '' = !cropId ? '' : ripe ? 'ripe' : progress < 0.22 ? 'sprout' : 'grow';
    if (cropId !== this.cropId || stage !== this.stage) {
      this.cropId = cropId; this.stage = stage; this.drawn = -1;
      this.plants.visible = stage !== '';
      if (cropId && stage) this.plants.geometry = geoOf(cropId, stage);
    }
    if (stage) {
      const base = stage === 'sprout' ? 0.8 + progress * 2.2 : stage === 'grow' ? 0.5 + ((progress - 0.22) / 0.78) * 0.5 : 1;
      const s = base + (1.3 - base) * this.popT;
      if (ripe || Math.abs(s - this.drawn) > 0.002) { // growing plants only need redrawing when their size has changed
        this.drawn = s;
        for (let i = 0; i < SPOTS.length; i++) {
          const k = ripe ? 1 + Math.sin(t * 5 + i) * 0.05 : 1; // ripe plants sway and pulse
          this.plants.setMatrixAt(i, m4.compose(v.set(SPOTS[i][0], 0.18, SPOTS[i][1]), q.setFromEuler(e.set(0, 0, ripe ? Math.sin(t * 4 + i) * 0.05 : 0)), sc.setScalar(s * k)));
        }
        this.plants.instanceMatrix.needsUpdate = true;
      }
    }
    this.star.visible = ripe;
    if (ripe) { this.star.position.y = 1.5 + Math.sin(t * 4) * 0.12; this.star.rotation.y = t * 2; }
  }
}

/** Three orchard plots (larger soil, one apple tree each) as sapling, young tree and fruiting tree: a preview of the second plot
 *  type, standing in the roped-off paddock. One merged mesh, so it costs two draw calls. */
export function orchardPreview(): THREE.Mesh {
  const parts: THREE.BufferGeometry[] = [];
  ([['sprout', 2.6], ['grow', 1], ['ripe', 1]] as [Stage, number][]).forEach(([stage, s], i) => {
    const x = (i - 1) * 3.7;
    parts.push(soilGeo.clone().scale(1.28, 1, 1.28).translate(x, 0, 0), geoOf('apple', stage).clone().scale(s, s, s).translate(x, 0.18, 0));
  });
  const m = inked(merge(parts));
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Dashed square on the next free slot: tap it to open the shop. */
export function forSaleMarker(): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.setLineDash([14, 12]); g.lineCap = 'round';
  g.strokeRect(10, 10, 108, 108);
  g.setLineDash([]); g.lineWidth = 10;
  g.beginPath(); g.moveTo(64, 40); g.lineTo(64, 88); g.moveTo(40, 64); g.lineTo(88, 64); g.stroke();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.8, depthWrite: false }));
  m.position.y = 0.04;
  m.userData.forSale = true;
  return m;
}
