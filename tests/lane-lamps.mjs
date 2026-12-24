// Security lights of lanes without a utility pole (public/props-ext/lane-lamps.js), and every pole lens that shines lights the ground.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { place, lampBoxes, GAP, NEAR_POLE, HEIGHT } from '../public/props-ext/lane-lamps.js';

const box = (x0, z0, x1, z1, top = 9) => ({ x0, z0, x1, z1, top, pts: [x0, z0, x1, z0, x1, z1, x0, z1] });
const lane = { c: 5, w: 4, pts: [[0, 0], [200, 0]] }, go = o => place({ roads: [lane], houses: [], heightAt: () => 0, ...o });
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
