// Caves outside Seoul: every fact names its source, the plan adds up to the published figures, gates stand on the map, and the days of rest follow their rules.
import assert from 'node:assert/strict';
import { checkFieldNotes } from './cave-notes.mjs';
import { checkFlights } from './cave-flight.mjs';
import { checkCrew } from './cave-crew.mjs';
import { checkAcoustics } from './cave-acoustics.mjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { PLACES } from '../public/caves/places.js';
import { asleep, hoursOn, restsOn, stateOf } from '../public/caves/rules.js';
import { SHAPES, airLine, boardLines, closedText, sightLines } from '../public/caves/text.js';
import { KINDS } from '../public/caves/known.js';
import { dateOf, dayNumber } from '../public/visit/east/when.js';
import { createGround } from '../scripts/lib/retreats/ground.mjs';

const read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
execFileSync(process.execPath, ['scripts/bake-caves.mjs', '--check'], { cwd: new URL('..', import.meta.url), stdio: 'pipe' });
const table = read('data/caves/caves.json'), baked = read('public/data/caves/caves.json'), en = read('public/i18n/en.json'), byId = id => baked.find(c => c.id === id);
const sum = (rows, k) => rows.reduce((a, r) => a + (r[k] || 0), 0);

assert.deepEqual(PLACES.map(p => p[0]), table.caves.map(c => c.id));
assert.equal(new Set(PLACES.map(p => p[0])).size, PLACES.length);
assert.deepEqual([...SHAPES].sort(), [...KINDS].sort(), 'every kind of formation has a shape and a text');
for (const c of table.caves) {
  assert(c.at.length >= 2 && c.at.every(a => table.sources[a]), `${c.id}: sources`);
  assert(c.est.length, `${c.id}: says what is estimated`);
  assert.equal(sum(c.parts, 'len'), c.open, `${c.id}: the parts add up to the open length`);
  if (c.steps) assert.equal(sum(c.parts, 'steps'), c.steps, `${c.id}: the published number of steps`);
  assert(!c.total || c.total >= c.open);
  c.sights.forEach((f, i) => assert(f.at > 0 && f.at < c.open && KINDS.includes(f.k) && (!i || f.at > c.sights[i - 1].at), `${c.id}: ${f.ko}`));
  for (const word of [c.ko, ...c.sights.map(f => f.ko)]) assert(en[word], `${word}: no English`);
}
const used = new Set(table.caves.flatMap(c => c.at));
for (const s of Object.keys(table.sources)) assert(used.has(s), `source ${s} is not used`);

// ---- figures of the sources that the plan has to keep
const part = (id, k) => byId(id).parts.filter(p => p.k === k), sight = (id, k) => byId(id).sights.find(f => f.k === k);
{
  const [upper, stairs, lower, hall] = byId('hwaam').parts;
  assert.deepEqual([upper.len, stairs.len, stairs.steps, stairs.dy, lower.len, hall.len], [515, 220, 365, -90, 676, 392]);
  assert(Math.abs(hall.len * hall.w - 2800) < 60, 'hall of 2,800 m2');
  assert.equal(sight('hwaam', 'flow').h, 28);
  assert.deepEqual(part('yongyeon', 'hall').map(p => [p.len, p.w, p.h])[1], [130, 50, 30]);
  assert.equal(part('yongyeon', 'hall').length, 4);
  assert.deepEqual(part('daegeum', 'lake').map(p => [p.len, p.w]), [[60, 30]]);
  assert.equal(part('gossi', 'hall').length, 4);
  assert.equal(part('ondal', 'hall').length, 6);
  assert.equal(part('seongnyu', 'lake').length, 3);
  assert.equal(sight('manjang', 'lavacolumn').h, 7.6);
  assert(byId('manjang').open - sight('manjang', 'lavacolumn').at <= 15, 'the lava column stands at the end of the open part');
  assert.deepEqual([sight('gwangmyeong', 'falls').h, sight('gwangmyeong', 'falls').w], [9, 8.5]);
}

