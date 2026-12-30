// Yeosu Expo aquarium. Both walks end at the *closed* outer glass. Exercise
// actual collision, camera booms and both index ranges after a terrain swap.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { inspectGlb, checkGlbStats } from '../public/contribute/asset-checks.mjs';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { readParts } from './lib/packed-surfaces.mjs';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { id, plan, entranceGeometry, clearing } from '../scripts/lib/yeosu-aquarium/site.mjs';
import { verifyGlbBuffer, parseGlbBuffer } from '../scripts/lib/glb-watermark.mjs';

const glb = readFileSync('public/models/heroes/'+id+'.glb');
const {json} = parseGlbBuffer(glb);
assert.equal(json.meshes.flatMap(m=>m.primitives).length, 1);
const [p] = json.meshes[0].primitives, size = json.accessors[p.indices].count/3;
assert.ok(size <= 3832+6100 && glb.length <= 142420+500000);
assert.equal(json.nodes[0].extras.detailWithin,420);
assert.equal(json.nodes[0].extras.everyDevice,true);
assert.equal(json.materials[0].emissiveTexture.index >= 0, true);
assert.ok(verifyGlbBuffer(glb).passed);
assert.deepEqual(checkGlbStats(inspectGlb(glb),'landmark',id+'.glb').errors,[]);
assert.ok(json.nodes[0].extras.standardCount/3 <= 3156);


const [part] = await readParts(id);
const extent=Math.max(...part.vertices.map(v=>Math.hypot(v.x,v.z)));
assert.ok(extent<=78,'existing site radius '+extent);
const hero=WORLD_STATIC.heroLandmarks.find(h=>h.id===id);
assert.deepEqual([hero.lat,hero.lon,hero.name],[34.746294,127.748559,'여수 엑스포 해양아쿠아리움']);
const land=await approach(id,67960,312900,12,9);
const {site,coll,e,world,load,walk,citizen,probe,floor,heightAt}=land;
const rule=JSON.parse(readFileSync('scripts/patches/honam-overrides.json'))[id];
const circles=JSON.parse(readFileSync('public/data/landmark-tree-clear.json')).circles;
const tag='생태관 동물원 '+hero.name;
assert.deepEqual(rule.clearings,[clearing]);
assert.deepEqual(circles.filter(c=>c[3]===tag),[[hero.lat,hero.lon,81,tag]]);
assert.deepEqual(circles.filter(c=>c[3]===tag+' 2'),[[34.745879,127.749162,10,tag+' 2']]);
for(const [key,value] of Object.entries(entranceGeometry(site))){
  assert.deepEqual(site[key],value,key);
  assert.deepEqual(rule.meta[key],value,'rebaked '+key);
}
assert.deepEqual([site.near,site.pre,site.ev,site.r,site.ry,site.yOff],[1600,320,620,78,-.813,-1.77]);

