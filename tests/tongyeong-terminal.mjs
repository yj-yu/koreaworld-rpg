// Tongyeong terminal with two crossings between the town forecourt and the quay.
// Existing ferry services use their own network.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { inspectGlb, checkGlbStats } from '../public/contribute/asset-checks.mjs';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { readParts } from './lib/packed-surfaces.mjs';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import {id,plan,hallGeometry,pad,local} from '../scripts/lib/tongyeong/ferry-site.mjs';
import { verifyGlbBuffer, parseGlbBuffer } from '../scripts/lib/glb-watermark.mjs';

const glb = readFileSync('public/models/heroes/'+id+'.glb');
const {json} = parseGlbBuffer(glb);
assert.equal(json.meshes.flatMap(m=>m.primitives).length, 1);
const [p] = json.meshes[0].primitives, size = json.accessors[p.indices].count/3;
assert.ok(size <= 3820+6000 && glb.length <= 137372+500000);
assert.equal(json.nodes[0].extras.detailWithin,213);
assert.equal(json.nodes[0].extras.everyDevice,true);
assert.equal(json.materials[0].emissiveTexture.index >= 0, true);
assert.ok(verifyGlbBuffer(glb).passed);
assert.deepEqual(checkGlbStats(inspectGlb(glb),'landmark',id+'.glb').errors,[]);
assert.ok(json.nodes[0].extras.standardCount/3 <= 4200);

const [part] = await readParts(id);
const extent=Math.max(...part.vertices.map(v=>Math.hypot(v.x,v.z)));
assert.ok(extent<=58,'existing site radius '+extent);
const hero=WORLD_STATIC.heroLandmarks.find(h=>h.id===id);
assert.deepEqual([hero.lat,hero.lon,hero.name],[34.8398066,128.4202207,'통영항 여객유람선터미널']);
assert.equal(hero.h,plan.peak);
assert.ok(Math.abs(Math.max(...part.vertices.map(v=>v.y))-hero.h)<.01);
console.log(id,size,'triangles',json.nodes[0].extras.standardCount/3,'standard',glb.length,'bytes');
const land=await approach(id,127210,302480,11,11);
const {site,coll,e,world,load,walk,citizen,probe,floor,heightAt}=land;
for(const [key,value] of Object.entries(hallGeometry())){
  assert.deepEqual(site[key],value,key);
}
assert.deepEqual([site.near,site.pre,site.ev,site.r,site.ry,site.yOff],[1900,280,560,58,0,0]);
const pads=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
const registered=pads.filter(([x,z,q])=>x===127&&z===302&&q===5803);
assert.deepEqual(registered,[pad]);

// Reapply just this building's grade on a decimetre window of each game
// terrain. The reference is the streamed centre node, not an absolute datum.
function grade(grid){
  const [, , anchor, offsets]=registered[0], datum=grid[5*11+5];
  for (const [d,h] of offsets) {
    const x=(anchor+d)%105-23, z=Math.floor((anchor+d)/105)-50;
    assert.ok(x>=0&&x<11&&z>=0&&z<11);
    grid[z*11+x]=datum+h;
  }
  return grid;
}
const live = grade([
  29,28,23,20,20,20,20,20,21,24,30,
  24,24,22,20,20,20,26,26,26,29,34,
  20,20,20,20,20,20,26,26,29,34,38,
  20,20,20,20,20,20,26,28,34,39,39,
  20,20,20,20,20,20,26,29,36,40,39,
  20,20,20,20,20,20,26,29,35,38,37,
  20,20,20,20,20,20,26,29,31,32,31,
  16,16,16,17,19,20,26,26,26,26,26,
  10,11,11,13,18,19,26,26,26,26,26,
  5,9,10,11,13,17,20,20,20,18,12,
  2,6,8,10,11,14,17,19,20,0,14,
]);
const offline = grade([
  38,39,38,38,38,37,36,34,33,32,31,
  34,35,35,35,35,34,33,32,31,30,28,
  32,32,32,32,32,32,30,29,28,27,27,
  29,30,30,30,30,30,28,27,26,26,26,
  27,28,28,28,28,28,27,26,26,26,26,
  26,27,27,26,26,26,26,26,26,26,26,
  24,25,25,25,25,25,26,26,26,26,26,
  23,24,23,23,23,23,26,26,26,26,26,
  22,22,22,22,22,22,26,26,26,26,26,
  21,21,21,21,21,21,21,21,21,21,20,
  21,21,21,21,21,21,21,20,20,0,20,
]);
const at=(x,z)=>world(...local(x,z));
function stopped(u,v){
  const [x,z]=at(u,v),y=floor(x,z);
  assert.ok(coll.push({x,z},.35,y+.5),'open wall '+[u,v]);
}
function arm(u,v,angle,pitch){
  const p=at(u,v),a=angle*Math.PI/180, h=floor(...p)+1.6;
  const [tx,tz]=at(u+7*Math.cos(pitch)*Math.cos(a), v+7*Math.cos(pitch)*Math.sin(a));
  const head=new Vector3(p[0],h,p[1]),eye=new Vector3(tx,h+7*Math.sin(pitch),tz);
  createWalkCamera(coll)(eye,head,1/30);
  const length=eye.distanceTo(head),dir=eye.sub(head).normalize();
  const [x,z]=local(u,v);
  for(const far of [false,true]){
    const hit=land.ray(x,h-e.y,z,...dir.toArray(),far);
    assert.ok(hit-length>.08,'camera crossed '+[u,v,angle,pitch,length,hit,far]);
  }
  return length;
}
const paths=[[-21,-28,-21,27],[21,-28,21,27],[-21,0,21,0],
  [-21,-9,21,-9],[-21,9,21,9],[-.6,-9,-.6,9]];