// ---- gates: at the model of the entrance, or on free ground near the point of the map; a road leads there
const heroes = read('public/data/world-static.json').heroLandmarks, O = read('public/chunks/manifest.json').origin;
for (const c of table.caves) {
  const g = byId(c.id).gate, hero = heroes.find(h => h.id === c.gate.hero);
  const [x, z] = hero ? [(hero.lon - O.lon) * O.kx, -(hero.lat - O.lat) * O.kz] : c.gate.poi, d = Math.hypot(g.x - x, g.z - z);
  assert(d < (hero ? 560 : 60), `${c.id}: gate ${d | 0} m from its place`);
  assert(createGround(g.x, g.z).roads(g.x, g.z, 400).length, `${c.id}: no road`);
  if (!hero) assert(g.mouth, `${c.id}: no mouth`);
}

// ---- days of rest
const day = (y, m, d, h = 12) => ({ ...dateOf(dayNumber(y, m, d)), h });
const rests = (id, ...d) => restsOn(byId(id), day(...d));
assert(rests('hwanseon', 2026, 12, 18), 'the 18th, a Friday');
assert(!rests('hwanseon', 2026, 10, 18) && !rests('hwanseon', 2026, 10, 17) && rests('hwanseon', 2026, 10, 19), 'Sunday the 18th moves to Monday');
assert(rests('hwanseon', 2027, 2, 18));
assert(rests('yongyeon', 2026, 12, 28), 'a Monday');
assert(!rests('yongyeon', 2026, 5, 25) && rests('yongyeon', 2026, 5, 26), 'a holiday on Monday moves the rest to Tuesday');
assert(rests('hwaam', 2026, 12, 23), 'a Wednesday');
assert(!rests('hwaam', 2026, 12, 2) && rests('hwaam', 2026, 12, 3), 'market of Jeongseon on the 2nd');
assert(rests('gossi', 2026, 9, 25), 'Chuseok');
assert(rests('manjang', 2026, 12, 2) && !rests('manjang', 2026, 12, 9), 'first Wednesday of the month');
for (const id of ['cheongok', 'gosu', 'ondal', 'hyeopjae']) for (let n = 0; n < 40; n++) assert(!restsOn(byId(id), dateOf(dayNumber(2026, 9, 1) + n)), `${id} has no day of rest`);
for (const c of baked) for (let n = 0; n < 366; n++) assert(hoursOn(c, dateOf(dayNumber(2026, 1, 1) + n)), `${c.id}: no hours on day ${n}`);

// ---- hours
const state = (id, h, weather, ...d) => stateOf(byId(id), day(...(d.length ? d : [2026, 12, 29]), h), weather);
assert.deepEqual([9, 10, 15.9, 16].map(h => state('hwanseon', h)), ['early', 'open', 'open', 'shut']);
assert.deepEqual([12, 16.5, 18].map(h => state('gosu', h)), ['open', 'open', 'shut']);
assert.equal(state('gosu', 17.2), 'late');
assert.equal(state('hwaam', 16.1), 'late');
assert.equal(state('cheongok', 19.1, {}, 2026, 7, 30), 'late');
assert.equal(state('baengnyong', 14.5, {}, 2027, 2, 9), 'shut');
assert.equal(state('baengnyong', 14.5, {}, 2027, 2, 11), 'open', 'summer hours from 11 February');
assert.equal(state('daegeum', 12, { storm: true }), 'flood');
assert(asleep(byId('manjang'), day(2026, 12, 29)) && !asleep(byId('manjang'), day(2026, 7, 1)) && !asleep(byId('hwanseon'), day(2026, 12, 29)));

// ---- words
const L = s => { assert(en[s], `${s}: no English`); return s; };
for (const c of baked) {
  for (const [text, slots] of [...boardLines(c, c.hours[0], L), ...c.sights.flatMap(f => sightLines(f, L)), airLine(c, 30), airLine(c, -5), airLine(c)].filter(Boolean)) {
    assert(en[text] || !/[가-힣]/.test(text), `${text}: no English`);
    for (const [, k] of text.matchAll(/\{(\w+)\}/g)) assert(slots[k] != null && slots[k] !== '', `${c.id}: ${text} lacks ${k}`);
  }
}
for (const s of ['rest', 'flood', 'early', 'late', 'shut']) assert(en[closedText(s, [101, 1231, 9, 18])[0]]);
checkFieldNotes(baked, en);
checkAcoustics(baked);
checkCrew(baked);
checkFlights(baked);
console.log(`caves: ${baked.length}, ${sum(baked, 'open')} m of trail`);
