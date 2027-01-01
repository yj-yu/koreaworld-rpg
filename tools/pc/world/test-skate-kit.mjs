// Capture the original batches twice, then let the real worker replace
// individual people. Exercise the same ACT1 and model reader as UE.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,writeFileSync,readFileSync,readdirSync,rmSync,mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import * as T from 'three';
import { skaters } from '../../../public/app-ext/north-skaters.js';
import { encodeFrame } from './protocol.mjs';
import { withLayers } from './layers.mjs';
import { writeActivityOrders } from './activity-fixtures.mjs';
import { courseSettings,skateBindings } from './skate-bindings.mjs';
import { installActivities } from './activity-source.mjs';
import { activityFiles } from './activities.mjs';
import { courseDresser,skatingWardrobe } from './skate-wardrobe.mjs';
import { compile } from '../../../scripts/lib/cxx.mjs';

const wide=process.argv.includes('--all');
const root=mkdtempSync(join(tmpdir(),'koop-course-'));
const bin=join(root,'draw');
const threshold=0x40000000;
const world={schema:1,world:'seoulworld-rpg',units:'m',axes:'east,up,south',frame:1,
  sky:{hour:9},actors:[],player:{position:[18,0,0],yaw:0,mode:'walk'},
  camera:{position:[18,1.8,4],quaternion:[0,0,0,1],aspect:16/9,verticalFov:56}};
function groups(block) {
  const items=[];
  for (let start=0;start<block.length;) {
    const [id,n,bones,targets]=[0,4,8,12].map(k=>block.readUInt32LE(start+k));
    const end=start+16+n*60+48*bones+4*targets;
    assert.ok(n && id && end<=block.length);
    items.push({id,n,bones,targets,bytes:block.subarray(start+16,end)});
    start=end;
  }
  return items;
}
function point(data,i) {
  return [0,1,2].map(k=>data.readFloatLE(i*60+36+k*4));
}
const near=(a,b)=>assert.ok(a.every((v,i)=>Math.abs(v-b[i])<.0002),'actor moved during fitting');
let fitted=0,skipped=0,pivots=0,maxMm=0;

