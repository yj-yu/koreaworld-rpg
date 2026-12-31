// Exercise the real outdoor actors. Compare native vertex positions with
// THREE's own morph and skin evaluators after a change of day and palette.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,readFileSync,writeFileSync,existsSync,rmSync,mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import * as T from 'three';
import { createVerge } from '../../../public/app-ext/north-cart-verge.js';
import { edges } from '../../../public/app-ext/north-field-edges.js';
import { restoreFigure } from '../../../public/app-ext/north-world.js';
import { travellers } from '../../../public/app-ext/north-forecourt.js';
import { angler } from '../../../public/app-ext/north-anglers.js';
import { uniform } from '../../../public/app-ext/north-signals.js';
import { figures,posing } from '../../../public/app-ext/north-park.js';
import { serveCatch } from '../../../public/app-ext/north-seafood.js';
import { decodeKiosk,serve } from '../../../public/app-ext/north-fair.js';
import { parsePassengers,passengerGeometry,glance } from '../../../public/app-ext/north-waiting.js';
import { skaters } from '../../../public/app-ext/north-skaters.js';
import { worldFrame } from './frame.mjs';
import { encodeFrame } from './protocol.mjs';
import { withLayers,frameWriter,capabilities } from './layers.mjs';
import { writeActivityOrders } from './activity-fixtures.mjs';
import { installActivities } from './activity-source.mjs';
import { activityFiles } from './activities.mjs';
import { compile } from '../../../scripts/lib/cxx.mjs';

const root=mkdtempSync(join(tmpdir(),'koop-activity-'));
function load(file) {
  const packed=readFileSync(new URL('../../../public/north/'+file+'.bin',import.meta.url));
  return restoreFigure(Uint8Array.from(inflateRawSync(packed)).buffer);
}
const pos={x:48321.78,y:13,z:-260006.12},origin=new T.Vector3(48000,0,-261000);
const time=[.15,5.7,8.52];
const tags=['start','move','winter'];
const game=scene=>({scene,THREE:T,manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},
  clockH:()=>12,worldFrames:1,keys:new Set(),st:{mode:'walk',pos,yaw:1},
  camera:{position:{...pos,y:pos.y+1.7},quaternion:{x:0,y:0,z:0,w:1},aspect:16/9,fov:61},
  env:{sun:{h:12,alt:47,az:123}}});
