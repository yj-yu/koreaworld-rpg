import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stations } from '../public/journey/local-quiz/expedition/stations.js';
import { build, cities } from '../public/journey/local-quiz/expedition/ledger.js';
import { ROUTES } from '../public/journey/tour-data.js';

const archive = JSON.parse(readFileSync(new URL('../public/journey/rail-ledger.json', import.meta.url)));
assert.equal(archive.year, 2025);
assert.equal(archive.version, 1);
assert.equal(new Set(cities).size, stations.length);
assert.equal(new Set(stations.map(s => s[1])).size, stations.length);
const number = s => Number(s.replaceAll(',', ''));
for (const [cityId, name, english, on, off] of stations) {
  assert.ok(ROUTES.some(r => r[0] === cityId));
  assert.deepEqual(archive.rows.find(r => r[0] === name).slice(0, 3), [name, on, off]);
  const others = stations.filter(s => s[0] !== cityId && s[0].split(' ')[0] === cityId.split(' ')[0]);
  assert.ok(others.length);
  for (const draw of [0, .35, .55, .7, .99999]) {
    const list = build({ cityId, en: true, random: () => draw });
    const ko = build({ cityId, en: false, random: () => draw });
    assert.equal(list.length, 4);
    assert.ok(list[0].question.includes(english));
    assert.ok(ko[0].question.includes(name));
    assert.doesNotMatch(JSON.stringify(list), /[가-힣]|NaN|undefined/);
    for (const q of list.concat(ko)) assert.equal(new Set([q.correct, ...q.wrong]).size, 3);
    const [difference, mean, seats, larger] = list;
    const counter = draw < .5 ? on : off;
    assert.equal(number(difference.correct), Math.abs(on - off));
    assert.equal(number(mean.correct), Math.round(counter / 365));
    const page = [100, 250, 500][Math.floor(draw * 3)];
    assert.equal(number(seats.correct), (page - counter % page) % page);
    const peer = others[Math.floor(draw * others.length)];
    const delta = on + off - peer[3] - peer[4];
    assert.equal(larger.correct, delta > 0 ? english : delta < 0 ? peer[2] : 'Same total');
  }
}
assert.deepEqual(build({ cityId: '제주 제주시', random: () => 0 }), []);
console.log('Annual rail counts verified against the 2025 ledger', stations.length);
