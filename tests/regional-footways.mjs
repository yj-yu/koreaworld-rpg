// Surveyed pavements outside Seoul (public/data/regional-footways): the packs fit the road tiles, every width is one a
// builder can lay, and the reading of one cross section and of one road side keeps to its rules.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { decodeWalks, encodeWalks, indexWalks } from '../public/structs/footways/codec.js';
import { createWalkSurvey, handOver } from '../public/structs/footways/page.js';
import { packOf, slotKey, slotRange, slotRoads } from '../public/structs/footways/slot.js';
import { along, prepare, sideAt } from '../public/structs/footways/match.js';
import { ringsOf, spans, edgeIndex, FOOT, TRACK } from '../scripts/lib/regional-footways/areas.mjs';
import { section } from '../scripts/lib/regional-footways/section.mjs';
import { profile, simplify } from '../scripts/lib/regional-footways/profile.mjs';
import { walkable } from '../scripts/lib/regional-footways/roads.mjs';

// One square ring in the source's own steps, with a hole.
const box = (x0, z0, x1, z1) => [x0, z0, 100, x1 - x0, 0, 0, 0, z1 - z0, 0, x0 - x1, 0, 0].map(v => v * 1);
const cm = b => b.map((v, i) => i % 3 === 2 ? v : v * 100);
{
  const rings = ringsOf([[cm(box(0, 7, 100, 11)), cm(box(40, 8, 60, 9))]]);
  assert.equal(rings.length, 2);
  const area = { kind: FOOT, box: [0, 7, 100, 11], rings }, edges = edgeIndex([area, { kind: TRACK, box: [0, 9, 100, 10.5], rings: ringsOf([[cm(box(0, 9, 100, 10.5))]]) }]);
  assert.deepEqual(spans(edges, 20, 0, 0, 1, 20).map(s => s.map(v => +v.toFixed(2))), [[FOOT, 7, 11], [TRACK, 9, 10.5]]);
  assert.deepEqual(spans(edges, 50, 0, 0, 1, 20).map(s => s.map(v => +v.toFixed(2))), [[FOOT, 7, 8], [FOOT, 9, 11], [TRACK, 9, 10.5]], 'a hole is no pavement');
  assert.deepEqual(section(spans(edges, 20, 0, 0, 1, 20), 2, 6), { from: 7, w: 4, at: 2, track: 1.5, shared: false });
}

// What counts as the pavement of a road 12 m wide.
assert.equal(section([], 2, 6), null, 'nothing surveyed');
assert.equal(section([[FOOT, 15, 18]], 2, 6), false, 'too far from the kerb');
assert.equal(section([[FOOT, 11, 14]], 3, 6), false, 'a small street has its pavement at the kerb');
assert.equal(section([[FOOT, 0, 9]], 2, 6), false, 'an area across the road');
assert.equal(section([[FOOT, 6, 17]], 2, 6), false, 'the pavement of the side street');
assert.equal(section([[TRACK, 6, 7.2]], 2, 6), false, 'a narrow track without its footway says nothing about people');
assert.equal(section([[TRACK, 6, 9]], 2, 6).shared, true);
assert.deepEqual(section([[TRACK, 6, 7.5], [FOOT, 8.5, 10]], 2, 6), { from: 6, w: 4, at: 0, track: 1.5, shared: false }, 'a planted strip between them stays');
assert.equal(section([[FOOT, 6, 8], [FOOT, 10, 13]], 2, 6).w, 2, 'a wider gap ends it');

