// node tests/gangneung-terminal-entrance.mjs
// Use the game controller on a flat overview and the local 10 m terrain
// samples. Check both the detailed GLB and its shorter range of indices.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Matrix4, Ray, Scene, Vector3 } from 'three';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { terracePads } from '../src/korea-stream.js';
import { createWalking } from '../src/walking.js';

const read = p => JSON.parse(readFileSync('public/' + p + '.json'));
const id = 'terminal-gangneung', catalog = read('data/landmarks-meta');
const { origin } = read('chunks/manifest'), { cfg:{pads} } = read('data/korea-atlas');
catalog.meta = catalog.meta.filter(e => e.id === id);
const [site] = catalog.meta;
assert.ok(site.walkSlope && JSON.stringify(site.coll).length < 1500, 'Immediate collision at the stairs');
globalThis.fetch = async () => Response.json(catalog);
globalThis.document = {createElement:()=>({getContext:()=>({
  fillRect(){}, createLinearGradient:()=>({addColorStop(){}})
})})};
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const N=105, mesh=new Float32Array(N*N), cover=new Uint8Array(N*N);
const heightAt=(x,z) => sampleTri(mesh,N,N,166980,-21020,10,x,z,cover);
const coll = new ChunkCollider();
const lm = createLandmarkManager({scene:new Scene(),origin,heightAt,coll,hasTerrainAt:()=>true});
const e=lm.get(id), c=Math.cos(site.ry), s=Math.sin(site.ry);
e.retryAt=Infinity;
const point = (u,v) => new Vector3(e.x+c*u+s*v,e.y,e.z-s*u+c*v);
const U = p => c*(p.x-e.x)-s*(p.z-e.z);
const V = p => s*(p.x-e.x)+c*(p.z-e.z);
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const deck=(u,v)=>{
  const {x,z}=point(u,v);
  return lm.platformAt(x,z,Infinity,2.8,true)-e.y;
};
const noop=()=>{};
let walks=0, peak=0;
function route(stops,running) {
  const pos=point(...stops[0]), person=new Group();
  pos.y=floor(pos.x,pos.z,Infinity,2.8);
  for (const joint of ['la','ra','ll','rl']) person.userData[joint]=new Group();
  const yaw=site.ry;
  const st={pos,vy:0,yaw,walkPhase:0,onGround:true,mode:'walk',camYaw:yaw};
  const keys=new Set(['KeyW']);
  if (running) keys.add('ShiftLeft');
  const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop], {t:[],lsK:[]});
  const path=stops.slice(1).concat(stops.slice(0,-1).reverse());
  for (const [u,v,h] of path) {
    const du=u-U(pos), dv=v-V(pos);
    st.camYaw=yaw-Math.atan2(du,-dv);
    for (let i=0;i<920;i++) {
      const y=pos.y;
      updateWalk(1/30);
      peak=Math.max(peak,Math.abs(pos.y-y));
      assert.ok(st.onGround && Math.abs(pos.y-y)<.15,'jump '+[u,v,U(pos),V(pos),y,pos.y]);
      if ((u-U(pos))*du+(v-V(pos))*dv<=0) break;
    }
    assert.ok(Math.hypot(u-U(pos),v-V(pos))<.37,'blocked '+[u,v,U(pos),V(pos)]);
    if (h!=null) assert.ok(Math.abs(pos.y-e.y-h)<.06,'deck '+[u,v,h,pos.y-e.y]);
  }
  walks+=2;
}

