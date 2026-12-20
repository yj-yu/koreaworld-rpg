// Standalone Unreal editor input. No engine, SDK, player code or install paths
// are needed to generate the pack. All float records are little endian.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Matrix3, Matrix4, Vector3 } from 'three';
import { inspect } from './catalog.mjs';
import { stageScene } from './stage.mjs';
import { texturePack } from './ue-textures.mjs';
import { writeCurrents } from './current.mjs';
import { cookSkips } from './skip-table.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const stride = 14;
export const toUE = (x, y, z) => [-z * 100 || 0, x * 100, y * 100];

// Preserve the glTF winding through conversion and mirrored transforms.
// On double-sided sheets, correct only flat faces that point decisively
// away from their authored light direction. Smooth and one-sided edges
// can intentionally have opposing corner normals and keep their indices.
function alignSheets(data, nv) {
  const first = 16 + nv * stride * 4;
  const at = i => 16 + data.readUInt32LE(i) * stride * 4;
  const read = (v,i) => v.set(data.readFloatLE(i), data.readFloatLE(i+4), data.readFloatLE(i+8));
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), n = new Vector3();
  for (let i = first; i < data.length; i += 12) {
    const x = at(i), y = at(i+4), z = at(i+8);
    read(n,x+12);
    if (!n.lengthSq() || read(b,y+12).distanceToSquared(n) > 1e-10 ||
        read(c,z+12).distanceToSquared(n) > 1e-10) continue;
    read(a,x);
    const normal = read(c,z).sub(a).cross(read(b,y).sub(a)).normalize();
    if (normal.dot(n) >= -.75) continue;
    const index = data.readUInt32LE(i+4);
    data.writeUInt32LE(data.readUInt32LE(i+8),i+4);
    data.writeUInt32LE(index,i+8);
  }
}

export function encodeMesh(node, primitive, textures = false) {
  const p = primitive.getAttribute('POSITION'), normals = primitive.getAttribute('NORMAL');
  const color = primitive.getAttribute('COLOR_0'), uv = primitive.getAttribute('TEXCOORD_0');
  const tags = primitive.getAttribute('TEXCOORD_1'), indices = primitive.getIndices();
  const mat = primitive.getMaterial(), factor = mat?.getBaseColorFactor() ?? [1, 1, 1, 1];
  if (primitive.getMode() !== 4 || primitive.listTargets().length || node.getSkin() ||
      (mat && (mat.getAlphaMode() !== 'OPAQUE' || mat.listExtensions().some(e =>
        !['KHR_materials_emissive_strength', 'KHR_materials_specular', 'KHR_materials_ior'].includes(e.extensionName)) ||
        (!textures && (mat.getNormalTexture() || mat.getEmissiveTexture() || mat.getOcclusionTexture() ||
        mat.getBaseColorTexture() || mat.getMetallicRoughnessTexture())))))
    throw Error('use an authored UE asset for unsupported textures, transparent, animated or non-triangle content: ' + node.getName());
  const transform = new Matrix4().fromArray(node.getWorldMatrix());
  const normalMatrix = new Matrix3().getNormalMatrix(transform);
  const nv = p.getCount(), ni = indices?.getCount() ?? nv;
  if (!nv || !ni || ni % 3 || !transform.determinant()) throw Error('invalid topology or transform');
  const data = Buffer.alloc(16 + 4 * (nv * stride + ni));
  data.write('KWM1');
  data.writeUInt32LE(nv, 4);
  data.writeUInt32LE(ni, 8);
  data.writeUInt32LE(stride, 12);
  let at = 16;
  const write = v => {
    if (!Number.isFinite(Math.fround(v))) throw Error('invalid mesh channel');
    data.writeFloatLE(v, at);
    at += 4;
  };
  const v = new Vector3(), scratch = [], tmp = [0, 0], base = [1, 1, 1, 1];
  for (let i = 0; i < nv; i++) {
    v.fromArray(p.getElement(i, scratch)).applyMatrix4(transform);
    write(-v.z * 100); write(v.x * 100); write(v.y * 100);
    if (normals) v.fromArray(normals.getElement(i, scratch)).applyNormalMatrix(normalMatrix);
    else v.set(0, 0, 0);
    write(-v.z); write(v.x); write(v.y);
    for (const attr of [uv, tags]) {
      if (attr) attr.getElement(i, tmp);
      write(attr ? tmp[0] : 0); write(attr ? tmp[1] : 0);
    }
    if (color) color.getElement(i, base);
    for (let k = 0; k < 4; k++) write(factor[k] * (base[k] ?? 1));
  }
  const flipped = transform.determinant() < 0;
  for (let i = 0; i < ni; i++) {
    const n = flipped && i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i;
    const index = indices?.getScalar(n) ?? n;
    if (!Number.isInteger(index) || index < 0 || index >= nv) throw Error('index outside mesh');
    data.writeUInt32LE(index, at);
    at += 4;
  }
  if (normals && mat?.getDoubleSided()) alignSheets(data,nv);
  return data;
}

// Hand-authored native art may use its own textures, materials and Nanite.
// Resolve an asset package by name only, never an arbitrary object or command.
export async function authoredVariant(rule, tier, base) {
  const sourceHash = sha(base);
  if (!['detail', 'ultra'].includes(tier) || rule?.baseSha256 !== sourceHash ||
      !/^\/Game\/KOOP\/Art\/(?:[A-Za-z0-9_]+\/)*[A-Za-z0-9_]+$/.test(rule.package) ||
      ![rule.license, rule.credit].every(s => typeof s === 'string' && s.trim()))
    throw Error('invalid or stale native asset override');
  const { bounds: [x, y, z, X, Y, Z] } = await inspect(base);
  return { tier, sourceHash, package: rule.package, license: rule.license, credit: rule.credit,
    min: toUE(x, y, Z), max: toUE(X, Y, z), parts: [] };
}

