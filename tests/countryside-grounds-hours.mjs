// When people are in the grounds outside Seoul: play after school and at the weekend, gardens by the crop, waste in the evening, anglers day and night but not in a gale, building
// sites from seven to five without Sundays. And what they wear and hold, by the shapes the crews take their heights from.
import assert from 'node:assert/strict';
import { on } from '../public/countryside/people/days.js';
import { shapeOf } from '../public/countryside/people/figures.js';
import { bedWork, vineWork } from '../public/countryside/people/crews/visitors/gardens.js';
import { placesOn } from '../public/countryside/people/crews/visitors/play-places.js';
import { railPlaces } from '../public/countryside/people/crews/visitors/views.js';
import { person } from '../public/countryside/people/tasks.js';
import { visitorWardrobe, wearOn } from '../public/countryside/people/visitors/dress.js';
import { angling, building, dogTime, gardening, nightAngling, playing, recess, sitting, sortingWaste, walking } from '../public/countryside/people/visitors/hours.js';
import { GRIP, SITS, SWING } from '../public/countryside/people/visitors/poses.js';
import { VISITOR_ROLES } from '../public/countryside/people/visitors/roles.js';
import { skyOf } from '../public/countryside/people/visitors/sky.js';
import { PIECES } from '../public/grounds/playgrounds/equipment.js';
import { clockAt, rule, sunOf } from './lib/grounds-people.mjs';
import { FARAWAY, posed } from './lib/country-people.mjs';

const { abs, floor, hypot, max, min } = Math;
// a Wednesday of the school year, a Saturday, a Sunday, a winter day in the holidays; the festivals
const [WED, SAT, SUN, HOLIDAY, SEOLLAL] = ['2027-05-12', '2027-05-08', '2027-05-09', '2027-01-20', '2027-02-07'];
const windy = { mode: 'clear', liveData: { windSpeedMs: 12, waveM: 2.4, tempC: 15 } };
const cold = { mode: 'clear', liveData: { windSpeedMs: 2, tempC: -9 } };

// ---- play ----
assert(rule(playing, WED, 16) === 1 && rule(playing, WED, 9.5) === 0 && rule(playing, WED, 12.8) === 0 && rule(playing, WED, 14) > 0, 'after school');
assert(rule(playing, SAT, 15) === 1 && rule(playing, SAT, 11) > .5);
assert(rule(playing, HOLIDAY, 15) < 1 && rule(playing, HOLIDAY, 15, cold) === 0, 'empty in the cold');
assert(rule(playing, '2027-07-31', 13.5) < .3 * rule(playing, '2027-07-31', 17.5), 'and few at noon in the heat');
assert(rule(recess, WED, 12.8) && !rule(recess, SAT, 12.8) && !rule(recess, WED, 15));

// nobody for pleasure in the dark or the wet, on no day of the year
for (const f of [playing, sitting, walking, dogTime]) {
  for (const mode of ['rain', 'snow', 'storm']) assert.equal(rule(f, SAT, 15, { mode }), 0, `${f.name} in ${mode}`);
  for (let d = 0; d < 365; d += 13) {
    const day = new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10);
    for (let hour = 0; hour < 24; hour += .5) {
      const c = clockAt(day, hour);
      const [sun, v] = [sunOf(c), f(c, sunOf(c))];
      assert(v >= 0 && v <= 1 && (v === 0 || hour >= sun.rise && hour <= sun.set), `${f.name} ${day} ${hour} h: ${v}`);
    }
  }
}
assert(rule(dogTime, WED, 18) > 2 * rule(dogTime, WED, 14) && rule(walking, SUN, 11) > 2 * rule(walking, WED, 11));

