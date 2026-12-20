import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from 'three';
import { utilityBike, stride, rim } from '../public/app-ext/north-utility-bike.js';
import { cyclePath, cyclists } from '../public/app-ext/north-cycles.js';

const file=name=>readFileSync(new URL('../public/north/'+name+'.bin',import.meta.url));
const data=file('cycles'),rows=JSON.parse(inflateRawSync(data));
assert(data.length<8192);
const atlas=JSON.parse(inflateRawSync(file('atlas')));
const cells=new Set();
let total=0;
for(const [i,row] of rows.entries()){
  assert([0,1].includes(row[0])&&row.length>=5&&row.length%2);
  let x=0,z=0;
  for(let k=1;k<row.length;k+=2){
    x+=row[k];z+=row[k+1];cells.add(Math.floor(x/5000)*65536+Math.floor(z/5000));
    if(k>1)assert(Math.hypot(row[k],row[k+1])<=452);
  }
  const p=cyclePath(row,i),s=p.length/2;
  assert(p.length>=94.7);
  total+=p.length;
  const a=p.sample(s,1),b=p.sample(s,-1);
  assert(Math.abs(Math.hypot(a.dx,a.dz)-1)<1e-6);
  assert(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-(row[0]?0:1.02))<1e-6);
}
assert(total>40000 && total<80000);
assert.deepEqual([...cells].sort((a,b)=>a-b),atlas.cycleCells);
for(let i=0;i<360;i++){
  const a=stride(i*Math.PI/180);
  assert(Math.abs(Math.hypot(a.ky-.986,a.kz+.154)-.417)<1e-6);
  assert(Math.abs(Math.hypot(a.ay-a.ky,a.az-a.kz)-.407)<1e-6);
  assert(Math.abs(Math.hypot(a.y-.318,a.z-.008)-.165)<1e-6);
}
for(let style=0;style<4;style++){
  const {geometry:g,pedal}=utilityBike(T,style,style%2>0);
  const p=g.getAttribute('position'),bind=p.array.slice();
  assert(g.index.count<12000 && p.count<2600);
  pedal(.55);
  assert(p.array.every(Number.isFinite)&&p.array.some((n,i)=>Math.abs(n-bind[i])>.03));
  assert(p.updateRanges[0].count<p.array.length*.6);
  pedal(4*Math.PI*rim);
  assert(p.array.every((n,i)=>Math.abs(n-bind[i])<.00001));
  g.dispose();
}
const original=globalThis.__game;
try {
  let hour=12,terrain=true;
  const scene=new T.Scene(),weather={mode:'clear',feelsC:15};
  const g=globalThis.__game={weather,heightAt:(_,z)=>z*.08,clockH:()=>hour,
    streamer:{hasTerrainAt:()=>terrain}};
  const collider={roadAt:(_,z,cap)=>{
    assert(Math.abs(cap-z*.08-.48)<1e-6);
    return z*.08+.075;
  },sidewalkAt:()=>-Infinity};
  const bikes=cyclists({T,scene,collider,rows:[[0,0,0,0,3200],[1,110,0,0,3200]]});
  const group=scene.getObjectByName('KP cycleways'),live=()=>group.children.filter(m=>m.visible);
  let now=0;
  const frame=()=>bikes.frame(now+=50,{x:0,z:150});
  bikes.rebuild(0,150);
  for(let i=0;i<9;i++)frame();
  const all=live();
  assert(all.length>=3&&all.length<=5);
  const fwd=all.find(m=>Math.abs(m.position.x+.51)<.001);
  const back=all.find(m=>Math.abs(m.position.x-.51)<.001);
  const one=all.find(m=>m.position.x===11);
  assert(fwd&&back&&one);
  const start=all.map(m=>m.position.z);
  bikes.rebuild(4,172);frame();
  all.forEach((m,i)=>{
    const {x,y,z}=m.position;
    const dz=z-start[i],dir=m===back?-1:1;
    assert(dz*dir>.15&&dz*dir<.23);
    assert(Math.abs(y-z*.08-.082)<1e-4);
    assert(Math.abs(m.rotation.x+dir*Math.atan(.08))<1e-6);
    assert.equal(m.name,'KP cyclist');
  });
  hour=2;frame();assert.equal(live().length,0);
  hour=13;weather.mode='snow';frame();assert.equal(live().length,0);
  weather.mode='clear';g.mobile={lowSpecActive:true};frame();assert.equal(live().length,2);
  terrain=false;
  for(let i=0;i<24;i++)frame();
  assert.equal(live().length,0);
  terrain=true;frame();assert(live().length>0);
  bikes.rebuild(0,5000);frame();assert.equal(live().length,0);
  const count=group.children.length;
  let released=0;
  for(const m of group.children)for(const r of [m.geometry,m.material])r.addEventListener('dispose',()=>released++);
  bikes.dispose();
  assert.equal(scene.children.length,0);
  assert.equal(released,2*count);
} finally {
  if(original)globalThis.__game=original;else delete globalThis.__game;
}
console.log('[PASS] KP cycleways',rows.length,'segments',Math.round(total),'m, four rider fits, camber, travel, hours, cleanup');
