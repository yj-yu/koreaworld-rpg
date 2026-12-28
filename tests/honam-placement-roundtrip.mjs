// Replaying regional placement must keep the walkable approaches already in play.
// Scope this to their own overrides so a separate new placement can still be staged.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildHonamPatch, HONAM_OVERRIDES } from '../scripts/patches/place-honam-landmarks.mjs';

const gate = 'suncheon-naganeupseong-gate', icc = 'civic-jeju-icc';
const ids = [gate, icc, 'iksan-jewelry-museum'];
const files = buildHonamPatch([], Object.fromEntries(ids.map(id => [id, HONAM_OVERRIDES[id]])));
const sites = JSON.parse(files['public/data/landmarks-meta.json']).meta;
const entrance = sites.find(s => s.id === icc);
assert.equal(entrance.coll.length, 15, 'ICC Jeju ramp must not revert to a solid box');
assert.equal(entrance.plat.length, 2);
const south = sites.find(s => s.id === gate);
// Platforms are in world axes relative to the anchor. The corner of the
// south gate is (-5.3, -9.05) in the mesh. Rotating the gate must move it too.
const [x,z] = south.plat[0].pts[0], c = Math.cos(south.ry), s = Math.sin(south.ry);
assert.ok(Math.hypot(x + 5.3*c + 9.05*s, z + 9.05*c - 5.3*s) < .008, 'gate deck lost its yaw');
for (const [file, out] of Object.entries(files))
  assert.ok(readFileSync(new URL('../' + file, import.meta.url), 'utf8') === out, 'unexpected change to ' + file);
console.log('PASS Honam placement keeps the Suncheon gate, the ICC approach and the Iksan museum intact');
