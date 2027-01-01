// Exercise the streamed near mesh with its own collisions and the shipped DEM.
import assert from 'node:assert/strict';
import { Raycaster, Vector3, ShaderLib } from 'three';
import { studioRooms } from '../public/props-ext/office-rooms.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const coll = new ChunkCollider();
const { lm, models } = await loadLandmarks(coll, m => m.id === 'dmc-mbc', heightAt);
const entry = lm.get('dmc-mbc');
await lm.ensureNear(entry);
lm.update(entry);
const group = entry.nearGroup, up = new Vector3(0, 1, 0);
group.updateMatrixWorld(true);
assert.equal(group.children.length, 4);
assert.ok(group.children.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0) <= 5200);
const local = (x, y, z) => new Vector3(x, y, z).applyAxisAngle(up, models.specs.DMC_MBC_SPEC.ry);
const world = (x, y, z) => local(x, y, z).add(group.position);
function ray(x, y, z, dy = 0, dz = -1) {
  return new Raycaster(world(x, y, z), local(0, dy, dy ? 0 : dz), 0, 40)
    .intersectObjects(group.children, false)[0];
}
function expect(hit, mat, distance, label) {
  assert.ok(hit && hit.object.material === lm.mats[mat], label);
  assert.ok(Math.abs(hit.distance - distance) < .01, label + ' at ' + hit.distance);
}

// Approach all six door pairs from the plaza. The sills sit just above grade.
for (const [cx, y, z] of [[-3, -.43, 14], [27, -2.04, 29]]) {
  assert.ok(coll.hits(world(cx, y, z - .1), .4), 'door on collision boundary');
  for (const u of [-3.85, -2.15, -.85, .85, 2.15, 3.85]) {
    const x = cx + u;
    expect(ray(x, y + 1.6, z + 5), 'glass', 4.62, 'door');
    expect(ray(x, y + 2.5, z + 2.5, 1), 'metal', 1.37, 'canopy underside');
    const sill = ray(x, y + .04, z + .61, -1);
    expect(sill, 'metal', .04, 'sill');
    const p = sill.point, rise = p.y - heightAt(p.x, p.z);
    assert.ok(rise >= 0 && rise < .20, 'step ' + rise);
    for (const v of [.8, 2, 4]) {
      assert.ok(!coll.hits(world(x, y, z + v), .4), 'approach collision');
      assert.ok(!ray(x, y + 1.8, z + v, -1), 'obstruction below eye level');
    }
  }
}
for (const x of [-42, -34]) {
  expect(ray(x, .46, 18), 'metal', 4.88, 'radio desk');
  expect(ray(x + .25, .91, 18), 'metal', 5.295, 'cue monitor');
  expect(ray(x, .82, 18), 'glow', 5.275, 'monitor light');
  for (const s of [-1, 1]) {
    expect(ray(x + s * 1.46, 1.17, 18), 'glow', 5.805, 'microphone light');
    expect(ray(x + s * 1.46, 1.34, 18), 'metal', 5.81, 'microphone');
    expect(ray(x + s * 1.695, .865, 18), 'metal', 5.614, 'boom');
  }
}

// Both sides of each truss, the view through the gap and the two roof planes.
for (let i = 0; i < 6; i++) {
  const x = -17 + 6 * i;
  for (const y of [7, 11, 15, 19, 23])
    expect(ray(x, y, 20), 'glass', 6 + .2 * (y - 5), 'sloped atrium');
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) for (const f of [.11, .5, .95])
      expect(ray(x + t * 3 * (1 - f), 38.66 + 9.02 * f, 9 * s, 0, -s), 'metal', 2.33, 'diagonal');
    for (const y of [25.2, 31, 37.8]) assert.ok(!ray(x, y, 15 * s, 0, -s), 'bridge opening');
    expect(ray(x, 26, s * 5.6, -1), 'metal', 1, 'atrium roof');
    expect(ray(x, 26, s * 5.6, 1), 'metal', 12, 'bridge underside');
    expect(ray(x, 50, s * 5.6, -1), 'metal', 1.55, 'bridge roof');
  }
}
// The western slit between the two footprints must stay open to the ground.
assert.ok(!ray(-19.4, 26, .7, -1));
for (const x of [-19.68, 15.91]) expect(ray(x, 37.6, 5.5, 1), 'metal', .4, 'bridge abutment');
for (const s of [-1, 1]) expect(ray(-2, 26, s * 4.8, 1), 'glow', 11.93, 'bridge light');
expect(ray(-37.12, 70, -3.03, -1), 'metal', 2.112, 'dish interior');
expect(ray(34, 81, 2, -1), 'glow', .95, 'mast beacon');
// A single office spans two panes on the plaza side of the eastern
// tower. The entrance, the inclined atrium and the roof stay clear.
const windows = [];
studioRooms(group, world(34, 10, 36), (x, y, z, rx, rz, w, h) => {
  const at = new Vector3(x, y, z).sub(group.position).applyAxisAngle(up, -models.specs.DMC_MBC_SPEC.ry);
  assert.ok(at.y > 5 && Number.isFinite(w) && h > 0);
  if (Math.abs(at.z - 29) < .01) {
    assert.ok(Math.abs(w - 6) < .01 && Math.abs(h - 5.1 * .71) < .01);
    windows.push(at);
  }
});
assert.equal(windows.length, 60);
assert.deepEqual(windows.filter(q => q.y < 6).map(q => Math.round(q.x)), [19, 25, 31, 37, 43, 49]);
assert.ok(ray(26.15, 0, 34).uv.x < -18);
assert.ok(ray(-42, 2.5, 20).uv.x >= 0);
assert.ok(ray(-17, 11, 20).uv.x < 0);
studioRooms(group, world(450, 5, 80), () => assert.fail('distant rooms'));
const pass = { ...ShaderLib.standard, uniforms: {} };
lm.mats.glass.onBeforeCompile(pass, { isWebGLRenderer: true });
assert.ok(pass.uniforms.uRooms && pass.uniforms.uTrace);
assert.equal(pass.fragmentShader.split('vec3 officeInterior(').length, 2);
lm.dispose();
console.log('[PASS] DMC MBC entrances, radio studio, bridge and roofs');
