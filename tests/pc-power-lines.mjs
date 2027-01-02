// Fast deterministic asset, attachment and edge checks by default.
// --terrain replays the real DEM. --country checks the whole source index.
// --visit writes a private KWR inspection and compares a return trip.
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import * as THREE from 'three';
import {Document} from '@gltf-transform/core';
import {lay,weight,TRIANGLES,MOST,FINE,frame,cuts,strands} from '../public/props-ext/power-lines.js';
import {nameOf,read} from '../public/props-ext/power-tiles.js';
import {roadModel,TOWER} from '../public/app-ext/road-models.js';
import {powerGrid,powerInterval} from '../tools/pc/world/power-grid.mjs';
import {hasPowerSites,powerSites} from '../tools/pc/world/power-lines.mjs';
import {siteFinish,sampleSites} from '../tools/pc/world/site-surfaces.mjs';
import {tileGeometry} from '../tools/pc/world/tile-geometry.mjs';
import {encodeMesh} from '../tools/pc/ue-mesh.mjs';

const small=(a,b,e=1e-4)=>assert(Math.abs(a-b)<=e,a+' != '+b);
const models=[0,1,2].map(n=>roadModel(THREE,'tower',n));
const colour=new THREE.Color(0x575b60).toArray().map(Math.fround);
const day=Date.UTC(2026,8,12);
const heightAt=(x,z)=>32+12*Math.sin(x/130)*Math.cos(z/250);
const origin={tx:143,tz:182,heightAt};
const crossing=[[-9,-16],[-9,-17]];
const busy=[[125,177],[126,177]];
const samples=[[143,182],[167,-20],[-44,454],[-2,30],...crossing,...busy,[214,180]];
const budget={vertices:0,steel:0,lines:0,bytes:0};
const levels=new Set(),pairs=new Set();

function play(towers,spans,x,z,h) {
  const bars=[];
  const gen=lay(towers,spans,x,z,h,(...p)=>bars.push(p));
  let r;
  do {r=gen.next();} while(!r.done);
  return {bars,solid:r.value};
}

function packed(items) {
  let bytes=0;
  for(const {key,part} of items) {
    const tag=key==='power-wires'?61:62;
    const doc=new Document(),scene=doc.createScene();
    tileGeometry(doc,doc.createBuffer(),scene,[0,0,0],true)(key,'prop',siteFinish(part,day));
    const node=scene.listChildren()[0],mesh=encodeMesh(node,node.getMesh().listPrimitives()[0]);
    const n=part.pos.length/3;
    assert.equal(mesh.toString('ascii',0,4),'KWM1');
    assert.equal(mesh.readUInt32LE(4),n);
    assert.equal(mesh.readUInt32LE(8),part.idx.length);
    assert(part.idx.every(i=>i<n));
    for(let i=0;i<n;i++) {
      const p=16+i*56;
      assert.equal(mesh.readFloatLE(p+32),tag);
      assert.equal(mesh.readFloatLE(p+36),part.finish[2*i+1]);
      assert.equal(mesh.readFloatLE(p+24),part.uv[2*i]);
      assert.equal(mesh.readFloatLE(p+28),part.uv[2*i+1]);
      const [x,y,z]=part.norm.subarray(i*3,i*3+3);
      small(Math.hypot(x,y,z),1,1e-5);
      small(mesh.readFloatLE(p+12),-z);small(mesh.readFloatLE(p+16),x);small(mesh.readFloatLE(p+20),y);
      for(let j=0;j<3;j++) assert.equal(mesh.readFloatLE(p+40+j*4),part.col[3*i+j]);
    }
    bytes+=mesh.length;
    budget.vertices=Math.max(budget.vertices,n);
    if(tag===61) budget.lines=Math.max(budget.lines,part.idx.length/3);
    else budget.steel=Math.max(budget.steel,part.idx.length/3);
  }
  budget.bytes=Math.max(budget.bytes,bytes);
}

