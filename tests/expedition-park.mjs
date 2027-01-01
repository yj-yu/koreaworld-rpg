import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { provinces } from '../public/journey/local-quiz/load.js';
import { build } from '../public/journey/local-quiz/expedition/park.js';

const park = n => ['경북 경산시', 'park', '공원', 'Park',
  `면적이 ${n}㎡인 근린공원이에요.`, `This neighborhood park covers ${n} square meters.`, '15012890', 'demo'];
const answer = cards => cards.map(c => Number(c.correct.replaceAll(',', '')));
function run(row, mode, x, en = true) {
  const values = [(mode + .5) / 3, x, x, x];
  return build({row, en, random: () => values.shift()});
}

// Fractional areas can change both the last survey sector and the last
// container. Never round to whole square metres before taking a share.
assert.deepEqual(answer(run(park('199.9'), 0, 0)), [49, 4, 12, 1]);
assert.deepEqual(answer(run(park('199.9'), 1, 0)), [39, 117, 11, 7]);
assert.deepEqual(answer(run(park('200'), 2, 0)), [20, 10, 0, 30]);
assert.deepEqual(answer(run(park('200.1'), 2, 0)), [21, 10, 1, 33]);
for (const bad of ['1.0.1', '200.99', '2,00', '-550', '0']) {
  assert.deepEqual(run(park(bad), 1, 0), []);
}
const badUnit = park('400');
badUnit[5] = 'This neighborhood park covers 400 hectares.';
assert.deepEqual(run(badUnit, 1, 0), []);

let sites = 0, fractional = 0;
const base = new URL('../public/journey/local-quiz/', import.meta.url);
for (const {id} of provinces) for (const deck of ['packs', 'extra']) {
  const rows = JSON.parse(readFileSync(new URL(deck + '/' + id + '.json', base)));
  for (const row of rows.filter(r => r[1] === 'park')) {
    const area = Number(/covers ([\d,.]+) square meters/.exec(row[5])[1].replaceAll(',', ''));
    if (!Number.isInteger(area)) fractional++;
    sites++;
    for (let mode = 0; mode < 3; mode++) for (const x of [0, .45, .9999]) {
      const cards = run(row, mode, x);
      assert.equal(cards.length, 4);
      const ko = run(row, mode, x, false);
      for (const [i, card] of cards.entries()) {
        assert.doesNotMatch(card.why + card.question, /[가-힣]|NaN|undefined/);
        assert.match(ko[i].question, /[가-힣]/);
        assert.equal(card.correct, ko[i].correct);
        assert.deepEqual(card.wrong, ko[i].wrong);
        assert.equal(new Set([card.correct, ...card.wrong]).size, 3);
      }
      const [a,b,c,d] = answer(cards);
      const offset = Math.floor(x * 3);
      if (mode === 0) {
        assert.equal(a, Math.floor(area / [4, 5, 8][offset]));
        assert.equal(a, b * c + d);
        assert(d >= 0 && d < b);
      } else if (mode === 1) {
        assert.equal(a, Math.floor(area / [5, 10, 20][offset]));
        const volume = [10, 20, 25][offset];
        assert.equal(b, c * volume + d);
        assert(d >= 0 && d < volume);
      } else {
        const teams = 2 + Math.floor(x * 4);
        assert.equal(a, teams * b + c);
        assert(c >= 0 && c < teams);
        assert.equal(d, Math.ceil(a / teams) * (3 + Math.floor(x * 5)));
      }
    }
  }
}
assert(sites >= 113 && fractional >= 10);
console.log('Park surveys checked at', sites, 'sites, including', fractional, 'fractional areas');
