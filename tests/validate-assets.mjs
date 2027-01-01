#!/usr/bin/env node
// Unit tests for scripts/validate-assets.mjs using synthetic GLBs built in memory (no files committed).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { checkLocalGlb, inspectGlb, checkGlbStats, checkTexture, checkManifest, KINDS } from '../scripts/validate-assets.mjs';
import { makeZip, readZip, checkPackage } from '../public/contribute/asset-checks.mjs';
import { intake } from '../scripts/asset-intake.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

// Box from (x0,y0,z0) to (x1,y1,z1), optional extras for the glTF json.
function boxGlb({ min = [-0.5, 0, -0.5], max = [0.5, 1, 0.5], name = 'Bench', extUsed = [], copies = 1, png = null, pack = null, quantized = false } = {}) {
  const P = [], I = [];
  for (let c = 0; c < 8; c++) P.push(c & 1 ? max[0] : min[0], c & 2 ? max[1] : min[1], c & 4 ? max[2] : min[2]);
  const faces = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
  for (const [a, b, c, d] of faces) I.push(a, b, c, a, c, d);
  const pos = Buffer.from((quantized ? new Int16Array(P) : new Float32Array(P)).buffer), idx = Buffer.from(new Uint16Array(I).buffer);
  const parts = [pos, idx]; if (png) parts.push(png);
  const pad = b => b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]) : b;
  let off = 0; const views = parts.map(b => { const v = { buffer: 0, byteOffset: off, byteLength: b.length }; off += pad(b).length; return v; });
  let bin = Buffer.concat(parts.map(pad));
  const json = {
    asset: { version: '2.0', generator: 'test' }, scene: 0, scenes: [{ nodes: [...Array(copies).keys()] }],
    nodes: [...Array(copies)].map((_, i) => ({ mesh: 0, name: name + i })),
    meshes: [{ name, primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
    materials: [{ name: 'Mat', pbrMetallicRoughness: png ? { baseColorTexture: { index: 0 } } : {} }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 8, type: 'VEC3', min, max }, { bufferView: 1, componentType: 5123, count: I.length, type: 'SCALAR' }],
    bufferViews: views, buffers: [{ byteLength: bin.length }],
  };
  if (quantized) {
    Object.assign(json.accessors[0], { componentType: 5122, normalized: true });
    Object.assign(json.nodes[0], { translation: [0, 124, 0], scale: [32, 130, 18] });
    json.extensionsUsed = json.extensionsRequired = ['KHR_mesh_quantization'];
  }
  if (png) { json.images = [{ bufferView: 2, mimeType: 'image/png', name: 'atlas' }]; json.textures = [{ source: 0 }]; }
  if (extUsed.length) json.extensionsUsed = extUsed;
  if (pack) bin = pack(json, bin);
  let js = Buffer.from(JSON.stringify(json)); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
  const h = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8);
  h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([h, jh, js, bh, bin]);
}
const pngHeader = (w, h) => { const b = Buffer.alloc(33); b.writeUInt32BE(0x89504e47, 0); b.writeUInt32BE(0x0d0a1a0a, 4); b.writeUInt32BE(13, 8); b.write('IHDR', 12); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };

let n = 0;
const t = (name, fn) => { fn(); n++; console.log('  ok', name); };
const check = (buf, kind = 'prop') => checkGlbStats(inspectGlb(buf), kind, 'x.glb');