function compareLattice(part,solid,ctx,px,pz) {
  let v=0,t=0;
  for(const [x,y,z,s,yaw,,extra] of solid) {
    const r=TOWER.half(0)*s,signs=[-1,1];
    const floor=Math.min(...signs.flatMap(a=>signs.map(b=>ctx.heightAt(x+a*r,z+b*r))));
    small(floor,y,1e-8);
    const d=Math.hypot(px-x,pz-z),level=extra?2:models.findIndex(m=>m.index.count===weight(d,s*50)*3);
    levels.add(level);
    const model=models[level],{position,normal,color}=model.attributes;
    const rot=new THREE.Matrix4().makeRotationY(yaw),vec=new THREE.Vector3();
    for(const i of model.index.array) assert.equal(part.idx[t++],i+v);
    for(let j=0;j<position.count;j++,v++) {
      vec.fromBufferAttribute(position,j).multiplyScalar(s).applyMatrix4(rot);
      small(part.pos[v*3]+ctx.tx*1000,x+vec.x);small(part.pos[v*3+1],y+vec.y);
      small(part.pos[v*3+2]+ctx.tz*1000,z+vec.z);
      vec.fromBufferAttribute(normal,j).transformDirection(rot);
      for(let k=0;k<3;k++) {
        small(part.norm[v*3+k],vec.getComponent(k),1e-6);
        assert.equal(part.col[v*3+k],color.array[j*3+k]);
      }
      assert.equal(part.finish[v*2],30);assert.equal(part.finish[v*2+1],level);
    }
  }
  assert.equal(t,part?.idx.length??0);
  assert.equal(v*3,part?.pos.length??0);
  assert(t<=3*TRIANGLES);
}

function check(ctx,items,actual=false) {
  const {tx,tz,heightAt:h,focus}=ctx,ox=tx*1000,oz=tz*1000;
  const names=items.map(p=>p.key);
  assert.equal(names.length,new Set(names).size);
  assert(names.every(k=>['power-wires','power-towers'].includes(k)));
  const {towers,spans}=powerGrid(tx,tz);
  const px=focus?.x??ox+500,pz=focus?.z??oz+500;
  const source=play(towers,[],px,pz,h);
  const used=new Set(source.solid.map(p=>p[5]));
  const available=TRIANGLES-source.solid.reduce((t,[x,,z,s])=>t+weight(Math.hypot(px-x,pz-z),s*50),0);
  const extra=Math.min(MOST-source.solid.length,Math.floor(available/(models[2].index.count/3)));
  const range=([,[x,z]])=>Math.hypot(x-px,z-pz);
  const ranked=[...towers].filter(([k])=>!used.has(k)).sort((a,b)=>range(a)-range(b));
  for(const [id,p] of ranked.slice(0,extra)) {
    const row=play(new Map([[id,p]]),[],p[0],p[1],h).solid[0];
    source.solid.push([...row,true]);
    source.bars.splice(0,frame(range([id,p])<FINE).length);
  }
  assert.equal(new Set(source.solid.map(p=>p[5])).size,source.solid.length);
  assert(source.solid.length<=MOST);
  const steel=items.find(s=>s.key==='power-towers')?.part;
  const wire=items.find(s=>s.key==='power-wires')?.part;
  compareLattice(steel,source.solid,ctx,px,pz);
  let v=0,i=0,gap=Infinity;
  const seams=new Map();
  function expect(point,t,pair,join) {
    pairs.add(pair);
    const [x,y,z]=point;
    const {pos,col,idx,uv,finish,norm}=wire;
    if(pair<4 && actual) gap=Math.min(gap,y-h(x,z));
    if(pair<4 && t>0 && t<1 && (Math.abs(x/1000-Math.round(x/1000))<1e-9 ||
       Math.abs(z/1000-Math.round(z/1000))<1e-9)) {
      const key=point.map(k=>k.toFixed(4)).join(',')+','+pair;
      assert(!seams.has(key));
      seams.set(key,[t,...norm.subarray(v*3,v*3+3)]);
    }
    for(const side of [-1,1]) {
      small(pos[v*3]+ox,x);small(pos[v*3+1],y+.02*side);small(pos[v*3+2]+oz,z);
      assert.equal(uv[v*2],side);small(uv[v*2+1],t,1e-6);
      assert.equal(finish[v*2],29);assert.equal(finish[v*2+1],pair);
      for(let j=0;j<3;j++) assert.equal(col[v*3+j],colour[j]);
      v++;
    }
    if(join) for(const a of [-4,-3,-2,-2,-3,-1]) assert.equal(idx[i++],v+a);
  }
  for(const bar of source.bars) {
    expect(bar,0,4,false);expect(bar.slice(3),1,4,true);
  }
  for(const {a,b,A,B} of spans) {
    const m=cuts(0),n=strands(0).length;
    const replay=play(new Map([[a,A],[b,B]]),[[a,b]],(A[0]+B[0])/2,(A[1]+B[1])/2,h);
    const source=replay.bars.slice(-m*n);
    for(let j=0;j<n;j++) {
      // Check each source segment independently. A split is linear along
      // the cut, including the original three-percent parabolic descent.
      let started=false;
      for(let l=0;l<m;l++) {
        const p=source[j*m+l],mix=(k,t)=>p[k]+t*(p[k+3]-p[k]);
        const times=[0,1];
        for(const [k,d] of [[0,ox],[0,ox+1000],[2,oz],[2,oz+1000]]) {
          const t=(d-p[k])/(p[k+3]-p[k]);
          if(t>1e-8 && t<1-1e-8) times.push(t);
        }
        times.sort((a,b)=>a-b);
        for(let q=1;q<times.length;q++) {
          const u=times[q-1],v=times[q],mid=(u+v)/2;
          if(v-u<1e-8 || Math.floor(mix(0,mid)/1000)!==tx || Math.floor(mix(2,mid)/1000)!==tz) continue;
          const at=t=>[mix(0,t),mix(1,t),mix(2,t)];
          if(!started) expect(at(u),(l+u)/m,j>>1,false);
          expect(at(v),(l+v)/m,j>>1,true);
          started=true;
        }
      }
    }
  }
  assert.equal(v*3,wire?.pos.length??0);assert.equal(i,wire?.idx.length??0);
  assert(gap>0,'source wire under terrain at '+[tx,tz]);
  packed(items);
  return {seams,gap};
}

