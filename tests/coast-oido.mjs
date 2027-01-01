// Oido. Exercise a real walker, the raised deck and the landward entrance on a sloping coast.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { build, samples } from '../public/coast/oido.js';

const xz = (lat, lon) => [(lon-126.978)*88237.38064104556, (37.5665-lat)*110950];
const [x,z] = xz(37.34563,126.68747), yaw = -Math.atan2(75.6,257.8), c = Math.cos(yaw), s = Math.sin(yaw);
const at = (u,v) => [x+c*u+s*v,z-s*u+c*v];
// Simplified profile of the local 10 m terrain grid. Top of the seawall rises towards the pier.
const ground = (X,Z) => Math.max(0, 4.58 + .035*((X-x)*s+(Z-z)*c) + .53*Math.min(0,(X-x)*c-(Z-z)*s+5));
const readings = new Map(samples({ xz }).map(p => [String(p),ground(...p)]));
const { mesh,solids } = build({ THREE,x,z,xz,height: (...p) => readings.get(String(p)) });
assert.ok(mesh.isMesh && mesh.children.length === 0 && mesh.material.vertexColors && !mesh.material.map);
const g = mesh.geometry;
g.computeBoundingBox();
assert.ok(Math.abs(g.boundingBox.max.y-21.389)<1e-4);
assert.ok(g.index.count/3 < 13000 && readings.size <= 40);
assert.ok(solids.some(p => p.walkableRoof && Math.abs(p.top-mesh.position.y-14.4)<1e-5));
for (const b of solids) {
  assert.ok(b.bottom < b.top);
  for (let i=0, n=b.pts.length; i<n; i++) {
    const [u,v] = b.pts[i], [a,d] = b.pts[(i+1)%n], [j,k] = b.pts[(i+2)%n];
    assert.ok(u >= b.x0 && u <= b.x1 && v >= b.z0 && v <= b.z1);
    assert.ok((a-u)*(k-v) > (d-v)*(j-u), 'convex, positive winding');
  }
}

const coll = new ChunkCollider(), decks = coll.solids = createSolids();
const walls = solids.filter(p => !p.walkableRoof).map(p => ({ ...p,low:p.bottom,pts:p.pts.flat() }));
const parts = solids.filter(p => p.walkableRoof).map(p => ({ ...p,low:p.bottom,pts:p.pts.map(([u,v]) => [u-x,v-z]) }));
const platform = decks.add(parts);
decks.move(platform,x,0,z,0,1);
coll.addExtra(walls);
const surface = (u,v,h,r) => Math.max(ground(u,v),decks.top(u,v,h+r));
const person = new THREE.Group(), st = { pos:new THREE.Vector3(),walkPhase:0 };
for (const limb of ['ll','rl','la','ra']) person.userData[limb] = new THREE.Group();
const { updateWalk } = createWalking([coll,st,{}, {},new Set(),new THREE.Vector3()],
  [ground,surface,()=>{},()=>person], { t:[],lsK:[] });

function walk(a,b,endU,endV,blocked=false) {
  const [X,Z] = at(a,b), [U,V] = at(endU,endV), d = Math.hypot(U-X,V-Z), steps = Math.ceil(d/.07);
  const yaw = Math.atan2(U-X,V-Z);
  Object.assign(st,{yaw,camYaw:yaw-Math.PI,onGround:true,vy:0});
  const start = surface(X,Z,ground(X,Z),.48), p = st.pos.set(X,start,Z);
  for (let i=0;i<steps;i++) {
    const last = p.y;
    updateWalk(d/(1.4*steps),true);
    assert.ok(p.y-last < .4, 'no jump');
  }
  const miss = Math.hypot(p.x-U,p.z-V);
  assert.ok(blocked ? miss>2 : miss<.01);
  return p.y-start;
}
assert.ok(Math.abs(walk(-5.5,13.84,9.3,13.84)-27*.153)<.001);
walk(15,5.6,-8,5.6);
walk(13,-11,13,27);
walk(9,0,0,0,true);
walk(-5,0,-15,0,true);
decks.remove(platform);
coll.removeExtra(walls);
assert.equal(decks.top(x,z,Infinity),-Infinity);
assert.equal(coll.extra.length,0);
mesh.geometry.dispose();
mesh.material.dispose();
console.log('Oido coastal walk passed');
