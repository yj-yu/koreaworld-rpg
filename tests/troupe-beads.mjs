import assert from 'node:assert/strict';
import {
  address, coordinates, lattice, cabinetPuzzle, shadowPattern, shiftBead, inspectBox,
} from '../public/journey/troupe/box-rays.js';
import { beadPlays } from '../public/journey/troupe/bead-plays.js';
import { propagate, search, deduction, recover } from '../public/journey/troupe/deductions.js';
import {
  beadSession, beadBook, castPuzzle, printStudy, parseStudy, parsePuzzle, printPuzzle,
} from '../public/journey/troupe/bead-book.js';
import { pickBead } from '../public/journey/troupe/bead-stage.js';

for (let width = 2; width <= 5; width++) {
  const layout = lattice(width);
  assert.equal(layout.lines.length, 3 * width ** 2);
  for (let at = 0; at < layout.size; at++) {
    const { x, y, z } = coordinates(width, at);
    assert.equal(address(width, x, y, z), at);
    assert.deepEqual(layout.related[at].map(i => layout.lines[i].view), [0, 1, 2]);
    for (const id of layout.related[at]) assert(layout.lines[id].cells.includes(at));
  }
}
assert.equal(address(3, 0, 3, 0), -1);
assert.equal(coordinates(3, 27), null);
assert.equal(lattice(6), null);
assert.equal(shadowPattern(2, 'oxxxxxxx'), '001000100010');
assert.equal(cabinetPuzzle(2, '3'.repeat(12), 2), null);
assert.equal(cabinetPuzzle(2, '?'.repeat(12), 2, 'ooxxxxxx'), null);
assert.equal(cabinetPuzzle(2, '?'.repeat(12), 2, 'xxxxxxx.'), null);
assert.equal(castPuzzle(2, 'o.......', 'shape', 1, [0]), null);
assert.equal(castPuzzle(2, 'o.......', 'shape', 1, [-1]), null);

// Independent enumeration for a two by two by two sculpture. Each
// pair of cell addresses describes one actual sightline on the model.
const paths = [[4,6],[5,7],[0,2],[1,3],[4,5],[6,7],[0,1],[2,3],[2,6],[3,7],[0,4],[1,5]];
const all = Array.from({ length: 256 }, (_, mask) =>
  Array.from({ length: 8 }, (_, i) => (mask & (1 << i)) ? 'o' : 'x').join(''));
function brute(box) {
  return all.filter(state => {
    if (state.split('o').length - 1 !== box.count) return false;
    if ([...box.base].some((c, i) => c !== '.' && c !== state[i])) return false;
    return paths.every(([a, b], id) => {
      const token = box.pattern[id];
      const count = Number(state[a] === 'o') + Number(state[b] === 'o');
      return token === '?' || (token === '*' ? count > 0 : Number(token) === count);
    });
  });
}
let compared = 0;
for (const solid of all.slice(1, -1)) {
  for (const style of ['number', 'shape']) for (const blind of [-1, 0, 1, 2]) {
    const box = castPuzzle(2, solid, style, blind, []);
    const expected = brute(box);
    assert(expected.includes(solid));
    const result = search(box, box.base, 256);
    assert(result.exhausted);
    assert.deepEqual(result.answers.sort(), expected.sort());
    compared++;
  }
}
assert.equal(compared, 2032);

let many = 0;
for (const { box } of beadPlays) {
  const clues = printPuzzle(box);
  assert.equal(printPuzzle(parsePuzzle(clues)), clues);
  assert.equal(parsePuzzle(clues + '/'), null);
  assert.equal(parsePuzzle(clues.replace('STQ1', 'STQ2')), null);
  const result = search(box);
  assert(result.answers.length);
  if (result.answers.length > 1) many++;
  for (const answer of result.answers) {
    assert(inspectBox(box, answer).complete);
    assert.equal(parseStudy(printStudy(box, answer)).state, answer);
  }
  const run = beadSession(box);
  for (let i = 0; !run.report.complete && i < box.size; i++) {
    const hint = deduction(box, run.state);
    assert(['forced', 'indirect', 'example'].includes(hint.type));
    assert(run.put(hint.at, hint.value));
  }
  assert(run.report.complete);
  assert.equal(deduction(box, run.state), null);
  assert(run.go(run.cursor - 1));
  assert(!run.report.complete);
  assert(run.go(run.cursor + 1));
  assert(run.report.complete);
}
assert.equal(many, 7);
const first = beadPlays[0].box;
assert.equal(shiftBead(first, first.base, 0, 'x'), null);
assert.equal(shiftBead(first, first.base, 8, 'o'), null);
assert.equal(parseStudy(printPuzzle(first) + ':........'), null);
assert.equal(parseStudy(printPuzzle(first) + ':' + first.base + ':'), null);
const wrong = beadSession(first);
assert(wrong.put(4, 'o'));
assert(wrong.put(7, 'x'));
assert.equal(deduction(first, wrong.state).type, 'conflict');
assert.notEqual(propagate(first, wrong.state).error, undefined);
assert.equal(recover(first, wrong.states, wrong.cursor), 1);
assert(wrong.go(1));
assert(wrong.put(7, 'o'));
assert(wrong.report.complete);
assert(!wrong.go(3));
const second = beadPlays[1].box;
assert.equal(search(second, second.base, 2, 1).exhausted, false);
assert.equal(search(second, second.base, 2, 0), null);
const impossible = cabinetPuzzle(2, '0'.repeat(12), 3);
assert.equal(parsePuzzle(printPuzzle(impossible)), null);
assert.equal(pickBead([{ x: 40, y: 60, at: 3 }], 40, 62, 2), 3);
assert.equal(pickBead([], 0, 0, 2), null);

let data = null;
const storage = { getItem() { return data; }, setItem(_, text) { data = text; } };
const one = beadBook(storage);
const two = beadBook(storage);
assert(one.open(0).put(4, 'o'));
one.save(0);
assert.equal(beadBook(storage).open(0).state, one.open(0).state);
two.open(1).put(3, 'x');
two.save(1);
assert(two.readonly);
assert(one.open(0).put(7, 'o'));
one.save(0);
assert.equal(beadBook(storage).total, 1);
one.reset(0);
const fresh = beadBook(storage);
assert.equal(fresh.open(0).state, first.base);
assert.equal(fresh.exhibit(0), wrong.state);
const edited = JSON.parse(data);
edited[0][1] = first.base;
data = JSON.stringify(edited);
const damaged = beadBook(storage);
assert(damaged.readonly);
assert.equal(damaged.total, 0);
assert.equal(beadBook(null).readonly, true);
console.log('Bead theatre', beadPlays.length, 'plays,', many, 'ambiguous,', compared, 'exhaustive comparisons');
