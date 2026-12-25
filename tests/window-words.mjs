// Vinyl words on upper windows (public/props-ext/window-words.js): on real windows, clear of boards, never a shop name, the same on every visit.
import assert from 'node:assert/strict';
import { FACE } from '../public/props-ext/facade-relief.js';
import { bandsOf, kindOf, windowRows, windowWords, glassRows, glassNames, nameLines } from '../public/props-ext/window-words.js';

// A wall of 24 m and five storeys that faces +z, eight bays of 3 m, one storey 3.6 m, brick.
const F = new Float32Array(FACE);
F.set([0, 0, 24, 0, 4, 22, 0, 8, 1, 6, 4, 4, 0, 1, .4, .13, .08, .4, .13, .08, 77, 0]);
const wall = { ax: 0, az: 0, rx: 1, rz: 0, nx: 0, nz: 1, len: 24 }, rows = windowRows(F, wall);
assert.equal(rows.length, 5);
for (const r of rows) {
  assert.equal(r.list.length, 8, 'a window on the edge of two cells counts once');
  r.list.forEach(([t, w], i) => assert.ok(Math.abs(t - (i + .5) * 3) < .05 && w > 1 && w < 3));
}
assert.equal(windowRows(F, { ...wall, nz: -1 }).length, 0, 'another wall');
assert.equal(windowRows(F, { ...wall, az: 3 }).length, 0, 'the wall behind');

// Boards go on the solid wall between two rows.
const bands = bandsOf(rows, 0);
assert.equal(bands.length, 4);
bands.forEach((y, i) => assert.ok(y > rows[i].y1 && y < rows[i + 1].y0));

let walls = 0, styles = new Set();
for (let seed = 0; seed < 400; seed++) {
  const taken = [[8, 14, rows[1].y0, rows[1].y1]], out = windowWords(rows, seed, { floor: 5, taken, kinds: seed % 3 ? [] : ['치과'] });
  if (out.length) walls++;
  if (seed % 3 === 0) assert.ok(out.map(s => s.text || '').join('').includes('치과') , 'a real tenant lends its kind to the lowest floor');
  for (const s of out) {
    const row = rows.find(r => s.y - s.h / 2 >= r.y0 && s.y + s.h / 2 <= r.y1), pane = row?.list.find(([t]) => Math.abs(t - s.t) < 1e-6);
    assert.ok(pane && s.w <= pane[1], 'inside one window');
    assert.ok(row.y0 >= 5 && rows.indexOf(row) - rows.findIndex(r => r.y0 >= 5) < 4, 'second to fifth floor');
    assert.ok(!taken.some(o => s.t + s.w / 2 > o[0] && s.t - s.w / 2 < o[1] && s.y > o[2] && s.y < o[3]), 'no word behind a board');
    styles.add(s.band ? 'band' : [...s.text].length === 1 ? 'letter' : 'word');
  }
  // Single letters stand on windows next to each other, so the word can be read.
  const single = out.filter(s => s.text && [...s.text].length === 1);
  for (let i = 1; i < single.length; i++) if (single[i].y === single[i - 1].y) assert.ok(single[i].t - single[i - 1].t < 3.4);
  assert.deepEqual(out, windowWords(rows, seed, { floor: 5, taken, kinds: seed % 3 ? [] : ['치과'] }), 'same words on every visit');
}
assert.ok(walls > 300 && walls < 400, `${walls} of 400 walls carry words`);
assert.equal(styles.size, 3);
assert.equal(kindOf('가나다치과의원'), '치과');
assert.equal(kindOf('가나다상사'), undefined);
// Glass towers: storeys are whole numbers of the second sheet direction, bays of the first. The lobby gets no name.
{
  const f = new Array(FACE).fill(0); // 24 m of glass, bays of 1.5 m, a lobby and nine floors of 4 m
  [f[0], f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8], f[9], f[12], f[13]] = [0, 0, 24, 0, 0, 40, 0, 16, 512 + 16, 512 + 26, 0, 1];
  const wall = { ax: 0, az: 0, rx: 1, rz: 0, nx: 0, nz: 1, len: 24 }, rows = glassRows(f, wall);
  assert.equal(rows.length, 9); assert.ok(Math.abs(rows[0].y - 4) < 1e-6 && Math.abs(rows[0].bay - 1.5) < 1e-6 && rows[0].n === 16);
  assert.equal(glassRows(f, { ...wall, nz: -1 }).length, 0);
  assert.equal(glassNames(rows, [], 5).length, 0, 'no tenant, no name');
  const names = ['가나치과의원', '다라학원'];
  assert.equal(rows[0].odd, 0);
  assert.deepEqual(nameLines('가나다정형외과의원'), ['가나다', '정형외과의원']);
  assert.deepEqual(nameLines('다라학원'), ['다라학원']);
  for (let seed = 0; seed < 60; seed++) {
    const out = glassNames(rows, names, seed), read = out.map(s => s.text).join('');
    assert.ok(out.length && names.join('').startsWith(read), 'only real names: ' + read);
    assert.equal(new Set(out.map(s => s.t)).size, 1, 'names of one wall stand in one column');
    for (const s of out) assert.ok(s.y > 8 && s.y < 40 && Math.abs(s.t / 1.5 % 2 - 1) < 1e-6 && s.w < 3 && s.h > .25, 'a name stands inside one field, between two uprights, from the third floor up');
    assert.deepEqual(out, glassNames(rows, names, seed));
  }
}
console.log('[PASS] window words: five storeys, three styles, clear of boards');
