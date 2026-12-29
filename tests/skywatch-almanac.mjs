// The sky at the eyepiece (public/skywatch): Moon, Saturn and Jupiter against a full ephemeris, agreement with the sky of the game, catalogue, what can be seen.
// Reference values: astronomy-engine 2.1 (MIT, tested against NOVAS and JPL Horizons), computed once with the npm package.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RAD, angleTo, dot, lowered, momentOf, moonAt, place, vector } from '../public/skywatch/almanac.js';
import { discOf, jupiterMoons } from '../public/skywatch/planets.js';
import { BRIGHT, SHOWPIECES } from '../public/skywatch/catalog.js';
import { darkness, field, stands } from '../public/skywatch/seeing.js';
import { sights, turnOf } from '../public/skywatch/programme.js';
import { planetsAt } from '../public/lib/star-sky.js';
import { moonFraction, moonPosition, nightMoon } from '../src/sun-pos.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(((a - b + 540) % 360) - 180) <= tol, `${what}: ${a} instead of ${b}`);
const apart = (a, b) => Math.acos(Math.min(1, dot(a, b))) / RAD;
const planet = (at, name) => planetsAt(at).find(p => p.name === name);
const HOUSE = [37.19831, 128.486707]; // Yeongwol

// moment, Moon: right ascension, declination, km, lit part, bright limb, axis, libration in longitude and latitude, height and azimuth at Yeongwol;
// Saturn: distance, tilt of the rings; Jupiter: distance
const TRUE = [
  ['2026-12-28T12:00Z', 159.22, 7.14, 371223, .741, 112.7, 20.4, 6.8, 1.9, -15, 69.4, 9.331, -6.3, 4.648],
  ['2027-02-20T12:00Z', 147.22, 12.77, 362175, .997, 285.9, 18, 2.3, .6, 39.6, 106.3, 10.12, -8.2, 4.377],
  ['2027-07-10T12:30Z', 191.85, -10.18, 379693, .473, 293.3, 22.3, 7.1, 6.1, 20.9, 237.1, 9.456, -14.3, 6.141],
  ['2028-01-05T10:00Z', 15.09, 11.99, 395312, .535, 247.7, 337.7, -6.5, -6.6, 63.4, 197.8, 9.135, -11.8, 5.052],
  ['2029-10-14T13:00Z', 293.85, -19.5, 382062, .509, 260.8, 352.1, 7.5, -2.7, 13.5, 231, 8.281, -22.6, 6.402],
  ['2030-06-08T14:00Z', 160.32, 2.62, 383616, .441, 292.7, 21.9, -7.4, 6.8, 12.4, 263, 10.06, -24.6, 4.474],
];
for (const [when, ra, dec, km, frac, limb, axis, lon, lat, alt, az, saturn, tilt, jupiter] of TRUE) {
  const t = Date.parse(when), m = moonAt(t), p = place(m.v, t, ...HOUSE);
  assert.ok(apart(m.v, vector(ra, dec)) < .4, `${when}: Moon ${apart(m.v, vector(ra, dec))} degrees off`);
  assert.ok(Math.abs(m.dist / km - 1) < .004, `${when}: distance ${m.dist}`);
  assert.ok(Math.abs(m.frac - frac) < .004, `${when}: lit part ${m.frac}`);
  if (frac < .95) near(m.limb, limb, .5, when + ' bright limb');
  near(m.axis, axis, .3, when + ' axis');
  near(m.seenLon, lon, .4, when + ' libration in longitude');
  near(m.seenLat, lat, .4, when + ' libration in latitude');
  assert.ok(Math.abs(lowered(p.alt, m.dist) - alt) < .5, `${when}: height ${lowered(p.alt, m.dist)}`);
  near(p.az, az, .8, when + ' azimuth');
  const s = planet(t, '토성');
  assert.ok(Math.abs(s.dist - saturn) < .015 && Math.abs(planet(t, '목성').dist - jupiter) < .01, `${when}: distances`);
  assert.ok(Math.abs(discOf(s).tilt - tilt) < .2, `${when}: rings ${discOf(s).tilt}`);
  // the Moon that the sky of the game draws (src/sun-pos.js) hangs in the same place with the same light
  const g = moonPosition(new Date(t), ...HOUSE);
  assert.ok(Math.abs(g.alt - p.alt) < 2 && Math.abs(moonFraction(new Date(t)) - m.frac) < .02, `${when}: not the Moon outside`);
}
// Jupiter's moons on 20 February 2027, 21 h: x to the west, y to the north in radii of the planet
const TRUE_MOONS = [[-4.13, .03], [-6.55, .11], [10.87, .07], [26.19, -.12]];
jupiterMoons(Date.parse('2027-02-20T12:00Z')).forEach((q, i) => {
  assert.ok(Math.hypot(q.x - TRUE_MOONS[i][0], q.y - TRUE_MOONS[i][1]) < .2, `${q.name} ${q.x} ${q.y}`);
});
// at opposition Jupiter is some 45 seconds wide and flattened
const big = discOf(planet(Date.parse('2027-02-20T12:00Z'), '목성'));
assert.ok(big.a * 2 > 44 && big.a * 2 < 46 && big.b / big.a < .94, `Jupiter ${big.a * 2}`);
// the crescent of Venus turns to the Sun: lit part and distance go together
const venus = [0, 40, 80, 120].map(d => planet(Date.parse('2027-01-05T12:00Z') + d * 864e5, '금성')).map(p => [p.dist, discOf(p).lit]);
assert.ok(venus.every((v, i) => !i || v[0] > venus[i - 1][0] && v[1] > venus[i - 1][1]), 'Venus grows fuller as it leaves us');

