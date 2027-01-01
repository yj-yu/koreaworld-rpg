import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFerries, SLIP_SEG, SHOW_R, routeTable } from '../public/traffic-ext/ferries.js';

// The centre of a long channel can be visible while neither endpoint is.
// Handle duplicate knots and reject the corners of the padded bounds.
const channel = routeTable([0, 0, 0, 0, 8000, 0, 8000, 8000]);
assert.equal(channel.near(4000, SHOW_R - .01), true);
assert.equal(channel.near(4000, SHOW_R), false);
assert.equal(channel.near(0, 8000), false);
assert.equal(channel.near(-SHOW_R, -SHOW_R), false);
assert.equal(channel.near(8000 + SHOW_R - .01, 8000), true);

const scene = new THREE.Scene();
let terrain = () => false;
globalThis.__game = { hour: 8, weekday: 2, heightAt: () => 2, coverAt: () => 3,
  streamer: { hasTerrainAt: (x, z) => terrain(x, z) } };
const f = createFerries({ THREE, scene, assetUrl: p => p });
try {
  await import('../public/traffic-ext/ferries-data.js');
  const m = scene.getObjectByName('regional-ferry-slipways'), g = m.geometry;
  const count = SLIP_SEG * 18, far = { x: 0, z: 0 };
  const visit = ([x, z]) => f.update(0, { x, z }, 'noon');
  assert.equal(f.routes.length, 3);
  visit(f.routes[0].a.land);
  assert.equal(m.visible, false, 'terrain not loaded yet');
  for (const r of f.routes) {
    // Approach from beyond the island. The last sparse sample off Yeosu
    // and Tongyeong was still outside the radius with the berth in range.
    const [ax, az] = r.a.c, [bx, bz] = r.b.c;
    const span = Math.hypot(bx - ax, bz - az);
    const approach = d => visit([bx + d * (bx - ax) / span, bz + d * (bz - az) / span]);
    terrain = () => false;
    approach(SHOW_R + 100);
    assert.equal(f.state(r.i), null, r.id);
    approach(SHOW_R - 1);
    assert.ok(f.state(r.i), r.id);
    assert.equal(m.visible, false);
    const [x0, z0] = r.b.land;
    terrain = (x, z) => Math.hypot(x - x0, z - z0) < 200;
    visit(r.b.land);
    assert.ok(m.visible);
    assert.deepEqual(g.drawRange, { start: (2 * r.i + 1) * count, count });
    terrain = () => true;
    visit(r.a.land);
    assert.ok(m.visible);
    const version = g.attributes.position.version;
    f.update(0, far, 'noon');
    assert.equal(m.visible, false, r.id + ' left a distant slipway visible');
    visit(r.b.land);
    assert.ok(m.visible);
    assert.deepEqual(g.drawRange, { start: 2 * r.i * count, count: 2 * count });
    assert.equal(g.attributes.position.version, version, 'reused both ramps on return');
  }
} finally {
  f.dispose();
  delete globalThis.__game;
}
