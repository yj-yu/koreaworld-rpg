import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';

const bytes = p => readFileSync('public/' + p);
const read = p => JSON.parse(bytes('data/' + p + '.json'));
const info = read('landmarks-meta').meta.find(m => m.id === 'egg-yellow');
assert.ok(info.inline && info.approxDims && info.approxFacade && !info.coll.length);
const height = info.h;
assert.equal(height, 60);
const near = decodeChunk(new Uint8Array(bytes('chunks/c_-5_18.bin')).buffer).buildings.filter(
  b => b.pts.length === 18 && b.pts.every((v,i) => Math.abs(v - (i % 2 ? 9492.88 : -2281.82)) < 32));
assert.equal(near.length, 1);
assert.equal(near[0].h, height);
assert.equal(near[0].hEst, 1);
const far = decodeHLOD(new Uint8Array(bytes('chunks/hlod.bin')).buffer).filter(
  b => Math.hypot(b.cx + 2282, b.cz - 9492.62) < 1);
assert.equal(far.length, 1);
assert.equal(far[0].h, height);
const panel = read('building-colors').buildings.find(b => b.n.startsWith(info.name));
assert.equal(panel.style, 'stone');
assert.equal(panel.wall, read('community').buildings.find(b => b.id === 'seoul-snu-eggyellow').wall);
assert.deepEqual([far[0].r,far[0].g,far[0].b], [1,3,5].map(i => Math.round(parseInt(panel.wall.slice(i,i+2),16)*.86)));
assert.ok(!read('tower-names').some(r => r[7] === info.name), 'no duplicate automatic lettering');
const glb = bytes(info.glb);
const model = JSON.parse(glb.toString('utf8',20,20 + glb.readUInt32LE(12)));
const triangles = model.meshes.flatMap(m => m.primitives).reduce((n,p) => n + model.accessors[p.indices].count/3, 0);
assert.equal(model.meshes.length, 2);
assert.ok(!model.textures?.length);
assert.ok(triangles <= 2488 && glb.length <= 31632);
// Test what loads, including meshopt decoding and the placement transforms.
const meshes = await landmarkMeshes(info), wall = near[0].pts;
const { origin } = JSON.parse(bytes('chunks/manifest.json'));
const ox = (info.lon - origin.lon) * origin.kx, oz = (origin.lat - info.lat) * origin.kz;
const start = new Vector3(wall[14] - ox, 0, wall[15] - oz);
const along = new Vector3(wall[16] - ox, 0, wall[17] - oz).sub(start);
const outward = new Vector3(along.z, 0, -along.x).normalize();
assert.ok(along.length() > 43 && outward.x > .8 && outward.z < -.55);
const point = new Vector3();
let letters = 0;
for (const mesh of meshes) {
  const pos = mesh.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    point.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    assert.ok(point.y >= 4.08, 'the added skin must stay above street shops and pedestrian approaches');
    if (point.y > 60.3 && mesh.material.emissive?.getHex()) {
      assert.ok(Math.abs(point.sub(start).dot(outward) - .36) < .03, 'only the photographed street wall carries the roof sign');
      letters++;
    }
  }
}
assert.ok(letters > 0);
const ray = new Raycaster(new Vector3(), outward.clone().negate(), 0, 2);
function depth(fraction, height) {
  ray.ray.origin.copy(start).addScaledVector(along, fraction).addScaledVector(outward, 1).setY(height);
  const hit = ray.intersectObjects(meshes, false)[0];
  assert.ok(hit, 'gap in the facade');
  return 1 - hit.distance;
}
// Measure the fraction of rays hitting narrow reveals along seven rows.
// The stone should dominate, with several openings on each row.
for (let y = 35.5; y < 54; y += 3) {
  let hits = 0;
  for (let i = 0; i < 200; i++) if (depth((i + .5) / 200, y) > .20) hits++;
  assert.ok(hits >= 5 && hits <= 28, 'sparse upper slits at ' + y);
}
for (const f of [.14, .45, .82]) {
  assert.ok(depth(f, 24) > .17 && depth(f, 32.8) > .20, 'continuous horizontal bands');
  assert.equal(depth(f, 12.5) > .20, f === .45, 'central glazing flanked by stone');
}
console.log('[PASS] Egg Yellow height, cladding, skyline, rooftop lettering and facade budget', triangles);
