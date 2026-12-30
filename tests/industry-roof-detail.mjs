import assert from 'node:assert/strict';
import { make } from '../public/props/industry.js';

const industry = make({ isBldg: () => true });
function roof(pts, ridge) {
  const it = industry.placeSteps({ coll: [{ k: 6, top: 13, pts, ridge }], H: () => 0, rd: () => true });
  const result = it.next();
  assert(result.done);
  return result.value;
}

// The narrow end used to stick out over the wall. Include the thickness of the
// inclined panel when checking the clearance to all four edges.
for (const pts of [[0,0, 160,0, 157,46, 2,48], [0,0, 2,48, 157,46, 160,0], [0,0, 0,160, 46,157, 48,2]]) {
  const parts = roof(pts);
  assert(parts.length && parts.length <= 36);
  for (const { x, z, yaw, pz = 0, s } of parts) {
    assert(Math.sin(yaw) >= Math.SQRT1_2 - 1e-6);
    const hx = (Math.cos(pz) * s[0] + Math.sin(pz) * s[1]) / 2, hz = s[2] / 2;
    for (const u of [-hx,hx]) for (const v of [-hz,hz]) {
      const px = x + Math.cos(yaw) * u + Math.sin(yaw) * v;
      const pzWorld = z - Math.sin(yaw) * u + Math.cos(yaw) * v;
      let side;
      for (let i = 0; i < 8; i += 2) {
        const j = (i + 2) % 8, dx = pts[j] - pts[i], dz = pts[j+1] - pts[i+1];
        const gap = (dx * (pzWorld - pts[i+1]) - dz * (px - pts[i])) / Math.hypot(dx, dz);
        side ??= Math.sign(gap);
        assert(gap * side >= .3);
      }
    }
  }
}

// Both pitches of the two mapped Asan halls. The same building away from the
// site, or a hipped roof, must not receive the installation.
for (const [x,z,w,d] of [[-9445,79509,160,180],[-9177,79740,258,240]]) {
  const pts = [x-w/2,z-d/2, x+w/2,z-d/2, x+w/2,z+d/2, x-w/2,z+d/2];
  const ridge = w > d ? [x-w/2,z,x+w/2,z,2,d/2,0] : [x,z-d/2,x,z+d/2,2,w/2,0];
  const panels = roof(pts, ridge);
  assert.equal(panels.length,32);
  for (const p of panels) {
    const cross = w > d ? p.z-z : p.x-x;
    assert(Math.abs(p.y - (13.19 - 2 * Math.abs(cross) / ridge[5])) < 1e-6);
    assert(Math.abs(Math.tan(p.pz) + 2 / ridge[5]) < 1e-6);
    assert(Math.abs(p.x-x) < w/2 && Math.abs(p.z-z) < d/2);
  }
  assert(!roof(pts, [...ridge.slice(0,6),10]).length);
  assert(!roof(pts.map(v => v+500), ridge.map((v,i) => i<4 ? v+500 : v)).length);
}
