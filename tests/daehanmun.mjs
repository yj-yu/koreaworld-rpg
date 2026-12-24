import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const id = 'daehanmun', coll = new ChunkCollider();
const { lm, models } = await loadLandmarks(coll, m => m.id === id, heightAt);
const e = lm.get(id);
await lm.ensureNear(e);
lm.update(e);
const g = e.nearGroup, o = models.specs.DAEHANMUN_SPEC;
g.updateMatrixWorld(true);
assert.equal(e.footprints.length, 12);
assert.equal(g.children.length, 4);
const c = Math.cos(o.ry), s = Math.sin(o.ry);
const local = (x, y, z) => new Vector3(c * x + s * z, y, c * z - s * x);
const point = (x, y, z) => local(x, y, z).add(g.position);
const ray = (p, dy, dz) =>
  new Raycaster(p, local(0, dy, dz)).intersectObjects(g.children, false)[0]?.distance ?? Infinity;
const near = (a, b) => assert.ok(Math.abs(a - b) < .003, a + ' / ' + b);

// Before the KHS gate arrives, all three open pairs of doors have to
// agree with the same columns at eye level and below the lintels.
for (const x of [-4.5, 0, 4.5]) for (const dx of [-1, -.65, -.4, 0, .4, .65, 1]) {
  const u = x + dx;
  for (const face of [-1, 1]) for (const h of [.45, 1.55]) {
    assert.ok(ray(point(u, h, face * 7), 0, -face) > 14, 'open doors at ' + u);
  }
  for (let i = -80; i <= 80; i++) {
    const z = i / 10, p = point(u, 0, z);
    const terrain = heightAt(p.x, p.z), floor = lm.platformAt(p.x, p.z);
    const y = Math.max(terrain, floor);
    assert.ok(!coll.push(p, .4, y + .5));
    if (i % 2) continue;
    p.y = y + .1;
    assert.ok(ray(p, 1, 0) > 3, 'headroom');
    if (z >= -3.7 && z <= 5.7) {
      near(ray(p, -1, 0), .1);
      assert.ok(floor >= terrain && floor - terrain < .17);
    } else assert.equal(floor, -Infinity);
  }
}
for (const x of o.colX) for (const z of o.colZ) {
  const p = point(x + .25, .5, z);
  assert.ok(coll.push(p, .35, p.y), 'solid column');
}
// Simulate the streamer's handover at the existing threshold.
const slots = e.khs;
e.khs = [{ obj: {} }];
assert.equal(lm.platformAt(e.x, e.z), -Infinity);
e.khs = slots;
near(lm.platformAt(e.x, e.z), e.y + .1);
const depth = (x, y) => 7 - ray(point(x, y, 7), 0, -1);
near(depth(.87, 4.52), 4.936);
near(depth(.7, 4.72), 4.9);
near(12 - ray(point(.18, 12, .1), -1, 0), 10.01);
lm.dispose();
console.log('[PASS] Deoksugung gate, paired doors, lettering and walking height');