// The clock of the game and that of its sky agree, before and after midnight
for (const now of [Date.parse('2026-12-28T03:00Z'), Date.parse('2026-12-27T17:00Z')]) {
  for (const h of [2.5, 19, 23.9]) assert.equal(Math.round(momentOf(now, h) / 1000), Math.round(nightMoon(...HOUSE, now, h).at / 1000), `${now} ${h}`);
}
// The bright stars are those of the sky outside
const { s: stars } = JSON.parse(readFileSync(new URL('../public/data/stars-bsc5.json', import.meta.url), 'utf8'));
for (const o of [...BRIGHT, SHOWPIECES.find(p => p.kind === 'double')]) {
  let best = 9;
  for (let i = 0; i < stars.length; i += 4) if (stars[i + 2] < 3.3) best = Math.min(best, apart(o.v, vector(stars[i], stars[i + 1])));
  assert.ok(best < .06, `${o.name}: no bright star within ${best} degrees`);
}
assert.equal(new Set([...SHOWPIECES, ...BRIGHT].map(o => o.id)).size, SHOWPIECES.length + BRIGHT.length);
near(angleTo(vector(10, 0), vector(11, 0)), 90, .01, 'east is at 90 degrees');

// Light of the towns, Moon and aperture decide what is seen
const andromeda = SHOWPIECES.find(o => o.id === 'M31'), cluster = SHOWPIECES.find(o => o.id === 'M13');
const dark = darkness(...HOUSE, null, -40), town = darkness(36.35, 127.38, null, -40), full = darkness(...HOUSE, { up: true, alt: 60, frac: 1 }, -40);
assert.ok(stands(andromeda, dark, 800, 60) > 0 && stands(andromeda, town, 254, 60) < 0, 'the galaxy drowns in the light of Daejeon');
assert.ok(stands(andromeda, full, 800, 60) < stands(andromeda, dark, 800, 60) - 1, 'the full Moon washes it out');
assert.ok(stands(cluster, town, 600, 60) > stands(cluster, town, 254, 60), 'a larger mirror shows more stars');
assert.ok(field(2, 1000).power === 400 && field(110, 800).power < 120, 'powers');

// A night in Yeongwol: everything offered is up, and all players find the same thing at the telescope
const yeongwol = { lat: HOUSE[0], lon: HOUSE[1] }, t = Date.parse('2026-12-29T11:30Z'), night = sights(yeongwol, 800, t).list;
assert.equal(night[0].id, '토성');
assert.ok(night.some(o => o.id === 'M42') && !night.some(o => o.id === 'moon' || o.id === 'M13'), 'Orion is up, the Moon and Hercules are not');
assert.ok(night.every(o => o.alt >= 15));
assert.equal(turnOf(night, t).id, turnOf(sights(yeongwol, 800, t + 6e4).list, t + 6e4).id);
console.log('skywatch almanac: Moon, planets, stars and seeing agree with the ephemeris');
