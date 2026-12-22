// Verify both packed LODs and the movable player doors against the shipped geometry.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadFleetPack, loadTrafficPack, create, parkedGeometry } from '../src/fleet/models.js';
import { setFleetSpecs } from '../src/fleet/specs.js';
const read = p => fs.readFileSync('public/' + p);
globalThis.fetch = async url => new Response(read(url.replace('fleet-core', 'fleet-pack')));
setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs);
await loadFleetPack('models/fleet-pack.fmb');
await loadTrafficPack('models/traffic-pack.fmb');
for (const id of ['sedan_c', 'sedan_l', 'sedan_mid', 'suv_c', 'suv_mid', 'kcar_box']) {
  const root = create(id);
  for (let i = 0; i < 4; i++) {
    const door = root.getObjectByName('door-' + i);
    const { position: p, color: c } = door.geometry.attributes;
    let trim = 0; // the dark frame around the moving glass (chrome on the sedans)
    for (let j = 0; j < p.count; j++) {
      const y = p.getY(j) + door.position.y, r = c.getX(j), b = c.getZ(j);
      if (y > 1.04 && (r > .06 && b > r || r < .014 && b > r)) trim++;
    }
    assert.ok(trim >= 4, id + ' moving window surround ' + i);
  }
  const parked = parkedGeometry(id, 0xf2f4f7);
  // The street car is the drivable car, triangle for triangle (2026-12-22 redesign), and fits 16-bit indices.
  let tris = 0;
  root.traverseVisible(o => { if (o.isMesh && o.geometry.attributes.color) tris += o.geometry.index.count / 3; });
  assert.equal(parked.index.count / 3, tris, id + ' street and drivable triangles');
  // Beyond 60 m the same car without sub-pixel detail: same outline, a quarter of the triangles or fewer.
  const far = parkedGeometry(id, 0xf2f4f7 + '~far');
  for (const g of [parked, far]) g.computeBoundingBox();
  for (const k of ['min', 'max']) for (const a of ['x', 'y', 'z']) assert.ok(Math.abs(parked.boundingBox[k][a] - far.boundingBox[k][a]) < .07, `${id} far outline ${k}.${a}`);
  assert.ok(far.index.count * 4 < parked.index.count, id + ' far triangles');
  assert.ok(parked.attributes.position.count < 65536 && tris < 14000, id + ' traffic triangles');
}
// Near street cars use the same traffic-pack geometry (seoul-traffic.glb removed 2026-12-19), checked above.
console.log('Passenger trim OK');
