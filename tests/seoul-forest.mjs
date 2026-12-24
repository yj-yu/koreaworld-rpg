// Use the two crossings on path 26, not a straight line over the whole park.
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const coll = new ChunkCollider(), id = 'seoul-forest';
const { lm } = await loadLandmarks(coll, m => m.id === id, heightAt);
const e = lm.get(id);
await lm.ensureNear(e);
lm.update(e);
const group = e.nearGroup, down = new Vector3(0, -1, 0);
group.updateMatrixWorld(true);
assert.equal(group.children.length, 6);
assert.equal(e.plat.length, 78);
const guards = e.footprints;
assert.ok(guards.length && guards.every(g => coll.extra.includes(g)));
await lm.ensureNear(e);
assert.equal(e.footprints, guards);
const deckAt = (x, z, y) => lm.platformAt(x, z, y, .35, true);
function cross(points, requireDeck) {
  for (const path of [points, points.slice().reverse()]) {
    for (const offset of [-.84, 0, .84]) {
      let last, hits = 0;
      for (let i = 1; i < path.length; i++) {
        const [u, v] = path[i - 1], dx = path[i][0] - u, dz = path[i][1] - v;
        const l = Math.hypot(dx, dz);
        for (let s = .025; s < l; s += .22) {
          const x = e.x + u + (s * dx - offset * dz) / l;
          const z = e.z + v + (s * dz + offset * dx) / l;
          const h = heightAt(x, z), y = deckAt(x, z, last ?? (requireDeck ? Infinity : h));
          const top = Math.max(h, y), p = new Vector3(x, top, z);
          assert.ok(!coll.push(p, .35, top + .5), 'rail in the path at ' + [x,z]);
          if (last != null) assert.ok(Math.abs(top - last) <= .35, 'deck step at ' + [x,z]);
          last = top;
          if (Number.isFinite(y)) hits++;
          else assert.ok(!requireDeck, 'missing deck at ' + [x,z]);
        }
      }
      assert.ok(hits >= 8);
    }
  }
}
// Local path samples from c_10_4. Include the west bend and
// the direct shortcut, then the three paths crossing the low promenade.
cross([[-54.63,26.89],[38.27,-19.11],[62.57,-30.91],[67.97,-24.51],
  [69.97,-25.31],[104.67,-43.01],[110.07,-45.81],[118.17,-49.91]], false);
cross([[-52,25.58],[38,-18.97]], true);
cross([[57.3,-28.37],[62.57,-30.91],[67.97,-24.51],[69.97,-25.31],
  [104.67,-43.01],[110.07,-45.81],[113.85,-47.7]], true);
cross([[57.3,-27.5],[70,-25.3]], true);
for (const path of [
  [[-27.53,17.89],[-31.63,10.79]],
  [[11.17,13.79],[2.87,-5.61]],
  [[38.66,-1.83],[29.07,-20.51]],
]) cross(path, false);

// Probe clear parts of all the slopes from both above and below the deck.
for (const { pts } of e.plat) {
  const mid = j => .205 * (pts[0][j] + pts[1][j]) + .295 * (pts[2][j] + pts[3][j]);
  const x = e.x + mid(0), z = e.z + mid(1);
  const y = deckAt(x, z, Infinity);
  assert.ok(Number.isFinite(y));
  for (const d of [1,-1]) {
    const p = new Vector3(x, y + (d === 1 ? .2 : -.82), z);
    const hit = new Raycaster(p, down.clone().multiplyScalar(d)).intersectObjects(group.children,false)[0];
    assert.ok(hit && Math.abs(hit.distance - .2) < .005, 'deck thickness at ' + [x,z]);
  }
}
const rail = guards[Math.floor(guards.length * .75)];
const point = new Vector3((rail.x0 + rail.x1) / 2, rail.low + .6, (rail.z0 + rail.z1) / 2);
assert.ok(coll.push(point.clone(), .35, point.y));
assert.ok(!coll.push(point.clone(), .35, rail.low - .6));
lm.dispose();
assert.ok(guards.every(g => !coll.extra.includes(g)));
console.log('[PASS] Seoul Forest bridges, approaches, paths and guards');
