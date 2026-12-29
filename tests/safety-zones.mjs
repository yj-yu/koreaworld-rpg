// Surveyed safety zones outside Seoul: chaining the lines, what keeps a zone out, the packs, and the paint on the road mesh.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chainLines, closeZones, simplify, simple, area, inside } from '../scripts/lib/safety-zones/rings.mjs';
import { surveyReason, roadFit, estimatedLanes, edgeDistance } from '../scripts/lib/safety-zones/clearance.mjs';
import { hatch } from '../scripts/lib/safety-zones/hatch.mjs';
import { cellMap } from '../scripts/lib/regional-decks/road-net.mjs';
import { encodeZones, decodeZones, TILE } from '../public/structs/safety-zones/codec.js';
import { triangles, border, insideZone, layZones, builtOver, LINE } from '../public/structs/safety-zones/mesh.js';
import { createZones } from '../public/structs/safety-zones/page.js';
import { clearPadFaces } from '../public/traffic-ext/hd-paint.js';

const { abs, hypot, PI } = Math, file = f => fs.readFileSync(new URL('../' + f, import.meta.url));
const line = (type, ...P) => ({ type, P });

// four sides in any order and direction are one ring
const box = [line('111', [0, 0], [10, 0]), line('111', [10, 4.1], [10, .1]), line('111', [0, 4], [0, .1]), line('211', [0, 4.2], [5, 4], [10, 4])];
const [ring] = chainLines(box); assert.ok(ring.gap < .35); assert.equal(ring.type, '111', 'the colour of most of the line');
const [z, ...more] = closeZones(box); assert.equal(more.length, 0); assert.ok(z.yellow && z.closed && abs(z.area - 41) < 1.5 && area(z.P) > 0);
// a nose that is open at its wide end is closed, a lone line and a sliver are no area, a second delivery is not painted twice
const nose = [line('211', [0, 0], [20, 0]), line('211', [0, 0], [20, 3])], count = {};
assert.equal(closeZones([...nose, line('111', [50, 0], [80, 0]), line('111', [90, 0], [99, 0], [99, .1], [90, .1], [90, 0]), ...nose.map(l => ({ ...l, P: l.P.map(([a, b]) => [a + .02, b + 40]) })), ...box.map(l => ({ ...l, P: l.P.map(([a, b]) => [a + 200, b]) })), ...box.map(l => ({ ...l, P: l.P.map(([a, b]) => [a + 200.4, b + .4]) }))], count).filter(q => !q.closed).length, 2);
assert.equal(count.open, 1); assert.equal(count.sliver, 1);
assert.deepEqual(simplify([[0, 0], [5, .02], [10, 0], [10, 5]]), [[0, 0], [10, 0], [10, 5]]);
assert.ok(!simple([[0, 0], [10, 10], [10, 0], [0, 10]])); assert.ok(simple(z.P));

// survey against survey
const zone = closeZones([line('111', [0, 0], [30, 0], [30, 4], [0, 4], [0, 0])])[0], place = (...S) => { const m = cellMap(20); for (const s of S) m.add((s[0] + s[2]) / 2, (s[1] + s[3]) / 2, s); return m; };
const lane = (x0, z0, x1, z1, ground = true) => { const out = []; const n = Math.ceil(hypot(x1 - x0, z1 - z0) / 8); for (let i = 0; i < n; i++) out.push([x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, x0 + (x1 - x0) * (i + 1) / n, z0 + (z1 - z0) * (i + 1) / n, ground]); return out; };
const none = cellMap(20), beside = place(...lane(50, -2, -20, -2), ...lane(-20, 6, 50, 6));
assert.equal(surveyReason(zone, { links: beside, walks: none }), null);
assert.equal(surveyReason(zone, { links: none, walks: none }), 'no lane');
assert.equal(surveyReason(zone, { links: place(...lane(-20, -2, 50, -2, false)), walks: none }), 'level', 'on a viaduct');
assert.equal(surveyReason(zone, { links: place(...lane(-20, 2, 50, 2)), walks: none }), 'lane');
const walk = cellMap(20); walk.add(10, -5, [[10, -5], [15, -5], [15, 9], [10, 9]]); assert.equal(surveyReason(zone, { links: beside, walks: walk }), 'crossing');
// survey against the roads of the game
const road = (pts, more) => ({ c: 2, fl: 0, w10: 140, pts, ...more });
assert.equal(roadFit(zone, [road([-50, 2, 80, 2])], beside).why, null, 'cars keep to the surveyed lanes on either side');
assert.equal(roadFit(zone, [road([-50, 2, 80, 2])], none).why, 'driven', 'no survey to steer them');
assert.equal(roadFit(zone, [road([-50, 40, 80, 40])], beside).why, 'off the roads');
assert.equal(roadFit(zone, [road([-50, 2, 80, 2]), road([10, -50, 10, 50], { fl: 64, w10: 60 })], beside).why, 'level');
assert.equal(roadFit(zone, [road([-50, -3.6, 80, -3.6], { w10: 70 }), road([-50, 7.6, 80, 7.6], { w10: 70 })], beside).why, null, 'between two carriageways');
assert.ok(estimatedLanes(road([0, 0, 30, 0]), none).length > 0 && estimatedLanes({ ...road([0, 0, 30, 0]), fl: 2 }, none).every(([, y]) => abs(y) < 7));
assert.ok(abs(edgeDistance(zone.P, 15, 1) - 1) < 1e-9);

