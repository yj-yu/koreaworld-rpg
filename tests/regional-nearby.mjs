import assert from 'node:assert/strict';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { localBoards, preparePack } from '../public/phone/transit/catalog.js';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { attachBoards, boardingIndex, nearbyDepartures, pageFor, pagePath } from '../public/phone/transit/nearby.js';
import { build, compile, signs, splitPages } from '../tools/regional-transit/nearby.mjs';

const arrayBuffer = buf => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const sign = { x: -42.5, z: 163.4, name: 'River Lane' };
const far = { ...sign, z: 149.8 };
const stop = { id: 'n4', shelter: [sign.x, sign.z], name: 'RiverLane' };
const end = { id: 'n5', shelter: [far.x, far.z], name: far.name };
const local = [[sign, 11], [far, 20]];
const area = {
  id: 'osm-a', stops: [stop, end], routes: [
    { stops: [0, 1], departures: [560, 738] },
    { stops: [1, 0], departures: [] }
  ]
};
const bytes = arrayBuffer(compile([area], [sign, far]));
const oldPage = bytes.slice(0);
for (const format of [0x3142534b, 0x3242534b, 0x3342534b]) {
  new DataView(oldPage).setUint32(0, format, true);
  assert.equal(attachBoards(local, [area], oldPage), local, 'Ignore cached pages from earlier grids');
}
const rows = attachBoards(local, [area], bytes);
assert.equal(rows[0][0].boardArea, area.id);
assert.equal(rows[0][1], 11);
assert.equal(rows[1], local[1]); // End of the line, reverse has no service.
assert.equal(sign.boardArea, undefined);
assert.equal(boardingIndex(area, rows[0][0]), 0);
assert.equal(boardingIndex({ ...area, routes: [] }, rows[0][0]), -1);
assert.equal(boardingIndex(area, { ...rows[0][0], name: 'Old name' }), -1);
assert.equal(boardingIndex(area, { ...rows[0][0], x: -42.6 }), -1);
assert.equal(boardingIndex({ ...area, id: 'osm-other' }, rows[0][0]), -1);
assert.equal(boardingIndex({ ...area, stops: [stop, stop] }, rows[0][0]), -1);
assert.equal(attachBoards(local, [], bytes), local);
assert.equal(attachBoards(local, [area], bytes.slice(0, 12)), local);
assert.deepEqual(attachBoards(local, [area], arrayBuffer(compile([area], [sign, sign]))), local);

// An older tile may still point to a shelter that preparePack rejected.
{
  const raw = { ...area, stops: area.stops.map(s => ({ ...s, lat: 36, lon: 128 })) };
  const at = offset => preparePack(raw, area.id, () => [sign.x + offset, sign.z]);
  const open = pack => boardingIndex(pack, rows[0][0], createPlanner(pack), 550);
  assert.equal(open(at(10)), 0);
  assert.equal(open(at(45)), -1);
  assert.equal(open(at(100)), -1);
  assert.equal(boardingIndex(raw, rows[0][0]), 0, 'the compiler uses unprojected stops');
}

const other = { ...area, id: 'osm-b', routes: [{ stops: [0, 1] }, { stops: [0, 1, 0, 1] }] };
const both = arrayBuffer(compile([area, other], [sign, far]));
assert.equal(attachBoards(local, [other, area], both)[0][0].boardArea, other.id);
const ambiguous = { ...other, id: 'county' };
assert.deepEqual(attachBoards(local, [area, ambiguous],
  arrayBuffer(compile([area, ambiguous], [sign, far])))[0], local[0]);

// A service day without departures can still have an incoming run
// from last night, or a next-day departure just beyond midnight.
{
  const route = { stops: [0, 1, 2], offsets: [0, 20, 40], departures: [],
    previousDepartures: [1430], nextDepartures: [15] };
  const pack = { ...area, stops: [...area.stops, { name: 'Harbour' }], routes: [route] };
  const planner = createPlanner(pack);
  const at = (s, t) => boardingIndex(pack, { ...s, boardArea: pack.id }, planner, t);
  assert.equal(at(sign, 0), -1); // Already left the origin yesterday.
  assert.equal(at(far, 10), 1);
  assert.equal(at(far, 11), -1);
  assert.equal(at(sign, 1259), -1);
  assert.equal(at(sign, 1260), 0);
  assert.equal(at(far, 1439), 1);
  assert.equal(boardingIndex(area, rows[0][0], createPlanner({
    ...area, routes: area.routes.map(r => ({ ...r, offsets: [0, 1] }))
  }), 1200), 0, 'keep the last-bus fallback on a normal service day');
}

// An offline download can end at the seam. Do not discard its signs
// when the request on the other side fails, or load a distant tile.
{
  const visit = async missing => {
    const requests = [];
    const result = await localBoards({ x: -1, z: 8000 }, async path => {
      if (path.endsWith('stops.json')) return { k: [-1, 0, 0, 0, 3, 0] };
      requests.push(path);
      const left = path.includes('bs_-1_');
      if (missing.has(left)) throw Error('not installed');
      return [null, [], [10, 80000], [left ? -20 : 30, 80000, 0, 0, 'River Lane']];
    });
    assert.equal(requests.length, 2);
    return result.map(([s, d]) => [s.x, d]);
  };
  assert.deepEqual(await visit(new Set()), [[-2, 1], [3, 4]]);
  assert.deepEqual(await visit(new Set([true])), [[3, 4]]);
  assert.deepEqual(await visit(new Set([false])), [[-2, 1]]);
  assert.deepEqual(await visit(new Set([true, false])), []);
}

