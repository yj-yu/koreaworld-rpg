// Regional bus and coach doorways sit on the vehicle flank (gpu-a shots-1211-f section 3: the front door panel stuck out of the flank
// and reached near the ground, reading as a board). public/traffic-ext/regional.js busDoors against the shuttle model both share:
// the doorway's outer face within 2 cm outside the flank at the door, its bottom at or above the floor line (0.44 m), on the kerb side.
// Run: node tests/korea-bus-door-fit.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { loadTrafficPack, parkedGeometry } from '../src/fleet/models.js';
import { busDoors, busDwell } from '../public/traffic-ext/regional.js';

const ROOT = process.cwd();
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
await loadTrafficPack('models/traffic-pack.fmb');
const flankAt = (g, z) => { const P = g.attributes.position.array; let m = 0; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 2] - z) < 0.6 && P[i + 1] > 0.5 && P[i + 1] < 2.4) m = Math.max(m, Math.abs(P[i])); return m; };
const geo = { bus: parkedGeometry('shuttle'), coach: parkedGeometry('shuttle', 'coach') };
const scene = new THREE.Scene(), edge = { kr: 1, id: 7 };
// a bus and a coach standing mid-dwell, heading at an angle, at the origin and 30 m away
const mk = (hw, x, yaw) => { const a = { kind: hw ? 'coach' : 'blueBus', isBus: !hw, hw, active: true, edge, slot: hw ? 3 : 1, len: hw ? 12 : 11, wid: 2.5, motion: new Float64Array(14) }; const m = a.motion; busDwell(a, edge); m[2] = a._dw / 2; m[4] = x; m[5] = 0; m[6] = 0; m[7] = Math.sin(yaw); m[8] = Math.cos(yaw); m[9] = yaw; return a; };
const A = [mk(false, 0, 0.6), mk(true, 30, -1.1)];
busDoors(THREE, scene, A);
const D = scene.getObjectByName('regional-bus-doors'), M = new THREE.Matrix4(), corner = new THREE.Vector3();
assert.equal(D.count, 3, 'two doorways on the bus, one on the coach');
let n = 0;
for (let i = 0; i < D.count; i++) {
  D.getMatrixAt(i, M);
  const c = new THREE.Vector3().setFromMatrixPosition(M), a = A.find(a => Math.hypot(a.motion[4] - c.x, a.motion[6] - c.z) < 8), m = a.motion;
  // door corners in the vehicle frame: x across (right of travel positive), y up, z along
  let xmax = 0, ymin = 9, zc = 0;
  for (const sx of [-0.5, 0.5]) for (const sy of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) {
    corner.set(sx, sy, sz).applyMatrix4(M);
    const dx = corner.x - m[4], dz = corner.z - m[6], right = dx * -m[8] + dz * m[7], along = dx * m[7] + dz * m[8];
    xmax = Math.max(xmax, right); ymin = Math.min(ymin, corner.y - m[5]); zc += along / 8;
  }
  const fl = flankAt(a.hw ? geo.coach : geo.bus, zc);
  console.log(`[info] ${a.hw ? 'coach' : 'bus'} doorway at ${zc.toFixed(2)} m along: outer face ${xmax.toFixed(3)} m right of the axis, flank ${fl.toFixed(3)} m, bottom ${ymin.toFixed(2)} m`);
  assert.ok(xmax > 0, 'doorway on the kerb (right) side');
  assert.ok(xmax <= fl + 0.02 && xmax >= fl, 'doorway flush with the flank (at most 2 cm out)');
  assert.ok(ymin >= 0.44, 'doorway starts at the floor line');
  n++;
}
assert.equal(n, 3);
console.log('[PASS] doorways sit on the flank from the floor line up');
console.log('=== KOREA BUS DOOR FIT TESTS PASSED ===');

const attr = D.instanceMatrix, version = attr.version;
attr.clearUpdateRanges();
busDoors(THREE, scene, A);
assert.equal(attr.version, version, 'no new upload while doors stay fully open');
A[0].motion[2] = .25;
busDoors(THREE, scene, A);
assert.equal(attr.version, version + 1, 'closing changes the panel width');
assert.deepEqual(attr.updateRanges, [{start:0, count:48}]);
busDoors(THREE, scene, [A[1]]);
assert.equal(D.count, 1);
assert.deepEqual(attr.updateRanges, [{start:0, count:16}], 'coach moves into slot zero');
busDoors(THREE, scene, null);
assert.equal(D.count, 0);
busDoors(THREE, scene, [A[1]]);
assert.equal(attr.version, version + 3, 'showing a previously hidden slot republishes it');
