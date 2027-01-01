// Opening of the observatories (public/skywatch): figures, hours, closing days, dusk and weather
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rests, shut, span } from '../public/skywatch/hours.js';
import { closed, sheltered } from '../public/skywatch/programme.js';
import { SKYWATCH } from '../public/skywatch/list.js';

const { sites } = JSON.parse(readFileSync(new URL('../public/data/skywatch/sites.json', import.meta.url), 'utf8'));
const { specs, meta } = JSON.parse(readFileSync(new URL('../public/data/landmarks-meta.json', import.meta.url), 'utf8'));
const known = new Set([...Object.values(meta), ...Object.values(specs || {})].map(m => m?.id));
const site = id => sites.find(s => s.id === 'astro-' + id);
const kst = s => Date.parse(s + '+09:00');

assert.deepEqual(SKYWATCH.map(r => r[0]), sites.map(s => 'sky-' + s.id.slice(6)));
sites.forEach((s, i) => {
  assert.deepEqual(SKYWATCH[i].slice(1, 3), [s.lat, s.lon], s.id);
  assert.ok(known.has(s.id), `${s.id} is a landmark of the game`);
  assert.ok(s.src.length && s.src.every(u => /^https:\/\//.test(u)), `${s.id}: sources`);
  assert.ok(s.domes.every(d => d.mm >= 200 && d.mm <= 1800 && ['reflector', 'refractor'].includes(d.type)), `${s.id}: telescope`);
  assert.equal(!!s.hours, s.use === 'public', s.id);
});

// Hours turn with the season
const yeongwol = site('yeongwol-byeolmaro');
assert.deepEqual(span(yeongwol, kst('2027-07-06T12:00')), [15, 23]);
assert.deepEqual(span(yeongwol, kst('2027-01-06T12:00')), [14, 22]);
assert.equal(shut(yeongwol, kst('2027-07-06T14:00')), 'early');
assert.equal(shut(yeongwol, kst('2027-07-06T22:30')), '');
assert.equal(shut(yeongwol, kst('2027-01-06T22:30')), 'late');
// Closing days
const rest = (id, day) => rests(site(id), kst(day + 'T12:00'));
assert.ok(rest('yeongwol-byeolmaro', '2027-01-11'), 'Monday');
assert.ok(rest('daejeon-citizen', '2027-01-01') && !rest('cheongyang-chilgapsan', '2027-01-01'), 'New Year');
assert.ok(rest('yeongwol-byeolmaro', '2027-05-14') && !rest('daejeon-citizen', '2027-05-14'), "the day after Buddha's birthday");
// Monday 4 October 2027 is a public holiday: open there, shut on Tuesday instead
assert.ok(!rest('jeungpyeong-jwagusan', '2027-10-04') && rest('jeungpyeong-jwagusan', '2027-10-05'));
assert.ok(!rest('gimhae', '2027-10-04') && !rest('gimhae', '2027-10-05'), 'Gimhae opens on such a Monday and does not rest instead');
assert.ok(rest('muju-bandibyeol', '2027-10-04'), 'Muju rests on every Monday');
// Seollal 2027 is Sunday 7 February: some rest on the day, some on all three
assert.ok(rest('muju-bandibyeol', '2027-02-07') && !rest('muju-bandibyeol', '2027-02-06') && rest('miryang-arirang', '2027-02-06'));
// Monday and Tuesday after it are holidays too: the day of rest moves on to Wednesday
assert.ok(rest('hwacheon-chokyungchul', '2027-02-10') && !rest('hwacheon-chokyungchul', '2027-02-09'));

// Domes: dusk, weather, use
const clear = { mode: 'clear', cloudO: 0, wet: 0, snow: 0 }, bohyeon = site('yeongcheon-bohyunsan'), songam = site('yangju-songam');
assert.equal(closed(yeongwol, kst('2027-01-06T17:20'), clear), 'day');
assert.equal(closed(yeongwol, kst('2027-01-06T19:00'), clear), '');
assert.equal(closed(yeongwol, kst('2027-07-06T19:00'), clear), 'day', 'the Sun is still up on a July evening');
assert.equal(closed(yeongwol, kst('2027-01-06T19:00'), { ...clear, mode: 'rain' }), 'rain');
assert.equal(closed(yeongwol, kst('2027-01-06T19:00'), { ...clear, cloudO: .6 }), 'cloud');
assert.equal(closed(yeongwol, kst('2027-01-11T19:00'), clear), 'rest');
assert.equal(closed(bohyeon, kst('2027-01-11T03:00'), clear), '', 'research goes on through a Monday night');
assert.equal(closed(bohyeon, kst('2027-01-11T08:30'), clear), 'day');
assert.equal(closed(songam, kst('2027-01-06T20:00'), clear), '');
assert.equal(closed(songam, kst('2027-01-06T23:00'), clear), 'late');
assert.equal(closed(songam, kst('2027-01-06T03:00'), clear), 'late');
assert.equal(sheltered(undefined), '');
console.log(`skywatch hours: ${sites.length} observatories, seasons, closing days, dusk and weather hold`);