// The request can finish after the original player has left. A later
// visit must get a new opportunity to load the missing lookup.
const previous = globalThis.fetch;
try {
  let calls = 0;
  const controller = new AbortController();
  globalThis.fetch = async (url, { signal }) => {
    calls++;
    assert.equal(url.pathname.endsWith('/phone/transit/' + pagePath(pageFor(sign)).slice(2)), true);
    if (calls === 1) {
      assert.equal(signal, controller.signal);
      return { ok: true, arrayBuffer: async () => { controller.abort(); return bytes; } };
    }
    if (calls === 2) throw Error('offline');
    if (calls === 3) return { ok: false };
    return { ok: true, arrayBuffer: async () => bytes };
  };
  assert.deepEqual(await nearbyDepartures([], [area]), []);
  assert.equal(calls, 0);
  assert.equal(await nearbyDepartures(local, [area], controller.signal), local);
  assert.equal(await nearbyDepartures(local, [area], controller.signal), local);
  assert.equal(calls, 1);
  assert.equal(await nearbyDepartures(local, [area]), local);
  assert.equal(await nearbyDepartures(local, [area]), local);
  assert.deepEqual(await nearbyDepartures(local, [area]), rows);
} finally {
  globalThis.fetch = previous;
}

const read = file => readFileSync(new URL('../public/' + file, import.meta.url));
// The only sign in range here is exactly 960 m west and 280 m north.
// Rounding the separate metre coordinates used to hide it completely.
{
  const rows = JSON.parse(read('korea/bs_0_5.json'));
  const load = path => path.endsWith('stops.json') ? { k: [0, 5] } : rows;
  const at = x => localBoards({ x, z: 82588 }, load);
  const edge = await at(1328);
  assert.deepEqual(edge.map(([s, d]) => [s.name, s.ref, d]), [['쌍죽리', '10146', 1000]]);
  assert.equal((await at(1328.001)).length, 0);
  assert.equal((await at(1327.999))[0][0].ref, '10146');
}

// Loading across a corner must preserve the eight visible signs even if
// the last tile resolves first and fills every slot at the same distance.
{
  const visit = async order => {
    const pending = new Map();
    const result = localBoards({ x: 0, z: 0 }, path => {
      if (path.endsWith('stops.json')) return { k: [-1, -1, 0, -1, -1, 0, 0, 0] };
      if (path === 'korea/bs_-1_0.json') throw Error('not installed');
      return new Promise(resolve => pending.set(path, resolve));
    });
    await Promise.resolve();
    assert.equal(pending.size, 3);
    for (const key of order) {
      const [x, z] = key.split('_').map(Number);
      const rows = Array.from({ length: key === '0_0' ? 9 : 3 }, (_, i) =>
        [x < 0 ? -30 : 30, z < 0 ? -40 : 40, 0, 0, 'Platform', key + '/' + i]);
      if (key === '0_-1') rows.push([0, -10, 0, 0, 'Near', 'first']);
      pending.get('korea/bs_' + key + '.json')(rows);
      await Promise.resolve();
    }
    return (await result).map(([s]) => s.ref);
  };
  const expected = ['first', '-1_-1/0', '-1_-1/1', '-1_-1/2', '0_-1/0', '0_-1/1', '0_-1/2', '0_0/0'];
  assert.deepEqual(await visit(['-1_-1', '0_-1', '0_0']), expected);
  assert.deepEqual(await visit(['0_0', '0_-1', '-1_-1']), expected);
}

// Even a diagonal seam or a negative coordinate must not require a second
// request. All signs below fit inside a circle centred at a cell corner.
for (const x of [-64000, -32000, 0, 32000]) for (let z = -128000; z <= 128000; z += 32000) {
  const corners = [-700, 700].flatMap(dx => [-700, 700].map(dz =>
    ({ x: x + dx, z: z + dz, name: 'Boundary' })));
  assert.equal(new Set(corners.map(pageFor)).size, 4);
  const region = { id: 'seam', stops: corners.map(s => ({ name: s.name, shelter: [s.x, s.z] })),
    routes: [{ stops: [0, 1, 2, 3, 0] }] };
  const pages = splitPages(compile([region], corners), corners);
  for (const sign of corners) {
    const list = corners.map(s => [s, 990]);
    const result = attachBoards(list, [region], arrayBuffer(pages[pageFor(sign)]));
    assert(result.every(([s]) => s.boardArea === 'seam'));
  }
}

const data = build();
const pages = splitPages(data, signs());
for (const [page, expected] of pages.entries()) {
  const deployed = read('phone/transit/' + pagePath(page).slice(2));
  assert.deepEqual(deployed, expected);
  assert.ok(deployed.length <= 24 * 1024, 'Keep each phone lookup within 24 KiB');
}
const { regions } = JSON.parse(read('data/regional-transit/index.json'));
const packs = new Map(regions.map(({ id }) => [id, JSON.parse(read('data/regional-transit/' + id + '.json'))]));
const grouped = pages.map(() => []);
for (const sign of signs()) grouped[pageFor(sign)].push([sign, 0]);
const indexed = grouped.flatMap((list, page) => attachBoards(list, regions, arrayBuffer(pages[page])));
let count = 0;
for (const [s] of indexed) {
  if (!s.boardArea) continue;
  const pack = packs.get(s.boardArea);
  const i = boardingIndex(pack, s);
  assert.ok(i >= 0, 'A displayed shortcut must open an exact departure platform');
  assert.deepEqual(pack.stops[i].shelter, [s.x, s.z]);
  count++;
}
assert.equal(count, data.readUInt32LE(4));
assert.ok(count > 0);
console.log('PASS nearby bus boards', { checked: indexed.length, mapped: count, gzip: gzipSync(data).length });
