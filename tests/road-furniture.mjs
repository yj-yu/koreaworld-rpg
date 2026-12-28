// Stop signs, height bars, parking entrances and speed humps outside Seoul: the points, the tiles and the rule that puts them on a street
// (scripts/bake-road-furniture.mjs, scripts/road-furniture/parse.mjs, scripts/road-furniture/snap.mjs, scripts/road-furniture/schema.mjs,
// scripts/road-furniture/points.mjs, scripts/road-furniture/ways.mjs, public/props-ext/road-furniture-core.js). Run: node tests/road-furniture.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { KINDS, TILE, SEOUL, inSeoul, encodeTile, decodeTile, tileOf, tilesAround, onStreet, mappedHumps, estimateStays } from '../public/props-ext/road-furniture-core.js';
import { metres, doorOf, kindOf, parse } from '../scripts/road-furniture/parse.mjs';
import { stand, snap } from '../scripts/road-furniture/snap.mjs';
import { pointProblems } from '../scripts/road-furniture/schema.mjs';
import { waysNear } from '../scripts/road-furniture/ways.mjs';

const root = new URL('../', import.meta.url), read = p => fs.readFileSync(new URL(p, root));
const src = JSON.parse(read('data/road-furniture/points.json')), index = JSON.parse(read('public/data/road-furniture/index.json'));

