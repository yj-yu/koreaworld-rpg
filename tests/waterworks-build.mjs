// The bodies in a made up valley (tests/lib/waterworks-valley.mjs), with the ridge that the survey of the year 2000 left, without it, and without the lake: the ground never
// shows through a dam, the crest can be walked, gates close their bays up to the water, the water runs down over concrete, and the costs stay in their limits.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lonLatXZ } from '../scripts/lib/waterworks.mjs';
import { createAxis } from '../public/waterworks/axis.js';
import { fitWork, footprint, freeboard, moved } from '../public/waterworks/fit.js';
import { raise } from '../public/waterworks/gates.js';
import { build, crestSpot, findSpot } from '../public/waterworks/model.js';
import { STEADY } from '../public/waterworks/flow.js';
import { SHOW } from '../public/waterworks/weir.js';
import { valley } from './lib/waterworks-valley.mjs';

const CORNERS = 58500; // of the mesh of public/industry/pool.js
const works = ['dams', 'weirs', 'barrages'].flatMap(f => JSON.parse(readFileSync(`public/data/waterworks/${f}.json`, 'utf8')).works);
const finish = gen => { let r; do r = gen.next(); while (!r.done); return r.value; };

function make(work, { young = false, empty = false, low = false, deck = () => null } = {}) {
  const axis = createAxis(work, lonLatXZ.xz);
  const land = valley(work, axis, { young, empty });
  const env = { H: land.H, cover: land.cover };
  const fit = fitWork(work, axis, { ...env, deck });
  const sign = findSpot(axis, land.H, (x, z) => land.cover(x, z) !== 3) || crestSpot(work, axis, fit);
  const plan = finish(build({ work, axis, fit, seed: 5, low, spots: { sign, stamp: null }, env }));
  return { axis, land, fit, sign, plan };
}
/** Highest point of the body straight above or below (x, z), relative to the middle of the crest */
function roof({ n, p }, x, z) {
  let top = -Infinity;
  for (let i = 0; i < n * 3; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = p.subarray(i, i + 9);
    const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(det) < 1e-9) continue;
    const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det;
    const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det;
    if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
    top = Math.max(top, u * ay + v * by + (1 - u - v) * cy);
  }
  return top;
}

