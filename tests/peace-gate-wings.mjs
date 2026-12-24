// Olympic Park, "평화의 성화" and "세계평화의문".
// https://www.ksponco.or.kr/olympicpark/menu.es?mid=a20501030000
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const coll = new ChunkCollider();
const { lm, models } = await loadLandmarks(coll, m => m.id === 'peace-gate', heightAt);
const entry = lm.get('peace-gate'), spec = models.specs.PEACE_GATE_SPEC;
await lm.ensureNear(entry);
lm.update(entry);
const group = entry.nearGroup, up = new Vector3(0, 1, 0);
group.updateMatrixWorld(true);
assert.equal(group.children.length, 5);
assert.ok(group.children.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0) <= 4000);
const local = (x, y, z) => new Vector3(x, y, z).applyAxisAngle(up, spec.ry);
const world = (x, y, z) => local(x, y, z).add(group.position);
function ray(mat, x, y, z, dx = 0, dy = 1, dz = 0) {
  const cast = new Raycaster(world(x, y, z), local(dx, dy, dz), 0, 40);
  const hit = cast.intersectObjects(group.children, false)[0];
  assert.ok(hit && (!mat || hit.object.material === lm.mats[mat]), mat + ' from ' + [x, y, z]);
  return hit;
}
const level = h => h.point.y - group.position.y;
const red = h => h.object.geometry.attributes.color.getX(h.face.a);

for (const x of [-3.3, 0, 3.3]) for (let z = -20; z <= 20; z++) {
  assert.ok(!coll.hits(world(x, 0, z), .4), 'open passage');
  if (Math.abs(z) <= 11) {
    const p = world(x, 0, z);
    assert.ok(level(ray('stone', x, 18, z, 0, -1)) > 14, 'roof');
    const ceiling = ray(null, x, 1, z).point.y;
    assert.ok(ceiling - heightAt(p.x, p.z) > 10 && ceiling - p.y < 11.41, 'headroom');
  }
}
const inks = new Set();
for (const s of [-1, 1]) {
  for (const z of [-10, -5, 0, 5, 10])
    assert.ok(Math.abs(level(ray('glow', s * 2.6, 1, z)) - 11.24) < .002, 'soffit lamp');
  for (const x of [-3.6, 0, 3.6])
    assert.ok(Math.abs(level(ray('stone', x, 1, s * 11.45)) - 13) < .002, 'lintel underside');
  for (const f of [-1, 1]) {
    inks.add(red(ray('heritage', s * 11.9, 11.4, f * 10.55)));
    for (const x of [8, 18, 28]) {
      const y = level(ray('heritage', s * x, 11.4, f * 21.12));
      ray('glow', s * x, y + .035, f * 23, 0, 0, -f);
    }
    // At the uphill corner, look across just under the paint for a supporting pier.
    for (const [x, z] of [[6.29, 18.66], [10.4, 5], [10.4, 13.5], [15.9, 5], [15.9, 13.5], [20.9, 5], [20.9, 13.5]]) {
      const y = level(ray('heritage', s * x, 11.4, f * z));
      const side = ray('stone', s * (x + .6), y - .025, f * z, -s, 0, 0);
      assert.ok(Math.abs(side.distance - .6) < .03, 'pier meets wing');
    }
  }
}
assert.equal(inks.size, 4, 'four colour fields');

const { lz, y0 } = spec.flame, rim = y0 + 1.1;
assert.ok(coll.hits(world(0, 0, lz), .4));
for (let i = 0; i < 16; i++) {
  const a = i * Math.PI / 8, u = Math.cos(a), v = Math.sin(a);
  const floor = level(ray('stone', 2.5 * u, 1, lz + 2.5 * v, 0, -1));
  const deck = world(2.5 * u, floor, lz + 2.5 * v);
  assert.ok(Math.abs(lm.platformAt(deck.x, deck.z) - deck.y) < .002, 'plinth surface');
  assert.ok(!coll.push(deck, .35, deck.y + .5), 'clear plinth edge');
  const blocked = h => !!coll.push(world(1.9 * u, h, lz + 1.9 * v), .35, group.position.y + h);
  assert.ok(blocked(rim - .01) && !blocked(rim + .01), 'collision meets the granite lip');
  const top = level(ray('stone', 1.5 * u, 1, lz + 1.5 * v, 0, -1));
  assert.ok(Math.abs(top - floor - .75) < .002, 'granite height');
  const face = ray('stone', 2.5 * u, rim - .32, lz + 2.5 * v, -u, 0, -v);
  assert.ok(Math.abs(2.5 - face.distance - 2.05) < .019, 'outer radius');
  const wall = ray('accent', .7 * u, rim - .07, lz + .7 * v, u, 0, v);
  assert.ok(Math.abs(.7 + wall.distance - 1.18 * (i % 2 ? 1 : Math.cos(Math.PI / 8))) < .002, 'octagon');
}
assert.ok(!coll.push(world(0, rim + 1, lz), .35, group.position.y + rim + 1), 'flight clearance');
const stripe = h => red(ray('stone', 0, rim - h, lz + 3, 0, 0, -1));
assert.ok(stripe(.21) < stripe(.24), 'inscription in stone');
const flame = ray('glow', .08, 1, lz, 0, -1).object.material;
lm.setTod({ id: 'noon' });
const day = flame.emissiveIntensity;
lm.setTod({ id: 'night', dark: 1 });
assert.ok(flame.emissiveIntensity > day);
lm.dispose();
console.log('[PASS] Peace Gate passage, wing supports, lighting and flame');
