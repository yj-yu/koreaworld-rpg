// Outdoor AC unit on villa walls (own drawing, scripts/gen-shop-alley-props.mjs, three versions): asset loads, one InstancedMesh
// geometry (draw calls unchanged), budgets. The earlier CC0 model (Poly Haven exterior_aircon_unit) stays in the repository with its licence record. Usage: node tests/cc0-wall-ac-unit.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Scene } from 'three';
import { gunzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { liteGeometryPaths } from '../scripts/lib/lite-geometry-paths.mjs';
import { parseGlbGeometries, loadGlbGeometries } from '../src/glb-lite.js';
import { createWallUnits, placeUnits } from '../src/wall-units.js';
import { checkManifest } from '../scripts/validate-assets.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OLD = 'wall-ac-unit-polyhaven', ID = 'wall-ac-unit', GLB = path.join(ROOT, 'public/models', ID + '.glb');
let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('  ok', name); };
const load = (f = GLB) => { const b = fs.readFileSync(f); return parseGlbGeometries(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };

ok('GLB parses with glb-lite into one vertex-coloured geometry', () => {
  const geos = Object.values(load());
  assert.equal(geos.length, 1, 'one mesh (glb-lite reads the first primitive only)');
  const g = geos[0];
  for (const a of ['position', 'normal', 'color']) assert.ok(g.attributes[a], `has ${a}`);
  assert.equal(g.attributes.color.itemSize, 3);
  assert.ok(!g.attributes.uv, 'no UVs: no texture bytes');
  const tris = g.index ? g.index.count / 3 : g.attributes.position.count / 3;
  assert.ok(tris >= 150 && tris <= 400, `triangle budget for up to 4800 instances (${tris})`);
  for (const [v, cap] of [['-hi', 2000], ['-far', 300]]) { const [f] = Object.values(load(GLB.replace('.glb', v + '.glb'))); assert.ok(f.index.count / 3 <= cap, v + ' budget'); }
});

ok('local frame matches the wall-unit instancer (wall z=0, +Z out, body above y=0)', () => {
  const g = Object.values(load())[0];
  g.computeBoundingBox();
  const { min, max } = g.boundingBox;
  assert.ok(min.z >= 0 && min.z < 0.02, `back on the wall (min z ${min.z})`);
  assert.ok(max.z > 0.3 && max.z < 0.45, `front inside the 0.45 m road/building check line (max z ${max.z})`);
  assert.ok(max.x - min.x > 0.7 && max.x - min.x < 0.85, 'width about 0.8 m');
  assert.ok(Math.abs(max.x + min.x) < 0.02, 'centred on x');
  assert.ok(max.y < 0.65 && max.y > 0.4, 'top under the 0.65 m sign-overlap band');
  assert.ok(min.y > -0.4, 'brackets do not hang more than 0.4 m below');
  const c = g.attributes.color.array;
  let lo = 1, hi = 0;
  for (let i = 0; i < c.length; i++) { lo = Math.min(lo, c[i]); hi = Math.max(hi, c[i]); }
  assert.ok(lo >= 0 && hi <= 1, 'linear colours in 0..1');
});

ok('window bars drawn with the units: 17 bars 11 cm apart, 4 rails, feet close by, 12 bars and 3 rails far away', async () => {
  const { shape, unitBars } = await import('../public/props/shop-alley-shapes.js');
  assert.equal(shape(unitBars, 2).tris, 66);
  assert.equal(shape(unitBars, 1).tris, 42);
  assert.equal(shape(unitBars, 0).tris, 30);
});

ok('createWallUnits keeps one page (draw calls flat) and disposes cleanly', () => {
  const scene = new Scene();
  const api = createWallUnits({ scene, heightAt: () => 0, streamer: { root: null, roadWaysAround: () => [], hasTerrainAt: () => false, committedCount: 0 }, coll: { byChunk: new Map() }, isLowSpec: () => false });
  const meshes = scene.children.filter(o => o.isInstancedMesh);
  // pipes and hoses share the units' material, attributes and shadow settings, which is what puts them on the same page (prop-levels.js): one draw
  assert.deepEqual(meshes.map(m => m.name).slice(1), ['wall-unit-pipes', 'wall-unit-hoses']);
  for (const m of meshes) {
    assert.equal(m.material, meshes[0].material, 'one material, one page');
    assert.deepEqual([m.castShadow, m.receiveShadow, m.renderOrder], [meshes[0].castShadow, meshes[0].receiveShadow, meshes[0].renderOrder]);
  }
  for (const m of meshes.slice(1)) {
    assert.deepEqual(Object.entries(m.geometry.attributes).map(([k, a]) => k + a.itemSize), ['position3', 'normal3', 'color3']);
    assert.ok(m.geometry.index.count / 3 <= 64, 'a run stays light');
    m.geometry.computeBoundingBox();
    assert.ok(m.geometry.boundingBox.min.z > 0, 'in front of the wall');
  }
  assert.equal(meshes[0].instanceMatrix.count, 4800, 'capacity unchanged');
  api.dispose();
  assert.equal(scene.children.length, 0);
});

ok('under a hipped roof the storeys end at the eaves, not at the ridge, so no unit climbs in front of the glass', () => {
  const pts = [0, 0, 20, 0, 20, 12, 0, 12], base = { pts, x0: 0, z0: 0, x1: 20, z1: 12, k: 2, fl: 4 };
  const at = b => placeUnits({ coll: [b], rd: () => false, bAt: () => [b], H: () => 0, ter: () => true }).map(({ x, y, z, s }) => [x, y, z, !!s]);
  const flat = at({ ...base, top: 13.3 }), hip = at({ ...base, top: 15.7, ridge: [0, 0, 0, 0, 2.4, 3, 0] });
  assert.ok(flat.some(q => !q[3]) && flat.some(q => q[3]));
  assert.equal(hip.length, flat.length);
  hip.forEach((q, i) => q.forEach((v, k) => assert.ok(Math.abs(v - flat[i][k]) < 1e-9)));
});

ok('licence record complete (manifest, ASSETS.md, LICENSE file, validator)', () => {
  const mf = path.join(ROOT, 'contributions/assets', OLD + '.json'), doc = JSON.parse(fs.readFileSync(mf, 'utf8'));
  assert.equal(doc.id, OLD);
  assert.equal(doc.license, 'CC0-1.0');
  assert.equal(doc.sourceUrl, 'https://polyhaven.com/a/exterior_aircon_unit');
  assert.equal(doc.noBrands, true);
  assert.notEqual(doc.ownWork, true);
  const r = checkManifest(mf, doc);
  assert.deepEqual(r.errors, [], 'validate-assets has no errors');
  const assets = fs.readFileSync(path.join(ROOT, 'docs/ASSETS.md'), 'utf8');
  assert.ok(assets.includes(OLD + '.glb') && assets.includes('polyhaven.com/a/exterior_aircon_unit'), 'docs/ASSETS.md row');
  const lic = fs.readFileSync(path.join(ROOT, 'public/models/LICENSE-PolyHaven.txt'), 'utf8');
  assert.ok(/CC0/.test(lic) && lic.includes(OLD));
  for (const t of [JSON.stringify(doc), lic]) assert.ok(![0xb7, 0x2013, 0x2014].some(c => t.includes(String.fromCharCode(c))), 'plain ASCII punctuation');
});

ok('budgets: file size and build compression lists', () => {
  const bytes = fs.statSync(GLB).size;
  assert.ok(bytes < 48 * 1024, `GLB under 48 KB (${bytes})`);
  const names = liteGeometryPaths(ROOT, path.join(ROOT, 'public'));
  assert.equal(names.filter(p => p === `models/${ID}.glb`).length, 1);
  for (const v of ['-hi', '-far']) assert.ok(names.includes(`models/${ID}${v}.glb`));
});

// Use the production packers. The tiny AC mesh normally skips Meshopt
// when that stage saves less than 5 percent. Exercise its path twice, with
// a compressible control first, then the real mesh with the normal policy.
const temp = fs.mkdtempSync(path.join(tmpdir(), 'wall-unit-pack-'));
try {
  const models = path.join(temp, 'models');
  assert.ok(liteGeometryPaths(ROOT, temp).includes('models/' + ID + '.glb'));
  fs.mkdirSync(models);
  const target = path.join(models, ID + '.glb');
  const pack = name => execFileSync(process.execPath, [path.join(ROOT, 'scripts', name + '-lite-glbs.mjs'), temp]);
  const control = fs.readFileSync(path.join(ROOT, 'public/models/school-yard.glb'));
  assert.ok(!control.includes('EXT_meshopt_compression'));
  fs.writeFileSync(target, control);
  pack('meshopt');
  assert.ok(fs.readFileSync(target).includes('EXT_meshopt_compression'), 'Meshopt visits the AC path');

  fs.copyFileSync(GLB, target);
  pack('meshopt');
  const mesh = fs.readFileSync(target);
  pack('gzip');
  const packed = fs.readFileSync(target);
  assert.equal(packed.readUInt16BE(0), 0x1f8b, 'the shipped AC is gzip encoded');
  assert.deepEqual(gunzipSync(packed), mesh);
  assert.ok(packed.length <= .8 * fs.statSync(GLB).size);
  const unpacked = await loadGlbGeometries('data:model/gltf-binary;base64,' + packed.toString('base64'));
  const original = load();
  ok('both packers visit the AC path and the game recovers its exact mesh', () => {
    assert.deepEqual(Object.keys(unpacked), Object.keys(original));
    for (const [name, a] of Object.entries(original)) {
      const b = unpacked[name];
      assert.deepEqual(a.index?.array, b.index?.array);
      assert.deepEqual(Object.keys(a.attributes), Object.keys(b.attributes));
      for (const key of Object.keys(a.attributes)) assert.deepEqual(a.attributes[key].array, b.attributes[key].array);
    }
  });
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}

console.log(`[cc0-wall-ac-unit] ${n} checks passed`);
