import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {validateBytes} from 'gltf-validator';
import {PNG} from 'pngjs';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import '../scripts/lib/world-static.mjs';
import {heroLandmarkExclusion,inHeroLandmarkExclusion} from '../src/districts.js';

const read=k=>JSON.parse(readFileSync('public/'+k+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta');
const {origin}=read('chunks/manifest');
const X=lon=>(lon-origin.lon)*origin.kx,Z=lat=>(origin.lat-lat)*origin.kz;
const sites=[['ab',8010,40112,60.04,[249,224]],['cd',7981,40335,58.79,[203,247]]];
for(const [key,x,z,dem,heights] of sites){
  const top=Math.max(...heights);
  const id='dongtan-metapolis-'+key;
  const heroes=world.heroLandmarks.filter(h=>h.id===id);
  assert.equal(heroes.length,1);
  const [hero]=heroes,asset=catalog.meta.find(m=>m.id===id);
  assert.equal(hero.h,top);
  // Both plots retain their 124 m correction even under the long skybridge.
  assert.equal(hero.exclusionRadius,124);
  assert.equal(asset.r,key==='ab'?176:124);
  assert.ok(read('i18n/en')[hero.name].includes('Metapolis'));
  assert.ok(Math.hypot(X(hero.lon)-x,Z(hero.lat)-z)<.01);
  assert.equal(world.landmarkDemY[id],dem);
  const plaza=key==='ab';
  assert.deepEqual(asset.coll.map(c=>c.h),[20,...heights,...(plaza?[16.68,1.09,28.94]:[])]);
  assert.deepEqual(asset.groundOffset,plaza?[17,88]:[34,-53]);
  if(plaza){
    const bridge=asset.coll[3];
    assert.equal(bridge.low,9.28);
    for(const [u,v] of bridge.pts)assert.ok(Math.hypot(u,v)<asset.r);
    assert.ok(Math.abs(Math.hypot(...bridge.pts[1].map((u,i)=>u-bridge.pts[0][i]))-82.2)<.1);
  }
  const footprint=heroLandmarkExclusion(hero,X,Z);
  for(const [other,u,v] of sites)assert.equal(inHeroLandmarkExclusion(footprint,u,v),other===key,id);
  assert.equal(hero.exclusionPoly.length,asset.coll[0].pts.length);
  for(const [i,[lat,lon]] of hero.exclusionPoly.entries()){
    const [u,v]=asset.coll[0].pts[i];
    assert.ok(Math.hypot(X(lon)-x-u,Z(lat)-z-v)<.02);
    assert.ok(Math.hypot(u,v)<asset.r);
  }
  for(const [u,v] of [[7986,40152],[8033,40093],[7981,40335],[8018,40343],[7989,40236],[8181,40205]]){
    assert.equal(inHeroLandmarkExclusion(footprint,u,v),v<40200?key==='ab':v>40300&&key==='cd');
  }
  for(const [i,h] of heights.entries()){
    const pts=asset.coll[i+1].pts;
    for(const [u,v] of pts)assert.ok(inHeroLandmarkExclusion(footprint,x+u,z+v),id+' shaft outside podium '+[u,v]);
    const [wall,roof]=catalog.farShapes[id].slice(i*2);
    assert.equal(wall[2]+wall[8],roof[2]);
    assert.equal(roof[2]+roof[8],h);
    for(const [axis,j] of [[0,1],[1,3]]){
      assert.ok(Math.abs(pts.reduce((v,p)=>v+p[axis]/pts.length,0)-wall[j])<.01);
    }
  }
  assert.deepEqual(catalog.skyline.walls[id],[2,10,2,10]);
  const bytes=readFileSync('public/'+asset.glb),model=inspectGlb(bytes);
  assert.ok(model.tris<10000&&model.drawCalls===3&&bytes.length<850000);
  assert.ok(Math.abs(model.max[1]-top)<.05&&model.min[1]<-7);
  const {issues}=await validateBytes(bytes);
  assert.equal(issues.numErrors+issues.numWarnings,0);
  const root=(await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(bytes)).getRoot();
  const lights=root.listMaterials().find(m=>m.getBaseColorTexture()).getEmissiveTexture();
  assert.equal(root.listMaterials().filter(m=>m.getEmissiveTexture()===lights).length,2);
  const {data,width}=PNG.sync.read(Buffer.from(lights.getImage()));
  const pixel=(u,v)=>data.subarray((u+v*width)*4,(u+v*width)*4+3);
  assert.deepEqual([...pixel(128,41)],[255,20,9]);
  assert.deepEqual([...pixel(384,41)],[249,176,81]);
  let warm=0,cool=0;
  for(let r=0;r<50;r++)for(let k=0;k<44;k++){
    const [red,,blue]=pixel(k*4+2,506-r*7);
    if(red>blue&&red>100)warm++;
    if(blue>red&&blue>100)cool++;
  }
  assert.ok(warm>10&&cool>10&&warm+cool<300,id);
}
console.log('[PASS] Metapolis anchors, roof heights, shaft containment, material and lighting checks');
