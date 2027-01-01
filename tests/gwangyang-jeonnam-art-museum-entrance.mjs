// node tests/gwangyang-jeonnam-art-museum-entrance.mjs
// Replay the two 10 m ground profiles sampled around the museum.
// All gameplay queries use the real landmark, walking and camera code.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Matrix4, Ray, Scene, Vector3 } from 'three';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { terracePads } from '../src/korea-stream.js';
import { createWalking } from '../src/walking.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const read=p=>JSON.parse(readFileSync(p));
const {origin}=read('public/chunks/manifest.json'),id='gwangyang-jeonnam-art-museum';
const catalog=read('public/data/landmarks-meta.json');
catalog.meta=catalog.meta.filter(e=>e.id===id);
const [m]=catalog.meta,file='public/'+m.glb;
assert.ok(m.walkSlope && JSON.stringify(m.coll).length<1500,'Synchronous walkways and walls');
// Heights in decimetres, x east and z south. Ground with local tiles
// first, then the same path with no external elevation downloads.
const grids=[
  [
    [127,130,130,134,139,140,140,139,137,134,129,123,120,120],
    [123,127,129,134,139,140,140,140,140,135,127,120,117,118],
    [121,123,128,134,139,139,139,139,139,132,121,114,112,113],
    [117,121,124,129,134,134,134,134,131,124,116,112,110,111],
    [114,118,120,124,127,128,128,127,121,116,111,110,110,110],
    [111,113,118,121,122,122,121,116,115,112,110,110,110,110],
    [110,111,114,117,119,116,110,115,112,110,110,110,110,110],
    [110,111,112,116,118,114,111,111,110,110,110,110,110,110],
    [110,111,115,118,118,113,110,110,110,110,110,110,110,111],
    [112,114,118,120,119,113,110,110,110,110,110,110,112,114],
    [115,118,120,120,119,114,111,110,109,109,110,110,113,118],
    [118,120,120,120,119,117,114,109,106,106,109,110,113,118],
    [120,120,120,120,120,120,116,110,103,103,107,109,113,115],
    [120,120,120,120,120,119,115,109,103,101,103,107,110,111],
    [120,120,120,120,119,116,110,105,101,100,101,103,106,109],
  ],
  [
    [179,175,171,168,164,160,156,153,149,145,141,138,134,130],
    [178,175,171,167,163,160,156,152,148,145,141,137,134,130],
    [178,174,170,167,163,159,156,152,148,144,141,137,133,129],
    [178,174,170,166,163,159,155,151,148,144,140,136,133,129],
    [177,173,170,166,162,158,155,151,147,144,140,136,132,129],
    [177,173,169,165,162,158,154,151,147,143,139,136,132,128],
    [176,173,169,165,161,158,154,150,146,143,139,135,131,128],
    [176,172,168,165,161,157,153,150,146,142,139,135,131,127],
    [175,172,168,164,160,157,153,149,146,142,138,134,131,127],
    [175,171,168,164,160,156,153,149,145,141,138,134,130,126],
    [175,171,167,163,160,156,152,148,145,141,137,134,130,126],
    [174,170,167,163,159,155,152,148,144,141,137,133,129,126],
    [174,170,166,163,159,155,151,148,144,140,136,133,129,125],
    [173,170,166,162,158,155,151,147,143,140,136,132,129,125],
    [173,169,165,162,158,154,151,147,143,139,136,132,128,124],
  ]
];

const pads=read('public/data/korea-atlas.json').cfg.pads.filter(p=>p[0]===53&&p[1]===288);
const pad=pads.find(p=>p[2]===3557);
assert.ok(pad && !pad[4] && pad[7]===null && pad[3].length===63);
const ids=new Set(pad[3].map(([i])=>pad[2]+i));
assert.equal(ids.size,pad[3].length);
for(const other of pads)if(other!==pad)
  for(const a of [3,5,6,8])for(const [i] of other[a]||[])
    assert.ok(!ids.has(other[2]+i),'Duplicate pad node');
