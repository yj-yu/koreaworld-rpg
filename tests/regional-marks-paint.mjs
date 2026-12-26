// Surveyed marks on a drawn road: the yellow bits of its kerb line, and bus lane and no lane change lines in place of its own.
import assert from 'node:assert/strict';
import { applyHdPaint } from '../public/traffic-ext/hd-paint.js';
import { DASHED, DOUBLE, SOLID, bare, kerbOf, kerbStyle, withKerb } from '../public/traffic-ext/road-marks/kerb-code.js';
import { kerbLines } from '../public/traffic-ext/road-marks/kerb-lines.js';

// The code sits on top of 23 bits in use, in a 32 bit float, and every reader gets those back.
const f = new Float32Array(1);
for (const blue of [0, 2, 6, 255, 32770, 4194305, 8388607]) for (const kerb of [0, SOLID, DASHED, DOUBLE]) {
  f[0] = withKerb(blue, kerb);
  assert.equal(kerbOf(f[0]), kerb, 'kerb ' + kerb + ' on ' + blue);
  assert.equal(bare(f[0]), blue, blue + ' under kerb ' + kerb);
  assert.equal(kerbOf(withKerb(f[0], SOLID)), SOLID, 'replaced, not added');
}
assert.equal(bare(.13), .13, 'the tone of an unmarked road is left alone');
assert.deepEqual([111, 112, 121, 122, 123, 124].map(kerbStyle), [SOLID, DASHED, DOUBLE, DASHED, DOUBLE, DOUBLE]);

// A flat road north to south, 13 m wide with four lanes, cross-sections every 10 m.
function road(width = 13, code = 16 * 10 * width / 2, rows = 11) {
  const pos = [], norm = [], col = [], uv = [], detail = [], idx = [], n = width > 7 ? 3 : 2;
  for (let i = 0; i < rows; i++) for (let k = 0; k < n; k++) {
    const across = width / 2 - width * k / (n - 1);
    pos.push(-across, 0, -10 * i); norm.push(0, 1, 0); col.push(.13, 1, 0); uv.push(across * .2, 2 * i); detail.push(code);
    if (i && k) { const a = n * i + k; idx.push(a - n - 1, a - n, a, a - n - 1, a, a - 1); }
  }
  return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Float32Array(col), uv: new Float32Array(uv), detail: new Float32Array(detail), idx: new Uint32Array(idx) };
}
const sides = r => [0, 1, 2].map(k => Array.from({ length: 11 }, (_, i) => kerbOf(r.col[3 * (3 * i + k) + 2])).join(''));

const a = road();
// West: surveyed 1.5 m outside our kerb for 50 m, then dashed. East: a double line 5 m off belongs to another road.
kerbLines(a, [[-7.5, 2, -7.5, -52, 111], [-7.4, -55, -7.4, -104, 112], [11.5, 0, 11.5, -100, 121], [-6, -30, 6, -30, 121]], a.detail.length);
assert.deepEqual(sides(a), ['11111122222', '00000000000', '00000000000']);
kerbLines(a, [[5.9, -100, 5.9, 0, 121]], a.detail.length);
assert.equal(sides(a)[2], '33333333333', 'the other kerb, digitised against traffic');
const deck = road(13, 16 * 65 + 8);
assert.equal(kerbLines(deck, [[-6, 0, -6, -100, 111]], deck.detail.length), 0, 'bridges and expressways keep the white line');
assert.equal(kerbLines(road(), undefined, 33), 0);

// Lines on the road. The dividers of a 13 m road lie 3 m from the middle.
const line = (x, kind, type) => [[x, -20, x, -40, kind, type], [x, -40, x, -60, kind, type]];
const paint = (rows, r = road()) => { const n = r.detail.length, stats = applyHdPaint(r, { solids: rows }); return { r, n, stats }; };
const { r, n, stats } = paint(line(3.1, 504, 312));
assert.equal(stats.solids, 2);
const colour = 3 * n;
assert.ok(r.col[colour + 2] > r.col[colour] + .4, 'blue');
assert.equal(r.detail[n], 4, 'dashed');
assert.ok(r.col[3 * 11 + 2] > 0, 'the own divider beside it gives way');
const solid = paint(line(3.1, 506, 211));
assert.ok(solid.stats.solids === 2 && solid.r.detail[solid.n] === 3 && solid.r.col[3 * solid.n] > .6, 'solid white');
const both = paint(line(3.1, 506, 224));
assert.deepEqual([...new Set(both.r.detail.slice(both.n))].sort(), [3, 4], 'one side solid, the other dashed');
assert.equal(paint(line(9, 506, 211)).stats.solids, undefined, 'not beside the road');
assert.equal(paint(line(6.3, 506, 211)).stats.solids, undefined, 'nor over the line along the kerb');
const bus = road(13, 16 * 65 + 2);
assert.equal(paint(line(3.1, 504, 311), bus).stats.solids, undefined, 'a road with its own blue lines gets no second pair');
// Arrows keep to the right of our centre line. Heading north (-z) that is the east side.
const arrow = (x, v, mark) => applyHdPaint(road(), { arrows: [[x, -50, 0, v, 0, mark]] }).arrows || 0;
assert.deepEqual([arrow(4.6, -1, 1), arrow(-4.6, 1, 1)], [1, 1], 'with the traffic');
assert.deepEqual([arrow(-4.6, -1, 1), arrow(4.6, 1, 1)], [0, 0], 'none against it');
assert.equal(arrow(-4.6, -1), 1, 'the survey of Seoul is not checked');
const plain = road(), before = plain.col.slice();
applyHdPaint(plain, {});
assert.deepEqual(plain.col, before);
console.log('[PASS] regional marks on the road: kerb colours, bus lanes, no lane change lines');
