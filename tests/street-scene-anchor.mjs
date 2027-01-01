// Replacing nearby road tiles must not move the scene to a parallel street.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createRoadworks, zoneSpan } from '../public/traffic-ext/roadworks.js';

function road(z, lanes = 2) {
  return {
    kr: true, c: 3, lanes, u: 1, v: 2, mx: 250, mz: z, L: 500,
    pts: new Float32Array([0, z, 500, z]), cumLen: [0, 500],
    dx0: 1, dx1: 1, dz0: 0, dz1: 0,
  };
}

function reload(edges) {
  const manager = createRoadworks({ THREE, scene: new THREE.Scene() });
  const old = road(0);
  const [s0, s1, s2, s3] = zoneSpan(old.L, 250);
  const zone = {
    ch: [{ e: old, o: 0 }], lane: 1, L: old.L, s0, s1, s2, s3,
    sx: 250, sz: 10, cx: (s0 + s3) / 2, cz: 0,
  };
  manager.zones.set('site', zone);
  old.rw = { z: zone, o: 0 };
  old.dead = true;
  manager.update(1 / 30, 250, 0, 12, [], {
    edgesNear: () => edges, out: () => [], laneCount: e => e.lanes,
    at: (e, s, offset) => [s, e.mz + offset], laneOff: (_, lane) => 2 + 3 * lane,
    unseen: () => false,
  });
  assert.equal(old.rw, null);
  return manager.zones.get('site');
}

const same = road(0), parallel = road(6);
const kept = reload([parallel, same]);
assert.equal(kept?.ch[0].e, same);
assert.equal(same.rw.z, kept);
assert.equal(parallel.rw, undefined);
assert.equal(reload([road(6)]), undefined, 'the old road is gone');
assert.equal(reload([road(0, 3)]), undefined, 'the kerb lane changed');
const junction = { ...road(0), u: 3, v: 4, pts: [250, 0, 250, 500], dx0: 0, dz0: 1, dx1: 0, dz1: 1 };
assert.equal(reload([road(0), junction]), undefined, 'a newly loaded crossing blocks the original spot');
const surveyed = road(1);
assert.equal(reload([surveyed])?.ch[0].e, surveyed, 'small geometry corrections still use the site');
console.log('[PASS] Street scene keeps its carriageway across tile replacement');
