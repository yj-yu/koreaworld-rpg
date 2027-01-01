import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { libraryRows } from '../public/journey/reading-catalog.js';
import { dispatch, shifts } from '../public/journey/library-relay/dispatch.js';
import { exhibition, shelfSession, noteText } from '../public/journey/library-relay/exhibition.js';

// Use book -> position maps rather than the game's shelf predicate.
function accepts([type, a, b], positions) {
  const i = positions[a], j = positions[b], end = positions.length - 1;
  switch (type) {
    case 'end': return [0,end].includes(i);
    case 'inside': return ![0,end].includes(i);
    case 'earlier': return i < j;
    case 'mirror': return i === end - j;
    case 'gap': return i === j+2 || i === j-2;
    case 'side': return i === j+1 || i === j-1;
    case 'separate': return i < j-1 || i > j+1;
    default: assert.fail(type);
  }
}
function* placements(n, chosen = []) {
  if (n === chosen.length) yield chosen;
  else for (let i=0; i<n; i++)
    if (!chosen.includes(i)) yield* placements(n, [...chosen, i]);
}
const tables = new Map();
const kinds = new Set();
let checked = 0;
for (const [region,,file] of libraryAreas) {
  const rows = libraryRows(JSON.parse(readFileSync(file)), region, {x:0,z:0}, s=>s);
  for (const mode of Object.keys(shifts)) {
    const route = dispatch(rows, rows[0], mode);
    const puzzle = exhibition(route);
    const { order, initial, clues } = puzzle;
    assert.deepEqual(exhibition(route), puzzle);
    assert.notDeepEqual(initial, order);
    assert.equal(initial.length, route.orders.length);
    if (!tables.has(order.length)) tables.set(order.length, Array.from(placements(order.length)));
    const essential = new Set();
    let solutions = 0;
    for (const positions of tables.get(order.length)) {
      const missed = clues.filter(c => !accepts(c, positions));
      if (!missed.length) {
        solutions++;
        assert.deepEqual(order.map(id => positions[id]), order.map((_,i) => i));
      }
      if (missed.length === 1) essential.add(missed[0]);
    }
    assert.equal(solutions, 1);
    assert.equal(essential.size, clues.length);
    for (const clue of clues) {
      kinds.add(clue[0]);
      assert.match(noteText(clue,false), /[가-힣]/);
      assert.doesNotMatch(noteText(clue,true), /[가-힣]|undefined/);
    }
    const session = shelfSession(puzzle, '0'.repeat(order.length));
    assert.deepEqual(session.inspect().shelf, initial);
    assert.equal(session.move(-1,1),false);
    assert.equal(session.move(0,order.length),false);
    assert.equal(session.move(0,0),false);
    assert.equal(session.undo(),false);
    session.move(0,1);
    assert.ok(session.undo());
    assert.deepEqual(session.inspect().shelf, initial);
    for (let step=0; step<order.length && !session.inspect().solved; step++) {
      const { book, to } = session.hint();
      const from = session.inspect().shelf.indexOf(book);
      assert.ok(session.move(from,to));
      const now = session.inspect();
      const restore = shelfSession(puzzle, now.shelf.join(''));
      assert.deepEqual(restore.inspect().checks, now.checks);
      assert.deepEqual(now.shelf.slice(0,to+1), order.slice(0,to+1));
    }
    assert.ok(session.inspect().solved);
    assert.equal(session.hint(),null);
    assert.equal(session.move(0,1),false);
    session.reset();
    assert.deepEqual(session.inspect().shelf, initial);
    checked++;
  }
}
assert.equal(kinds.size,7);
console.log('Exhibitions with unique solutions', checked);
