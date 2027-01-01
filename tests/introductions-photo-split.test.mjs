import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph, fingerprint } from '../public/god/introductions/city-chain.js';
import { calendar } from '../public/god/introductions/city-calendar.js';
import {
  divideFilm, splitCase, narrow, developPair, pairSession, printEnvelope, readEnvelope,
} from '../public/god/introductions/photo-split.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/npc/' + key + '.json', import.meta.url)));
const graph = cityGraph(data('seoul-citizens').citizens, data('routines').rel, [], calendar(data('routines')));
const sample = splitCase(graph, 0, 3, 0);

// Independent search in increasing total cost. A state is the list of
// still plausible routes, irrespective of the order of exchanged clues.
function leastCost({ puzzle, sides }) {
  const { rows, answer, cards } = puzzle;
  const queue = [{ cost: 0, live: rows.map((_, i) => i) }];
  const done = new Set();
  while (queue.length) {
    queue.sort((a,b) => b.cost - a.cost);
    const { cost, live } = queue.pop();
    if (live.length === 1) return cost;
    const key = live.join('.');
    if (done.has(key)) continue;
    done.add(key);
    for (const n of sides.flat()) {
      const card = cards[n];
      const next = live.filter(i => card.values[i] === card.values[answer]);
      if (next.length < live.length) queue.push({ cost: cost + card.cost, live: next });
    }
  }
  return Infinity;
}

test('each of the 225 pairs needs both envelopes, with independent checks of the optimal joint cost', () => {
  const solutions = new Set();
  for (const length of [3,4,5]) {
    for (let area = 0; area < 25; area++) {
      for (let edition = 0; edition < 3; edition++) {
        const film = splitCase(graph, area, length, edition);
        const { puzzle, sides, minimum } = film;
        solutions.add(puzzle.rows[puzzle.answer].key);
        assert.equal(new Set(sides.flat()).size, sides.flat().length);
        for (const side of sides) {
          assert.ok(side.length >= 2);
          const live = narrow(film, side);
          assert.ok(live.length >= 2);
          assert.ok(live.includes(puzzle.answer));
        }
        assert.deepEqual(narrow(film, sides.flat()), [puzzle.answer]);
        const selected = sides.map(side => side.filter(n => minimum.cards.includes(n)));
        assert.ok(selected.every(list => list.length));
        const developed = developPair(film, selected);
        assert.equal(developed.unique, true);
        assert.equal(developed.total, minimum.cost);
        assert.equal(leastCost(film), minimum.cost);
      }
    }
  }
  assert.equal(solutions.size, 225);
});

test('a two-device round trip preserves each local selection and validates the clock', () => {
  const a = pairSession(sample), b = pairSession(sample);
  const { sides, puzzle, minimum } = sample;
  const packets = [];
  for (const [i, local] of [a,b].entries()) {
    for (const n of sides[i]) {
      if (minimum.cards.includes(n)) assert.ok(local.change(i, n));
    }
    assert.equal(local.confirm(0), false);
    const list = local.view().picks[i];
    const code = printEnvelope(sample, i, list);
    const packet = readEnvelope(graph, code);
    assert.equal(packet.film.key, sample.key);
    assert.equal(packet.side, i);
    assert.deepEqual(packet.ids, list.slice().sort((x,y) => x-y));
    packets.push(packet);
  }
  assert.ok(a.receive(packets[1]));
  assert.ok(b.receive(packets[0]));
  const shift = puzzle.printed - puzzle.rows[puzzle.answer].log[puzzle.frame].begin;
  for (const desk of [a, b]) {
    assert.equal(desk.view().total, minimum.cost);
    assert.equal(desk.confirm(1), false);
    assert.ok(desk.confirm(shift === 0 ? 15 : 0));
    assert.equal(desk.view().misses, 1);
    assert.ok(desk.confirm(shift));
    assert.ok(desk.view().solved);
    assert.equal(desk.change(0, sides[0][0]), false);
    assert.equal(desk.receive(packets[0]), false);
    assert.equal(desk.confirm(shift), false);
  }
});

test('foreign, malformed and self-inconsistent packets cannot replace previous work', () => {
  const desk = pairSession(sample);
  const [x, y] = sample.sides[0];
  const z = sample.sides[1][0];
  desk.change(0, x);
  const before = desk.view();
  function forge(side, contents) {
    const body = [sample.key, side, contents].join('/');
    return 'DARK1/' + body + '/' + fingerprint(body);
  }
  for (const code of [null, {}, '', forge(0,''), forge(2,x), forge(0,z), forge(0,x + '.' + x),
    forge(0,'0' + x), forge(0,9999), forge(0,x) + '0', forge(0,x).repeat(50)]) {
    assert.equal(readEnvelope(graph, code), null);
  }
  const other = splitCase(graph, 0, 3, 1);
  assert.equal(desk.receive({ film: other, side: 0, ids: other.sides[0] }), false);
  assert.equal(desk.receive({ film: sample, side: 1, ids: [x] }), false);
  assert.equal(desk.change(0,z), false);
  assert.equal(developPair(sample, [[x,x],[]]), null);
  assert.deepEqual(desk.view(), before);
  assert.ok(desk.receive({ film: sample, side: 0, ids: [y] }));
  assert.deepEqual(desk.view().picks[0], [y]);
  assert.ok(desk.change(0, y));
  assert.deepEqual(desk.view().picks, [[],[]]);
});

test('a single decisive clue is not a cooperative problem', () => {
  assert.equal(divideFilm({ rows: [{},{}], answer: 0, cards: [{ values: [0,1] }] }), null);
  assert.equal(splitCase(graph, 25, 3, 0), null);
  assert.equal(splitCase(graph, 0, 2, 0), null);
  assert.equal(splitCase(graph, 0, 3, 3), null);
});
