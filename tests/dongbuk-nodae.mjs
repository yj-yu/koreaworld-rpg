import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBytes} from 'gltf-validator';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {Matrix4,Ray,Vector3} from 'three';

const id='suwon-dongbuk-nodae';
const read=key=>JSON.parse(readFileSync('public/'+key+'.json'));
const world=read('data/world-static'),hero=world.heroLandmarks.find(e=>e.id===id);
const meta=read('data/landmarks-meta').meta.find(e=>e.id===id);
const file=readFileSync('public/'+meta.glb);
const {issues}=await validateBytes(file);
assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,2)));
const stats=inspectGlb(file);
assert.equal(stats.drawCalls,3);
assert.ok(stats.tris<18000&&file.length<1536*1024);
assert.ok(Math.abs(stats.max[1]-hero.h)<.06);
const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).readBinary(file);
assert.equal(doc.getRoot().listTextures().length,4);
assert.equal(doc.getRoot().listMaterials().filter(m=>m.getEmissiveTexture()).length,3);
assert.ok(meta.emissiveNight>0);
const tris=[];
for(const node of doc.getRoot().listNodes()){
  const matrix=new Matrix4().fromArray(node.getWorldMatrix());
  for(const p of node.getMesh()?.listPrimitives()||[]){
    const idx=p.getIndices(),pos=p.getAttribute('POSITION');
    const vertex=i=>new Vector3().fromArray(pos.getElement(idx.getScalar(i),[])).applyMatrix4(matrix);
    for(let i=0;i<idx.getCount();i+=3)tris.push([vertex(i),vertex(i+1),vertex(i+2)]);
  }
}
function cast(from,to){
  const ray=new Ray(from,to.clone().sub(from).normalize()),hit=new Vector3();
  let distance=Infinity;
  for(const [a,b,c] of tris)if(ray.intersectTriangle(a,b,c,false,hit))distance=Math.min(distance,from.distanceTo(hit));
  return distance;
}
assert.equal(hero.h,9.15);
assert.equal(meta.coll.length,4);
for(let i=0;i<12;i++){
  const v=1.98+(11.5-i)*.235;
  for(const u of [-.65,0,.65]){
    const y=11-cast(new Vector3(u,11,v),new Vector3(u,0,v));
    assert.ok(Math.abs(y-5.71-(i+1)*2.24/12)<.005);
  }
}
// Four through openings on the rounded face.
for(const j of [0,3,6,9]){
  const p=t=>new Vector3(3.53*Math.sin(t),8.46,-1.22-2.55*Math.cos(t));
  const a=p((j/12-.5)*Math.PI),b=p(((j+1)/12-.5)*Math.PI);
  const distance=f=>{
    const m=a.clone().lerp(b,f);
    return cast(new Vector3(m.x*1.4,m.y,m.z*1.4),m)/Math.hypot(m.x,m.z);
  };
  assert.ok(distance(.5)>.54&&distance(.1)<.41);
}
const o=read('chunks/manifest').origin;
const x=(hero.lon-o.lon)*o.kx,z=(o.lat-hero.lat)*o.kz;
const lines=read('props-ext/wall-walks').walls.find(w=>w.id==='hwaseong').lines;
const index=(l,x,z)=>l.findIndex((v,i)=>i%3===0&&Math.hypot(v-x,l[i+1]-z)<.03);
const line=lines.find(l=>index(l,4124.36,30778.86)>=0);
assert.ok(line,'missing west connection');
const west=index(line,4124.36,30778.86),east=index(line,4157.82,30803.91);
assert.ok(east>=0&&Math.abs(east-west)===9,'both walls must share a continuous walk');
const start=Math.min(west,east);
const local=i=>new Vector3(line[i]-x,line[i+2]-world.landmarkDemY[id],line[i+1]-z)
  .applyAxisAngle(new Vector3(0,1,0),-meta.ry);
for(let i=start;i<start+9;i+=3){
  const a=local(i),b=local(i+3),side=new Vector3(a.z-b.z,0,b.x-a.x).normalize();
  for(const offset of [-.45,.45]){
    const p=a.clone().addScaledVector(side,offset),q=b.clone().addScaledVector(side,offset);
    for(const h of [.1,1,1.85]){
      const up=new Vector3(0,h,0);
      assert.ok(cast(p.clone().add(up),q.clone().add(up))>p.distanceTo(q));
    }
    for(let j=0;j<=48;j++){
      const foot=p.clone().lerp(q,j/48);
      const support=cast(foot.clone().add(new Vector3(0,.3,0)),foot);
      assert.ok(Math.abs(support-.3)<.05,`deck mismatch ${foot.toArray()} ${support}`);
    }
  }
}
console.log('Dongbuk Nodae steps, openings and both rampart walking lanes OK');
