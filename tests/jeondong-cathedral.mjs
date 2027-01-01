import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { PNG } from 'pngjs';

const id='church-kr-jeondong';
const read=p=>JSON.parse(readFileSync('public/data/'+p+'.json'));
const site=read('world-static').heroLandmarks.find(t=>t.id===id);
const m=read('landmarks-meta'),meta=m.meta.find(t=>t.id===id);
assert.ok(readFileSync('scripts/palaces/standalone.txt','utf8').split('\n').includes(id));
assert.ok(meta.coll[1].pts.every(([x,z])=>z<-11),'bell tower faces Taejo-ro');
const domes=m.farShapes[id].filter(t=>t[0]==='f'&&t[9]===8);
assert.equal(domes.length,3);
const file=readFileSync('public/'+meta.glb);
const issues=(await validateBytes(file)).issues;
assert.equal(issues.numErrors+issues.numWarnings,0);
const stats=inspectGlb(file);
assert.ok(stats.drawCalls===3&&stats.tris<14000&&file.length<800000);
assert.ok(Math.abs(stats.max[1]-site.h)<.02);
const doc=await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(file);
const peaks=domes.map(()=>0);
for(const node of doc.getRoot().listNodes()){
  const pos=node.getMesh().listPrimitives()[0].getAttribute('POSITION');
  for(let i=0;i<pos.getCount();i++){
    const [x,y,z]=pos.getElement(i,[]).map((v,k)=>v*node.getScale()[k]);
    domes.forEach((d,j)=>{
      if(Math.hypot(x-d[1],z-d[3])<.5)peaks[j]=Math.max(peaks[j],y);
    });
  }
}
for(const [j,d] of domes.entries()){
  assert.ok(d[3]<-12);
  assert.ok(Math.abs(peaks[j]-(j===1?29.1:20.83))<.02);
}
const tex=doc.getRoot().listMaterials().find(m=>m.getEmissiveTexture()).getEmissiveTexture();
const {data,width}=PNG.sync.read(Buffer.from(tex.getImage()));
for(const y of [6,262]){
  const at=(x,v)=>data[(v*width+x)*4];
  assert.ok(at(0,y)>at(64,y)&&at(0,y)>at(0,y+228),'warm light falls off up the wall');
}
console.log('[PASS] Jeondong Cathedral alignment, three crosses, skyline and uplighting');