const index=(x,z)=>(z+21020)/10*N+(x-166980)/10;
function seed(x,z,n,values) {
  values.forEach((h,i)=>{mesh[index(x,z)+N*Math.floor(i/n)+i%n]=h;});
}
const posts=[
  [-9.33,22.06],[-9.33,28.42],[7.93,22.06],[7.93,27.42],
  [-60.5,23.4],[-72,23.4],[-60.5,28.6],[-72,28.6],
];
for (const missing of [true,false]) {
  mesh.fill(missing ? 36.4 : 34.8);
  if (!missing) {
    seed(167740,-20920,8,[
      34.1,34.1,34.2,34.3,34.6,34.9,35.1,35.4,
      34,34,34,34.2,34.6,34.9,35.2,35.5,
      34,34,34,34.2,34.6,35,35.2,35.5,
      34.1,34,34,34.2,34.7,35.1,35.5,35.8,
      34.4,34.1,34,34.3,34.7,35.1,35.5,35.8,
      34.8,34.4,34.2,34.3,34.6,35.1,35.5,35.8,
      34.9,34.8,34.8,34.8,34.8,35.1,35.4,35.7,
      35,35,35,35,35.2,35.3,35.4,35.6,
    ]);
    seed(167730,-20910,1,[34.3,34.5,34.5,34.8,35]);
    seed(167830,-20890,5,[
      35.9,35.7,35.2,34.4,33.4, 35.8,35.8,35.3,34.4,33.4,
      35.8,35.9,35.4,34.4,33.3, 35.6,35.6,34.9,33.9,32.7,
    ]);
  }
  // The city hall shares this tile. Compare the complete tile with and
  // without the terminal so its earthwork limits apply to its own changes.
  const anchor=index(167770,-20860), noDem=new Uint8Array(N*N).fill(+missing);
  const other=pads.filter(([tx,tz,q])=>tx!==167||tz!==-21||q!==anchor);
  assert.equal(pads.length-other.length,1,'terminal pad');
  const before=mesh.slice();
  terracePads(167,-21,before,cover.slice(),noDem,other);
  terracePads(167,-21,mesh,cover,noDem,pads);
  e.demSynced=false;
  lm.update({x:e.x,z:e.z});
  assert.ok(Math.abs(e.y-before[anchor])<.002,'ground offset');
  for (let i=0;i<mesh.length;i++) if (mesh[i]!==before[i]) {
    assert.ok(Math.abs(mesh[i]-before[i])<.61,'cut or fill');
    for (const j of [i-1,i+1,i-N,i+N]) assert.ok(Math.abs(mesh[i]-mesh[j])<1.01,'10 m edge');
  }
  for (const [u,v] of posts) {
    assert.ok(coll.hits(point(u,v),.01),'missing pillar '+[u,v]);
    assert.ok(!coll.hits(point(u+.97,v),.33),'pillar aisle '+[u,v]);
    const p=point(u,v);
    assert.ok(heightAt(p.x,p.z)-e.y<deck(u,v)+.005,'buried pillar '+[u,v]);
  }
  for (const u of [-12,-5,3,10,12]) {
    const front=34.8-Math.sqrt(576-(u+.7)**2);
    assert.ok(coll.hits(point(u,front-.1),.01) && !coll.hits(point(u,front+.26),.01),'blue wall '+u);
  }
  for (const u of [14,23.2,32.4,49,60.4,71.8]) {
    assert.ok(coll.hits(point(u,-11.18),.01) && !coll.hits(point(u,-3),.35),'coach '+u);
  }
  for (const running of [false,true]) {
    for (const u of [-10,-.6,8.9]) {
      const p=point(u,42.4);
      assert.ok(Math.abs(heightAt(p.x,p.z)-e.y+.3)<.01,'first step '+u);
      route([[u,48],[u,36.3,1.14]],running);
    }
    for (const [u,v] of [[-14.54,18.5],[13.13,17.5]]) {
      route([[-.6,48],[-.6,v,1.14],[u,v,1.14]],running);
    }
    route([[11.9,46],[11.9,39.43,-.3],[35.3,39.43,1.14],[35.3,34.5,1.14]],running);
    route([[-81.1,25.7],[-59.44,25.7,1.14]],running);
    route([[8.53,-1.7,1.14],[41.83,-1.7,1.24]],running);
  }
}

// Read the packed geometry in the same units as the controller.
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read('public/' + site.glb);
const nodes = doc.getRoot().listNodes().filter(n=>n.getMesh());
const sizes = nodes.map(n=>{
  const [p]=n.getMesh().listPrimitives();
  const {standardCount,detailWithin}=n.getExtras();
  assert.equal(detailWithin,285);
  assert.equal(n.getMesh().listPrimitives().length,1);
  assert.ok(standardCount>0 && standardCount%3===0 && standardCount<=p.getIndices().getCount());
  return [standardCount/3,p.getIndices().getCount()/3];
});
const [far,near]=[0,1].map(i=>sizes.reduce((sum,row)=>sum+row[i],0));
assert.equal(nodes.length,2);
assert.ok(near<=11252 && far<5752,'triangle budget');
const shell=nodes.find(n=>n.getName()==='matte');
const [prim]=shell.getMesh().listPrimitives();
const attr=prim.getAttribute('POSITION'), tris=prim.getIndices().getArray();
const matrix=new Matrix4().fromArray(shell.getWorldMatrix());
const xyz=Array.from({length:attr.getCount()},(_,i)=>
  new Vector3().fromArray(attr.getElement(i,[])).applyMatrix4(matrix));
let error=0;
for(const count of [shell.getExtras().standardCount,tris.length]) {
  function hit(x,y,z,dx,dy,dz) {
    let distance=Infinity;
    const ray=new Ray(new Vector3(x,y,z),new Vector3(dx,dy,dz)), p=new Vector3();
    for(let i=0;i<count;i+=3) {
      if (ray.intersectTriangle(xyz[tris[i]],xyz[tris[i+1]],xyz[tris[i+2]],false,p))
        distance=Math.min(distance,p.distanceTo(ray.origin));
    }
    return distance;
  }
  function check(u,v) {
    const floor=deck(u,v), draw=floor+.40-hit(u,floor+.40,v,0,-1,0);
    error=Math.max(error,Math.abs(draw-floor));
    assert.ok(Math.abs(draw-floor)<.04,'surface mismatch '+[u,v,draw,floor]);
  }
  for (const u of [-10,-.6,8.9]) for (let j=0;j<8;j++) check(u,42.4-(j+.5)*4.5/8);
  for (const u of [11.8,16,24,31,35]) check(u,39.4);
  for (const u of [-79,-72,-66,-61,-59]) check(u,25.7);
  for (const u of [15,44,63,90]) check(u,-2.6);
  for (const [u,v] of posts) {
    const y=deck(u,v), distance=hit(u+.88,y+1,v,-1,0,0);
    const r=u < -30 ? .16 : .50;
    assert.ok(Math.abs(distance-.88+r)<.035,'pillar '+[u,v,distance]);
  }
  for (const u of [-11.6,10.4]) {
    assert.ok(hit(u,2.5,40.15,0,-1,0)<1.2,'missing stair rail');
  }
}
console.log(id,far,'standard,',near,'near, max surface error',error.toFixed(4),'metres');
console.log(id, walks, "walks, max 30 Hz frame", peak.toFixed(4), "metres");
