import assert from 'node:assert/strict';
import { ROUTES } from '../public/journey/tour-data.js';
import { build } from '../public/journey/local-quiz/expedition/twilight.js';
import { clock, dusk, night } from '../public/journey/local-quiz/expedition/nights.js';
import { sunAt } from '../public/skywatch/almanac.js';

const site = night('강원 영월군', true, () => 0);
assert.equal(site.date, '2027-01-01');
assert.equal(new Date(site.time(0)).toISOString(), '2026-12-31T15:00:00.000Z');
assert.equal(clock(5), '00:05');
assert.equal(clock(1199), '19:59');
assert.equal(night('not-a-town', true, () => 0), null);
assert.deepEqual(build({cityId: '', en: true, random: () => 0}), []);

let checks = 0;
for (const [cityId] of ROUTES) {
  for (const x of [0, .24, .5, .74, .9999]) {
    const point = night(cityId, true, () => x);
    if (!point) continue;
    const alt = minute => point.sky(sunAt(point.time(minute)).v, minute).alt;
    const times = [0, -6, -12].map(level => {
      const minute = dusk(point, level);
      assert(alt(minute) <= level && alt(minute - 1) > level);
      return minute;
    });
    const [horizon, civil, nautical] = times;
    assert(horizon < civil && civil < nautical);
    const cards = build({cityId, en: true, random: () => x});
    const ko = build({cityId, en: false, random: () => x});
    assert.equal(cards.length, 4);
    for (const [i, card] of cards.entries()) {
      assert.equal(card.correct, ko[i].correct);
      assert.deepEqual(card.wrong, ko[i].wrong);
      assert.equal(new Set([card.correct, ...card.wrong]).size, 3);
      assert.doesNotMatch(card.question + card.why, /[가-힣]|undefined|NaN/);
    }
    assert.doesNotMatch(JSON.stringify(cards), /\b1 (minutes|breaks)\b/);
    if (x === 0) assert.match(cards[3].why, /2 observations and 1 break /);
    assert.equal(cards[0].correct, clock(civil));
    assert.equal(Number(cards[1].correct), nautical - civil);
    const [start, stop] = cards[3].question.match(/\d\d:\d\d/g)
      .map(s => Number(s.slice(0, 2)) * 60 + Number(s.slice(3)));
    assert(start > nautical && start <= nautical + 15);
    assert.equal(clock(start), cards[2].correct);
    assert(stop < 1440);
    const length = 5 + Math.floor(x * 8), pause = 1 + Math.floor(x * 4);
    let completed = 0;
    for (let t = start; t + length <= stop; t += length + pause) completed++;
    assert.equal(Number(cards[3].correct), completed);
    checks++;
  }
}
assert(checks >= 700);
console.log('Evening windows checked', checks);
