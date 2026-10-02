import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/** Three-band cel shading: shared by every vertex-coloured mesh in the game. */
export const bands = new THREE.DataTexture(new Uint8Array([140, 200, 255]), 3, 1, THREE.RedFormat);
bands.minFilter = bands.magFilter = THREE.NearestFilter;
bands.needsUpdate = true;
export const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: bands });

/** Inked outline: the same mesh drawn inside-out and pushed outward along its normals. Thickness is in world units. */
export const ink = new THREE.MeshBasicMaterial({ color: 0x5b4636, side: THREE.BackSide });
ink.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.03;');
};

const unit = {
  sph: new THREE.SphereGeometry(1, 12, 8), // 168 triangles: bodies and other big round things
  ball: new THREE.SphereGeometry(1, 8, 6), // 80: middling round things (snouts, wings)
  dot: new THREE.SphereGeometry(1, 6, 5), // 48: eyes, cheeks, buds, anything small
  cone: new THREE.ConeGeometry(1, 1, 8), // 16: closed, so its outline is clean where it meets a body (horns, spikes, beaks)
  blade: new THREE.ConeGeometry(1, 1, 10, 1, true), // 10: open underneath, for the hundreds of grass blades and flower stems that stand on the ground
  cyl: new THREE.CylinderGeometry(1, 1, 1, 8),
  box: new THREE.BoxGeometry(1, 1, 1),
  oct: mergeVertices(new THREE.OctahedronGeometry(1)), // indexed like the others so they can be merged
};
export type Shape = keyof typeof unit;
type V3 = [number, number, number];

const tint = new THREE.Color();
/** One coloured, placed copy of a unit shape. Merge several with `merge`. */
export function part(shape: Shape, color: THREE.ColorRepresentation, pos: V3 = [0, 0, 0], scale: V3 = [1, 1, 1], rot: V3 = [0, 0, 0]): THREE.BufferGeometry {
  const g = unit[shape].clone();
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));
  tint.set(color);
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.set([tint.r, tint.g, tint.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

export const merge = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts)!;

const hulls = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** The outline's own copy of a shape. Corners are welded and each gets one averaged normal, lengthened at sharp corners so every
 *  face still moves out by about the line width. Without this the pushed-out shell tears open at tips and edges (cone points,
 *  feather rims, box corners) and the outline looks scratchy. Built once per geometry. */
export function hull(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  let h = hulls.get(geo);
  if (h) return h;
  const bare = new THREE.BufferGeometry();
  bare.setAttribute('position', geo.attributes.position);
  bare.setIndex(geo.index);
  h = mergeVertices(bare);
  h.computeVertexNormals();
  const pos = h.attributes.position, nor = h.attributes.normal, idx = h.index!, least = new Float32Array(pos.count).fill(1);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), f = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < idx.count; i += 3) { // how squarely each corner's normal faces the flattest of its faces
    a.fromBufferAttribute(pos, idx.getX(i)); b.fromBufferAttribute(pos, idx.getX(i + 1)); c.fromBufferAttribute(pos, idx.getX(i + 2));
    f.subVectors(b, a).cross(c.sub(a)).normalize();
    for (let k = 0; k < 3; k++) { const v = idx.getX(i + k); least[v] = Math.min(least[v], n.fromBufferAttribute(nor, v).dot(f)); }
  }
  for (let v = 0; v < pos.count; v++) { n.fromBufferAttribute(nor, v).multiplyScalar(Math.min(1.6, 1 / Math.max(least[v], 0.01))); nor.setXYZ(v, n.x, n.y, n.z); }
  hulls.set(geo, h);
  return h;
}

/** A mesh with its outline attached as a child. */
export function inked(geo: THREE.BufferGeometry): THREE.Mesh {
  const m = new THREE.Mesh(geo, toon);
  m.add(new THREE.Mesh(hull(geo), ink));
  return m;
}

/** Face used by every creature: dot eyes with a highlight and pink cheeks, facing +Z. */
export function face(y: number, z: number, spread: number, size = 0.07): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    out.push(part('dot', '#4a3b2d', [s * spread, y, z], [size, size * 1.25, size * 0.6]));
    out.push(part('oct', '#ffffff', [s * spread + size * 0.3, y + size * 0.4, z + size * 0.35], [size * 0.32, size * 0.32, size * 0.2]));
    out.push(part('dot', '#ff9db0', [s * (spread + size * 2.2), y - size * 1.3, z - size * 0.6], [size * 1.2, size * 0.7, size * 0.4]));
  }
  return out;
}
