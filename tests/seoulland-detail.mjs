// Run offline with node tests/seoulland-detail.mjs. The existing ride-boarding
// test sweeps the apron and rails. This checks the higher plate, paint and eye.
import assert from 'node:assert/strict';
import { Vector3, Triangle, Ray } from 'three';
import { build } from '../public/rides/regional/seoulland.js';
import { topSpin } from '../public/rides/regional/top-spin.js';
import { nameplate } from '../public/rides/regional/top-detail.js';
import { pieces } from '../public/rides/regional/parts.js';

const { value: data, move } = build(), { index, pos, normal, head } = data;
const bytes = move.reduce((n,b) => n + b.byteLength, 0);
assert.deepEqual(head.parts.map(p => p.name), ['top','arms','bench','front','rear']);
assert.ok(index.length / 3 < 9000 && bytes < 720000);
const tri = new Triangle(), v = new Vector3(), normalAt = new Vector3();
let eyeGap = Infinity;
const idle = topSpin.pose({ on:true, t:0 }), hinge = idle.arms.p[1];
const travel = hinge - idle.bench.p[1], eye = new Vector3(), ray = new Ray(eye, new Vector3(0,0,1));
const groups = Object.fromEntries(head.parts.map(p => [p.name, []]));
let radius = 0;
for (const [i,part] of head.parts.entries()) {
  const [a,b] = part.verts;
  const offset = part.name === 'top' || part.name === 'arms' ? 0 : travel + Math.hypot(
    idle[part.name].p[1]-idle.bench.p[1], idle[part.name].p[2]-idle.bench.p[2]);
  if (part.name !== 'top') for (let j=a; j<b; j++) radius = Math.max(radius, offset + Math.hypot(pos[3*j+1], pos[3*j+2]));
  for (let k=0; k<index.length; k+=3) if (index[k] >= a && index[k] < b) {
    const j = index[k];
    assert.equal(data.bone[4*j], i);
    tri.a.fromArray(pos,3*j); tri.b.fromArray(pos,3*index[k+1]); tri.c.fromArray(pos,3*index[k+2]);
    normalAt.fromArray(normal,4*j).normalize();
    assert.ok(tri.getNormal(v).dot(normalAt) > .9, part.name + ' triangle ' + k/3);
    if (offset) groups[part.name].push(tri.clone());
  }
}
// The full radius includes even the free rolls, the lift of the bars and every
// midway angle. The nearest point of the sign is its upper inside edge.
const plate = pieces(); plate.part('plate'); nameplate(plate);
const { pos: points } = plate.pack().value;
let nearest = Infinity, landing = Infinity;
for (let i=0; i<points.length; i+=3) {
  const x = points[i], y = points[i+1], z = points[i+2];
  assert.ok(x >= -topSpin.deck[0]/2 && x < topSpin.gate[0]-1.25 && z <= topSpin.deck[1]/2 && z>5.5);
  nearest = Math.min(nearest, Math.hypot(hinge-y,z)); landing = Math.min(landing, Math.hypot(x-topSpin.gate[0],z-topSpin.gate[1]));
}
assert.ok(landing > 2.1 && nearest > radius+.3);
// Work in bench coordinates. Changing the angle of an axle moves the camera
// and the whole car together. Only the two restraint bones move independently.
for (const left of [2,2.6,3.2]) {
  const pose = topSpin.pose({ on:false, t:0, left });
  for (const name of ['bench','front','rear']) {
    const { p, q } = pose[name];
    const axis = new Vector3(1,0,0), angle = 2*Math.atan2(q[0],q[3]);
    for (const src of groups[name]) {
      tri.copy(src);
      for (const a of [tri.a,tri.b,tri.c]) {
        a.applyAxisAngle(axis,angle);
        a.y += p[1]-idle.bench.p[1]; a.z += p[2]-idle.bench.p[2];
      }
      const lo = Math.min(tri.a.x,tri.b.x,tri.c.x)-.3, hi = Math.max(tri.a.x,tri.b.x,tri.c.x)+.3;
      for (const seat of topSpin.seats) {
        if (seat.p[0] < lo || seat.p[0] > hi) continue;
        eye.fromArray(seat.p); eye.y += .72; eye.z += .12;
        eyeGap = Math.min(eyeGap, tri.closestPointToPoint(eye,v).distanceTo(eye));
        if (ray.intersectTriangle(tri.a,tri.b,tri.c,false,v)) assert.ok(v.distanceTo(eye) > .45);
      }
    }
  }
}
assert.ok(eyeGap > .11);
console.log('Top Spin', index.length/3, 'triangles,', bytes, 'bytes. Plate to sweep, gate and eye clearance (m):', nearest-radius, landing, eyeGap);
