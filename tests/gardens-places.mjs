// The baked gardens and zoos against their lists and the map: every piece on free, dry ground off the paths and car parks, none on another, no tree of the game in a
// bed, named gardens where the map names them, enclosures inside the zoos, the files up to date, opening hours right.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bake, rows, withGlades } from '../scripts/bake-gardens.mjs';
import { clear } from '../scripts/lib/country/ground.mjs';
import { CLEARINGS, mapOf } from '../scripts/lib/gardens/ground.mjs';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { lcAt } from '../scripts/lib/korea-landcover.mjs';
import { momentOf } from '../public/retreats/calendar.js';
import { WORDS, clock, hoursLine, isOpen, shut } from '../public/gardens/calendar.js';
import { createPlaces, ROLES } from '../public/gardens/places.js';
import { HOUSES, THEMES } from '../public/gardens/plants/themes.js';
import { ANIMALS } from '../public/gardens/zoo/species.js';

const text = fs.readFileSync(new URL('../public/data/country/gardens.json', import.meta.url), 'utf8');
const file = JSON.parse(text);
const fresh = bake();
assert.deepEqual(file.places, JSON.parse(JSON.stringify(fresh.places)), 'run node scripts/bake-gardens.mjs');
const clearings = fs.readFileSync(new URL('../' + CLEARINGS, import.meta.url), 'utf8');
assert(clearings === withGlades(fresh.glades), 'run node scripts/bake-gardens.mjs');
assert.deepEqual(fresh.missing, [], 'every published garden and species of the lists found a place');
assert(text.length < 16000, 'the list stays small: it is read by everybody who leaves Seoul');

for (const [name, key, known] of [['gardens.csv', 'themes', n => THEMES[n] || HOUSES[n]], ['zoos.csv', 'animals', n => ANIMALS[n]]]) {
  const list = rows(name);
  assert.equal(new Set(list.map(r => r.name)).size, list.length);
  for (const r of list) {
    assert(+r.lat > 33 && +r.lat < 38.62 && +r.lon > 125.8 && +r.lon < 129.6 && r.source, r.name);
    for (const n of r[key].split(key === 'themes' ? '|' : ' ')) assert(known(n), `${r.name}: ${n}`);
    for (const w of r.closed.split(' ').filter(Boolean)) assert(WORDS.includes(w), `${r.name}: closed ${w}`);
  }
}

const glades = JSON.parse(clearings).circles.map(([lat, lon, r]) => [...toWorld(lat, lon), r]);
assert(fresh.known.length >= 24, `${fresh.known.length} gardens at the spot where the map names them`);

const places = createPlaces(file);
const everything = places.all.flatMap(p => (places.near(p.x, p.z, 1), p.pieces));
for (const [i, a] of everything.entries()) {
  const who = `${a.place.name}: ${a.role} ${a.n}`;
  assert(Math.hypot(a.x - a.place.x, a.z - a.place.z) + a.r <= a.place.wide + 1 && a.place.wide < 400, who);
  const map = mapOf(a.place.name);
  assert(map.fits(a.x, a.z, a.r - 1), `${who} on a path, in water or on a car park`);
  if (a.role === 'pen' && map.hasZoo) assert(map.inZoo(a.x, a.z, a.r - 1), `${who} outside the zoo`);
  assert(clear(a.x, a.z, a.r - 1), `${who} on a road or in a house`);
  assert(![3, 10, 13].includes(lcAt(a.x, a.z)), `${who} in water`);
  assert(a.r < 5 || glades.some(([x, z, r]) => Math.hypot(x - a.x, z - a.z) + a.r <= r + 1), `${who} among the trees of the game`);
  for (const b of everything.slice(i + 1)) assert(Math.hypot(a.x - b.x, a.z - b.z) > a.r + b.r - 1, `${who} on ${b.place.name} ${b.role} ${b.n}`);
}
assert.equal(ROLES.length, 5);

// roses of Jeonju: within a bed's width or two of their name on the map
const jeonju = places.all.find(p => p.name === '전주수목원');
const roses = jeonju.pieces.find(p => p.role === 'bed' && jeonju.themes[p.n] === '장미원');
const [rx, rz] = mapOf('전주수목원').named('장미원');
assert(Math.hypot(roses.x - rx, roses.z - rz) < 46);

// opening
const of = name => places.all.find(p => p.name === name);
const at = (day, hour = 12) => momentOf(Date.parse(day + 'T09:00+09:00'), { hour });
const closed = (name, day) => shut(of(name), at(day));
assert(closed('순천만국가정원', '2026-12-28') && !closed('순천만국가정원', '2026-12-21'), 'the last Monday of the month');
assert(closed('완도수목원', '2026-12-07') && !closed('완도수목원', '2026-12-14'), 'the first Monday');
assert(closed('국립수목원', '2026-12-27') && !closed('국립수목원', '2027-05-09'), 'Sundays in winter only');
assert(closed('국립세종수목원', '2027-01-01') && closed('국립세종수목원', '2026-12-28'));
// Liberation Day of 2027 is a Sunday, so Monday the 16th is a day off: Sejong shuts on Tuesday, Hanbat opens on Monday and does not make up for it
assert(!closed('국립세종수목원', '2027-08-16') && closed('국립세종수목원', '2027-08-17') && !closed('국립세종수목원', '2027-08-18'));
assert(!closed('한밭수목원', '2027-08-16') && !closed('한밭수목원', '2027-08-17'));
assert(closed('진양호동물원', '2026-12-29') && !closed('진양호동물원', '2026-12-28'), 'the zoo of Jinju rests on Tuesday');
assert.equal(hoursLine(of('국립세종수목원'), at('2026-12-29')), '09:00 ~ 17:00');
assert.equal(hoursLine(of('국립세종수목원'), at('2027-05-12')), '09:00 ~ 18:00');
assert.equal(hoursLine(of('한라수목원'), at('2026-12-29')), '상시 개방');
assert.equal(hoursLine(of('대전동물원'), at('2026-12-29')), '', 'the board does not say what no source says');
assert(isOpen(of('전주동물원'), at('2026-12-28', 17.5)) && !isOpen(of('전주동물원'), at('2026-12-28', 18)) && isOpen(of('전주동물원'), at('2027-06-01', 18.5)));
assert.equal(clock(8.5), '08:30');
console.log(`gardens places: ${places.all.length} places, ${everything.length} pieces on free ground [OK]`);
