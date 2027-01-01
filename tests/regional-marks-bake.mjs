// The builder of the road marks outside Seoul: boxes to arrows, lanes on the ground, joined, single and cut lines.
import assert from 'node:assert/strict';
import { boxOf, layArrow, readArrow, withoutRepeats } from '../scripts/lib/regional-marks/arrows.mjs';
import { linkMatcher } from '../scripts/lib/regional-marks/link-match.mjs';
import { chain, cut, lengthOf, thin } from '../scripts/lib/regional-marks/lines.mjs';
import { coverage } from '../scripts/lib/regional-marks/overlap.mjs';
import { packer } from '../scripts/lib/regional-marks/packs.mjs';
import { decodePath } from '../scripts/lib/regional-marks/features.mjs';
import { openPack, readCell } from '../public/traffic-ext/road-marks/format.js';

const near = (a, b, e = .01) => assert.ok(Math.abs(a - b) < e, a + ' is not ' + b);
const rect = (x, z, l, w, degrees) => {
  const a = degrees * Math.PI / 180, u = Math.cos(a), v = Math.sin(a);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([s, t]) => [x + s * l / 2 * u - t * w / 2 * v, z + s * l / 2 * v + t * w / 2 * u, 10]);
};

assert.deepEqual(decodePath([100, 200, 300, 50, -50, 1]), [[1, 2, 3], [1.5, 1.5, 3.01]]);
assert.equal(decodePath([100, 200, 300, 50, -50, null]), undefined, 'a line without a height cannot be placed on a level');

// The box gives place and axis, the lane the direction.
const box = boxOf(rect(40, -7, 5, .8, 30));
near(box.x, 40); near(box.z, -7); near(box.length, 5); near(box.width, .8);
near(Math.abs(box.u), Math.cos(Math.PI / 6));
assert.equal(readArrow(0, rect(0, 0, 30, 1, 0)), undefined, 'no arrow is 30 m long');
assert.equal(readArrow(undefined, rect(0, 0, 5, 1, 0)), undefined);
const east = { u: 1, v: 0 }, west = { u: -1, v: 0 };
assert.deepEqual(layArrow(readArrow(1, rect(0, 0, 5, 1.2, 3)), east).map(a => [a.turn, a.kind]), [[0, 1]], 'parallel to the lane');
assert.equal(layArrow(readArrow(1, rect(0, 0, 5, 1.2, 3)), west)[0].turn, 2048, 'and with its traffic');
assert.deepEqual(layArrow(readArrow(0, rect(0, 0, 5, .7, 40)), east), [], 'a box across its lane is another mark');
// North is -z, so a mark that leans left of an eastbound lane has a negative angle.
assert.equal(layArrow(readArrow(12, rect(0, 0, 5, .7, -33)), east).length, 1);
assert.equal(layArrow(readArrow(12, rect(0, 0, 5, .7, 33)), west).length, 0, 'leaning right it does not send traffic to the left');
assert.equal(layArrow(readArrow(13, rect(0, 0, 5, .7, 27)), east).length, 1);
const pair = layArrow(readArrow(6, rect(0, 0, 10, 1.4, 0)), east);
assert.deepEqual(pair.map(a => [a.x, a.kind]), [[2.5, 1], [-2.5, 5]], 'a box of 10 m holds two arrows');
assert.equal(layArrow(readArrow(6, rect(0, 0, 5, 1.4, 0)), east).length, 1);
const marks = [{ x: 0, z: 0, kind: 4 }, { x: .4, z: .1, kind: 2 }, { x: 3.1, z: 0, kind: 0 }];
assert.deepEqual(withoutRepeats(marks).map(a => a.kind), [4, 0], 'the first of two surveys of one mark stays');
assert.deepEqual(withoutRepeats(marks, x => x > 3).map(a => a.kind), [4]);

// The lane at the height of the mark, not the one above it.
const match = linkMatcher();
const low = match.probe(50, 1, 10, 3, ['B']), high = match.probe(50, 1, 16, 3), alone = match.probe(50, 9, 10, 3);
const line = (z, y) => Array.from({ length: 101 }, (_, x) => [x, z, y]);
match.add(line(0, 10), 'A', 1); match.add(line(2.5, 10).reverse(), 'B', 1); match.add(line(0, 16), 'C', 5);
assert.deepEqual([low.link.u, low.link.type], [-1, 1], 'the named lane wins over a closer one');
assert.equal(high.link.type, 5);
assert.equal(alone.link, null);

// Lines.
const wavy = Array.from({ length: 51 }, (_, x) => [x, x === 25 ? .3 : .01 * (x % 2)]);
assert.equal(thin(wavy, .05).length, 5);
assert.deepEqual(thin(wavy, .5), [wavy[0], wavy[50]]);
const L = (code, date, ...P) => ({ code, date, P });
const joined = chain([L(0, 1, [10, 0], [20, 0]), L(0, 1, [0, 0], [10, 0]), L(0, 2, [20, 0], [30, 0]), L(1, 1, [20, 0], [30, 0]), L(0, 1, [20, 0], [20, 9])]);
assert.deepEqual(joined.map(l => lengthOf(l.P)).sort((a, b) => a - b), [9, 10, 10, 20], 'joined within one code and survey, never round a corner');
const ring = chain([L(0, 1, [0, 0], [10, 0], [14, 6]), L(0, 1, [14, 6], [8, 12], [0, 8]), L(0, 1, [0, 8], [-4, 3], [0, 0])]);
assert.equal(ring.length, 1, 'a closed ring has no first line and still comes once');
const pieces = [];
cut([[490, 10], [510, 10], [510, -10]], 500, (i, j, P) => pieces.push([i, j, P]));
assert.deepEqual(pieces, [[0, 0, [[490, 10], [500, 10]]], [1, 0, [[500, 10], [510, 10], [510, 0]]], [1, -1, [[510, 0], [510, -10]]]]);
const seen = coverage(.45);
assert.equal(seen.fresh([[0, 0], [50, 0]]).length, 1);
assert.deepEqual(seen.fresh([[80, .3], [20, .3]]).map(lengthOf).map(Math.round), [30], 'only what the first survey left out');
assert.equal(seen.fresh([[50, 0], [60, .01]]).length, 0, 'which is laid by now');
assert.equal(seen.fresh([[10, 3], [40, 3]]).length, 1, 'the next lane line is a line of its own');
assert.equal(seen.fresh([[25, -10], [25, 10]]).length, 1, 'so is one that crosses');

// Nothing goes into a cell that Seoul owns.
const pack = packer((i, j) => i === 0 && j === 0);
assert.equal(pack.arrow({ x: 499, z: 1, turn: 0, kind: 0 }), false);
assert.equal(pack.arrow({ x: 501, z: -1, turn: 7, kind: 3 }), true);
near(pack.line(0, [[490, 10], [520, 10]]), 20);
const files = pack.files('test'), { index } = JSON.parse(files.get('index.json'));
assert.deepEqual(Object.keys(index), ['0_-1', '0_0']);
const read = [];
for (const [id, i, j] of [['0_-1', 1, -1], ['0_0', 1, 0], ['0_0', 0, 0]]) {
  const b = files.get(id + '.bin');
  readCell(openPack(new Uint8Array(b).buffer), i, j, (...a) => read.push(a), (...l) => read.push(l));
}
assert.deepEqual(read, [[501, -1, 7, 3], [0, [[500, 10], [520, 10]]]]);
console.log('[PASS] regional marks bake: direction, lean, levels, joined and single lines, cells');
