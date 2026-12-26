// Timber seats and planting sit between the split tactile path and the round piers.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { build, samples } from '../public/coast/sihwa.js';

const xz = (a,b) => [(b-126.978)*88237.38064104556,(37.5665-a)*110950];
const [x,z] = xz(37.312811,126.609269), yaw = Math.atan2(34,76.6);
const c = Math.cos(yaw), s = Math.sin(yaw);
const site = (u,v) => [x+c*u+s*v,z-s*u+c*v];
const row = (along,depth) => site(-20.35+.6*along+.8*depth,24.85-.8*along+.6*depth);
const coll = new ChunkCollider(), ray = new THREE.Raycaster();

for (const slope of [0,.03,-.03]) {
  const ground = (X,Z) => 2.6+slope*(Z-z+.5*(X-x));
  const levels = new Map(samples({xz}).map(p => [String(p),ground(...p)]));
  const {mesh,solids} = build({THREE,x,z,height:(...p)=>levels.get(String(p))});
  mesh.updateMatrixWorld();
  const walls = solids.filter(b=>!b.walkableRoof).map(b=>({...b,low:b.bottom,pts:b.pts.flat()}));
  coll.addExtra(walls);
  function touch([X,Z]) {
    const p = new THREE.Vector3(X,ground(X,Z),Z);
    coll.push(p,.35,p.y+.5);
    return Math.hypot(p.x-X,p.z-Z);
  }
  function above([X,Z]) {
    const y = ground(X,Z);
    ray.ray.origin.set(X,y+1.4,Z);
    ray.ray.direction.set(0,-1,0);
    const hit = ray.intersectObject(mesh)[0];
    return hit ? hit.point.y-y : -Infinity;
  }
  for (const t of [-1.04,1.04]) {
    assert.ok(Math.abs(above(row(t,0))-.45)<.01, 'seat at walking grade');
    assert.ok(above(row(t,.22))>.8, 'timber back');
    assert.ok(touch(row(t,-.48))>.1, 'solid front edge');
    assert.equal(touch(row(t,-.78)),0);
  }
  assert.ok(above(row(0,1.08))>.8, 'low hedge');
  for (const t of [-1,0,1]) {
    assert.ok(Math.abs(above(row(t,2.3))-.019)<.001, 'lawn follows grade');
    assert.equal(touch(row(t,2.3)),0, 'walk behind the hedge');
  }
  for (let j=0;j<=32;j++) {
    assert.equal(touch(site(-30+j*.5,17.82)),0);
    assert.equal(touch(site(-23.5-j*.2,17.97+j*.4)),0);
  }
  coll.removeExtra(walls);
  assert.equal(touch(row(1.04,-.48)),0, 'no residual obstacle');
  mesh.geometry.dispose();
  mesh.material.dispose();
}
console.log('Sihwa seating, planting and both tactile paths passed');