// Along a road side.
const side = (n, f) => Array.from({ length: n }, (_, i) => ({ s: i * 4, sec: f(i) })), walk = (w, at = 0, track = 0) => ({ w, at, track }), all = v => () => v;
{
  const n = 41, L = 160;
  assert.deepEqual(profile(side(n, all(walk(3))), Array(n).fill(false), L), [[[0, 3, 0, 0], [160, 3, 0, 0]]]);
  assert.deepEqual(profile(side(n, i => walk(i === 20 ? 8 : 3)), Array(n).fill(false), L), [[[0, 3, 0, 0], [160, 3, 0, 0]]], 'one corner does not widen a street');
  assert.equal(profile(side(n, i => i > 9 && i < 13 ? null : walk(3)), Array(n).fill(false), L).length, 1, 'a driveway is no gap');
  const cut = profile(side(n, i => i > 15 ? null : walk(3)), Array(n).fill(true), L);
  assert.equal(cut.length, 2); assert.equal(cut[1][0][1], 0, 'no pavement where only the other side has one');
  assert.equal(profile(side(n, i => i > 15 ? null : walk(3)), Array(n).fill(false), L).length, 1, 'unknown where neither side has one');
  assert.equal(profile(side(n, i => i > 15 ? false : walk(3)), Array(n).fill(true), L).length, 1, 'unknown where something unclear lies');
  const tr = profile(side(n, i => i < 20 ? walk(5, 3, 1.5) : walk(5)), Array(n).fill(false), L)[0];
  assert.ok(sideAt([tr], 40)[2] > 1.4 && sideAt([tr], 120)[2] === 0 && sideAt([tr], 78)[1] === 3, 'a track keeps its place where it ends');
  assert.ok(simplify([[0, 2, 0, 0], [50, 2.1, 0, 0], [100, 2, 0, 0]]).length === 2);
}

// Both sides of the lookup threshold, in file order rather than slot order.
for (const size of [1, 127, 128, 1024]) {
  const cells = Array.from({ length: size }, (_, i) => {
    const slot = i * 977 % 1024;
    return { tx: slot & 31, tz: slot >> 5, key: i, roads: [] };
  });
  const index = indexWalks(encodeWalks(cells));
  assert.deepEqual([...index.keys()], cells.map(c => c.tz * 32 + c.tx));
  for (const c of cells) assert.equal(index.get(c.tz * 32 + c.tx).key, c.key);
  for (const missing of [-1, 1024, '0', .5]) assert.equal(index.get(missing), undefined);
  assert.throws(() => indexWalks(encodeWalks([...cells, cells[0]])), /slot/);
}

// Round trip, and the direction of a drawn road does not swap its sides.
{
  const cells = [{ tx: -3, tz: 540, key: 0xfedcba98, roads: [{ i: 2, sides: [[[[0, 3.2, 1, 1.5], [300, 4, 0, 0]]], []] }, { i: 300, sides: [[], [[[5, 0, 0, 0], [90, 0, 0, 0]]]] }] }];
  const back = decodeWalks(encodeWalks(cells)).get((540 & 31) << 5 | -3 & 31);
  assert.deepEqual(back, { key: 0xfedcba98, roads: cells[0].roads });
  const bytes = encodeWalks(cells);
  const padded = new Uint8Array(bytes.length + 8);
  padded.set(bytes, 3);
  const index = indexWalks(padded.subarray(3, 3 + bytes.length));
  const slot = (540 & 31) << 5 | -3 & 31;
  assert.equal(index.get(0), undefined);
  const first = index.get(slot);
  assert.deepEqual(first, back);
  first.roads[0].sides[0].length = 0;
  assert.deepEqual(index.get(slot), back, 'discarded cells cannot mutate another build');
  for (let end = 0; end < bytes.length; end++) assert.throws(() => indexWalks(bytes.subarray(0, end)));
  assert.throws(() => indexWalks(encodeWalks([...cells, ...cells])), /slot/);
  assert.throws(() => indexWalks(Uint8Array.of(...bytes.subarray(0, 4), 128, 128, 128, 128, 16)), /integer/);
  assert.throws(() => encodeWalks([{ ...cells[0], roads: [{ i: 0, sides: [[[[9, 1, 0, 0], [4, 1, 0, 0]]], []] }] }]));
  const road = prepare({ w: 12, P: [[0, 0], [100, 0], [100, 50]], sides: [] });
  assert.deepEqual(along(road, 30, .1, 1, 0), [30, 1]);
  assert.deepEqual(along(road, 30, .1, -1, 0), [30, -1]);
  assert.deepEqual(along(road, 100, 20, 0, 1), [120, 1]);
  assert.equal(along(road, 30, 2, 1, 0), null); assert.equal(along(road, 30, 0, 0, 1), null, 'a street across it');
}

