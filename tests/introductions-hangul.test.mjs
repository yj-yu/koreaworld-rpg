import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph } from '../public/god/introductions/city-chain.js';
import {
  splitName, signatures, districtPuzzle, investigation, trails,
} from '../public/god/introductions/hangul.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/npc/' + key + '.json', import.meta.url)));
const graph = cityGraph(data('seoul-citizens').citizens, data('routines').rel);
const districts = [...new Set(graph.people.map(p => p.district))];

test('all modern Hangul blocks round-trip including double initials, clusters and empty finals', () => {
  const initial = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
  const medial = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
  const final = [...'∅ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
  for (let c = 0xac00; c <= 0xd7a3; c++) {
    const [[a,b,d]] = splitName(String.fromCodePoint(c).normalize('NFD'));
    assert.equal((initial.indexOf(a) * 21 + medial.indexOf(b)) * 28 + final.indexOf(d), c - 0xac00);
  }
  assert.deepEqual(signatures({ name: '박현', district: '중구' }, 'nb'), ['ㅂㅎ', 'ㅏㅕ', 'ㄱㄴ', '중구', 'nb']);
  assert.deepEqual(splitName('밖왜값'), [['ㅂ','ㅏ','ㄲ'], ['ㅇ','ㅙ','∅'], ['ㄱ','ㅏ','ㅄ']]);
});

// Enumerate edges independently of the generator. A missing branch could
// otherwise leave the printed evidence ambiguous despite a passing replay.
function solve(puzzle) {
  const solutions = [];
  let count = 0;
  function walk(ids, wrong) {
    if (ids.length === puzzle.length + 1) {
      count++;
      if (wrong.length === Number(puzzle.damaged)) solutions.push([ids, wrong[0] ?? -1]);
      return;
    }
    for (const { to, kind } of graph.links[ids.at(-1)]) {
      if (ids.includes(to)) continue;
      const marks = signatures(graph.people[to], kind);
      const next = wrong.slice();
      puzzle.clues.forEach(({ step, field, value }, i) => {
        if (step === ids.length - 1 && marks[field] !== value) next.push(i);
      });
      walk([...ids, to], next);
    }
  }
  walk([puzzle.start], []);
  assert.equal(count, puzzle.rows.length);
  assert.equal(solutions.length, 1);
  return solutions[0];
}

for (let level = 0; level < 3; level++) {
  test('all districts and issues have exactly one defensible verdict at level ' + level, () => {
    assert.equal(districts.length, 25);
    for (const district of districts) {
      const answers = new Set();
      for (let issue = 0; issue < 4; issue++) {
        const puzzle = districtPuzzle(graph, district, level, issue);
        assert.equal(graph.people[puzzle.start].district, district);
        assert.equal(puzzle.length, [3,5,6][level]);
        assert.ok(puzzle.rows.length >= 4);
        const [ids, fault] = solve(puzzle);
        assert.ok(!answers.has(ids.join()));
        answers.add(ids.join());
        const book = investigation(puzzle);
        assert.ok(puzzle.clues.some((c, i) => c.field < 3 && i !== fault));
        assert.equal(book.submit(), false);
        for (const id of ids.slice(1)) {
          assert.ok(book.view().choices.includes(id));
          assert.ok(book.step(id));
        }
        if (level === 2) {
          assert.equal(book.submit(), false);
          const clue = puzzle.clues[fault];
          assert.ok(puzzle.rows.some(row => row.marks[clue.step][clue.field] === clue.value));
          assert.ok(book.flag(fault));
        }
        assert.ok(book.submit());
        assert.equal(book.view().result, 'solved');
        assert.equal(book.view().hints, 0);
        assert.equal(book.tip(), null);
        assert.equal(book.rewind(0), false);
        assert.equal(book.submit(), false);
      }
    }
  });
}

test('a wrong path and a wrong accusation can both be corrected without a restart', () => {
  const puzzle = districtPuzzle(graph, districts[0], 2);
  const [ids, fault] = solve(puzzle);
  const book = investigation(puzzle);
  assert.equal(book.step(ids[0]), false);
  assert.equal(book.rewind(-1), false);
  assert.equal(book.flag(NaN), false);
  const other = puzzle.rows.find(row => row.ids.some((id,i) => ids[i] !== id));
  for (const id of other.ids.slice(1)) assert.ok(book.step(id));
  book.flag(fault);
  assert.ok(book.submit());
  assert.equal(book.view().result, 'retry');
  assert.equal(book.submit(), false);
  const { rewind } = book.tip();
  assert.ok(book.rewind(rewind));
  while (book.view().choices.length) assert.ok(book.step(book.tip().next));
  book.flag((fault + 1) % puzzle.clues.length);
  assert.ok(book.submit());
  assert.equal(book.view().result, 'retry');
  book.flag(book.tip().fault);
  assert.ok(book.submit());
  assert.equal(book.view().attempts, 3);
  assert.equal(book.view().result, 'solved');
});

test('no witnesses are invented for a disconnected district or a cycle', () => {
  assert.equal(districtPuzzle(graph, 'unknown', 0), null);
  assert.equal(districtPuzzle(graph, districts[0], 3), null);
  const small = { people: graph.people.slice(0, 2), links: [[{ to: 1 }, { to: 1 }], [{ to: 0 }]] };
  assert.equal(trails(small, 0, 1).length, 1);
  assert.equal(trails(small, 0, 2).length, 0);
});
