import assert from 'node:assert/strict';
import { decode, journal, stats, STORAGE_KEY } from '../public/journey/local-quiz/expedition/journal.js';
import { startSession } from '../public/journey/local-quiz/expedition/session.js';

const city = '강원 영월군', key = JSON.stringify([city, 'map']);
const reference = JSON.stringify([city, '15013111', 'record']);
const time = Date.parse('2027-02-28T15:00:00Z');
const meta = {region: 'gw', seed: 'mountain', revision: 'r1', time, en: true, extra: false};
const active = {...meta, keys: [key], sizes: [3], answers: [0], pending: true};
const stamp = {region: 'gw', cityId: city, kind: 'map', key, total: 3, correct: 2, day: '2027-03-01'};
const record = {...stamp, kind: 'forest', key: reference};
const blank = {version: 1, stamps: [], active: null};
const text = changes => JSON.stringify({...blank, ...changes});
const route = (key, kind, size = 3) => ({
  key, kind, cards: Array.from({length: size}, (_, i) => ({
    question: 'never store this question', options: ['a', 'b', 'c'], answer: i % 3,
  })),
});
const map = route(key, 'map'), woods = route(reference, 'forest', 5);

function device(value = null) {
  return {
    value, writes: 0,
    getItem(name) {
      assert.equal(name, STORAGE_KEY);
      return this.value;
    },
    setItem(name, next) {
      assert.equal(name, STORAGE_KEY);
      this.value = next;
      this.writes++;
    },
  };
}
function completed(stops, wrong = []) {
  const session = startSession(stops);
  while (session.current()) {
    const {card, index} = session.current();
    assert(session.answer((card.answer + Number(wrong.includes(index))) % 3));
    assert(session.advance());
  }
  return session;
}

// Refuse unknown or oversized envelopes without overwriting their bytes.
// Salvage valid entries when only an individual record is damaged.
assert.deepEqual(decode(null), blank);
for (const bad of ['{', 'null', 'false', '[]', text({version: 2}), text({stamps: {}}),
  text({stamps: Array(5001).fill(null)}), text({padding: 'x'.repeat(1024 * 1024)})]) {
  assert.equal(decode(bad), null);
  const store = device(bad), log = journal(store);
  assert.equal(log.persistent, false);
  log.discard();
  assert.equal(store.value, bad);
  assert.equal(store.writes, 0);
}
for (const change of [
  {region: 'unknown'}, {en: 1}, {extra: 'false'}, {seed: ''}, {seed: '<tag>'},
  {seed: 'a'.repeat(101)}, {revision: 'bad\nvalue'}, {revision: 'a'.repeat(81)},
  {time: -1}, {time: .5}, {time: 8640000000000001}, {keys: null}, {keys: []},
  {keys: [key, key], sizes: [3, 3]}, {keys: [key + ' ']}, {keys: ['not json']},
  {keys: [JSON.stringify(['충북 괴산군', 'map'])]}, {keys: [JSON.stringify([city, 'forest'])]},
  {keys: [JSON.stringify([city, 'map', ''])]}, {keys: [JSON.stringify([city, 'id', 'a'.repeat(257)])]},
  {keys: ['{}']}, {keys: [JSON.stringify([city, 2, 'site'])]},
  {sizes: []}, {sizes: [2]}, {sizes: [6]}, {sizes: ['3']}, {sizes: [3.5]},
  {pending: null}, {answers: []}, {answers: [0, 1, 2], pending: false},
  {answers: [0, 1, 2, 1]}, {answers: ['1']}, {answers: [3]}, {answers: [-1]},
]) {
  const saved = decode(text({active: {...active, ...change}, stamps: [stamp]}));
  assert.deepEqual(saved, {...blank, stamps: [stamp]}, JSON.stringify(change));
}
for (const change of [
  {kind: 'map'}, {kind: ['forest']}, {kind: {toString: null}}, {kind: '__proto__'},
  {kind: 'constructor'}, {key}, {region: 'cb'}, {total: 6}, {total: 2},
  {correct: -1}, {correct: 4}, {correct: 1.5}, {day: '2027-02-29'},
  {day: '2026-11-31'}, {day: '2026-01-01T00:00:00Z'}, {day: null},
]) {
  const saved = decode(text({active, stamps: [{...record, ...change}, stamp]}));
  assert.deepEqual(saved, {...blank, active, stamps: [stamp]}, JSON.stringify(change));
}
const clean = decode(text({active: {...active, user: 'ignore'}, stamps: [
  {...stamp, cityId: 'other', notes: 'ignore'}, {...record, day: '2028-02-29'},
]}));
assert.deepEqual(clean.active, active);
assert.deepEqual(clean.stamps, [stamp, {...record, day: '2028-02-29'}]);

