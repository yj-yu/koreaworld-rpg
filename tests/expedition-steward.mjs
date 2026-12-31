import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { provinces } from '../public/journey/local-quiz/load.js';
import { build } from '../public/journey/local-quiz/expedition/steward.js';

function run(rows, cityId, choices, en = true) {
  let i = 0;
  return build({rows, cityId, en, random: () => choices[i++] ?? 0});
}
const local = '강원 영월군', other = '강원 정선군';
const park = (city, n) => [city, 'park', '공원', 'Park',
  `면적이 ${n}㎡인 근린공원이에요.`, `This neighborhood park covers ${n} square meters.`, '15012890', city];
const forest = (city, n) => [city, 'forest', '숲', 'Forest',
  `수용 인원은 ${n}명이에요.`, `A visitor capacity of ${n}.`, '15013111', city];
const answers = cards => cards.map(c => c.correct);
const grounds = [park(local, '199.9'), park(other, '360')];
assert.deepEqual(answers(run(grounds, local, [])), ['9', '9', 'A = B', '5']);
assert.deepEqual(answers(run(grounds, local, [0, 0, 0, .99])), ['4', '18', 'B', '2']);
assert.deepEqual(answers(run(grounds, other, [])), ['18', '4', 'A', '2']);

// Exhaustively vary spare staff. Sending the roving guide to the larger
// venue is sometimes worse. Verify against both possible assignments.
const woods = [forest(local, 60), forest(other, 120)];
const outcomes = new Set();
for (let x = -3; x <= 1; ++x) for (let y = -3; y <= 1; ++y) {
  const staff = [12 + x, 24 + y];
  const total = (a, b) => Math.min(12, a) + Math.min(24, b);
  const atA = total(staff[0] + 1, staff[1]);
  const atB = total(staff[0], staff[1] + 1);
  const best = atA > atB ? 'A' : atA < atB ? 'B' : 'A = B';
  const cards = run(woods, local, [0, 0, 0, 0, (x + 3.5) / 5, (y + 3.5) / 5]);
  assert.equal(cards[2].correct, best);
  assert.equal(Number(cards[3].correct), Math.max(atA, atB) * 5);
  outcomes.add(best);
}
assert.equal(outcomes.size, 3);

// Do not compare different types, two sites within one town or places
// across the province boundary, even if another caller joins the packs.
for (const rows of [
  [], [grounds[1]], [grounds[0], woods[1]], [grounds[0], park(local, 300)],
  [woods[0], forest('경남 고성군', 600)], [woods[0], null, [], forest(other, '0')],
]) assert.deepEqual(run(rows, local, []), []);

const base = new URL('../public/journey/local-quiz/', import.meta.url);
const supported = new Set();
for (const {id} of provinces) {
  const rows = ['packs', 'extra'].flatMap(deck =>
    JSON.parse(readFileSync(new URL(deck + '/' + id + '.json', base))));
  const original = JSON.stringify(rows);
  for (const city of new Set(rows.map(r => r[0]))) {
    for (const x of [0, .999]) {
      const choices = Array(6).fill(x);
      const en = run(rows, city, choices);
      const ko = run(rows, city, choices, false);
      assert.deepEqual(answers(en), answers(ko));
      if (!en.length) continue;
      assert.equal(en.length, 4);
      supported.add(city);
      for (const [i, card] of en.entries()) {
        assert.equal(new Set([card.correct, ...card.wrong]).size, 3);
        assert.doesNotMatch(card.question + card.why, /[가-힣]|NaN|undefined/);
        assert.deepEqual(card.wrong, ko[i].wrong);
      }
      assert(rows.some(r => r[0] === city && ko[0].question.includes(r[2])));
      assert(rows.some(r => r[0] !== city && ko[1].question.includes(r[2])));
    }
  }
  assert.equal(JSON.stringify(rows), original);
}
assert(supported.size > 80);
console.log('Outdoor partnerships available from', supported.size, 'districts');
