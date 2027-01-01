import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBytes} from 'gltf-validator';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {Matrix4,Ray,Vector3} from 'three';

const id='suwon-dongbuk-gongsimdon';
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
assert.equal(meta.coll[0].pts.length,32);
const o=read('chunks/manifest').origin;
const x=(hero.lon-o.lon)*o.kx,z=(o.lat-hero.lat)*o.kz;
const cos=Math.cos(meta.ry),sin=Math.sin(meta.ry);
let nearest=Infinity;
for(const line of read('props-ext/wall-walks').walls.find(w=>w.id==='hwaseong').lines){
  for(let j=3;j<line.length;j+=3){
    if(Math.hypot(line[j]-x,line[j+1]-z)>40)continue;
    for(let k=0;k<=20;k++){
      const t=k/20,dx=line[j]*t+line[j-3]*(1-t)-x,dz=line[j+1]*t+line[j-2]*(1-t)-z;
      const u=dx*cos-dz*sin,v=dx*sin+dz*cos;
      nearest=Math.min(nearest,Math.hypot(u/6.46,v/5.68));
    }
  }
}
assert.ok(nearest>1.05&&nearest<1.5,nearest);
// The front embrasure passes through the shell. The door stays closed.
const front=y=>cast(new Vector3(0,y,8),new Vector3(0,y,0));
assert.ok(front(4.2)>3.1);
assert.ok(front(3.7)<2.4&&front(1.3)<2.4);
// Probe below each tread's successor to avoid hitting the ceiling.
for(let j=0;j<48;j++){
  const a=(j+.5)*Math.PI/24,y=.28+(j+1)*(5.36-.28)/48;
  const p=new Vector3(1.8*Math.sin(a),y+.05,1.8*Math.cos(a));
  assert.ok(Math.abs(cast(p,p.clone().setY(0))-.05)<.003,j);
}
console.log('PASS Dongbuk Gongsimdon wall clearance, embrasure, closed door and spiral stair');