// Keep the best ratio, not the highest raw count. The latest day is
// independent of the winning result, even in reverse arrival order.
const attempts = [
  {...stamp, correct: 3, total: 5, day: '2027-03-23'},
  {...stamp, correct: 2, total: 3, day: '2027-02-20'},
  {...stamp, correct: 0, total: 4, day: '2027-03-01'},
];
for (const rows of [attempts, attempts.slice().reverse()]) {
  assert.deepEqual(decode(text({stamps: rows})).stamps, [{...stamp, day: '2027-03-23'}]);
}

// Restore after every tap, including the pending explanation on the last
// question. Merely selecting the last answer cannot grant completion.
{
  const store = device();
  let log = journal(store), session = startSession([map, woods]);
  log.resume(meta, session);
  assert.equal(log.finish('gw', session, time), false);
  for (let i = 0; i < 8; i++) {
    const {card} = session.current();
    const choice = (card.answer + Number(i === 2)) % 3;
    assert(session.answer(choice));
    log.resume(meta, session);
    assert(!store.value.includes(card.question));
    assert.equal(log.finish('gw', session, time), false);
    log = journal(store);
    session = startSession([map, woods], log.active);
    assert.equal(session.current().index, i);
    assert.equal(session.current().selected, choice);
    assert.equal(session.answer(choice), false);
    assert(session.advance());
    if (i < 7) log.resume(meta, session);
  }
  assert.equal(log.finish('gw', session, time), true);
  assert.equal(journal(store).active, null);
  assert.deepEqual(log.stamps, [stamp, {...record, correct: 5, total: 5}]);
  assert.deepEqual(stats(log.stamps), {cities: 1, subjects: 2, regions: 1, perfect: 1, visits: 2});
  assert(session.review());
  assert(session.answer(session.current().card.answer));
  assert(session.advance());
  assert.equal(log.finish('gw', session, time + 86400000), false);
  assert.deepEqual(journal(store).stamps, log.stamps);
  assert.equal(log.finish('cb', completed([map]), time), false);
  assert.throws(() => log.resume(meta, completed([map])), /Invalid trip snapshot/);
}

// A tab with stale progress may contribute a completed visit. It must
// preserve both the newer active journey and the other tab's best score.
{
  const store = device();
  const first = journal(store), second = journal(store);
  const trip = startSession([map]);
  assert(trip.answer(2));
  first.resume(meta, trip);
  assert(second.finish('gw', completed([woods]), time - 1));
  assert.equal(second.persistent, false);
  assert.deepEqual(journal(store).active, first.active);
  second.discard();
  assert.deepEqual(journal(store).active, first.active);
  assert(first.finish('gw', completed([map], [1]), time));
  const saved = journal(store);
  assert.equal(saved.active, null);
  assert.deepEqual(stats(saved.stamps), {cities: 1, subjects: 2, regions: 1, perfect: 1, visits: 2});
  assert.equal(saved.stamps.find(s => s.kind === 'forest').day, '2027-02-28');
}

// A stale tab cannot revive a trip finished or discarded in another tab.
for (const action of ['discard', 'finish']) {
  const store = device(text({active}));
  const stale = journal(store), latest = journal(store);
  if (action === 'discard') latest.discard();
  else assert(latest.finish('gw', completed([map]), time));
  stale.resume(meta, startSession([map]));
  assert.equal(stale.persistent, false);
  assert.equal(journal(store).active, null);
  assert.deepEqual(journal(store).stamps, latest.stamps);
}

// Losing storage access must not interrupt play or erase the last good
// snapshot. A reload can still read that snapshot after a quota failure.
for (const fault of ['read', 'write']) {
  const store = device(text({active}));
  const log = journal(store);
  store[fault === 'read' ? 'getItem' : 'setItem'] = () => { throw Error(fault); };
  assert(log.finish('gw', completed([map]), time));
  assert.equal(log.persistent, false);
  assert.equal(log.stamps[0].correct, 3);
  assert.deepEqual(decode(store.value).active, active);
}
const offline = journal(null);
assert.equal(offline.persistent, false);
assert(offline.finish('gw', completed([map]), time));
assert.equal(offline.stamps.length, 1);
console.log('Expedition notebook: malformed records, KST, pending reloads, tab conflicts and storage failures');
