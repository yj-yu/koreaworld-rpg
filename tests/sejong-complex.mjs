import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { PNG } from 'pngjs';

const read=file=>JSON.parse(readFileSync('public/data/'+file+'.json'));
const id='sejong-government-complex';
const world=read('world-static'),meta=read('landmarks-meta').meta.find(e=>e.id===id);
const [site]=world.heroLandmarks.filter(e=>e.id===id);
assert.equal(site.exclusionPoly.length,14);
assert.equal(world.landmarkDemY[id],37.98);
assert.ok(meta.coll.length===11&&JSON.stringify(meta.coll).length<1500);
// Tile segment between (24955.2,118068.3) and (25209.5,118166.5).
const clearance=(x,z)=>(z+22.7-(x+78.8)*98.2/254.3)/Math.hypot(1,98.2/254.3);
for(const {pts} of meta.coll){
  const d=pts.map(p=>clearance(...p));
  assert.ok(Math.min(...d)>10||Math.max(...d)<-10,'street plus one metre shoulder');
}
const bytes=readFileSync('public/'+meta.glb);
const check=await validateBytes(bytes);
assert.equal(check.issues.numErrors+check.issues.numWarnings,0,JSON.stringify(check.issues.messages.slice(0,2)));
const stats=inspectGlb(bytes);
assert.ok(stats.tris<12000&&stats.drawCalls===3&&bytes.length<500000);
const doc=await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(bytes);
let overhead=0;
for(const node of doc.getRoot().listNodes()){
  const prim=node.getMesh().listPrimitives()[0];
  const pos=prim.getAttribute('POSITION'),scale=node.getScale();
  for(let i=0;i<pos.getCount();i++){
    const [x,y,z]=pos.getElement(i,[]).map((v,k)=>v*scale[k]);
    if(Math.abs(clearance(x,z))<10){
      assert.ok(y>17,'clear roadway');
      if(y>25)overhead++;
    }
  }
}
assert.ok(overhead>30,'roof walk spans the road');
const pane=doc.getRoot().listMaterials().find(m=>m.getEmissiveTexture());
const night=PNG.sync.read(Buffer.from(pane.getEmissiveTexture().getImage()));
let on=0;
for(let y=24;y<448;y+=64)for(let x=5;x<512;x+=16)if(night.data[4*(512*y+x)]>60)on++;
assert.ok(on>20&&on<100,'partial office illumination');
console.log('[PASS] Sejong roof garden, bridge clearance, collisions and office lighting');
