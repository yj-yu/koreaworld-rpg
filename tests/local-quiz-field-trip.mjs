import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fieldTrip} from '../public/journey/local-quiz/field-trip.js';
import {makeRound} from '../public/journey/local-quiz/core.js';
import {provinces} from '../public/journey/local-quiz/load.js';

const exercise = (kind, fact, value = 0) =>
  fieldTrip({kind, fact, town: 'Town', name: 'Place'}, true, () => value);
const market = 'Dates ending in 5 or 0.';
for (let d = 1; d <= 22; ++d) {
  const [, answer, wrong] = exercise('market', market, (d - 0.5) / 22);
  assert.equal(answer, 'Day ' + Math.ceil(d / 5) * 5);
  assert.equal(new Set([answer, ...wrong]).size, 5);
}
assert.equal(exercise('market','The register lists a daily market.'), null);
assert.equal(exercise('market','Dates ending in 4 or 4.'), null);
assert.equal(exercise('museum','Entry is free.'), null);
assert.equal(exercise('museum','fees of 3,000 won for adults and 500 won for children')[1], '6,500 won');
assert.equal(exercise('museum','fees of 3,000 won for adults and 500 won for children', .99)[1], '13,500 won');
assert.equal(exercise('library','28 books and 11 reading seats.')[1], '5 groups');
assert.equal(exercise('forest','visitor capacity of 16.')[1], '7 groups');
assert.equal(exercise('attraction','lists 8 parking spaces')[1], '3 groups');
assert.equal(exercise('attraction','lists 0 parking spaces'), null);
assert.equal(exercise('attraction','lists 1,,2 parking spaces'), null);
assert.equal(exercise('park','The designation notice dates to 2015.')[1], '2025');
assert.equal(exercise('heritage','It was designated as a Historic Site in 1999.', .99)[1], '2049');

const base = new URL('../public/journey/local-quiz/', import.meta.url);
const kinds = new Set(), districts = new Set();
let playable = 0, rounds = 0;
const seed = n => () => (n = n * 16807 % 2147483647) / 2147483647;
for (const {id} of provinces) for (const deck of ['packs', 'extra']) {
  const rows = JSON.parse(readFileSync(new URL(deck + '/' + id + '.json', base)));
  const before = JSON.stringify(rows);
  for (const [cityId, kind, ko, english, factKo, factEn] of rows) {
    const card = en => fieldTrip({kind, town: cityId, name: en ? english : ko,
      fact: en ? factEn : factKo}, en, seed(42));
    const a = card(false), b = card(true);
    assert.equal(Boolean(a), Boolean(b), ko);
    if (!a) continue;
    kinds.add(kind);
    districts.add(cityId);
    playable++;
    const number = s => Number(s.replace(/\D/g, ''));
    assert.equal(number(a[1]), number(b[1]), ko);
    assert.deepEqual(a[2].map(number), b[2].map(number));
    assert(new Set([a[1], ...a[2]]).size >= 3);
  }
  for (const cityId of [null, ...new Set(rows.map(r => r[0]))]) {
    const limit = cityId ? 3 : 5;
    for (const en of [false, true]) {
      const play = () => makeRound(rows, {cityId, limit, en, random: seed(167)});
      const cards = play();
      assert.deepEqual(cards, play());
      assert.equal(cards.length, limit);
      assert.equal(new Set(cards.map(c => c.key)).size, limit);
      const practical = cards.filter(c => c.question.includes('\n') && !c.question.includes('[?]'));
      assert(practical.length <= 1);
      if (practical.length) rounds++;
      for (const c of practical) {
        assert.equal(new Set(c.options).size, 3);
        assert(c.options[c.answer]);
        assert(rows.some(r => r[en ? 5 : 4] === c.fact && r[6] === c.source));
        if (cityId) assert.equal(c.cityId, cityId);
        if (en) assert.doesNotMatch(c.question + c.options.join(), /[가-힣]/);
      }
    }
  }
  assert.equal(JSON.stringify(rows), before);
}
assert.equal(kinds.size, 7);
assert(playable > 450 && districts.size > 120 && rounds > 300);
console.log({playable, districts: districts.size, rounds});
