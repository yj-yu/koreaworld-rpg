// Check the Jonggak approach with the normal movement controller and the DEM.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Group, Raycaster, Scene, Vector3 } from 'three';
import '../scripts/lib/world-static.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';

const catalog = JSON.parse(fs.readFileSync(new URL('../public/data/landmarks-meta.json',import.meta.url)));
catalog.meta = catalog.meta.filter(m => m.id==='bosingak');
globalThis.fetch = async () => Response.json(catalog);
globalThis.document = {createElement:()=>({getContext:()=>({
  fillRect(){}, createLinearGradient:()=>({addColorStop(){}})
})})};
const { createLandmarkManager, BOSINGAK_SPEC:o } = await import('../src/landmarks/index.js');
// Pages retains earlier lazy chunks for open tabs. Those builds can still
// load the new metadata and expect both old canopy dimensions.
for (const roof of [o.roof1, o.roof2]) assert.ok(roof.w > 0 && roof.d > 0 && roof.h > 0);
const lm = createLandmarkManager({ scene:new Scene(), heightAt });
const entry=lm.get('bosingak');
await lm.ensureNear(entry);
lm.update({x:entry.x,z:entry.z});
entry.nearGroup.updateMatrixWorld(true);
const meshes=entry.nearGroup.children;
assert.equal(meshes.length,4);
const triangles=meshes.reduce((n,m)=>n+m.geometry.attributes.position.count/3,0);
assert.ok(triangles<18000, 'near mesh budget '+triangles);
const c=Math.cos(o.ry),s=Math.sin(o.ry);
const point=(u,y,v)=>new Vector3(entry.x+c*u+s*v,entry.y+y,entry.z-s*u+c*v);
const north=new Vector3(-s,0,-c), down=new Vector3(0,-1,0);
const cast=(p,d)=>new Raycaster(p,d).intersectObjects(meshes,false)[0];
const face=cast(point(0,10.2,18),north);
assert.ok(face && face.distance<10 && face.distance>9.6,'plaque ahead of the lintel');
assert.ok(!cast(point(0,7.9,18),north) || cast(point(0,7.9,18),north).distance>12,'open bell storey');
const up=new Vector3(0,1,0), east=new Vector3(c,0,-s);
for (const [x,z,y] of [[.4,8.17,9.55],[1.96,8.68,10.75],[3.6,.12,9.21]])
  assert.ok(Math.abs(cast(point(x,7.42,z),up)?.distance-(y-7.42))<.003, 'open timber underside '+x);
assert.ok(Math.abs(cast(point(1.3,7.1,0),east)?.distance-.35)<.003, 'striker end');
assert.ok((cast(point(2.4,7.5,14),north)?.distance??Infinity)>14.4, 'post through striker');
for (const side of [-1,1])
  assert.ok(Math.abs(cast(point(.075,11.45,side*(o.roof.d*.48+.6)),north.clone().multiplyScalar(side))?.distance-.6)<.003, 'rafter tail '+side);
// A ray through each unobstructed ceiling bay should meet the painted lining.
for (const x of [-7.5,-3.7,.8,3.7,7.5]) for (const z of [-5,-1.5,1.5,5]) {
  const h = cast(point(x,9.85,z),up)?.distance;
  assert.ok(Math.abs(h - .81) < .003, 'bell chamber ceiling ' + [x,z,h]);
}
const [half,run,count,rise]=o.steps;
for(let i=0;i<count;i++) {
  const p=point(.37,3,o.baseD/2+.2+run*(i+.5));
  const expected=entry.y+o.D-i*rise;
  assert.ok(Math.abs(cast(p,down).point.y-expected)<.001,'rendered tread '+i);
  assert.ok(Math.abs(lm.platformAt(p.x,p.z)-expected)<.001,'walkable tread '+i);
}
const coll=new ChunkCollider();
coll.addExtra(entry.footprints);
const height=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const noop=()=>{};
let peak=0;
for(const u of [-half*.6,0,half*.6]) for(const runFast of [false,true]) {
  const person=new Group(), pos=point(u,0,14);
  for(const k of ['la','ra','ll','rl']) person.userData[k]=new Group();
  pos.y=height(pos.x,pos.z);
  const st={pos,vy:0,yaw:o.ry,walkPhase:0,onGround:true,mode:'walk',camYaw:o.ry};
  const keys=new Set(['KeyW']);
  if(runFast) keys.add('ShiftLeft');
  const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
    [heightAt,height,noop,()=>person,noop,noop,noop], {t:[],lsK:[]});
  for(const returning of [false,true]) {
    st.camYaw=o.ry+(returning?Math.PI:0);
    for(let i=0;i<175;i++) {
      const y=pos.y;
      updateWalk(1/30);
      peak=Math.max(peak,Math.abs(pos.y-y));
      assert.ok(st.onGround && peak<.205,'step '+peak);
      const distance=(pos.x-entry.x)*s+(pos.z-entry.z)*c;
      if(returning && distance>=14) break;
    }
    const z=(pos.x-entry.x)*s+(pos.z-entry.z)*c;
    assert.ok(returning ? z>=14 : z>8.4 && z<9.1,'approach '+z);
  }
}
lm.dispose();
console.log('Bosingak',triangles,'triangles, max step',peak);
