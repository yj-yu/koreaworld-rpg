import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { terminals, cities, build } from '../public/journey/local-quiz/expedition/metro.js';

const clock = m => [Math.floor(m / 60), m % 60].map(n => String(n).padStart(2, '0')).join(':');
for (const record of terminals) {
  const [cityId, id, name, english, wd, hol] = record;
  const root = id.split('-')[0];
  const snapshot = JSON.parse(readFileSync(new URL('../public/data/metro-times/' + root + '.json', import.meta.url)));
  assert.equal(snapshot.release, '2026-06-30');
  const source = snapshot.lines[id];
  assert.ok(source.st[0] === name || source.st.at(-1) === name);
  // The outbound direction is increasing at the first terminal and
  // decreasing at the last. Check both against the actual archived rows.
  const outgoing = row => source.st[0] === name ? row.slice(0, 3) : row.slice(-3);
  assert.deepEqual(outgoing(source.wd), wd);
  assert.deepEqual(outgoing(source.hol), hol);
  const options = terminals.filter(s => s[0] === cityId);
  const index = options.indexOf(record);
  for (const [i, [first, last, departures]] of [wd, hol].entries()) {
    const play = en => {
      const values = [(index + .5) / options.length, (i + .5) / 2];
      return build({ cityId, en, random: () => values.shift() });
    };
    const items = play(true), ko = play(false);
    assert.equal(items.length, 4);
    assert.ok(items[0].question.includes(english));
    assert.ok(ko[0].question.includes(name));
    assert.ok(items[0].question.includes(clock(first)) && items[0].question.includes(clock(last)));
    assert.doesNotMatch(JSON.stringify(items), /[가-힣]|NaN|undefined/);
    const expected = [last - first, departures - 1, Math.round(60 * (last - first) / (departures - 1)), 2 * (wd[2] - hol[2])];
    for (const group of [items, ko]) {
      assert.deepEqual(group.map(q => Number(q.correct.replaceAll(',', ''))), expected);
      for (const q of group) assert.equal(new Set([q.correct, ...q.wrong]).size, 3);
    }
  }
}
assert.equal(cities.length, 3);
assert.deepEqual(build({ cityId: '제주 제주시', random: () => 0 }), []);
console.log('Metro terminals verified against weekday and holiday schedules', terminals.length);
