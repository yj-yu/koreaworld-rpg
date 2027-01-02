// The day of the mountain temples: hours, order and number of strokes against their sources, and what the calendar brings.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { clock, gateAt, nextOf, partAt, timetable } from '../public/temples/day.js';
import { kimchiDay, lanternsHang, leafy, retreat, snowy, toBirthday } from '../public/temples/season.js';
import { BELL_GAP, BELLS, createPlayer, roundStrokes, sequence } from '../public/temples/strokes.js';

const { places } = JSON.parse(fs.readFileSync(new URL('../public/data/country/temples.json', import.meta.url)));
const temple = id => places.find(p => p.id === id);
const at = s => Date.parse(s + '+09:00');

// ---- hours
for (const p of places) {
  const table = timetable(p.day);
  assert(table.length >= 10, `${p.name}: ${table.map(q => q.id)}`);
  for (const [i, q] of table.entries()) assert(q.to > q.from && (!i || q.from >= table[i - 1].from), `${p.name}: ${q.id}`);
  const ids = table.map(q => q.id);
  for (const [a, b] of [['round', 'dawnSet'], ['dawnSet', 'dawn'], ['dawn', 'breakfast'], ['late', 'lunch'], ['supper', 'eveningSet'], ['eveningSet', 'evening'], ['evening', 'night']]) assert(ids.indexOf(a) < ids.indexOf(b) && ids.includes(a), `${p.name}: ${a} before ${b}`);
  assert(p.day.round <= 4, `${p.name}: the round is before or at four`);
  assert.equal(partAt(table, 23).id, 'night');
  assert.equal(partAt(table, 1).id, 'night');
}
assert.equal(temple('unmunsa').day.round, 4);
assert.equal(temple('songgwangsa').day.breakfast, 5);
assert.equal(clock(partAt(timetable(temple('hwaeomsa').day), 17.8).from), '17:45');
assert.equal(clock(temple('woljeongsa').day.dawn), '4:20');
assert.equal(partAt(timetable(temple('magoksa').day), 18.6).id, 'evening');
assert.equal(nextOf(timetable(temple('magoksa').day), 20, ['round', 'eveningSet']).id, 'round', 'after the last one comes the first of tomorrow');

const haeinsa = temple('haeinsa');
assert.equal(gateAt(haeinsa, 17.5, false), 'open');
assert.equal(gateAt(haeinsa, 17.5, true), 'closed', 'an hour earlier in winter');
assert.equal(gateAt(temple('jikjisa'), 22, true), 'quiet', 'no hours are published: nothing is claimed');

// ---- the four instruments
const names = (id, which) => sequence(which, temple(id).order[which]).parts.map(p => p.what).join(' ');
assert.equal(names('haeinsa', 'dawn'), 'drum bell fish cloud');
assert.equal(names('songgwangsa', 'evening'), 'drum bell fish cloud');
assert.equal(names('hwaeomsa', 'dawn'), 'drum fish cloud bell');
assert.equal(names('tongdosa', 'dawn'), 'cloud fish drum bell');
assert.equal(names('buseoksa', 'evening'), 'drum fish cloud bell');
assert.equal(names('jikjisa', 'evening'), 'drum cloud fish bell');
assert.deepEqual(BELLS, { dawn: 28, evening: 33 });
for (const which of ['dawn', 'evening']) {
  const { strokes, parts, seconds } = sequence(which, 'drum fish cloud bell');
  const of = what => strokes.filter(s => s.what === what);
  assert.equal(of('bell').length, BELLS[which]);
  for (const [i, s] of strokes.entries()) assert(!i || s.t > strokes[i - 1].t);
  of('bell').forEach((s, i, all) => assert(!i || Math.abs(s.t - all[i - 1].t - BELL_GAP) < 1e-6));
  assert(seconds > strokes.at(-1).t && parts.length === 4);
  const first = of('drum').slice(0, 26);
  assert.equal(first[0].gain < first[25].gain, which === 'dawn', 'the drum swells at dawn and sinks in the evening');
  assert.equal(of('fish').length, which === 'dawn' ? 54 : 18);
}
const wood = roundStrokes(60);
const peaks = wood.filter((s, i) => i && i + 1 < wood.length && s.gain === 1);
assert.equal(peaks.length, 3, 'three times up and down');
assert(wood.at(-1).t < 60);

const heard = [];
const player = createPlayer([{ t: 0 }, { t: 1 }, { t: 2 }, { t: 9 }], s => heard.push(s.t));
for (const t of [0, .5, 2.5, 3]) player.step(t);
assert.deepEqual(heard, [0, 2], 'after a jump only the last stroke is heard');
assert.equal(player.left, 1);

// ---- the calendar: 24 May 2026, 13 May 2027 are the birthdays
assert.equal(toBirthday(at('2026-05-24T06:00')), 0);
assert.equal(toBirthday(at('2027-05-12T23:59')), 1);
assert(lanternsHang(at('2026-05-01T12:00')) && !lanternsHang(at('2026-04-10T12:00')) && !lanternsHang(at('2026-06-10T12:00')) && !lanternsHang(at('2050-05-24T12:00')));
assert.equal(retreat(at('2026-06-20T12:00')), 'summer');
assert.equal(retreat(at('2026-12-29T12:00')), 'winter');
assert.equal(retreat(at('2026-10-10T12:00')), '');
assert.equal(kimchiDay(temple('songgwangsa'), at('2026-12-04T09:00')), 1);
assert.equal(kimchiDay(temple('songgwangsa'), at('2026-12-08T09:00')), 0);
const ipdong = [5, 6, 7, 8, 9].map(d => kimchiDay(temple('woljeongsa'), at(`2026-11-0${d}T09:00`)));
assert.deepEqual(ipdong, [1, 2, 3, 0, 0], 'Ipdong is 7 November 2026');
const year = Array.from({ length: 365 }, (_, i) => kimchiDay(temple('jikjisa'), at('2026-01-01T09:00') + i * 864e5));
assert.deepEqual(year.filter(Boolean), [1, 2, 3], 'once a year, three days in a row');
const third = at('2026-01-01T09:00') + year.indexOf(3) * 864e5;
assert(retreat(third) === '' && retreat(third + 4 * 864e5) === 'winter');
assert(snowy({ mode: 'snow' }) && snowy({ mode: 'clear', snowCover: 1 }) && !snowy({ mode: 'clear', snowCover: 0 }) && !snowy(undefined));
assert(leafy(at('2026-11-01T09:00')) && !leafy(at('2026-07-01T09:00')));
console.log(`temples day: ${places.length} temples, orders, strokes and calendar [OK]`);
