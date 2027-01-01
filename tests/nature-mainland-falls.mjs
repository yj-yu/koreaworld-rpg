// Waterfalls of the mainland: water and ice through the year, the search for the lip, rock that keeps to the ground, a sheet that lies before the rock, climbers on ice only
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIMBS, flow, frozen } from '../public/nature/falls-flow.js';
import { CLIMB, PLACE as ROCK_PLACE, STAND, STONE, STRETCH, climbers, ropes } from '../public/nature/falls-climbers.js';
import { FALLS } from '../public/nature/falls-list.js';
import { STONES, crag, pool } from '../public/nature/falls-rock.js';
import { build, frame, profile, runOf, stand } from '../public/nature/falls-site.js';
import { PAINT_HEAD, POOL, SHEET, SPRAY, iceWidth, sheet } from '../public/nature/falls-water.js';
import { WAYS, locate, note } from '../scripts/nature/find-fall-lips.mjs';
import { toXZ } from '../scripts/bake-salt-pans.mjs';

const { abs, hypot, max, min } = Math;
const JANUARY = 22;
const JULY = 200;

// ---- list ----

assert.equal(new Set(FALLS.map(f => f.id)).size, FALLS.length);
for (const f of FALLS) {
  assert(STONES[f.rock], f.rock);
  assert(abs(f.steps.reduce((a, b) => a + b) - 1) < 1e-9, `${f.id}: the steps make the whole fall`);
  const [a, b] = [toXZ(...f.at), toXZ(...f.lip)];
  assert(hypot(a[0] - b[0], a[1] - b[1]) < f.reach + 20, `${f.id}: the lip is near its place`);
  assert(Number.isInteger(f.turn) && f.turn >= 0 && f.turn < WAYS);
}
// no trees in the water: a clearing at the foot of each
const { circles } = JSON.parse(readFileSync(new URL('../public/data/landmark-tree-clear.json', import.meta.url), 'utf8'));
for (const f of FALLS) {
  const site = stand(() => 0, toXZ, f);
  const [x, z] = frame(site)(site.run * .85, 0);
  assert(circles.some(([la, lo, r]) => { const [a, b] = toXZ(la, lo); return hypot(a - x, b - z) < 3 && r >= f.w; }), `${f.id}: a clearing`);
}

// ---- water and ice ----

for (let d = 0; d < 366; d++) for (const s of [0, .5, 1]) assert(flow(s, d) > 0 && flow(s, d) <= 1.2);
assert(flow(0, JULY) > 3 * flow(0, JANUARY), 'one that lives on rain is thin in winter');
assert(flow(1, JANUARY) > .5 * flow(1, JULY), 'one from springs is not');
assert(flow(.3, 100, 1) > flow(.3, 100, 0), 'rain shows');
const gugok = FALLS.find(f => f.id === 'gugok');
const ice = day => frozen(...gugok.at, 240, day, gugok.steady);
assert.equal(ice(JULY), 0);
assert.equal(ice(330), 0, 'late November');
assert(ice(360) > .5 && ice(4) === 1 && ice(34) === 1, `whole from about New Year to early February: ${ice(360).toFixed(2)}`);
assert.equal(ice(95), 0, 'early April');
const bongnae = FALLS.find(f => f.id === 'bongnae');
for (let d = 0; d < 366; d++) assert(frozen(...bongnae.at, 413, d, bongnae.steady) < .35, 'springs keep running');

// ---- the search ----

// a slope with one gully that runs east and drops 40 m at x = 60
const gully = (x, z) => 200 - 40 / (1 + Math.exp(-(x - 60) / 6)) - x * .02 + min(12, abs(z - 20) * .35);
const found = locate(gully, 0, 0, 40, 150);
assert(found && abs(found.lip[1] - 20) < 15, 'in the gully');
assert(found.dir[0] > .9, 'down the slope');
assert(found.top - found.foot > 34);
const other = locate(gully, 0, 0, 40, 150, (x, z) => abs(z - 20) < 12);
assert(!other || abs(other.lip[1] + other.dir[1] * other.run * .8 - 20) >= 12, 'never on a road');
assert.equal(locate(() => 50, 0, 0, 40, 100), null, 'no fall on flat ground');
assert.deepEqual(Object.keys(note(found, { lat: 0, lon: 0, kx: 1, kz: 1 })), ['lip', 'turn']);

