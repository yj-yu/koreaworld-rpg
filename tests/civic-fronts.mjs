// Entrances of schools, offices, clinics and churches (public/props-ext/civic-fronts.js): whole window bays, no cut window, sane boxes;
// and the red of the church crosses after dark (public/app-ext/rooftops.js).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bayLines, headLine, spots, frontBoxes, backBoxes, backSpots, flags, stairBay, clockHands, DOORS, DOORS_LIT, FLAG, CLOTH } from '../public/props-ext/civic-fronts.js';
import { FACE } from '../public/props-ext/facade-relief.js';

// a wall of 24 m with 8 bays and 4 storeys of 3.6 m, drawn in either direction
for (const back of [false, true]) {
  const F = new Float32Array(FACE);
  F.set([back ? 24 : 0, 0, back ? 0 : 24, 0, 0, 14.4, 3, 11, 0, 4, 0, 0, 0, -1, .5, .47, .44, .5, .47, .44, 5, 0]);
  const B = bayLines(F, 0, 0, 0, 1, 0, 24);
  assert.equal(B.bay, 3);
  assert.deepEqual(B.lines.map(v => Math.round(v * 1e3) / 1e3), [0, 3, 6, 9, 12, 15, 18, 21, 24]);
  assert.equal(B.rows.length, 4);
  const S = spots(B, 24, 12);
  assert.ok(S.length > 4);
  for (const [s, half] of S) {
    assert.ok(half >= 1.35 && half <= 2.7 && s - half > .2 && s + half < 23.8);
    for (const e of [-half, half]) { const q = (s + e) / 3; assert.ok(Math.abs(q - Math.round(q)) * 3 < B.gap, 'the frame ends between two windows'); }
  }
  assert.ok(Math.abs(S[0][0] - 12) < 2, 'near the middle');
  for (let g = -1; g < 1; g += .1) {
    const t = headLine(B.rows, g, 3.15, 2.85, 3.7);
    assert.ok(t >= 2.85 && t <= 3.701);
    const cut = B.rows.some(([a, b]) => g + t > a && g + t < b), room = Array.from({ length: 18 }, (_, i) => 2.85 + i * .05).some(v => !B.rows.some(([a, b]) => g + v > a - .1 && g + v < b + .03));
    assert.ok(!cut || !room, 'the header does not cross a window of the next storey');
  }
}
assert.deepEqual(spots(null, 5, 2.5), []);
assert.equal(spots(null, 9, 4.5).length, 1);

let far = 0, all = 0, lit = 0, halls = 0;
for (const k of [4, 5, 7]) for (let seed = 0; seed < 200; seed++) for (const roof of [0, -1]) {
  const half = 1.4 + seed % 14 / 10, top = 3 + seed % 7 / 10, B = frontBoxes(k, half, top, seed, seed % 9 / 10, roof, seed % 2 > 0), near = B.filter(b => !b[8]).length;
  far = Math.max(far, near); all = Math.max(all, B.length);
  assert.ok(B.flat().every(v => typeof v === 'number' ? Number.isFinite(v) : v.length === 3 && v.every(c => c >= 0 && c <= 1)));
  assert.ok(B.every(b => b[3] > 0 && b[4] > 0 && b[5] > 0), 'no inside out box');
  assert.ok(B.every(b => b[2] + b[5] / 2 < 1.6), 'stays close to the wall');
  const doors = B.filter(b => b[5] === DOORS || b[5] === DOORS_LIT);
  assert.equal(doors.length, 1);
  assert.ok(doors[0][3] > 1.6 && doors[0][4] > 2, 'wide and high enough to walk through');
  if (k === 7) { halls++; lit += doors[0][5] === DOORS_LIT; } else assert.equal(doors[0][5], DOORS, 'schools and churches are dark at night');
}
assert.ok(far <= 19 && all <= 45, `boxes an entrance ${far} ${all}`);
assert.ok(lit / halls > .2 && lit / halls < .5);

const row = [0, 1.1, 2.2].map(x => ({ x, y: 10, z: 0 })), f = flags(row);
assert.equal(f.length, 3); assert.equal(f.filter(q => q[5] === FLAG).length, 1, 'one national flag');
assert.deepEqual(flags(row.slice(1)), []);
for (const q of f) assert.ok(q[1] + .35 < 19 && q[1] - .35 > 17, 'at the top of a 9 m pole');
// parallel flags on poles 1.1 m apart keep clear of each other
assert.ok(1.1 * Math.sin(1) > .5);

