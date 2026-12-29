// Reading surveyed signals (scripts/lib/regional-signals/): lamps to stop lines, stop lines to junctions, ground without lamps, tiles.
// A small made-up survey with known answers, then the committed tiles. Run: node tests/regional-signals-bake.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { surveySignals } from '../scripts/lib/regional-signals/survey.mjs';
import { packTiles } from '../scripts/lib/regional-signals/tiles.mjs';
import { decodeSignals, encodeSignals, tileOf } from '../public/traffic-ext/signal-survey/codec.js';

const layers = {
  C1: { fields: ['id', 'type', 'linkid', 'ref_lane', 'postid', 'updatedate'] }, B2: { fields: ['id', 'kind', 'type', 'l_linkid', 'r_linkid', 'updatedate'] },
  A2: { fields: ['id', 'fromnodeid', 'tonodeid', 'l_linkid', 'r_linkid', 'sectionid', 'itslinkid', 'roadrank', 'roadtype', 'roadno', 'linktype', 'laneno', 'length', 'updatedate'] },
};
// Rows as in the survey: centimetres, first point absolute, then steps
const path = P => P.flatMap(([x, z], i) => i ? [Math.round((x - P[i - 1][0]) * 100), Math.round((z - P[i - 1][1]) * 100), 0] : [x * 100, z * 100, 0]);
const rows = [], batch = '20ZZ';
let n = 0;
const lane = (id, P, { kind = 6, road = 1, rank = 6, by = batch } = {}) => rows.push(['A2', ++n, [0, 0, 0, 0], 0, [`A2${by}${id}`, '', '', '', '', '', '', String(rank), String(road), '', String(kind), '1', 0, ''], [path(P)]]);
const lamp = (type, x, z, link, by = batch) => rows.push(['C1', ++n, [0, 0, 0, 0], 0, [`C1${by}${++n}`, String(type), link ? `A2${by}${link}` : '', 2, '', ''], [x * 100, z * 100, 500]]);
const stop = (x, z, X, Z) => rows.push(['B2', ++n, [0, 0, 0, 0], 0, ['', '530', '211', '', '', ''], [path([[x, z], [X, Z]])]]);
const reader = { index: { layers, tiles: { a: { counts: { C1: 1, A2: 1, B2: 1 }, bounds: [0, 0, 0, 0] } } }, tile: () => rows.map(r => JSON.stringify(r)).join('\n') + '\n' };

