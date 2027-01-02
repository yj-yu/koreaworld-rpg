// The distant shell and the close details share one index list.
import { unpack, mark, detect } from '../scripts/asset-mark.mjs';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { buildGlbBuffer, parseGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
import { deliveryHeroes, plainHeroes, packHeroVertices } from '../scripts/lib/pack-hero-vertices.mjs';
import { MeshoptDecoder } from '../public/lib/meshopt_decoder.js';

const key = 'EXT_meshopt_compression';
function decoded({ json, bin }, i) {
  const v = json.bufferViews[i], e = v.extensions?.[key];
  if (!e) return bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength);
  assert.equal(e.mode, 'ATTRIBUTES');
  assert.equal(e.count * e.byteStride, v.byteLength);
  const bytes = Buffer.alloc(v.byteLength);
  MeshoptDecoder.decodeGltfBuffer(bytes, e.count, e.byteStride,
    bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode);
  return bytes;
}

// Plain indices and image bytes can precede, follow or separate attributes.
const indices = Buffer.from([0,0,1,0,2,0,1,0,2,0,3,0]);
const data = Buffer.from(Array.from({length: 20 * 512}, (_, i) => ((i % 20) * 11 + Math.floor(i / 240)) & 255));
const tail = Buffer.from('atlas!');
const bin = Buffer.concat([indices, data, tail]);
const header = {
  buffers: [{byteLength: bin.length}],
  bufferViews: [
    {buffer: 0, byteOffset: 0, byteLength: indices.length, target: 34963},
    {buffer: 0, byteOffset: indices.length, byteLength: data.length, byteStride: 20, target: 34962},
    {buffer: 0, byteOffset: indices.length + data.length, byteLength: tail.length},
  ],
};
const plain = buildGlbBuffer(header, bin);
const packed = await packHeroVertices(plain);
assert.ok(packed.length < plain.length);
const roundTrip = parseGlbBuffer(packed);
for (const [i, expected] of [indices, data, tail].entries()) assert.deepEqual(decoded(roundTrip, i), expected);
assert.equal(await packHeroVertices(packed), packed);
header.bufferViews[2].byteOffset -= 4;
await assert.rejects(packHeroVertices(buildGlbBuffer(header, bin)), /overlapping/);

header.bufferViews[2].byteOffset += 4;
const more = Buffer.alloc(512 * 4, 127);
const second = Buffer.concat([bin, Buffer.alloc(2), more]);
header.buffers[0].byteLength = second.length;
header.bufferViews.unshift({buffer: 0, byteOffset: bin.length + 2, byteLength: more.length,
  byteStride: 4, target: 34962});
const multi = parseGlbBuffer(await packHeroVertices(buildGlbBuffer(header, second)));
for (const [i, expected] of [more, indices, data, tail].entries()) assert.deepEqual(decoded(multi, i), expected);
assert.equal(multi.json.bufferViews[0].byteOffset, data.length);
assert.equal(multi.json.buffers[1].byteLength, data.length + more.length);

