import assert from 'node:assert/strict';
import fs from 'node:fs';
import {roadWorker,manifest,terrainY} from '../scripts/lib/seoul-road-worker.mjs';
import {buildRoadGraph} from '../src/traffic/index.js';
import {createTunnels} from '../public/structs/tunnels.js';
import {mangwon,mangwonPath} from '../public/structs/mangwon.js';

const build=await roadWorker();
const {road,roads}=build(-15,2);
const axes=(x,z)=>[(x+7207)*.6589-(z-1279.4)*.7522,(x+7207)*.7522+(z-1279.4)*.6589];
// Arm mouths interrupt the outer white stripe only. Test the ordinary
// north approach as well as the structure-only arm on the park side.
const sides=[0,0,0,0];
for(let i=0;i<road.detail.length;i++) {
  if(road.detail[i]<160 || (road.detail[i]&6)!==4)continue;
  const [s,t]=axes(road.pos[i*3],road.pos[i*3+2]);
  const side=[3,-3,94,100].findIndex(k=>Math.abs(k-s)<1);
  if(side<0 || Math.abs(t)>2)continue;
  const red=road.col[i*3];
  assert.equal(red<0 && !!(Math.floor(-red*4)&128),side%2===0);
  sides[side]++;
}
assert.ok(sides.every(n=>n>=3));
// Intersect the complete face with a travel envelope so a wide wall
// still fails if all three of its vertices fall outside either lane.
function clip(q,index,bound,direction) {
  const list=[];
  let a=q.at(-1);
  for(const b of q) {
    const u=a[index]-bound,v=b[index]-bound;
    if(u*v<0)list.push(a.map((val,k)=>val+(b[k]-val)*u/(u-v)));
    if(v*direction>=0)list.push(b);
    a=b;
  }
  return list;
}
function intrusions(mesh,limits) {
  const hits=[];
  const {idx,pos}=mesh;
  for(let i=0;i<idx.length;i+=3) {
    let p=[];
    for(let k=i;k<i+3;k++) {
      const n=3*idx[k],y=pos[n+1];
      p.push([...axes(pos[n],pos[n+2]),y]);
    }
    for(let j=0;j<limits.length && p.length;j++)
      p=clip(p,j>>1,limits[j],j%2?-1:1);
    if(p.length)hits.push([i,...p[0]]);
  }
  return hits;
}
const car=intrusions(road,[.5,89.5,-2.56,2.56,10.9,13.5]);
const path=intrusions(road,[.5,89.5,-6.1,-3.86,10.9,13]);
assert.deepEqual(car,[],'No barrier or pier in the vehicle tube');
assert.deepEqual(path,[],'The cycle and pedestrian path stays clear');
assert.equal(roads[66].c,4);
assert.ok(axes(...roads[66].pts.slice(0,2))[0]>89);
assert.deepEqual(roads[66].pts.slice(-2),roads[28].pts.slice(0,2));
let steep=0,checks=0;
for(const i of [1,29,30,31,33,35,37,41,51]) {
  const p=roads[i].pts;
  for(let k=2;k<p.length;k+=2) {
    const x=p[k-2],z=p[k-1],dx=p[k]-x,dz=p[k+1]-z,L=Math.hypot(dx,dz);
    const y=d=>terrainY(x+d*dx/L,z+d*dz/L);
    for(let d=0;d+4<=L;d+=.5) {
      steep=Math.max(steep,Math.abs(y(d)-y(d+4))/4);
      checks++;
    }
  }
}
assert.ok(steep<.10 && checks>950,'Ground approaches '+steep+' at '+checks+' probes');
const json=name=>JSON.parse(fs.readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)));
const tunnel=json('tunnel-roads'),lk=json('road-links'),side=json('side-roads'),turns=json('turn-links');
const rows=manifest.mapRoads.concat(tunnel,lk.roads,side.roads,turns.roads);
const ow=manifest.mapOW+'0'.repeat(tunnel.length)+lk.ow+side.ow+turns.ow;
const graph=buildRoadGraph(rows,[],[],ow,manifest.mapW,{oneWayLinks:manifest.oneWayLinks});
const {nodes,edges}=graph;
const point={x:0,y:0,z:0};
const st={mode:'drive',car:{pos:point,speed:9,yaw:0}};
const streamer={holes:new Float32Array(128),collider:{},terrainHeightAt:terrainY,preempt(){}};
const old=globalThis.fetch;
const buffer=Uint8Array.from(fs.readFileSync(new URL('../public/data/road-structures.bin',import.meta.url))).buffer;
globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>buffer,json:async()=>[]});
const tun=createTunnels({assetUrl:u=>u,st,streamer,traffic:{graph},surfaceAt:terrainY});
await new Promise(resolve=>setImmediate(resolve));
globalThis.fetch=old;

const motor=tun.tunnels.find(t=>mangwon(t.P[0])),ped=tun.tunnels.find(t=>mangwonPath(t.P[0]));
assert.equal(motor.t,4);
assert.equal(ped.t,8);
const bore=edges.filter(e=>e.tun && Math.hypot(e.pts[0]+7180,e.pts[1]-1248)<80);
assert.equal(bore.length,2,'A single edge in each direction, never split at the overpass');
for(const e of bore) {
  assert.ok(nodes[e.u].ring && nodes[e.v].ring && e.L>96 && e.L<98);
  assert.equal(e.tun(-7180,1248)?.toFixed(1),'10.6');
  const visit=new Set([e.v]);
  let outside=false;
  for(const n of visit)for(const q of nodes[n][3]) {
    const other=edges[q];
    if(other.ring)visit.add(other.v);
    else if(!other.tun && other.L>70)outside=true;
  }
  assert.ok(outside,'Traffic must escape either circle');
}
const step=()=>tun.update(1/30,point);
let driven=0;
function travel(t,reversed,offset) {
  st.mode=t.t===8?'walk':'drive';
  const [x,z]=t.P[0], dx=t.P.at(-1)[0]-x,dz=t.P.at(-1)[1]-z,L=Math.hypot(dx,dz);
  for(let d=-3;d<L+4;d+=.25) {
    const m=reversed?L-d:d;
    point.x=x+(dx*m-dz*offset)/L;
    point.z=z+(dz*m+dx*offset)/L;
    const h=terrainY(point.x,point.z);
    point.y=tun.hook(point.x,point.z,h)+.2;
    step();
    if(d<1 || d>L-1)continue;
    assert.equal(tun.inside,t,'Wrong bore at '+m);
    const y=tun.hook(point.x,point.z,h);
    assert.ok(y>=10.59 && y<=10.71);
    driven++;
  }
  assert.equal(tun.inside,null);
}
for(const reverse of [false,true]) {
  for(const lateral of [.55,1.45,2.35])travel(motor,reverse,reverse?-lateral:lateral);
  travel(ped,reverse,0);
}
for(const s of [30,63]) {
  point.x=-7207+s*.6589;
  point.z=1279.4-s*.7522;
  const h=terrainY(point.x,point.z);
  point.y=h+.2;
  st.mode='drive';
  step();
  assert.equal(tun.inside,null);
  assert.ok(h>14.6 && tun.hook(point.x,point.z,h)===h);
}
console.log('Mangwon',road.idx.length/3,'faces,',checks,'grade probes, peak',steep.toFixed(4),driven,'tunnel positions and two traffic directions');
