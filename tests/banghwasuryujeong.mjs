import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBytes} from 'gltf-validator';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {Matrix4,Ray,Vector3} from 'three';

const id='suwon-banghwasuryujeong';
const read=key=>JSON.parse(readFileSync('public/'+key+'.json'));
const world=read('data/world-static'),hero=world.heroLandmarks.find(e=>e.id===id);
const meta=read('data/landmarks-meta').meta.find(e=>e.id===id);
const file=readFileSync('public/'+meta.glb);
const {issues}=await validateBytes(file);
assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,2)));
const stats=inspectGlb(file);
assert.equal(stats.drawCalls,3);
assert.ok(stats.tris<25000&&file.length<1536*1024);
assert.ok(Math.abs(stats.max[1]-hero.h)<.06);
const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).readBinary(file);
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
// Test the live wall path against the decoded geometry and the collider.
const o=read('chunks/manifest').origin,cos=Math.cos(meta.ry),sin=Math.sin(meta.ry);
const at=l=>l.findIndex((v,k)=>k%3===0&&Math.hypot(v-3543.18,l[k+1]-30949.82)<.5);
const line=read('props-ext/wall-walks').walls.find(w=>w.id==='hwaseong').lines.find(l=>at(l)>=0),first=at(line);
function point(j,dx,h){
  const x=line[j]-(hero.lon-o.lon)*o.kx,z=line[j+1]-(o.lat-hero.lat)*o.kz;
  return new Vector3(x*cos-z*sin+dx,line[j+2]-world.landmarkDemY[id]+h,x*sin+z*cos);
}
for(const i of [first,first+3])for(const dx of [-.35,0,.35])for(const h of [.08,1,1.86]){
  const a=point(i,dx,h),b=point(i+3,dx,h);
  assert.ok(cast(a,b)>a.distanceTo(b));
  for(let j=0;j<=20;j++){
    const {x,y,z}=a.clone().lerp(b,j/20);
    assert.ok(!meta.coll.some(([l,r,n,s,top,,low=0])=>x>l&&x<r&&z>n&&z<s&&y>low&&y<top));
  }
}
for(let j=0;j<5;j++){
  const p=new Vector3(3.6,8,3.63-j*.24);
  assert.ok(Math.abs(8-cast(p,new Vector3(3.6,0,p.z))-(6.45+j*.28))<.012);
}
console.log('PASS Suwon pavilion, arch clearance and five stair treads');
