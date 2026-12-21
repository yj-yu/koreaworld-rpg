import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBytes} from 'gltf-validator';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {NodeIO} from '@gltf-transform/core';
import {PNG} from 'pngjs';

const read = path => JSON.parse(readFileSync('public/data/'+path+'.json'));
const catalog = read('landmarks-meta'), world = read('world-static');
import '../scripts/lib/world-static.mjs';
import {heroLandmarkExclusion,inHeroLandmarkExclusion} from '../src/districts.js';

const {origin}=JSON.parse(readFileSync('public/chunks/manifest.json'));
const toX=lon=>(lon-origin.lon)*origin.kx,toZ=lat=>(origin.lat-lat)*origin.kz;
const en=JSON.parse(readFileSync('public/i18n/en.json'));
const towers=[
  ['artwin-north',-30564,19264,9,3],['artwin-south',-30540,19341,9,3],
  ['first-world-north',-29100,19378,8,11.42],['first-world-west',-29255,19463,6,10.17],
  ['first-world-south',-29087,19556,8,9.84],['first-world-east',-28923,19468,4,11.12],
  ['central-1-west',-30093,18768,4,3,163,45],['central-1-middle',-30018,18881,6,3,163,45],
  ['central-1-east',-29923,18914,4,3.97,163,45],['central-2-west',-29846,19031,4,4.84,169,47],
  ['central-2-middle',-29746,19054,4,6.08,152,40],['central-2-east',-29666,19168,4,7.04,152,40],
];
for(const [key,x,z,count,dem,top,levels] of towers){
  const id='songdo-'+key,art=key.startsWith('artwin'),h=top??(art?208:237);
  const heroes=world.heroLandmarks.filter(e=>e.id===id);
  assert.equal(heroes.length,1,id);
  const [hero]=heroes;
  assert.ok(Math.hypot(toX(hero.lon)-x,toZ(hero.lat)-z)<.01,id);
  assert.equal(hero.h,h);
  assert.equal(world.landmarkDemY[id],dem);
  assert.ok(en[hero.name]&&en[hero.gu]);
  const ex=heroLandmarkExclusion(hero,toX,toZ);
  for(const [other,u,v] of towers)assert.equal(inHeroLandmarkExclusion(ex,u,v),key===other,id);
  const meta=catalog.meta.find(e=>e.id===id);
  assert.ok(meta.far&&meta.approxDims&&meta.approxFacade);
  assert.equal(meta.coll[0].pts.length,count);
  assert.equal(hero.exclusionPoly.length,count);
  for(const [i,[a,b]] of hero.exclusionPoly.entries()){
    const [dx,dz]=meta.coll[0].pts[i];
    assert.ok(Math.hypot(toX(b)-x-dx,toZ(a)-z-dz)<.01,id);
  }
  assert.equal(meta.coll[0].h,h);
  const cap=catalog.farShapes[id].at(-1);
  assert.equal(cap[2]+cap[8],h,'near and distant roof heights');
  assert.equal(catalog.skyline.walls[id].length,2);
  const file=readFileSync('public/'+meta.glb);
  const result=await validateBytes(file);
  assert.equal(result.issues.numErrors+result.issues.numWarnings,0,id);
  const stats=inspectGlb(file);
  assert.ok(Math.abs(stats.max[1]-h)<.5 && stats.min[1]<-5,id);
  assert.equal(stats.drawCalls,3);
  if(top)assert.ok(stats.tris<5000 && file.length<560000,id);
  else assert.ok(stats.tris<3600 && file.length<440000,id);
  if(top){
    const doc=await new NodeIO().readBinary(file);
    const glass=doc.getRoot().listMeshes().flatMap(m=>m.listPrimitives())
      .find(p=>p.getMaterial().getBaseColorTexture()).getAttribute('POSITION');
    // Project the glass onto the outward normal of the lakeside edge.
    const second=key.startsWith('central-2'),edge=second?2:count===6?3:1;
    const [[a,b],[c,d]]=meta.coll[0].pts.slice(edge,edge+2);
    const depth=[];
    for(let i=0;i<glass.getCount();i++){
      const [u,,v]=glass.getElement(i,[]);
      depth.push(((u-a)*(d-b)-(v-b)*(c-a))/Math.hypot(c-a,d-b));
    }
    if(second){
      assert.ok(Math.max(...depth)>7&&Math.max(...depth)<7.1,id);
      assert.ok(new Set(depth.filter(v=>v>0.1).map(v=>v.toFixed(2))).size>=10,id);
    }else{
      assert.ok(Math.abs(Math.max(...depth)-2.02)<.01,id);
      assert.ok(depth.filter(v=>v>1.99).length>=80,id);
    }
  }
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
  const rows=levels??(art?57:61);
  for(let y=509;y>511-rows*7;y-=7)for(let x=2;x<512;x+=8)if(data[(y*width+x)*4]>60)on++;
  const ratio=on/(64*rows);
  assert.ok(art?ratio>.23&&ratio<.31:top?ratio>.14&&ratio<.20:ratio>.07&&ratio<.13,id);
}

// Keep the shared frontage parallel to the southwest edge of the KR hall.
// Its rear corners must stay outside the mapped building.
const civic='civic-incheon-songdo-convensia';
const hall=world.heroLandmarks.find(h=>h.id===civic);
const frontage=catalog.meta.find(m=>m.id===civic);
const dx=141.5,dz=129.6;
const offset=(dx*(toZ(hall.lat)-19723.7)-dz*(toX(hall.lon)+29329.8))/Math.hypot(dx,dz);
assert.ok(Math.abs(offset-22.16)<.02);
assert.ok(Math.abs(frontage.ry+Math.atan2(dz,dx))<.001);
assert.equal(world.landmarkDemY[civic],6.84);
console.log('[PASS] Twelve Songdo towers, exclusions, anchors, GLB budgets, night windows and hall frontage');
