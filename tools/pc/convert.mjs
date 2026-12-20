// Offline GLB staging only. No files in public/ are modified.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { join as combine, normals, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { inspectGlb, checkGlbStats } from '../../public/contribute/asset-checks.mjs';
import { inspect, resolveAsset } from './catalog.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));

// Lossy preview for solid-colour static props. Retain emissive materials,
// bake other base colours into one material and keep authoring nodes intact.
export async function webCandidate(bytes) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const source = await inspect(bytes);
  const doc = await io.readBinary(bytes), r = doc.getRoot();
  if (r.listTextures().length || r.listAnimations().length || r.listSkins().length)
    throw Error('only untextured static props are supported');
  const shared = doc.createMaterial('Matte').setMetallicFactor(.15).setRoughnessFactor(.6);
  for (const mesh of r.listMeshes()) for (const p of mesh.listPrimitives()) {
    const mat = p.getMaterial();
    if (!mat || mat.getAlphaMode() !== 'OPAQUE' || p.listTargets().length || p.getAttribute('COLOR_0'))
      throw Error('expected opaque solid materials without morphs or vertex colours');
    p.setAttribute('NORMAL', null);
    if (mat.getEmissiveFactor().some(Boolean)) continue;
    const rgb = mat.getBaseColorFactor().slice(0, 3).map(x => Math.round(255 * x));
    const colors = new Uint8Array(3 * p.getAttribute('POSITION').getCount());
    for (let i = 0; i < colors.length; i += 3) colors.set(rgb, i);
    p.setAttribute('COLOR_0', doc.createAccessor().setType('VEC3').setArray(colors)
      .setNormalized(true).setBuffer(r.listBuffers()[0]));
    p.setMaterial(shared);
  }
  await MeshoptSimplifier.ready;
  await doc.transform(combine({ keepMeshes: true }), weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio: .16, error: .002 }), normals(), weld(), prune({ keepExtras: true }));
  const result = await io.writeBinary(doc);
  const simplified = await inspect(result);
  if (source.bounds.some((v, i) => Math.abs(v - simplified.bounds[i]) > .002))
    throw Error('simplification changed the bounds by more than 2 mm');
  const checks = checkGlbStats(inspectGlb(result), 'prop', 'candidate.glb');
  if (checks.errors.length) throw Error(checks.errors.join('\n'));
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [target, id, tier = 'ultra'] = process.argv.slice(2);
  if (!['pc', 'web'].includes(target) || !/^[\w-]+(?:\/[\w-]+)*$/.test(id || ''))
    throw Error('usage: node tools/pc/convert.mjs pc|web models/name [base|detail|ultra]');
  const { assets } = JSON.parse(readFileSync(join(root, 'out/pc/catalog.json')));
  if (!Object.hasOwn(assets, id)) throw Error('unknown model ID');
  const source = resolveAsset(assets[id], tier);
  const entry = assets[id][source.tier];
  if (target === 'web' && source.tier === 'base') throw Error('no approved PC source, use the existing web model');
  const bytes = target === 'pc' ? source.bytes : await webCandidate(source.bytes);
  const file = join(root, 'out', target + '-staging', id + '.glb');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, bytes);
  writeFileSync(file + '.json', JSON.stringify({ id, requested: tier, selected: source.tier, source: entry,
    reviewRequired: true, bytes: bytes.length }, null, 2) + '\n');
  console.log(id, source.tier, '->', target, bytes.length, 'bytes');
}
