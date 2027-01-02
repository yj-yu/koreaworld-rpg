// The live part without a browser: the clock that lets the instruments finish, monks on their ways and in time, who sweeps when, how many visitors.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { timetable } from '../public/temples/day.js';
import { AWAIT, createClock } from '../public/temples/live/clock.js';
import { crewOf, send, wanted } from '../public/temples/live/crew.js';
import { folkCount } from '../public/temples/live/folk.js';
import { measure } from '../public/temples/live/walker.js';
import { boardLines, greeting } from '../public/temples/words.js';
import { createPlaces } from '../public/temples/places.js';
import { momentOf } from '../public/temples/state.js';

const read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
const places = createPlaces(read('public/data/country/temples.json'));
for (const p of places.all) { places.near(p.x, p.z, 1); p.table = timetable(p.day); }
const temple = id => places.all.find(p => p.id === id);
const moment = (text, weather) => { const ms = Date.parse(text + '+09:00'); return momentOf(ms, 300, (ms + 324e5) % 864e5 / 36e5, weather, 5); };

// ---- the evening at the quick clock, 90 s an hour: every stroke is played though the service would have begun, then the service
const FRAME = .1;
function evening(place, secondsAnHour, from = 17) {
  const clock = createClock(place.table, place.order);
  const seen = [];
  let hour = from;
  let set = null;
  for (let s = 0; s < 6.9 * secondsAnHour; s += FRAME) {
    clock.step(FRAME, hour);
    if (clock.id !== seen.at(-1)?.id) seen.push({ id: clock.id, s, hour });
    set ||= clock.set;
    hour += FRAME / secondsAnHour;
  }
  return { seen, set };
}
const quick = evening(temple('magoksa'), 90);
const ids = quick.seen.map(q => q.id);
const i = ids.indexOf('eveningSet');
assert(i >= 0 && quick.seen[i + 1].s - quick.seen[i].s >= quick.set.seconds + AWAIT - .2, 'the set is played to its end');
assert.equal(ids[i + 1], 'evening', 'and the service follows it');
const real = evening(temple('hwaeomsa'), 3600, 17.6);
const k = real.seen.findIndex(q => q.id === 'eveningSet');
assert.equal(real.seen[k + 1].id, 'evening');
assert(Math.abs(real.seen[k].hour - 17.75) < .01 && Math.abs(real.seen[k + 1].hour - 18) < .02, `at the clock of Korea the hours are kept: ${JSON.stringify(real.seen)}`);
const calm = real.set.strokes.filter(q => q.what === 'bell');
assert(calm[1].t - calm[0].t > quick.set.strokes.filter(q => q.what === 'bell').reduce((a, q, j, all) => (j === 1 ? q.t - all[0].t : a), 0), 'and the bell has more time');

// a leap of the clock does not start a set from the beginning, and ends one that is played
const leap = createClock(temple('jikjisa').table, temple('jikjisa').order);
leap.step(FRAME, 17.8);
assert.equal(leap.id, 'eveningSet');
assert(leap.seconds > 10);
leap.step(FRAME, 23);
assert.equal(leap.id, 'night');
leap.step(FRAME, 3.05);
assert.equal(leap.id, 'round');

// ---- the file is in the hall when the last stroke has rung, and goes back after the service
for (const place of places.all) {
  const groups = crewOf(place, { low: false, kimchi: false, snow: false });
  const file = groups.find(g => g.what === 'file');
  const t = moment('2026-10-20T18:00');
  const clock = createClock(place.table, place.order);
  let hour = place.table.find(p => p.id === 'eveningSet').from - .05;
  let arrived = true;
  let most = 0;
  for (let s = 0; s < 900 && clock.id !== 'evening'; s += FRAME) {
    clock.step(FRAME, hour);
    hour += FRAME / 400;
    send(groups, clock, t, { wet: false, kimchi: false, arrived });
    arrived = false;
    for (const g of groups) for (const w of g.walkers) w.move(FRAME);
    most = Math.max(most, file.walkers.filter(w => w.seen).length);
  }
  assert.equal(clock.id, 'evening', place.name);
  assert(most >= 4, `${place.name}: ${most} in file at once`);
  assert(file.walkers.every(w => w.s > file.route.length - 14), `${place.name}: late for the service, ${file.walkers.map(w => Math.round(file.route.length - w.s))} m to go`);
}
// they keep their distance on the way back as well
{
  const g = crewOf(temple('unmunsa'), { low: false, kimchi: false, snow: false }).find(q => q.what === 'file');
  for (const w of g.walkers) { w.send(1, true); w.move(FRAME); assert(!w.seen, 'inside'); w.send(0); }
  for (let s = 0; s < 30; s += FRAME) for (const w of g.walkers) w.move(FRAME);
  g.walkers.forEach((w, j, all) => { if (j) assert(Math.abs(Math.abs(w.s - all[j - 1].s) - 1.35) < .2, `${w.s} ${all[j - 1].s}`); });
}