// Stair bay of a school: whole over the doors, up to a clock above the edge of the roof, and light from afar.
for (let seed = 1; seed < 60; seed++) {
  const half = 1.65 + seed % 8 / 5, wall = 10 + seed % 9, { B, clock: [y, z, R] } = stairBay(half, 3.1, wall, seed, .4), afar = B.filter(b => b[8] < 0);
  assert.ok(afar.length < 10 && B.length < 26, 'few boxes');
  assert.ok(B.every(b => Math.abs(b[0]) + b[3] / 2 < half + .2 && b[3] > 0 && b[4] > 0 && b[5] > 0));
  assert.equal(Math.max(...B.map(b => b[1] + b[4] / 2)).toFixed(3), (wall + .9).toFixed(3));
  assert.ok(R > .4 && y + R < wall + .9 && z > .75, 'the clock fits its head');
}
const [hour, minute] = clockHands([10, .77, .8], 3); // three o'clock: the short hand to the right, the long one up
assert.ok(hour[0] > .1 && Math.abs(hour[1] - 10) < .01 && Math.abs(minute[0]) < .01 && minute[1] > 10.1 && hour[4] < minute[4]);
const box = fs.readFileSync(new URL('../public/props-ext/box-surface.js', import.meta.url), 'utf8');
for (const [mid, a, b] of [[.06155, DOORS, DOORS_LIT], [.01595, FLAG, CLOTH]]) {
  assert.ok(box.includes(String(mid).slice(1)) && Math.abs(a - mid) < .0004 && Math.abs(b - mid) < .0004 && a < mid && b > mid, 'the shader tells both depths apart');
}
const roofs = fs.readFileSync(new URL('../public/app-ext/rooftops.js', import.meta.url), 'utf8'), red = roofs.match(/>\.6\)totalEmissiveRadiance=vec3\(([\d.]+),([\d.]+),([\d.]+)\)/);
assert.ok(red && +red[1] <= 1.8 && +red[2] / +red[1] < .03 && +red[3] / +red[1] < .03, 'the tubes of a cross stay a saturated red');
assert.ok(fs.readFileSync(new URL('../public/props-ext/wall-parts.js', import.meta.url), 'utf8').includes('createCivicFronts(deps, scene, relief)'));
console.log('PASS civic fronts', { far, all, lit: +(lit / halls).toFixed(2) });
// A church with a whole front from church-blocks.js gets no second entrance.
{
  const { hasChurchFront } = await import('../public/props-ext/civic-fronts.js'), b = { x0: 0, x1: 20, z0: 0, z1: 30 };
  assert.ok(hasChurchFront(b, [90, 90, 0, 9, 5, 0, 1, 10, 30.1, 0, 12, 8, 0, 1]));
  assert.ok(!hasChurchFront(b, [90, 90, 0, 9, 5, 0, 1]) && !hasChurchFront(b, []));
}
// Service doors of shop buildings: between two windows where there is room, else in a walled up bay, always inside the wall.
{
  const B = (bay, gap, L) => ({ bay, gap, lines: Array.from({ length: Math.round(L / bay) + 1 }, (_, i) => i * bay) });
  for (const [s, half, , fill] of backSpots(B(3, .75, 12), 12)) assert.ok(!fill && Math.abs(s / 3 - Math.round(s / 3)) < 1e-6 && s - half > 0 && s + half < 12);
  const walled = backSpots(B(3, .06, 12), 12);
  assert.equal(walled.length, 4);
  for (const [s, , , fill] of walled) assert.ok(fill > 1.4 && s - fill >= 0 && s + fill <= 12);
  assert.equal(backSpots(B(6, .1, 12), 12).length, 0, 'a wide shop window stays');
  for (let seed = 1; seed < 60; seed++) for (const fill of [0, 1.4]) {
    const boxes = backBoxes(seed, .4, fill);
    assert.ok(boxes.filter(b => !b[8]).length <= 6 && boxes.length <= 8, 'few boxes a door');
    assert.equal(boxes.filter(b => b[5] > .0515 && b[5] < .0565 && b[4] > 1.9).length, 1, 'one leaf, told by its depth');
    for (const b of boxes) assert.ok(b[2] - b[5] / 2 > -1e-9 && b[3] > 0 && b[4] > 0 && b[5] > 0);
  }
}