const bin=join(root,'read');
const light=new T.Color(),m=new T.Matrix4(),v=new T.Vector3(),mc=new T.Color();
let worst=0,checks=0;
function draw(mesh,i,expected) {
  const {geometry:g,material:mat}=mesh;
  if (mesh.isInstancedMesh) {
    mesh.getMatrixAt(i,m);
    m.premultiply(mesh.matrixWorld);
  } else m.copy(mesh.matrixWorld);
  if (mesh.instanceColor) mesh.getColorAt(i,light);
  else light.setRGB(1,1,1);
  const count=mat.flatShading?Math.min(g.drawRange.count,g.index.count):g.attributes.position.count;
  for (let j=0;j<count;j++) {
    const k=mat.flatShading?g.index.getX(g.drawRange.start+j):j;
    mesh.getVertexPosition(k,v).applyMatrix4(m).sub(origin);
    if (mat.vertexColors) mc.fromBufferAttribute(g.attributes.color,k);
    else mc.setRGB(1,1,1);
    mc.multiply(mat.color).multiply(light);
    expected.push(-100*v.z,100*v.x,100*v.y,mc.r,mc.g,mc.b);
  }
}
function compare(file,expected) {
  const b=readFileSync(file);
  assert.equal(b.length,expected.length/6*56);
  for (let i=0,j=0;i<b.length;i+=56,j+=6) {
    for (let k=0;k<3;k++) {
      const err=Math.abs(b.readFloatLE(i+4*k)-expected[j+k])*10;
      assert.ok(err<.4,'Position drift in mm '+err+' at '+j/6);
      worst=Math.max(worst,err);
      assert.ok(Math.abs(b.readFloatLE(i+40+4*k)-expected[j+3+k])<.00001,'Linear tint');
    }
    checks++;
  }
}
function actors(scene) {
  const tick=[],wanted=[];
  function add(mesh) {
    mesh.position.set(pos.x+wanted.length*2,pos.y,pos.z+4);
    mesh.rotation.y=1.1;
    scene.add(mesh);
    wanted.push(mesh);
  }
  for (const actor of [travellers(T,load('hamhung-pair')),uniform(T,load('okryu-signal')),
      angler(T,load('shore-fishing'),false),angler(T,load('shore-fishing'),true)]) {
    add(actor.mesh);
    tick.push((t,cold)=>{
      actor.dress(cold?-12:23,cold?1:8);
      if (actor.mesh.name.endsWith('angler')) actor.pose(t,.42,false);
      else actor.pose(t,false);
    });
  }
  const group=figures(T,load('park-portrait'));
  add(group);tick.push(t=>posing(group,t,false));
  for (const name of ['fair-stall','seomun-flowers','wonsan-seafood']) {
    const kiosk=decodeKiosk(T,load(name));
    if (name==='seomun-flowers') kiosk.name='KP Seomun florist';
    if (name==='wonsan-seafood') kiosk.name='KP Wonsan seafood';
    const pose=name==='wonsan-seafood'?serveCatch:serve;
    add(kiosk);tick.push(t=>pose(kiosk,t,false));
  }
  const parts=parsePassengers(load('stop-passengers'));
  for (const [id,p] of parts.entries()) {
    const geometry=passengerGeometry(T,p,id,true,1),material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    const visitor=new T.Mesh(geometry,material);
    visitor.name=id===4?'KP seated reader':id===3?'KP platform passenger':'KP waiting passenger';
    visitor.scale.setScalar(.001);
    add(visitor);tick.push(t=>glance(visitor,id,t,false));
  }
  return {tick,wanted};
}
async function exercise(level) {
  const dir=join(root,level);
  mkdirSync(dir);
  const file=name=>join(dir,name);
  const save=(name,data)=>writeFileSync(file(name),data);
  const scene=new T.Scene();
  const g=globalThis.__game=game(scene);
  const base=level==='mini',{tick,wanted}=base?actors(scene):{tick:[],wanted:[]};
  for (const key of base?['outdoorRink','skatePark']:['skatePark']) {
    const site={key,angle:-38,...pos},a=skaters({T,scene,site});
    const group=scene.children.at(-1);
    wanted.push(...group.children.filter(part=>!part.material.transparent));
    tick.push(t=>a.frame(t*1000,pos));
  }
  const privateMesh=new T.Mesh(new T.SphereGeometry(),new T.MeshBasicMaterial());
  privateMesh.position.copy(pos);
  privateMesh.name='personal-photo';
  scene.add(privateMesh);
  delete globalThis.__koopActivities;
  assert.ok(!worldFrame(g).activity && !installActivities('shared'));
  assert.ok(installActivities(level));
  let clock=0;
  const stage=activityFiles(dir),writer=frameWriter(dir,902,()=>clock+=500);
  await writer.prepare();
  const expected=[],packets=[];
  for (const [i,t] of time.entries()) {
    for (const move of tick) move(t,i===2);
    const frame=worldFrame(g),{activity}=frame;
    assert.ok(activity?.models && activity.poses.length);
    if (i===0) {
      assert.equal(activity.models.length,wanted.length);
      const original=encodeFrame(frame,902,1);
      assert.deepEqual(writer.write(frame,1),original);
      const ack=Buffer.alloc(12);
      ack.write('KXA1');ack.writeUInt32LE(902,4);ack.writeUInt32LE(capabilities.activities,8);
      save('Features.kxl',ack);
      const bad=structuredClone(activity);
      bad.poses=bad.poses.slice(0,-4);
      assert.throws(()=>stage(bad));
      assert.ok(!existsSync(file('Activity_1.kam')));
      const wrong=structuredClone(activity);
      const bytes=Buffer.from(wrong.models[0][1],'base64');
      bytes.writeUInt32LE(0,12);bytes.writeUInt32LE(0,24);
      wrong.models[0][1]=bytes.toString('base64');
      assert.throws(()=>stage(wrong));
      assert.ok(!existsSync(file('Activity_1.kam')));
    } else if (i===1 || !base) assert.equal(activity.models.length,0);
    else assert.ok(activity.models.length>=3,'winter palette must invalidate the authored models');
    const block=frame.activities=stage(activity);
    const packet=writer.write(frame,i+2);
    assert.ok(writer.activities);
    assert.deepEqual(packet,withLayers(encodeFrame(frame,902,i+2),{ACT1:block}));
    assert.ok(!packet.includes('personal-photo'));
    if (i===0) {
      writeActivityOrders(frame,block,save);
      // A peer may already be using all other slots. Exercise
      // skipping unknown blocks both before and after the activity.
      const current=encodeFrame(frame,902,i+2),extra={};
      const tag=k=>'X00'+k.toString(36).toUpperCase();
      const add=k=>withLayers(current,{ACT1:block,...extra,[tag(k)]:Buffer.from([k])});
      let room=0;
      for (;room<20;room++) { try { add(room); } catch { break; } extra[tag(room)]=Buffer.from([room]); }
      assert.ok(room>=7 && room<20,'a frame holds a limited number of blocks');
      const full=withLayers(current,{X000:extra.X000,ACT1:block,...extra});
      save(tags[i]+'.kwf',full);
      assert.throws(()=>withLayers(current,{ACT1:block,...extra,X0ZZ:extra.X000}),'one block too many');
    } else save(tags[i]+'.kwf',packet);
    if (base) {
      const points=[];
      for (const part of wanted) for(let j=0;j<(part.isInstancedMesh?part.count:1);j++) draw(part,j,points);
      expected.push(new Float64Array(points));
    } else {
      assert.equal(block.length,48108);
      packets.push(block);
    }
    if (i===0) assert.throws(()=>stage(activity),'repeated upload');
  }
  execFileSync(bin,[dir,...tags],{stdio:'inherit'});
  if (base) tags.forEach((tag,i)=>compare(file(tag+'.draw'),expected[i]));
  const counts=tags.map(tag=>readFileSync(file(tag+'.draw')).length/56);
  g.home={active:true};
  assert.ok(!worldFrame(g).activity);
  for(let i=0;i<3;i++) stage();
  assert.ok(!existsSync(file('Activity_1.kam')));
  g.home.active=false;
  const resumed=worldFrame(g).activity;
  assert.ok(resumed.models.length && resumed.models[0][0]>1);
  stage(resumed);
  if (!base) {
    const group=scene.children.find(root=>root.name==='KP inline skaters');
    const hidden=group.children[2],extra=hidden.clone();
    group.add(extra);
    assert.deepEqual(worldFrame(g).activity.poses,resumed.poses,'unrecognised child excluded');
    hidden.visible=false;
    assert.equal(worldFrame(g).activity,undefined,'reject partial figures');
    hidden.visible=true;
    const visible=worldFrame(g).activity;
    assert.equal(visible.models.length,3,'complete re-entry reloads the three retired batches');
    stage(visible);
    const distant=group.clone();
    distant.position.x+=1000;
    scene.add(distant);
    const local=worldFrame(g).activity;
    assert.equal(local.models.length,0);
    assert.equal(local.poses,visible.poses,'distant figures excluded');
    for(let j=0;j<4;j++) scene.add(group.clone());
    const dense=worldFrame(g).activity;
    const bytes=stage(dense);
    const copies=bytes.length/48108;
    assert.equal(copies,2,'only whole venues fit within the instance limit');
    assert.deepEqual(bytes.subarray(0,48108),bytes.subarray(48108));
  }
  for (const mesh of scene.children) mesh.visible=mesh===privateMesh;
  assert.equal(worldFrame(g).activity,undefined);
  return {counts,packets};
}
function roadside() {
  const dir=join(root,'verges'),scene=new T.Scene(),g=globalThis.__game=game(scene);
  mkdirSync(dir);
  const save=(name,data)=>writeFileSync(join(dir,name),data);
  const bank=createVerge(T,scene),field=edges(T,scene),boxes=new Set();
  const p=[],pairs=[];
  for (let i=0;i<336;i++) {
    const z=pos.z-14+i/12;
    p.push(pos.x+2,pos.y,z,pos.x+5.2,pos.y+.192,z);
    const slope=(12<<16)|(5<<24);
    pairs.push(2*i|1<<21,slope,2*i|1<<20,slope);
  }
  const road={pos:Float32Array.from(p),verge:Uint32Array.from(pairs)};
  const collider={kindAt:()=>0,roadReady:()=>true,hits:()=>false,
    addExtra:items=>items.forEach(x=>boxes.add(x)),removeExtra:items=>items.forEach(x=>boxes.delete(x))};
  const ways=[[-10,10].map(d=>({c:2,w:6,pts:[[pos.x+d,pos.z-65],[pos.x+d,pos.z+65]]}))];
  function season(k) {
    bank.paint(pos.x,pos.z,[road],()=>({k}));
    field.visit({...pos,game:{heightAt:(x,z)=>pos.y+(z-pos.z)*.02,coverAt:()=>11},
      ways,collider,blocked:()=>false,bloom:k!=='bare'});
  }
  season('summer');
  assert.deepEqual(scene.children.map(o=>o.count),[336,96,12,48]);
  assert.equal(boxes.size,12);
  assert.ok(installActivities('mini'));
  assert.equal(worldFrame(g).activity,undefined);
  assert.ok(installActivities('full'));
  const full=worldFrame(g).activity;
  assert.ok(installActivities('ultra'));
  const stage=activityFiles(dir),expected=[];
  for (const [i,k] of ['summer','autumn','bare'].entries()) {
    if (i) season(k);
    const frame=worldFrame(g),a=frame.activity;
    if (!i) assert.deepEqual(a,full);
    assert.equal(a.models.length,i?0:4);
    const block=stage(a);
    assert.equal(block.length,i===2?26688:29584);
    save(tags[i]+'.kwf',withLayers(encodeFrame(frame,902,i+1),{ACT1:block}));
    if (!i) writeActivityOrders(frame,block,save);
    const points=[];
    for (const mesh of scene.children) if (mesh.visible)
      for (let j=0;j<mesh.count;j++) draw(mesh,j,points);
    expected.push(Float64Array.from(points));
    // Replay summer and autumn before the winter holds retire the flower mesh.
    if (i===2) execFileSync(bin,[dir,...tags],{stdio:'inherit'});
    for (let s=0;s<60;s++) {
      const repeat=worldFrame(g).activity;
      assert.deepEqual(repeat,{sameVerge:a.verge});
      assert.strictEqual(stage(repeat),block);
    }
  }
  tags.forEach((tag,i)=>compare(join(dir,tag+'.draw'),expected[i]));
  assert.equal(existsSync(join(dir,'Activity_4.kam')),false,'retire flowers while the winter verge is held');
  g.st.pos={...pos,z:pos.z+7};
  const moved=worldFrame(g).activity;
  assert.ok(moved.poses && !moved.models.length,'a nearby origin change invalidates the cache');
  assert.ok(Math.abs(stage(moved).readFloatLE(60)+6.12+14)<.03);
  g.st.pos={...pos,x:pos.x+180};
  assert.equal(stage(worldFrame(g).activity),undefined);
  assert.equal(stage({sameVerge:moved.verge}),undefined);
  g.st.pos=pos;
  const [grass,gravel,stone]=scene.children;
  grass.instanceMatrix.array[5]=-1;
  grass.instanceMatrix.needsUpdate=true;
  gravel.instanceColor.array[0]=Infinity;
  gravel.instanceColor.needsUpdate=true;
  stone.visible=false;
  assert.equal(worldFrame(g).activity,undefined);
  season('summer');
  assert.equal(stage(worldFrame(g).activity).length,29584);
  g.home={active:true};
  assert.equal(stage(worldFrame(g).activity),undefined);
  g.home.active=false;
  assert.equal(worldFrame(g).activity.models.length,4);
  bank.dispose();field.dispose();
  assert.equal(boxes.size,0);
  assert.equal(stage(worldFrame(g).activity),undefined);
  console.log('[PASS] 492 roadside instances, three seasons, 180 held samples, cell change and cleanup');
}
try {
  const path=fileURLToPath(new URL('../../../apps/unreal/BuildTools/activities.cpp',import.meta.url));
  const flags=process.argv.includes('--sanitize') ?
    ['-O1','-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:['-O3'];
  compile(['-std=c++17','-Wall','-Wextra','-Werror','-Wshadow',...flags,path,'-o',bin],{stdio:'inherit'});
  await exercise('mini');
  roadside();
  const full=await exercise('full'),ultra=await exercise('ultra');
  assert.deepEqual(full.packets,ultra.packets,'tier must not change motion');
  assert.ok(ultra.counts[0]>full.counts[0]);
  console.log('[PASS] Source movement, identity and linear colour',{checks,worstMm:worst,full:full.counts[0],ultra:ultra.counts[0]});
} finally {
  delete globalThis.__game;
  delete globalThis.__koopActivities;
  rmSync(root,{force:true,recursive:true});
}
