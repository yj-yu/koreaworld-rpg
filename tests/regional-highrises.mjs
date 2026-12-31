import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {neighbours} from '../scripts/lib/regional-highrises/sites.mjs';
import {Raycaster,Scene,Vector3} from 'three';
import {ChunkCollider} from '../src/streamer.js';
import {localLandmarkFiles} from './helpers/landmark-meshes.mjs';
import {validateBytes} from 'gltf-validator';
import {PNG} from 'pngjs';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import '../scripts/lib/world-static.mjs';
import {heroLandmarkExclusion,inHeroLandmarkExclusion} from '../src/districts.js';

const read=k=>JSON.parse(readFileSync('public/'+k+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta');
const {origin}=read('chunks/manifest');
const X=lon=>(lon-origin.lon)*origin.kx,Z=lat=>(origin.lat-lat)*origin.kz;
import {sites as firstSurvey} from '../scripts/lib/regional-tower-sites.mjs';
import {createKoreaTiles} from '../scripts/lib/korea-tiles.mjs';
import {edges} from '../scripts/lib/residential-shell.mjs';
const tiles=createKoreaTiles('.');
assert.equal(firstSurvey.length,27);
const sites=firstSurvey.concat(neighbours);
assert.equal(sites.length,31);
const names=read('i18n/en');
const meta=[];
for(const {id,x,z,dem,top:h,entry,title,encoded,form,floors,name,oldName} of sites){
  const heroes=world.heroLandmarks.filter(h=>h.id===id);
  assert.equal(heroes.length,1);
  const [hero]=heroes,m=catalog.meta.find(m=>m.id===id);
  meta.push(m);
  assert.equal(hero.h,h);
  assert.equal(hero.name,name);
  if(form){
    const at=[];
    for(const dx of [-1,0,1])for(const dz of [-1,0,1])
      tiles.loadBlds(Math.floor(x/500)+dx,Math.floor(z/500)+dz,(P,height)=>{
        if(tiles.pip(x,z,P))at.push(height);
      });
    assert.deepEqual(at,[encoded],id+' source shell');
    if(oldName)assert.ok(!(oldName in names),id+' old name');
    assert.equal(m.coll[0].pts.length,({ilsan:16,ochang:6,unjeong:8})[form],id+' returns');
    assert.equal(hero.groundsByOutline,true);
    assert.equal(!!hero.preserveRelief,!oldName);
  }
  assert.equal(world.landmarkDemY[id],dem);
  assert.equal(names[hero.name],title);
  assert.ok(Math.hypot(X(hero.lon)-x,Z(hero.lat)-z)<.01);
  const exclusion=heroLandmarkExclusion(hero,X,Z);
  for(const {id:k,x:a,z:c} of sites)assert.equal(inHeroLandmarkExclusion(exclusion,a,c),k===id);
  const [coll]=m.coll;
  tiles.around(x,z);
  let checked=false;
  edges(null,coll.pts,(i,len,p)=>{
    for(let k=0;k<=Math.ceil(len);k++){
      const [a,,c]=p(k/Math.ceil(len),0);
      assert.ok(!tiles.inRoad(x+a,z+c),id+' road');
    }
    if(i!==entry)return;
    checked=true;
    for(let k=-6;k<=6;k++)for(let d=.7;d<=5;d+=.5){
      const [a,,c]=p(.5+k/6*Math.min(.45,8/len),0,d);
      assert.ok(!tiles.inRoad(x+a,z+c)&&!tiles.inBld(x+a,z+c),id+' porch');
    }
  });
  assert.ok(checked);
  for(const [j,[lat,lon]] of hero.exclusionPoly.entries()){
    const [a,c]=coll.pts[j];
    assert.ok(Math.hypot(X(lon)-x-a,Z(lat)-z-c)<.02);
    assert.ok(Math.hypot(a,c)<m.r);
  }
  const far=catalog.farShapes[id];
  assert.deepEqual(catalog.skyline.walls[id],[2,10,0]);
  assert.equal(far.length,3);
  assert.equal(far[0][2],-7);
  let level=-7;
  for(const part of far){
    assert.equal(part[2],level);
    level+=part[8];
  }
  assert.equal(level,h);
  assert.equal(coll.h,h-10);
  const file=readFileSync('public/'+m.glb),stats=inspectGlb(file);
  assert.ok(stats.tris<5000&&stats.drawCalls===3&&file.length<470000,id);
  assert.ok(Math.abs(stats.max[1]-h)<.01&&stats.min[1]<=-7);
  const {issues}=await validateBytes(file);
  assert.equal(issues.numErrors+issues.numWarnings,0);
  const root=(await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(file)).getRoot();
  const glass=root.listMaterials().find(m=>m.getBaseColorTexture());
  const lights=glass.getEmissiveTexture();
  assert.equal(root.listMaterials().filter(m=>m.getEmissiveTexture()===lights).length,2);
  const {data,width}=PNG.sync.read(Buffer.from(lights.getImage()));
  assert.equal(width,form==='ilsan'||form==='unjeong'?128:512);
  let lit=0;
  const rows=form?floors-3:Math.round((h-19)/3.25);
  const height=form==='unjeong'?23*9:form==='ilsan'?28*7:rows*(form==='ochang'?5:Math.min(9,Math.floor(450/rows)));
  const full=form?256:512;
  assert.equal(data.length,full*width*4);
  if(form){
    // All apartment panes stay in both levels. Frames, transoms
    // and individual downlights use the detailed index range only near the player.
    for(const kind of ['panel','water','glow']){
      const node=root.listNodes().find(n=>n.getName().endsWith('_'+kind));
      const {standardCount,detailWithin,everyDevice}=node.getExtras();
      assert.ok(standardCount>0&&standardCount<node.getMesh().listPrimitives()[0].getIndices().getCount(),id);
      assert.ok(everyDevice&&detailWithin>=m.r&&detailWithin<155,id);
    }
    const base=PNG.sync.read(Buffer.from(glass.getBaseColorTexture().getImage()));
    assert.equal(base.width,256);
    assert.equal(base.height,full);
  }
  for(let i=(full-height)*width*4;i<data.length;i+=4)if(data[i]>100)lit++;
  assert.ok(lit>1000&&lit<30000,id+' lit '+lit);
}

const restore=localLandmarkFiles(),local=globalThis.fetch;
globalThis.fetch=async f=>(f.url??f)==='data/landmarks-meta.json'
  ? Response.json({...catalog,meta}) : local(f);
let manager;
try{
  const {createLandmarkManager}=await import('../src/landmarks/index.js');
  const coll=new ChunkCollider();
  manager=createLandmarkManager({scene:new Scene(),coll,origin,heightAt:()=>2.6,hasTerrainAt:()=>true});
  assert.equal(manager.entries.length,sites.length);
  const away={x:0,z:0},first=manager.get(sites[0].id);
  manager.update(away);
  assert.equal(manager.stats().nearResident,0);
  const pending=manager.ensureNear(first);
  manager.update(away);
  await pending;
  assert.ok(!first.nearLoaded);
  for(const {id,x,z,top:h,entry} of sites){
    const e=manager.get(id),pts=e.coll[0].pts;
    const probe=()=>{
      edges(null,pts,(i,len,p)=>{
        if(i!==entry)return;
        for(const d of [2,-1]){
          const [a,,c]=p(.5,0,d);
          assert.equal(!!coll.push({x:x+a,z:z+c},.35,e.y+1),d<0,id);
        }
      });
      assert.equal(coll.roofAt(x,z,Infinity),-Infinity);
    };
    probe();
    await manager.ensureNear(e);
    manager.update(e);
    e.nearGroup.updateMatrixWorld(true);
    const ray=new Raycaster(new Vector3(x,e.y+h+10,z),new Vector3(0,-1,0));
    const [hit]=ray.intersectObject(e.nearGroup,true);
    assert.ok(hit&&Math.abs(hit.point.y-e.y-h)<.06,id);
    probe();
  }
  manager.update(away);
  assert.equal(manager.stats().nearResident,0);
  await manager.ensureNear(first);
  manager.update(first);
  assert.ok(first.nearLoaded);

}finally{
  manager?.dispose();
  restore();
}
console.log('[PASS] 31 regional tower silhouettes, entrances, heights, lighting and mesh budgets');