let most = 0;
for (const work of works) for (const state of ['old', 'young', 'empty']) {
  const [young, empty] = [state === 'young', state === 'empty'];
  const { axis, land, fit, sign, plan } = make(work, { young, empty });
  const { body, leaves, outlets, ways } = plan;
  const corners = body.n + leaves.reduce((sum, l) => sum + l.g.n, 0);
  most = Math.max(most, corners / 3);
  assert(corners < CORNERS, `${work.id}: ${corners} corners`);
  assert(body.p.every(Number.isFinite), `${work.id}: every corner has a place`);
  assert(outlets.length <= 24 && leaves.length <= 24, work.id);
  const lists = plan.flow.lists();
  assert(lists.p.length / 3 < 65536 && lists.p.every(Number.isFinite) && lists.k.every(Number.isFinite), work.id);
  assert(sign || work.body, `${work.id}: a place for the notice board`);

  if (!work.body && work.type !== 'weir' && work.type !== 'barrage') {
    // the ground of the map stays under the body, from the crest down to the foot
    for (const q of [.3, .42, .5, .58, .7]) for (const d of [7, 20, 40, 60]) {
      const p = axis.local(q * axis.L, d);
      const top = roof(body, ...p);
      const soil = land.H(p[0] + axis.mid[0], p[1] + axis.mid[1]);
      if (top === -Infinity) { assert(fit.crest - land.bed < d * 1.1, `${work.id}: a hole in the body at ${q}, ${d}`); continue; }
      assert(top > soil - .35 || d > (fit.crest - land.bed) * .6, `${work.id} (${state}): ground ${(soil - top).toFixed(1)} m over the body at ${q}, ${d}`);
    }
    assert(Math.abs(roof(body, ...axis.local(axis.L * .4, 0)) - fit.crest) < 3.5, `${work.id}: the crest is where it was fitted, ${fit.crest}, ${roof(body, ...axis.local(axis.L * .4, 0))}`);
    assert(fit.crest > land.lake + 2 && fit.crest < land.crest + 6, `${work.id}: crest ${fit.crest}, documented ${land.crest}`);
    if (work.crest && !young) assert.equal(fit.crest, work.crest, `${work.id} (${state}): the documented elevation`);
    if (empty) assert(fit.crest > land.bed + work.high * .75, `${work.id}: its height in a valley without a lake, ${fit.crest - land.bed} of ${work.high}`);
  }
  // one can walk from end to end: neighbouring slabs meet at the same height
  for (let i = 1; i < ways.length; i++) if (Math.abs(ways[i].y - ways[i - 1].y) < .01) {
    const long = ways[i - 1].parts[0].pts[2][1];
    assert(Math.hypot(ways[i].x - ways[i - 1].x - ways[i - 1].fx * long, ways[i].z - ways[i - 1].z - ways[i - 1].fz * long) < .2, `${work.id}: a gap in the walkway`);
  }
  for (const o of outlets) {
    for (let i = 2; i < o.path.length - 1; i++) assert(o.path[i][1] <= o.path[i - 1][1] + 1e-6, `${work.id}: water never climbs`);
    if (!o.kind || work.type === 'weir' || work.type === 'barrage') continue;
    assert(o.sill + o.h > fit.water - .1, `${work.id}: a shut gate stands above the water`);
    assert(o.sill + o.h < fit.crest + 2, `${work.id}: a shut gate fits under the crest`);
  }
  if (work.type === 'weir') for (const o of outlets) assert(Math.abs(o.sill + o.h - land.lake - SHOW) < .01, `${work.id}: gates stand ${SHOW} m out of the river`);
}
assert(most < 9500, `${Math.round(most)} triangles`);

// half the detail on weak phones
for (const id of ['andong', 'namgang', 'hapcheon']) {
  const work = works.find(w => w.id === id);
  assert(make(work, { low: true }).plan.body.n < make(work).plan.body.n * .75, id);
}
// under a mapped road the crest follows it and nothing is built to walk on twice
{
  const work = works.find(w => w.id === 'hapcheon');
  const { fit, plan } = make(work, { deck: () => 178.2 });
  assert.equal(fit.crest, 178.2);
  assert.equal(plan.ways.length, 0);
}
// finer ground that comes in later is noticed
{
  const work = works.find(w => w.id === 'imha');
  const axis = createAxis(work, lonLatXZ.xz);
  const flat = { ground: () => 100 };
  const marks = footprint(flat, axis);
  assert(!moved(marks, flat, axis) && moved(marks, { ground: () => 101 }, axis));
}
assert.equal(freeboard({ crest: 203, full: 193.5 }), 9.5);
assert.equal(freeboard({ flood: 183 }), 5);
assert.equal(freeboard({}), 5);

// gates move the right way
const out = [0, 0, 0, 0, 0, 0];
assert(raise('tainter', 10, 1, out)[1] > 10 && raise('lift', 10, .5, out)[1] > 5 && raise('flap', 3, 1, out)[1] <= -3 && raise('sector', 8, 1, out)[1] <= -8);
assert.deepEqual(raise('lift', 9, 0, out), [0, 0, 0, 0, 0, 0]);
assert.equal(STEADY, 24);

// the ruler of a straight, an arched and a mapped crest: there and back
for (const id of ['andong', 'bohyeonsan', 'gangjeong']) {
  const axis = createAxis(works.find(w => w.id === id), lonLatXZ.xz);
  for (const [s, d] of [[20, 0], [axis.L * .5, 12], [axis.L - 15, -9]]) {
    const back = axis.find(...axis.world(s, d));
    assert(Math.abs(back.s - s) < 4 && Math.abs(back.d - d) < 3, `${id}: ${s}, ${d} came back as ${back.s}, ${back.d}`);
  }
}
console.log(`waterworks bodies: ${works.length} works in three valleys, at most ${Math.round(most)} triangles`);