// ---- gardens ----
assert(rule((c, s) => gardening(c, s, .5), SAT, 9.5) > 2 * rule((c, s) => gardening(c, s, .5), WED, 9.5) && rule((c, s) => gardening(c, s, .5), HOLIDAY, 11) === 0);
const bed = (crop, height = .5, more) => ({ crop, height, tunnel: false, ...more });
assert.equal(bedWork(bed('cabbage'), on(11, 20), .5), 'puller');
assert.equal(bedWork(bed('cabbage'), on(9, 10), .5), 'weeder');
assert.equal(bedWork(bed('cabbage', .3, { tunnel: true }), on(9, 5), .5), null, 'nobody weeds under the fleece');
assert.equal(bedWork(bed('pepper'), on(6, 10), .2), 'binder');
assert.equal(bedWork(bed('pepper'), on(8, 20), .2), 'picker');
assert.equal(bedWork(bed(null), on(4, 10), .2), 'hoer');
assert.equal(bedWork(bed(null), on(1, 10), .2), null);
assert.equal(bedWork(bed('maize', 1.8), on(7, 10), .9), null, 'maize is taller than the weeds');
for (let day = 0; day < on(3, 15); day++) for (const crop of [null, 'garlic', 'onion']) assert.equal(bedWork(bed(crop, .2), day, .3), null, `${crop} on day ${day}`);
assert(vineWork(0, on(2, 20)) && vineWork(0, on(8, 30)) && !vineWork(0, on(12, 20)) && !vineWork(1, on(8, 30)), 'pruning, and each sort at its own harvest');

// ---- waste, water ----
assert(rule(sortingWaste, WED, 20) === 1 && rule(sortingWaste, WED, 14) === 0 && rule(sortingWaste, WED, 2) === 0 && rule(sortingWaste, WED, 20, { mode: 'rain' }) === 0);
assert(rule(angling, SUN, 10) > 2 * rule(angling, WED, 10) && rule(angling, SUN, 22) === 0 && rule(nightAngling, SAT, 22) > 0 && rule(nightAngling, SAT, 12) === 0);
for (const sky of [windy, { mode: 'storm' }, { mode: 'wind' }, { mode: 'rain' }]) for (const f of [angling, nightAngling]) for (const h of [10, 22]) assert.equal(rule(f, SUN, h, sky), 0, `${f.name} at ${h} h in ${sky.mode}`);
assert(skyOf(null, 1).temp < 3 && skyOf({ mode: 'storm', liveData: { windSpeedMs: 3 } }, 6).wind > 14 && skyOf({ liveData: { waveM: NaN } }, 6).wave === null);

// ---- building sites ----
assert.equal(rule(building, WED, 10), 'work');
assert.equal(rule(building, SAT, 10), 'work');
assert.equal(rule(building, WED, 12.5), 'break');
for (const [day, hour, sky] of [[SUN, 10], [WED, 6.5], [WED, 17.5], [SEOLLAL, 10], ['2027-05-05', 10], [WED, 10, { mode: 'rain' }], [WED, 10, { mode: 'snow' }]]) assert.equal(rule(building, day, hour, sky), '', `${day} ${hour} h`);
assert(rule((c, s) => building(c, s, { steel: true }), WED, 10, windy) === '' && rule(building, WED, 10, windy) === 'work', 'cranes and steel stop first');

// ---- dress ----
assert(wearOn('kid', on(7, 1)) === 'kidSummer' && wearOn('man', on(1, 5)) === 'manWinter' && wearOn('woman', on(10, 1)) === 'woman');
{
  const wardrobe = visitorWardrobe((hair, top, sleeve, legs, boot, hat, more) => ({ hair, top, sleeve, legs, boot, hat, ...more }));
  const skin = c => c[0] > c[1] + .12 && c[1] > c[2] + .06 && c[0] > .6;
  for (const [name, list] of Object.entries(wardrobe)) for (const o of list) assert(!skin(o.top) || o.top[0] > .7 && o.top[2] < .25, `${name}: bare`), assert(!skin(o.legs), `${name}: no trousers`);
  for (const who of ['kid', 'woman', 'man']) for (const day of [10, 120, 200]) assert(wardrobe[wearOn(who, day)]);
}

