// Install during a terrain swap. Compare an occupied tower with a normal first arrival.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { assemble } from '../public/coast/assemble.js';
import { install } from '../public/coast/attach.js';
const origin={lon:126.978,lat:37.5665,kx:88237.38064104556,kz:110950};
const x=(126.3592348-origin.lon)*origin.kx,z=(origin.lat-34.777924275)*origin.kz;
const site={x,z,origin,id:'gohado'};
const c=Math.cos(.068),s=Math.sin(.068), kit=new URL('../src/props/scenery-kit.js',import.meta.url).href;
const used=[];
for (const heights of [
  [25.093,24.479,24.411,23.796,21.896,18.937,21.893,20.439,23.469,21.953],
  [31.122,30.651,30.355,29.884,28.822,25.291,27.831,26.643,29.937,28.179],
  [2.145,2.143,2.121,2.119,2.1,2.077,2.1,2.1,2.121,2.1],
  [2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6]
]) {
  const {value}=await assemble(kit,site,heights);
  used.push({value,base:Math.max(...heights.slice(0,4))+.055});
}
const samples=[
  ['entry',-5.45,4.672,0],['firstFlight',-1.9,4.14,3*(3.49-1.9)/5.11],
  ['firstRoom',0,0,3],['westStair',-4.13,1.08,7.5],
  ['lowerDoor',-4.4,-2.44,12],['upperDoor',-4.13,2.28,12],
  ['returningStair',-4.13,-.32,13.2],['northFlight',.3,-4.24,15+3*1.89/5.39],
  ['upperRoom',0,0,18],['eastExit',4.13,4.63,21],['canopy',0,0,21],['northBay',-1.57,-4.69,21]
];
const controls=[
  ['outside',-8,4.67,.38],['ground',-6.71,1.5,-.5],
  ['air',0,0,21,{onGround:false,vy:-1}],['flight',0,0,21,{mode:'fly'}],
  ['seat',0,0,21,{seat:()=>true}],['metro',0,0,21,{metro:true}],
  ['notOnDeck',0,0,21.36],['otherCollider',0,0,21,{},'separate'],
  ['detached',0,0,21,{},'gone']
];
// Heights at those same 12 locations and the two exterior controls.
// Other controls stand at (0,0), the third sample.
const ground=[
  [24.82,23.668,21.953,23.408,22.413,23.756,22.994,20.646,21.953,22.142,21.953,21.005,25.536,24.225],
  [30.865,29.627,28.179,29.651,29.051,29.918,29.358,27.011,28.179,28.085,28.179,27.518,31.67,30.619],
  [2.14,2.104,2.1,2.124,2.1,2.125,2.119,2.083,2.1,2.1,2.1,2.095,2.165,2.135],
  [2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6],
];
function check(old,next,[tag,u,v,h,state={},different],existing,stands) {
  const index=[...samples,...controls].findIndex(row=>row[0]===tag);
  const height=info=>ground[used.indexOf(info)][index<14?index:2];
  const scene=new THREE.Scene(),first=new ChunkCollider(),last=different==='separate'?new ChunkCollider():first;
  const pos=new THREE.Vector3(x+u*c-v*s,old.base+h,z+u*s+v*c);
  const st={mode:'walk',pos,onGround:true,...state};
  const g={st,heightAt:()=>height(old),streamer:{collider:first}};
  const original=pos.clone();
  const leave=existing?install(THREE,scene,g,site,old.value):null;
  if(stands)assert.ok(Math.abs(first.solids.top(pos.x,pos.z,pos.y+.01)-pos.y)<.001,'old floor '+tag);
  if(different==='gone')leave?.();
  pos.copy(original);
  g.streamer.collider=last;
  g.heightAt=()=>height(next);
  const done=install(THREE,scene,g,site,next.value);
  leave?.();
  assert.equal(pos.x,original.x);assert.equal(pos.z,original.z);
  const result=pos.y-next.base;
  if(stands&&Math.abs(result-h)<.001){
    assert.ok(Math.abs(last.solids.top(pos.x,pos.z,pos.y+.01)-pos.y)<.001,tag+' support');
    assert.ok(!last.push(pos,.35,pos.y+.5),tag+' clear');
  }
  done();done();
  for(const owner of [first,last]){
    assert.equal(owner.extra.length,0);
    assert.ok(!owner.solids?.list.length);
  }
  assert.equal(scene.children.length,0);
  return result;
}
let failures=0;
for(const [i,j] of [[0,1],[1,0],[2,3],[3,2],[2,1],[1,2]]){
  const missed=[];
  for(const row of samples){
    const value=check(used[i],used[j],row,true,true);
    if(Math.abs(value-row[3])>.001){missed.push([row[0],row[3],+value.toFixed(3)]);failures++;}
  }
  for(const row of controls){
    const plain=check(used[i],used[j],row,false,false);
    assert.equal(check(used[i],used[j],row,true,false),plain,'retain normal arrival '+row[0]);
  }
  console.log(i,j,'deck',samples.length-missed.length,'/',samples.length,'controls',controls.length,JSON.stringify(missed));
}
assert.equal(failures,0);
