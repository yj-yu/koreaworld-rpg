// The Sihwa plaza is open below the museum and the high end of the stairs.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { build, samples } from '../public/coast/sihwa.js';

const xz = (lat, lon) => [(lon-126.978)*88237.38064104556, (37.5665-lat)*110950];
const [x,z] = xz(37.312811,126.609269), yaw = Math.atan2(34,76.6), c = Math.cos(yaw), s = Math.sin(yaw);
const at = (u,v) => [x+c*u+s*v,z-s*u+c*v];
// Exercise a sloping tile and the exact sample keys read by the worker.
const ground = (X,Z) => 1 + .017*(X-x) + .026*(Z-z);
const readings = new Map(samples({xz}).map(p => [String(p),ground(...p)]));
const {mesh,solids} = build({THREE,x,z,height:(...p) => readings.get(String(p))});
assert.ok(mesh.isMesh && !mesh.children.length && mesh.material.vertexColors && !mesh.material.map);
assert.ok(mesh.geometry.index.count/3 <= 5400 && readings.size <= 16 && solids.length <= 84);
mesh.updateMatrixWorld();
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

const floor = mesh.position.y, ray = new THREE.Raycaster();
mesh.geometry.computeBoundingBox();
assert.equal(mesh.geometry.boundingBox.max.y,75);
function vertical(u,v,y,sign) {
  const [X,Z] = at(u,v);
  ray.ray.origin.set(X,floor+y,Z);
  ray.ray.direction.set(0,sign,0);
  return ray.intersectObject(mesh)[0].point.y;
}
for (const [u,v] of [[-10,31],[4,-17],[9,0],[37,15],[5,8]]) {
  assert.ok(Math.abs(vertical(u,v,80,-1)-decks.top(...at(u,v),Infinity)) < .01);
}
for (let j=0;j<26;j++) {
  const v = 7.9 + (j+.5)*.35;
  assert.ok(Math.abs(vertical(-1.45,v,5.2,-1)-decks.top(...at(-1.45,v),floor+5.2)) < .01);
}
assert.ok(Math.abs(vertical(4.85,8,1.65,1)-floor-4.47) < .01);
assert.ok(vertical(-1.45,10.9,1.65,1)-floor > 2.4);

function start(u,v) {
  const [X,Z] = at(u,v);
  st.pos.set(X,ground(X,Z),Z);
  Object.assign(st,{onGround:true,vy:0});
}
function walk(u,v,blocked=false) {
  const [X,Z] = at(u,v), p = st.pos, d = Math.hypot(X-p.x,Z-p.z);
  const yaw = Math.atan2(X-p.x,Z-p.z), steps = Math.ceil(d/.07);
  Object.assign(st,{yaw,camYaw:yaw-Math.PI});
  for (let j=0;j<steps;j++) {
    const y = p.y;
    updateWalk(d/(1.4*steps),true);
    assert.ok(p.y-y < .3);
  }
  const miss = Math.hypot(X-p.x,Z-p.z);
  assert.ok(blocked ? miss>1 : miss<.01, 'walk to '+[u,v]);
}
// Stay on the same player throughout the climb, turn, landing and return.
start(-1.45,20);
walk(-1.45,6.84);
walk(5.5,6.84);
walk(5.5,12.6);
assert.ok(Math.abs(st.pos.y-floor-4.86)<.01);
walk(5.5,15,true);
walk(5.5,0);
walk(9,0,true);
walk(5.5,0);
walk(5.5,-6,true);
walk(5.5,6.84);
walk(-1.45,6.84);
walk(-1.45,20);
assert.ok(Math.abs(st.pos.y-ground(st.pos.x,st.pos.z))<.01);
for (const v of [6.84,10.9,18.5]) {
  start(-18,v);
  walk(5.52,v);
  assert.ok(Math.abs(st.pos.y-ground(st.pos.x,st.pos.z))<.01);
}
walk(8,18.5,true);
// The slanted glass return used to hide the right pair of doors and
// deflect a walker approaching them straight across the square.
for (const v of [16.08,17.24,18.4,19.56]) {
  const [X,Z] = at(2,v);
  ray.ray.origin.set(X,floor+1.65,Z);
  ray.ray.direction.set(c,0,-s);
  const d = ray.intersectObject(mesh)[0].distance;
  assert.ok(d>4.14 && d<4.4, 'clear view to the door');
  start(2.4,v);
  walk(8,v,true);
  const [u,w] = at(6.03,v);
  assert.ok(Math.hypot(st.pos.x-u,st.pos.z-w)<.01, 'stop squarely at the closed door');
}
start(-1.45,9);
walk(-1.45,14,true);
// The near edges of the two 7.2 m service roads leave room for the walker.
start(-44,41.15);
walk(34,41.15);
start(53,0);
walk(53,37);
decks.remove(platform);
coll.removeExtra(walls);
assert.equal(decks.top(x,z,Infinity),-Infinity);
assert.equal(coll.extra.length,0);
mesh.geometry.dispose();
mesh.material.dispose();
console.log('Sihwa tower, plaza, steps and service roads passed');
