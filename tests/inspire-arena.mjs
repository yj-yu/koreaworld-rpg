import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { PNG } from 'pngjs';

const data=file=>JSON.parse(readFileSync('public/data/'+file+'.json'));
const world=data('world-static'),catalog=data('landmarks-meta');
for(const [key,height] of [['arena',40],['resort',36.5]]){
  const id='incheon-inspire-'+key;
  const entries=world.heroLandmarks.filter(e=>e.id===id);
  assert.equal(entries.length,1);
  assert.equal(entries[0].h,height);
  const meta=catalog.meta.find(e=>e.id===id);
  assert.ok(JSON.stringify(meta.coll).length<1500);
  if(key==='resort'){
    assert.equal(meta.coll.filter(c=>c.h===35.5).length,3);
    assert.equal(meta.coll.filter(c=>c.h===6).length,4,'open canopy on four piers');
    assert.ok(meta.coll.some(c=>c.h===36.5&&c.pts.length===11));
  }else assert.equal(meta.coll[0].pts.length,11);
  const file=readFileSync('public/'+meta.glb);
  const check=await validateBytes(file);
  assert.equal(check.issues.numErrors+check.issues.numWarnings,0,JSON.stringify(check.issues.messages.slice(0,2)));
  const stats=inspectGlb(file);
  assert.ok(Math.abs(stats.max[1]-height)<.1 && stats.min[1]<=-4,JSON.stringify(stats.max));
  assert.equal(stats.drawCalls,3);
  assert.ok(stats.tris<6000&&file.length<330000);
  const json=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
  const lit=json.materials.find(m=>m.emissiveTexture);
  const view=json.bufferViews[json.images[json.textures[lit.emissiveTexture.index].source].bufferView];
  const start=28+file.readUInt32LE(12)+(view.byteOffset||0);
  const {data:map,width}=PNG.sync.read(file.subarray(start,start+view.byteLength));
  if(key==='arena'){
    assert.ok(map[2]>map[0]&&map[0]>map[1],'violet uplight');
  }else{
    let lights=0;
    for(let y=16;y<320;y+=32)for(let x=6;x<width;x+=16)if(map[(y*width+x)*4]>60)lights++;
    assert.ok(lights>100&&lights<200,'mixed occupancy');
  }
}
console.log('[PASS] Inspire Arena, resort and Splash Bay');
