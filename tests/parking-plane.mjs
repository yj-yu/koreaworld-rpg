import assert from 'node:assert/strict';
import { Euler, Vector3 } from 'three';
import { parkingPlane } from '../src/traffic/parking-plane.js';

const v = { len: 5.035, wid: 1.88, motion: new Float64Array(14) };
const m = v.motion;
m[4] = 986.75; m[5] = 251.223; m[6] = 1690.75;
const flat = () => m[5];
const ground = (x, z) => m[5] - .21 * (x-m[4]) - .17 * (z-m[6]);
for (const yaw of [0, 1.694, Math.PI, 4.761]) {
  m[9] = yaw;
  const { pitch, roll, lift } = parkingPlane(v, ground);
  const rotation = new Euler(pitch, yaw, roll, 'YXZ');
  for (const x of [-.77,.77]) for (const z of [-1.46,1.46]) {
    const p = new Vector3(x,0,z).applyEuler(rotation);
    assert.ok(Math.abs(m[5]+lift+p.y-ground(m[4]+p.x,m[6]+p.z)) < 1e-6);
  }
}
const deck = { roadAt(x,z,limit,ref) { assert.equal(ref,m[5]); return flat(); } };
assert.equal(parkingPlane(v,ground,deck).roll, 0);
assert.equal(parkingPlane(v,()=>0), null);
assert.equal(parkingPlane(v,x=>flat()+(x>m[4]?4:0)), null);
assert.deepEqual(parkingPlane(v,ground,{roadAt:()=>-Infinity}),parkingPlane(v,ground));
