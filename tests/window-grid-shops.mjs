// A compact shop on a flat site leaves the first upstairs row too short.
// The worker, façade pass and sign planner must read the same new grid.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shopWallBoxes } from '../scripts/shop-wall-boxes.mjs';
import { wallFaces, faceWindows, FACE } from '../public/props-ext/facade-relief.js';
import { UPPER_AREAS, WALL_REACH } from '../public/props-ext/storefronts.js';
import { floorFit } from '../public/structs/house-types.js';
import { encodeChunk, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { pointInPoly } from '../src/streamer.js';
import { planChunkSigns, setSignBrands, setSignFaces, shopFrontInfo } from '../src/signs.js';

const json = name => JSON.parse(readFileSync(new URL('../public/' + name + '.json', import.meta.url)));
const { brands, look } = json('data/sign-brands');
setSignBrands(brands, look);
setSignFaces(true);
const tables = WORKER_TABLES.slice(), key = '0,0', fixed = tables[24];
tables[21] = { [key]: [] };
tables[22] = {};
let msg;
globalThis.self = { postMessage(v) { msg = v; } };
await import('../src/chunk-worker.js');
// Keep this synthetic block outside the actual models at City Hall.
const sample = tables[24] = { ...fixed, boxes: [[200, 200, 202, 202]] };
async function build({ x = 25, z = 45, h = 10.5, k = 3, lod = 'near', reserve = sample, bldgColors, roofParts, corner = false, tx = 0 } = {}) {
  const sm = new URL('../public/structs/road-structs.js', import.meta.url).href;
  const data = { type: 'init', sm, structs: new ArrayBuffer(8), bldgColors, tables: [...tables.slice(0, 24), reserve], roofPalette: ROOF_PALETTE };
  await self.onmessage({ data });
  x += 500 * tx;
  const pts = [x - 8, z - 6, x + 8, z - 6, x + 8, z + 6, x - 8, z + 6];
  const roads = [{ c: 4, w: 6, pts: [x - 18, z + 10, x + 18, z + 10] }];
  if (corner) roads.push({ c: 4, w: 6, pts: [x + 12, z - 15, x + 12, z + 15] });
  const buffer = encodeChunk(tx, 0, [{ k, h, pts }], roads);
  await self.onmessage({ data: { type: 'build', key: tx + ',0', lod, buffer, roofParts } });
  assert.equal(msg.type, 'built', msg.message);
  return msg;
}

const close = (a, b) => assert.ok(Math.abs(a - b) < .001, a + ' ≈ ' + b);
const current = await build(), old = await build({ reserve: null });
const host = current.coll[0], head = host.shopHead, band = 6.9;
close(head, 4.2);
assert.equal(host.fl, 3);
assert.equal(old.coll[0].shopHead, undefined);
const { shopHead, ...collision } = host;
assert.deepEqual(collision, old.coll[0]);
for (const key of ['shop', 'road', 'det', 'glass']) assert.deepEqual(current[key], old[key]);
for (const key of ['idx', 'col', 'norm', 'box', 'bs']) assert.deepEqual(current.wall[key], old.wall[key]);
for (let i = 0; i < old.wall.detail.length; i++) {
  const k = 3 * i, v = 2 * i;
  for (const j of [k, k + 2]) assert.equal(current.wall.pos[j], old.wall.pos[j]);
  close(current.wall.pos[k + 1] - current.wall.detail[i], old.wall.pos[k + 1] - old.wall.detail[i]);
  assert.equal(old.wall.uv[v], current.wall.uv[v]);
  assert.equal(old.wall.uv[v + 1] >> 9, current.wall.uv[v + 1] >> 9); // same evening light seed
}
function faces(m) {
  const it = wallFaces(m.wall, m.det);
  for (;;) { const r = it.next(); if (r.done) return r.value; }
}
// Check the actual window pass around the whole corner. Interpolating
// the two endpoints of a stretched face must still give the same floor.
const F = faces(current);
let sides = 0, panes = 0;
for (let i = 0; i < F.length; i += FACE) {
  if (F[i + 4] < head - .01) continue;
  sides++;
  close(F[i + 4], head);
  close(F[i + 5], 9.6);
  close(F[i + 9] - F[i + 8], 2);
  faceWindows(F, i, 8, 32, (x, z, dx, dz, bottom, top, depth) => {
    if (!depth) return;
    panes++;
    assert.ok(top - bottom > 1);
    assert.ok(top <= band - .41 || bottom >= band + .41);
  });
}
assert.equal(sides, 4);
assert.ok(panes >= 16);

// Lower one of the two adjoining shop thresholds on a corner. The new
// upstairs grid meets its neighbour while the sill and header stay put.
for (const drop of [.15, .21]) {
  const { wall, coll } = await build({ corner: true, reserve: null });
  const b = coll[0], p = wall.pos, uv = wall.uv, vs = [];
  assert.equal(Object.keys(b.tops).length, 2);
  for (let i = 0; i < uv.length / 2; i++)
    if (uv[2 * i + 1] % 512 === 17 && p[i * 3 + 1] > 4) vs.push(i);
  assert.equal(vs.length, 4);
  b.tops[Object.keys(b.tops)[0]] -= drop;
  for (const i of vs.slice(0, 2)) { p[i * 3 + 1] -= drop; wall.detail[i] -= drop; }
  const previous = p.slice(), previousUv = uv.slice();
  floorFit(tables, 0, 0)(p, uv, wall.detail, wall.col, 0, 0, b);
  if (drop > .2) {
    assert.equal(b.shopHead, undefined);
    assert.deepEqual(p, previous);
    assert.deepEqual(uv, previousUv);
    continue;
  }
  close(b.shopHead, head);
  for (const i of vs) {
    const y = p[3 * i + 1], v = uv[2 * i + 1] % 512;
    assert.equal(y, previous[3 * i + 1]);
    close(y + (17 - v) * (band - head), head);
    close(p[3 * i + 7], band);
  }
}

// The ordinary planner keeps each tenant, floor, blade, width and door.
// Only the centre heights of automatic upper boards follow the new band.
function plan(m, maxSigns, extra = {}) {
  const rows = Array.from({ length: 11 }, (_, i) => [25, 49.5, 0, 0, '가게' + i]);
  return planChunkSigns(rows, { shop: m.shop, blds: m.coll, heightAt: () => 0, pip: pointInPoly, maxSigns, plain: () => true, ...extra });
}
const signature = ([f, t, w, h, y0, y1, ...rest]) => [f.slice(0, 11), f.slice(12), t, w, h, ...rest];
for (const limit of [400, 1200]) {
  const first = plan(old, limit), next = plan(current, limit);
  assert.deepEqual(first.map(signature), next.map(signature));
  assert.ok(next.some(q => q[6] === 2));
  for (const [i, q] of next.entries()) {
    assert.deepEqual(q.tenant, first[i].tenant);
    if (q[6] === 2) {
      close((q[4] + q[5]) / 2, band);
      const row = shopFrontInfo(q, 25, 49.5);
      assert.equal(row[2], q[4], 'lighting uses the actual lower edge');
      assert.equal(row.entryY, first[i][4], 'the interaction point stays put');
    } else assert.deepEqual(q.slice(4, 6), first[i].slice(4, 6));
  }
  for (const options of [
    { outsideModel: () => false },
    { signMountCm: { '330,510': [10, 10], '170,510': [10, 10] } },
  ]) assert.deepEqual(plan(current, limit, options).map(q => q.slice(4)), plan(old, limit, options).map(q => q.slice(4)));
}

// The worker must not touch a registered shell, an explicit model,
// fixed shop signage, a metal band, low or tall blocks or a regional town.
const color = [25, 45, 4, .6, .5, .4, .4, .4, .4, .2, .2, .2, 2, 3 << 4];
for (const options of [
  { bldgColors: [color] }, { roofParts: { 0: { fitted: true, height: 10.5 } } },
  { x: 20 }, { x: 24 }, { k: 2 }, { h: 7 }, { h: 24 }, { tx: 1 },
  { reserve: { ...sample, v: 1 } }, { reserve: { ...sample, dm: [[342, 440]] } },
  { reserve: { ...sample, boxes: [[33, 45, 45, 48]] } }, { reserve: fixed },
]) {
  const a = await build(options), b = await build({ ...options, reserve: null });
  assert.deepEqual(a.coll, b.coll);
  assert.deepEqual(a.wall, b.wall);
}
assert.deepEqual((await build({ lod: 'mid' })).wall, (await build({ lod: 'mid', reserve: null })).wall);
assert.equal(floorFit(tables.slice(0, 24), 0, 0), undefined);
assert.equal(floorFit(tables, 0, 1), undefined);
assert.deepEqual((await build()).wall, current.wall); // after re-init

// Derive expected anchors independently from the existing two catalogues.
const mounts = Object.values(json('chunks/manifest').signMountCm).flatMap(o => Object.keys(o));
const expected = new Set(mounts);
for (const area of UPPER_AREAS) {
  const { upper } = await area.load();
  for (const { at: [x, z] } of upper.walls) expected.add([Math.round(x * 10), Math.round(z * 10)].join(','));
}
assert.deepEqual(new Set(fixed.dm.map(pair => pair.join(','))), expected);
assert.ok(fixed.pad > WALL_REACH + .05);
assert.deepEqual(json('data/worker-tables')[24], fixed);
assert.ok(fixed.boxes.every(b => b.length === 4 && b.every(Number.isInteger) && b[2] >= b[0] && b[3] >= b[1]));
assert.deepEqual(fixed.boxes, shopWallBoxes());
assert.ok(fixed.boxes.length > 0);
console.log('window-grid-shops OK', { sides, panes, anchors: fixed.dm.length, models: fixed.boxes.length });