// A crossroads at (1000, 1000): east and west bound with arrow lamps, north and south bound without. Lamps hang beyond the junction.
lane('E', [[800, 1002], [985, 1002]]); lane('W', [[1200, 998], [1015, 998]]); lane('S', [[998, 800], [998, 985]]); lane('N', [[1002, 1200], [1002, 1015]]);
stop(985, 1001, 985, 1008); stop(1015, 999, 1015, 992); stop(999, 985, 992, 985); stop(1001, 1015, 1008, 1015);
lamp(2, 1018, 1006, 'E'); lamp(1, 1018, 1009, 'E'); lamp(2, 982, 994, 'W'); lamp(1, 994, 1018, 'S'); lamp(1, 1006, 982, 'N');
lamp(11, 988, 1012); lamp(11, 1012, 988);
// The same road goes on through a junction without a lamp at x = 1400, and past a crossing with a signal at x = 1700.
lane('E2', [[1016, 1002], [1900, 1002]]); lane('W2', [[1900, 998], [1016, 998]]);
stop(1692, 1001, 1692, 1008); stop(1708, 999, 1708, 992); lamp(1, 1706, 1006, 'E2'); lamp(1, 1694, 994, 'W2'); lamp(11, 1700, 1010);
// Beacons in a row along a bend, one pair at a small crossroads
for (const x of [2300, 2340, 2380]) { lane('B' + x, [[x - 30, 1500], [x, 1500]]); lamp(10, x + 2, 1500, 'B' + x); }
lane('F1', [[2900, 1002], [2985, 1002]]); lane('F2', [[2998, 900], [2998, 985]]); lamp(10, 2990, 1006, 'F1'); lamp(10, 2994, 990, 'F2');
// A crew that recorded no lamp at all, and a deck: neither can tell that there is no signal
lane('X', [[1016, 1202], [1500, 1202]], { by: '21YY' }); lane('D', [[1016, 1402], [1500, 1402]], { road: 5 });
{
  const { junctions, empty } = surveySignals(reader, () => true), at = (x, z) => junctions.filter(J => Math.hypot(J.x - x, J.z - z) < 20);
  assert.equal(junctions.length, 3, 'one crossroads, one crossing, one pair of beacons');
  const [X] = at(1000, 1000), [C] = at(1700, 1000), [F] = at(2998, 1002);
  assert.ok(X.cross && X.arms.length === 4 && X.walk === 2 && !X.flash);
  assert.ok(Math.hypot(X.x - 1000, X.z - 1000) < 3, `middle ${X.x}, ${X.z}`);
  const arm = (ux, uz) => X.arms.find(a => a.ux * ux + a.uz * uz > .9);
  assert.ok(arm(1, 0).arrow && arm(-1, 0).arrow && !arm(0, 1).arrow && !arm(0, -1).arrow, 'arrow lamps east and west only');
  assert.ok(Math.abs(arm(1, 0).x - 985) < .1 && arm(1, 0).lined, 'the painted line, not the lamp beyond the junction');
  assert.ok(!C.cross && C.arms.length === 2 && C.walk === 1, 'both directions of the crossing');
  assert.ok(F.flash && F.arms.length === 2, 'beacons on two roads. A row along a bend is no signal');
  const bare = (x, z) => empty.some(([i, j]) => i === Math.floor(x / 32) && j === Math.floor(z / 32));
  assert.ok(bare(1400, 1002), 'surveyed and no lamp');
  assert.ok(!bare(1000, 1002) && !bare(1700, 1002), 'a signal stands there');
  assert.ok(!bare(1400, 1202), 'the other crew recorded no lamps'); assert.ok(!bare(1400, 1402), 'a deck'); assert.ok(!bare(1400, 1600), 'not surveyed');

  const tiles = packTiles(junctions, empty), id = tileOf(1000, 1000), T = decodeSignals(id, tiles.get(id + '.bin'));
  assert.equal(T.junctions.length, 3);
  const Q = T.junctions.find(J => J.arms.length === 4), east = Q.arms.find(a => a.ux > .9);
  assert.ok(Math.hypot(Q.x - X.x, Q.z - X.z) < .3 && Q.walk && Q.cross && east.arrow && Math.abs(east.dist - Math.hypot(985 - X.x, arm(1, 0).z - X.z)) <= .5);
  assert.ok(T.empty(1400, 1002) && !T.empty(1000, 1002) && !T.empty(-5, 1002) && !T.empty(99999, 1002));
  const back = packTiles(junctions.slice().reverse(), empty.slice().reverse());
  assert.ok(Buffer.compare(back.get(id + '.bin'), tiles.get(id + '.bin')) === 0, 'the order of the survey does not matter');
  assert.throws(() => decodeSignals(id, new Uint8Array(8)), /Not a signal tile/);
  assert.throws(() => decodeSignals(id, encodeSignals(id, { junctions, empty: [] }).slice(0, 9)), /Truncated/);
}
{ // South and west of the origin
  const id = tileOf(-100, -20000), b = encodeSignals(id, { junctions: [{ x: -100, z: -20000, arms: [{ heading: -1, dist: 12, arrow: true }] }], empty: [[-4, -625], [-3, -625]] }), T = decodeSignals(id, b);
  assert.ok(Math.abs(T.junctions[0].x + 100) < .3 && Math.abs(T.junctions[0].z + 20000) < .3 && Math.abs(T.junctions[0].arms[0].ux - Math.sin(-1)) < .02);
  assert.ok(T.empty(-100, -19990) && T.empty(-70, -19990) && !T.empty(-60, -19990));
}
{ // The committed tiles: all readable, none over the Seoul map, small enough to load while driving
  const dir = new URL('../public/data/regional-signals/', import.meta.url), { tiles } = JSON.parse(fs.readFileSync(new URL('index.json', dir))), { chunks } = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
  assert.deepEqual(fs.readdirSync(dir).filter(f => f.endsWith('.bin')).sort(), tiles.map(t => t + '.bin').sort());
  let all = 0, bytes = 0;
  for (const id of tiles) {
    const b = fs.readFileSync(new URL(id + '.bin', dir)), T = decodeSignals(id, b);
    bytes += b.length; all += T.junctions.length;
    assert.ok(b.length < 40000, id + ' is ' + b.length);
    for (const J of T.junctions) {
      assert.ok(J.arms.length > 0 && tileOf(J.x, J.z) === id);
      assert.ok(!T.empty(J.x, J.z), 'signal on ground without lamps');
    }
  }
  assert.ok(all > 12000, all + ' signals');
  console.log(`[PASS] regional-signals-bake: ${all} surveyed signals in ${tiles.length} tiles, ${bytes} bytes`);
}
{ // A continuous run crosses a page. Holes and unallocated pages stay clear.
  const id = '-2_-1';
  const cell = k => [k % 500 - 1000, Math.floor(k / 500) - 500];
  const marks = [0, 255, 256, 257, 499, 500, 4095, 249999];
  const pack = indices => encodeSignals(id, { junctions: [], empty: indices.map(cell) });
  const first = decodeSignals(id, pack(marks));
  const second = decodeSignals(id, pack([2, 258]));
  const test = (tile, k) => tile.empty(...cell(k).map(v => v * 32 + 31.99));
  for (const k of marks) {
    assert.ok(test(first, k));
    assert.equal(test(second, k), false);
  }
  for (const k of [1, 2, 254, 258, 498, 501, 1024, 4096, 249998, 250000]) {
    assert.equal(test(first, k), false);
  }
  assert.equal(test(second, 258), true);
  assert.equal(test(decodeSignals(id, pack([])), 0), false);
  // A mark on each page forces the dense representation, including its short last page.
  const dense = decodeSignals(id, pack([...Array.from({ length: 977 }, (_, k) => k * 256), 249999]));
  for (const k of [0, 256, 249856, 249999]) assert.equal(test(dense, k), true);
  for (const k of [1, 255, 249857, 249998, 250000]) assert.equal(test(dense, k), false);
  const raw = (...tail) => decodeSignals(id, Uint8Array.of(...pack([]), ...tail));
  assert.throws(() => raw(128), /Truncated/);
  assert.throws(() => raw(0, 128, 128, 128, 0), /out of range/);
  assert.throws(() => raw(143, 161, 15, 2), /out of range/);
}
