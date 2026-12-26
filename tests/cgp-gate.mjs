import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const id = 'cgp-gate', coll = new ChunkCollider();
const { lm, models } = await loadLandmarks(coll, m => m.id === id, heightAt);
const e = lm.get(id);
await lm.ensureNear(e);
lm.update(e);
const g = e.nearGroup, o = models.specs.CGP_GATE_SPEC;
g.updateMatrixWorld(true);
assert.equal(e.footprints.length, 6);
assert.equal(g.children.length, 5);
const c = Math.cos(o.ry), s = Math.sin(o.ry);
const local = (x, y, z) => new Vector3(c * x + s * z, y, c * z - s * x);
const point = (x, y, z) => local(x, y, z).add(g.position);
const ray = (p, dy, dz) =>
  new Raycaster(p, local(0, dy, dz)).intersectObjects(g.children, false)[0]?.distance ?? Infinity;
const near = (a, b) => assert.ok(Math.abs(a - b) < .003, a + ' / ' + b);

// Sightlines from line 7 to the plaque. Keep its raised strokes and
// the separate inset at the centre of the first circle.
const depth = (x, y) => 7 - ray(point(x, y, 7), 0, -1);
near(depth(-3.18, 6.40), 6.21);
near(depth(-3.19, 6.62), 6.20);
near(depth(-2.60, 6.40), 6.213);
near(depth(-2.13, 6.19), 6.19);
near(depth(2.82, 6.70), 6.21);
near(14 - ray(point(.2, 14, .1), -1, 0), 12.30);
near(14 - ray(point(7.1, 14, .1), -1, 0), 13);

for (const sign of [-1, 1]) {
  const x = sign * o.footX;
  for (const face of [-1, 1]) {
    const d = ray(point(x, 3.5, face * 3), 0, -face);
    assert.ok(d > 1.2 && d < 1.4, 'paired piers');
    near(6 - ray(point(sign * 11.99, 6, face * 6), 0, -face), 5.545);
    // The screen between columns is behind the rail. The patterned fascia
    // and the pale stone panels must sit in front of the supporting beams.
    const reach = (u, y) => 7 - ray(point(sign * u, y, face * 7), 0, -face);
    near(reach(8.925, 6.51), 5.145);
    near(reach(7.45, 5.14), 5.722);
    near(reach(7.75, 5.14), 5.745);
    near(reach(o.footX + .55, 3.5), 1.785);
    const end = new Raycaster(point(sign * 14, 5.14, face * .89), local(-sign, 0, 0));
    near(14 - end.intersectObjects(g.children, false)[0].distance, 12.612);
  }
  for (const [x, z] of [[o.footX, 0], [o.kiosk.x, o.kiosk.z], [14.5, 0]]) {
    const p = point(sign * x, 0, z);
    assert.ok(coll.push(p, .35, heightAt(p.x, p.z) + .5), 'solid at ' + x);
  }
}

// The walking path crosses a side slope. Check the actual terrain, including
// the upper end of the crossing where the old apron went below grade.
for (const x of [-7, -5.72, -3.95, -.38, 1.51, 3.77, 5.72, 7]) {
  for (let i = -50; i <= 50; i++) {
    const z = i / 5, p = point(x, 0, z);
    p.y = heightAt(p.x, p.z);
    assert.ok(!coll.push(p, .35, p.y + .5), 'passage');
    if (i % 4 === 0) {
      p.y += .25;
      assert.ok(ray(p, 1, 0) > 3, 'headroom');
    }
    if (Math.abs(x) < 6 && Math.abs(z) < 3.6) {
      p.y = heightAt(p.x, p.z) + 1;
      const rise = 1 - ray(p, -1, 0);
      assert.ok(rise > 0 && rise < .105, 'paving height ' + rise + ' at ' + x + ', ' + z);
    }
  }
}
lm.dispose();
console.log('[PASS] Seoul Children\'s Grand Park main gate, raised lettering and sloped approach');
