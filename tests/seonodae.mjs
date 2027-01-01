import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBytes} from 'gltf-validator';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {Matrix4,Ray,Vector3} from 'three';

const id='suwon-seonodae';
const read=key=>JSON.parse(readFileSync('public/'+key+'.json'));
const world=read('data/world-static'),hero=world.heroLandmarks.find(e=>e.id===id);
const meta=read('data/landmarks-meta').meta.find(e=>e.id===id);
const file=readFileSync('public/'+meta.glb);
const {issues}=await validateBytes(file);
assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,2)));
const stats=inspectGlb(file);
assert.equal(stats.drawCalls,3);
assert.ok(stats.tris<4000&&file.length<1024*1024);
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
assert.equal(meta.coll[0].pts.length,8);
assert.deepEqual(meta.groundOffset,[4.7,.78,0]);
assert.ok(Math.abs(hero.h-3.405)<.01);
for(let j=0;j<11;j++){
  const z=2.09+(10.5-j)*.244;
  for(const x of [-.55,0,.55]){
    const h=5-cast(new Vector3(x,5,z),new Vector3(x,0,z));
    assert.ok(Math.abs(h-(j+1)*.21)<.003,`tread ${j} at ${x} has height ${h}`);
  }
}
for(let j=0;j<8;j++){
  const yaw=j*Math.PI/4;
  const radial=(u,y)=>{
    const p=r=>new Vector3(u,y,r).applyAxisAngle(new Vector3(0,1,0),yaw);
    return cast(p(0),p(4));
  };
  assert.ok(radial(0,3)>3,'open sight line');
  assert.ok(radial(.73,3)<2,'parapet beside opening');
  if(j)assert.ok(radial(0,2.55)<2,'low parapet');
  else assert.ok(radial(0,2.55)>3,'entry');
}
const o=read('chunks/manifest').origin;
const x=(hero.lon-o.lon)*o.kx,z=(o.lat-hero.lat)*o.kz;
const lines=read('props-ext/wall-walks').walls.find(w=>w.id==='hwaseong').lines;
let nearest=Infinity;
for(const line of lines)for(let i=3;i<line.length;i+=3){
  const dx=line[i]-line[i-3],dz=line[i+1]-line[i-2];
  const u=x-line[i-3],v=z-line[i-2];
  const t=Math.min(1,Math.max(0,(u*dx+v*dz)/(dx*dx+dz*dz)));
  nearest=Math.min(nearest,Math.hypot(u-t*dx,v-t*dz));
}
assert.ok(nearest>5.5&&nearest<10);
console.log('Seonodae steps, parapet and wall clearance verified');
