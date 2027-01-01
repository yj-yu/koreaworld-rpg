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
for(const {id,x,z,dem,top:h,entry,title,encoded,form,floors,name,oldName,key,district,number} of sites){
  const heroes=world.heroLandmarks.filter(h=>h.id===id);
  assert.equal(heroes.length,1);
  const [hero]=heroes,m=catalog.meta.find(m=>m.id===id);
  meta.push(m);
  assert.equal(hero.h,h);
  assert.equal(hero.name,name);
  let survey;
  if(form){
    const at=[];
    for(const dx of [-1,0,1])for(const dz of [-1,0,1])
      tiles.loadBlds(Math.floor(x/500)+dx,Math.floor(z/500)+dz,(P,height)=>{
        if(tiles.pip(x,z,P)){at.push(height);survey=P;}
      });
    assert.deepEqual(at,[encoded],id+' source shell');
    if(oldName)assert.ok(!(oldName in names),id+' old name');
    const regional = district==='gwangju' ? ({102:8,107:4,110:4})[number] :
      ({sokcho:14,daejeon:11,ulsan:4})[district];
    assert.equal(m.coll[0].pts.length,({regional,ilsan:16,ochang:6,unjeong:8,ungcheon:id.endsWith('-a')?14:13,
      campus:({101:12,104:9,201:4,301:8,401:14})[key]})[form],id+' returns');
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
  // In Campus Town Sky 201 a 9-corner U combines three masses.
  // Preserve its nine survey points and test the entrance on the
  // first (tall) mass. The two lanes have their own clearance test.
  const split=form==='campus'&&key===201;
  if(split) assert.equal(hero.exclusionPoly.length,9);
  for(const [j,[lat,lon]] of hero.exclusionPoly.entries()){
    const k=2*(hero.exclusionPoly.length-1-j);
    const [a,c]=split?[survey[k]-x,survey[k+1]-z]:coll.pts[j];
    assert.ok(Math.hypot(X(lon)-x-a,Z(lat)-z-c)<.02,id);
    assert.ok(Math.hypot(a,c)<m.r);
  }
  const far=catalog.farShapes[id];
  const extra=form==='campus'?({101:0,104:0,201:4,301:2,401:1})[key]:0;
  const twins = district === 'ulsan';
  const finishes = {201:[2,10,2,10],301:[2,1],401:[11]};
  const tail = twins ? [2,10,0] : form==='campus' && extra ? finishes[key] : [];
  assert.deepEqual(catalog.skyline.walls[id],[2,10,0,...tail],id);
  assert.equal(far.length,twins ? 6 : 3+extra);
  if(form==='campus') assert.equal(m.coll.length,1+extra);
  for(let i=0;i<extra;i++){
    const p=far[3+i],box=m.coll[1+i];
    assert.equal(p[2],box.low??-7);
    assert.ok(Math.abs(p[2]+p[8]-box.h)<.001);
  }
  assert.equal(far[0][2],-7);
  let level=-7;
  for(const part of far.slice(0,3)){
    assert.equal(part[2],level);
    level+=part[8];
  }
  assert.equal(level,h);
  if (twins) {
    assert.equal(m.coll.length,4,id);
    assert.equal(coll.h,11.88,id);
    assert.equal(m.coll[1].low,coll.h);
    assert.equal(m.coll[1].h,h-10);
    assert.equal(m.coll[3].low,m.coll[2].h);
    assert.equal(m.coll[3].h,m.coll[2].h-coll.h+h-10);
    assert.equal(far[3][1],41);
    assert.equal(far[3][3],-13);
    assert.ok(Math.abs(m.coll[3].h+10-far[5][2]-far[5][8])<.001);
  } else assert.equal(coll.h,h-10);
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
  assert.equal(width,['ilsan','unjeong','ungcheon','campus','regional'].includes(form)?128:512);
  let lit=0;
  const rows=form?floors-3:Math.round((h-19)/3.25);
  const height=form==='regional'?24*8:form==='campus'?34*6:form==='ungcheon'?20*10:form==='unjeong'?23*9:form==='ilsan'?28*7:rows*(form==='ochang'?5:Math.min(9,Math.floor(450/rows)));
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
    const office=id==='songdo-campustown-rise-c';
    const [u,v]=office?[-11.64*Math.cos(.648)+20.76*Math.sin(.648),
      -11.64*Math.sin(.648)-20.76*Math.cos(.648)]:[0,0];
    const ray=new Raycaster(new Vector3(x+u,e.y+h+10,z+v),new Vector3(0,-1,0));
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
