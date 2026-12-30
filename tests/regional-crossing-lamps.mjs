// A retained crossing from the neighbouring tile can reach the kerb
// after the worker has surrendered its vertex colours. Exercise both
// regular placement and the fill pass, then evict the crossing's owner.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene } from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { createStreetlights, setTrafficMeta } from '../src/props/streetlights.js';
import { inMouth } from '../public/npc/crosswalk.js';
import '../scripts/lib/world-static.mjs';

setTrafficMeta(JSON.parse(readFileSync('public/data/traffic-meta.json')));
const manifest = JSON.parse(readFileSync('public/chunks/manifest.json'));
const collider = new ChunkCollider();
const near = (x, z) => collider.inCrossingMouth(x, z, inMouth);
const x = -120004, z = 80000;
const owner = '-240,160';
const bar = { x, z, ux: 0, uz: 1, w: 15, depth: 1.8 };
const road = {
  c: 1, w: 30, pts: [[x - 48, z], [x + 80, z]],
  sidewalkRuns: [[[x - 18, z], [x + 12, z]]],
};
const streamer = { hasTerrainAt: () => true, roadWaysAround: () => [road], committedCount: 0 };
const lights = createStreetlights({
  scene: new Scene(), manifest, heightAt: () => 0, coverAt: () => 0, isLowSpec: () => false,
  streamer, coll: { push: () => null, inCrossingMouth: near },
});
function refresh() {
  streamer.committedCount++;
  lights.update(1, { x, z }, 'day');
  return lights.lamps.map(p => [p.x, p.z]);
}
const before = refresh();
assert.equal(before.length, 2);
assert.ok(before.every(([X, Z]) => X === x && inMouth([bar], X, Z)));
const set = bars => collider.setRoad(owner, { idx: new Uint16Array([0, 1, 2]), bars });
set([bar]);
assert.ok(near(x, z - 15.9) && near(x, z + 15.9));
const moved = refresh();
assert.equal(moved.length, 2, 'fill replaces blocked poles along the kerb');
assert.ok(moved.every(([X, Z]) => !near(X, Z)));
// The head projects over paint, but its foot is clear.
set([{ ...bar, z: z + 12.5, w: 2.5, ux: 1, uz: 0 }]);
assert.ok(near(x, z + 13.7) && !near(x, z + 15.9));
assert.deepEqual(refresh(), before);
set([bar]);
assert.deepEqual(refresh(), moved);
collider.setRoad(owner, null);
assert.deepEqual(refresh(), before);
lights.dispose();
console.log('[PASS] Streetlight feet clear neighbouring crossings while their arms still light them');
