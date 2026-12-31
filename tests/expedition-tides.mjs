import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { turns } from '../public/nature/tides.js';
import { provinces } from '../public/journey/local-quiz/load.js';
import { build, logs } from '../public/journey/local-quiz/expedition/tides.js';

const {ports} = JSON.parse(readFileSync(new URL('../public/data/nature/tides.json', import.meta.url)));
const cities = new Set();
for (const {id} of provinces) {
  const url = new URL('../public/journey/local-quiz/packs/' + id + '.json', import.meta.url);
  for (const [city] of JSON.parse(readFileSync(url))) cities.add(city);
}
assert.equal(logs.size, 11);
assert.deepEqual(build({cityId: '강원 영월군'}), []);
let exact = 0, partial = 0;
const trends = new Set();
for (const [cityId, [station, name, pages]] of logs) {
  assert(cities.has(cityId), cityId);
  const port = ports.find(p => p.name === station);
  assert(port, station);
  assert.equal(pages.length, 4);
  for (const [page, readings] of pages.entries()) {
    const from = Date.UTC(2027, 2 + page * 3, 15, -9);
    const pair = turns(port.parts, from, from + 86400000).slice(0, 2);
    assert.equal(pair.length, 2);
    assert.notEqual(pair[0].high, pair[1].high);
    assert.deepEqual(readings, pair.flatMap(p =>
      [Math.round((p.ms - from) / 60000), Math.round(p.level * 100)]), station);
    const [a, first, b, second] = readings;
    assert(a >= 0 && b < 1440 && b > a);
    assert.notEqual(first, second);
    for (const [i, rate] of [10, 15, 20, 30].entries()) {
      const play = en => {
        const values = [(page + .5) / 4, (i + .5) / 4, .5];
        return build({cityId, en, random: () => values.shift()});
      };
      const en = play(true), ko = play(false);
      assert.equal(en.length, 5);
      assert(en[0].question.includes(name) && ko[0].question.includes(station));
      for (const [index, card] of en.entries()) {
        assert.doesNotMatch(card.question + card.why, /[가-힣]|NaN|undefined/);
        assert.equal(new Set([card.correct, ...card.wrong]).size, 3);
        if (index) assert.equal(card.correct, ko[index].correct);
      }
      trends.add(en[0].correct);
      assert.equal(en[0].correct, pair[0].high ? 'Falling' : 'Rising');
      assert.equal(ko[0].correct, pair[0].high ? '하강' : '상승');
      assert.equal(Number(en[1].correct), Math.abs(second - first));
      assert.equal(Number(en[2].correct), b - a);
      let samples = 0;
      for (let minute = a; minute <= b; minute += rate) samples++;
      assert.equal(Number(en[3].correct), samples);
      if ((b - a) % rate) partial++; else exact++;
      assert.equal(Number(en[4].correct.replaceAll(',', '')), 600 + second);
    }
  }
}
assert(exact && partial && trends.size === 2);
console.log('Reproduced 44 simulated tide pages from eleven local gauges');
