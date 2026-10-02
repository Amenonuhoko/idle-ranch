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

// ---- plant models (one merged mesh each, about 0.5 to 0.9 tall) ----
const ring = (n: number, r: number, f: (a: number, x: number, z: number) => THREE.BufferGeometry) =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return f(a, Math.cos(a) * r, Math.sin(a) * r); });

const PLANTS: Record<string, () => THREE.BufferGeometry> = {
  daisy: () => merge([
    part('cyl', '#6fa35c', [0, 0.22, 0], [0.025, 0.44, 0.025]),
    part('dot', '#6fa35c', [0.07, 0.12, 0], [0.09, 0.03, 0.045], [0, 0, 0.5]),
    ...ring(8, 0.11, (a, x, z) => part('oct', '#ffffff', [x, 0.5, z], [0.085, 0.025, 0.05], [0, -a, 0])),
    part('dot', '#ffd166', [0, 0.51, 0], [0.06, 0.04, 0.06]),
  ]),
  strawberry: () => merge([
    part('sph', '#7fb069', [0, 0.14, 0], [0.24, 0.15, 0.24]),
    ...ring(3, 0.2, (a, x, z) => part('dot', '#6a9a58', [x, 0.1, z], [0.12, 0.07, 0.12])),
    ...ring(4, 0.17, (a, x, z) => part('oct', '#e8604c', [x, 0.13 + (a > 3 ? 0.04 : 0), z], [0.075, 0.095, 0.075])),
  ]),
  pumpkin: () => merge([
    part('sph', '#f2a65a', [0, 0.17, 0], [0.3, 0.2, 0.3]),
    part('dot', '#f5b676', [-0.14, 0.16, 0], [0.2, 0.19, 0.26]),
    part('dot', '#f5b676', [0.14, 0.16, 0], [0.2, 0.19, 0.26]),
    part('cyl', '#6fa35c', [0, 0.38, 0], [0.04, 0.1, 0.04]),
    part('dot', '#6fa35c', [0.16, 0.3, 0.06], [0.12, 0.03, 0.09], [0, 0, -0.4]),
  ]),
  sunflower: () => merge([
    part('cyl', '#6fa35c', [0, 0.4, 0], [0.035, 0.8, 0.035]),
    part('dot', '#6fa35c', [0.1, 0.25, 0], [0.12, 0.035, 0.06], [0, 0, 0.5]),
    part('dot', '#6fa35c', [-0.1, 0.42, 0], [0.12, 0.035, 0.06], [0, 0, -0.5]),
    ...ring(12, 0.2, (a, x, z) => part('oct', '#ffcf3d', [x, 0.88 + z, 0], [0.11, 0.055, 0.03], [0, 0, a])),
    part('dot', '#7a4a2b', [0, 0.88, 0.02], [0.14, 0.14, 0.05]),
  ]),
};
const plantGeo = new Map<string, THREE.BufferGeometry>();
export const geoOf = (id: string) => plantGeo.get(id) ?? plantGeo.set(id, PLANTS[id]()).get(id)!;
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

/** One bought plot: soil, four plants that grow with progress, and a bobbing star when ripe. */
export class PlotView {
  readonly group = new THREE.Group();
  private plants: THREE.Mesh[] = [];
  private star = new THREE.Mesh(starGeo, starMat);
  private cropId: string | null = null;
  private ripe = false;
  private popT = 0;

  constructor(readonly index: number) {
    const [x, z] = slotPos(index);
    this.group.position.set(x, 0, z);
    const soil = inked(soilGeo);
    soil.receiveShadow = true;
    this.group.add(soil);
    for (const [px, pz] of [[-0.6, -0.55], [0.6, -0.55], [-0.6, 0.55], [0.6, 0.55]]) {
      const m = new THREE.Mesh(geoOf('daisy'), toon);
      m.position.set(px, 0.18, pz);
      m.visible = false;
      m.castShadow = true;
      this.group.add(m);
      this.plants.push(m);
    }
    this.star.position.y = 1.5;
    this.star.visible = false;
    this.star.add(glowSprite(0xffd166, 1.3));
    this.group.add(this.star);
    this.group.traverse((o) => { o.userData.plot = index; });
  }

  /** Harvest pop: the plants swell for a moment before dropping back to sprouts. */
  pop() { this.popT = 1; }

  update(cropId: string | null, progress: number, ripe: boolean, t: number, dt = 0.033) {
    this.popT = Math.max(0, this.popT - dt / 0.35);
    if (cropId !== this.cropId) {
      this.cropId = cropId;
      for (const m of this.plants) { m.visible = cropId !== null; if (cropId) m.geometry = geoOf(cropId); }
    }
    if (cropId) {
      const base = 0.15 + 0.85 * progress; // sprout to full size
      const s = base + (1.3 - base) * this.popT;
      this.plants.forEach((m, i) => { m.scale.setScalar(s * (ripe ? 1 + Math.sin(t * 5 + i) * 0.05 : 1)); m.rotation.z = ripe ? Math.sin(t * 4 + i) * 0.05 : 0; });
    }
    this.ripe = ripe;
    this.star.visible = ripe;
    if (ripe) { this.star.position.y = 1.5 + Math.sin(t * 4) * 0.12; this.star.rotation.y = t * 2; }
  }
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
