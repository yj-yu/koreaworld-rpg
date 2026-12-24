// The full map takes a click on the National Museum name to the model origin.
// Compare the walking surface there and on both approaches with the visible steps.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Scene, Vector3 } from 'three';
import '../scripts/lib/world-static.mjs';

const catalog = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
catalog.meta = catalog.meta.filter(m => m.id === 'national-museum');
globalThis.fetch = async () => Response.json(catalog);
globalThis.document = { createElement: () => ({ getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }),
}) }) };
const { createLandmarkManager, NMK_SPEC: spec } = await import('../src/landmarks/index.js');
const lm = createLandmarkManager({ scene: new Scene(), heightAt: () => 27 });
const entry = lm.get('national-museum');
const initial = lm.platformAt(entry.x, entry.z) - entry.y;
await lm.ensureNear(entry);
lm.update(entry);
entry.nearGroup.updateMatrixWorld(true);

const down = new Vector3(0, -1, 0);
function tread(x, z) {
  const ray = new Vector3(x, 4, z).applyAxisAngle(new Vector3(0, 1, 0), spec.ry);
  ray.add(entry.nearGroup.position);
  const hit = new Raycaster(ray, down).intersectObjects(entry.nearGroup.children, false)[0];
  assert.ok(hit, 'missing rendered tread');
  const y = lm.platformAt(ray.x, ray.z);
  assert.ok(Math.abs(hit.point.y - y) < .001, 'walkable tread at ' + [x, z] + ', mesh ' + hit.point.y + ', floor ' + y);
  return y - entry.y;
}
assert.ok(Math.abs(tread(0, 0) - 1.36) < .001, 'middle step at map destination');
assert.ok(Math.abs(initial - 1.36) < .001, 'available before the detailed model loads');
for (const w of [spec.east, spec.west]) {
  const edge = w.dir > 0 ? w.x0 : w.x1;
  const z = (w.z0 + w.z1) / 2;
  assert.ok(tread(edge - w.dir, z) > 2.2, 'upper landing');
  for (let i = 0; i < 5; ++i) {
    const x = edge - w.dir * (2.4 + .75 * i);
    assert.ok(Math.abs(tread(x, z) - (2.2 - .42 * i)) < .001, 'step ' + i);
  }
}
assert.equal(lm.platformAt(entry.x - 30, entry.z), -Infinity, 'courtyard remains open');

// Sightlines from the open plaza. Use front faces only, as in play.
const up = new Vector3(0, 1, 0);
function look(x, y, z, dx, dy, dz, far = 60) {
  const local = (a, b, c) => new Vector3(a, b, c).applyAxisAngle(up, spec.ry);
  const origin = local(x, y, z).add(entry.nearGroup.position);
  return new Raycaster(origin, local(dx, dy, dz), 0, far).intersectObjects(entry.nearGroup.children, false)[0];
}
const [, cx, ceiling, cz, width, , depth] = spec.sky[2];
for (const dir of [-1, 1]) {
  for (const x of [cx - 16, cx, cx + 16]) for (const y of [1.7, 18])
    assert.ok(!look(x, y, cz, 0, 0, dir, 65), 'north-south opening');
  const door = look(cx, 3.8, 4, dir, 0, 0);
  assert.equal(door?.object.material, lm.mats.glass, 'glazed lobby doors');
  assert.ok(Math.abs(door.distance - width / 2 - .17) < .01, 'door just behind collision boundary');
  const bay = look(cx, 17, 4, dir, 0, 0);
  assert.equal(bay?.object.material, lm.mats.glass, 'upper glazing faces the court');
  assert.ok(bay.distance < door.distance - .85);
  const eave = look(cx + dir * (width / 2 - 3), 4, 4, 0, 1, 0);
  assert.ok(eave && Math.abs(eave.distance - 2.12) < .01, 'shelter above steps');
}
const probe = ceiling - 1.5; // above the tops of both curved and flat screens
for (let i = 0; i < 12; i++) for (let j = 0; j < 10; j++) {
  const x = cx + width * ((i + .5) / 12 - .5), z = cz + depth * ((j + .5) / 10 - .5);
  const lamp = look(x, probe, z, 0, 1, 0);
  const field = look(x + 1, probe, z, 0, 1, 0);
  const bevel = look(x + width / 24 - .13, probe, z, 0, 1, 0);
  assert.equal(lamp?.object.material, lm.mats.glow, 'recessed light');
  assert.equal(field?.object.material, lm.mats.dark, 'closed soffit');
  assert.equal(bevel?.object.material, lm.mats.stone, 'inward-facing splay');
  assert.ok(bevel.distance < lamp.distance && lamp.distance < field.distance);
  assert.ok(bevel.distance + probe > ceiling - .61 && field.distance + probe < ceiling);
}
// Include the overhang beyond the gridded section on both long sides.
for (const z of [-25.3, 37.4]) {
  const eave = look(cx, 1.7, z, 0, 1, 0);
  assert.ok(eave && eave.distance < 33);
}
lm.dispose();
console.log('[PASS] Museum map destination, both flights of stairs and upper landings');
