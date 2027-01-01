import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { unpackLedger, formatDay } from '../public/journey/rail-ledger-core.js';
import { question } from '../public/journey/rail-expedition-quiz.js';

const data = JSON.parse(readFileSync(new URL('../public/journey/rail-ledger.json', import.meta.url)));
const dictionary = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
const stops = data.rows.map(([name]) => ({ name }));
const profiles = unpackLedger(data, { stations: stops });
const route = { id: 'round-trip', stops };
const slots = new Set();
const kinds = new Set();
const before = JSON.stringify(data);
const count = n => n.toLocaleString('en-US');

// Rotate each station through all six question modes, in both languages.
for (let index = 0; index < stops.length; index++) {
  const row = data.rows[index];
  for (let variant = 0; variant < 6; variant++) {
    route.id = 'trip-' + variant;
    const en = question(route, index, profiles, true);
    const ko = question(route, index, profiles, false);
    assert.deepEqual(question(route, index, profiles, true), en);
    assert.equal(en.answer, ko.answer);
    assert.equal(new Set(en.choices).size, 3);
    assert.equal(new Set(ko.choices).size, 3);
    assert.equal(en.choices.length, 3);
    assert.match(ko.prompt, /[가-힣]/);
    assert.doesNotMatch([en.prompt, en.explanation, en.hint, ...en.choices].join(' '), /[가-힣]/);
    assert.ok(en.explanation && ko.explanation && en.hint && ko.hint);
    slots.add(en.answer);
    const answer = en.choices[en.answer];
    if (en.prompt.startsWith('First listed')) {
      kinds.add('year');
      assert.equal(answer, String(row[3]).slice(0, 4));
      assert.ok(en.explanation.includes(formatDay(row[3])));
    } else if (en.prompt.includes('Which quest stop')) {
      kinds.add('comparison');
      const previous = data.rows[index - 1][1];
      assert.equal(answer, row[1] === previous ? 'Equal' : row[1] > previous ? 'This stop' : 'Previous quest stop');
    } else if (en.prompt.includes('Which was higher')) {
      kinds.add('flow');
      assert.deepEqual(ko.choices.map(label => dictionary[label]), en.choices);
      assert.equal(answer, row[1] === row[2] ? 'Equal' : row[1] > row[2] ? 'Boardings' : 'Alightings');
    } else {
      const field = en.prompt.includes('combined') ? 0 : en.prompt.includes('boardings') ? 1 : 2;
      kinds.add(field);
      assert.equal(dictionary[ko.prompt], en.prompt);
      assert.match(en.prompt, /^How many mainline (boardings|alightings)/);
      if (field) assert.equal(dictionary[ko.hint], en.hint);
      assert.equal(answer, count(field ? row[field] : row[1] + row[2]));
      assert.equal(ko.choices[ko.answer], answer + '명');
    }
  }
}
assert.equal(slots.size, 3);
assert.equal(kinds.size, 6);
assert.equal(JSON.stringify(data), before);
assert.equal(question(route, -1, profiles, true), undefined);

const pair = [{ name: 'A' }, { name: 'B' }];
const tied = new Map(pair.map(s => [s, [s.name, 0, 0]]));
for (let i = 0; i < 6; i++) {
  const card = question({ id: 'pair-' + i, stops: pair }, 1, tied, true);
  assert.equal(new Set(card.choices).size, 3);
  assert.ok(['Equal', 'Mainline passenger trains'].includes(card.choices[card.answer]));
}
console.log('Rail expedition quiz:', stops.length, 'ledger stations, six question types, two languages');
