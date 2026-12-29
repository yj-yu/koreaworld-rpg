import assert from 'node:assert/strict';
import { parkedSpots } from '../public/traffic-ext/parked-spots.js';

// The player stands on a tile seam. Both tiles contain eligible cars,
// cars outside the circle and a truck which cannot be a school van.
const q = 6000 / 40000;
function tile(start, rows) {
  const view = new DataView(new ArrayBuffer(8 + rows.length * 6));
  view.setUint32(0, 0x4b504c41, true);
  view.setUint32(4, rows.length, true);
  rows.forEach(([x, z, kind], i) => {
    const o = 8 + i * 6;
    view.setUint16(o, Math.round((x - start) / q), true);
    view.setUint16(o + 2, Math.round(z / q), true);
    view.setUint8(o + 5, kind);
  });
  return view;
}
const calls = [];
const ctx = {
  PK_K: Array(16).fill(0), krN: true, eachNear() {}, px: 0, pz: 300,
  pkT: new Map([
    ['parking-kr-1,0', tile(-6000, [[-169.95, 300, 0], [-170.1, 300, 0], [-150, 420, 0]])],
    ['parking-kr0,0', tile(0, [[0, 300, 1], [60, 300, 6], [0, 470.1, 1], [180, 300, 0]])],
  ]),
  pkL: {}, parked: {}, hashSeed: () => 0,
  pkClr: () => false, pkBed: () => false, unseen: () => false,
  hagwonNear(x, z) { calls.push([x, z]); return true; },
};
const [day] = parkedSpots(ctx);
assert.equal(day.flat().length, 3);
assert.equal(calls.length, 0);
const [evening] = parkedSpots({ ...ctx, eve: true });
assert.deepEqual(evening[15], [...day[0], ...day[1]]);
assert.deepEqual(evening[6], day[6]);
assert.equal(evening.flat().length, 3);
assert.deepEqual(calls, evening[15].map(row => row.slice(1, 3)));

// The radius is strict, also for points exactly on the x and z axes.
for (const [px, pz] of [[170, 300], [-170, 300], [0, 130], [0, 470]]) {
  calls.length = 0;
  parkedSpots({ ...ctx, px, pz, eve: true });
  assert.ok(!calls.some(([x, z]) => x === 0 && z === 300));
}
console.log('[PASS] Regional parking candidate radius and evening school vans');