// ---- heights that the crews rely on ----
/** Lowest corner of the hips, or the middle of the palms, of a role at size 1 */
function reach(role, wanted, t = 1) {
  const a = { ...person(role, { x: 0, y: 0, z: 0 }, 0, 5), size: 1 };
  const f = posed(a);
  return shapeOf(a.figure, true).filter(wanted).map(c => f(c, t, ...FARAWAY).p);
}
const hips = role => min(...reach(role, c => floor(c.part) === 0).map(p => p[1]));
for (const [role, need] of [['seatedMan', SITS.bench], ['slider', SITS.crouch], ['seesawer', SITS.ride], ['topkid', SITS.bench]]) assert(abs(hips(role) - need) < .03, `${role} sits ${hips(role).toFixed(2)} m up, not ${need}`);
{
  const palms = reach('hanger', c => c.colour === 0 && floor(c.part) >= 5 && floor(c.part) < 7);
  assert(max(...palms.map(p => p[1])) > GRIP - .03 && min(...palms.map(p => p[1])) < GRIP + .05, 'the hands are at the bar');
}
{
  // a child on a swing: seat and chains go with it about the beam, as far to both sides, and the chains keep their length
  const a = person('swinger', { x: 0, y: 0, z: 0 }, 0, 9, { speed: SWING.pivot / SWING.size });
  assert.equal(a.size, SWING.size);
  const f = posed(a);
  const chain = shapeOf('swinger', true).filter(c => floor(c.part) === 14 && c.colour === 9);
  const [top, low] = [chain.reduce((p, q) => (q.p[1] > p.p[1] ? q : p)), chain.reduce((p, q) => (q.p[1] < p.p[1] ? q : p))];
  let [ahead, back] = [0, 0];
  for (let t = 0; t < 2 * a.cycle; t += .05) {
    const [p, q] = [top, low].map(c => f(c, t, ...FARAWAY).p);
    assert(hypot(p[0] - top.p[0] * a.size, p[1] - SWING.pivot, p[2]) < .01, 'the chains hang from the beam');
    assert(abs(hypot(q[1] - SWING.pivot, q[2]) - (SWING.pivot - SWING.seat)) < .02);
    [ahead, back] = [max(ahead, q[2]), min(back, q[2])];
    const feet = min(...shapeOf('swinger', true).filter(c => floor(c.part) >= 11 && floor(c.part) < 13).map(c => f(c, t, ...FARAWAY).p[1]));
    assert(feet > .02, `feet ${feet.toFixed(2)} m over the ground`);
  }
  assert(ahead > .7 && back < -.7 && abs(ahead + back) < .05);
  // the one who pushes never touches the child from inside: at the far end of the swing the hands are at its back
  const g = posed(person('pushing', { x: 0, y: 0, z: -1.45 }, 0, 9));
  const spine = shapeOf('swinger', true).filter(c => floor(c.part) === 1);
  const hands = shapeOf('lady', true).filter(c => c.colour === 0 && floor(c.part) >= 5 && floor(c.part) < 7);
  for (let t = 0; t < a.cycle; t += .05) {
    const gap = min(...spine.map(c => f(c, t, ...FARAWAY).p[2])) - max(...hands.map(c => g(c, t, ...FARAWAY).p[2]));
    assert(gap > -.12, `a hand ${(-gap).toFixed(2)} m in the child at ${t.toFixed(2)} s`);
  }
}

// ---- pieces ----
for (const name of Object.keys(PIECES)) {
  for (let seed = 0; seed < 30; seed++) {
    for (const { u, v, top, role } of placesOn(name, seed)) {
      const [a, b, c, d] = PIECES[name].box;
      assert(VISITOR_ROLES[role] && u > a - .3 && u < b + .3 && v > c - .3 && v < d + .3 && top >= 0 && top < 2.3, `${name}: ${role} at ${u.toFixed(1)}, ${v.toFixed(1)}`);
    }
  }
}
for (const wide of [2.4, 4, 9]) for (const u of railPlaces(wide, -wide * .2, wide * .22)) assert(abs(u) <= wide / 2 - .45 && abs(u + wide * .2) > 1);
console.log('[OK] hours, dress and heights of the people in the grounds');