// Decimetre window of the game's 10 m mesh, north to south. These are game
// heights, including the offline fallback, not a terrain image or a survey.
const live=[
  49,47,43,42,42,42,41,41,41,41,41,40,
  56,53,49,48,46,45,45,45,45,44,44,42,
  62,58,55,52,49,49,48,48,48,47,46,45,
  66,62,57,54,50,50,49,49,49,48,47,46,
  70,65,60,54,50,50,50,50,50,49,48,47,
  73,67,61,54,50,51,51,51,51,50,49,47,
  76,69,62,55,51,51,51,52,52,50,49,47,
  77,70,63,58,54,51,51,51,52,51,50,47,
  77,70,64,60,55,52,50,51,53,52,50,47,
];
const offline=[
  32,30,28,28,27,26,26,26,26,26,26,26,
  34,32,30,29,28,27,26,26,26,26,26,26,
  35,34,32,31,29,28,27,26,26,26,26,26,
  37,35,34,32,31,29,28,27,26,26,26,26,
  38,37,36,34,32,30,28,28,27,26,26,26,
  40,39,37,36,34,32,30,29,29,28,27,26,
  42,40,38,37,35,34,32,31,30,30,29,28,
  44,42,40,38,37,35,34,33,32,31,31,30,
  46,43,41,40,39,37,36,35,34,33,33,31,
];
const east=[-8.61,-6.45,-4.29],south=[-3.888,-1.584,.72,3.024,5.328];
const eastH=v=>1.68+.014*(v+6.45);
function stopped(u,v){
  const [x,z]=world(u,v);
  assert.ok(coll.push({x,z},.31,floor(x,z)+.45),'walked through '+[u,v]);
}
// Oblique views through the flared cheek, overhead disk, planted edge and
// side portal. Looking straight at the doors misses these intersections.
function oblique(u,v,yaw,pitch){
  const [x,z]=world(u,v),h=floor(x,z)+1.6,a=yaw*Math.PI/180;
  const radius=7*Math.cos(pitch),[tx,tz]=world(u+radius*Math.cos(a),v+radius*Math.sin(a));
  const head=new Vector3(x,h,z),eye=new Vector3(tx,h+7*Math.sin(pitch),tz);
  createWalkCamera(coll)(eye,head,1/30);
  const length=eye.distanceTo(head),dir=eye.sub(head).normalize().applyAxisAngle(new Vector3(0,1,0),-site.ry);
  assert.ok(length>.4&&length<7,'unprotected camera '+[u,v,yaw,pitch]);
  for(const low of [false,true]){
    const hit=land.ray(u,h-e.y-site.yOff,v,...dir.toArray(),low);
    assert.ok(hit-length>.08,'clipped camera '+[u,v,yaw,pitch,hit,length,low]);
  }
}
for(const [tile,datum] of [[offline,2.05828],[live,4.28998],[offline,2.05828]]){
  const stats=load(tile,datum);
  function check(a,b){
    for(const [run,hz] of [[false,20],[true,20],[true,60]]){
      walk(a,b,run,hz);
      walk(b,a,run,hz);
    }
    for(let i=0;i<=24;i++){
      const u=a[0]+(b[0]-a[0])*i/24,v=a[1]+(b[1]-a[1])*i/24;
      citizen(u,v);
      for(const low of [false,true])probe(u,v,low);
    }
  }
  for(const v of east){
    check([79,v,null],[51.94,v,eastH(v)]);
    stopped(51.31,v);
  }
  for(const u of south){
    check([u,31,null],[u,21.15,1.535]);
    stopped(u,20.48);
  }
  // Walk under all the solar crowns, between their trunks and the rill.
  check([77,-1.15,null],[59.25,-1.15]);
  check([62,-10.8],[71.4,-10.8]);
  for(const [x,z] of plan.trees)stopped(x,z);
  for(const [x0,x1] of plan.seats)stopped((x0+x1)/2,-12.12);
  stopped(65,1.51);
  for(const [u,v] of [[74.746,-11.4],[74.746,-6.5],[74.746,.1],
    [-5.38,24.59],[0,24.59],[5.6,24.59]]){
    const at=world(u,v),step=floor(...at)-heightAt(...at);
    assert.ok(step>.012&&step<.197,'edge '+[u,v,step]);
  }
  for(const [x,z,yaw,pitch] of [[52,-4.29,45,.12],[70,-4.29,90,.71],
    [70,-1.15,225,.38],[65,-8.61,270,.12],[74.6,-1.15,225,.71],
    [-3.888,24.3,225,.71],[-1.584,22.6,180,.71],[-1.584,26.9,225,.71]]){
    oblique(x,z,yaw,pitch);
  }
  assert.ok(stats.gap<.024&&stats.clear>2.65,JSON.stringify(stats));
  console.log(id,datum,stats);
}
await checkCameras({[id]:{
  distance:.92,
  doors:[...east.map(v=>[51.5,v,1,0,eastH(v)]),...south.map(u=>[u,20.68,0,1,1.535])],
  posts:plan.trees.map(([u,v])=>[u,v,0,-1,1.68-.83*(u-54.8)/19.95])
}});
