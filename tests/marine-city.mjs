import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBytes} from 'gltf-validator';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {PNG} from 'pngjs';

const read = path => JSON.parse(readFileSync('public/data/'+path+'.json'));
const catalog = read('landmarks-meta'), world = read('world-static');
for (const [n,h] of [[1,273],[2,293],[3,205],[101,301],[102,282],[103,265],[4,150]]) {
  const id=n===4?'busan-park-hyatt':'busan-'+(n<100?'ipark-':'zenith-')+n;
  const hero=world.heroLandmarks.filter(e=>e.id===id);
  assert.equal(hero.length,1,id);
  assert.equal(hero[0].h,h);
  const meta=catalog.meta.find(e=>e.id===id);
  assert.ok(meta.far && meta.coll[0].pts.length>=20);
  assert.equal(meta.coll[0].h,h);
  if(n===4){
    assert.equal(hero[0].exclusionPoly.length,13);
    assert.ok(Math.abs(hero[0].lat-35.1565611)<.0001&&Math.abs(hero[0].lon-129.1419028)<.00015);
    assert.equal(meta.coll.length,3);
    for(const [left,right,back,front,h] of meta.coll.slice(1)){
      assert.ok(right-left<.41&&front-back<.41&&h===5);
    }
  }
  const cap=catalog.farShapes[id].at(-1);
  assert.equal(cap[2]+cap[8],h,'near and distant roof heights');
  assert.equal(catalog.skyline.walls[id].length,2);
  const file=readFileSync('public/'+meta.glb);
  const result=await validateBytes(file);
  assert.equal(result.issues.numErrors+result.issues.numWarnings,0,id);
  const stats=inspectGlb(file);
  assert.ok(Math.abs(stats.max[1]-h)<.5 && stats.min[1]<-5,id);
  assert.equal(stats.drawCalls,3);
  assert.ok(stats.tris<3600 && file.length<440000,id);
  const json=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
  assert.equal(json.images.length,2);
  const lit=json.materials.filter(m=>m.emissiveTexture);
  assert.equal(lit.length,2);
  assert.equal(lit[0].emissiveTexture.index,lit[1].emissiveTexture.index);
  const view=json.bufferViews[json.images[json.textures[lit[0].emissiveTexture.index].source].bufferView];
  const start=28+file.readUInt32LE(12)+(view.byteOffset||0);
  const {data,width,height}=PNG.sync.read(file.subarray(start,start+view.byteLength));
  assert.equal(width,512);
  let on=0;
  for(let y=30;y<height;y+=6)for(let x=2;x<width;x+=8)if(data[(y*width+x)*4]>60)on++;
  if(n===4){
    const lights=f=>Array.from({length:64},(_,x)=>data[((511-f*6-2)*width+x*8+2)*4]).filter(v=>v>60).length;
    assert.equal(lights(29),64);
    assert.equal(lights(30),64);
    assert.ok(lights(21)<32);
  }
  assert.ok(on>250 && on<1800,id+' night occupancy');
}
console.log('[PASS] Marine City tower heights, footprints, distant skyline and window maps');
