// node tests/jeju-icc-entrance.mjs [terrain-civic-jeju-icc.json]
// The optional 10 m height survey exercises the real game grid. The small
// inclined fixture keeps the controller test runnable without a terrain dump.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Matrix4, Ray, Scene, Vector3 } from 'three';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { withForecourt } from './lib/convention-ground.mjs';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { iccWalk, porch } from '../scripts/lib/jeju-icc-porch.mjs';

const id = 'civic-jeju-icc';
const catalog = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
catalog.meta = catalog.meta.filter(m => m.id === id);
assert.equal(catalog.meta.length, 1);
const [site] = catalog.meta;
assert.deepEqual(site, iccWalk(site), 'stale ICC Jeju entry');
const datum = WORLD_STATIC.landmarkDemY[id];

function survey(file) {
  const grid = JSON.parse(readFileSync(file));
  assert.equal(grid.id,id);
  const xs = [...new Set(grid.points.map(p=>p[0]))].sort((a,b)=>a-b);
  const zs = [...new Set(grid.points.map(p=>p[1]))].sort((a,b)=>a-b);
  const nx = xs.length, nz = zs.length;
  assert.equal(nx*nz,grid.points.length);
  const h = new Float32Array(nx*nz), cover = new Uint8Array(nx*nz);
  for (const [x,z,y,t] of grid.points) {
    const i = (x-xs[0])/10 + (z-zs[0])*nx/10;
    h[i] = y;
    cover[i] = t;
  }
  return (x,z) => sampleTri(h,nx,nz,xs[0],zs[0],10,x,z,cover);
}

const realGround = process.argv[2] && survey(process.argv[2]);
let e;
function incline(x,z) {
  if (!e) return datum;
  const dx=x-e.x, dz=z-e.z;
  return datum + Math.max(0, 3.53+.084*(dx-70)-.099*(dz+47)
    + .08*Math.max(0,1-Math.abs(dz+47.5)/3.5));
}
globalThis.fetch = async () => Response.json(catalog);
globalThis.document = { createElement: () => ({getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({addColorStop() {}})
})}) };
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const coll = new ChunkCollider();
let heightAt = incline;
const lm = createLandmarkManager({scene:new Scene(),heightAt:(x,z)=>heightAt(x,z),coll});
e = lm.get(id);
assert.equal(e.y,datum);
e.retryAt=Infinity;
if (realGround) assert.ok(Math.abs(realGround(e.x,e.z)-datum)<.01);
const at = (x,z,h) => new Vector3(e.x+x,h,e.z+z);
const noop = () => {};
const tracks = [-49.25,-48.8,-48.2,-47.5,-46.8,-46.35];
let peak=0, walks=0, maxLip=0;
// Also approach before the high-resolution relief arrives. The overview
// rises towards the street. The ramp lip used to float up to 30 cm above it.
const surveyHeight = withForecourt(id, realGround || ((x,z)=>30.44 + .0345*(x-e.x) - .024*(z-e.z)));
for (const mode of ['incline','tile']) {
  heightAt = mode==='tile' ? surveyHeight : incline;
  for (let k=0; k<31; k++) lm.update(e);
  const base=e.y;
  assert.equal(base,heightAt(e.x,e.z));
  maxLip=0;
  const floor = (x,z,y,step) => Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
  for (const hz of [30,60]) for (const run of [false,true]) for (const z of tracks) {
    const pos=at(76,z,0), person=new Group();
    pos.y=heightAt(pos.x,pos.z);
    for (const joint of ['la','ra','ll','rl']) person.userData[joint]=new Group();
    const yaw=Math.PI/2;
    const st={pos,vy:0,yaw,walkPhase:0,onGround:true,mode:'walk',camYaw:yaw};
    const keys=new Set(['KeyW']);
    if (run) keys.add('ShiftLeft');
    const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
      [heightAt,floor,noop,()=>person,noop,noop,noop], {t:[],lsK:[]});
    for (const back of [false,true]) {
      st.camYaw=yaw+(back ? Math.PI : 0);
      for (let tick=0; tick<18*hz; tick++) {
        const y=pos.y;
        updateWalk(1/hz);
        const step=Math.abs(y-pos.y);
        peak=Math.max(peak,step);
        assert.ok(st.onGround && step<.12,'porch discontinuity '+[z,pos.x-e.x,y,pos.y]);
        assert.ok(Math.abs(pos.z-e.z-z)<.025,'obstructed approach '+[z,pos.z-e.z]);
        if (back ? pos.x-e.x>75.9 : pos.x-e.x<55.8) break;
      }
      if (back) assert.ok(pos.x-e.x>75.9 && Math.abs(pos.y-heightAt(pos.x,pos.z))<.03);
      else assert.ok(pos.x-e.x<55.8 && Math.abs(pos.y-base-3.75)<.01);
      walks++;
    }
  }
  for (const [x,z] of [...porch.columns,[59,-50.88],[59,-44.12],[54.96,-47.5]]) {
    const p=at(x,z,base+3.75);
    assert.ok(coll.push(p,.35,p.y+.5),'missing guard or column '+[x,z]);
  }

  // Survey the whole 7 m lip, not just the centreline.
  for (let i=1; i<porch.edge.length; i++) {
    const [x0,z0]=porch.edge[i-1], [x1,z1]=porch.edge[i];
    for (let j=0; j<=40; j++) {
      const x=x0+(x1-x0)*j/40, z=z0+(z1-z0)*j/40;
      const lip=base+porch.landing-porch.grade*(x-porch.start)-heightAt(e.x+x,e.z+z);
      maxLip=Math.max(maxLip,Math.abs(lip));
      assert.ok(mode==='tile' ? lip>=0 && lip<.035 : Math.abs(lip)<.11,'porch edge '+[x,z,lip]);
    }
  }
}