// Every shipped pack against its road tile.
const dir = new URL('../public/data/regional-footways/', import.meta.url), { size, packs } = JSON.parse(fs.readFileSync(new URL('index.json', dir)));
assert.equal(size, 16000);
assert.deepEqual(fs.readdirSync(dir).filter(f => f !== 'index.json').map(f => f.slice(0, -4)).sort(), packs);
const seoul = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))).chunks;
let bytes = 0, cells = 0, stale = 0, roads = 0, metres = 0, tracks = 0;
for (const name of packs) {
  const file = fs.readFileSync(new URL(name + '.bin', dir)), [gx, gz] = name.split('_').map(Number), u8 = new Uint8Array(inflateRawSync(fs.readFileSync(new URL(`../public/korea/r_${name}.bin`, import.meta.url)))), dv = new DataView(u8.buffer);
  bytes += file.length;
  const index = indexWalks(file);
  const slots = [...index.keys()];
  const rebuilt = slots.reverse().map(at => ({ tx: at & 31, tz: at >> 5, ...index.get(at) }));
  assert.deepEqual(encodeWalks(rebuilt.reverse()), new Uint8Array(file), name + ' round trip');
  for (const [at, cell] of decodeWalks(file)) {
    const tx = gx * 32 + (at & 31), tz = gz * 32 + (at >> 5), [a, b] = slotRange(dv, tx, tz);
    cells++;
    assert.equal(packOf(tx, tz), name); assert.ok(!seoul[tx + ',' + tz], 'Seoul keeps its own pavements');
    if (slotKey(u8, a, b) !== cell.key) { stale++; assert.equal(handOver(cell, { u8, dv }, tx, tz), null, 'widths of other roads are not used'); continue; }
    const list = slotRoads(dv, a, b, tx, tz), hand = handOver(cell, { u8, dv }, tx, tz);
    assert.equal(hand.length, cell.roads.length);
    cell.roads.forEach(({ i, sides }, k) => {
      const r = list[i], L = prepare(hand[k]).S.at(-1); roads++;
      assert.ok(walkable(r), 'a road without pavements'); assert.deepEqual(hand[k].P, r.P);
      for (const runs of sides) {
        let end = -1;
        for (const run of runs) {
          assert.ok(run.length > 1 && run[0][0] >= end && run.at(-1)[0] <= L + 1); end = run.at(-1)[0];
          run.forEach(([s, w, off, track], n) => {
            assert.ok(!n || s > run[n - 1][0]); assert.ok(w === 0 ? run.length === 2 : w >= .8 && w <= 9, 'width ' + w);
            assert.ok(off + track <= w + .11, `track ${[s, w, off, track]} outside its band`);
          });
          if (run[0][1]) { metres += end - run[0][0]; if (run.some(n => n[3])) tracks++; }
        }
      }
    });
  }
}
assert.ok(stale < cells * .02, `${stale} of ${cells} cells no longer fit their roads: run scripts/build-regional-footways.mjs`);
assert.ok(metres > 3e6 && tracks > 1000);
{ // One changed byte in a cell switches its widths off.
  const name = packs[0], raw = new Uint8Array(inflateRawSync(fs.readFileSync(new URL(`../public/korea/r_${name}.bin`, import.meta.url)))), dv = new DataView(raw.buffer), [gx, gz] = name.split('_').map(Number);
  const [at, cell] = [...decodeWalks(fs.readFileSync(new URL(name + '.bin', dir)))][0], tx = gx * 32 + (at & 31), tz = gz * 32 + (at >> 5);
  assert.ok(handOver(cell, { u8: raw, dv }, tx, tz)); raw[slotRange(dv, tx, tz)[0] + 9] ^= 1; assert.equal(handOver(cell, { u8: raw, dv }, tx, tz), null);
}
console.log('regional-footways', { packs: packs.length, kB: Math.round(bytes / 1e3), cells, stale, roads, sideKm: Math.round(metres / 1e3), tracks });
// Read one dense tile through the real page cache. A second ready() can
// arrive before the first one has resumed from awaiting the same files.
{
  let name, index;
  for (const pack of packs) {
    const candidate = indexWalks(fs.readFileSync(new URL(pack + '.bin', dir)));
    if ([...candidate.keys()].length > 96) {
      name = pack;
      index = candidate;
      break;
    }
  }
  assert.ok(index);
  const [gx, gz] = name.split('_').map(Number);
  const u8 = new Uint8Array(inflateRawSync(fs.readFileSync(new URL('../public/korea/r_' + name + '.bin', import.meta.url))));
  const roads = { u8, dv: new DataView(u8.buffer) };
  const point = id => [gx * 32 + (id & 31), gz * 32 + (id >> 5)];
  const slots = [...index.keys()].filter(id => handOver(index.get(id), roads, ...point(id))).slice(0, 97);
  assert.equal(slots.length, 97);
  const first = point(slots[0]);
  let reads = 0;
  const survey = createWalkSurvey({
    tileFiles: limit => limit === 1 ? () => new Set([name]) : () => ({
      get(id) { reads++; return index.get(id); },
    }),
    roadPack: () => roads,
  });
  await Promise.all([survey.ready(...first), survey.ready(...first)]);
  assert.equal(reads, 1, 'concurrent builders must not decode the same surveyed cell twice');
  const expected = handOver(index.get(slots[0]), roads, ...first);
  assert.deepEqual(survey.of(...first), expected);
  for (const id of slots.slice(1, 96)) await survey.ready(...point(id));
  await survey.ready(...first);
  assert.equal(reads, 96);
  await survey.ready(...point(slots[96]));
  assert.equal(survey.of(...first), null);
  await survey.ready(...first);
  assert.equal(reads, 98);
  assert.deepEqual(survey.of(...first), expected);
  const missing = Array.from({length: 1024}, (_, i) => i).find(i => !index.get(i));
  assert.notEqual(missing, undefined);
  await Promise.all([survey.ready(...point(missing)), survey.ready(...point(missing))]);
  assert.equal(survey.of(...point(missing)), null);
  assert.equal(reads, 99, 'an empty cell is conclusive');

  // Re-entering the first cell must recheck its road bytes even if the
  // same survey file remains resident after the cell left the live window.
  for (const restore of [false, true]) for (const change of ['none', 'roads', 'survey']) {
    let version = Symbol(), decodes = 0;
    let loads = 0;
    const file = () => ({ version, get(id) { decodes++; return index.get(id); } });
    const files = () => { loads++; return file(); };
    const roadPack = () => { loads++; return roads; };
    const cached = createWalkSurvey({
      tileFiles: limit => limit === 1 ? () => new Set([name]) : files,
      roadPack,
    });
    for (const id of slots) await cached.ready(...point(id));
    assert.equal(cached.of(...first), null);
    const [start] = slotRange(roads.dv, ...first);
    if (change === 'roads') u8[start + 9] ^= 1;
    if (change === 'survey') version = Symbol();
    try {
      if (!restore) {
        await Promise.all([cached.ready(...first), cached.ready(...first)]);
        assert.equal(decodes, change === 'none' ? 97 : 98);
        assert.deepEqual(cached.of(...first), change === 'roads' ? null : expected);
        continue;
      }
      // The raw chunk survived in an LRU and skipped regional assembly.
      // Missing sources must not lead to a retry during worker dispatch.
      assert.equal(cached.of(...first, true), null);
      files.peek = file;
      assert.equal(cached.of(...first, true), null);
      roadPack.peek = () => roads;
      assert.equal(cached.of(...first), null);
      const value = cached.of(...first, true);
      assert.deepEqual(value, change === 'roads' ? null : expected);
      assert.equal(cached.of(...first, true), value);
      assert.equal(loads, 97 * 2);
      assert.equal(decodes, change === 'none' ? 97 : 98);
      await Promise.all([cached.ready(...first), cached.ready(...first)]);
      assert.equal(cached.of(...first), value);
      assert.equal(loads, 97 * 2);
    } finally {
      if (change === 'roads') u8[start + 9] ^= 1;
    }
  }
}
