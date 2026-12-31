// The sky at the eyepiece (public/skywatch): Moon, Saturn and Jupiter against a full ephemeris, agreement with the sky of the game, catalogue, what can be seen.
// Reference values: astronomy-engine 2.1 (MIT, tested against NOVAS and JPL Horizons), computed once with the npm package.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RAD, angleTo, dot, lowered, momentOf, moonAt, place, vector } from '../public/skywatch/almanac.js';
import { discOf, jupiterMoons } from '../public/skywatch/planets.js';
import { BRIGHT, CLUSTERS, SHOWPIECES } from '../public/skywatch/catalog.js';
import { darkness, field, stands } from '../public/skywatch/seeing.js';
import { lessons, powers, experiments } from '../public/skywatch/star-lessons.js';
import { about } from '../public/skywatch/text.js';
import { around, lookAt, picture } from '../public/skywatch/picture.js';
import { closed, sights, turnOf } from '../public/skywatch/programme.js';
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

// All seventeen comparisons at a public telescope during opening hours.
// The dates also check that the lower southern fields can be reached here.
{
  const { sites } = JSON.parse(readFileSync(new URL('../public/data/skywatch/sites.json', import.meta.url)));
  const house = sites.find(s => s.id === 'astro-yeongwol-byeolmaro');
  const dome = house.domes[0];
  const shown = new Set();
  for (const [day, hour, first, second] of [
    ['01-02', 20, 29, 39], ['01-02', 21, 52, 103], ['01-06', 20, 34, 45],
    ['01-07', 20, 36, 38], ['01-09', 21, 48, 50], ['01-24', 21, 46, 47],
    ['01-26', 21, 41, 93], ['03-20', 21, 3, 53], ['04-07', 22, 13, 92],
    ['05-11', 22, 10, 12], ['05-29', 22, 4, 80], ['06-02', 22, 56, 71],
    ['06-17', 22, 21, 23], ['06-19', 22, 11, 26], ['07-06', 21, 25, 28],
    ['07-21', 21, 6, 7], ['07-27', 21, 2, 15],
  ]) {
    const time = Date.parse(`2027-${day}T${hour}:00+09:00`);
    assert.equal(closed(house, time, {}), '', day);
    const night = sights(house, dome.mm, time);
    const ids = night.list.map(o => o.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual(ids.slice(3, 5), ['M' + first, 'M' + second], day);
    const automatic = Array.from({ length: 5 }, (_, i) => turnOf(night.list, time + i * 1200000).id);
    assert.equal(automatic[(automatic.indexOf('M' + first) + 1) % 5], 'M' + second);
    for (const target of night.list.slice(3, 5)) {
      assert.ok(target.alt >= 15 && stands(target, night.sky, dome.mm, target.alt) > 0);
      shown.add(target.id);
      // Exercise the game painter, including the bright stars under the lens.
      const job = picture(80, target, night, dome, time, stars);
      let result;
      do { result = job.next(); } while (!result.done);
      const { data, power } = result.value;
      assert.ok(power >= dome.mm / 7 && power <= 400);
      assert.equal(data.length, 80 * 80 * 4);
      assert.ok(data.some((v, i) => i % 4 === 0 && v > 90), target.id);
    }
  }
  assert.equal(CLUSTERS.length, 29);
  assert.ok(CLUSTERS.every(o => shown.has(o.id)));
  const all = [...BRIGHT, ...SHOWPIECES, ...CLUSTERS];
  assert.equal(new Set(all.map(o => o.id)).size, all.length);
  // At the same altitude in the same sky, a smaller aperture loses some
  // open and globular clusters. Pairing must not reinsert a missing field.
  const summer = Date.parse('2027-06-02T22:00+09:00');
  const small = sights(house, 200, summer);
  const large = sights(house, dome.mm, summer);
  assert.ok(large.list.some(o => o.id === 'M56'));
  assert.ok(!small.list.some(o => o.id === 'M56'));
  for (const o of small.list) if (o.kind === 'open' || o.kind === 'globular') {
    assert.ok(stands(o, small.sky, 200, o.alt) > 0);
  }
}

// Survey on the same BSC5 sky seen outside the dome. Verify catalogue
// isolation at both powers, even for fields away from the winter examples.
{
  const { sites } = JSON.parse(readFileSync(new URL('../public/data/skywatch/sites.json', import.meta.url)));
  const english = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
  const publicDomes = sites.filter(site => site.use === 'public').map(site => site.domes[0]);
  assert.equal(lessons.length, 45);
  assert.equal(new Set(lessons.map(o => o.id)).size, lessons.length);
  for (const o of lessons) {
    const dome = publicDomes.find(d => powers(o, d.mm));
    assert.ok(dome, o.id);
    const [wide, close] = powers(o, dome.mm).map(size => field(size, dome.mm));
    assert.ok(wide.power * 1.3 <= close.power);
    for (const view of [wide, close]) {
      const pair = around(stars, o.v, view.minutes).sort((a, b) => a.mag - b.mag);
      assert.equal(pair.length, 2, o.id);
      assert.deepEqual(pair.map(s => s.mag), [o.mag, o.other]);
      assert.deepEqual(pair.map(s => s.k).sort(), [o.heat, o.heat2].sort());
      for (const star of pair) near(star.far, o.gap * 30, .001, o.id);
    }
  }

  // At both a large and a small telescope, try the observation and use
  // the following target to check it. Exercise both colour answers.
  const keys = new Set();
  for (const [id, day, hour] of [['yeongwol-byeolmaro', 2, 19], ['daejeon-citizen', 20, 21]]) {
    const house = sites.find(s => s.id === 'astro-' + id);
    const dome = house.domes[0], time = Date.UTC(2027, 0, day, hour - 9);
    assert.equal(closed(house, time, {}), '');
    const night = sights(house, dome.mm, time);
    const tasks = night.list.filter(o => o.kind === 'field');
    assert.deepEqual(tasks, night.list.slice(5, 11));
    assert.equal(new Set(tasks.map(o => o.exercise)).size, 3);
    for (let i = 0; i < tasks.length; i += 2) {
      const prompt = tasks[i], reveal = tasks[i + 1];
      assert.equal(prompt.answer, false);
      assert.equal(reveal.answer, true);
      assert.notEqual(prompt.id, reveal.id);
      assert.deepEqual(prompt.v, reveal.v);
      assert.ok(lookAt(prompt, dome.mm).power < lookAt(reveal, dome.mm).power);
      for (const target of [prompt, reveal]) {
        const [key, slots] = about(target, dome, night, s => s)[1];
        keys.add(key);
        assert.ok(english[key], key);
        for (const line of [key, english[key]]) {
          const names = [...line.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();
          assert.deepEqual(names, Object.keys(slots).sort());
        }
        const job = picture(160, target, night, dome, time, stars);
        let step;
        do { step = job.next(); } while (!step.done);
        // Bright pixels on opposite sides of the pointing, even for the
        // closest pair. The image is rotated and flipped by the telescope.
        const { data } = step.value;
        const halves = [0, 0];
        const a = around(stars, target.v, step.value.minutes)[0];
        const angle = target.zenith * RAD;
        const dx = a.e * Math.cos(angle) - a.n * Math.sin(angle);
        const dy = -a.e * Math.sin(angle) - a.n * Math.cos(angle);
        for (let p = 0; p < 160 * 160; ++p) {
          const half = (p % 160 - 79.5) * dx + (Math.floor(p / 160) - 79.5) * dy > 0 ? 1 : 0;
          halves[half] = Math.max(halves[half], data[4 * p + 1]);
        }
        assert.ok(halves.every(peak => peak > 120), target.id);
      }
    }
  }
  assert.equal(keys.size, 7);
  const sky = { eye: 6 };
  assert.deepEqual(experiments(() => ({ alt: 14 }), sky, 800, t, 15), []);
  assert.deepEqual(experiments(() => ({ alt: 60 }), { eye: -12 }, 800, t, 15), []);
}
console.log('skywatch almanac: Moon, planets, stars and seeing agree with the ephemeris');