function joined(a,b) {
  const keys=[...a.seams.keys()].filter(k=>b.seams.has(k));
  assert(keys.length>=8,'no complete line at shared edge');
  for(const key of keys)
    a.seams.get(key).forEach((t,i)=>small(t,b.seams.get(key)[i],1e-6));
  return keys.length;
}

for(const [tx,tz] of [[0,0],[183,267],[-54,-160]]) {
  assert(!hasPowerSites(tx,tz));
  assert.deepEqual(powerSites({tx,tz,heightAt:()=>assert.fail('inactive terrain requested')}),[]);
}
assert.deepEqual(powerInterval(-1,0,[0,0,15],[0,0,27]),undefined);
assert.deepEqual(powerInterval(0,0,[0,0,15],[0,0,27]),[0,1]);
assert.deepEqual(powerInterval(-1,-1,[-400,0,-10],[-400,0,10]),[0,.5]);
const first=powerSites(origin);
check(origin,first);
const wire=first.find(p=>p.key==='power-wires').part;
for(const [channel,i,value] of [['uv',0,0],['uv',1,1.5],['finish',2,30],['finish',3,1.5],['finish',3,5]]) {
  const bad={...wire,[channel]:wire[channel].slice()};
  bad[channel][i]=value;
  assert.throws(()=>siteFinish(bad,day),/Invalid local site/);
}
const close={...origin,focus:{x:143628,z:182455}};
check(close,powerSites(close));
for(const [x,z] of [[143001,182001],[143999,182999],[143001,182001]]) {
  const next={...origin,focus:{x,z}};
  const items=powerSites(next);
  check(next,items);
  assert.deepEqual(items.find(p=>p.key==='power-wires'),first.find(p=>p.key==='power-wires'));
}
assert.deepEqual(powerSites(origin),first);
let edges=0;
for(const group of [crossing,busy]) {
  const [a,b]=group.map(([tx,tz])=>{
    const ctx={tx,tz,heightAt};
    return check(ctx,powerSites(ctx));
  });
  edges+=joined(a,b);
}
assert.deepEqual([...levels].sort(),[0,1,2]);assert.deepEqual([...pairs].sort(),[0,1,2,3,4]);
console.log('[PASS] Original tower levels, frame, strand pairs, UE channels and',edges,'matched seam points');

async function terrain() {
  const {openMap}=await import('../tools/pc/world/terrain.mjs');
  const map=await openMap(),rows=new Map(),times=[];
  let gap=Infinity;
  try {
    for(const [tx,tz] of samples) {
      let result;
      const sites=await sampleSites({tx,tz,map,utc:day},
        [[hasPowerSites,ctx=>{
          const items=powerSites(ctx);
          // A clipped endpoint can sample the other side of an edge
          // even when neither tower needs a foot on that extra tile.
          result=check(ctx,items,true);
          return items;
        }]]);
      rows.set(tx+','+tz,result);gap=Math.min(gap,result.gap);
      const ready=performance.now();
      const repeat=await sampleSites({tx,tz,map,utc:day},[[hasPowerSites,powerSites]]);
      times.push(performance.now()-ready);
      assert.deepEqual(repeat,sites);
    }
    for(const group of [crossing,busy])
      joined(rows.get(group[0].join(',')),rows.get(group[1].join(',')));
  } finally { map.restore(); }
  console.log('[PASS]',samples.length,'source terrain visits, minimum sampled clearance',gap.toFixed(2),
    'm, median',times.sort((a,b)=>a-b)[4].toFixed(1),'ms warm',budget);
}