const base=e.y;
// Raycast the full and distant triangles. The building rotates by 1.01 rad,
// while the entrance collision and ramp polygons are in world axes.
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
const doc = await io.read('public/'+site.glb);
const nodes = doc.getRoot().listNodes().filter(n=>n.getMesh());
assert.equal(nodes.length,2);
for (const n of nodes) {
  const { standardCount, detailWithin, everyDevice } = n.getExtras();
  assert.ok(everyDevice && detailWithin === 230, 'show the posts and rail lights together on phones');
  assert.ok(standardCount > 0 && standardCount < n.getMesh().listPrimitives()[0].getIndices().getCount());
}
const node = nodes.find(n=>n.getName()===id+'_panel');
const prim = node.getMesh().listPrimitives()[0], a=prim.getAttribute('POSITION');
const matrix=new Matrix4().fromArray(node.getWorldMatrix());
const verts=Array.from({length:a.getCount()},(_,i)=>
  new Vector3().fromArray(a.getElement(i,[])).applyMatrix4(matrix));
const c=Math.cos(site.ry), s=Math.sin(site.ry), hit=new Vector3();
const indices=prim.getIndices().getArray();
let samples=0;
for (const count of [indices.length,node.getExtras().standardCount]) {
  for (const z of tracks) for (const x of [56.5,59.7,61.8,62.1,64.5,66.7,68,69,70]) {
    const actual=lm.platformAt(e.x+x,e.z+z,base+3.75,1.2,true)-base;
    if (!Number.isFinite(actual)) {
      assert.ok(x>66.7,'gap in approach '+[x,z]);
      continue;
    }
    const ray=new Ray(new Vector3(x*c-z*s,6.08,x*s+z*c),new Vector3(0,-1,0));
    let mesh=-Infinity;
    for (let i=0; i<count; i+=3) {
      if (ray.intersectTriangle(verts[indices[i]],verts[indices[i+1]],verts[indices[i+2]],false,hit))
        mesh=Math.max(mesh,hit.y+site.yOff);
    }
    assert.ok(Math.abs(actual-mesh)<.046,'porch surface '+[x,z,count,actual,mesh]);
    samples++;
  }
}
lm.dispose();
console.log('ICC Jeju', realGround?'survey':'incline',walks,'traversals',samples,'mesh samples',
  'peak step', peak.toFixed(4),'maximum lip',maxLip.toFixed(4));
