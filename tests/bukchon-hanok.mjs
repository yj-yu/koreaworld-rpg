// Bukchon uses the original Seoul rows as sign and era anchors. Only the near and mid building meshes are replaced.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeChunk, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { mask } from '../scripts/bukchon/build.mjs';
import { BufferAttribute } from 'three';
import { FIT_ID, nearStrips } from '../public/props/landmark-ground.js';

const json = p => JSON.parse(fs.readFileSync('public/data/' + p + '.json'));
const world = json('world-static'), lm = json('landmarks-meta');
assert.equal(fs.readFileSync('public/data/landmarks-meta.json', 'utf8').match(/[:,[]-0(?=[,\]}])/g)?.length, 6, 'the build must keep the -0 of other landmarks');
const houses = world.heroLandmarks.filter(h => h.id.startsWith('palace-hanok-bukchon-'));
assert.equal(houses.length, 4);
const centers = [], sets = Object.assign({}, ...['gahoe', 'gyedong', 'samcheong', 'jaedong'].map(a => JSON.parse(fs.readFileSync(`data/palaces/bukchon/${a}.json`)).houses)), listed = Object.keys(sets);
assert.deepEqual(WORKER_TABLES[19], mask(), 'run node scripts/bukchon/build.mjs after changing data/palaces/bukchon');
for (const h of houses) {
  const m = lm.meta.find(v => v.id === h.id);
  assert.ok(FIT_ID.test(h.id) && h.est && Number.isFinite(world.landmarkDemY[h.id]));
  assert.ok(m.glb && lm.farShapes[h.id].length);
  const b = fs.readFileSync('public/' + m.glb);
  const glb = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  assert.ok(glb.extensionsRequired.includes('EXT_meshopt_compression'));
  assert.ok(glb.images.every(im => im.uri.startsWith('tex/')));
  // Ridges and walls are drawn from both shared pictures in two draws. Fine parts follow the standard part in strips
  const fine = glb.nodes.filter(n => n.extras?.strips); assert.equal(fine.length, 1); assert.equal(glb.meshes.length, 2);
  const { w, at, q0, q1 } = fine[0].extras.strips; assert.ok(w > 0 && q0.length === at.length - 1 && q1.length === q0.length);
  assert.ok(at[0] === fine[0].extras.standardCount && at.every((v, i) => v % 3 === 0 && (!i || v >= at[i - 1])));
  assert.equal(at.at(-1), glb.accessors[glb.meshes[fine[0].mesh].primitives[0].indices].count, 'strips must cover every fine triangle');
  // From any place the copied strips must be whole, fit behind the standard part and match what the area holds there
  const { z, p0, most } = fine[0].extras.strips, all = Uint32Array.from({ length: at.at(-1) }, (_, k) => k), o = { userData: fine[0].extras, geometry: { index: new BufferAttribute(all, 1), dispose() {}, setIndex(v) { this.index = v; }, setDrawRange(_, n) { this.n = n; } } };
  for (let k = -9; k < q0.length + 9; k++) {
    const p = p0 + (k + .5) * w, q = (q0[k] + q1[k]) / 2 || 0; nearStrips(o, z ? -q : -p, z ? -p : -q);
    const n = o.geometry.n - at[0], from = o.geometry.index.array[at[0]]; assert.ok(n >= 0 && n <= most, `strip ${k}: ${n} of ${most}`);
    if (k < 0 || k >= q0.length || at[k] === at[k + 1]) continue;
    assert.ok(from <= at[k] && from + n >= at[k + 1] && o.geometry.index.array[at[0] + n - 1] === from + n - 1, `strip ${k} must be drawn around the camera`);
  }
  nearStrips(o, 1e5, 1e5); assert.equal(o.geometry.n, at[0], 'far away only the standard part is left');
  for (const {pts} of m.coll) {
    centers.push([(h.lon - 126.978) * 88237.38064104556 + pts.reduce((s,p) => s+p[0], 0) / pts.length,
      (37.5665 - h.lat) * 110950 + pts.reduce((s,p) => s+p[1], 0) / pts.length]);
  }
}
assert.ok(centers.length > listed.length * 2);
let result, total = 0;
globalThis.self = { postMessage(v) { result = v; } };
await import('../src/chunk-worker.js');
self.onmessage({data: {type:'init', tables: WORKER_TABLES, roofPalette: ROOF_PALETTE}});
for (const [key, mask] of Object.entries(WORKER_TABLES[19])) {
  const raw = fs.readFileSync('public/chunks/c_' + key.replace(',', '_') + '.bin');
  const buffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length);
  const {buildings} = decodeChunk(buffer);
  assert.equal(mask.length, buildings.length);
  const indices = [];
  buildings.forEach(({pts}, i) => {
    if (mask[i] !== '1') return;
    const xs = pts.filter((_, j) => j % 2 === 0), zs = pts.filter((_, j) => j % 2);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    // A hidden house has no model, one with its own outline may stand beside the old box
    const set = sets[key + '/' + i];
    if (!set.hide && !set.outline) assert.ok(centers.some(([x,z]) => x >= x0 && x <= x1 && z >= z0 && z <= z1), key + '/' + i);
    indices.push(i);
  });
  for (const lod of ['near','mid']) {
    self.onmessage({data: {type:'build', lod, buffer}});
    assert.equal(result.type, 'built', result.message);
    assert.deepEqual(result.archVeto, indices, 'only replaced originals must be excluded from instancing');
    if (lod === 'near') {
      const active = new Set(result.coll.map(c => c.pts?.join(',')));
      for (const i of indices) assert.ok(!active.has(buildings[i].pts.join(',')), 'no duplicate building ' + key + '/' + i);
    }
  }
  total += indices.length;
}
assert.equal(total, listed.length);
execFileSync(process.execPath, ['scripts/bukchon/clear-gates.mjs', '--check'], { stdio: 'inherit' }); // no old street prop gate in front of a new house
console.log(`[PASS] Bukchon hanok, four models, ${total} matched buildings, ${centers.length} collision surfaces`);
