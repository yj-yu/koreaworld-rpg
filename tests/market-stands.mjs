// Goods stands of the covered market street (public/props-ext/market-stands.js): they stand under the Mangwon roof, leave the aisle, the
// houses and the side streets free, their collision boxes are the drawn ones, every face looks outward, and the mesh costs no more than
// the carts of the street model it replaces.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';
import { LANES, laneDistance } from '../public/props-ext/market-lanes.js';
import { standShops, standFoot, standMesh, STAND } from '../public/props-ext/market-stands.js';

const lane = { ...LANES.find(l => l.id === 'mangwon'), stands: .8 }, shops = standShops(lane);
assert.ok(shops.length >= 36 && shops.length <= 48, `${shops.length} shops with stands`);
assert.deepEqual(shops, standShops(lane), 'same places every time');
const man = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))), houses = [], roads = [];
for (const k of new Set(shops.map(([x, z]) => Math.floor(x / 500) + ',' + Math.floor(z / 500)))) {
  const b = fs.readFileSync(new URL('../public/chunks/' + man.chunks[k].file, import.meta.url)), c = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  houses.push(...c.buildings); roads.push(...c.roads);
}
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const off = (x, z, P) => { let m = Infinity; for (let i = 0; i + 3 < P.length; i += 2) { const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], t = Math.max(0, Math.min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(P[i] + dx * t - x, P[i + 1] + dz * t - z)); } return m; };
// the same street running on past an end of the roof (scripts/pave-market-lanes.mjs cuts it there) is no side street
const onward = P => [[lane.line[0], lane.line[1]], [lane.line.at(-1), lane.line.at(-2)]].some(([end, back]) => [[0, 2], [P.length - 2, P.length - 4]].some(([a, b]) => {
  const ux = P[b] - P[a], uz = P[b + 1] - P[a + 1], vx = end[0] - back[0], vz = end[1] - back[1];
  return Math.hypot(P[a] - end[0], P[a + 1] - end[1]) < .5 && (ux * vx + uz * vz) / Math.hypot(ux, uz) / Math.hypot(vx, vz) > .95;
}));
for (const s of shops) {
  const foot = standFoot(s), mid = [0, 1].map(k => (foot[0][k] + foot[1][k]) / 2), mid2 = [0, 1].map(k => (foot[2][k] + foot[3][k]) / 2);
  for (const [x, z] of [...foot, mid, mid2]) {
    const d = laneDistance(x, z, lane.line);
    assert.ok(d > 1.7 && d < lane.w / 2 - .6, `stand edge ${d.toFixed(2)} m from the middle of the street`);
    assert.ok(!houses.some(b => inside(x, z, b.pts)), 'no stand in a house');
    // side streets: road pieces that meet the market street but do not run along it
    for (const r of roads) {
      if (r.c < 4 || r.c > 6 || onward(r.pts)) continue;
      let along = 0, n = 0;
      for (let i = 0; i < r.pts.length; i += 2, n++) if (laneDistance(r.pts[i], r.pts[i + 1], lane.line) < 2) along++;
      if (along < n / 2 && off(x, z, r.pts) < r.w / 2) assert.fail(`stand at ${x.toFixed(1)}, ${z.toFixed(1)} blocks a side street`);
    }
  }
}
for (let i = 0; i < shops.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(shops[i][0] - shops[j][0], shops[i][1] - shops[j][1]) > 4.2, 'two shops do not overlap');