// ---- rock and sheet ----

for (const f of FALLS) {
  // ground as steep as the terrain has it there
  const run = runOf(f.h);
  const H = (x, z) => 300 - f.h * .9 / (1 + Math.exp(-(x - run / 2) / (run / 7))) + min(9, abs(z) * .12);
  const site = { lip: [0, 0], dir: [1, 0], run, top: H(0, 0), foot: H(run, 0) };
  const made = build(site, f.h);
  assert(made.height <= f.h && made.height > f.h * .6);
  const rock = crag(site, made, f, H, 0, 0);
  assert.equal(rock.P.length, rock.C.length);
  assert(rock.P.every(Number.isFinite) && rock.C.every(v => v >= 0 && v < 1), f.id);
  const ys = rock.P.filter((_, k) => k % 3 === 1);
  assert(max(...ys) < made.top + made.height * .12 + 3, `${f.id}: nothing stands above the edge`);
  const w = rock.wall;
  const ends = [-1, 1].map(e => w.top(e * made.half * .99) - H(...w.place(w.reach(e * made.half * .99) * .4, e * made.half * .99)));
  assert(ends.every(v => v < 1), `${f.id}: the sides run into the ground`);
  const s = sheet(w, made, f, H, 0, 0);
  assert.equal(s.P.length, s.N.length);
  assert.equal(s.P.length / 3, s.F.length / 4);
  assert(s.I.every(i => i < s.P.length / 3));
  const kinds = new Set(s.F.filter((_, k) => k % 4 === 2));
  assert([SHEET, SPRAY, POOL].every(k => kinds.has(k)));
  // the water lies before the rock behind it, on the ledges too
  for (let k = 0; k < s.F.length / 4; k++) {
    if (s.F[k * 4 + 2] !== SHEET) continue;
    const [c, t] = [s.F[k * 4], s.F[k * 4 + 1]];
    assert(s.N[k * 3] > w.at(c, t)[0] + .4, `${f.id}: the water runs in the rock`);
  }
  assert(iceWidth(f, made) > f.w && iceWidth(f, made) < made.half * 1.2 && pool(made) <= 9);
  const triangles = rock.P.length / 9 + s.I.length / 3;
  let people = 0;
  if (f.climb) {
    const p = climbers(w, made, f, H, 0, 0);
    people = p.P.length / 9;
    assert.equal(p.P.length, p.C.length);
    assert.equal(p.P.length / 3, p.K.length / 4);
    for (let k = 0; k < p.K.length; k += 4) {
      const y = p.P[k / 4 * 3 + 1];
      if (p.K[k] === CLIMB) assert(y > site.foot + 2 && y + STRETCH < made.top + 1, 'climbs between foot and edge');
      else assert.equal(p.K[k], STAND);
    }
  }
  assert(triangles + people < 6000, `${f.id}: ${triangles + people} triangles`);
}
const p = profile([.5, .5], 100);
for (let t = 0; t < 1; t += .01) assert(p(t + .01) >= p(t), 'the face never leans back');
assert(p(.5) - p(.46) > 3, 'a ledge between two steps');

// ---- climbers ----

assert.equal(ropes(.5, 11, 6, CLIMBS), 0, 'not on thin ice');
assert.equal(ropes(1, 20, 6, CLIMBS), 0, 'not at night');
assert(ropes(1, 11, 6, CLIMBS) > ropes(1, 11, 2, CLIMBS));
for (const text of [PAINT_HEAD, ROCK_PLACE, STONE]) assert(!/undefined|NaN/.test(text));
console.log(`[OK] ${FALLS.length} waterfalls`);
