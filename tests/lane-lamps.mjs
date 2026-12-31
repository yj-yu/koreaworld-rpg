// Security lights of lanes without a utility pole (public/props-ext/lane-lamps.js), and every pole lens that shines lights the ground.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLaneLamps, place, placeSteps, lampBoxes, GAP, NEAR_POLE, HEIGHT } from '../public/props-ext/lane-lamps.js';

const box = (x0, z0, x1, z1, top = 9) => ({ x0, z0, x1, z1, top, pts: [x0, z0, x1, z0, x1, z1, x0, z1] });
const lane = { c: 5, w: 4, pts: [[0, 0], [200, 0]] }, go = o => place({ roads: [lane], houses: [], heightAt: () => 0, ...o });
// The lanes of a district out of reach and the lamps kept from before are cut into steps as well: nobody waits for 40,000 points at once.
{
  const far = Array.from({ length: 40 }, (_, k) => ({ c: 5, w: 4, pts: [[5000, k * 40], [7000, k * 40]] })), have = Array.from({ length: 90 }, (_, k) => ({ hx: k * 90, hz: 900, qx: k * 90, qz: 900 }));
  const count = o => { const it = placeSteps({ roads: [], houses: [], heightAt: () => 0, R: 200, ...o }); let n = 1; while (!it.next().done) n++; return n; };
  assert.ok(count({ roads: far }) > 60, 'far lanes in one step'); assert.ok(count({ have }) >= 15, 'kept lamps in one step');
}
const inside = (p, b) => p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1;

assert.equal(go({}).length, 0, 'no lights on a path without houses');
{ // houses 3 m from the edge of the lane: posts
  const houses = [box(0, -15, 200, -5), box(0, 5, 200, 15)], list = go({ houses });
  assert.ok(list.length >= 5 && list.length <= 7, `${list.length} lights on 200 m`);
  assert.ok(list.every(p => !p.wall && Math.abs(p.z) > 2 && !houses.some(b => inside(p, b)) && Math.abs(p.hz) < Math.abs(p.z)), 'posts beside the lane, heads over it');
  for (let i = 1; i < list.length; i++) assert.ok(list[i].hx - list[i - 1].hx >= GAP - 1, 'dark stretches stay');
  assert.deepEqual(go({ houses, have: list }), list, 'a second look adds nothing');
  const poles = [20, 60, 100, 140, 180].map(x => [x, 1]);
  assert.equal(go({ houses, poles }).length, 0, 'a row of utility poles is enough');
  const gap = go({ houses, poles: [[20, 1], [180, 1]] });
  assert.ok(gap.length >= 2 && gap.every(p => p.hx - 20 >= NEAR_POLE - 2 && 180 - p.hx >= NEAR_POLE - 2), 'only the gap is filled');
}
{ // one side built up to the lane: the other side
  const list = go({ houses: [box(0, -15, 200, -1.9), box(0, 6, 200, 15)] });
  assert.ok(list.length && list.every(p => !p.wall && p.z > 2), 'the free side takes the post');
}
{ // no room on either side: on the walls, below the eaves
  const list = go({ houses: [box(0, -15, 200, -2.05, 3.6), box(0, 2.05, 200, 15, 9)] });
  assert.ok(list.length && list.every(p => p.wall && Math.abs(Math.abs(p.z) - 2.05) < .25 && p.h <= HEIGHT && p.h < (p.z < 0 ? 3.6 : 9)));
}
{ // not on the surface of a road that crosses, and a pole behind a house does not count
  const cross = { c: 4, w: 8, pts: [[4, -40], [4, 40]] }, houses = [box(9, -15, 200, -3), box(9, 3, 200, 15)];
  assert.ok(go({ roads: [lane, cross], houses }).every(p => Math.abs(p.x - 4) > 4), 'off the crossing road');
  assert.ok(go({ houses, poles: [[60, 18]] }).some(p => Math.abs(p.hx - 60) < 24), 'the light of the next lane does not count');
}
for (const wall of [false, true]) {
  const B = lampBoxes({ wall, h: 4.6, out: .9 }, 1), day = lampBoxes({ wall, h: 4.6, out: .9 }, 0);
  assert.ok(B.length <= 6);
  assert.equal(B.filter(b => b[6][0] > 4).length, 1, 'one lens shines at night'); assert.ok(day.every(b => b[6][0] < 4), 'none by day');
}
const src = readFileSync('src/props/streetlights.js', 'utf8'), rebuild = src.slice(src.indexOf('const alleyRebuild'), src.indexOf('scene.add(poles, pools)'));
assert.ok(!/continue;[\s\S]*near\[0\]\.push/.test(rebuild), 'no pole is left out before its light is listed');
console.log('[PASS] lane lamps: posts, brackets, spacing, crossings, and a light for every lens');

// Utility poles and kerb lights often finish after the empty lane pass.
// Loading them must unseat only those brackets whose lane is now lit.
{
  const houses = [box(0, -15, 200, -5), box(0, 5, 200, 15)];
  const have = go({ houses });
  const poles = [20, 60, 100, 140, 180].map(x => [x, 1]);
  assert.deepEqual(go({ houses, have, poles }), [], 'delayed utility lights');
  const lamps = have.map(p => [p.hx, p.hz]);
  assert.deepEqual(go({ houses, have, lamps }), [], 'delayed streetlights');
  assert.deepEqual(go({ houses, have, lamps: [[have[0].hx, 16]] }), have, 'occluded light stays on the other lane');
  const partial = go({ houses, have, poles: [[20, 1]] });
  assert.ok(!partial.includes(have[0]) && partial.includes(have.at(-1)));
  assert.deepEqual(go({ houses, have: partial, poles: [[20, 1]] }), partial, 'stable on repeat');
}

// A stationary player does not cross the movement threshold. Test the
// version invalidation with the actual periodic job and a mock box pool.
{
  const saved = { setInterval, clearInterval, requestAnimationFrame: globalThis.requestAnimationFrame, __game: globalThis.__game };
  const queued = [];
  let tick, draws = 0, published;
  const pool = { refs: 0, set() { draws++; }, clear() {}, release() { this.refs--; } };
  const scene = { userData: { boxPool: pool } };
  const streetlights = { lamps: [], version: 0, laneLamps(list) { published = list; } };
  const houses = [box(0, 5, 200, 15)];
  const streamer = { collider: { byChunk: new Map([['0,0', houses]]) }, roadWaysAround: () => [lane] };
  const step = () => { tick(); while (queued.length) queued.shift()(); };
  let worker;
  try {
    globalThis.setInterval = f => { tick = f; return 1; };
    globalThis.clearInterval = () => {};
    globalThis.requestAnimationFrame = f => queued.push(f);
    globalThis.__game = {
      st: { pos: { x: 100, z: 0 } }, streamer, streetlights,
      streetPoles: { items: [] }, heightAt: () => 0, mobile: { lowSpecActive: true },
    };
    worker = createLaneLamps({}, scene);
    step(); step();
    const initial = published;
    assert.ok(initial.length >= 5);
    streetlights.lamps = initial;
    streetlights.version++;
    step();
    assert.deepEqual(published, []);
    const settled = draws;
    step();
    assert.equal(draws, settled, 'unchanged version needs no rebuild');
    streetlights.lamps = [];
    streetlights.version++;
    step();
    assert.deepEqual(published, initial, 'restore lighting as the streetlights leave');
  } finally {
    worker?.dispose();
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
  assert.deepEqual(published, []);
  assert.equal(pool.refs, 0);
}
console.log('[PASS] late streetlights, utility poles, occlusion and idle rebuilds');