const m = standMesh(shops, () => 0, { x: 0, y: 0, z: 0 }), n = m.position.length / 3;
assert.ok(m.index.length / 3 < 22000, `${m.index.length / 3} triangles for the whole street in one draw call`);
for (const [k, w] of [['normal', 3], ['color', 3], ['aMkA', 4], ['aMkB', 4]]) assert.equal(m[k].length, n * w);
assert.ok([m.position, m.normal, m.aMkA, m.aMkB].every(a => a.every(Number.isFinite)));
for (let i = 0; i < m.index.length; i += 3) {
  const t = m.index.slice(i, i + 3), [A, B, C] = t.map(k => m.position.subarray(k * 3, k * 3 + 3)), u = [0, 1, 2].map(j => B[j] - A[j]), w = [0, 1, 2].map(j => C[j] - A[j]);
  const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  assert.ok(t.reduce((s, k) => s + [0, 1, 2].reduce((q, j) => q + f[j] * m.normal[k * 3 + j], 0), 0) > 0, 'a face looks inward');
}
// the collision box holds what is drawn, but for the hang of a basket
for (let i = 0; i < n; i++) {
  const x = m.position[i * 3], z = m.position[i * 3 + 2];
  assert.ok(shops.some(s => Math.abs((x - s[0]) * s[2] + (z - s[1]) * s[3]) < STAND.len + .12 && Math.abs((x - s[0]) * s[4] + (z - s[1]) * s[5]) < STAND.deep / 2 + .1), 'drawn outside its box');
}
// no parked car under the roofs
const src = fs.readFileSync(new URL('../public/traffic-ext/parked-spots.js', import.meta.url), 'utf8');
assert.match(src, /D === 'parking' && inMarket\(x, z\)/);
console.log(`ok market stands: ${shops.length} shops, ${m.index.length / 3} triangles`);

// The covered alleys of Gwangjang market: shops on both sides, nothing hung or parked under their roof.
const { underRoof, ALLEYS } = await import('../public/props-ext/market-lanes.js');
for (const { line } of ALLEYS) for (const [x, z] of line.slice(1, -1)) assert.ok(underRoof(x, z), `${x},${z} lies inside the box of underRoof`);
assert.ok(!underRoof(1881, -390) && !underRoof(0, 0));
const rows = JSON.parse(fs.readFileSync(new URL('../data/real-shops.json', import.meta.url)))['3,-1'], walls = {}; let at = -1;
for (const d of rows) d < 0 ? walls[at].push(~d) : walls[at += d] = [];
assert.ok(walls[20].length > 10 && [206, 209, 210, 211, 212].every(i => walls[i]?.length), 'shops on both sides of the food alley');

const { canopyMesh, joinMeshes } = await import('../public/props-ext/market-stands.js'), { CROSSINGS } = await import('../public/props-ext/market-lanes.js');
const c = joinMeshes([canopyMesh(CROSSINGS, () => 0, { x: 0, y: 0, z: 0 }), standMesh(shops.slice(0, 2), () => 0, { x: 0, y: 0, z: 0 })]);
assert.ok(c.index.every(i => i < c.position.length / 3)); assert.ok(c.position.every(Number.isFinite));
for (let i = 0; i < c.index.length; i += 3) {
  const t = c.index.slice(i, i + 3), [A, B, C] = t.map(k => c.position.subarray(k * 3, k * 3 + 3)), u = [0, 1, 2].map(j => B[j] - A[j]), w = [0, 1, 2].map(j => C[j] - A[j]);
  const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  assert.ok(t.reduce((s, k) => s + [0, 1, 2].reduce((q, j) => q + f[j] * c.normal[k * 3 + j], 0), 0) > 0, 'a face of a crossing looks the wrong way');
}
for (const [x, z] of CROSSINGS) assert.ok(LANES.some(l => laneDistance(x, z, l.line) < 3 || [l.line[0], l.line.at(-1)].some(p => Math.hypot(p[0] - x, p[1] - z) < 6)), `no covered street at the crossing ${x}, ${z}`);
console.log(`ok ${CROSSINGS.length} crossings`);

// the numbers for the surface travel as half floats: a millimetre near nothing, a centimetre at a crossing's edge
const { halves } = await import('../public/props-ext/market-arcade-look.js'), back = h => (h & 0x8000 ? -1 : 1) * 2 ** ((h >> 10 & 31) - 15) * (1 + (h & 1023) / 1024) * (h & 0x7fff ? 1 : 0);
for (const v of [0, 1, -1, .33, -2.05, 5, 12, 26, 7.9999, -8, .0001]) assert.ok(Math.abs(back(halves([v])[0]) - v) <= Math.abs(v) / 1024, `half ${v}`);
// from 48 m on a stand is drawn with less than half the points, at the same place
const [near, far] = [false, true].map(f => standMesh(shops.slice(0, 6), () => 0, { x: 0, y: 0, z: 0 }, f)); assert.ok(far.position.length < near.position.length * .55 && far.index.every(i => i < far.position.length / 3));
console.log('ok half floats and far stands');