function country() {
  const {tiles}=JSON.parse(readFileSync('public/data/power-grid.json'));
  const owners=new Map(),connections=new Set(),keys=new Set();
  const key=t=>Math.floor(t[0]/1000)+','+Math.floor(t[1]/1000);
  for(let i=0;i<tiles.length;i+=2) {
    const gx=tiles[i],gz=tiles[i+1];
    const file=readFileSync('public/data/power/w_'+gx+'_'+gz+'.bin');
    const {t,s,own}=read(Uint8Array.from(file).buffer,gx,gz);
    for(const p of t.slice(0,own)) {
      const k=nameOf(p);
      assert(!owners.has(k));
      owners.set(k,p);keys.add(key(p));
    }
    for(const [a,b] of s) {
      const id=[nameOf(t[a]),nameOf(t[b])].sort().join('|');
      assert(!connections.has(id));connections.add(id);
      assert(Math.hypot(t[a][0]-t[b][0],t[a][1]-t[b][1])<1301);
    }
  }
  const live=new Set(),paths=new Set();
  for(const k of keys) {
    const [tx,tz]=k.split(',').map(Number);
    const {towers,spans}=powerGrid(tx,tz);
    for(const [id,t] of towers) {
      assert(!live.has(id));live.add(id);
      assert.equal(key(t),k);
      t.forEach((q,j)=>small(q,owners.get(id)[j],1e-7));
    }
    const local=new Set();
    for(const {a,b,A,B} of spans) {
      const id=[a,b].sort().join('|');
      assert(!local.has(id));local.add(id);paths.add(id);
      assert(owners.has(a) && owners.has(b));
      for(const [name,v] of [[a,A],[b,B]]) v.forEach((q,j)=>small(q,owners.get(name)[j],1e-7));
    }
  }
  assert.equal(live.size,owners.size);assert.deepEqual(paths,connections);
  console.log('[PASS]',live.size,'unique towers,',connections.size,'spans and',tiles.length/2,'source pages');
}
async function visit() {
  const {buildRegion,liveRegions}=await import('../tools/pc/world/region.mjs');
  const queue=liveRegions(),dir=mkdtempSync(join(tmpdir(),'koop-power-'));
  function readSections(tx,tz,present) {
    const file=join(dir,tx+'_'+tz),meta=JSON.parse(readFileSync(file+'.json'));
    assert(meta.estimated && meta.referenceOnly);
    const bytes=readFileSync(file+'.kwr'),groups=new Map();
    assert.equal(bytes.toString('ascii',0,4),'KWR1');
    let p=16;
    for(let i=0;i<bytes.readUInt32LE(12);i++) {
      const prop=bytes.readUInt32LE(p)===7,size=bytes.readUInt32LE(p+4);
      const mesh=bytes.subarray(p+8,p+8+size);
      p+=8+size;
      if(!prop) continue;
      const tag=mesh.readFloatLE(48);
      if(tag!==61 && tag!==62) continue;
      assert(!groups.has(tag));
      const item=meta.localSites.find(s=>s.key===(tag===61?'power-wires':'power-towers'));
      assert.equal(mesh.readUInt32LE(8),item.triangles*3);
      for(let j=0;j<mesh.readUInt32LE(4);j++) assert.equal(mesh.readFloatLE(48+j*56),tag);
      groups.set(tag,Buffer.from(mesh));
    }
    assert.equal(p,bytes.length);
    assert.equal(groups.size,present?2:0);
    return groups;
  }
  try {
    const {inputs}=await buildRegion(143,182,dir,true,null,day);
    for(const file of ['tools/pc/world/power-lines.mjs','tools/pc/world/power-grid.mjs',
      'public/data/power-grid.json','public/props-ext/power-lines.js','public/props-ext/power-tiles.js',
      'public/app-ext/road-models.js','public/app-ext/prop-levels.js','public/data/power/w_8_11.bin'])
      assert(inputs?.includes(file),'untracked input '+file);
    assert(inputs.filter(s=>s.startsWith('public/data/power/w_')).length<=4);
    const sample=readSections(143,182,true);
    await queue.build(0,0,dir,day);
    readSections(0,0,false);
    await queue.build(143,182,dir,day);
    assert.deepEqual(readSections(143,182,true),sample);
    console.log('[PASS] KWR inspection and live return, tracked local pages and distinct wire material');
  } finally {
    await queue.stop();rmSync(dir,{recursive:true,force:true});
  }
}
if(process.argv.includes('--terrain')) await terrain();
if(process.argv.includes('--country')) country();
if(process.argv.includes('--visit')) await visit();
