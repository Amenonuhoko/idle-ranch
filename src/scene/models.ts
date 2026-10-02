import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { bands, ink } from './toon.ts';

const base = import.meta.env.BASE_URL;
/** Creature kind (as used in content) to the .glb file name the modeler delivers. */
export const MODEL_ID: Record<string, string> = { dragon: 'drake', unicorn: 'unicorn', phoenix: 'phoenix', slime: 'slime' };

/** Loads public/models/<id>.glb if it exists and dresses it in the game's toon look; null means "use the procedural placeholder". */
export async function loadModel(kind: string): Promise<THREE.Object3D | null> {
  const url = `${base}models/${MODEL_ID[kind] ?? kind}.glb`;
  try {
    const head = await fetch(url, { method: 'HEAD' });
    if (!head.ok || (head.headers.get('content-type') ?? '').includes('html')) return null; // SPA fallback means "not there"
    const root = (await new GLTFLoader().loadAsync(url)).scene;
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const src = m.material as THREE.MeshStandardMaterial;
      m.material = new THREE.MeshToonMaterial({ color: src.color, vertexColors: !!m.geometry.attributes.color, gradientMap: bands });
      m.add(new THREE.Mesh(m.geometry, ink));
    });
    return root;
  } catch { return null; }
}