// Exercise the same order as the Pages build. A cyclic origin mark only
// touches indices. The vertex pack must keep those bytes, each texture and
// every floor, UV and normal, even on the four separate attribute streams.
let sourceBytes = 0, deliveredBytes = 0;
for (const file of deliveryHeroes) {
  const raw = readFileSync('public/models/heroes/' + file);
  assert.ok(mark(unpack(raw)), file);
  const source = parseGlbBuffer(raw);
  assert.ok(!source.json.extensionsRequired?.includes(key), file);
  const delivered = await packHeroVertices(raw);
  assert.ok(delivered.length < raw.length, file);
  assert.ok(detect(unpack(delivered)), file);
  const asset = parseGlbBuffer(delivered);
  for (const k of ['accessors', 'meshes', 'nodes', 'images', 'materials']) {
    assert.deepEqual(asset.json[k], source.json[k], file);
  }
  assert.equal(asset.json.bufferViews.length, source.json.bufferViews.length);
  for (const [i, view] of asset.json.bufferViews.entries()) {
    assert.ok(decoded(asset, i).equals(decoded(source, i)), file + ' view ' + i);
    if (view.target === 34962) {
      assert.equal(view.buffer, 1);
      assert.ok(view.byteOffset + view.byteLength <= asset.json.buffers[1].byteLength);
    } else assert.equal(view.buffer, 0);
  }
  sourceBytes += raw.length;
  deliveredBytes += delivered.length;
}
console.log('[PASS] Hero vertices, texture views and marked indices', deliveryHeroes.size, sourceBytes, deliveredBytes);
// Every landmark goes the same way in the Pages build (scripts/asset-mark.mjs): marked, then packed unless it stays plain.
// None is refused, the mark is still read from the packed file, nothing but the vertex views moves, and the bytes of
// every view come back. The views are decoded for every seventh model and for the largest ones: the packer itself
// decodes each view it writes and compares.
{
  const dir = 'public/models/heroes', names = readdirSync(dir).filter(f => f.endsWith('.glb')).sort();
  const sizes = new Map(names.map(f => [f, readFileSync(join(dir, f)).length]));
  const large = new Set([...sizes].sort((a, b) => b[1] - a[1]).slice(0, 24).map(e => e[0]));
  let all = 0, delivered = 0, packed = 0, marked = 0, plain = 0, opened = 0;
  for (const [i, file] of names.entries()) {
    const raw = readFileSync(join(dir, file));
    all += raw.length;
    if (!mark(unpack(raw))) { delivered += raw.length; continue; } // compressed at the source, or no index list long enough: left as it is
    marked++;
    if (plainHeroes.has(file)) { plain++; delivered += raw.length; continue; }
    const out = await packHeroVertices(raw); // a refusal fails here
    delivered += out.length;
    if (out === raw) continue;
    packed++;
    assert.ok(out.length < raw.length, file);
    assert.ok(detect(unpack(out)), file + ': the mark is lost');
    const source = parseGlbBuffer(raw), asset = parseGlbBuffer(out);
    for (const k of ['accessors', 'meshes', 'nodes', 'images', 'materials', 'textures', 'samplers', 'scenes', 'animations', 'skins']) assert.deepEqual(asset.json[k], source.json[k], file + ' ' + k);
    assert.equal(asset.json.bufferViews.length, source.json.bufferViews.length, file);
    assert.ok(asset.json.extensionsRequired.includes(key) && asset.json.buffers.length === 2 && asset.json.buffers[1].extensions[key].fallback, file);
    for (const [v, view] of asset.json.bufferViews.entries()) {
      const was = source.json.bufferViews[v];
      assert.deepEqual([view.byteLength, view.byteStride, view.target], [was.byteLength, was.byteStride, was.target], file + ' view ' + v);
      assert.equal(view.buffer, view.extensions ? 1 : 0, file + ' view ' + v);
    }
    if (i % 7 && !large.has(file)) continue;
    opened++;
    for (const v of asset.json.bufferViews.keys()) assert.ok(decoded(asset, v).equals(decoded(source, v)), file + ' view ' + v);
  }
  assert.ok(names.length >= 2800 && marked >= 2400, 'the landmark models were not found: ' + names.length);
  assert.ok(packed >= marked * .85, 'most marked models have vertex views to pack: ' + packed + ' of ' + marked);
  assert.ok(delivered < all * .65, `the web copies take ${delivered} of ${all} bytes`);
  assert.equal(plain, plainHeroes.size, 'a model that stays plain is gone or was renamed');
  console.log(`[PASS] All landmarks: ${packed} of ${names.length} packed, ${(all / 1048576).toFixed(0)} MB -> ${(delivered / 1048576).toFixed(0)} MB, views of ${opened} compared byte by byte`);
}
// Who else opens a landmark model. The game's loader has the decoder. A module that opens one with a loader of its own
// must set the decoder too, or the model stays plain (plainHeroes), or it is not drawn at all.
{
  const own = new Set(['src/landmarks/index.js', 'src/landmarks/palace-detail.js', 'public/project/model-stage.js']); // the loader with the decoder, a caller that is handed that loader, the project page's viewer
  assert.match(readFileSync('src/landmarks/index.js', 'utf8'), /new GLTFLoader\(\)\.setMeshoptDecoder\(MeshoptDecoder\)/);
  assert.match(readFileSync('public/project/model-stage.js', 'utf8'), /new GLTFLoader\(\)\.setMeshoptDecoder\(MeshoptDecoder\)/);
  assert.match(readFileSync('src/landmarks/palace-detail.js', 'utf8'), /lib\.fetchModel\(loader,'models\/heroes\/palace-gate-'\+name\+'\.glb'\)/);
  const files = [];
  const walk = d => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) { if (!/^(?:models|chunks|korea|north|data|people-packs|population-v1|textures|music|sfx|lib)$/.test(e.name)) walk(p); } else if (/\.(?:js|mjs)$/.test(e.name)) files.push(p); } };
  walk('src'); walk('public');
  const others = [];
  for (const f of files) {
    const rel = relative('.', f).split('\\').join('/');
    if (own.has(rel)) continue;
    // In a string, not in a comment: an address that is asked for.
    for (const m of readFileSync(f, 'utf8').matchAll(/['"`]([^'"`\n]*models\/heroes\/[^'"`\n]*)['"`]/g)) others.push([rel, m[1]]);
  }
  assert.ok(others.length >= 1, 'the scan found nothing: ' + files.length + ' files');
  for (const [rel, address] of others) {
    const name = /models\/heroes\/([\w.-]+\.glb)$/.exec(address)?.[1];
    assert.ok(name && plainHeroes.has(name), `${rel} opens "${address}" with a loader of its own. Give that loader the meshopt decoder and name the module in this test, or add the model to plainHeroes in scripts/lib/pack-hero-vertices.mjs.`);
  }
  for (const name of plainHeroes) assert.ok(others.some(([, address]) => address.endsWith('models/heroes/' + name)), name + ' stays plain, but nothing opens it by itself any more');
  console.log('[PASS] Other modules open', others.length, 'landmark by themselves, all kept plain');
}

