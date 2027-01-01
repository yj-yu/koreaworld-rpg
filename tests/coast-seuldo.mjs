// Ulsan. Check both levels of the octagonal lighthouse and a full walk
// from its outer staircase around the observation gallery and back.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import * as kit from '../src/props/scenery-kit.js';
import { ChunkCollider } from '../src/streamer.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { surfaces } from '../public/coast/assemble.js';
import { build, samples } from '../public/coast/seuldo.js';

const x=(129.431013447-126.978)*88237.38064104556,z=(37.5665-35.478158253)*110950;
const points=samples({x,z});
assert.equal(points.length,11);
assert.equal(new Set(points.map(String)).size,points.length);
const coll=new ChunkCollider(),decks=coll.solids=createSolids(),ray=new THREE.Raycaster();
const gallery=Array.from({length:41},(_,i)=>[2.695*Math.sin(i*Math.PI/20),-2.695*Math.cos(i*Math.PI/20)]);
const climb=[[-5.75,-5.6],[-5.75,-1.11],[-4.39,-1.11],[-4.39,-4.35],[0,-4.35],...gallery];
const offsets=[];

// Terrain 216,231. Online fast and detailed, then bundled fast and detailed.
for(const levels of [
  [.075,.038,.047,.094,.1,.1,.1,.091,.043,.02,.007],
  Array(11).fill(2.6),Array(11).fill(2),Array(11).fill(2.6)
]){
  // A revisit must not have transformed the local sample points in place.
  assert.deepEqual(samples({x,z}),points);
  const survey=new Map(points.map((p,i)=>[String(p),levels[i]]));
  const {mesh,solids,datum}=build({THREE:kit,x,z,height:(...p)=>survey.get(String(p))});
  mesh.updateMatrixWorld();
  const g=mesh.geometry,{position,normal,color}=g.attributes;
  assert.ok(mesh.isMesh&&!mesh.children.length&&mesh.material.vertexColors&&!mesh.material.map&&!g.attributes.uv);
  assert.ok(g.index.count/3<=8600&&g.boundingSphere.radius<13);
  assert.ok(position.array.every(Number.isFinite)&&normal.normalized&&color.normalized);
  assert.ok([position,normal,color,g.index].reduce((s,t)=>s+t.array.byteLength,0)<390000);
  assert.equal(mesh.position.y,datum);
  assert.ok(datum>Math.max(...levels)&&datum-Math.min(...levels)<.24);
  const {walls,floors}=surfaces({x,z},solids);
  const plate=decks.add(floors);
  decks.move(plate,x,0,z,0,1);
  coll.addExtra(walls);
  offsets.push(floors.map(p=>+(p.top-datum).toFixed(3)));
  for(const {pts,bottom,top} of solids){
    assert.ok(top>bottom);
    for(let i=0;i<pts.length;i++){
      const [a,b]=pts[i], [c,d]=pts[(i+1)%pts.length], [e,f]=pts[(i+2)%pts.length];
      assert.ok((c-a)*(f-d)>(d-b)*(e-c),'convex barrier');
      assert.ok(Math.hypot(a-x,b-z)<10,'site-local coordinates on every terrain');
    }
  }
  const blocked=(u,v,h)=>!!coll.push({x:x+u,z:z+v},.35,datum+h+.5);
  assert.ok(blocked(0,0,0)&&blocked(0,0,3.6)&&blocked(3.59,0,3.6));
  assert.ok(blocked(-6.39,-2.6,1.44)&&!blocked(-5.75,-2.6,1.44),'stair rail');
  assert.equal(decks.top(x,z-7,datum+2),-Infinity,'public path outside the base');
  let y=datum;
  for(const path of [climb,climb.slice().reverse()]){
    for(let i=1;i<path.length;i++){
      const [r,t]=path[i-1],[u,v]=path[i],count=Math.ceil(Math.hypot(u-r,v-t)/.063);
      for(let j=1;j<=count;j++){
        const a=x+r+(u-r)*j/count,b=z+t+(v-t)*j/count;
        assert.ok(!coll.push({x:a,z:b},.35,y+.5),'walk clear on flight '+i);
        const next=decks.top(a,b,y+1.2);
        assert.ok(Math.abs(next-y)<.181,'one step at a time');
        assert.equal(decks.ceil(a,b,next+.1,next+2.04),Infinity,'headroom');
        y=next;
      }
    }
    assert.ok(Math.abs(y-datum-(path===climb?3.6:0))<.001,'correct arrival level');
  }
  for(const [u,v,h] of [[3.27,0,0],[2.28,0,.47],[-5.75,-3.47,.9],[-4.39,-1.11,1.8],
    [-4.39,-4.35,2.88],[-1.95,-4.35,3.6],[0,2.695,3.6]]){
    assert.ok(Math.abs(decks.top(x+u,z+v,datum+h+1)-datum-h)<.001);
    ray.ray.origin.set(x+u,datum+h+1.64,z+v);
    ray.ray.direction.set(0,-1,0);
    assert.ok(Math.abs(ray.intersectObject(mesh)[0].distance-1.64)<.006,'visible walk surface');
  }
  ray.ray.origin.set(x+.64,datum+5.22,z+2.62);
  ray.ray.direction.set(0,.025,1).normalize();
  assert.ok(!ray.intersectObject(mesh).length,'clear sea view above the parapet');
  coll.removeExtra(walls);
  decks.remove(plate);
  assert.ok(!decks.list.length&&!coll.extra.length);
  g.dispose();mesh.material.dispose();
}
for(const floor of offsets)assert.deepEqual(floor,offsets[0],'one datum for terrain swaps');
console.log('Seuldo approach, stair flights, gallery and views passed');
