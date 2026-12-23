// Cheongjin-dong keeps its four real towers. The alley houses they replaced
// stay in the city tiles as points, so that later building numbers do not move.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { isHiddenFootprint } from '../scripts/lib/carriageway-buildings.mjs';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
execFileSync(process.execPath,['scripts/gen-cheongjin-towers.mjs','--check'],{stdio:'pipe'});
const plan=JSON.parse(readFileSync('scripts/lib/cheongjin-plan.json','utf8'));
const catalog=json('data/landmarks-meta.json'), manifest=json('chunks/manifest.json'), en=json('i18n/en.json');
const lots={'0_-1':{49:15.9,33:105},'0_-2':{163:104}};
const far=decodeHLOD(Uint8Array.from(read(manifest.hlod.file)).buffer);
assert.equal(manifest.hlod.blocks,far.length);
for(const [tile,rows] of Object.entries(plan.houses)) {
  const {buildings}=decodeChunk(read('chunks/c_'+tile+'.bin'));
  for(const index of Object.keys(rows)) {
    const b=buildings[index], h=lots[tile][index];
    if(!h){assert.ok(isHiddenFootprint(b.pts),'old house '+tile+' '+index);continue;}
    assert.ok(b.hEst && Math.abs(b.h-h)<.06 && !isHiddenFootprint(b.pts),'lot '+tile+' '+index);
    const xs=[...b.pts].filter((_,i)=>!(i&1)), x=(Math.min(...xs)+Math.max(...xs))/2;
    assert.ok(far.some(t=>Math.abs(t.cx-x)<.3 && Math.abs(t.h-h)<.1),'far block '+tile+' '+index);
  }
}
const io=new NodeIO().registerExtensions(KHRONOS_EXTENSIONS);
for(const [id,name,english,h,limit] of [
  ['d-tower-gwanghwamun','D타워','D Tower',105.5,3000],
  ['kt-gwanghwamun-east','KT광화문빌딩 East','KT Gwanghwamun Building East',110,4000],
]) {
  const meta=catalog.meta.find(m=>m.id===id);
  assert.ok(Math.abs(meta.h-h)<1 && meta.approxDims && meta.approxFacade && meta.walkableRoof);
  assert.equal(en[name],english);
  assert.ok(manifest.namedBuildings.some(b=>b[3]===name));
  assert.equal(catalog.skyline.walls[id].length,catalog.farShapes[id].length);
  const glb=read('models/heroes/'+id+'.glb');
  assert.ok(gzipSync(glb).length<60*1024);
  const meshes=(await io.readBinary(new Uint8Array(glb))).getRoot().listMeshes();
  assert.equal(meshes.length,1,'one draw call');
  assert.ok(meshes[0].listPrimitives()[0].getIndices().getCount()/3<limit);
}
// People can walk under the raised floors of KT East.
const raised=catalog.meta.find(m=>m.id==='kt-gwanghwamun-east').coll[0];
assert.ok(raised.low>10);
console.log('cheongjin towers ok');
