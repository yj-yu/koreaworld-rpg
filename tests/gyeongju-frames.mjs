// Check the packed surfaces. The wheel spins about local Y, then the whole arm turns
// about X. Therefore every point of the gondola stays inside the same X slab and
// outside the same cylinder about the pivot, even between frames.
import assert from 'node:assert/strict';
import { Ray, Vector3 as V } from 'three';
import { build } from '../public/rides/regional/gyeongju.js';
import { tornado, klake } from '../public/rides/regional/pendulum.js';

const file = build(), { head, pos, index, lamps } = file.value;
assert.equal(head.parts.length,17);
assert.ok(index.length < 30000 && file.move.reduce((n,b) => n+b.byteLength, 0) < 800000);
const point = i => new V().fromArray(pos,3*i);
for (const { kind, arm, deck, gate } of [tornado,klake]) {
  const section = suffix => head.parts.find(p => p.name === kind + suffix).verts;
  const h = arm + 2.36;
  let radius = 0, inner = arm;
  for (const suffix of ['-disc','-disc-bars']) {
    const [a,b] = section(suffix);
    for (let j = a; j < b; j++) {
      const {x,y,z} = point(j);
      radius = Math.max(radius,Math.hypot(x,z));
      inner = Math.min(inner,arm-y-(suffix.endsWith('bars') ? .62 : 0));
    }
  }
  const [a,b] = section('');
  const faces = [];
  let lampsOnSign = 0;
  for (let j = a; j < b; j++) {
    const {x,y,z} = point(j);
    assert.ok(Math.abs(z) <= deck[1]/2+.011 && Math.abs(x) <= deck[0]/2+.011 && x-gate[0] > 2.1);
    const cell = Math.floor(lamps.uv[2*j]*lamps.glow.length/4);
    if (x < -4 && y > h-1 && lamps.glow[cell*4] === 255) lampsOnSign++;
  }
  const limit = radius + .08;
  let outer = 0;
  for (let j=0;j<index.length;j+=3) {
    if (index[j] < a || index[j] >= b) continue;
    const tri=[point(index[j]),point(index[j+1]),point(index[j+2])];
    if (tri.every(v => v.y < 2.6)) continue; // the boarding lanes have a separate clearance test
    faces.push(tri);
    // Clip the triangle to the slab. Testing just the ends misses a long inclined leg.
    for (const [k,p] of tri.entries()) {
      const q=tri[(k+1)%3], radial = v => Math.hypot(v.y-h,v.z);
      if (Math.abs(p.x)<=limit) outer=Math.max(outer,radial(p));
      for (const x of [-limit,limit]) if ((p.x-x)*(q.x-x)<0) {
        outer=Math.max(outer,radial(p.clone().lerp(q,(x-p.x)/(q.x-p.x))));
      }
    }
  }
  assert.ok(outer + .08 < inner, kind+' support overlaps the gondola sweep');
  assert.ok(lampsOnSign >= 48);
  // The announcement board faces the entrance. Its backing pin must stay behind it.
  const ray = new Ray(), hit = new V();
  let lo=Infinity,hi=-Infinity;
  for (const y of [-.4,0,.4]) for (let z=-2;z<=2;z+=.125) {
    ray.origin.set(gate[0],h+.14+y,z); ray.direction.set(1,0,0);
    let front=Infinity;
    for (const tri of faces) if (ray.intersectTriangle(...tri,true,hit)) front=Math.min(front,hit.x);
    lo=Math.min(lo,front+.2*y); hi=Math.max(hi,front+.2*y);
  }
  assert.ok(hi < -4 && hi-lo < .05, kind+' sign is missing or obstructed');
  console.log('PASS',kind, {radius, inner, outer, lampsOnSign, depth:hi-lo});
}
