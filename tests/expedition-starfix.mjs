import assert from 'node:assert/strict';
import { ROUTES } from '../public/journey/tour-data.js';
import { build } from '../public/journey/local-quiz/expedition/starfix.js';
import { night } from '../public/journey/local-quiz/expedition/nights.js';
import { BRIGHT } from '../public/skywatch/catalog.js';

assert.deepEqual(build({cityId: '', en: true, random: () => 0}), []);
const compass = ['N', 'E', 'S', 'W'];
const korean = ['북쪽', '동쪽', '남쪽', '서쪽'];
const angles = question => [...question.matchAll(/(\d+)°/g)].map(m => Number(m[1]));
const distance = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
let checks = 0, acrossNorth = 0;
const observed = new Set();
for (const [cityId] of ROUTES) {
  for (let m = 0; m < 12; m++) {
    // Select the month independently of target index and route direction.
    const values = [.5, 0, (m + .5) / 12, .5, .1, .5, m % 3 / 3, m % 2 / 2, .7];
    const random = () => {
      let i = 0;
      return () => values[i++] ?? 0;
    };
    const point = night(cityId, true, random());
    if (!point) continue;
    const cards = build({cityId, en: true, random: random()});
    const ko = build({cityId, en: false, random: random()});
    assert.equal(cards.length, 4);
    for (const card of cards) {
      assert.equal(new Set([card.correct, ...card.wrong]).size, 3);
      assert.doesNotMatch(card.question + card.why, /[가-힣]|undefined|NaN/);
    }
    const star = BRIGHT.find(o => ko[0].question.includes(o.name));
    assert(star);
    observed.add(star.id);
    const [first] = angles(cards[0].question);
    const [heading] = angles(cards[1].question);
    const [last] = angles(cards[3].question);
    assert.equal(first, Math.round(point.sky(star.v, 1260).az) % 360);
    assert.equal(last, Math.round(point.sky(star.v, 1305).az) % 360);
    const index = compass.indexOf(cards[0].correct);
    assert.equal(korean[index], ko[0].correct);
    assert(distance(index * 90, first) <= 45);
    const clockwise = (first - heading + 360) % 360;
    assert.equal(cards[1].correct, clockwise < 180 ? 'Clockwise' : 'Counterclockwise');
    assert.equal(Number(cards[2].correct), 90 - Math.round(point.sky(star.v, 1260).alt));
    assert.equal(Number(cards[3].correct), distance(first, last));
    if (Math.abs(heading - first) > 180) acrossNorth++;
    checks++;
  }
}
assert(acrossNorth > 0 && observed.size >= 4 && checks > 1500);
console.log('Star bearings checked', checks, 'including north crossings', acrossNorth);
