// CC0 outdoor AC unit (Poly Haven exterior_aircon_unit) on villa walls: asset loads, licence record complete,
// one InstancedMesh geometry (draw calls unchanged), budgets. Usage: node tests/cc0-wall-ac-unit.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Scene } from 'three';
import { parseGlbGeometries } from '../src/glb-lite.js';
import { buildUnitGeometry, createWallUnits } from '../src/wall-units.js';
import { checkManifest } from '../scripts/validate-assets.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const ID = 'wall-ac-unit-polyhaven', GLB = path.join(ROOT, 'public/models', ID + '.glb');
let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('  ok', name); };
const load = () => { const b = fs.readFileSync(GLB); return parseGlbGeometries(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };

ok('GLB parses with glb-lite into one vertex-coloured geometry', () => {
  const geos = Object.values(load());
  assert.equal(geos.length, 1, 'one mesh (glb-lite reads the first primitive only)');
  const g = geos[0];
  for (const a of ['position', 'normal', 'color']) assert.ok(g.attributes[a], `has ${a}`);
  assert.equal(g.attributes.color.itemSize, 3);
  assert.ok(!g.attributes.uv, 'no UVs: no texture bytes');
  const tris = g.index ? g.index.count / 3 : g.attributes.position.count / 3;
  assert.ok(tris >= 150 && tris <= 400, `triangle budget for up to 4800 instances (${tris})`);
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

ok('merged unit geometry: model + 12 procedural window bars, one non-indexed geometry', () => {
  const glb = Object.values(load())[0];
  const tris = glb.index ? glb.index.count / 3 : glb.attributes.position.count / 3;
  const g = buildUnitGeometry(glb);
  assert.equal(g.index, null);
  assert.equal(g.attributes.position.count, tris * 3 + 12 * 6, 'model triangles + 12 bar quads');
  assert.equal(g.groups.length, 0, 'no material groups: still one draw call');
  const fb = buildUnitGeometry();
  assert.ok(fb.attributes.position.count > 12 * 6, 'procedural fallback still builds');
});

ok('createWallUnits keeps a single InstancedMesh (draw calls flat) and disposes cleanly', () => {
  const scene = new Scene();
  const api = createWallUnits({ scene, heightAt: () => 0, streamer: { root: null, roadWaysAround: () => [], hasTerrainAt: () => false, committedCount: 0 }, coll: { byChunk: new Map() }, isLowSpec: () => false });
  const meshes = scene.children.filter(o => o.isInstancedMesh);
  assert.equal(meshes.length, 1, 'one InstancedMesh');
  assert.equal(meshes[0].instanceMatrix.count, 4800, 'capacity unchanged');
  api.dispose();
  assert.equal(scene.children.length, 0);
});

ok('licence record complete (manifest, ASSETS.md, LICENSE file, validator)', () => {
  const mf = path.join(ROOT, 'contributions/assets', ID + '.json'), doc = JSON.parse(fs.readFileSync(mf, 'utf8'));
  assert.equal(doc.id, ID);
  assert.equal(doc.license, 'CC0-1.0');
  assert.equal(doc.sourceUrl, 'https://polyhaven.com/a/exterior_aircon_unit');
  assert.equal(doc.noBrands, true);
  assert.notEqual(doc.ownWork, true);
  const r = checkManifest(mf, doc);
  assert.deepEqual(r.errors, [], 'validate-assets has no errors');
  const assets = fs.readFileSync(path.join(ROOT, 'docs/ASSETS.md'), 'utf8');
  assert.ok(assets.includes(ID + '.glb') && assets.includes('polyhaven.com/a/exterior_aircon_unit'), 'docs/ASSETS.md row');
  const lic = fs.readFileSync(path.join(ROOT, 'public/models/LICENSE-PolyHaven.txt'), 'utf8');
  assert.ok(/CC0/.test(lic) && lic.includes(ID));
  for (const t of [JSON.stringify(doc), lic]) assert.ok(![0xb7, 0x2013, 0x2014].some(c => t.includes(String.fromCharCode(c))), 'plain ASCII punctuation');
});

ok('budgets: file size and build compression lists', () => {
  const bytes = fs.statSync(GLB).size;
  assert.ok(bytes < 48 * 1024, `GLB under 48 KB (${bytes})`);
  for (const s of ['scripts/gzip-lite-glbs.mjs', 'scripts/meshopt-lite-glbs.mjs'])
    assert.ok(fs.readFileSync(path.join(ROOT, s), 'utf8').includes(`'${ID}'`), `${s} compresses the GLB for glb-lite`);
  assert.ok(fs.readFileSync(path.join(ROOT, 'src/wall-units.js'), 'utf8').includes(`models/${ID}.glb`));
});

console.log(`[cc0-wall-ac-unit] ${n} checks passed`);