// strokes: chevrons between two streams that open with the traffic, slanted at a kerb
const both = hatch(zone, place(...lane(-20, -2, 50, -2), ...lane(-20, 6, 50, 6))), side = hatch(zone, place(...lane(50, -2, -20, -2)));
assert.ok(both.chevron && abs(Math.cos(both.axis) - 1) < 1e-6); assert.ok(!side.chevron && abs(Math.cos(side.axis) + 1) < 1e-6 && abs(side.off + 2) < .2);

// triangles fill the outline, also a hollow one, and the border stays inside
for (const P of [zone.P, [[0, 0], [10, 0], [10, 10], [5, 2], [0, 10]], [[0, 0], [20, 0], [20, 1], [3, 1.2], [2, 6], [0, 6]]]) {
  const T = triangles(P); let s = 0; for (let i = 0; i < T.length; i += 3) s += area([P[T[i]], P[T[i + 1]], P[T[i + 2]]]);
  assert.ok(abs(s - area(P)) < 1e-6 && T.length <= 3 * (P.length - 2));
  for (const [i, q] of border(P).entries()) assert.ok(hypot(q[0] - P[i][0], q[1] - P[i][1]) < 3.05 * LINE * 2);
}
assert.ok(border(zone.P).every(q => inside(zone.P, ...q)));
const spot = { P: zone.P, box: [0, 0, 30, 4] };
assert.ok(insideZone([spot], 5, 2) && !insideZone([spot], 5, 4.2) && insideZone([spot], 5, 4.2, .3) && !insideZone([spot], 5, 4.4, .3));
assert.ok(builtOver(spot, [{ pts: [10, 1, 12, 1, 12, 9, 10, 9] }]) && builtOver(spot, [{ pts: [-50, -50, 90, -50, 90, 50, -50, 50] }]) && !builtOver(spot, [{ pts: [10, 5, 12, 5, 12, 9, 10, 9] }]) && !builtOver(spot, undefined));

// the buffer of the worker
function buffer() { const p = [], det = [], idx = [], col = [], uv = []; return { p, det, idx, col, uv, v: (x, y, z, a, b, c, tone, d, u, w) => { p.push(x, y, z); det.push(d); col.push(...tone); uv.push(u, w); return det.length - 1; }, t: (...q) => idx.push(...q), q(a, b, c, d) { this.t(a, b, c); this.t(a, c, d); } }; }
const B = buffer(), ranges = [], painted = { ...spot, own: true, x: 15, z: 2, axis: 0, chevron: true, yellow: true };
assert.equal(layZones(B, [{ ...painted, own: false }], () => 0, .1, ranges), false, 'a neighbour paints its own');
assert.equal(layZones(B, [painted], x => x * .01, .1, ranges), true);
assert.equal(B.det.length, 4 + 10); assert.deepEqual(ranges.map(v => +v.toFixed(3)), [0, 4, .1, 4, 14, .108]); assert.ok(Math.max(...B.idx) < B.det.length);
assert.ok(B.uv.slice(0, 8).filter((_, i) => !(i & 1)).every(u => abs(abs(u) - 2) < 1e-6), 'the middle line of the strokes runs along the zone');
// a road that lies over its grade lifts the zone above it, and the border above the strokes
const flat = new Float32Array([...B.p, -5, .13, -5, 40, .5, -5, 40, .5, 9, -5, .13, 9]), detail = new Float32Array([...B.det, 1600, 1600, 1600, 1600]), geo = { pos: flat, idx: new Uint32Array([...B.idx, 14, 15, 16, 14, 16, 17]), detail, bs: [15, 0, 2, 20] };
for (const [k, gap] of [[8, .012], [3, .02]]) clearPadFaces(geo, 18, 18, 18, i => detail[i] === k, gap);
for (let i = 0; i < 14; i++) assert.ok(flat[3 * i + 1] >= .13 + (flat[3 * i] + 5) * .37 / 45 + (i < 4 ? .0119 : .0199), 'above the road');

