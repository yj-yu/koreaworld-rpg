// Olympic Park, World Peace Gate. Photos 01 to 03 and published dimensions.
// https://www.ksponco.or.kr/olympicpark/menu.es?mid=a20107010000
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const coll = new ChunkCollider();
const { lm, models } = await loadLandmarks(coll, m => m.id === 'peace-gate', heightAt);
const entry = lm.get('peace-gate');
await lm.ensureNear(entry);
lm.update(entry);
const group = entry.nearGroup, up = new Vector3(0, 1, 0);
const local = p => new Vector3(...p).applyAxisAngle(up, models.specs.PEACE_GATE_SPEC.ry);
const world = p => local(p).add(group.position);
group.updateMatrixWorld(true);
function ray(mat, from, dir) {
  const hit = new Raycaster(world(from), local(dir), 0, 40).intersectObjects(group.children, false)[0];
  assert.ok(hit && hit.object.material === lm.mats[mat], mat + ' from ' + from);
  assert.ok(hit.face.normal.dot(local(dir)) < -.5, 'outward normal at ' + from);
  return hit;
}
const red = hit => hit.object.geometry.attributes.color.getX(hit.face.a);
const level = hit => hit.point.y - group.position.y;
const roof = (x, z) => level(ray('accent', [x, 32, z], [0, -1, 0]));
const paint = (x, z) => ray('heritage', [x, 11.4, z], [0, 1, 0]);

for (const s of [-1, 1]) {
  // The long edge is horizontal. The short edge dips at the centre.
  const waist = roof(s * 20, 0);
  assert.ok(waist > 13 && waist < 16);
  for (const f of [-1, 1]) {
    const ends = [5, 15, 30].map(x => roof(s * x, f * 18.42));
    assert.ok(Math.max(...ends) - Math.min(...ends) < .05);
    assert.ok(ends[0] > 23.8 && ends[0] <= 24);
    const middle = roof(s * 20, f * 9);
    assert.ok(middle > waist + 1 && middle < ends[0] - 3);
    const thickness = ends[1] - level(paint(s * 15, f * 18.42));
    assert.ok(thickness > 1 && thickness < 1.6);
    const inks = new Set();
    for (let x = 9.5; x <= 24; x += .1) {
      const hit = paint(s * x, f * 11);
      inks.add(new Vector3().fromBufferAttribute(hit.object.geometry.attributes.color, hit.face.a).toArray().join());
    }
    assert.ok(inks.size >= 6, 'coloured fields, gold border and curved ribbon');

    // Recessed vertical slot and the projecting, alternating stone courses.
    const facade = (mat, x, y) => ray(mat, [s * x, y, f * 22], [0, 0, -f]);
    for (const y of [2, 7, 10.75, 13, 17]) {
      const left = facade('stone', 7.2, y), right = facade('stone', 8.4, y);
      const glass = facade('dark', 7.8, y);
      assert.ok(Math.abs(left.distance - right.distance) < .01);
      assert.ok(glass.distance - left.distance > .5 && glass.distance - left.distance < .7);
    }
    const strip = facade('stone', 5, -1.7), base = facade('stone', 5, -1.25);
    assert.ok(strip.distance < base.distance && red(strip) < red(base));
    for (const y of [1.12, 1.12 + 17 * .94]) {
      const dark = facade('stone', 5, y), light = facade('stone', 5, y + .47);
      assert.ok(red(dark) < red(light) * .7 && dark.distance < light.distance);
    }
    const beam = facade('accent', .6, 18.4);
    assert.ok(beam.distance > 10 && beam.distance < 11);
  }
  for (let z = -16; z <= 16; z += 2) {
    assert.ok(!coll.hits(world([s * 3.3, 0, z]), .4));
    const low = ray('stone', [0, 1.12, z], [s, 0, 0]);
    const high = ray('stone', [0, 1.59, z], [s, 0, 0]);
    assert.ok(low.distance > 4.2 && high.distance < 4.4 && red(low) < red(high));
  }
}
lm.dispose();
console.log('[PASS] Peace Gate eaves, ceiling paint, stone courses and recessed glazing');
