import test from 'node:test';
import assert from 'node:assert/strict';
import { buskGuide } from '../public/journey/busk-guide.js';
import { buskerOn, songFor, songInfo } from '../public/journey/busk-core.js';
import { setPin, releasePin } from '../public/journey/map-pins.js';
import { programme, shortest, hunt, itinerary, search, metres } from '../public/god/introductions/band-route.js';

const day = '2026-12-31';
const now = Date.parse(day + 'T20:00:00+09:00');
const tomorrow = now + 4 * 3600000;
const origin = { x: 0, z: 0 };
function fixture() {
  const previous = { label: 'Home' };
  const game = { st: { pos: origin }, map: { dest: previous }, hour: 19 };
  const cities = [{ id: 'a', name: 'Valley' }, { id: 'b', name: 'Beach' }];
  const core = { cities, cityAt: (x, z) => z === 999 ? null : cities[Number(x < 0)] };
  const points = Array.from({ length: 48 }, (_, i) => ({ name: 'Cafe ' + i, x: i + 1, z: i * 2 }));
  const sites = city => [...points, { name: 'Closed', x: 1, z: 999 }]
    .map(p => ({ ...p, x: city.id === 'a' ? p.x : -p.x }));
  const busk = { saved: { cities: { a: { title: 'First' } } } };
  const guide = buskGuide(core, sites, game, busk, () => game.hour, () => game.wet, () => game.off);
  const read = () => programme(guide.read(now));
  return { game, guide, read, previous };
}

test('venue guide uses the daily host draw, not yesterday’s stamp or a neighbouring city', () => {
  const { game, read } = fixture();
  const book = read();
  assert.equal(book.status, 'live');
  assert.ok(book.stops.length > 16);
  assert.equal(book.lookup.size, book.stops.length);
  for (const s of book.stops) {
    assert.ok(buskerOn(s, day));
    assert.notEqual(s.z, 999);
    const seed = s.name + '|' + day;
    const { notes, ...meta } = songFor(seed);
    assert.deepEqual(songInfo(seed), meta);
    assert.equal(meta.title, s.title);
    assert.equal(meta.secs, s.secs);
  }
  game.wet = true;
  assert.equal(read().status, 'wet');
  game.hour = 22;
  assert.equal(read().status, 'later');
  game.off = true;
  assert.equal(read().status, 'disabled');
  game.st.pos = null;
  assert.equal(read().origin, null);
});

test('matching a title is not enough to advance a pin, even for venues with the same name', () => {
  const { game, read, guide, previous } = fixture();
  const { stops } = read();
  const [one, other, second] = stops;
  assert.equal(one.name, other.name);
  assert.notEqual(one.city, other.city);
  const ids = [one.id, second.id];
  assert.equal(guide.start(day, ids, now), true);
  ids.reverse();
  assert.equal(game.map.dest.x, one.x);
  guide.poll(day, { site: other, city: other.city });
  assert.equal(game.map.dest.x, one.x);
  assert.deepEqual(read().route, [one.id, second.id]);
  guide.poll(day, { site: one, city: one.city });
  assert.equal(game.map.dest.x, second.x);
  assert.deepEqual(read().route, [second.id]);
  guide.poll(day, { site: second, city: second.city });
  assert.equal(game.map.dest, previous);
  assert.equal(read().stops.filter(s => s.heard).length, 3);
  assert.deepEqual(read().route, []);
});

test('midnight, stale forms, phone changes and competing map tasks release only our own marker', () => {
  const { game, read, guide, previous } = fixture();
  const ids = read().stops.slice(0, 9).map(s => s.id);
  const first = ids.slice(0, 2);
  guide.start(day, first, now);
  const pin = game.map.dest;
  for (const bad of [[], null, ids, [ids[0], ids[0]], ['unknown']]) {
    assert.equal(guide.start(day, bad, now), false);
    assert.equal(game.map.dest, pin);
  }
  const next = setPin(game.map, null, { label: 'Errand' });
  guide.poll(day, null);
  assert.equal(game.map.dest, next.marker);
  assert.deepEqual(read().route, []);
  releasePin(next);
  assert.equal(game.map.dest, previous);
  game.map.phoneGoal = previous;
  guide.start(day, first, now);
  game.map.phoneGoal = null;
  guide.stop();
  assert.equal(game.map.dest, null);
  guide.start(day, first, now);
  const waypoint = { label: 'Train' };
  game.map.dest = waypoint;
  guide.stop();
  assert.equal(game.map.dest, waypoint);
  guide.start(day, first, now);
  const site = read().lookup.get(first[0]);
  guide.poll(day, { site, city: site.city });
  assert.equal(read().collected.size, 1);
  assert.equal(guide.start(day, first, tomorrow), false);
  assert.equal(game.map.dest, waypoint);
  const fresh = guide.read(tomorrow);
  assert.equal(fresh.day, '2027-01-01');
  assert.ok(fresh.shows.every(s => !s.heard));
  assert.ok(fresh.shows.some(s => s.stamped));
  assert.deepEqual(fresh.route, []);
});

test('search, stamp and song filters compose, and an encore is counted only once', () => {
  const { guide, read } = fixture();
  const first = read().stops[0];
  guide.poll(day, { site: first, city: first.city });
  guide.poll(day, { site: first, city: first.city });
  const book = read();
  const label = s => s.district + ' / ' + s.name;
  const missing = search(book, 'bEA ch', 'cities', -1, label);
  assert.ok(missing.length);
  assert.ok(missing.every(s => s.city === 'b'));
  assert.equal(search(book, '', 'titles', first.song, label).length, 0);
  assert.equal(search(book, first.name, 'visits', -1, label).length, 1);
  const picks = hunt(book, missing);
  assert.equal(picks.length, new Set(missing.map(s => s.song)).size - 1);
  assert.ok(picks.every(s => missing.includes(s) && s.song !== first.song));
});

function exhaustive(from, stops, key) {
  if (!stops.length) return 0;
  return Math.min(...stops.map(s => metres(from, s) +
    exhaustive(s, stops.filter(v => key(s) !== key(v)), key)));
}

test('shortest song tours and manual orders agree with enumeration, including ties and distant outliers', () => {
  for (let seed = 0; seed < 18; seed++) {
    const points = Array.from({ length: 7 }, (_, i) => ({
      id: i, song: i % 4, x: (seed * (i + 1)) % 13, z: i === 6 ? 1500 : (seed + 2 * i) % 5, secs: 32,
    }));
    for (const key of [s => s.id, s => s.song]) {
      const tour = shortest(origin, points, key);
      assert.deepEqual(new Set(tour.map(key)), new Set(points.map(key)));
      const result = itinerary(origin, tour);
      assert.equal(result.duration, tour.length * 32);
      assert.ok(Math.abs(result.distance - exhaustive(origin, points, key)) < 1e-8);
    }
  }
  assert.deepEqual(shortest(origin, []), []);
  assert.throws(() => shortest(origin, fixture().read().stops), RangeError);
});
