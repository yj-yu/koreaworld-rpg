// Portable source, mesh and packet parity. --terrain compares real sites,
// --visit checks private KWR files. Never start a game or touch a save.
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {NodeIO} from '@gltf-transform/core';
import * as THREE from 'three';
import {createWindFarms,shape,windMs,tipSpeed,facing,SEEN,FINE,MOST,CLOSE} from '../public/nature/wind-farms.js';
import {hash} from '../public/nature/kit.js';
import {decodeSurfaceTile,sampleTri} from '../src/streamer.js';
import {worldFrame} from '../tools/pc/world/frame.mjs';
import {encodeFrame} from '../tools/pc/world/protocol.mjs';
import {capabilitiesExt,extensionShift,frameWriter,withLayers} from '../tools/pc/world/layers.mjs';
import {surveyLayers} from '../tools/pc/world/survey-live.mjs';
import {windSites,windBlock} from '../tools/pc/world/wind-block.mjs';
import {tileWindFarms,windFarmGroups} from '../tools/pc/world/wind-farms.mjs';
import {encodeMesh} from '../tools/pc/ue-mesh.mjs';
import {manifest,openMap} from '../tools/pc/world/terrain.mjs';

const path=name=>fileURLToPath(new URL(name,import.meta.url));
const data=JSON.parse(readFileSync(path('../public/data/nature/wind-farms.json')));
const all=Array.from({length:data.at.length/4},(_,i)=>[i,...data.at.slice(i*4,i*4+4)]);
const args=new Set(process.argv.slice(2));
const temp=mkdtempSync(join(tmpdir(),'koop-wind-')),bin=join(temp,'reader');
const close=(a,b,t=1e-6)=>assert(Math.abs(a-b)<=t,a+' != '+b);
const flags=['-std=c++17','-O2','-Wall','-Wextra','-Werror',
  ...args.has('--sanitize')?['-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:[]];
const tile=(x,z)=>[Math.floor(x/1000),Math.floor(z/1000)];
const game=(x,z,weather={mode:'clear'})=>({
  worldFrames:7,st:{mode:'walk',pos:{x,y:20,z},yaw:0},keys:new Set(),weather,
  camera:{position:{x,y:21,z:z+3},quaternion:{x:0,y:0,z:0,w:1},aspect:16/9,fov:65},
  manifest,env:{tod:'day',sun:{alt:40,az:122}},clockH:()=>11,
});

function catalogue() {
  assert.equal(all.length,802);
  assert.equal(windSites(0,0),undefined);
  let most=0,where,near;
  for (const [,x,z] of all) {
    const list=windSites(x,z);
    const expected=all.filter(([,a,b])=>Math.hypot(x-a,z-b)<SEEN);
    assert.deepEqual(list.rows.map(s=>[s.index,s.x,s.z,s.c,s.sea]),expected);
    if (expected.length>most) {
      most=expected.length;
      where=[x,z];
      near=expected.sort(([,a,b],[,c,d])=>Math.hypot(x-a,z-b)-Math.hypot(x-c,z-d));
    }
  }
  assert(most<=MOST);
  assert.deepEqual(data.size.map((_,i)=>all.filter(r=>r[3]===i).length),[34,64,221,197,78,156,52,0]);
  const [x,z]=where,[tx,tz]=tile(x,z);
  const coarse=tileWindFarms(tx,tz,new Map(),{macroHeightAt:()=>.25});
  for (const [index,n,e,h,c,sea,phase,resolved] of coarse.rows) {
    assert.deepEqual([index,tx*1000+e/100,tz*1000-n/100,c,sea],all[index]);
    assert.equal(h,25);assert.equal(resolved,0);
    assert.equal(phase,Math.fround(hash(index,7)*2*Math.PI));
  }
  assert.equal(tileWindFarms(0,0,new Map(),null),undefined);
  const tris=((most-CLOSE)*shape(false).I.length+CLOSE*shape(true).I.length)/3;
  assert(tris<20000);
  console.log('[PASS]',all.length,'catalogue positions,',most,'visible at densest source,',tris,'triangles');
  return {x,z,near};
}

async function artwork() {
  const models=[];
  const groups=await windFarmGroups(async(id,tier,entry,kind,glb)=>{
    assert.equal(kind,'map');assert.equal(tier,'base');
    assert(entry.sha256.length===64 && entry.credit.includes('wind-farms.js'));
    const root=(await new NodeIO().readBinary(glb)).getRoot(),node=root.listNodes()[0];
    assert.equal(root.listMeshes().length,1);
    const [prim]=node.getMesh().listPrimitives(),mat=prim.getMaterial();
    assert.equal(mat.getAlphaMode(),'OPAQUE');
    const kwm=encodeMesh(node,prim),s=shape(id.endsWith('-fine'));
    assert.equal(kwm.toString('ascii',0,4),'KWM1');
    const nv=kwm.readUInt32LE(4),ni=kwm.readUInt32LE(8);
    assert.equal(nv,s.K.length);assert.equal(ni,s.I.length);
    for (let i=0;i<nv;i++) {
      const v=j=>kwm.readFloatLE(16+(14*i+j)*4);
      assert.equal(v(6),s.K[i]);
      const n=s.N.slice(i*3,i*3+3);
      close(v(3),-n[2]);close(v(4),n[0]);close(v(5),n[1]);
      for (let c=0;c<3;c++) {
        assert.equal(v(10+c),Math.fround(s.C[3*i+c]));
        close(Math.round(v(10+c)*255)/255,s.C[3*i+c],.5/255+1e-7);
      }
      assert.equal(v(13),1);
    }
    for (let i=0;i<ni;i++) assert.equal(kwm.readUInt32LE(16+56*nv+4*i),s.I[i]);
    models.push({kwm,s});
    return {tier,parts:[{material:mat.getName(),vertices:nv,indices:ni,nanite:ni>=1536,
      recalcNormals:!prim.getAttribute('NORMAL'),twoSided:mat.getDoubleSided()}]};
  });
  assert.deepEqual(groups.map(g=>g.id),['nature/wind-turbine','nature/wind-turbine-fine']);
  assert(groups.every(g=>g.variants.length===1 && g.variants[0].parts[0].nanite===false));
  await assert.rejects(windFarmGroups(()=>({tier:'base',parts:[{},{}]})),/opaque/);
  console.log('[PASS] Two opaque source meshes, all normals, linear RGB, indices and parts,',
    models.reduce((n,m)=>n+m.kwm.length,0),'KWM bytes');
  return models;
}

async function source({x,z,near}) {
  const scene=new THREE.Scene(),eye=new THREE.PerspectiveCamera(),extra=[];
  const g=game(x,z);
  g.streamer={collider:{extra}};
  const old=Object.getOwnPropertyDescriptor(globalThis,'__game');
  const timer=Object.getOwnPropertyDescriptor(globalThis,'performance');
  let now=0;
  const env={THREE,H:(x,z)=>Math.sin(x+z)*10+1,json:async name=>{
    assert.equal(name,'nature/wind-farms.json');return data;
  }};
  const art=createWindFarms(env,scene);
  const lines=[...data.size.map(([,h,r])=>[h,r]),[near.length,-z,x]];
  for (const [id,a,b,c,sea] of near)
    lines.push([id,-b,a,0,c,sea,Math.fround(hash(id,7)*2*Math.PI)]);
  const expected=[];
  try {
    Object.defineProperty(globalThis,'__game',{value:g,configurable:true});
    Object.defineProperty(globalThis,'performance',{value:{now:()=>now},configurable:true});
    art.tick(x,z);await Promise.resolve();art.tick(x,z);
    assert.equal(art.stats.seen,near.length);
    const order=[];
    let U;
    for (const object of [art.near,art.far].filter(Boolean)) {
      const shader={uniforms:{},vertexShader:'',fragmentShader:''};
      object.material.onBeforeCompile(shader);U=shader.uniforms;
      for (let j=0;j<object.count;j++) {
        const [id,a,b,c,sea]=near[order.length];
        const {aAt,aDim}=object.geometry.attributes;
        assert.deepEqual([aAt.getX(j)+object.position.x,aAt.getZ(j)+object.position.z,aAt.getW(j)],[a,b,sea]);
        const y=env.H(a,b);
        close(aAt.getY(j),sea?Math.max(0,Math.min(y,1)):y);
        assert.deepEqual([aDim.getX(j),aDim.getY(j),aDim.getZ(j),aDim.getW(j)],
          [...data.size[c].slice(1),Math.fround(hash(id,7)*2*Math.PI),c]);
        order.push(id);
      }
    }
    for (let i=0;i<320;i++) {
      const second=i%40;
      now+=[.5,1,6.9,16.66,33,420,67,19][i%8];
      const weather=g.weather={mode:['clear','rain','snow','wind'][i%4],
        liveOn:i%3===1,liveData:{windSpeedMs:[.2,2.7,19.7,33,5.2,4,7,13][Math.floor(i/40)],
          windDirDeg:[0,180,270,89.25,10,1,359,0][Math.floor(second/5)]}};
      if (i%17===0) delete weather.liveData.windSpeedMs;
      const glow=i%5===0?.4:1;
      const collisionCount=extra.length;
      const frame=worldFrame(g);
      const packet=windBlock(frame);
      assert.equal(extra.length,collisionCount);
      assert.equal(packet.readDoubleLE(0),now);
      close(packet.readFloatLE(8),tipSpeed(windMs(weather)),.00001);
      close(packet.readFloatLE(12)*2*Math.PI,facing(weather.liveData.windDirDeg));
      lines.push([now,packet.readFloatLE(8),packet.readFloatLE(12),glow]);
      art.tick(x,z,null,glow);
      art.far.onBeforeRender(null,scene,eye);
      art.near?.onBeforeRender(null,scene,eye);
      expected.push([U.uWndYaw.value,U.uWndLamp.value,...U.uWndSpin.value]);
    }
    const values=execFileSync(bin,['motor'],{input:lines.map(l=>l.join(' ')).join('\n')}).toString()
      .trim().split('\n').map(row=>row.split(' ').map(Number));
    const [scan,drive]=values.pop();
    const visit=values.pop();
    assert.deepEqual(visit,[art.stats.seen,art.stats.close,...order]);
    assert.equal(visit[1],Math.min(CLOSE,near.filter(([,a,b])=>Math.hypot(a-x,b-z)<FINE).length));
    assert.equal(values.length,expected.length);
    for (const [i,row] of values.entries())
      for (const [j,v] of row.entries()) close(v,expected[i][j],j===1?0:.00002);
    console.log('[PASS]',expected.length,'source render ticks, yaw, light and eight rotor classes,',
      scan.toFixed(2),'us per selection,',drive.toFixed(3),'us per CPU motor update');
  } finally {
    art.dispose();
    if (old) Object.defineProperty(globalThis,'__game',old);else delete globalThis.__game;
    Object.defineProperty(globalThis,'performance',timer);
  }
  assert.equal(extra.length,0);
  assert.equal(scene.children.length,0);
}

async function packets({x,z}) {
  const session=901,frame=worldFrame(game(x,z)),base=encodeFrame(frame,session,1),ack=Buffer.alloc(12);
  const bytes=windBlock(frame);
  assert.equal(bytes.length,16);
  assert.equal(capabilitiesExt.turbines,524288);
  assert.equal(windBlock(worldFrame(game(0,0))),undefined);
  assert.equal(windBlock(worldFrame(game(39000,13000))),undefined);
  assert.equal(windBlock({...frame,player:{...frame.player,inside:true}}),undefined);
  const probe=packet=>spawnSync(bin,[],{input:packet,encoding:'utf8'});
  const read=(packet,expected)=>{
    const result=probe(packet);
    assert.equal(result.status,0,result.stderr);assert.equal(+result.stdout,expected);
  };
  const invalid=packet=>assert.equal(probe(packet).status,2);
  ack.write('KXA1');ack.writeUInt32LE(session,4);
  const table=Buffer.alloc(12);
  table.writeUInt32LE(session,4);table.writeUInt32LE(1,8);
  let clock=0;
  const writer=frameWriter(temp,session,()=>clock);
  await writer.prepare({table,faces:[]});
  const link=join(temp,'Features.kxl');
  writeFileSync(link,ack);
  read(base,0);
  assert.deepEqual(writer.write(frame,1),base);
  assert.deepEqual(surveyLayers(base,frame,ack),base);
  const second=Buffer.from(ack);
  second.write('KXB1');
  second.writeUInt32LE(capabilitiesExt.turbines<<extensionShift,8);
  writeFileSync(join(temp,'Features2.kxl'),second);
  // The stand-alone survey reader still speaks the original private mask.
  ack.writeUInt32LE(capabilitiesExt.turbines,8);
  clock=300;
  const wrap=data=>withLayers(base,{WND1:data});
  const packet=wrap(bytes);
  assert.deepEqual(writer.write(frame,1),packet);
  assert.deepEqual(surveyLayers(base,frame,ack),packet);
  assert.deepEqual(packet.subarray(16,16+base.length),base);
  assert.equal(packet.length-base.length,40); // 16 outer header, 8 record header, 16 data
  read(packet,1);
  for (const corrupt of [
    b=>b.writeDoubleLE(-1),b=>b.writeDoubleLE(NaN),b=>b.writeFloatLE(.7,8),b=>b.writeFloatLE(81,8),
    b=>b.writeFloatLE(Infinity,12),b=>b.writeFloatLE(-2,12),b=>b.writeFloatLE(1.6,12),
  ]) {
    const bad=Buffer.from(bytes);corrupt(bad);invalid(wrap(bad));
  }
  invalid(wrap(bytes.subarray(0,15)));invalid(wrap(Buffer.concat([bytes,Buffer.alloc(1)])));
  const mixed=Object.fromEntries(Array.from({length:16},(_,i)=>['Z'+String(i).padStart(3,'0'),Buffer.alloc(4)]));
  assert.throws(()=>withLayers(base,{...mixed,WND1:bytes},capabilitiesExt.walks),/Invalid frame/);
  const extended=withLayers(base,{...mixed,WND1:bytes},capabilitiesExt.turbines);
  read(extended,1);
  const bad=Buffer.from(extended);bad.write('ZZZZ',bad.length-24);
  invalid(bad);
  const city=worldFrame(game(0,0));
  assert.deepEqual(writer.write(city,2),encodeFrame(city,session,2));
  assert.deepEqual(writer.write(frame,1),packet);
  console.log('[PASS] WND1 negotiated and absent, legacy KWF4, offline survey, bounds, stale and malformed packets');
}

const sample=[775,800,617,57,305,212];
async function terrain() {
  const map=await openMap(null);
  let max=0,changes=0,sea=0;
  try {
    for (const index of sample) {
      const [,x,z,c,offshore]=all[index],[tx,tz]=tile(x,z);
      const raw=await map.ground(tx,tz),g=decodeSurfaceTile(raw);
      const grids=new Map([[tx+','+tz,raw]]);
      const check=(a,b)=>tileWindFarms(a,b,grids,map.korea,manifest.origin);
      const owner=check(tx,tz);
      const row=owner.rows.find(r=>r[0]===index);
      const ground=sampleTri(g.heights,g.n,g.n,g.x0,g.z0,g.cell,x,z,g.cover);
      assert.equal(row[7],1);assert.equal(row[4],c);assert.equal(row[5],offshore);
      assert.equal(row[3],100*(offshore?Math.max(0,Math.min(1,ground)):ground));
      if (offshore) sea++;
      assert.equal(row.length,8);
      max=Math.max(max,Buffer.byteLength(JSON.stringify(owner)));
      assert.deepEqual(check(tx,tz),owner);
      grids.set(tx+','+tz,g);
      assert.deepEqual(check(tx,tz),owner);
      for (const [dx,dz] of [[1,0],[-1,0],[0,-1],[0,1]]) {
        const p=check(tx+dx,tz+dz).rows.find(r=>r[0]===index);
        assert.deepEqual([p[0],p[1]-dz*100000,p[2]+dx*100000,...p.slice(3)],row);
      }
      grids.clear();
      const far=check(tx,tz).rows.find(r=>r[0]===index);
      const fallback=map.korea.macroHeightAt(x,z);
      close(far[3]/100,offshore?Math.max(0,Math.min(1,fallback)):fallback);
      assert.equal(far[7],0);
      if (far.length===9) {
        assert(!offshore && Number.isFinite(far[8]));
        changes++;
      }
    }
    assert(sea>0 && changes>0 && max<16384);
    console.log('[PASS]',sample.length,'offshore, island, mountain surfaces and 24 adjacent tiles,',
      changes,'distant grid corrections,',max,'maximum sample bytes');
  } finally {map.restore();}
}

async function visit() {
  const {buildRegion,liveRegions}=await import('../tools/pc/world/region.mjs');
  const dir=join(temp,'visit'),queue=liveRegions(),utc=Date.parse('2026-10-01T14:00:00+09:00');
  const layout=(a,b)=>{
    const stem=join(dir,a+'_'+b);
    assert.equal(readFileSync(stem+'.kwr').toString('ascii',0,4),'KWR1');
    return JSON.parse(readFileSync(stem+'.json')).layout.windFarms;
  };
  try {
    for (const index of [775,57]) {
      const [,x,z]=all[index],[a,b]=tile(x,z);
      const {inputs}=await buildRegion(a,b,dir,true,null,utc);
      for (const name of ['public/nature/kit.js','public/nature/wind-farms.js','public/data/nature/wind-farms.json',
        'tools/pc/world/wind-block.mjs','tools/pc/world/wind-farms.mjs']) assert(inputs.includes(name),name);
      const owner=layout(a,b).rows.find(r=>r[0]===index);
      assert.equal(owner[7],1);
      await queue.build(0,0,dir,utc);
      assert.equal(layout(0,0),undefined);
      await queue.build(a,b,dir,utc);
      assert.deepEqual(layout(a,b).rows.find(r=>r[0]===index),owner);
      console.log('[PASS] Survey to live reload, inactive tile, gear and terrain tracking',a,b);
    }
  } finally {await queue.stop();}
}

try {
  execFileSync(process.env.CXX||'c++',[...flags,'-I',path('../apps/unreal/Source/KOOPWorld/Public'),
    path('./pc-wind-farms.cpp'),'-o',bin],{stdio:'inherit'});
  const focus=catalogue();
  const models=await artwork();
  if (args.has('--shader'))
    (await import('./pc-wind-shader.mjs')).checkShader(temp,models,data.size,flags);
  await source(focus);
  await packets(focus);
  if (args.has('--terrain')) await terrain();
  if (args.has('--visit')) await visit();
} finally {rmSync(temp,{recursive:true,force:true});}
