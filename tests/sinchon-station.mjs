import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';
import { decodeChunk } from '../src/chunk-decode.js';

const bytes = path => readFileSync('public/' + path);
const chunk = decodeChunk(new Uint8Array(bytes('chunks/c_-8_2.bin')).buffer);
const origin = JSON.parse(bytes('chunks/manifest.json')).origin;
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

function checkSinchonLandmark({ id, name, enName, h, ptsLen, maxTris, maxBytes, minTopMargin }) {
  const matches = chunk.buildings.filter(b => Math.abs(b.h - h) < 0.2 && b.pts.length === ptsLen);
  assert.equal(matches.length, 1, `${id}: expected unique chunk footprint`);
  const fp = matches[0];
  const n = fp.pts.length / 2;
  let cx = 0, cz = 0;
  for (let i = 0; i < n; i++) { cx += fp.pts[2 * i]; cz += fp.pts[2 * i + 1]; }
  cx /= n; cz /= n;

  const entries = meta.filter(e => e.id === id);
  assert.equal(entries.length, 1, `${id}: expected single landmarks-meta entry`);
  const [asset] = entries;
  assert.equal(asset.name, name);
  assert.equal(en[name], enName);
  assert.ok(typeof worldStatic.landmarkDemY[id] === 'number', `${id}: missing landmarkDemY`);
  assert.ok(asset.inline && asset.approxFacade && asset.approxDims && !asset.far && asset.coll.length === 0);
  assert.ok(Math.abs(asset.h - fp.h) < 0.2);
  assert.ok(Math.abs((asset.lon - origin.lon) * origin.kx - cx) < 0.02, `${id}: lon mismatch`);
  assert.ok(Math.abs((origin.lat - asset.lat) * origin.kz - cz) < 0.02, `${id}: lat mismatch`);

  const manifest = JSON.parse(readFileSync(`contributions/assets/${id}.json`, 'utf8'));
  assert.equal(manifest.id, id);
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.deepEqual(manifest.files, [asset.glb]);

  const glb = bytes(asset.glb);
  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, 2, `${id}: expected 2 draw calls (panel + glow)`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);

  let minY = Infinity, maxY = -Infinity;
  for (const node of model.nodes) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    minY = Math.min(minY, yAt(a.min[1]));
    maxY = Math.max(maxY, yAt(a.max[1]));
  }
  assert.ok(minY >= -0.05 && minY <= 0.05, `${id}: corner pilasters should ground at y=0 (got ${minY})`);
  assert.ok(maxY < fp.h - minTopMargin, `${id}: leave rooftop sign space visible`);
  return { id, triangles, bytes: glb.length };
}

// The rounded glass lift faces both Sinchon-ro and the lane. Its lower
// ring must meet the building and both jambs, even from directly below.
async function checkSinchonCorner(id) {
  const asset = meta.find(b => b.id === id);
  const { pts } = chunk.buildings.find(b => b.h === 57 && b.pts.length === 54);
  const x = (asset.lon - origin.lon) * origin.kx, z = (origin.lat - asset.lat) * origin.kz;
  const vertices = Array.from({ length: pts.length / 2 }, (_, i) =>
    new Vector3(pts[2*i] - x, 0, pts[2*i+1] - z));
  const turn = vertices.reduce((a, b) => a.z > b.z ? a : b);
  const i = vertices.indexOf(turn);
  const left = [vertices.at(i - 1), vertices[(i + 1) % vertices.length]].find(p => p.x < turn.x);
  const along = turn.clone().sub(left).normalize();
  const out = new Vector3(-along.z, 0, along.x);
  const meshes = await landmarkMeshes(asset);
  function check(point, y, direction, expected, label) {
    const ray = new Raycaster(point.clone().setY(y), new Vector3(0, direction, 0), 0, 4);
    const first = ray.intersectObjects(meshes, false)[0];
    assert.ok(first && Math.abs(first.point.y - expected) < .01, label);
  }
  for (const east of [false, true]) {
    const under = (u, d) => turn.clone().addScaledVector(along, east ? d : -u)
      .addScaledVector(out, east ? -u : d);
    for (const [u, d] of [[1.72, .58], [2.13, .53], [4.39, .97], [7.06, .78]]) {
      check(under(u, d), 2, 1, 4.9, 'open lift soffit');
    }
    check(under(1.74, 1.37), 6, -1, 5.33, 'open lift rim');
  }
  // Check both sides of each joint, 4 cm from the jamb. The downlights
  // share one level across the opening. Only the bronze lip steps up.
  for (const u of [15, 17.70, 17.78, 23.55, 29.32, 29.40, 31]) {
    const edge = left.clone().addScaledVector(along, u);
    const at = d => edge.clone().addScaledVector(out, d);
    const central = u > 17.74 && u < 29.36;
    for (const d of [.14, .82, 1.23, 1.42]) {
      check(at(d), 2, 1, 3.44, `entrance soffit at ${u},${d}`);
    }
    check(at(1.60), 2, 1, central ? 4.51 : 3.44, `entrance lip at ${u}`);
    check(at(1.23), 8.5, -1, 7.97, `entrance sill at ${u}`);
  }
}

const dept = checkSinchonLandmark({
  id: 'sinchon-dept-store', name: '신촌 백화점 본관', enName: 'Sinchon Department Store',
  h: 57.0, ptsLen: 54, maxTris: 2000, maxBytes: 51200, minTopMargin: 2.0
});
const uplex = checkSinchonLandmark({
  id: 'uplex-sinchon', name: '유플렉스 신촌점', enName: 'U-PLEX Sinchon',
  h: 59.7, ptsLen: 24, maxTris: 3500, maxBytes: 131000, minTopMargin: -8
});
await checkSinchonCorner(dept.id);
console.log('[PASS] Sinchon Station facades (Sinchon Dept Store, U-PLEX Sinchon)', dept, uplex);
