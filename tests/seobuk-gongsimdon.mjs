import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBytes} from 'gltf-validator';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {Matrix4,Ray,Vector3} from 'three';

const id='suwon-seobuk-gongsimdon';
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
assert.equal(hero.h,13.97);
assert.equal(meta.coll.length,2);
for(const base of [5.24,7.59,9.76]){
  const holes=[-2.18,-.93,.93,2.18].map(u=>[u,base+(base>9?.34:1.52)]);
  if(base<9)holes.push([-1.72,base+.65],[1.72,base+.65]);
  for(const [u,y] of holes){
    const distance=cast(new Vector3(u,y,-6),new Vector3(u,y,-2));
    assert.ok(distance>3.1,`blocked opening at ${u} ${y}`);
    assert.ok(cast(new Vector3(u+.25,y,-6),new Vector3(u+.25,y,-2))<3);
  }
}
assert.ok(cast(new Vector3(.83,6.23,5),new Vector3(.83,6.23,2.5))<2);
const o=read('chunks/manifest').origin;
const x=(hero.lon-o.lon)*o.kx,z=(o.lat-hero.lat)*o.kz;
const lines=read('props-ext/wall-walks').walls.find(w=>w.id==='hwaseong').lines;
const index=(l,x,z)=>l.findIndex((v,i)=>i%3===0&&Math.hypot(v-x,l[i+1]-z)<.35);
const line=lines.find(l=>index(l,2791.51,31141.67)>=0),ends=[index(line,2791.51,31141.67),index(line,2786.04,31146.28)],start=Math.min(...ends);
assert.ok(start>=0&&Math.abs(ends[0]-ends[1])===9);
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
    // the outermost half metre lies on the wall, not on the tower
    for(let j=i===start?2:0;j<=(i===start+6?10:12);j++){
      const foot=p.clone().lerp(q,j/12);
      const support=cast(foot.clone().add(new Vector3(0,.3,0)),foot);
      assert.ok(Math.abs(support-.3)<.05,`deck mismatch ${foot.toArray()} ${support}`);
    }
  }
}
console.log('Seobuk Gongsimdon openings and both rampart walking lanes OK');
