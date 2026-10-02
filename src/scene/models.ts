import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bands, ink } from './toon.ts';

const base = import.meta.env.BASE_URL;
/** Creature kind (as used in content) to the .glb file name the modeler delivers. */
export const MODEL_ID: Record<string, string> = { dragon: 'drake', unicorn: 'unicorn', phoenix: 'phoenix', slime: 'slime' };

/** The scene of public/models/<file>.glb, or null when the file is not there (or cannot be read): the caller then uses its placeholder. */
async function fetchScene(file: string): Promise<THREE.Object3D | null> {
  const url = `${base}models/${file}.glb`;
  try {
    const head = await fetch(url, { method: 'HEAD' });
    if (!head.ok || (head.headers.get('content-type') ?? '').includes('html')) return null; // SPA fallback means "not there"
    return (await new GLTFLoader().loadAsync(url)).scene;
  } catch { return null; }
}

/** A creature model dressed in the game's toon look and outline; its named nodes (leg_*, wing_*, tail, ear_*) stay separate so they can move. */
export async function loadModel(kind: string): Promise<THREE.Object3D | null> {
  const root = await fetchScene(MODEL_ID[kind] ?? kind);
  const meshes: THREE.Mesh[] = [];
  root?.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
  for (const m of meshes) {
    const src = m.material as THREE.MeshStandardMaterial;
    m.material = new THREE.MeshToonMaterial({ color: src.color, vertexColors: !!m.geometry.attributes.color, gradientMap: bands });
    m.add(new THREE.Mesh(m.geometry, ink));
  }
  return root;
}

/** A crop model flattened into one vertex-coloured geometry (node transforms and material colours baked in), so a plot draws it
 *  exactly like a placeholder plant: one shared geometry, one draw call per plant, the shared toon material. */
export async function loadPlantGeometry(id: string): Promise<THREE.BufferGeometry | null> {
  const root = await fetchScene(id);
  if (!root) return null;
  root.updateMatrixWorld(true);
  const parts: THREE.BufferGeometry[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const src = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
    if (!src.attributes.normal) src.computeVertexNormals();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', src.attributes.position.clone());
    g.setAttribute('normal', src.attributes.normal.clone());
    const tint = (m.material as THREE.MeshStandardMaterial).color ?? new THREE.Color(1, 1, 1), vc = src.attributes.color;
    const n = src.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([tint.r * (vc ? vc.getX(i) : 1), tint.g * (vc ? vc.getY(i) : 1), tint.b * (vc ? vc.getZ(i) : 1)], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g.applyMatrix4(m.matrixWorld));
  });
  return parts.length ? mergeGeometries(parts) : null;
}