// those at the kimchi stand side by side at their tubs
{
  const g = crewOf(temple('woljeongsa'), { low: false, kimchi: true, snow: false }).find(q => q.what === 'kitchen');
  for (const w of g.walkers) { w.send(1); for (let s = 0; s < 60; s += FRAME) { w.move(FRAME); w.turn(FRAME); } assert(w.there && w.seen); }
  for (const a of g.walkers) for (const b of g.walkers) if (a !== b) assert(Math.hypot(a.x - b.x, a.z - b.z) > 1.1);
  const k = temple('woljeongsa').pieces.find(q => q.role === 'kitchen');
  for (const w of g.walkers) assert(Math.sin(w.face) * (k.x - w.x) + Math.cos(w.face) * (k.z - w.z) > .5, 'they look at their work');
}

// somebody who is there already when the player comes stands at the end of the way, not in the wall where it begins
for (const g of crewOf(temple('magoksa'), { low: false, kimchi: true, snow: false })) {
  if (g.what === 'round') continue;
  for (const w of g.walkers) {
    w.send(1, true);
    const end = g.route.at(g.route.length, {});
    assert(Math.hypot(w.x - end.x, w.z - end.z) < 2.5, `${g.what} ${w.x - end.x} ${w.z - end.z}`);
  }
}

// ---- who works when
const groups = crewOf(temple('songgwangsa'), { low: false, kimchi: true, snow: true });
assert.equal(groups.find(g => g.what === 'bell').walkers.length, 4, 'four or five follow each other at the drum');
const sweeper = groups.find(g => g.what === 'sweep');
const now = id => ({ id, seconds: 0, set: null });
const fine = moment('2026-10-20T07:00');
assert(wanted(sweeper, now('clean'), fine, false, false) && !wanted(sweeper, now('clean'), fine, true, false) && !wanted(sweeper, now('lunch'), fine, false, false));
assert(wanted(sweeper, now(undefined), moment('2026-01-20T06:40', { mode: 'snow' }), false, false), 'snow is cleared as soon as it lies');
const kitchen = groups.find(g => g.what === 'kitchen');
assert(wanted(kitchen, now(undefined), moment('2026-12-04T09:00'), false, true) && !wanted(kitchen, now('night'), moment('2026-12-04T22:00'), false, true));
assert(!crewOf(temple('jikjisa'), { low: true, kimchi: false, snow: false }).some(g => g.what === 'bell'), 'no pavilion is known: nobody is sent to one');

// ---- visitors
const p = temple('haeinsa');
const count = (text, o) => folkCount(p, moment(text), { off: false, ...o });
assert.equal(count('2026-07-01T19:00').visitors, 0, 'closed at six');
assert(count('2026-10-24T13:00', { off: true }).visitors > count('2026-01-20T13:00').visitors);
assert(count('2026-05-24T13:00', { off: true, low: true }).visitors <= 5);
assert.equal(count('2026-10-24T02:00').guests, 0);

// ---- words, all with their English
const en = read('public/i18n/en.json');
const texts = new Set();
for (const place of places.all) for (const day of ['2026-05-10T10:00', '2026-05-24T10:00', '2026-07-10T22:00', '2026-11-06T10:00', '2026-12-04T03:10', '2026-12-29T18:20']) {
  const t = moment(day);
  for (const [text, slots] of [...boardLines(place, t, s => s), ...[greeting(place, t)].filter(Boolean)]) {
    texts.add(text);
    for (const [, slot] of text.matchAll(/\{(\w+)\}/g)) assert(slots[slot] !== undefined, `${text} lacks ${slot}`);
  }
}
for (const text of texts) assert(en[text], `${text}: no English`);
assert(texts.size >= 7, [...texts].join('\n'));

const way = measure([[0, 0], [3, 0], [3, 4]]);
assert.equal(way.length, 7);
assert.deepEqual(way.at(5, {}), { x: 3, z: 2, yaw: 0 });
console.log(`temples live: ${places.all.length} temples, the file is in time, ${texts.size} lines [OK]`);