export async function exportUnreal(out, art = JSON.parse(readFileSync(new URL('unreal-variants.json', import.meta.url)))) {
  const manifest = stageScene(out);
  const pack = join(out, 'Unreal'), geom = join(pack, 'Meshes');
  mkdirSync(geom, { recursive: true });
  const textures = texturePack(pack);
  const rivers = [];
  const read = entry => {
    const bytes = readFileSync(join(out, 'data', entry.path));
    if (sha(bytes) !== entry.sha256) throw Error('invalid source digest');
    return bytes;
  };
  const product = { schema: 1, world: manifest.world, coordinates: ['north', 'east', 'up'], unit: 'cm',
    metadata: manifest.metadata, share: manifest.share, tiers: manifest.tiers, light: manifest.light, entrance: manifest.entrance,
    groups: [], layout: JSON.parse(read(manifest.props)), days: JSON.parse(read(manifest.replay)) };
  let triangles = 0, count = 0;
  async function parts(id, tier, entry, category) {
    const doc = await io.readBinary(read(entry)), source = doc.getRoot();
    if (source.listScenes().length !== 1 || source.listAnimations().length) throw Error('expected a static scene');
    const parts = [], nodes = [];
    source.listScenes()[0].traverse(node => { nodes.push(node); });
    for (const node of nodes) {
      for (const prim of node.getMesh()?.listPrimitives() ?? []) {
        const surface = await textures(prim);
        if (surface.maps && category === 'map') throw Error('map layers have dedicated shaders');
        const bytes = encodeMesh(node, prim, !!surface.maps);
        const mat = prim.getMaterial();
        const material = category === 'map' ? mat?.getName() : 'prop';
        if (!['prop','terrain','road','wall','shop','glass','det','water'].includes(material)) throw Error('unknown surface');
        const ior = mat?.getExtension('KHR_materials_ior')?.getIOR() ?? 1.5;
        const spec = mat?.getExtension('KHR_materials_specular');
        const specular = ((ior - 1) / (ior + 1)) ** 2 * (spec?.getSpecularFactor() ?? 1) / 0.08;
        const strength = mat?.getExtension('KHR_materials_emissive_strength')?.getEmissiveStrength() ?? 1;
        const indexCount = bytes.readUInt32LE(8);
        triangles += indexCount / 3;
        count++;
        const part = { material, ...surface, sourceNode: node.getName(), vertices: bytes.readUInt32LE(4),
          indices: indexCount, recalcNormals: !prim.getAttribute('NORMAL'),
          roughness: mat?.getRoughnessFactor() ?? 0.8, metal: mat?.getMetallicFactor() ?? 0,
          specular, emission: (mat?.getEmissiveFactor() ?? [0, 0, 0]).map(v => v * strength), twoSided: mat?.getDoubleSided() ?? false,
          nanite: material !== 'water' && indexCount >= 1536 };
        parts.push(part);
        if (material === 'water') rivers.push({ part, bytes });
        else saveMesh(part, bytes);
      }
    }
    if (!parts.length) throw Error('empty mesh ' + id);
    return { tier, sourceHash: entry.sha256, credit: entry.credit ?? 'KO-OP', license: entry.license ?? 'Review LICENSE-DATA.md', parts };
  }
  function saveMesh(part, bytes) {
    // Hash the final UV channels. Different build settings must not alias a cached mesh.
    part.hash = sha(bytes);
    part.name = 'SM_1_' + part.material + (part.twoSided ? '_Both_' : '_Front_') +
      part.hash.slice(0, 24) + (part.maps ? '_P' + part.surfaceKey : '');
    writeFileSync(join(geom, part.name + '.kwm'), bytes);
  }
  for (const [id, entry] of [['centre', manifest.tile], ['context', manifest.context], ['banks', manifest.banks]]) {
    product.groups.push({ id, category: 'map', variants: [await parts(id, 'base', entry, 'map')] });
  }
  const channels = writeCurrents(rivers.map(({ bytes }) => bytes));
  for (const { part, bytes } of rivers) saveMesh(part, bytes);
  console.log('Estimated surface drift, connected reaches:', channels);
  for (const [id, assets] of Object.entries(manifest.assets)) {
    const variants = [];
    const rules = art[id] ?? {};
    if (Object.keys(rules).some(k => !['detail', 'ultra'].includes(k))) throw Error('unknown native art tier for ' + id);
    for (const tier of manifest.tiers) {
      if (rules[tier]) variants.push(await authoredVariant(rules[tier], tier, read(assets.base)));
      if (assets[tier]) variants.push(await parts(id, tier, assets[tier], 'prop'));
    }
    product.groups.push({ id, category: id === manifest.light ? 'studio' : 'prop', variants });
  }
  const skips = cookSkips(product.metadata.shore);
  product.skipTable = sha(skips);
  writeFileSync(join(pack, 'Skips.kws'), skips);
  writeFileSync(join(pack, 'World.json'), JSON.stringify(product));
  console.log('UE editor input:', product.groups.length, 'groups,', count, 'parts,', triangles, 'source triangles');
  return product;
}

if (import.meta.main)
  await exportUnreal(join(root, 'out/pc-ue'));
