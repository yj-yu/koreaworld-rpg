import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { provinces } from '../public/journey/local-quiz/load.js';
import { build } from '../public/journey/local-quiz/expedition/attraction.js';

const lot = n => ['충남 공주시', 'attraction', '관광지', 'Site',
  `주차 공간이 ${n}면으로 기록돼요.`, `The register lists ${n} parking spaces here.`, '15021141', 'demo'];
function run(row, mode, x, en = true) {
  let i = 0;
  return build({row, en, random: () => i++ ? x : (mode + .5) / 3});
}
const answers = cards => cards.map(c => Number(c.correct.replaceAll(',', '')));

// Even five-space sites can divert a group and run a shuttle. Include
// drivers in both the diverted passenger count and the carpool.
assert.deepEqual(answers(run(lot(5), 0, 0)), [2, 3, 6, 2]);
assert.deepEqual(answers(run(lot(5), 1, 0)), [2, 2, 3, 3600]);
assert.deepEqual(answers(run(lot(5), 2, 0)), [4, 3, 1, 15]);
assert.deepEqual(answers(run(lot(5), 2, .999)), [2, 5, 8, 30]);
for (const n of ['0', '4', '-5', '5.5', '2,0', '21,,000']) {
  assert.deepEqual(run(lot(n), 1, 0), []);
}
const bad = lot(20);
bad[4] = lot(30)[4];
assert.deepEqual(run(bad, 0, 0), []);
bad[4] = lot(20)[4];
bad[1] = 'forest';
assert.deepEqual(run(bad, 0, 0), []);

let sites = 0;
const base = new URL('../public/journey/local-quiz/', import.meta.url);
for (const {id} of provinces) for (const deck of ['packs', 'extra']) {
  const rows = JSON.parse(readFileSync(new URL(deck + '/' + id + '.json', base)));
  for (const row of rows.filter(r => r[1] === 'attraction')) {
    const spaces = /lists ([\d,]+) parking spaces/.exec(row[5]);
    if (!spaces) {
      assert.deepEqual(run(row, 0, 0), []);
      continue;
    }
    const cap = Number(spaces[1].replaceAll(',', ''));
    sites++;
    for (let mode = 0; mode < 3; mode++) for (const x of [0, .23, .5, .82, .9999]) {
      const cards = run(row, mode, x);
      const ko = run(row, mode, x, false);
      assert.equal(cards.length, 4);
      assert.deepEqual(answers(cards), answers(ko));
      for (const [i, card] of cards.entries()) {
        assert.equal(new Set([card.correct, ...card.wrong]).size, 3);
        assert.deepEqual(card.wrong, ko[i].wrong);
        assert.doesNotMatch(card.question + card.why, /[가-힣]|NaN|undefined/);
        assert.match(ko[i].why, /[가-힣]/);
      }
      const [a,b,c,d] = answers(cards);
      assert(a > 0 && a < cap);
      if (mode === 0) {
        const seats = 4 + Math.floor(x * 4);
        assert.equal(c, b * (2 + Math.floor(x * 3)));
        assert((d - 1) * seats < c && d * seats >= c);
      } else if (mode === 1) {
        const seats = 3 + Math.floor(x * 3);
        assert(b <= a && Math.ceil((b + c) / seats) === b);
        assert.equal(d, c * [1200, 1500, 2000][Math.floor(x * 3)]);
      } else {
        assert(b <= cap && b > cap - a);
        const rate = 2 + Math.floor(x * 3);
        assert.equal(d, Math.ceil(c / rate) * 15);
      }
    }
  }
}
assert(sites >= 20);
console.log('Arrival plans checked at', sites, 'sites');