function checkBends(parts,records,person) {
  const [ovals,links]=records.map(r=>r.bytes);
  const matches=(a,b)=>{
    const error=1000*Math.hypot(...a.map((v,i)=>v-b[i]));
    maxMm=Math.max(maxMm,error);pivots++;
    assert.ok(error<.2,'garment pivot drift (mm) '+error);
  };
  for (const name of ['arm','leg']) {
    const origin=point(ovals,person[name+'-1'][0][0].index);
    const mesh=parts.find(p=>p.bones===6 && p.n===1 && point(p.bytes,0).every((v,i)=>v===origin[i]));
    assert.ok(mesh,'missing articulated pair');
    for (const [i,side] of [-1,1].entries()) {
      const [balls,bars]=person[name+side],centre=point(ovals,balls[0].index);
      for (let j=0;j<3;j++) {
        const at=60+48*(i*3+j);
        const vec=offset=>[0,1,2].map(d=>mesh.bytes.readFloatLE(at+offset+d*4));
        const [x,y,z,shift]=[0,12,24,36].map(vec);
        const axis=new T.Vector3(...x).cross(new T.Vector3(...y));
        assert.ok(axis.dot(new T.Vector3(...z))>.2,'inverted garment');
        matches(shift.map((v,k)=>v+origin[k]),centre);
        if (j===1) continue;
        const link=bars[j===0?0:1],sign=j===0?1:-1;
        const end=point(links,link.index).map((v,k)=>v-sign*.5*links.readFloatLE(link.index*60+12+4*k));
        matches(centre.map((v,k)=>v+sign*y[k]*link.size[1]),end);
      }
    }
  }
}
async function exercise(inline,level) {
  const key=inline?'skatePark':'outdoorRink',dir=join(root,key+level);
  mkdirSync(dir);
  const site={key,x:48018.22,z:-260716.45,y:13,angle:-34};
  const scene=new T.Scene();
  globalThis.__game={scene,THREE:T};
  const pos={x:site.x,y:site.y+4,z:site.z};
  const crowd=skaters({T,scene,site});
  assert.ok(installActivities(courseSettings(level)));
  const {people}=skateBindings(inline),warnings=[];
  let t=0,contactFrames=0;
  const startY=scene.children.at(-1).position.y;
  const costume=skatingWardrobe(dir,level,{clock:()=>t,notify:(...args)=>warnings.push(args)});
  const stage=activityFiles(dir,costume),files=[];
  function view(tile=[48,-261],who=0) {
    crowd.frame(t*1000,pos);
    const sample=globalThis.__koopActivities(pos.x,pos.y,pos.z,1000*tile[0],1000*tile[1]);
    const raw=Buffer.from(sample.poses,'base64');
    const records=groups(raw);
    // Inspect first contact per rider. The other foot is allowed to lift.
    // The running source and the undecorated mini course never move.
    assert.equal(scene.children.at(-1).position.y,startY);
    const floor=level==='mini'?startY:site.y+(inline?.14:.60);
    for (const p of people) {
      const soles=[-1,1].map(side=>{
        const boot=p['skate'+side];
        const slot=inline?boot[0][2]:boot[2].at(-1);
        const data=records[slot.type].bytes;
        const radius=data.readFloatLE(slot.index*60+16)*(inline?1:.5);
        return point(data,slot.index)[1]-radius;
      });
      assert.ok(Math.abs(Math.min(...soles)-floor)<.00001);
    }
    contactFrames++;
    if(level!=='mini') {
      assert.deepEqual(sample.venues,[{start:0,inline}]);
      assert.ok(sample.focus && sample.focus.every(Number.isFinite));
      sample.focus=point(records[0].bytes,people[who].head0[0][0].index);
    }
    const block=stage(sample);
    const same={...sample,models:[]};
    return {sample:same,block,raw,records};
  }
  async function ready(who) {
    const until=Date.now()+45000;
    while (Date.now()<until) {
      assert.deepEqual(warnings,[]);
      const {sample,block,records}=view(undefined,who);
      const parts=groups(block).filter(g=>g.id>=threshold);
      const heads=parts.filter(g=>g.targets);
      if (heads.some(g=>point(g.bytes,0).every((x,k)=>x===sample.focus[k]))) {
        const limit=level==='ultra'?2:1;
        assert.ok(heads.length<=limit*2);
        checkBends(parts,records,people[who]);
        const original=records.reduce((s,g)=>s+g.n,0);
        assert.ok(parts.length>=10 && parts.every(g=>g.n<=8) && original>100);
        fitted++;
        return;
      }
      await pause(15);
    }
    assert.fail('No fitted actor in time');
  }
  try {
    const {sample,raw,block}=view();
    assert.deepEqual(block,raw);
    for (let i=1;i<=48;i++) {
      t=i/24;
      view();
    }
    assert.ok(contactFrames>=49);
    if (level==='mini') {
      assert.equal(costume,undefined);
      assert.equal(sample.venues,undefined);
      assert.equal(sample.focus,undefined);
      return;
    }
    // The camera is just outside the detail range of every skater.
    // At most one likely next outfit can occupy the idle worker.
    const starts=groups(raw);
    let offset=0;
    const rows=starts.map(({n})=>{
      const row={offset,count:n,shape:{bones:0,targets:0}};
      offset+=16+60*n;
      return row;
    });
    const warm=[];
    const watcher=courseDresser(level,key=>{warm.push(key);},()=>0);
    const above=sample.focus.slice();
    above[1]+=level==='ultra'?27:16;
    assert.equal(watcher.fit(raw,rows,{...sample,focus:above},{}),raw);
    assert.equal(warm.length,1);
    for (const p of wide?people:people.slice(0,1)) await ready(p.id);
    await ready(0);
    const original=Buffer.from(sample.poses,'base64');
    const {focus,venues}=sample;
    const poses=Buffer.from(original);
    poses.writeFloatLE(.883,16+60*people[0].head0[0][0].index+48);
    const invalid=[{focus:null},{focus:[Infinity,0,0]},{focus:[1e4,1e4,1e4]},
      {venues:[{start:4,inline}]},{venues:[{start:0,inline:!inline}]},
      {venues:[...venues,...venues]},{venues:null},{venues:[null]},{venues:[{inline,start:'0'}]}];
    for (const extra of invalid) {
      assert.deepEqual(stage({...sample,...extra}),original);
      skipped++;
    }
    const recolour=stage({...sample,focus,poses:poses.toString('base64')});
    assert.ok(!groups(recolour).some(g=>g.targets && point(g.bytes,0).every((x,k)=>x===focus[k])));
    const latest={...sample,models:[[threshold,'test']]};
    assert.throws(()=>stage(latest),/revision/);
    let weights;
    for (const [i,tile] of [[48,-261],[49,-260],[48,-261]].entries()) {
      t=[.07,1.19,1.948][i];
      const {block,records,sample,raw}=view(tile);
      assert.ok(block.length<raw.length);
      const parts=groups(block),features=parts.slice(3);
      const face=features.find(g=>g.targets && point(g.bytes,0).every((v,k)=>v===sample.focus[k]));
      assert.ok(face && face.n===1 && face.targets>0);
      const now=face.bytes.subarray(60);
      if (weights && i===2) assert.notDeepEqual(now,weights);
      weights??=now;
      checkBends(features,records,people[0]);
      // Each hand pivot must be exactly at the end of the proper forearm.
      for (const side of [-1,1]) {
        const arm=people[0]['arm'+side][1][1],link=records[1].bytes;
        const end=point(link,arm.index).map((v,k)=>v+.5*link.readFloatLE(60*arm.index+12+4*k));
        const wrist=features.flatMap(g=>Array.from({length:g.n},(_,j)=>point(g.bytes,j)))
          .find(v=>v.every((x,k)=>Math.abs(x-end[k])<.0002));
        assert.ok(wrist);
        near(wrist,end);
      }
      const tag='take'+i,base=encodeFrame({...world,tile},31,i+1);
      if (i===0) writeActivityOrders({...world,tile},block,(name,data)=>writeFileSync(join(dir,name),data));
      writeFileSync(join(dir,tag+'.kwf'),withLayers(base,{ACT1:block}));
      files.push(tag);
    }
    execFileSync(bin,[dir,...files],{stdio:'inherit'});
    for (const tag of files) assert.ok(readFileSync(join(dir,tag+'.draw')).length>0);
    assert.deepEqual(warnings,[]);
    await costume.close();
    assert.deepEqual(stage(sample),original);
    assert.ok(readdirSync(dir).filter(n=>n.endsWith('.kam')).length<=3+people.length*18);
  } finally {
    await costume?.close();crowd.dispose();globalThis.__koopActivities.clear();
  }
}

try {
  const path=fileURLToPath(new URL('../../../apps/unreal/BuildTools/activities.cpp',import.meta.url));
  const flags=process.argv.includes('--sanitize')?
    ['-O1','-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:['-O3'];
  compile(['-std=c++17','-Wall','-Wextra','-Werror','-Wshadow',...flags,path,'-o',bin],{stdio:'inherit'});
  for(const inline of [false,true]) {
    await exercise(inline,'mini');
    if(wide) await exercise(inline,'full');
    await exercise(inline,'ultra');
  }
  console.log('[PASS] Two original courses, fitted poses',fitted,'fallbacks',skipped,'moving wrists and floating origin');
  assert.equal(pivots,(fitted+(wide?12:6))*20);
  console.log('[PASS] Both ends of every fitted limb and bend orientation',{pivots,maxMm});
} finally {rmSync(root,{recursive:true,force:true});}
