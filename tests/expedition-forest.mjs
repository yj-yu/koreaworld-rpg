import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { provinces } from '../public/journey/local-quiz/load.js';
import { build } from '../public/journey/local-quiz/expedition/forest.js';

const forest = n => ['강원 영월군', 'forest', '숲', 'Forest',
  `기록된 수용 인원은 ${n}명이에요.`, `A visitor capacity of ${n}.`, '15013111', 'demo'];
const answers = cards => cards.map(c => Number(c.correct.replaceAll(',', '')));
const play = (row, mode, x, en = true) => {
  let i = 0;
  return build({row, en, random: () => i++ ? x : (mode + .5) / 3});
};

// School, gate, and listening walk use the same capacity in distinct ways.
const site = forest(60);
assert.deepEqual(answers(play(site, 0, 0)), [29, 5, 20, 1]);
assert.deepEqual(answers(play(site, 1, 0)), [5, 13, 2, 10]);
assert.deepEqual(answers(play(site, 2, 0)), [12, 3, 6, 18]);
assert.deepEqual(answers(play(site, 2, .999)), [30, 5, 32, 56]);
for (const bad of ['0', '59', '-90', '1,00', '1,,200', '100.5', '10000001']) {
  assert.deepEqual(play(forest(bad), 1, 0), []);
}
const mismatch = forest(100);
mismatch[5] = forest(110)[5];
assert.deepEqual(play(mismatch, 0, 0), []);

const base = new URL('../public/journey/local-quiz/', import.meta.url);
let sites = 0;
for (const {id} of provinces) for (const deck of ['packs', 'extra']) {
  const rows = JSON.parse(readFileSync(new URL(deck + '/' + id + '.json', base)));
  for (const row of rows.filter(r => r[1] === 'forest')) {
    const match = /capacity of ([\d,]+)/.exec(row[5]);
    if (!match) {
      assert.deepEqual(play(row, 0, 0), []);
      continue;
    }
    sites++;
    for (let mode = 0; mode < 3; mode++) for (const x of [0, .25, .51, .9999]) {
      const cards = play(row, mode, x);
      assert.equal(cards.length, 4);
      assert.deepEqual(cards, play(row, mode, x));
      assert.deepEqual(answers(cards), answers(play(row, mode, x, false)));
      for (const c of cards) {
        assert.equal(new Set([c.correct, ...c.wrong]).size, 3);
        assert.doesNotMatch(c.question + c.why, /[가-힣]|NaN|undefined/);
      }
      const [a,b,c,d] = answers(cards);
      if (mode === 0) {
        const kids = 4 + Math.floor(x * 4);
        assert.equal(c, kids * b);
        assert.equal(d, (b + 1) * (kids + 1) - a);
        assert(d > 0 && d <= kids + 1);
      } else if (mode === 1) {
        assert(b > a);
        const places = 3 + Math.floor(x * 4);
        assert((d / 10 - 1) * places < c && d / 10 * places >= c);
      } else {
        assert.equal(c, (b - 1) * (3 + Math.floor(x * 6)));
        assert.equal(d - c, 12 + Math.floor(x * 13));
      }
    }
  }
}
assert(sites >= 81);
console.log('Forest visits checked at', sites, 'sites');
