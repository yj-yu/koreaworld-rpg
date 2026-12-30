// The hall stands above its west columns and the public canopy projects
// over four glazed entrances. Check both mesh ranges and walk the gaps.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Matrix4, Ray, Scene, Vector3 } from 'three';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import '../scripts/lib/world-static.mjs';
import { withForecourt } from './lib/convention-ground.mjs';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { approachHeight } from '../src/landmarks/ground-reference.js';
import { createWalking } from '../src/walking.js';

const id = 'gyeongju-hwabaek-convention';
const catalog = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
catalog.meta = catalog.meta.filter(e => e.id === id);
assert.equal(catalog.meta.length,1);
const [site] = catalog.meta;
assert.deepEqual(site.groundOffset,[-2,-35,-.06]);
// 10 m cells from the decoded game terrain under the front and the return.
const cells=[
  107.1,107.2,107.2,107.2,107,107,107,107,107,107,
  107.6,107.8,107.8,107.7,107.4,107,107,107,107,107,
  108.2,108.1,108,108,107.7,107.4,107,107,107,107,
  108.8,108.4,108.1,108,108,107.7,107.2,107,106.9,106.8,
  109.7,108.9,108.6,108.1,108,107.8,107.2,107,106.8,106.4,
  110.4,109.2,108.8,108.2,108,107.8,107.2,107,106.8,106.2,
  110.8,109.3,108.8,108.2,107.9,107.6,107.1,106.9,106.6,106.1,
  110.4,109.2,108.8,108.1,107.6,107.2,107.1,106.6,106.2,106.1,
  110.1,108.9,108.4,107.8,107.3,106.9,106.6,106.3,106,106,
  109.9,108.4,107.9,107.3,107,106.7,106.2,106.1,106,105.9,
  109.5,108.2,107.8,107.1,106.6,106.3,106.1,106,105.9,105.4
];
const heightAt=withForecourt(id,(x,z)=>x>=203740&&x<203830&&z>=191650&&z<191750?
  sampleTri(cells,10,11,203740,191650,10,x,z):106);
globalThis.fetch = async () => Response.json(catalog);
globalThis.document = {createElement:()=>({getContext:()=>({
  fillRect(){}, createLinearGradient:()=>({addColorStop(){}})
})})};
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const coll = new ChunkCollider();
const lm = createLandmarkManager({scene:new Scene(),heightAt,coll});
const e=lm.get(id);
// Defer the network load. Let the normal close-up update move the floors,
// collision tops and soffits from the static datum to the surveyed pitch.
e.retryAt = Infinity;
lm.update(e);
assert.equal(e.y, approachHeight(e, heightAt));
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const noop=()=>{};
// Door group centres and the back wall of two open bays. Normals point out.
const entries=[
  [8.4122,-53.6204,-0.8457,-0.5336],
  [-2.0149,-34.6722,-0.8726,-0.4884],
  [-15.4022,-14.0516,-0.7924,-0.61],
  [-31.5079,1.0034,-0.6747,-0.7381],
  [-52.3008,13.6016,-0.2766,-0.961],
  [-59.5432,15.4041,-0.2358,-0.9718]
];

let runs=0,maxStep=0;
for (const [i,[x,z,nx,nz]] of entries.entries()) {
  assert.ok(Math.abs(1-Math.hypot(nx,nz))<.0001);
  const start=i<4?9:10;
  const feet=heightAt(e.x+x,e.z+z)-e.y;
  assert.ok(Math.abs(feet)<.12,'misaligned door '+[i,feet]);
  for(const shift of [-.78,0,.78]) for(const running of [false,true]) {
    const cx=e.x+x-shift*nz, cz=e.z+z+shift*nx;
    const person=new Group(), pos=new Vector3(cx+start*nx,0,cz+start*nz);
    pos.y=heightAt(pos.x,pos.z);
    for(const joint of ['la','ra','ll','rl']) person.userData[joint]=new Group();
    const yaw=Math.atan2(nx,nz);
    const st={pos,vy:0,yaw,walkPhase:0,onGround:true,mode:'walk',camYaw:yaw};
    const keys=new Set(running?['KeyW','ShiftLeft']:['KeyW']);
    const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
      [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
    const range=()=>(pos.x-cx)*nx+(pos.z-cz)*nz;
    for (const back of [false,true]) {
      st.camYaw=yaw+(back?Math.PI:0);
      for(let n=0;n<265;n++) {
        const y=pos.y;
        updateWalk(1/30);
        maxStep=Math.max(maxStep,Math.abs(pos.y-y));
        assert.ok(st.onGround && Math.abs(pos.y-y)<.2,'ground contact '+[i,n,y,pos.y]);
        if (back && range()>=start-.2 || !back && range()<.77) break;
      }
      assert.ok(back?range()>=start-.2:range()>=-.12 && range()<.77,'arcade blocked '+[i,shift,running,range()]);
      runs++;
    }
  }
}
console.log('HICO entrance and arcade',runs,'walks, maximum step',maxStep);

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.decoder': MeshoptDecoder});
const doc=await io.read('public/models/heroes/gyeongju-hwabaek-convention.glb');
const meshes=doc.getRoot().listNodes().filter(n=>n.getMesh()).map(n=>{
  const { everyDevice, detailWithin } = n.getExtras();
  assert.ok(everyDevice && detailWithin >= 130 && detailWithin <= 300, 'close lobby detail on phones');
  const prim=n.getMesh().listPrimitives()[0],p=prim.getAttribute('POSITION');
  const matrix=new Matrix4().fromArray(n.getWorldMatrix());
  const xyz=Array.from({length:p.getCount()}, (_,i)=>
    new Vector3().fromArray(p.getElement(i,[])).applyMatrix4(matrix));
  const indices=prim.getIndices().getArray(), count=n.getExtras().standardCount;
  assert.ok(count>0 && count<=indices.length,'missing outer range');
  return {xyz,indices,count};
});
assert.equal(meshes.length,2);
for(const distant of [false,true]) {
  const probe=(x,y,z,dx,dy,dz)=>{
    const ray=new Ray(new Vector3(x,y,z),new Vector3(dx,dy,dz).normalize());
    const hit=new Vector3();
    let first=Infinity;
    for(const {xyz,indices:a,count} of meshes)for(let i=0;i<(distant?count:a.length);i+=3){
      if(ray.intersectTriangle(xyz[a[i]],xyz[a[i+1]],xyz[a[i+2]],false,hit))
        first=Math.min(first,hit.distanceTo(ray.origin));
    }
    return first;
  };
  for(const [i,[x,z,nx,nz]] of entries.entries()) {
    const d=probe(x+8*nx,1.8,z+8*nz,-nx,0,-nz);
    assert.ok(d>7.72 && d<8.18,'glazing '+[i,d,distant]);
    if(i>=4) continue;
    const head=probe(x+2*nx,1.8,z+2*nz,0,1,0)+1.8;
    assert.ok(head>=4.09 && head<4.5,'canopy over door '+[i,head,distant]);
  }
  for(const t of [.05,.15,.25,.35,.45,.55,.65,.75,.85,.95]){
    const u=.54;
    const x=(1-t)*(24.5+u*35.1)+t*(-33.2+35.8*u);
    const z=(1-t)*(-45+u*28.5)+t*(25.2+27.8*u);
    const top=coll.roofAt(e.x+x,e.z+z,200)-e.y;
    const y=55-probe(x,55,z,0,-1,0);
    assert.ok(Math.abs(top-y)<.24,'roof landing '+[t,top,y,distant]);
  }
}
lm.dispose();
