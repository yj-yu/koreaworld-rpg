import test from 'node:test';
import assert from 'node:assert/strict';
import {
  places, lanes, exposure, startWalk, walk, walkingOptions, photoOptions, walkBook,
  walkReceipt, nextCrossing, photoGuide, capacity, filmSize, outingMinutes,
} from '../public/god/introductions/cape-walk.js';
import { guide } from '../public/god/introductions/south-guide.js';
import { startTrip, travel, replayTrip, day } from '../public/god/introductions/south-road.js';
import { raceCode, readTicket, tripCode } from '../public/god/introductions/south-ticket.js';

test('all trail branches go forward, refill sites and viewpoints are reachable', () => {
  const visited = new Set();
  function inspect(at, path) {
    assert.ok(!path.includes(at));
    visited.add(at);
    assert.equal(places[at].length >= 4, true);
    if (at === 'O') assert.equal(path.length, 6);
    else assert.ok(lanes[at].length);
    for (const [to, duration, cost] of lanes[at]) {
      assert.ok(duration > 0 && duration % 5 === 0 && cost >= 1);
      inspect(to, path + at);
    }
  }
  inspect('A', '');
  assert.equal(visited.size, Object.keys(places).length);
  const well = walkBook(480, 'DF').at(-1);
  assert.equal(well.water, capacity);
  const dry = walkBook(480, 'DGJ').at(-1);
  assert.equal(dry.water, 1);
  assert.equal(walk(dry, 'L').water, capacity);
  const stranded = walkBook(480, 'CEI').at(-1);
  assert.equal(walkingOptions(stranded).find(a => a.to === 'K').reason, 'dry');
  assert.equal(walk(stranded, 'K'), null);
  assert.ok(walk(stranded, 'L'));
});

test('a low tide must cover the last minute of the crossing, not just departure', () => {
  for (let d = 0; d < 3; d++) {
    const start = startWalk(360 + d * day);
    const low = d * day + start.low;
    const opening = low - 90, closing = low + 90;
    for (const duration of [35, 40]) {
      const from = time => nextCrossing({ ...start, time }, duration);
      assert.equal(from(opening - 5), opening);
      assert.equal(from(opening), opening);
      assert.equal(from(closing - duration), closing - duration);
      assert.equal(from(closing - duration + 1), opening + 360);
      assert.equal(from(closing + 360), null);
    }
    assert.ok(exposure(start, closing).ebb);
    assert.ok(!exposure(start, closing + 1).ebb);
  }
});

test('waiting consumes time and uses the actual exposure, one picture per stop', () => {
  const s = walk(startWalk(360), 'B');
  assert.equal(s.time, 415);
  assert.deepEqual(photoOptions(s), [
    { key: 'p', start: 415, points: 1 }, { key: 'w', start: 450, points: 3 },
  ]);
  assert.equal(walk(s, 'p').score, 1);
  const waited = walk(s, 'w');
  assert.equal(waited.time, 460);
  assert.equal(waited.score, 3);
  assert.equal(walk(waited, 'p'), null);
  assert.equal(walk(waited, 'w'), null);
  assert.equal(s.shots.length, 0);
  const full = walkBook(480, 'BpEpHpKp').at(-1);
  assert.equal(full.shots.length, filmSize);
  assert.equal(walk(walk(full, 'N'), 'p'), null);
  const final = walkBook(480, 'CFILNO').at(-1);
  assert.equal(walk({ ...final, time: 480 + outingMinutes - 9 }, 'p'), null);
  assert.equal(walk({ ...final, time: 480 + outingMinutes - 10 }, 'p').time, 480 + outingMinutes);
});

test('all 27 departure slots support a real walk with or without a camera', () => {
  for (let d = 0; d < 3; d++) {
    for (let m = 360; m <= 600; m += 30) {
      const start = startWalk(d * day + m);
      const album = photoGuide(start);
      const quick = photoGuide(start, 'time');
      assert.ok(quick.finish <= album.finish);
      assert.doesNotMatch(quick.code, /[pw]/);
      assert.ok(album.points >= 10 && album.points <= 12);
      for (const result of [album, quick]) {
        const proof = walkReceipt(start.depart, result.code);
        assert.equal(proof.score, result.points);
        assert.equal(proof.finish, result.finish);
        assert.ok(proof.finish <= start.depart + outingMinutes);
      }
    }
  }
});

test('compare guide to exhaustive enumeration including every wait, photo and exit choice', () => {
  for (const t of [360, 480, 2040, 3270]) {
    let best = -1, earliest = Infinity, finish = Infinity;
    function visit(s) {
      if (s.place === 'O') {
        earliest = Math.min(earliest, s.time);
        if (s.score > best) {
          best = s.score;
          finish = s.time;
        } else if (s.score === best) finish = Math.min(finish, s.time);
      }
      for (const k of ['p', 'w', ...lanes[s.place].map(a => a[0])]) {
        const next = walk(s, k);
        if (next) visit(next);
      }
    }
    const start = startWalk(t);
    visit(start);
    assert.equal(photoGuide(start).points, best);
    assert.equal(photoGuide(start).finish, finish);
    assert.equal(photoGuide(start, 'time').finish, earliest);
  }
});

test('the walk never skips the Haenam check, extends a deadline or grants a quicker finish', () => {
  const solver = guide(startTrip(), null, { avoid: ['local-cape'], priority: 'work' });
  let step;
  do { step = solver.next(); } while (!step.done);
  const trip = step.value;
  const last = trip.log.at(-1);
  assert.equal(last.kind, 'hike');
  const book = replayTrip(trip.log.slice(0, -1).map(a => a.id));
  const s = book.at(-1);
  const key = 'walk-' + photoGuide(startWalk(last.depart)).code;
  assert.equal(travel(startTrip(), key), null);
  assert.equal(travel({ ...s, stamina: 8 }, key), null);
  assert.equal(travel({ ...s, time: 2 * day + 601 }, key), null);
  const walked = travel(s, key);
  assert.deepEqual([walked.at, walked.money, walked.stamina, walked.time],
    [trip.at, trip.money, trip.stamina, trip.time]);
  assert.equal(walked.log.at(-1).walk.shots.length, 4);
  book.push(walked);
  const restored = readTicket(tripCode({ book, cursor: book.length - 2 }));
  assert.deepEqual(restored.book.at(-1), walked);
  const race = readTicket(raceCode(walked, 'time'));
  assert.deepEqual(race.opponent.finish, walked);
  assert.equal(travel(s, key + 'p'), null);
  assert.equal(travel(s, 'walk-O'), null);
});

test('bad departures, repeated shots, impossible jumps and unfinished walks cannot claim an album', () => {
  for (const t of [0, 300, 365, 610, -1080, 4680, '480', null]) assert.equal(startWalk(t), null);
  for (const code of [null, 'p', 'Bpp', 'OO', 'BEHO', 'DF', 'O', [], 'w'.repeat(11), 'CFILNOX']) {
    assert.equal(walkReceipt(480, code), null);
  }
});
