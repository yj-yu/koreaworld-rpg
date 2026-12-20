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
lm.dispose();
console.log('[PASS] Museum map destination, both flights of stairs and upper landings');
