import assert from 'node:assert/strict';
import { ROUTES } from '../public/journey/tour-data.js';
import { build } from '../public/journey/local-quiz/expedition/tour.js';

const minutes = clock => {
  const [h, m] = clock.split(':').map(Number);
  assert.ok(h >= 0 && h < 24 && m >= 0 && m < 60);
  return 60 * h + m;
};
const clocks = text => [...text.matchAll(/\d\d:\d\d/g)].map(m => minutes(m[0]));
const numbers = s => (s.replaceAll(',', '').match(/\d+/g) || []).map(Number);

let onTime = 0, waiting = 0, packed = 0, spare = 0;
for (const [cityId] of ROUTES) {
  const variations = new Set();
  for (const draw of [0, .31, .52, .83, .999999]) {
    const args = { cityId, en: true, random: () => draw };
    const list = build(args);
    assert.equal(list.length, 5);
    variations.add(JSON.stringify(list));
    assert.doesNotMatch(JSON.stringify(list), /[가-힣]|undefined|NaN/);
    const ko = build({ ...args, en: false });
    for (const [i, q] of list.entries()) {
      assert.ok(q.question && q.correct && q.why);
      assert.equal(q.wrong.length, 2);
      assert.deepEqual(numbers(q.correct), numbers(ko[i].correct));
      for (const lang of [q, ko[i]]) assert.equal(new Set([lang.correct, ...lang.wrong]).size, 3);
    }
    const [group, leave, admission, free, log] = list;
    const [people, seats] = numbers(group.question);
    const [fleet, ab, bc, ca] = numbers(log.question);
    assert.equal(fleet, Number.parseInt(group.correct));
    const capacity = seats - 1;
    assert.ok(fleet * capacity >= people && (fleet - 1) * capacity < people);
    if (fleet * capacity === people) packed++;
    else spare++;

    // Solve the schedule from the text available to the player. No access
    // to hidden scenario fields, and no reuse of the generation formulas.
    const [start] = clocks(leave.question);
    const [, , distance, speed, visit] = numbers(leave.question);
    assert.equal(distance, ab);
    let departure = start + visit;
    for (let remaining = distance; remaining > 0; remaining -= speed) departure++;
    assert.equal(departure, minutes(leave.correct));

    const [secondDeparture, initial] = clocks(admission.question);
    const [, , travel, , , frequency] = numbers(admission.question);
    assert.equal(secondDeparture, departure);
    assert.equal(travel, Math.ceil(bc / speed));
    let next = initial;
    while (next < departure + travel) next += frequency;
    assert.equal(next, minutes(admission.correct));
    if (next === departure + travel) onTime++;
    else waiting++;

    const [opening, closing] = clocks(free.question);
    const [, , duration, back] = numbers(free.question);
    assert.equal(opening, next);
    assert.equal(back, Math.ceil(ca / speed));
    assert.equal(opening + duration + Number.parseInt(free.correct) + back, closing);
    assert.equal(numbers(log.correct)[0], fleet * ab + fleet * bc + fleet * ca);
  }
  assert.equal(variations.size, 5);
}
assert.ok(onTime && waiting && packed && spare);
assert.deepEqual(build({ cityId: 'missing', random: () => 0 }), []);
console.log('Shuttle plans verified', { cities: ROUTES.length, onTime, waiting, packed, spare });