t('good prop passes with correct stats', () => {
  const st = inspectGlb(boxGlb());
  assert.equal(st.tris, 12); assert.equal(st.drawCalls, 1);
  assert.deepEqual(st.min, [-0.5, 0, -0.5]); assert.deepEqual(st.max, [0.5, 1, 0.5]);
  assert.deepEqual(checkGlbStats(st, 'prop', 'x.glb').errors, []);
});
t('quantized bounds are normalized before root transforms, including signed minimum', () => {
  const st = inspectGlb(boxGlb({ quantized: true, min: [-32767, -32768, -32767], max: [32767, 32767, 32767] }));
  assert.deepEqual(st.min, [-32, -6, -18]);
  assert.deepEqual(st.max, [32, 254, 18]);
});
t('centimeter export (100x too big) fails', () => assert.match(check(boxGlb({ min: [-50, 0, -50], max: [50, 100, 50] })).errors.join(), /meters/));
t('model sunk below the skirt fails, floating warns', () => {
  assert.match(check(boxGlb({ min: [-0.5, -5, -0.5], max: [0.5, -4, 0.5] })).errors.join(), /base on y=0/);
  const r = check(boxGlb({ min: [-0.5, 2, -0.5], max: [0.5, 3, 0.5] }));
  assert.equal(r.errors.length, 0); assert.match(r.warnings.join(), /floats/);
});
t('origin outside the footprint fails', () => assert.match(check(boxGlb({ min: [3, 0, 3], max: [4, 1, 4] })).errors.join(), /origin/));
t('Draco compression fails, unknown material extension warns', () => {
  assert.match(check(boxGlb({ extUsed: ['KHR_draco_mesh_compression'] })).errors.join(), /Draco/);
  const r = check(boxGlb({ extUsed: ['KHR_materials_clearcoat'] }));
  assert.equal(r.errors.length, 0); assert.match(r.warnings.join(), /clearcoat/);
});
// A tiny, real packed index stream. The validator must decode every compressed
// view in a runtime hero, but it must never accept a compressed source upload.
{
  const { MeshoptEncoder } = await import('meshoptimizer');
  await MeshoptEncoder.ready;
  const hero = path.join(ROOT, 'public/models/heroes/box.glb');
  const packed = edit => boxGlb({ extUsed: ['EXT_meshopt_compression'], pack(json, bin) {
    const view = json.bufferViews[1];
    const src = bin.subarray(view.byteOffset);
    const enc = MeshoptEncoder.encodeGltfBuffer(src, 36, 2, 'TRIANGLES');
    const ext = { buffer: 0, byteOffset: view.byteOffset, byteLength: enc.length, mode: 'TRIANGLES', count: 36, byteStride: 2 };
    view.extensions = { EXT_meshopt_compression: ext };
    view.buffer = 1; view.byteOffset = 0;
    json.buffers.push({ byteLength: src.length, extensions: { EXT_meshopt_compression: { fallback: true } } });
    json.extensionsRequired = [...json.extensionsUsed];
    const bytes = Buffer.concat([bin.subarray(0, ext.byteOffset), enc, Buffer.alloc((-enc.length) & 3)]);
    json.buffers[0].byteLength = bytes.length;
    edit?.(ext, bytes, json);
    return bytes;
  } });
  const valid = packed();
  const lint = (buf, file = hero, kind = 'landmark') => checkLocalGlb(buf, file, kind);
  const ok = await lint(valid);
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.stats.bytes, valid.length);
  assert.equal(ok.stats.tris, 12);
  assert.match(check(valid, 'landmark').errors.join(), /EXT_meshopt_compression/);
  assert.match((await lint(valid, path.join(ROOT, 'draft.glb'))).errors.join(), /EXT_meshopt_compression/);
  assert.match((await lint(valid, hero, 'prop')).errors.join(), /EXT_meshopt_compression/);
  assert.match((await lint(packed((e, b, j) => j.extensionsUsed.push('KHR_draco_mesh_compression')))).errors.join(), /Draco/);
  for (const bad of [
    boxGlb({ extUsed: ['EXT_meshopt_compression'] }),
    packed((e, b) => { b[e.byteOffset] = 0; }),
    packed(e => { e.byteOffset = -1; }),
    packed(e => { e.count = 2 ** 40; }),
    packed(e => { e.filter = 'OCTAHEDRAL'; })
  ]) assert.match((await lint(bad)).errors.join(), /invalid EXT_meshopt_compression extension/);
  n++; console.log('  ok packed heroes require a valid stream and leave upload rules intact');
}
t('draw call budget per kind', () => {
  assert.match(check(boxGlb({ copies: KINDS.prop.maxMeshes + 1 })).errors.join(), /draw calls/);
  assert.equal(check(boxGlb({ copies: KINDS.prop.maxMeshes + 1, min: [-5, 0, -5], max: [5, 10, 5] }), 'landmark').errors.length, 0);
});
t('embedded texture size limit per kind', () => {
  assert.match(check(boxGlb({ png: pngHeader(1024, 1024) })).errors.join(), /max 512px/);
  assert.equal(check(boxGlb({ png: pngHeader(512, 512) })).errors.length, 0);
});
t('brand names in node names fail', () => assert.match(check(boxGlb({ name: 'Starbucks_Sign' })).errors.join(), /brand/));
t('textures must be power of two and small', () => {
  assert.equal(checkTexture(pngHeader(512, 512), 'a.png').errors.length, 0);
  assert.match(checkTexture(pngHeader(600, 512), 'a.png').errors.join(), /power of two/);
  assert.match(checkTexture(pngHeader(2048, 2048), 'a.png').errors.join(), /max 1024/);
});
t('manifest rules: license, provenance, noBrands, origin, path', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'va-'));
  fs.mkdirSync(path.join(tmp, 'models/heroes'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'models/test-bench.glb'), boxGlb());
  fs.writeFileSync(path.join(tmp, 'models/heroes/test-gate.glb'), boxGlb({ min: [-5, 0, -5], max: [5, 10, 5] }));
  const fp = id => path.join(ROOT, 'contributions/assets', id + '.json');
  const good = { id: 'test-bench', kind: 'prop', files: ['models/test-bench.glb'], license: 'CC0-1.0', author: 'tester', ownWork: true, noBrands: true };
  assert.deepEqual(checkManifest(fp('test-bench'), good, tmp).errors, []);
  assert.match(checkManifest(fp('test-bench'), { ...good, license: 'CC-BY-NC-4.0' }, tmp).errors.join(), /license/);
  assert.match(checkManifest(fp('test-bench'), { ...good, license: 'CC-BY-4.0' }, tmp).errors.join(), /attribution/);
  assert.match(checkManifest(fp('test-bench'), { ...good, license: 'CC-BY-SA-4.0' }, tmp).errors.join(), /attribution/);
  assert.deepEqual(checkManifest(fp('test-bench'), { ...good, license: 'CC-BY-SA-4.0', attribution: 'KO-OP (yj-yu/koreaworld-rpg)' }, tmp).errors, []);
  assert.match(checkManifest(fp('test-bench'), { ...good, ownWork: false }, tmp).errors.join(), /sourceUrl/);
  assert.match(checkManifest(fp('test-bench'), { ...good, noBrands: false }, tmp).errors.join(), /noBrands/);
  assert.match(checkManifest(fp('other'), good, tmp).errors.join(), /file name/);
  assert.match(checkManifest(fp('test-bench'), { ...good, files: ['zones/test-bench.glb'] }, tmp).errors.join(), /public\/models/);
  const lm = { ...good, id: 'test-gate', kind: 'landmark', files: ['models/heroes/test-gate.glb'] };
  assert.match(checkManifest(fp('test-gate'), lm, tmp).errors.join(), /origin/);
  assert.deepEqual(checkManifest(fp('test-gate'), { ...lm, origin: [126.97, 37.57] }, tmp).errors, []);
  fs.rmSync(tmp, { recursive: true, force: true });
});
t('guide states the same budgets as the validator', () => {
  const doc = fs.readFileSync(path.join(ROOT, 'docs/CONTRIBUTING-ASSETS.md'), 'utf8');
  for (const [k, K] of Object.entries(KINDS)) {
    const row = doc.split("\n").find(l => l.startsWith(`| ${k} |`));
    assert.ok(row, `budget row for ${k} in docs/CONTRIBUTING-ASSETS.md`);
    assert.ok(row.includes(`${K.maxBytes / 1024} KB`), `${k} size ${K.maxBytes / 1024} KB in guide`);
    if (K.maxTris) assert.ok(row.includes(K.maxTris.toLocaleString('en-US')), `${k} tris ${K.maxTris} in guide`);
    assert.ok(row.includes(`${K.maxTexPx}`), `${k} texture px in guide`);
  }
});
t('upload package: zip roundtrip, intake accepts a good package', () => {
  const doc = { id: 'zz-test-bench', kind: 'prop', files: ['models/zz-test-bench.glb'], license: 'CC0-1.0', author: '', ownWork: true, noBrands: true };
  const zip = makeZip([{ name: 'contributions/assets/zz-test-bench.json', data: JSON.stringify(doc) }, { name: 'public/models/zz-test-bench.glb', data: boxGlb() }]);
  const inflate = (r, size) => zlib.inflateRawSync(r, { maxOutputLength: size + 16 });
  assert.equal(readZip(zip, inflate).length, 2);
  const r = intake(zip, { author: 'issue-author' });
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.files.map(f => f.path), ['contributions/assets/zz-test-bench.json', 'public/models/zz-test-bench.glb']);
  assert.equal(JSON.parse(new TextDecoder().decode(r.files[0].data)).author, 'issue-author');
});
t('upload package: unsafe paths, extra files and taken ids are rejected', () => {
  const doc = { id: 'zz-test-bench', kind: 'prop', files: ['models/zz-test-bench.glb'], license: 'CC0-1.0', author: 'a', ownWork: true, noBrands: true };
  const r = checkPackage([{ name: 'a.json', data: new TextEncoder().encode(JSON.stringify(doc)) }, { name: 'zz-test-bench.glb', data: boxGlb() },
    { name: '../../.github/workflows/x.yml', data: new Uint8Array(1) }, { name: 'run.sh', data: new Uint8Array(1) }]);
  assert.match(r.report.errors.join(), /unsafe path/); assert.match(r.report.errors.join(), /not accepted/);
  const taken = { ...doc, id: 'park-bench-illustrative-front-stretcher-gussets-vc', files: ['models/park-bench-illustrative-front-stretcher-gussets-vc.glb'] };
  if (fs.existsSync(path.join(ROOT, 'public/models/park-bench-illustrative-front-stretcher-gussets-vc.glb'))) {
    const z = makeZip([{ name: 'm.json', data: JSON.stringify(taken) }, { name: 'park-bench-illustrative-front-stretcher-gussets-vc.glb', data: boxGlb() }]);
    assert.match(intake(z).errors.join(), /already exists/);
  }
  assert.match(checkPackage([{ name: 'x.glb', data: boxGlb() }]).report.errors.join(), /exactly one manifest/);
});
console.log(`[validate-assets tests] ${n} passed`);
