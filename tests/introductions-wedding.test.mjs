import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { weddingList } from '../public/god/introductions/wedding-list.js';
import { weddingBook } from '../public/god/introductions/wedding-book.js';
import { envelopes, guestTrip, planGuests, budget, ceremony, vehicles } from '../public/god/introductions/wedding-travel.js';
import { arrange, preferences } from '../public/god/introductions/wedding-seats.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/npc/' + key + '.json', import.meta.url)));
const cast = data('seoul-citizens').citizens;
const rel = data('routines').rel;
const sample = weddingList(cast, rel);
const bonds = (...rows) => Object.fromEntries(rows.map(([i, visits]) => [cast[i].uuid, [visits, 'day']]));

test('strongest adult bond gets the letter, most recent breaks a tie, spouse stays off the guest list', () => {
  const history = bonds([0, 1], [2, 6], [3, 6], [4, 5]);
  const before = structuredClone(history);
  const list = weddingList(cast, rel, [], history);
  assert.equal(list.host, cast[3].displayName);
  assert.equal(list.visits, 6);
  assert.equal(list.practice, false);
  const renewal = weddingList(cast, rel, [{ ...cast[3], age: 15 }], history);
  assert.equal(renewal.host, cast[2].displayName);
  assert.ok(renewal.partner);
  assert.ok(!renewal.guests.some(g => g.role === 'sp'));
  assert.deepEqual(history, before);
  for (const bad of [1, 0, -1, Infinity, '7', null]) {
    assert.ok(weddingList(cast, rel, [], bonds([3, bad])).practice);
  }
});

test('a missed introduction leaves an empty chair until the second contact is reached', () => {
  const [host, friend, second] = cast.slice(0, 3);
  const network = {
    [host.uuid]: [[friend.uuid, 'f'], [friend.uuid, 'c'], ['unknown', 'f']],
    [friend.uuid]: [[second.uuid, 'f'], [host.uuid, 'f']],
  };
  const list = weddingList(cast, network, [], bonds([0, 3]));
  const reconnected = weddingList(cast, network, [], bonds([0, 3]), new Set([second.uuid]));
  assert.equal(list.empty, 1);
  assert.equal(reconnected.empty, 0);
  assert.equal(reconnected.guests.length, list.guests.length + 1);
  assert.equal(reconnected.guests.at(-1).via, friend.displayName);
  assert.ok(reconnected.guests.at(-1).met);
  assert.ok(!reconnected.pickups.includes(reconnected.guests.at(-1).index));
  assert.ok(!JSON.stringify(reconnected).includes(host.uuid));
  assert.ok(!JSON.stringify(reconnected).includes('home'));
});

test('family estimates yield to available household members and no imaginary neighbour is added', () => {
  const host = cast[3];
  const family = { uuid: host.uuid + ':fam:mo0', displayName: '보라', age: 70, fam: { of: host.uuid } };
  const list = weddingList(cast, {}, [family], bonds([3, 4]));
  assert.ok(list.guests.every(g => g.family));
  const mother = list.guests.find(g => g.role === 'mo');
  assert.equal(mother.name, family.displayName);
  assert.ok(mother.elderly && !mother.estimated);
  assert.ok(list.guests.some(g => g.estimated));
  assert.equal(list.pickups.length, 0);
});

test('a full reception is possible for each authored host without spending outside the event', () => {
  for (const [i, host] of cast.entries()) {
    const list = weddingList(cast, rel, [], bonds([i, 2]));
    assert.equal(list.host, host.displayName);
    const book = weddingBook(list);
    assert.ok(book.change('give', 50));
    for (const id of list.pickups) assert.ok(book.follow(false), String(id));
    const { trip, balance } = book.view();
    assert.ok(balance >= 0);
    assert.equal(trip.late.length, 0);
    assert.ok(book.change('dispatch'));
    assert.ok(book.change('arrange'));
    assert.ok(book.change('ceremony'));
    assert.ok(book.change('toast', 'promise'));
    assert.equal(book.view().stage, 'album');
  }
});

test('every pickup permutation and transport assignment agrees with the optimized planner', () => {
  const options = [];
  function visit(rides) {
    const result = guestTrip(sample, rides);
    if (!result.remaining.length) options.push(result);
    for (const id of result.remaining) {
      for (const vehicle of vehicles) visit([...rides, [id, vehicle]]);
    }
  }
  visit([]);
  assert.equal(options.length, 162);
  assert.ok(options.some(o => o.finish > ceremony && o.late.length));
  assert.ok(options.some(o => o.finish <= ceremony));
  for (const gift of envelopes) {
    for (const fast of [true, false]) {
      const ideal = options.filter(o => o.fare + gift <= budget)
        .sort((a, b) => a.late.length - b.late.length ||
          (fast ? a.finish - b.finish : a.fare - b.fare) || a.fare - b.fare || a.finish - b.finish)[0];
      const { trip } = planGuests(sample, gift, [], fast);
      for (const key of ['fare', 'finish']) assert.equal(trip[key], ideal[key]);
      assert.equal(trip.late.length, ideal.late.length);
    }
  }
});

test('seat solver agrees with all assignments, balances tables and respects locked places', () => {
  const ids = sample.guests.map(g => g.index);
  const locked = [0, null, null, null, null, null, null, null];
  let max = -1;
  function visit(seats, remaining) {
    if (!remaining.length) {
      const n = seats.slice(0, 4).filter(id => id != null).length;
      if (Math.abs(2 * n - ids.length) <= 1) max = Math.max(max, preferences(sample.guests, seats).points);
      return;
    }
    for (const [i, id] of seats.entries()) {
      if (id != null) continue;
      seats[i] = remaining[0];
      visit(seats, remaining.slice(1));
      seats[i] = null;
    }
  }
  visit(locked.slice(), ids.slice(1));
  const result = arrange(sample.guests, ids, locked);
  assert.equal(result.points, max);
  assert.equal(result.seats[0], 0);
  assert.equal(arrange(sample.guests, ids, [0, 1, 2, 3, null, null, null, null]), null);
  assert.equal(arrange(sample.guests, ids, [0, 0, null, null, null, null, null, null]), null);
});

test('prevent forged gifts, repeated riders, lock bypass and ceremony before seating', () => {
  const book = weddingBook(sample);
  assert.ok(!book.change('give', -50));
  assert.ok(book.change('give', 50));
  const first = sample.pickups[0];
  assert.ok(!book.change('book', [first, 'plane']));
  assert.ok(book.change('book', [first, 'taxi']));
  assert.ok(!book.change('book', [first, 'bus']));
  assert.ok(!book.change('dispatch'));
  while (book.view().trip.remaining.length) assert.ok(book.follow(true));
  assert.ok(book.change('dispatch'));
  assert.ok(!book.change('ceremony'));
  assert.ok(book.change('place', [0, 1]));
  assert.ok(book.change('pin', 1));
  assert.ok(!book.change('place', [1, 1]));
  assert.ok(!book.change('place', [0, 2]));
  assert.ok(book.change('arrange'));
  const saved = book.view();
  assert.ok(book.change('ceremony'));
  assert.ok(book.change('toast', 'thanks'));
  assert.ok(!book.change('toast', 'promise'));
  assert.ok(book.seek(saved.cursor));
  assert.equal(book.view().redo, 2);
  assert.ok(book.change('pin', 1));
  assert.equal(book.view().redo, 0);
  saved.seats[1] = null;
  assert.equal(book.view().seats[1], 0);
});
