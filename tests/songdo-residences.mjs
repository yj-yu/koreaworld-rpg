import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBytes} from 'gltf-validator';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {Matrix4,Vector3} from 'three';
import {PNG} from 'pngjs';

const read = path => JSON.parse(readFileSync('public/data/'+path+'.json'));
const catalog = read('landmarks-meta'), world = read('world-static');
import '../scripts/lib/world-static.mjs';
import {heroLandmarkExclusion,inHeroLandmarkExclusion} from '../src/districts.js';

const {origin}=JSON.parse(readFileSync('public/chunks/manifest.json'));
const toX=lon=>(lon-origin.lon)*origin.kx,toZ=lat=>(origin.lat-lat)*origin.kz;
const en=JSON.parse(readFileSync('public/i18n/en.json'));
const towers=[
  ['artwin-north',-30564,19264,9],['artwin-south',-30540,19341,9],
  ['first-world-north',-29100,19378,8],['first-world-west',-29255,19463,6],
  ['first-world-south',-29087,19556,8],['first-world-east',-28923,19468,4],
  ['central-1-west',-30093,18768,4,163,45],['central-1-middle',-30018,18881,6,163,45],
  ['central-1-east',-29923,18914,4,163,45],['central-2-west',-29846,19031,4,169,47],
  ['central-2-middle',-29746,19054,4,152,40],['central-2-east',-29666,19168,4,152,40],
];
for(const [key,x,z,count,top,levels] of towers){
  const id='songdo-'+key,art=key.startsWith('artwin'),h=top??(art?208:237);
  const heroes=world.heroLandmarks.filter(e=>e.id===id);
  assert.equal(heroes.length,1,id);
  const [hero]=heroes;
  assert.ok(Math.hypot(toX(hero.lon)-x,toZ(hero.lat)-z)<.01,id);
  assert.equal(hero.h,h);
  assert.equal(world.landmarkDemY[id],2.6);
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
  const far=catalog.farShapes[id];
  assert.equal(far.length,art?4:2,id);
  assert.equal(catalog.skyline.walls[id].length,far.length);
  assert.ok(far.every(a=>a[0]==='b'&&a.slice(1).every(Number.isFinite)&&Math.min(...a.slice(4,7))>0),id);
  const cap=far.at(-1);
  assert.equal(cap[2]+cap[5],h,'near and distant roof heights');
  assert.equal(Math.max(...far.map(a=>a[2]+a[5])),h,id);
  assert.ok(far.slice(0,-1).every(a=>Math.abs(a[7])>.1),id+' missing bearing');
  const file=readFileSync('public/'+meta.glb);
  const result=await validateBytes(file);
  assert.equal(result.issues.numErrors+result.issues.numWarnings,0,id);
  const stats=inspectGlb(file);
  assert.ok(Math.abs(stats.max[1]-h)<.5 && stats.min[1]<-5,id);
  assert.equal(stats.drawCalls,3);
  if(top)assert.ok(stats.tris<5000 && file.length<560000,id);
  else assert.ok(stats.tris<3600 && file.length<440000,id);
  if(!top&&!art){
    // The southern plan has a notch. The screen and fan casings must
    // stay over the roof, allowing only the cornice and edge lights.
    const doc=await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(file);
    const point=new Vector3();
    let corners=0;
    for(const node of doc.getRoot().listNodes()){
      const transform=new Matrix4().fromArray(node.getWorldMatrix());
      for(const prim of node.getMesh()?.listPrimitives()??[]){
        const pos=prim.getAttribute('POSITION');
        for(let i=0;i<pos.getCount();i++){
          point.fromArray(pos.getElement(i,[])).applyMatrix4(transform);
          if(point.y<=h-15.5)continue;
          corners++;
          assert.ok(inHeroLandmarkExclusion(ex,x+point.x,z+point.z,.65),id+' crown above pavement');
        }
      }
    }
    assert.ok(corners>100,id+' missing roof structure');
  }
  if(top){
    const doc=await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(file);
    const node=doc.getRoot().listNodes().find(n=>n.getName()===id+'_water');
    const mesh=node.getMesh().listPrimitives()[0];
    assert.ok(mesh.getMaterial().getBaseColorTexture());
    const glass=mesh.getAttribute('POSITION');
    const worldMatrix=new Matrix4().fromArray(node.getWorldMatrix());
    const point=new Vector3();
    // Project the glass onto the outward normal of the lakeside edge.
    const second=key.startsWith('central-2'),edge=second?2:count===6?3:1;
    const [[a,b],[c,d]]=meta.coll[0].pts.slice(edge,edge+2);
    const depth=[];
    for(let i=0;i<glass.getCount();i++){
      const {x:u,z:v}=point.fromArray(glass.getElement(i,[])).applyMatrix4(worldMatrix);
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
  assert.equal(height,512);
  if (art) {
    const red = (floor, x, y) => data[4 * ((511 - 7 * floor - y) * width + x)];
    // Gold below the attic, with dark rooms behind the ventilation bands.
    assert.ok(red(2, 0, 0) > red(33, 0, 0) && red(50, 0, 0) < 12);
    for (const f of [16, 36]) for (let x = 2; x < width; x += 8) assert.ok(red(f, x, 2) < 60);
  }
  let on=0;
  const rows=levels??(art?57:61);
  for(let y=509;y>511-rows*7;y-=7)for(let x=2;x<512;x+=8)if(data[(y*width+x)*4]>60)on++;
  const ratio=on/(64*rows);
  assert.ok(art?ratio>.23&&ratio<.31:top?ratio>.14&&ratio<.20:ratio>.07&&ratio<.13,id);
}

console.log('[PASS] Twelve Songdo towers, exclusions, anchors, GLB budgets and night windows');