for(const [tile,datum] of [[offline,2.6],[live,2],[offline,2.6]]){
  const stats=load(tile,datum);
  for(const [x,z,u,v] of paths){
    const a=[...local(x,z),z<-25?null:plan.floor], b=[...local(u,v),v>24?null:plan.floor];
    for(const [run,fps] of [[false,20],[true,20],[true,60]]){
      walk(a,b,run,fps);
      walk(b,a,run,fps);
    }
    for(let i=0;i<=28;i++){
      const p=local(x+(u-x)*i/28,z+(v-z)*i/28);
      citizen(...p);
      for(const low of [false,true])probe(...p,low);
    }
  }
  for (const [u,v,to,bottom] of plan.approaches){
    const sign=Math.sign(to), glass=v-2.58*sign;
    // A straight boom clears the open doorway. The jamb seen obliquely
    // and the low exterior canopy must both shorten it before contact.
    assert.ok(arm(u,glass-sign*1.5,90*sign,.08)>6.99);
    assert.ok(arm(u,glass+sign*1.5,90*sign,.78)<6);
    for (const angle of [90*sign-45,90*sign+45])
      assert.ok(arm(u,glass-1.62*sign,angle,.38)<4);
    for (const offset of [-.9,.9]){
      const x=u+offset;
      const a=[...local(x,to+sign),null], b=[...local(x,glass-sign),plan.floor];
      walk(a,b,true,20);
      walk(b,a,false,20);
      stopped(u+Math.sign(offset)*2.4,glass);
      stopped(u+Math.sign(offset)*3.08,(v+to)*.5);
    }
    for(const offset of [-2.55,0,2.55]){
      const loc=at(u+offset,to),step=bottom+e.y-heightAt(...loc);
      assert.ok(step>.02&&step<.19,'toe '+[u,v,step]);
      for(const t of [.03,.5,.97]){
        const z=v+t*(to-v), loc=at(u+offset,z);
        const y=e.y+plan.floor+(bottom-plan.floor)*t;
        assert.ok(Math.abs(floor(...loc)-y)<.01 && y>heightAt(...loc)+.01);
        if(!offset)for(const low of [false,true])probe(...local(u,z),low);
      }
    }
  }
  // From the aisle, a diagonal camera boom just grazes the
  // second band of windows. Test both end bays from the return walk.
  for (const x of [-20,20])assert.ok(arm(x,0,x<0?135:45,.38)<7);
  for(const x of plan.posts)for(const v of plan.lines)stopped(x,v);
  for(const x of plan.banks)for(const v of plan.rows)stopped(x,v);
  stopped(0,-10.36);
  stopped(30,2);
  stopped(-40,1);
  assert.ok(stats.gap<.024&&stats.clear>2.75,JSON.stringify(stats));
  console.log(id,datum,stats);
}
await checkCameras({[id]:{
  baked:[0,0,plan.ry],
  doors:plan.approaches.map(([u,v,to])=>[u+1.70,v-Math.sign(to)*2.58,0,Math.sign(to),plan.floor]),
  posts:plan.posts.map(x=>[x,-7.65,1,0,plan.floor])
}});
