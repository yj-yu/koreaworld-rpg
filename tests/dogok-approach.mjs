import {parallel} from './helpers/road-path.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {ChunkCollider} from '../src/streamer.js';
import {roadWorker,terrainY,manifest} from '../scripts/lib/seoul-road-worker.mjs';
import {displayedGround} from '../scripts/lib/displayed-ground.mjs';
import {setTrafficMeta} from '../src/props/streetlights.js';
import {buildRoadGraph} from '../src/traffic/index.js';
const {min,max,hypot,abs,ceil}=Math;
const json=name=>JSON.parse(fs.readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)));
setTrafficMeta(json('traffic-meta'));
const {mapRoads,places,zones,mapOW,mapW}=manifest;
const tunnels=json('tunnel-roads'),links=json('road-links'),side=json('side-roads'),turns=json('turn-links');
const roads=mapRoads.concat(tunnels,links.roads,side.roads,turns.roads);
const ow=mapOW+'0'.repeat(tunnels.length)+links.ow+side.ow+turns.ow;
const {edges,nodes}=buildRoadGraph(roads,places,zones,ow,mapW,{oneWayLinks:manifest.oneWayLinks});
// The graph coalesces nearby intersection nodes. Follow actual directed
// edges from junction to junction, including the one-way return loop.
const byRoad=new Map();
for(const e of edges){
  if(!byRoad.has(e.ri))byRoad.set(e.ri,[]);
  byRoad.get(e.ri).push(e);
}
function route(...ids) {
  let choices=byRoad.get(ids[0]);
  for (const id of ids.slice(1)) {
    const next=byRoad.get(id);
    assert.ok(next?.length,'Missing road '+id);
    choices=next.filter(e=>choices.some(a=>a.v===e.u&&nodes[a.v][3].includes(e.id)));
    assert.ok(choices.length,'Traffic cannot reach road '+id+' on '+ids.join(','));
  }
}
route(13079,14572,13103,13394,13396,13395,14573,14576,13334);
route(13405,13398,14575,13402,13397,14568,14569,13103,14572,13079);
route(13397,14568,14570,14571,13396,13395,14573,14574,13399);
for(const ri of [13394,14569,14570,14571]) {
  const [e,...others]=byRoad.get(ri);
  assert.equal(others.length,0,'Unexpected junction or reversed flow on '+ri);
  assert.deepEqual(Array.from(e.pts.slice(0,2)),mapRoads[ri].slice(2,4));
}
const world=new ChunkCollider(),build=await roadWorker({observePavement(){}});
const floorAt=await displayedGround(['7,7','8,6','8,7','7,6']);
const pieces=[];
for (const [i,j] of [[17,13],[17,14],[16,14],[15,14],[16,13]]){
  const {road,roadSegs}=await build(i,j,true);
  world.setRoad(i+','+j,road,roadSegs);
  pieces.push(roadSegs);
}
// Use a continuous parallel path around bends, including chunk seams.
// A fresh offset on each straight segment would jump across the corner.
function profile(rows,off) {
  const path=[];
  for(const [tile,id] of rows) {
    const {pts,ys}=pieces[tile][id];
    if(path.length)assert.deepEqual(pts[0],path.at(-1).pt);
    for(let i=0;i<pts.length;i++){
      const p=ys?.[i];
      if(path.length&&i===0) {
        if(p!=null&&path.at(-1).y!=null)assert.ok(abs(p-path.at(-1).y)<.01);
        if(p!=null)path.at(-1).y=p;
        continue;
      }
      path.push({pt:pts[i],y:p});
    }
  }
  parallel(path,off);
  let last,step=0,count=0,gap=Infinity,head=Infinity,inside=0,error=0,bump=0;
  const at={};
  for(let k=1;k<path.length;k++) {
    const a=path[k-1],b=path[k],dx=b.x-a.x,dz=b.z-a.z,n=ceil(hypot(dx,dz)*4);
    for(let j=0;j<n;j++) {
      const t=j/n,x=a.x+t*dx,z=a.z+t*dz;
      const ground=max(terrainY(x,z),floorAt(x,z));
      const target=a.y==null||b.y==null?ground+.1:a.y*(1-t)+b.y*t;
      const y=world.roadAt(x,z,target+1.4,target),p=[x,z,y,ground].map(e=>+e.toFixed(2));
      const delta=abs(y-target);
      if(delta>error){error=delta;at.error=p;}
      if(y-ground<gap){gap=y-ground;at.gap=p;}
      if(last!==undefined&&abs(last-y)>step){step=abs(last-y);at.step=p;}
      const h=world.roadCeilAt(x,z,y,y+14)-y;
      if(isFinite(h))inside++;
      if(h<head){head=h;at.head=p;}
      if(world.push({x,z},.96,y+.6)){bump++;at.bump=p;}
      last=y;count++;
    }
  }
  return {count,step,gap,head,inside,error,bump,at};
}
const east=[[2,17],[1,14],[0,3],[0,22]],west=[[0,20],[0,2],[1,13],[2,16]];
const loop=[23,27,25,29,81,82].map(i=>[0,i]);
const above=[[[2,3]],[[2,12],[2,4],[4,2]],[[2,12],[2,5]]];
let probes=0,minimum=Infinity,maxStep=0;
for(const rows of [east,west,loop,...above])for(const off of [-2,0,2]){
  const result=profile(rows,off);
  const {count,step,gap,head,inside,error,bump}=result;
  const info=JSON.stringify({rows,off,result});
  assert.ok(count>1000 && (above.includes(rows)||inside>=85),info);
  assert.ok(gap>.015&&step<.08&&error<.25,info);
  assert.ok(head>4.6,info);
  assert.equal(bump,0,info);
  maxStep=max(maxStep,step);
  minimum=min(minimum,head);
  probes+=count;
}
console.log('Tancheon approaches',probes,'probes, headroom',minimum.toFixed(3),'m, step',maxStep.toFixed(3),'m');
