// Offline only. Keep PC files and even the variant lookup out of the web build.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const hash = data => createHash('sha256').update(data).digest('hex');
export const tiers = ['base', 'detail', 'ultra'];

function* models(dir) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* models(path);
    else if (entry.isFile() && entry.name.endsWith('.glb')) yield path;
  }
}

// The first importer supports static props only. Never replace gameplay bounds,
// sockets, placement, collision or behavior with values from an art pack.
export async function inspect(bytes, id) {
  // Editors can restore a layout and select validated models offline with
  // stock Node. Load the authoring dependencies only to inspect new geometry.
  const { getBounds } = await import('@gltf-transform/core');
  const { readModel } = await import('./gltf.mjs');
  const doc = await readModel(bytes, id);
  const r = doc.getRoot(), scenes = r.listScenes();
  if (scenes.length !== 1 || r.listSkins().length || r.listAnimations().length || r.listCameras().length)
    throw Error('expected a single static scene');
  let triangles = 0;
  scenes[0].traverse(node => {
    for (const p of node.getMesh()?.listPrimitives() || []) {
      const vertices = p.getAttribute('POSITION'), indices = p.getIndices();
      if (p.getMode() !== 4 || !vertices || p.listTargets().length) throw Error('expected static triangles');
      const count = indices?.getCount() ?? vertices.getCount();
      if (!count || count % 3 || indices?.getArray().some(i => i >= vertices.getCount()))
        throw Error('invalid triangle indices');
      for (const a of p.listAttributes()) {
        if (a.getCount() !== vertices.getCount() || !a.getArray().every(Number.isFinite)) throw Error('invalid attributes');
      }
      triangles += count / 3;
    }
  });
  const { min, max } = getBounds(scenes[0]);
  if (!triangles || ![...min, ...max].every(Number.isFinite)) throw Error('empty or invalid geometry');
  return { bounds: [...min, ...max], triangles };
}

export async function catalog(base = join(root, 'public'), packs = join(root, 'out/pc'), rules = JSON.parse(readFileSync(new URL('variants.json', import.meta.url)))) {
  const assets = Object.create(null), rejected = [];
  const key = (dir, path) => relative(dir, path).split(sep).join('/').slice(0, -4);
  for (const path of [...models(base)].sort()) {
    const id = key(base, path);
    assets[id] = { base: { file: 'public/' + id + '.glb', sha256: hash(readFileSync(path)) } };
  }
  for (const tier of tiers.slice(1)) {
    const dir = join(packs, tier);
    for (const path of [...models(dir)].sort()) {
      const id = key(dir, path);
      try {
        const asset = assets[id], rule = rules[id]?.[tier];
        if (!asset) throw Error('unknown base');
        if (![rule?.license, rule?.credit].every(s => typeof s === 'string' && s.trim()) ||
            rule.baseSha256 !== asset.base.sha256) throw Error('unregistered or stale variant');
        const bytes = readFileSync(path);
        // A former web upgrade can now ship verbatim in the base game.
        // Leave installed art on disk without cooking a duplicate tier.
        if (rule.webSha256 === asset.base.sha256 && hash(bytes) === rule.webSha256) continue;
        const detail = await inspect(bytes, id);
        const source = await inspect(readFileSync(join(base, id + '.glb')),id);
        if (source.bounds.some((v, i) => Math.abs(v - detail.bounds[i]) > .002)) throw Error('bounds or pivot differ by more than 2 mm');
        asset[tier] = { file: 'out/pc/' + tier + '/' + id + '.glb', sha256: hash(bytes), ...detail,
          license: rule.license, credit: rule.credit };
      } catch (error) {
        rejected.push({ tier, id, reason: error.message });
      }
    }
  }
  return { schema: 1, assets, rejected };
}

// Resolve again at load time so removing an optional pack needs no save migration.
export function resolveAsset(asset, tier, read = file => readFileSync(join(root, file))) {
  if (!tiers.includes(tier)) throw Error('unknown tier');
  for (let i = tiers.indexOf(tier); i >= 0; i--) {
    const entry = asset[tiers[i]];
    if (!entry) continue;
    try {
      const bytes = read(entry.file);
      if (hash(bytes) === entry.sha256) return { tier: tiers[i], bytes };
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  throw Error('missing or corrupt base and no usable variant');
}

if (import.meta.main) {
  const data = await catalog();
  mkdirSync(join(root, 'out/pc'), { recursive: true });
  writeFileSync(join(root, 'out/pc/catalog.json'), JSON.stringify(data, null, 2) + '\n');
  console.log(Object.fromEntries(tiers.map(tier => [tier, Object.values(data.assets).filter(a => a[tier]).length])));
  if (data.rejected.length) {
    console.error(data.rejected);
    process.exitCode = 1;
  }
}
