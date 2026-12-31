import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { provinces } from '../public/journey/local-quiz/load.js';
import { build, record } from '../public/journey/local-quiz/expedition/heritage.js';

let sites = 0, registrations = 0, ties = 0;
const pack = id => JSON.parse(readFileSync(new URL('../public/journey/local-quiz/packs/' + id + '.json', import.meta.url)));
for (const province of provinces) {
  const rows = pack(province.id);
  const original = JSON.stringify(rows);
  const heritage = rows.filter(r => r[1] === 'heritage');
  assert.ok(heritage.length >= 2);
  for (const row of rows) {
    const identity = { row, rows, cityId: row[0] };
    if (row[1] !== 'heritage') {
      assert.equal(record(row), null);
      assert.deepEqual(build({ ...identity, random: () => 0 }), []);
      continue;
    }
    sites++;
    const event = record(row);
    assert.ok(event, row[2]);
    const year = Number(row[5].match(/(\d{4})\.$/)[1]);
    assert.equal(event.year, year);
    assert.equal(event.registered, row[5].includes('register'));
    if (event.registered) registrations++;
    for (const other of heritage) {
      if (other === row) continue;
      const then = Number(other[5].match(/(\d{4})\.$/)[1]);
      const first = Math.min(year, then), last = Math.max(year, then);
      if (year === then) ties++;
      for (const draw of [0, 0.999999]) {
        const args = { ...identity, rows: [row, other], random: () => draw };
        const questions = build({ ...args, en: true });
        const korean = build({ ...args, en: false });
        assert.equal(questions.length, 5);
        assert.ok(korean[1].question.includes(other[2]));
        assert.ok(questions[1].question.includes(other[3]));
        for (const q of [...questions, ...korean]) {
          assert.equal(new Set([q.correct, ...q.wrong]).size, 3);
          assert.ok(q.question && q.why && q.correct);
        }
        assert.doesNotMatch(JSON.stringify(questions), /[가-힣]/);
        const [eventType, order, drawer, marks, calendar] = questions;
        assert.equal(eventType.correct, event.registered ? 'Registration year' : 'Designation year');
        assert.equal(order.correct, year === then ? 'Same year' : (draw ? year > then : year < then) ? row[3] : other[3]);
        const [from, to] = drawer.correct.split(' ~ ').map(Number);
        assert.ok(from <= last && last <= to);
        assert.equal(to - from + 1, draw ? 20 : 5);
        const ticks = [];
        for (let i = first; i <= last; i += draw ? 5 : 2) ticks.push(i);
        assert.equal(Number(marks.correct), ticks.length);
        let next = first;
        while (next <= last + (draw ? 15 : 1)) next += draw ? 50 : 10;
        assert.equal(Number(calendar.correct), next);
      }
    }
    assert.deepEqual(build({ ...identity, rows: [row, row], random: () => 0 }), []);
    assert.deepEqual(build({ ...identity, cityId: 'unknown', random: () => 0 }), []);
  }
  assert.equal(JSON.stringify(rows), original);
}
assert.ok(ties > 0 && registrations > 0);
const a = pack('gw').find(r => r[1] === 'heritage');
const b = pack('jj').find(r => r[1] === 'heritage');
assert.deepEqual(build({ row: a, rows: [a, b], random: () => 0 }), []);
for (const [field, value] of [[4, '1980'], [5, 'It was designated as a Treasure in 1642.'], [6, 'other'], [7, '']]) {
  assert.equal(record(a.with(field, value)), null);
}
console.log('Heritage timelines verified', { sites, registrations, ties });
