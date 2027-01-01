// The service lane, glazed entrance and the 15.1 m road under the museum link.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { build, samples } from '../public/coast/oido-museum.js';

const xz = (lat, lon) => [(lon-126.978)*88237.38064104556, (37.5665-lat)*110950];
const [x,z] = xz(37.33553,126.69096), yaw = Math.atan2(13.3,45.4), c = Math.cos(yaw), s = Math.sin(yaw);
const at = (u,v) => [x+c*u+s*v,z-s*u+c*v];
// The coarse tile rises to the eastern hillside while the detailed road is flatter.
const ground = (X,Z) => 6.5 + .047*(X-x) + .03*(Z-z) + .056*Math.max(0,X-x-16);
const readings = new Map(samples({xz}).map(p => [String(p),ground(...p)]));
const {mesh,solids} = build({THREE,x,z,height:(...p) => readings.get(String(p))});
assert.ok(mesh.isMesh && !mesh.children.length && mesh.material.vertexColors && !mesh.material.map);
assert.ok(mesh.geometry.index.count/3 <= 3100 && readings.size <= 24 && solids.length <= 40);
mesh.updateMatrixWorld();
function checkOutline(b) {
  assert.ok(b.bottom < b.top);
  for (let i=0, n=b.pts.length; i<n; i++) {
    const [u,v] = b.pts[i], [a,d] = b.pts[(i+1)%n], [j,k] = b.pts[(i+2)%n];
    assert.ok(u >= b.x0 && u <= b.x1 && v >= b.z0 && v <= b.z1);
    assert.ok((a-u)*(k-v) > (d-v)*(j-u), 'convex, positive winding');
  }
}
solids.forEach(checkOutline);
// At this grade the corner of the flared wall passes the door plane.
const uphill = build({THREE,x,z,height:(X,Z) => .17*(X-x)});
uphill.solids.forEach(checkOutline);
uphill.mesh.geometry.dispose();
uphill.mesh.material.dispose();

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
  const yaw = Math.atan2(U-X,V-Z), p = st.pos.set(X,surface(X,Z,ground(X,Z),.48),Z);
  Object.assign(st,{yaw,camYaw:yaw-Math.PI,onGround:true,vy:0});
  for (let i=0;i<steps;i++) {
    const last = p.y;
    updateWalk(d/(1.4*steps),true);
    assert.ok(p.y-last < .4);
  }
  const miss = Math.hypot(p.x-U,p.z-V);
  assert.ok(blocked ? miss>2 : miss<.01);
}
walk(26,14,-19,14);
walk(-5.38,16.5,-5.38,8);
walk(-5.38,8,-5.38,4,true);
// Clearance across the curved highway, even at the lane edges closest to the arch.
for (const offset of [-7.5,0,7.5]) {
  for (let v=-16;v<=6;v+=.5) {
    const [X,Z] = at(61.6-.36*v+offset,v), y = ground(X,Z)+5;
    assert.equal(coll.push(new THREE.Vector3(X,y,Z),.35,y),null);
  }
}
const ray = new THREE.Raycaster();
// Use a ray below the overhang. Follow both segments of the tactile strip
// and the paving around the west corner. The upper storey is a separate floor.
for (const [u,v] of [[-5.38,8.1],[-5.38,12.5],[-5.38,13.4],[-10.8,11],[-14.5,11],[-19,12],[-22.82,-2.2]]) {
  const [X,Z] = at(u,v), limit = mesh.position.y+1.35;
  ray.ray.origin.set(X,limit,Z);
  ray.ray.direction.set(0,-1,0);
  const y = ray.intersectObject(mesh)[0].point.y;
  assert.ok(Math.abs(y-decks.top(X,Z,limit)) < .01);
}
for (const [u,v] of [[-5.38,12],[-17,-5],[2,6],[61,-6.72]]) {
  const [X,Z] = at(u,v);
  ray.ray.origin.set(X,mesh.position.y+28,Z);
  ray.ray.direction.set(0,-1,0);
  const y = ray.intersectObject(mesh)[0].point.y;
  assert.ok(Math.abs(y-decks.top(X,Z,Infinity)) < .01);
}
// Approach the bulging eastern corner from the road. Feet meeting the old plinth
// outline let the camera at 1.65 m pass into the inclined wall.
let stopped = false;
for (let i=0;i<=280;i++) {
  const X = x+32-i*.05, y = ground(X,z), p = new THREE.Vector3(X,y,z);
  if (!coll.push(p,.3,y+.5)) continue;
  ray.ray.origin.set(x+32,y+1.65,z);
  ray.ray.direction.set(-1,0,0);
  const gap = p.x-ray.intersectObject(mesh)[0].point.x;
  assert.ok(gap >= 0 && gap < .8);
  stopped = true;
  break;
}
assert.ok(stopped);
decks.remove(platform);
coll.removeExtra(walls);
assert.equal(decks.top(x,z,Infinity),-Infinity);
assert.equal(coll.extra.length,0);
mesh.geometry.dispose();
mesh.material.dispose();
console.log('Oido museum approach and highway passed');
