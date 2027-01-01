import assert from 'node:assert/strict';
import { ROUTES } from '../public/journey/tour-data.js';
import { build } from '../public/journey/local-quiz/expedition/optics.js';
import { night } from '../public/journey/local-quiz/expedition/nights.js';
import { SHOWPIECES } from '../public/skywatch/catalog.js';
import { field } from '../public/skywatch/seeing.js';

assert.deepEqual(build({cityId: '', en: true, random: () => 0}), []);
const instruments = [140, 210, 280];
const targets = new Set();
let checks = 0, mosaics = 0;
for (const [cityId] of ROUTES) {
  for (let m = 0; m < 12; m++) {
    const x = (m + .5) / 12;
    const point = night(cityId, true, () => x);
    if (!point) continue;
    const cards = build({cityId, en: true, random: () => x});
    const ko = build({cityId, en: false, random: () => x});
    assert.equal(cards.length, 5);
    for (const [i, card] of cards.entries()) {
      assert.equal(card.correct, ko[i].correct);
      assert.deepEqual(card.wrong, ko[i].wrong);
      assert.equal(new Set([card.correct, ...card.wrong]).size, 3);
      assert.doesNotMatch(card.question + card.why, /[가-힣]|undefined|NaN/);
    }
    const id = /puts (M\d+) at/.exec(cards[0].question)[1];
    const target = SHOWPIECES.find(o => o.id === id);
    targets.add(id);
    const position = point.sky(target.v, 1260 + Math.floor(x * 7) * 10);
    assert(position.alt >= 15);
    const mm = instruments[Math.floor(x * instruments.length)];
    const {minutes, power} = field(target.long, mm);
    const [margin, minimum, maximum, fields, light] = cards.map(c => Number(c.correct));
    assert.equal(margin, Math.round(position.alt) - 15);
    assert.equal(minimum * 7, mm);
    assert.equal(maximum, Math.min(400, 1.5 * mm));
    assert(power >= minimum && power <= maximum);
    const crop = 1 + Math.floor(x * 4);
    assert(fields * Math.floor(minutes / crop) >= Math.ceil(target.long));
    assert((fields - 1) * Math.floor(minutes / crop) < Math.ceil(target.long));
    if (fields > 1) mosaics++;
    assert.equal(light, x < .5 ? 4 : 9);
    checks++;
  }
}
assert(checks > 1500 && mosaics > 0 && targets.size > 3);
console.log('Telescope plans checked', checks, 'including mosaics', mosaics);
