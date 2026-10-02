// Checks every public/models/*.glb against the model contract (DESIGN.md appendix J): triangle budget, named nodes the game
// animates, nothing the loader cannot read. Reads the glTF JSON chunk directly, so it needs no browser. Run by `npm test`.
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const DIR = 'public/models';
const crops = new Set((JSON.parse(readFileSync('src/content/crops.json', 'utf8')) as { id: string }[]).map((c) => c.id));
const BUDGET = { creature: 1500, crop: 400 };

interface Gltf {
  nodes?: { name?: string; mesh?: number }[];
  meshes?: { primitives: { indices?: number; mode?: number; attributes: Record<string, number> }[] }[];
  accessors?: { count: number }[];
  textures?: unknown[];
  extensionsRequired?: string[];
}

let bad = 0;
const files = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith('.glb')) : [];
if (!files.length) console.log('models: none in public/models (placeholders are used)');
for (const f of files) {
  const id = f.slice(0, -4), buf = readFileSync(`${DIR}/${f}`), problems: string[] = [];
  if (buf.readUInt32LE(0) !== 0x46546c67 || buf.readUInt32LE(16) !== 0x4e4f534a) { console.log(`models: ${f} is not a .glb file`); bad++; continue; }
  const g = JSON.parse(buf.toString('utf8', 20, 20 + buf.readUInt32LE(12))) as Gltf;
  const trisOf = (mesh: number) => g.meshes![mesh].primitives.reduce((a, p) => a + ((p.mode ?? 4) === 4 ? g.accessors![p.indices ?? p.attributes.POSITION].count / 3 : 0), 0);
  const nodes = g.nodes ?? [], tris = nodes.reduce((a, n) => a + (n.mesh !== undefined ? trisOf(n.mesh) : 0), 0);
  const names = nodes.map((n) => n.name ?? '').filter((n) => /^(leg_|wing_|ear_|tail)/.test(n));
  const isCrop = crops.has(id), budget = isCrop ? BUDGET.crop : BUDGET.creature;
  if (tris > budget) problems.push(`${tris} triangles, over the ${budget} budget`);
  if (g.extensionsRequired?.length) problems.push(`needs ${g.extensionsRequired.join(', ')} (export uncompressed)`);
  if (!isCrop && id !== 'slime' && !names.some((n) => n.startsWith('leg_'))) problems.push('no leg_* nodes, so it will slide instead of walk');
  const notes = [g.textures?.length ? 'textures are ignored' : '', isCrop ? '' : `moving parts: ${names.join(' ') || 'none'}`].filter(Boolean).join('; ');
  console.log(`models: ${f} ${tris} triangles (budget ${budget})${notes ? `; ${notes}` : ''}${problems.length ? `; PROBLEM: ${problems.join('; ')}` : ''}`);
  bad += problems.length;
}
if (bad) { console.error(`models: ${bad} problem(s)`); process.exit(1); }
