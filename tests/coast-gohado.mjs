// Gohado observation tower. Stair and roof access on the four terrain inputs.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import * as kit from '../src/props/scenery-kit.js';
import { ChunkCollider } from '../src/streamer.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { surfaces } from '../public/coast/assemble.js';
import { build, samples } from '../public/coast/gohado.js';

const xz = (lat,lon) => [(lon-126.978)*88237.38064104556,(37.5665-lat)*110950];
const [x,z] = xz(34.777924275,126.3592348);
const c = Math.cos(.068), s = Math.sin(.068);
const at = (u,v) => [x+c*u-s*v,z+s*u+c*v];
const points = samples({xz});
assert.equal(points.length,10);
assert.equal(new Set(points.map(String)).size,points.length);
const ray = new THREE.Raycaster(), coll = new ChunkCollider(), decks = coll.solids = createSolids();

// Approach from the southwest. Cross the galleries, take the returning west
// flight over its lower door, then leave the east stair for the north bay.
const walk = [
  [-5.45,4.672],[-4.08,4.15],[2.25,4.15],[2.25,1.92],[0,0],[-2.22,-1.87],[-2.22,-4.18],
  [4.64,-4.18],[4.64,-2.25],[-4.13,-2.25],[-4.13,4.66],[-2.25,4.66],[-2.25,1.86],
  [0,0],[2.23,-1.94],[2.23,-4.15],[-4.4,-4.15],[-4.4,-2.44],[-1.7,-2.44],
  [-1.7,2.28],[-4.13,2.28],[-4.13,-4.42],[-2.25,-4.42],[4.66,-4.17],
  [4.66,-2.35],[4.13,-2.35],[4.13,4.63],[1.52,4.63],[1.52,1.9],[0,0],[-1.57,-2.35],[-1.57,-4.69]
];

// Metres at the survey points, rounded to mm. Online fast, online detailed,
// bundled fast, bundled detailed. Terrain -55,309 and buildings -110,618.
for (const levels of [
  [25.093,24.479,24.411,23.796,21.896,18.937,21.893,20.439,23.469,21.953],
  [31.122,30.651,30.355,29.884,28.822,25.291,27.831,26.643,29.937,28.179],
  [2.145,2.143,2.121,2.119,2.1,2.077,2.1,2.1,2.121,2.1],
  [2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6]
]) {
  const readings = new Map(points.map((p,i) => [String(p),levels[i]]));
  const height = (...p) => readings.get(String(p));
  const {mesh,solids,axis} = build({THREE:kit,x,z,xz,height});
  mesh.updateMatrixWorld();
  const g = mesh.geometry, {position,normal,color} = g.attributes;
  assert.ok(mesh.isMesh && !mesh.children.length && mesh.material.vertexColors && !mesh.material.map);
  assert.ok(!g.attributes.uv && g.index.count/3 <= 10450 && g.boundingSphere.radius < 18);
  assert.ok(position.array.every(Number.isFinite) && normal.normalized && color.normalized);
  assert.ok([position,normal,color,g.index].reduce((sum,a) => sum+a.array.byteLength,0)<600000);
  for (const {pts,top,bottom} of solids) {
    assert.ok(top>bottom);
    for (let i=0;i<pts.length;i++) {
      const [a,b]=pts[i], [u,v]=pts[(i+1)%pts.length], [r,t]=pts[(i+2)%pts.length];
      assert.ok((u-a)*(t-v)>(r-u)*(v-b),'convex collision outline');
    }
  }
  const {walls,floors} = surfaces({x,z},solids,axis);
  const deck = decks.add(floors);
  decks.move(deck,x,0,z,...axis);
  coll.addExtra(walls);
  const base = Math.max(...levels.slice(0,4))+.055;
  const touch = (u,v,h) => {
    const [x,z]=at(u,v);
    return !!coll.push({x,z},.35,base+h+.5);
  };
  assert.ok(touch(-4.2,5.04,0) && touch(-1.45,-5.46,21) && touch(2.95,-.3,21));
  assert.ok(touch(0,0,0) && !touch(-6.6,4.67,0));
  let y=base;
  for (const path of [walk,walk.slice().reverse()]) {
    for (let i=1;i<path.length;i++) {
      const [a,b]=path[i-1], [u,v]=path[i], n=Math.ceil(Math.hypot(u-a,v-b)/.118);
      for (let j=1;j<=n;j++) {
        const [x,z]=at(a+(u-a)*j/n,b+(v-b)*j/n);
        assert.ok(!coll.push({x,z},.35,y+.5),'clear stair or gallery at '+i);
        const next=decks.top(x,z,y+1.2);
        assert.ok(Math.abs(next-y)<.151,'continuous deck at '+i);
        y=next;
      }
    }
    assert.ok(Math.abs(y-base-(path===walk?21:0))<.001,'lookout and return');
  }
  // Check the underside of the returning stair and the fifth hull on the
  // walk to the northern platform. One riser of tolerance on ramps.
  for (const [u,v,h] of [[-4.2,4.34,0],[.28,4.12,2.21],[-4.4,-2.44,12],
    [-4.13,.12,13.05],[4.13,4.63,21],[-1.57,-4.69,21]]) {
    const [a,b]=at(u,v);
    ray.ray.origin.set(a,base+h+1.76,b);
    ray.ray.direction.set(0,-1,0);
    assert.ok(Math.abs(ray.intersectObject(mesh)[0].distance-1.76)<.156,'walkable clearance');
  }
  for(const [dx,dz] of [[s,-c],[c,s]]) {
    ray.ray.origin.set(x,base+22.64,z);
    ray.ray.direction.set(dx,0,dz);
    assert.equal(ray.intersectObject(mesh).length,0,'open sea view under canopy');
  }
  decks.remove(deck);
  coll.removeExtra(walls);
  assert.ok(!decks.list.length && !coll.extra.length);
  g.dispose();
  mesh.material.dispose();
}
console.log('Gohado observation tower, stair round trip and sightlines passed');