// the packs in the repository
const index = JSON.parse(file('public/data/safety-zones/index.json')).tiles, seoul = JSON.parse(file('public/chunks/manifest.json')).chunks; let n = 0, bytes = 0, corners = 0, largest = 0;
const names = Object.keys(index); assert.deepEqual(fs.readdirSync(new URL('../public/data/safety-zones/', import.meta.url)).filter(f => f.endsWith('.bin')).sort(), names.map(k => k + '.bin').sort());
const byChunk = [];
for (const k of names) {
  const b = file(`public/data/safety-zones/${k}.bin`), [a, c] = k.split('_').map(Number), cells = decodeZones(b, a, c); bytes += b.length; largest = Math.max(largest, b.length);
  for (const [key, list] of cells) { assert.ok(!seoul[key], 'Seoul has its own'); byChunk.push(list.length); for (const q of list) { n++; corners += q.P.length; assert.ok(area(q.P) > .8 && simple(q.P) && triangles(q.P)); } }
}
assert.ok(n > 1500, `${n} zones`); assert.ok(bytes < 200e3 && largest < 30e3);
const one = { P: zone.P.map(([a, b]) => [a - 16100, b + 33000]), home: [-16085, 33002], x: -16085, z: 33002, axis: PI, chevron: true, yellow: false };
const back = decodeZones(encodeZones([one]), Math.floor(-16085 / 500 / TILE), Math.floor(33002 / 500 / TILE)), [got] = back.get('-33,66');
assert.ok(got.P.every((p, i) => hypot(p[0] - one.P[i][0], p[1] - one.P[i][1]) < .02) && abs(got.axis - PI) < .02 && got.chevron && !got.yellow);
assert.throws(() => decodeZones(encodeZones([one]).subarray(0, 20), 0, 0)); assert.throws(() => decodeZones(new Uint8Array(6), 0, 0), /Invalid SZN1/);

// the page: a failed pack leaves the road as it is and is asked for again
const [first] = names, [ta, tb] = first.split('_').map(Number), some = [...decodeZones(file(`public/data/safety-zones/${first}.bin`), ta, tb).keys()][0].split(',').map(Number);
let calls = 0; const retry = [], zonesOf = createZones({ catalogue: () => async () => index, missing: (defer, load) => defer?.(load), get: async name => { if (!calls++) throw Error('slow'); const b = file('public/data/' + name.replace('../', '').split('?')[0]); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } });
assert.equal(await zonesOf({ tx: some[0], tz: some[1] }, f => retry.push(f)), undefined); assert.equal(retry.length, 1, 'one retry per failed survey pack'); assert.ok(await retry[0]());
const here = await zonesOf({ tx: some[0], tz: some[1] }); assert.ok(here.some(q => q.own)); const before = calls; await zonesOf({ tx: some[0], tz: some[1] }); assert.equal(calls, before, 'kept');
assert.equal(await zonesOf({ tx: 9999, tz: 9999 }), undefined);
// At a four-pack corner, nine neighboring cells share four files. A
// successful retry for one of them must not suppress the other three.
const cornerIndex = { '-1_-1': 'a', '-1_0': 'b', '0_-1': 'c', '0_0': 'd' };
const callbacks = [], attempts = [];
let offline = true;
const corner = createZones({
  catalogue: () => async () => cornerIndex,
  missing: (defer, load) => defer(load),
  get: async name => {
    attempts.push(name);
    if (offline) throw Error('unavailable');
    return encodeZones([]);
  }
});
const atCorner = () => corner({ tx: 0, tz: 0 }, load => callbacks.push(load));
await atCorner();
assert.equal(attempts.length, 4);
assert.equal(callbacks.length, 4);
offline = false;
await Promise.all(callbacks.map(load => load()));
assert.deepEqual(attempts.slice(4), attempts.slice(0, 4));
await atCorner();
assert.equal(attempts.length, 8, 'all four recovered packs stay cached');
console.log('safety-zones', { zones: n, corners, kB: Math.round(bytes / 1e3), largestKB: +(largest / 1e3).toFixed(1), mostInAChunk: Math.max(...byChunk) });
