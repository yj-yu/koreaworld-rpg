import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {validateBytes} from 'gltf-validator';
import {PNG} from 'pngjs';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import '../scripts/lib/world-static.mjs';
import {heroLandmarkExclusion,inHeroLandmarkExclusion} from '../src/districts.js';

const read=k=>JSON.parse(readFileSync('public/'+k+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta');
const {origin}=read('chunks/manifest');
const X=lon=>(lon-origin.lon)*origin.kx,Z=lat=>(origin.lat-lat)*origin.kz;
const sites=[['north',-30747,18508,148,4,32],['middle',-30689,18579,152,15,30],['south',-30656,18690,163,4,43]];
for(const [key,x,z,top,n,rows] of sites){
  const id='songdo-centroad-'+key;
  const heroes=world.heroLandmarks.filter(h=>h.id===id);
  assert.equal(heroes.length,1);
  const [hero]=heroes,asset=catalog.meta.find(m=>m.id===id);
  assert.equal(hero.h,top);
  assert.ok(read('i18n/en')[hero.name].includes('Centroad'));
  assert.ok(Math.hypot(X(hero.lon)-x,Z(hero.lat)-z)<.01);
  assert.equal(world.landmarkDemY[id],3);
  assert.deepEqual(asset.coll.map(c=>[c.pts.length,c.h]),[[n,key==='middle'?13:9],[8,top]]);
  const footprint=heroLandmarkExclusion(hero,X,Z);
  for(const [other,u,v] of sites)assert.equal(inHeroLandmarkExclusion(footprint,u,v),other===key,id);
  assert.equal(hero.exclusionPoly.length,n);
  for(const [i,[lat,lon]] of hero.exclusionPoly.entries()){
    const [u,v]=asset.coll[0].pts[i];
    assert.ok(Math.hypot(X(lon)-x-u,Z(lat)-z-v)<.02);
    assert.ok(Math.hypot(u,v)<asset.r);
  }
  for(const [u,v] of asset.coll[1].pts){
    assert.ok(inHeroLandmarkExclusion(footprint,x+u,z+v),id+' shaft outside podium');
  }
  const [wall,roof]=catalog.farShapes[id];
  assert.equal(wall[2]+wall[8],roof[2]);
  assert.equal(roof[2]+roof[8],top);
  for(const [axis,j] of [[0,1],[1,3]]){
    assert.ok(Math.abs(asset.coll[1].pts.reduce((v,p)=>v+p[axis]/8,0)-wall[j])<.01);
  }
  assert.deepEqual(catalog.skyline.walls[id],[2,10]);
  const bytes=readFileSync('public/'+asset.glb),model=inspectGlb(bytes);
  assert.ok(model.tris<5500&&model.drawCalls===3&&bytes.length<480000);
  assert.ok(Math.abs(model.max[1]-top)<.05&&model.min[1]<-7);
  const {issues}=await validateBytes(bytes);
  assert.equal(issues.numErrors+issues.numWarnings,0);
  const root=(await new NodeIO().readBinary(bytes)).getRoot();
  const lights=root.listMaterials().find(m=>m.getBaseColorTexture()).getEmissiveTexture();
  assert.equal(root.listMaterials().filter(m=>m.getEmissiveTexture()===lights).length,2);
  const {data,width}=PNG.sync.read(Buffer.from(lights.getImage()));
  const pixel=(u,v)=>data.subarray((u+v*width)*4,(u+v*width)*4+3);
  assert.deepEqual([...pixel(128,41)],[255,20,9]);
  assert.deepEqual([...pixel(384,41)],[249,176,81]);
  let warm=0,cool=0;
  for(let r=0;r<rows;r++)for(let k=0;k<44;k++){
    const [red,,blue]=pixel(k*4+2,503-r*10);
    if(red>blue&&red>100)warm++;
    if(blue>red&&blue>100)cool++;
  }
  assert.ok(key==='south'?warm>cool*2:cool>warm*2,id);
}
console.log('[PASS] Centroad anchors, roof heights, shaft containment, material and lighting checks');