const restore=localLandmarkFiles(),load=globalThis.fetch;
globalThis.fetch=async input=>{
  const path=input.url??input;
  if(path==='data/landmarks-meta.json')return Response.json(catalog);
  if(path===m.glb)return new Response(readFileSync(file));
  return load(input);
};
const { createLandmarkManager }=await import('../src/landmarks/index.js');
const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(file);
const [node]=doc.getRoot().listNodes();
const [mesh]=node.getMesh().listPrimitives();
assert.equal(doc.getRoot().listMeshes().length,1);
assert.equal(node.getMesh().listPrimitives().length,1);
const {standardCount,detailWithin,everyDevice}=node.getExtras();
const idx=mesh.getIndices().getArray(),a=mesh.getAttribute('POSITION');
assert.ok(everyDevice && detailWithin===216 && standardCount>0 && standardCount<idx.length);
assert.ok(idx.length<=3*10939);
const matrix=new Matrix4().fromArray(node.getWorldMatrix());
const pts=Array.from({length:a.getCount()},(_,i)=>{
  const p=new Vector3(...a.getElement(i,[])).applyMatrix4(matrix);
  assert.ok(Math.abs(p.x)<43.05 && p.z>=-9.24 && p.z<=25.01 && p.y>=0 && p.y<=21.21);
  p.y+=m.yOff;
  return p;
});
const hit=new Vector3();
function first(from,to,count=idx.length) {
  const ray=new Ray(from,to.clone().sub(from).normalize());
  let near=Infinity;
  for(let i=0;i<count;i+=3) {
    if(ray.intersectTriangle(pts[idx[i]],pts[idx[i+1]],pts[idx[i+2]],false,hit))
      near=Math.min(near,from.distanceTo(hit));
  }
  return near;
}
const local=(u,v,h)=>new Vector3(u,h,v);
const norm=n=>+n.toFixed(3),noop=()=>{},C=Math.cos(m.ry),S=Math.sin(m.ry);
const bytes=readFileSync('public/data/korea-overview.bin');
const ov=decodeTerrainOverview(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
let routes=0,peak=0,cameras=0,clear=Infinity;
for(const rows of grids) {
  const samples=new Float32Array(105*105).fill(NaN),cover=new Uint8Array(samples.length);
  for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++)
    samples[(28+j)*105+86+i]=rows[j][i]/10;
  terracePads(53,288,samples,cover,new Uint8Array(samples.length).fill(Number(rows===grids[1])),pads);
  // A Korea tile can arrive after the mesh. The overview has no terrace pads.
  let ready=false;
  const terrain=(x,z)=>ready ? sampleTri(samples,105,105,52980,287980,10,x,z)
    : sampleTri(ov.heights,ov.nx,ov.nz,ov.x0,ov.z0,ov.cell,x,z);
  const coll=new ChunkCollider();
  const lm=createLandmarkManager({scene:new Scene(),origin,coll,nearScale:()=>1,
    heightAt:terrain,hasTerrainAt:()=>ready});
  const e=lm.get(id);
  lm.update({x:e.x+12,z:e.z});
  function approach(u,v) {
    const x=e.x+C*u+S*v,z=e.z-S*u+C*v,h=terrain(x,z);
    const y=lm.platformAt(x,z,Infinity,2.8,true);
    assert.ok(y>h,'Buried before the tile arrives '+[u,v,h,y]);
    assert.ok(!coll.push({x,y,z},.35,y+.5),'Blocked before the tile arrives '+[u,v]);
    return y-h;
  }
  for(const u of [-17.35,-16.4,-15.45]) {
    assert.ok(approach(u,24.95)<.12,'Step up from overview');
    for(const v of [14.25,13,11.6,7,3.85])approach(u,v);
  }
  for(let i=0;i<21;i++)approach(-7.82+i*.36,3.85);
  ready=true;
  for(let i=0;i<35;i++)lm.update({x:e.x+12,z:e.z});
  await e.nearPromise;
  assert.ok(e.nearLoaded);
  assert.ok(Math.abs(e.y-(rows===grids[0]?11.21:14.51))<.008,'Lobby datum');
  const off=new Vector3(e.x,e.y,e.z);
  const world=(u,v,h=0)=>new Vector3(C*u+S*v,h,-S*u+C*v).add(off);
  const floor=(x,z,y,step)=>Math.max(terrain(x,z),lm.platformAt(x,z,y,step));
  function standing(u,v) {
    const p=world(u,v);
    p.y=floor(p.x,p.z,Infinity,2.8);
    return p;
  }
  const asLocal=p=>{
    const {x,y,z}=p.clone().sub(off);
    return local(C*x-S*z,S*x+C*z,y);
  };
  for(const [u,v] of [[-42,14],[-42,24.95],[13.9,24.95],[42.9,16],[-16.4,11.6],[12.2,7],[14.8,11.5]]) {
    const p=standing(u,v);
    assert.ok(lm.platformAt(p.x,p.z,Infinity,2.8,true)-terrain(p.x,p.z)>.04,'Buried floor '+[u,v,p.y-e.y]);
  }
  function walk(stops,run) {
    const pos=standing(...stops[0]),person=new Group(),keys=new Set(['KeyW']);
    if(run)keys.add('ShiftLeft');
    for(const joint of ['la','ra','ll','rl'])person.userData[joint]=new Group();
    const state={pos,vy:0,mode:'walk',yaw:0,camYaw:0,walkPhase:0,onGround:true};
    const {updateWalk}=createWalking([coll,state,{},{},keys,new Vector3()],
      [terrain,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
    for(const [u,v] of [...stops.slice(1),...stops.slice(0,-1).reverse()]) {
      const goal=standing(u,v),dx=goal.x-pos.x,dz=goal.z-pos.z;
      state.camYaw=Math.atan2(-dx,-dz);
      for(let i=0;i<1300;i++) {
        const y=pos.y;
        updateWalk(1/30);
        peak=Math.max(peak,Math.abs(pos.y-y));
        assert.ok(state.onGround && Math.abs(pos.y-y)<.18,'Step at '+[u,v,y,pos.y]);
        if((goal.x-pos.x)*dx+(goal.z-pos.z)*dz<=0)break;
      }
      assert.ok(pos.distanceTo(goal)<.33,'Blocked to '+[u,v,pos.distanceTo(goal)]);
    }
    routes+=2;
  }
  for(const run of [false,true]){
    for(const u of [-17.35,-16.4,-15.45])
      walk([[u,30],[u,14.5],[u,2],[u,-.8]],run);
    for(const u of [-42,42])walk([[u,14.5],[-16.4,14.5],[-16.4,6.8],[13.8,6.8]],run);
    walk([[-16.4,24.8],[-16.4,3.84],[-9,3.84],[9.7,3.84]],run);
    walk([[16.25,20],[16.25,8.6]],run);
  }
  // Glazing, main and secondary reveals, lift front, handrails and marker.
  for(const [u,v] of [[-27,13.68],[8.7,13.6],[-18.6,11.57],[-13.9,11.57],[-17,-2.42],
    [-4,2.64],[7.1,5.02],[10.44,3.84],[16.24,7.61],[-29,22.13],[-11.74,12.55],[15.8,15.1],[1.9,17.18],[-6.6,20.8]]) {
    const p=standing(u,v);
    assert.ok(coll.push(p,.35,p.y+.5),'Missing barrier '+[u,v]);
  }
  // Actual open width of the entry, with and without a 35 cm body radius.
  // Do not infer it from the canopy width. Test the jamb and the hand grips.
  let pass=0, visible=0;
  for(let i=0;i<80;i++){
    const u=-18.4+.05*(i+.5),p=standing(u,11.64);
    if(!coll.push(p,.35,p.y+.5))pass++;
    if(first(local(u,16,2.55),local(u,6,2.55))>10)visible++;
  }
  assert.ok(pass>=45 && pass<=47 && visible>=59 && visible<=61,'Door width '+[pass,visible]);
  // Both index prefixes must preserve the same open door and stair nosings.
  for(const count of [standardCount,idx.length]){
    for(const u of [-17.55,-16.4,-15.25])for(const h of [1.37,2.51,3.05]){
      const p=local(u,21,h),q=local(u,-1,h);
      assert.ok(first(p,q,count)>p.distanceTo(q),'Blocked entry '+[u,h,count]);
    }
    const positions=[[-16.4,24.93],[-16.4,14.5],[-16.4,11.6],[-16.4,10],[-16.4,7.1],
      [-16.4,3.7],[-10,3.84],[-4.6,7],[16.25,8.33],[9.65,3.83],
      ...Array.from({length:21},(_,i)=>[-7.82+i*.36,3.81])];
    for(const [u,v] of positions){
      const p=standing(u,v),h=lm.platformAt(p.x,p.z,Infinity,2.8,true)-e.y;
      const y=h+.4-first(local(u,v,h+.4),local(u,v,h-.4),count);
      assert.ok(Math.abs(h-y)<.026,'GLB tread '+[u,v,h,y,count]);
    }
  }
  // Real walk camera, 24 headings on both sides of the doorway, the
  // entire stair and the gallery, with each sightline tested on the GLB.
  for(const [u,v] of [[-16.4,23],[-16.4,15],[-16.4,13],[-16.4,11.6],[-16.4,10.7],[-16.4,8.5],
    [-16.4,6.5],[-17.47,10.35],[-15.31,10.35],[-17.47,13],[-15.31,13],[-16.4,4.2],[-16.4,1.55],[-16.4,-.6],[-9,3.84],[-7.65,3.84],[-5,3.84],
    [-2,3.84],[.3,3.84],[6,3.84],[9.65,3.84],[-2,6.8],[-10,5.6],[2.5,1.59],[-6.5,1.3],[-10.25,10.5],[7.42,11.7],[13.8,6.8],[16.25,9.6],[16.25,12.4],[-16.4,18],[-29,20.8],[-29,23.13]]){
    const focus=standing(u,v);
    focus.y+=1.6;
    for(let i=0;i<24;i++) {
      const a=i*Math.PI/12,r=7*Math.cos(.28);
      const eye=world(u+r*Math.cos(a),v+r*Math.sin(a),focus.y-e.y+7*Math.sin(.28));
      createWalkCamera(coll)(eye,focus,1/30,[]);
      const d=first(asLocal(focus),asLocal(eye))-eye.distanceTo(focus);
      assert.ok(d>.005,'Clipped camera '+[u,v,i,norm(d)]);
      clear=Math.min(clear,d);
      cameras++;
    }
  }
  console.log('base',norm(e.y),'lobby',norm(standing(-16.4,12).y),
    'routes',routes,'max change',norm(peak),'camera rays',cameras,'clearance',norm(clear));
  lm.dispose();
}
restore();