{ // schema and bake
  assert.deepEqual(pointProblems(src), []);
  const broken = structuredClone(src); broken.points.bar[0][2] = 200; broken.points.hump[0] = [0, 0, 0];
  assert.equal(pointProblems(broken).length, 2, 'a 20 m bar and a hump in Seoul are caught');
  execFileSync(process.execPath, [fileURLToPath(new URL('../scripts/bake-road-furniture.mjs', import.meta.url)), '--check']);
  console.log(`[PASS] points and bake: ${src.kept.join(', ')} of ${KINDS.join(', ')}`);
}
{ // tiles: payload, and every point comes back within the grid
  const files = fs.readdirSync(new URL('public/data/road-furniture/', root)), sizes = index.tiles.map(id => read(`public/data/road-furniture/${id}.bin`).length);
  assert.equal(files.length, index.tiles.length + 1);
  assert.ok(Math.max(...sizes) < 8e3 && sizes.reduce((a, b) => a + b) < 6e4 && read('public/data/road-furniture/index.json').length < 4e3, 'tile, total and index budget');
  const back = Object.fromEntries(KINDS.map(k => [k, []]));
  for (const id of index.tiles) { const t = decodeTile(id, read(`public/data/road-furniture/${id}.bin`)); for (const k of KINDS) back[k].push(...t[k]); }
  assert.deepEqual(KINDS.map(k => back[k].length), src.kept);
  assert.ok(KINDS.every(k => back[k].every(r => !inSeoul(r[0], r[1]))), 'none inside the Seoul tables');
  const some = { bar: [[-.1, 15999.9, 35], [-15999, 3, 43]] }, id = tileOf(-.1, 15999.9), got = decodeTile(id, encodeTile(id, some));
  assert.equal(id, '-1_0');
  got.bar.forEach((r, i) => { assert.ok(Math.abs(r[0] - some.bar[i][0]) < .3 && Math.abs(r[1] - some.bar[i][1]) < .3); assert.equal(r[2], some.bar[i][2]); });
  assert.throws(() => decodeTile(id, new Uint8Array(20))); assert.throws(() => decodeTile(id, encodeTile(id, some).slice(0, -1)));
  assert.deepEqual(tilesAround(TILE - 10, 10, 20).sort(), ['0_-1', '0_0', '1_-1', '1_0']);
  console.log(`[PASS] ${sizes.length} tiles, largest ${Math.max(...sizes)} B`);
}
{ // the box is the one the Seoul tables were cut to
  const O = JSON.parse(read('public/chunks/manifest.json')).origin;
  for (const f of ['stop-signs', 'height-bars', 'parking-entrances']) assert.match(read(`scripts/fetch-overture-${f}.py`).toString(), /W, S, E, N = 126\.76, 37\.42, 127\.19, 37\.71/);
  [(126.76 - O.lon) * O.kx, -(37.71 - O.lat) * O.kz, (127.19 - O.lon) * O.kx, -(37.42 - O.lat) * O.kz].forEach((v, i) => assert.ok(Math.abs(v - SEOUL[i]) < .1));
  for (const [x, z] of JSON.parse(read('public/data/stop-signs.json')).s) assert.ok(inSeoul(x, z));
  console.log('[PASS] Seoul keeps its own tables');
}
{ // provinces
  assert.equal(Object.keys(src.sido).length, 16, 'every province but Seoul');
  for (const [name, n] of Object.entries(src.sido)) assert.ok(n[2] > 0 && n[3] > 0, name + ' has entrances and humps');
  assert.ok(Object.values(src.sido).filter(n => n[0]).length >= 12 && Object.values(src.sido).filter(n => n[1]).length >= 11);
  console.log('[PASS] 16 provinces');
}
{ // reading the tags
  assert.deepEqual(['3.3', '3.3 m', '4', "11'6\"", 'default', undefined, '35', '1.2'].map(metres), [3.3, 3.3, 4, null, null, null, null, null]);
  assert.deepEqual(['지하 주차장 입구', '출구', '주차장 출입구', undefined].map(doorOf), [1, 2, 0, 0]);
  assert.deepEqual(kindOf({ highway: 'give_way' }), ['stop', 1]); assert.deepEqual(kindOf({ barrier: 'height_restrictor', maxheight: '2.5' }), ['bar', 25]);
  for (const t of [{ traffic_calming: 'table' }, { traffic_calming: 'island' }, { barrier: 'height_restrictor' }, { amenity: 'parking_entrance', access: 'no' }, undefined]) assert.equal(kindOf(t), null);
  const e = { type: 'node', id: 1, lat: 35, lon: 128, tags: { traffic_calming: 'hump' } };
  assert.equal(parse([e, e, { type: 'way', id: 1, center: { lat: 35, lon: 129 }, tags: e.tags }]).length, 2, 'an element of two boxes counts once');
  console.log('[PASS] tags');
}
{ // the rule that puts a point on a street
  const street = { c: 3, w: 6, pts: [[0, 0], [100, 0]] }, side = { c: 4, w: 5, pts: [[60, 0], [60, 80]] }, ways = [street, side], at = (k, x, z, W = ways) => stand(k, x, z, () => W);
  assert.deepEqual(at('hump', 20, 5), [20, 0], 'onto the line'); assert.equal(at('hump', 20, 7), null);
  assert.equal(at('hump', 20, 1, [{ ...street, bridge: 1 }]), null); assert.equal(at('hump', 20, 1, [{ ...street, c: 1 }]), null, 'no hump on an arterial');
  assert.deepEqual(at('stop', 40, 2), [40, 2]); assert.equal(at('stop', 10, 2), null, 'no junction within 35 m'); assert.equal(at('stop', 40, 2, [street]), null);
  assert.deepEqual(at('bar', 20, 7), [20, 7]); assert.equal(at('bar', 20, 1, [{ ...street, c: 1 }]), null); assert.deepEqual(at('bar', 20, 1, [{ ...street, bridge: 1 }]), [20, 1]);
  assert.deepEqual(at('entrance', 20, -24), [20, -24]); assert.equal(at('entrance', 20, -26), null); assert.equal(at('entrance', 20, 1, [{ ...street, c: 6 }]), null);
  const p = (x, z) => ({ kind: 'hump', value: 0, x, z }), { kept, lost } = snap([p(20, 2), p(22, -2), p(40, 0), p(20, 30)], () => ways);
  assert.deepEqual(kept.map(q => q.x), [20, 40]); assert.deepEqual(lost, { hump: { street: 1, twin: 1 } });
  assert.equal(onStreet([{ c: 3, pts: [[5, 5], [5, 5]] }], 5, 5, 9, 0, 6), null, 'a segment without length');
  console.log('[PASS] snapping');
}
{ // mapped humps and the estimated ones
  const a = { c: 5, w: 4, pts: [[0, 0], [200, 0]] }, b = { c: 5, w: 4, pts: [[0, 90], [200, 90]] }, m = mappedHumps([[50, .2, 0], [50, 40, 0]], [a, b]);
  assert.equal(m.length, 1); assert.equal(m[0].way, a); assert.equal(m[0].ux, 1);
  assert.equal(estimateStays(m, a, 70, 0, true), false, 'near a mapped one'); assert.equal(estimateStays(m, a, 90, 0, true), true, 'farther along in a school zone');
  assert.equal(estimateStays(m, a, 150, 0, false), false, 'a street with mapped humps has no guesses'); assert.equal(estimateStays(m, b, 60, 90, false), true);
  console.log('[PASS] mapped humps replace estimates');
}
{ // the points against the streets of today: a new road survey may move some, not many
  for (const k of KINDS) {
    const L = src.points[k].filter((_, i, A) => !(i % Math.ceil(A.length / 300))), on = L.filter(([x, z]) => stand(k, x, z, waysNear)).length;
    assert.ok(on >= L.length * .9, `${k}: ${on} of ${L.length} still on a street`);
  }
  console.log('[PASS] on the streets of public/korea');
}
