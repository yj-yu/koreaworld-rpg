import test from 'node:test';
import assert from 'node:assert/strict';
import { startTrip, replayTrip, travel } from '../public/god/introductions/south-road.js';
import { layout, route, newCart } from '../public/god/introductions/south-docks.js';
import { guide, preferences } from '../public/god/introductions/south-guide.js';
import {
  readTicket, raceCode, tripCode, arrivals, splits, verdict, pacer, raceRecords, maxTicket,
} from '../public/god/introductions/south-ticket.js';

function journey(priority, via = null) {
  const generator = guide(startTrip(), via, { priority });
  let part;
  do { part = generator.next(); } while (!part.done);
  return part.value;
}
const fast = journey('time');
const scenic = journey('friends');
const ids = s => s.log.map(a => a.id);

test('round-trip every position, including redo after a forfeit and an exact cargo replay', () => {
  const b = layout('seoul');
  const list = ['dock-' + route(b, newCart(b)), 'work', 'coach-jeonju', 'jump'];
  const book = replayTrip(list);
  for (let cursor = 0; cursor < book.length; cursor++) {
    const code = tripCode({ book, cursor });
    const checked = readTicket(code);
    assert.equal(checked.cursor, cursor);
    assert.deepEqual(checked.book, book);
    assert.equal(checked.book.at(-1).end, 'jump');
    assert.equal(checked.book[1].log[0].handling.bonus, 1200);
    assert.equal(checked.race, false);
    assert.equal(tripCode(checked), code);
  }
  assert.equal(readTicket('TRIP1.1.fly').book.at(-1).end, 'fly');
});

test('a completed game can become a challenge but never grants the recipient the result', () => {
  for (const priority of preferences) {
    const code = raceCode(fast, priority);
    const read = readTicket(code);
    assert.equal(read.race, true);
    assert.deepEqual(read.book, [startTrip()]);
    assert.equal(read.cursor, 0);
    assert.equal(read.opponent.priority, priority);
    assert.deepEqual(read.opponent.finish, fast);
    assert.equal(verdict(startTrip(), read.opponent), null);
    assert.equal(verdict(fast, read.opponent), 'tie');
  }
  assert.equal(raceCode(startTrip(), 'friends'), null);
  assert.equal(raceCode(fast, 'invalid'), null);
  assert.equal(verdict(fast, readTicket(raceCode(scenic, 'time')).opponent), 'won');
  assert.equal(verdict(fast, readTicket(raceCode(scenic, 'friends')).opponent), 'lost');
});

test('save the rival separately and never export a nested opponent or a discarded branch on a race', () => {
  const run = readTicket(raceCode(scenic, 'friends'));
  run.book = replayTrip(ids(fast));
  run.cursor = 3;
  const saved = readTicket(tripCode(run));
  assert.equal(saved.cursor, 3);
  assert.deepEqual(saved.book.at(-1), fast);
  assert.deepEqual(saved.opponent, run.opponent);
  const outgoing = raceCode(saved.book.at(-1), 'money');
  assert.equal(outgoing.includes('~'), false);
  assert.equal(outgoing.includes('friends'), false);
  assert.equal(outgoing.includes('₩'), false);
  assert.deepEqual(readTicket(outgoing).opponent.finish, fast);
  assert.equal(raceCode(saved.book[3], 'money'), null);
});

test('reject unknown versions, malformed or impossible jobs, fabricated rewards and trailing moves', () => {
  const race = raceCode(fast, 'work');
  for (const code of [
    null, 4, [], {}, '', 'A'.repeat(maxTicket + 1), 'TRIP2.0', 'TRIP1.00', 'TRIP1.1',
    'TRIP1..work', 'TRIP1.0.', 'TRIP1.1.work\n', 'TRIP1.1.__proto__', 'TRIP1.1.money=10000',
    'TRIP1.1.coach-gwangju', 'TRIP1.0.dock-U', 'TRIP1.0.dock-' + 'R'.repeat(161),
    'TRIP1.0' + '.work'.repeat(61), 'TRIP1.0.jump.bench', 'TRIP1.0~', 'TRIP1.0~TRIP1.0',
    'RACE1.work', 'RACE1.time.coach-sejong', race + '.work', race + '~' + race,
    'TRIP1.0~' + race + '~' + race, race.replace('.work.', '.unknown.'), 'RACE1.time.fly',
  ]) assert.equal(readTicket(code), null, String(code).slice(0, 60));
});

test('arrival splits ignore work and hidden redo frames or stops missed by one player', () => {
  const run = readTicket(raceCode(fast, 'time'));
  run.book = replayTrip(['work', 'coach-sejong', 'work', 'local-daejeon']);
  run.cursor = 1;
  assert.deepEqual(splits(run), []);
  run.cursor++;
  const first = splits(run);
  assert.equal(first.length, 1);
  assert.equal(first[0].at, 'sejong');
  assert.equal(first[0].minutes, run.book[2].time - arrivals(run.opponent.timeline).get('sejong').time);
  assert.equal(first[0].money, 4200);
  assert.equal(first[0].work, 1);
  assert.equal(first[0].friends, 1);
  run.cursor++;
  assert.deepEqual(splits(run), first);
  run.cursor++;
  assert.equal(splits(run).length, 2);
  run.book = replayTrip(['work', 'coach-jeonju']);
  run.cursor = 2;
  assert.deepEqual(splits(run), []);
});

test('reference progress changes at exact boarding, work, arrival and finish boundaries', () => {
  const { opponent } = readTicket(raceCode(fast, 'time'));
  const stop = fast.log[0];
  assert.ok(stop.depart > 390);
  assert.deepEqual(pacer(opponent, 390), { at: 'seoul', kind: 'wait', until: stop.depart });
  assert.equal(pacer(opponent, stop.depart).kind, 'coach');
  assert.equal(pacer(opponent, stop.time - 1).to, 'sejong');
  assert.equal(pacer(opponent, stop.time).kind, 'work');
  assert.equal(pacer(opponent, fast.time).kind, 'finished');
  assert.equal(pacer(opponent, fast.time + 15).until, fast.time);
});

test('session records update independently and replaying the same finish never improves them', () => {
  const records = raceRecords();
  assert.deepEqual(records.record(travel(startTrip(), 'jump')), []);
  assert.deepEqual(records.record(fast), preferences);
  assert.deepEqual(records.record(fast), []);
  assert.ok(records.record(scenic).includes('friends'));
  assert.equal(records.get('time'), fast);
  assert.equal(records.get('friends'), scenic);
  assert.equal(raceRecords().get('friends'), null);
});
