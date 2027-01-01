// Udo light station on the two sides of chunk boundary -3,903 / -3,904.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import * as kit from '../src/props/scenery-kit.js';
import { ChunkCollider } from '../src/streamer.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { install } from '../public/coast/attach.js';
import { assemble, surfaces } from '../public/coast/assemble.js';
import { build, samples } from '../public/coast/udo-light.js';

const xz = (lat,lon) => [(lon-126.978)*88237.38064104556,(37.5665-lat)*110950];
const [x,z] = xz(33.49295,126.966), [X,Z] = xz(33.492747,126.965856);
const c = .953, s = Math.sqrt(1-c*c);
const at = (u,v) => [X+c*u-s*v,Z+s*u+c*v];
const points = samples({xz});
assert.equal(points.length,30);
assert.equal(new Set(points.map(String)).size,points.length);
const ray = new THREE.Raycaster(), coll = new ChunkCollider(), decks = coll.solids = createSolids();

// Metres at the survey points, rounded to mm. Online fast, online detailed,
// bundled fast and bundled detailed. The steep slope faces the sea.
const land = [
  [100.174,100.05,100.149,98.229,99.544,100.619,100.001,100.119,100.686,101.53,
   100.043,100.218,101.915,101.146,103.522,103.785,101.912,104.423,107.256,105.037,
   104.716,107.239,104.411,105.478,108.224,99.434,99.692,99.673,99.659,99.702],
  [101.51,102,101.779,99.797,101.207,102.366,101.361,100.969,102.107,102.173,
   98.827,98.619,102.233,98.355,102.075,102.49,99.625,100.309,103.348,102.81,
   102.427,103.343,100.296,101.55,104.699,101.475,101.575,101.098,100.411,99.579],
  [2.368,2.374,2.371,2.314,2.353,2.4,2.373,2.385,2.411,2.4,
   2.355,2.337,2.407,2.342,2.4,2.418,2.37,2.396,2.418,2.4,
   2.4,2.418,2.396,2.349,2.445,2.376,2.38,2.359,2.356,2.378],
  [2.368,2.374,2.371,2.314,2.353,2.6,2.6,2.6,2.6,2.6,
   2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6,
   2.6,2.6,2.6,2.6,2.6,2.505,2.6,2.6,2.6,2.6],
];
for (const levels of land) {
  const readings = new Map(points.map((p,i) => [String(p),levels[i]]));
  const height = (...p) => readings.get(String(p));
  const {mesh,solids,axis} = build({THREE:kit,x,z,xz,height});
  mesh.updateMatrixWorld();
  const g = mesh.geometry, {position,normal,color} = g.attributes;
  assert.ok(mesh.isMesh && !mesh.children.length && mesh.material.vertexColors && !mesh.material.map);
  assert.ok(!g.attributes.uv && g.index.count/3 <= 9000 && g.boundingSphere.radius < 46);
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
  const top = (u,v) => decks.top(...at(u,v),Infinity);
  const contact = (u,v,h) => {
    const [x,z] = at(u,v);
    return !!coll.push({x,z},.35,h+.5);
  };
  // Centreline of the existing west footpath (way 242803898).
  const path = [[-7.708,25.744],[-7.369,12.618],[-3.978,-7.742],[2.621,-32.203],
    [4.671,-43.249],[8.566,-48.16],[6.726,-56.921]];
  for (let i=1;i<path.length;i++) for (let j=0;j<=24;j++) {
    const [u,v] = path[i-1].map((a,k) => a+(path[i][k]-a)*j/24);
    assert.ok(!contact(u,v,levels[0]),'ridge walk remains open');
  }
  const old=top(11,-51.9), porch=top(3.55,-9.9);
  assert.ok(contact(11,-51.9,old) && contact(3.55,-3.85,porch));
  assert.ok(contact(4.9,-25.65,Math.max(...levels.slice(5,9))));
  assert.ok(contact(3.55,-11.05,porch),'handrail guards the north edge');
  assert.ok(porch-Math.max(levels[9],levels[12])<.1 && porch>levels[12]);
  for (const [u,v] of [[10,-49.49],[12.45,-53.9],[11.3,-54.71],[3.55,-9.9],[-.63,-9.83]]) {
    const [a,b]=at(u,v), h=top(u,v);
    assert.ok(Number.isFinite(h) && !contact(u,v,h),'open viewpoint');
    ray.ray.origin.set(a,h+.36,b);
    ray.ray.direction.set(0,-1,0);
    assert.ok(Math.abs(ray.intersectObject(mesh)[0].point.y-h)<.001,'render and deck agree');
  }
  // The original jeju-udo-old-lighthouse.glb checks, in its entrance frame.
  const [a,b]=at(11,-51.9), C=c*Math.cos(.28)-s*Math.sin(.28), S=c*Math.sin(.28)+s*Math.cos(.28);
  for (const [u,h,v,A,B,D,want] of [
    [1.4,5,0,0,-1,0,4.38],[3,3.1,0,-1,0,0,1.11],[3,5.3,0,-1,0,0,.838],
    [0,1.24,3,0,0,-1,.935],[.525,1.24,3,0,0,-1,1.27],[0,2.36,3,0,0,-1,1.335],
    [.39,2.84,3,0,0,-1,1.225],[0,2.98,3,0,0,-1,1.275],[0,9,0,0,-1,0,7.47]
  ]) {
    ray.ray.origin.set(a+C*u-S*v,old+h,b+S*u+C*v);
    ray.ray.direction.set(C*A-S*D,B,S*A+C*D);
    const actual=(A?u:B?h:v)-ray.intersectObject(mesh)[0].distance;
    assert.ok(Math.abs(actual-want)<.025,'former light detail at '+want);
  }
  const [U,V]=at(3.55,-3.85);
  ray.ray.origin.set(U,porch+20,V);
  ray.ray.direction.set(0,-1,0);
  assert.ok(Math.abs(ray.intersectObject(mesh)[0].distance-4)<.001,'16 m active tower');
  decks.remove(deck);
  coll.removeExtra(walls);
  assert.ok(!decks.list.length && !coll.extra.length);
  g.dispose();
  mesh.material.dispose();
}
// A delayed visit on the detailed tile. Stand below the seaward lip
// of both solid footings. Leave the toes of a jumper where they are.
const site = {id:'udo-light', x, z, origin:{lat:37.5665,lon:126.978,kx:88237.38064104556,kz:110950}};
const scene = new THREE.Scene();
const packet = await assemble(new URL('../src/props/scenery-kit.js',import.meta.url).href,site,land[1]);
for (const [u,v,ground] of [[7.37,-10.02,99.152],[13.7,-51.9,100.323],[12.48,-53.6,100.510]]) {
  for (const onGround of [false,true]) {
    const [a,b]=at(u,v), pos=new THREE.Vector3(a,ground,b);
    const game={streamer:{collider:coll},st:{mode:'walk',onGround,pos},heightAt:()=>ground};
    const leave=install(THREE,scene,game,site,packet.value);
    const top=decks.top(a,b,Infinity);
    assert.ok(top-ground>1.2 && top-ground<4);
    assert.equal(pos.y,onGround ? top : ground);
    leave();
    assert.ok(!decks.list.length && !coll.extra.length && !scene.children.length);
  }
}
console.log('Udo light station profiles, decks and path passed');
