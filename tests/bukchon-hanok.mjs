// Bukchon uses the original Seoul rows as sign and era anchors. Only the near and mid building meshes are replaced.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeChunk, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { AREAS, idOf, load, mask } from '../scripts/bukchon/build.mjs';
import { BufferAttribute } from 'three';
import { FIT_ID, levels, nearStrips } from '../public/props/landmark-ground.js';

const json = p => JSON.parse(fs.readFileSync('public/data/' + p + '.json'));
const world = json('world-static'), lm = json('landmarks-meta');
assert.equal(fs.readFileSync('public/data/landmarks-meta.json', 'utf8').match(/[:,[]-0(?=[,\]}])/g)?.length, 4, 'the build must keep the -0 of other landmarks');
const houses = world.heroLandmarks.filter(h => /^palace-hanok-(bukchon-|namsangol$)/.test(h.id));
assert.equal(houses.length, 9);
let now = 1e4;
const centers = [], sets = Object.assign({}, ...['gahoe', 'gyedong', 'samcheong', 'jaedong', 'ikseon', 'eunpyeong', 'seongbuk', 'buam', 'namsangol'].map(a => JSON.parse(fs.readFileSync(`data/palaces/bukchon/${a}.json`)).houses)), listed = Object.keys(sets);
assert.deepEqual(WORKER_TABLES[19], mask(), 'run node scripts/bukchon/build.mjs after changing data/palaces/bukchon');
for (const h of houses) {
  const m = lm.meta.find(v => v.id === h.id);
  assert.ok(FIT_ID.test(h.id) && h.est && Number.isFinite(world.landmarkDemY[h.id]));
  assert.ok(m.glb && lm.farShapes[h.id].length);
  const b = fs.readFileSync('public/' + m.glb);
  const glb = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  assert.ok(glb.extensionsRequired.includes('EXT_meshopt_compression'));
  assert.ok(glb.images.every(im => im.uri.startsWith('tex/')));
  // Ridges and walls are drawn from both shared pictures in two draws. Fine parts follow the standard part in strips: walls and eaves
  // everywhere, roof tiles only where a house is `full`
  const strips = glb.nodes.filter(n => n.extras?.strips), full = /"full": ?true/.test(JSON.stringify(load(Object.keys(AREAS).find(a => idOf(a) === m.id)))); assert.equal(strips.length, full ? 2 : 1); assert.equal(glb.meshes.length, 2);
  for (const node of strips) { const fine = [node];
  const { w, at, q0, q1 } = fine[0].extras.strips; assert.ok(w > 0 && q0.length === at.length - 1 && q1.length === q0.length);
  assert.ok(at[0] === fine[0].extras.standardCount && at.every((v, i) => v % 3 === 0 && (!i || v >= at[i - 1])));
  // Behind the fine triangles only the plain forms for the distance follow (Namsangol has none)
  const count = glb.accessors[glb.meshes[fine[0].mesh].primitives[0].indices].count, plain = fine[0].extras.levels?.far;
  assert.equal(at.at(-1), plain ? plain[0].at[0] : count, 'strips must cover every fine triangle');
  // From any place exactly the fine triangles in reach on both axes are copied, each once, behind the standard part. The corners stand
  // in for the model's own: spread over the width of their strip, in a mixed order.
  const { z, p0, most, reach = 60 } = fine[0].extras.strips, S = at[0], all = Uint32Array.from({ length: at.at(-1) }, (_, k) => k), P = new Float32Array(all.length * 3), side = [], strip = [];
  for (let k = 0; k < q0.length; k++) for (let t = (at[k] - S) / 3, n = (at[k + 1] - at[k]) / 3, i = 0; i < n; i++, t++) { side[t] = q0[k] + (q1[k] - q0[k]) * (i * 7919 % n) / n; strip[t] = k; for (let c = 0; c < 3; c++) P[(S + 3 * t + c) * 3 + (z ? 0 : 2)] = side[t]; }
  const o = { matrix: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }, userData: fine[0].extras, geometry: { attributes: { position: new BufferAttribute(P, 3) }, index: new BufferAttribute(all, 1), dispose() {}, setIndex(v) { this.index = v; }, setDrawRange(_, n) { this.n = n; } } };
  for (let k = -9; k < q0.length + 9; k++) for (const e of [0, .5, 1]) {
    const p = p0 + (k + .5) * w, m = Math.min(q0.length - 1, Math.max(0, k)), q = Math.round((q0[m] + (q1[m] - q0[m]) * e) / 4) * 4; nearStrips(o, z ? -q : -p, z ? -p : -q);
    const n = o.geometry.n - S, got = Array.from({ length: n / 3 }, (_, i) => (o.geometry.index.array[S + 3 * i] - S) / 3); assert.ok(n >= 0 && n <= most, `strip ${k}: ${n} of ${most}`);
    const want = side.map((_, t) => t).filter(t => Math.abs(side[t] - q) < reach - 1 && Math.abs(p0 + (strip[t] + .5) * w - p) <= reach - w);
    assert.equal(new Set(got).size, got.length); const have = new Set(got); assert.ok(want.every(t => have.has(t)), `strip ${k} must be drawn around the camera`);
    assert.ok(got.every(t => Math.abs(side[t] - q) < reach + 3 && Math.abs(p0 + (strip[t] + .5) * w - p) <= reach + w), `strip ${k}: nothing further off`);
  }
  nearStrips(o, 1e5, 1e5); assert.equal(o.geometry.n, S, 'far away only the standard part is left');
  }
  if (!/namsangol/.test(h.id)) for (const { mesh, extras: { standardCount: S, standardVerts, levels: L } } of glb.nodes) {
    const total = glb.accessors[glb.meshes[mesh].primitives[0].indices].count, n = L.std.length - 1;
    assert.ok(standardVerts && L.box.length === n * 4 && L.std[0] === 0 && L.std[n] === S && L.far[0].at[0] >= S && L.far.at(-1).at[n] === total);
    for (const [i, { at }] of L.far.entries()) for (let c = 0; c < n; c++) assert.ok(at[c] % 3 === 0 && at[c + 1] - at[c] <= (i ? L.far[i - 1].at : L.std)[c + 1] - (i ? L.far[i - 1].at : L.std)[c], 'a plainer form is never the heavier one');
    // From any place each cell is there once, in the form of its distance
    const ids = Uint32Array.from({ length: total }, (_, k) => k), g = { index: new BufferAttribute(ids, 1), dispose() {}, setIndex(v) { this.index = v; }, setDrawRange(_, v) { this.n = v; } }, v = { userData: { standardCount: S, levels: L }, geometry: g };
    for (const [x, z] of [[0, 0], [150, -80], [600, 300], [-300, 40], [5e3, 0], [0, 0]]) {
      levels(v, -x, -z, now += 1e3); v.onBeforeRender(); let m = 0;
      for (let c = 0; c < n; c++) {
        const [x0, z0, x1, z1] = L.box.slice(c * 4), d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)), list = [{ at: L.std }, ...L.far][L.far.filter(q => d > q.d).length].at;
        assert.equal(g.index.array[m], list[c] < list[c + 1] ? list[c] : g.index.array[m]); m += list[c + 1] - list[c];
      }
      assert.equal(g.n, m, `${h.id} from ${x}, ${z}`);
    }
    levels(v, 5e3, 0, now += 1e3); v.onBeforeRender(); const still = g.n; levels(v, 0, 0, now + 1); v.onBeforeRender(); assert.equal(g.n, still, 'two changes keep apart');
  }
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
console.log(`[PASS] Bukchon hanok, nine models, ${total} matched buildings, ${centers.length} collision surfaces`);
