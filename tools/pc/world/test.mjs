// Small offline contract cases. The larger real game and province sweeps
// live in check.mjs and survey.mjs.
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync, readdirSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { worldFrame } from './frame.mjs';
import { streetCrowd } from './city.mjs';
import { control } from './control.mjs';
import { encodeFrame, frameSize, actorSize, inputState, keys, publish, publishFrame, passageReady, passageButton } from './protocol.mjs';
import { locate, manifest, targets, validTile } from './terrain.mjs';
import { regionQueue,linkBudgets,pressHall } from './link.mjs';
import { companion,readyForView } from './companion.mjs';
import { regionPlan,travelDirection } from './scenery.mjs';
import { launchOptions,liveCommands,macSessionRoot,sessionRoot,unrealClient,viewBudget } from './unreal-client.mjs';
import { bundle } from './region.mjs';
import { Document } from '@gltf-transform/core';
import { encodeMesh } from '../unreal.mjs';
import { createHash } from 'node:crypto';
import { actorFile, actorReference, checkArt, decodeActor } from './art.mjs';
import { Matrix4, Euler, Quaternion, Vector3 } from 'three';
import { makeSuit, setThrust, disposeSuit } from '../../../src/suit.js';
import { compile } from '../../../scripts/lib/cxx.mjs';

assert.ok(targets.length >= 159);
assert.equal(new Set(targets.map(t => t.province)).size,17);
for (const { lat,lon } of targets) assert.ok(validTile(...locate(lat,lon).tile));
assert.throws(() => locate(0,0));
assert.throws(() => locate(NaN,127));
assert.ok(!validTile(1.25,0) && !validTile(0,1e6));
assert.deepEqual(locate(39.0047,125.7361).tile,[-110,-160]);

const person = { x: -12, y: 10, z: 12, yaw: Math.PI, spd: 1.4, hs: 1.1,
  name:'private', uuid:'unshared', arch:'kr-office-f', gaitMode:1, p:.75 };
const car = { active: true, kind:'bus', motion:[0,17,0,0,0,0,0,0,0,Math.PI/4] };
const game = {
  worldFrames:5, manifest, keys:new Set(['KeyW']), accessToken:'not-shared',
  st: { pos:{ x:-1, y:9, z:12 }, mode:'walk', yaw: Math.PI/2, walkPhase: Math.PI },
  camera: { position:{x:0, y:12, z:18}, quaternion:{x:0,y:0,z:0,w:1}, fov:60, aspect:16/9 },
  npc: { active:[person], crowd:[{ ...person, ab:true }] },
  traffic:{ agents:[car] }, env:{ sun:{h:13, alt:34, az:180} }, weather:{mode:'rain', wet: .45},
};
assert.equal(worldFrame(null),null);
for (const opened of [{modalOpen:true},{ui:{isOpen:true}},{map:{bigOpen:true}}])
  assert.ok(worldFrame({...game,...opened}).controlsBlocked);
const frame = worldFrame(game), bytes = encodeFrame(frame,1,2);
assert.deepEqual(frame.tile,[-1,0]);
assert.deepEqual(frame.player.position,[999,9,12]);
assert.equal(frame.player.model,'kr-youth-m_8');
assert.equal(bytes.readFloatLE(212),1);
const body={person:{uuid:'hidden-resident'},heights:{'kr-worker':1.72},
  look:{pickCitizenArchetype:()=> 'kr-worker',hashString:()=>32,realHs:(_n,_seed,m)=>1.68/m}};
const live=worldFrame({...game,residentBody:body,npc:{active:[{...person,npc:body.person}]}});
assert.equal(live.player.model,'kr-worker_8');
assert.equal(live.actors.length,1);
assert.ok(!JSON.stringify(live).includes('hidden-resident'));
assert.ok(Math.abs(encodeFrame(live,1,3).readFloatLE(212)*1.72-1.68)<1e-6);
for (const scale of [0,1.46,NaN,Infinity])
  assert.throws(()=>encodeFrame({...live,player:{...live.player,scale}},1,4),/height/);
assert.equal(frame.actors.length,2);
assert.equal(frame.actors[1][2],'kr-office-f_12');
{
  const visible=[],renderer=(await streetCrowd(visible)()).createWalkers();
  const passer=renderer.person(0,125,'kr-youth-m');
  const sample=()=>worldFrame({...game,streetCrowd:visible});
  const step=renderer.phase(passer,.2,.3,0,false);
  assert.ok(step>.2 && step<1);
  renderer.begin();
  renderer.add(passer,-7,2,3,0,step,1,0,1,{seen:false});
  assert.equal(sample().actors.length,2);
  renderer.add(passer,-7,2,3,0,.25,2,0,1,{seen:true});
  const far=sample();
  assert.equal(far.actors.length,3);
  assert.equal(far.actors[2][2],'kr-youth-m_36');
  assert.deepEqual(far.faces,frame.faces);
  assert.equal(encodeFrame(far,1,3).length,frameSize+actorSize*3);
  renderer.hide();
  assert.equal(sample().actors.length,2);
  const dressed=(await streetCrowd(visible)()).createWalkers({look:(arch,seed)=>{
    assert.deepEqual([arch,seed],['kr-youth-m',125]);
    return {hs:1.03,wf:.98,c:0xa2b2c2,lk:[-0xba6023,0x172124,-0x374b31],avatar:{name:'unshared'}};
  }});
  const walker=dressed.person(0,125,'kr-youth-m');
  dressed.add(walker,-7,2,3,0,.267,2,0,1,{seen:true,turn:.45});
  const painted=sample();
  assert.deepEqual(painted.faces.at(-1).slice(5),[.98,-0xba6023,0x172124,0xa2b2c2,-0x374b31,0]);
  assert.equal(painted.faces.at(-1)[1],.45);
  assert.ok(Math.abs(painted.gait.at(-1)[1]-.272)<1e-6);
  assert.equal(painted.actors.at(-1)[2],far.actors.at(-1)[2]);
  assert.ok(!JSON.stringify(walker).includes('unshared'));
  assert.equal(encodeFrame(painted,1,3).length,frameSize+actorSize*3);
  dressed.dispose();
}
const crossing = worldFrame({...game,npc:{active:[person],crowd:[person,{...person}]}});
assert.equal(crossing.actors.length,3);
assert.equal(crossing.actors[1][0],frame.actors[1][0]);
assert.notEqual(crossing.actors[1][0],crossing.actors[2][0]);
encodeFrame(crossing,1,3);
assert.ok(!/private|unshared|not-shared/.test(JSON.stringify(frame)));
assert.equal(bytes.length,frameSize+actorSize*2);
assert.equal(bytes.readFloatLE(32),-1200);
assert.equal(bytes.readFloatLE(36),99900);
assert.equal(bytes.readFloatLE(40),900);
assert.equal(bytes.readFloatLE(44),-90);
assert.equal(bytes.readFloatLE(60),1);
assert.equal(bytes.readFloatLE(80),1);
const launch = {...game.st, pos:{...game.st.pos}};
const flying = v => worldFrame({...game, st:{ ...launch,mode:'fly',flyVel:v }});
assert.equal(flying(new Vector3(0,90,0)).player.pitch,0);
assert.equal(flying(new Vector3(0,90,0)).player.thrust,1);
assert.equal(flying(new Vector3(50,0,0)).player.pitch,1.3);
assert.equal(flying(new Vector3(0,0,15)).player.pitch,.5);
const dark = worldFrame({ ...game,clockH:() => 22.25,env:{tod:'night',sun:{
  moon:{sunAlt:-33,sunAz:314,alt:26,az:86,frac:.75}}},weather:{
  mode:'snow', snowCover:.45, getWindVector:() => ({x:3,y:1,z:-7})} });
const night = encodeFrame(dark,4,1);
assert.equal(night.readFloatLE(92),-33);
assert.equal(night.readFloatLE(100),22.25);
assert.equal(night.readUInt32LE(120),3);
assert.equal(night.readFloatLE(176),.75);
assert.equal(night.readFloatLE(180),7);
assert.equal(night.readFloatLE(184),3);
assert.equal(night.readFloatLE(188),1);
const pinned = encodeFrame({ ...dark,sky:{ ...dark.sky, hour:12, altitude:29 } },4,2);
assert.equal(pinned.readFloatLE(92),-18);
assert.equal(pinned.readFloatLE(100),12);
assert.equal(pinned.readUInt32LE(116),0);
assert.equal(pinned.readFloatLE(176),.75);
const driver = worldFrame({ ...game,st:{mode:'drive',car:{
  id:'sedan_c',pos:game.st.pos,yaw:0,pitch:Math.PI/9,roll:Math.PI/18}} });
const hill = encodeFrame(driver,4,2);
assert.equal(hill.readFloatLE(160),20);
assert.equal(hill.readFloatLE(164),-10);
const drive = structuredClone(driver);
drive.player.rig = { steer:.4,spin:-2.3,brake:1 };
const moving = encodeFrame(drive,4,3);
assert.ok(Math.abs(moving.readFloatLE(192)-.4) < 1e-6);
assert.ok(Math.abs(moving.readFloatLE(196)+2.3) < 1e-6);
assert.equal(moving.readFloatLE(200),1);
assert.equal(moving.readUInt32LE(204),1);
for (const bad of [{steer:NaN},{spin:4},{brake:-.1}]) {
  const wrong = structuredClone(drive);
  Object.assign(wrong.player.rig,bad);
  assert.throws(() => encodeFrame(wrong,4,3));
}
// The instance is lifted and tilted by a road plane. Ignoring those three
// values made a stopped vehicle hover on one side of a sloped road.
const tilt = new Matrix4().makeRotationFromEuler(new Euler(-.12,1.9,.21,'YXZ'));
tilt.setPosition(0,.26,0);
const parked = { ...car,slot:0,wp:.75,sa:.22,
  im:{ instanceMatrix:{ array:tilt.elements },sigA:[5.125] } };
const sample = encodeFrame(worldFrame({...game,traffic:{agents:[parked]}}),4,4);
for (const [offset,value] of [[16,26],[20,-1.9*180/Math.PI],[64,-.12*180/Math.PI],
  [68,-.21*180/Math.PI],[72,1.5*Math.PI],[76,.22]])
  assert.ok(Math.abs(sample.readFloatLE(frameSize+offset)-value) < .00001);
assert.equal(sample.readUInt32LE(frameSize+80),5);
game.st.pos.x = 0;
game.npc.active.unshift({ ...person });
const moved = worldFrame(game);
assert.deepEqual(moved.tile,[0,0]);
assert.equal(moved.actors[2][0],frame.actors[1][0]);
assert.equal(moved.actors[2][3],-12);
for (const damage of [
  f => { f.player.thrust = .4; }, f => { f.player.thrust = NaN; },
  f => { f.camera.quaternion[1] = NaN; }, f => { f.camera.quaternion[3] = 0; },
  f => { f.camera.aspect = 0; }, f => { f.player.position[2] = Infinity; },
  f => { f.actors[0][8] = 0; }, f => { f.actors[0][3] = NaN; },
  f => { f.actors.push(f.actors[1]); }, f => { f.frame = 0; }, f => { f.units = 'km'; },
]) {
  const invalid = structuredClone(frame);
  damage(invalid);
  assert.throws(() => encodeFrame(invalid,1,2));
}
assert.throws(() => encodeFrame(frame,0,1));

const emitted = [], turns = [];
const receive = inputState(77,(k,down) => emitted.push([k,down]),(x,y) => turns.push([x,y]));
const msg = (serial,mask,x=0,y=0,session=77) => {
  const b = Buffer.alloc(24);
  b.write('KWI2');
  [session,serial,mask,x,y].forEach((v,i) => b.writeUInt32LE(v>>>0,4*(i+1)));
  return b;
};
assert.equal(await receive(msg(1,1,-5,10),100),1);
for (const b of [msg(1,0),msg(0,0),msg(2,0,0,0,78),msg(2,1<<keys.length),Buffer.alloc(16)])
  assert.equal(await receive(b,130),1);
assert.equal(await receive(msg(4,1,5,20),150),1);
assert.equal(await receive(msg(4,0),649),1);
assert.equal(await receive(msg(4,0),650),0);
assert.equal(await receive(msg(5,2,65536,20),660),2);
assert.equal(await receive(null,Infinity),0);
assert.deepEqual(emitted,[['KeyW',true],['KeyW',false],['KeyA',true],['KeyA',false]]);
assert.deepEqual(turns,[[-5,10],[10,10]]);
assert.equal(await receive(msg(6,1),700),1);
assert.equal(await receive(msg(6,1),701,false),0);
assert.equal(await receive(msg(7,1,100,0),702,false),0);
assert.equal(await receive(msg(8,0,100,0),703),0);
assert.equal(await receive(msg(9,1024,100,0),704),1024);
assert.equal(await receive(msg(10,1024,100,0),705),1024);
assert.equal(await receive(msg(11,0,100,0),706),0);
assert.deepEqual(emitted.slice(-2),[['KeyC',true],['KeyC',false]]);
assert.deepEqual(turns,[[-5,10],[10,10]]);

// A linked session mirrors the live guide. An old viewer, repeated
// heartbeat, shop or unrelated hall must never operate the button.
{
  let presses=0,enabled=false;
  const button={click(){++presses;}};
  const panel={hallVisit:{id:'seokjojeon',prompt:true,button:true,private:'private',along:1,across:0,intensity:16},
    querySelector:key=>key==='button' ? button : null};
  const oldDocument=globalThis.document,oldGame=globalThis.__game;
  globalThis.document={getElementById:key=>key==='royal-hall' ? panel : null,body:{classList:{contains:()=>false}}};
  globalThis.__game=game;
  try {
    assert.ok(worldFrame(game).passage.button);
    assert.ok(!JSON.stringify(worldFrame(game).passage).includes('private'));
    const door=inputState(77,()=>assert.fail('Unexpected key'),undefined,undefined,{
      enabled:()=>enabled,async apply(ready,press){if (ready && press) {await Promise.resolve();pressHall();}}
    });
    const down=passageReady|passageButton;
    await door(msg(1,down|1),1);
    assert.equal(presses,0);
    enabled=true;
    await door(msg(2,down),2);
    await door(msg(3,down),3);
    await door(msg(4,passageReady),4);
    await door(msg(5,down),5,false);
    await door(msg(6,down),6);
    assert.equal(presses,1);
    await door(msg(7,passageReady),7);
    globalThis.__game={...game,modalOpen:true};
    await door(msg(8,down),8);
    globalThis.__game=game;
    panel.hidden=true;
    pressHall();
    panel.hidden=false;
    panel.hallVisit.id='other';
    assert.equal(worldFrame(game).passage,undefined);
    pressHall();
    assert.equal(presses,1);
  } finally {
    if (oldDocument===undefined) delete globalThis.document; else globalThis.document=oldDocument;
    if (oldGame===undefined) delete globalThis.__game; else globalThis.__game=oldGame;
  }
}

// A focused UE reader cannot send input after 500 ms without a new serial.
// Keep the paused player's frame fresh without advancing time or trips.
const idleDir = mkdtempSync(join(tmpdir(),'KOOP Idle '));
try {
  const target=join(idleDir,'Latest.kwf'), incoming=encodeFrame(frame,1,3);
  publish(target,bytes);
  const locks=['EBUSY','EPERM','EACCES'];
  let attempts=0;
  await publishFrame(target,incoming,(tmp,file)=>{
    assert.equal(file,target);
    assert.ok(readFileSync(file).equals(bytes) && readFileSync(tmp).equals(incoming));
    const code=locks[attempts++];
    if (code) throw Object.assign(Error('held by reader'),{code});
    renameSync(tmp,file);
  });
  assert.equal(attempts,4);
  assert.ok(readFileSync(target).equals(incoming));
  for (const [code,count] of [['ENOSPC',1],['EPERM',7]]) {
    attempts=0;
    await assert.rejects(publishFrame(target,bytes,()=>{
      ++attempts;
      throw Object.assign(Error('swap failed'),{code});
    }),{code});
    assert.equal(attempts,count);
    assert.ok(readFileSync(target).equals(incoming),'keep the last complete frame');
  }
  let steps=0, seen=0, serial=0;
  const held=new Set();
  const local=control({keys:held,frame:()=>frame,step:n=>{ steps+=n; return frame; }},idleDir,'sedan_c',77);
  for (let now=0;now<=1200;now+=50) {
    const result=await local.tick(now);
    if (now) assert.equal(result,null);
    const next=readFileSync(join(idleDir,'Latest.kwf')).readUInt32LE(8);
    if (next>serial) { seen=now; serial=next; }
    assert.ok(now-seen<500,'UE would stop sending input');
  }
  assert.equal(serial,5,'renew idle data at 4 Hz, never at the full tick rate');
  assert.equal(steps,0);
  assert.equal(local.connected,false);
  publish(join(idleDir,'Keys.kwi'),msg(1,1));
  await local.tick(1220);
  assert.ok(held.has('KeyW') && steps===1 && local.connected);
  // A packet left unread during a system sleep must not restart the clock.
  publish(join(idleDir,'Keys.kwi'),msg(2,1));
  await local.tick(1820);
  await local.tick(1840);
  assert.ok(!local.connected && !held.size && steps===1);
  publish(join(idleDir,'Keys.kwi'),msg(3,2));
  await local.tick(1860);
  assert.ok(local.connected && held.has('KeyA') && steps===2);
  await local.release();
  assert.ok(!local.connected && !held.size);
} finally { rmSync(idleDir,{recursive:true,force:true}); }

const folder = mkdtempSync(join(tmpdir(),'KOOP World '));
try {
  const built = [];
  let release;
  const pause = new Promise(r => { release = r; });
  const queue = regionQueue(folder,async (x,z) => {
    built.push([x,z]);
    if (built.length === 1) await pause;
    publish(join(folder,x+'_'+z+'.json'),'{}');
    publish(join(folder,x+'_'+z+'.kwr'),Buffer.alloc(16));
  });
  const loading = queue.update(frame);
  assert.equal(queue.update(frame),loading);
  queue.update({ ...frame,tile:[183,267] });
  release();
  await loading;
  assert.deepEqual(built.slice(0,2),[[-1,0],[183,267]]);
  assert.equal(built.length,10);
  assert.equal(queue.update({ ...frame,tile:[183,267] }),null);
  assert.equal(built.length,10);
  await queue.update({ ...frame,tile:[-41,449] });
  assert.equal(queue.ready.size,18);
  assert.equal(readdirSync(folder).length,36);
  await queue.stop();
  await queue.update(frame);
  assert.equal(built.length,19);
  assert.throws(() => regionQueue(folder,null,-1));
  // A large GPU setting alone must never start several map workers.
  const GiB=2**30,plan=(level,cpu,ram,free)=>regionPlan({level},cpu,ram*GiB,free*GiB);
  assert.equal(plan(0,32,64,48).workers,1);
  assert.equal(plan(3,4,64,48).workers,1);
  assert.equal(plan(3,32,64,3).workers,1);
  assert.equal(plan(2,8,24,12).workers,2);
  assert.equal(plan(3,32,64,48).workers,4);
  const drive=(tile,x,mode='drive')=>({tile:[tile,0],player:{position:[x,0,500],mode}});
  const heading=travelDirection();
  assert.equal(heading(drive(-1,990)),undefined);
  assert.equal(heading(drive(0,15)),0);
  assert.equal(heading(drive(0,5)),Math.PI);
  assert.equal(heading(drive(230,15)),undefined);
  assert.equal(heading(drive(230,45,'walk')),undefined);
  const started=[],gates=[];
  const streamed=regionQueue(folder,async (x,z)=>{
    started.push([x,z]);
    if (started.length<=2) await new Promise(res=>gates.push(res));
  },1,plan(2,8,24,12));
  const batch=streamed.update(drive(0,450));
  assert.equal(started.length,2);
  assert.equal(streamed.update(drive(0,475)),batch);
  gates.forEach(open=>open());
  await batch;
  assert.deepEqual(started[0],[0,0]);
  assert.deepEqual(started[2],[1,0],'actual eastbound travel outranks the nearest unstarted side');
  assert.equal(new Set(started.map(pair=>pair.join())).size,9);
  assert.equal(started.length,9);
  await streamed.stop();
  const jumped=[];
  const second=regionQueue(folder,async (x,z)=>{jumped.push([x,z]);},1,plan(3,32,64,48));
  const first=second.update(drive(0,500));
  assert.equal(jumped.length,4);
  assert.equal(second.update(drive(183,500)),first);
  await first;
  assert.deepEqual(jumped[4],[183,0]);
  assert.equal(jumped.length,13);
  await second.stop();
  // Never cover the original game with an empty viewport during startup.
  const here=new Set(['-1_0']);
  assert.ok(!readyForView(null,here) && !readyForView(frame,new Set()));
  assert.ok(!readyForView({...frame,controlsBlocked:true},here));
  assert.ok(readyForView(frame,here));
  assert.ok(readyForView({...frame,player:{inside:true}},new Set()));
  let focus=0,enabled=0,clock=0;
  const pair=companion({evaluate(){enabled++;},bringToFront(){focus++;}},folder,7,()=>clock+=150);
  const command=(id,n)=>{
    const data=Buffer.alloc(12);
    data.write('KWV1');
    data.writeUInt32LE(id,4);
    data.writeUInt32LE(n,8);
    return data;
  };
  for (const invalid of [command(6,1),command(7,1).subarray(0,9),Buffer.alloc(12)]) {
    publish(join(folder,'Game.kwv'),invalid);
    await pair({viewRequest:1});
    assert.equal(enabled+focus,0);
  }
  publish(join(folder,'Game.kwv'),command(7,0));
  await pair(null);
  assert.equal(enabled,1);
  assert.equal(focus,0);
  publish(join(folder,'Game.kwv'),command(7,1));
  await pair({viewRequest:1,controlsBlocked:true});
  assert.equal(focus,1);
  assert.throws(()=>readFileSync(join(folder,'Unreal.kwv')),{code:'ENOENT'});
  await pair({viewRequest:1});
  await pair({viewRequest:2**32});
  assert.equal(focus,1);
  assert.deepEqual(readFileSync(join(folder,'Unreal.kwv')),command(7,1));
  // Keep the editor project argument away from a cooked Development game.
  const editor=join(folder,'UnrealEditor'), client=join(folder,'KOOPWorld.exe');
  writeFileSync(editor,'');
  writeFileSync(client,'');
  const fromEditor=unrealClient({editor});
  assert.equal(sessionRoot(fromEditor),tmpdir());
  assert.equal(sessionRoot(null),tmpdir());
  const identifier='io.github.yjyu.koop.local.KOOPWorld';
  const container=join(folder,'Library','Containers',identifier,'Data','tmp');
  const unexpected=()=>assert.fail('unexpected sandbox setup');
  assert.throws(()=>macSessionRoot(folder,'../KOOPWorld',unexpected),/development bundle/);
  assert.throws(()=>macSessionRoot(folder,identifier,()=>{}),/container/);
  assert.equal(macSessionRoot(folder,identifier,()=>mkdirSync(container,{recursive:true})),container);
  assert.equal(macSessionRoot(folder,identifier,unexpected),container);
  assert.ok(fromEditor.args[0].endsWith('KOOPWorld.uproject'));
  assert.deepEqual(fromEditor.args.slice(1),['-game','-KoopLink','-windowed']);
  const gameArgs=['-KoopLink','-windowed'];
  assert.deepEqual(unrealClient({client}),{exe:client,args:gameArgs});
  assert.deepEqual(unrealClient({client,english:true}).args,[...gameArgs,'-KoopEnglish']);
  assert.deepEqual(unrealClient({client,base:true}).args,[...gameArgs,'-KoopBase']);
  assert.throws(()=>unrealClient({web:true,base:true}),/base/);
  const cinematic=unrealClient({editor,graphics:'cinematic'});
  const original=linkBudgets(fromEditor,undefined,8,24*2**30), movie=linkBudgets(cinematic,undefined,8,24*2**30);
  assert.deepEqual(movie.simulation,original.simulation);
  assert.equal(movie.simulation.name,'full');
  assert.deepEqual([movie.simulation.people,movie.simulation.cars,movie.simulation.level],[2,2,2]);
  assert.equal(linkBudgets(cinematic,undefined,16,48*2**30).simulation.name,'ultra');
  assert.equal(linkBudgets(cinematic,undefined,16,12*2**30).simulation.name,'mini');
  assert.equal(movie.art.name,'ultra');
  assert.equal(movie.view.level,3);
  assert.equal(linkBudgets(cinematic,'shared').art.level,0);
  assert.equal(linkBudgets(cinematic,'mini').simulation.people,1.25);
  assert.equal(linkBudgets(cinematic,'mini').view.level,3);
  assert.equal(linkBudgets(null,'shared').view,null);
  assert.ok(linkBudgets(cinematic).simulation.level>0);
  const small=Object.freeze({level:1,people:1.25});
  assert.equal(viewBudget(fromEditor,small),small);
  const play=unrealClient({editor,graphics:'realtime'});
  assert.deepEqual(linkBudgets(play,undefined,8,24*2**30),original);
  assert.equal(viewBudget(play,small),small);
  const playArgs=launchOptions(play,small);
  assert.deepEqual(playArgs.slice(-4,-1),['-KoopRealtime','-ResX=1920','-ResY=1080']);
  assert.match(playArgs.at(-1),/r\.AntiAliasingMethod 4,.*r\.KOOP\.CrowdRigCount 12,/);
  assert.doesNotMatch(playArgs.at(-1),/r\.(ScreenPercentage|DynamicRes)\b/);
  assert.deepEqual(launchOptions(unrealClient({client,graphics:'realtime'}),small).slice(-4),playArgs.slice(-4));
  assert.equal(viewBudget(cinematic,{level:0}).level,0);
  const high=launchOptions(cinematic,viewBudget(cinematic,small));
  const balanced=unrealClient({editor,graphics:'balanced'});
  assert.equal(viewBudget(balanced,small),small);
  assert.deepEqual(linkBudgets(balanced,undefined,8,24*2**30).simulation,original.simulation);
  const balancedOptions=launchOptions(balanced,small);
  assert.equal(balancedOptions.filter(arg=>arg.startsWith('-ExecCmds=')).length,1);
  assert.ok(balancedOptions.includes('-KoopCinematic') && balancedOptions.includes('-ResX=1600') && balancedOptions.includes('-ResY=900'));
  assert.match(balancedOptions.at(-1),/sg.GlobalIlluminationQuality 3,.*sg.TextureQuality 4,.*r.ScreenPercentage 75,.*t.MaxFPS 60,/);
  assert.throws(()=>unrealClient({web:true,graphics:'balanced'}),/graphics/);
  assert.deepEqual(launchOptions(fromEditor,{level:0}),[...fromEditor.args,'-ExecCmds='+liveCommands(null).join(',')]);
  assert.equal(high.filter(arg=>arg.startsWith('-ExecCmds=')).length,1);
  assert.ok(high.includes('-KoopCinematic') && high.includes('-ResX=3840') && high.includes('-NoVSync'));
  assert.match(high.at(-1),/sg.ReflectionQuality 4,.*t.MaxFPS 0,r.KOOP.StreetLightDistance 320,.*r.KOOP.Precipitation 49152$/);
  assert.equal(launchOptions(unrealClient({client,graphics:'cinematic'}),{level:3}).at(-1),high.at(-1));
  assert.doesNotMatch(launchOptions(cinematic,{level:0}).at(-1),/r\.KOOP/);
  assert.throws(()=>unrealClient({web:true,graphics:'cinematic'}),/graphics/);
  assert.throws(()=>unrealClient({editor,graphics:'custom'}),/graphics/);
  const win=join(folder,'KOOPWorld','Binaries','Win64');
  mkdirSync(win,{recursive:true});
  writeFileSync(join(win,'KOOPWorld.exe'),'');
  assert.equal(unrealClient({client}).exe,join(win,'KOOPWorld.exe'));
  const mac=join(folder,'KOOPWorld.app'), app=join(mac,'Contents','MacOS');
  mkdirSync(app,{recursive:true});
  writeFileSync(join(app,'KOOPWorld'),'');
  assert.deepEqual(unrealClient({client:mac}),{exe:join(app,'KOOPWorld'),args:gameArgs});
  assert.throws(()=>unrealClient({editor,client}),/exactly/);
  assert.throws(()=>unrealClient({web:true,client}),/exactly/);
  assert.throws(()=>unrealClient({client:editor}),/Development/);
  assert.throws(()=>unrealClient({client:join(folder,'KOOPWorld-Linux-Shipping')}),/Development/);
  // The live picture never outruns the sixty states a second of the link. A Mac takes the
  // light hardware profile that prepare.py uses, and anyone may name one.
  assert.deepEqual(liveCommands(null,undefined,'linux'),['t.MaxFPS 60']);
  const light=liveCommands(null,undefined,'darwin');
  assert.equal(light[0],'t.MaxFPS 60');
  assert.ok(light.includes('r.AntiAliasingMethod 2') && light.includes('r.ScreenPercentage 100'));
  assert.deepEqual(liveCommands(null,'mini','win32'),light);
  for (const name of ['mini','full','realtime','cinematic']) {
    const preset=unrealClient({editor,graphics:name});
    const options=launchOptions(preset,small);
    assert.equal(options.filter(x=>x.startsWith('-ExecCmds=')).length,1);
    const commands=options.at(-1).slice(10).split(',');
    assert.deepEqual(commands,liveCommands(small,name));
    assert.equal(new Set(commands.map(c=>c.split(' ')[0])).size,commands.length);
    assert.ok(commands.includes('t.MaxFPS '+(name==='cinematic'?0:60)));
    assert.equal(options.includes('-KoopCinematic'),name==='cinematic');
    assert.equal(options.includes('-KoopRealtime'),name==='realtime');
    assert.throws(()=>unrealClient({web:true,graphics:name}),/graphics/);
  }
  assert.ok(liveCommands(null,'full','darwin').includes('sg.ShadowQuality 3'));
  assert.deepEqual(liveCommands({level:2},undefined,'linux').slice(1),
    ['r.KOOP.StreetLightDistance 200','r.KOOP.VehicleLightDistance 92','r.KOOP.CrowdRigCount 32','r.KOOP.Precipitation 16384']);
  assert.throws(()=>liveCommands(null,'cinema','linux'),/--graphics mini or full/);
  for (const command of light) assert.match(command,/^[A-Za-z][\w.]* -?\d+(?:\.\d+)?$/);
  // Real Node encoder to the same header-only C++ readers used in UE.
  const doc = new Document();
  const attr = doc.createAccessor().setBuffer(doc.createBuffer()).setType('VEC3')
    .setArray(new Float32Array([0,0,0,1,0,0,0,0,1]));
  const part = encodeMesh(doc.createNode(),doc.createPrimitive().setAttribute('POSITION',attr));
  const id = 'fleet/example';
  const guide = await actorReference(id,part);
  assert.deepEqual(decodeActor(part).min,[-100,0,0]);
  assert.deepEqual(decodeActor(part).max,[0,100,0]);
  const rule = {baseSha256:createHash('sha256').update(part).digest('hex'),license:'CC0-1.0',credit:'Fixture'};
  assert.equal((await checkArt(rule,part,guide)).credit,rule.credit);
  await assert.rejects(checkArt({ ...rule, baseSha256:'old' },part,guide));
  await assert.rejects(checkArt({ ...rule, license:'' },part,guide));
  await assert.rejects(actorReference('fleet/../secret',part));
  const shifted = Buffer.from(part);
  shifted.writeFloatLE(-1,16+4);
  await assert.rejects(checkArt(rule,part,await actorReference(id,shifted)),/pivot/);
  assert.equal(actorFile(folder,id,'detail'),null);
  assert.throws(() => actorFile(folder,'fleet/../../outside','detail'));
  const region = bundle(-1,0,[{ kind:'terrain',bytes:part }]);
  const kwf = join(folder,'Latest.kwf'), kwr = join(folder,'-1_0.kwr');
  writeFileSync(kwf,bytes);
  writeFileSync(kwr,region);
  assert.deepEqual(readFileSync(kwr),region);
  const cpp = fileURLToPath(new URL('../../../apps/unreal/BuildTools/world.cpp',import.meta.url));
  const exe = join(folder,process.platform === 'win32' ? 'world.exe' : 'world');
  const flags = process.env.KOOP_SANITIZE === '1' ? ['-fsanitize=address,undefined','-fno-omit-frame-pointer'] : [];
  compile(['-std=c++20','-O1','-Wall','-Wextra','-Werror',...flags,cpp,'-o',exe]);
  const output = execFileSync(exe,[kwf,kwr],{ encoding:'utf8' });
  assert.match(output,/tile -1,0 faces 1 traffic 1 people 1/);
  for (const [offset,bad] of [[212,0],[212,0x7fc00000],[212,0x40000000],
    [192,0x7fc00000],[196,0x7f800000],[200,0xbf800000],[204,1],
    [208,0x7fc00000],[208,0x3f000000],[frameSize+64,0x7fc00000],[frameSize+76,0x7fc00000],[frameSize+80,32]]) {
    const damaged = Buffer.from(sample);
    damaged.writeUInt32LE(bad,offset);
    writeFileSync(kwf,damaged);
    assert.throws(() => execFileSync(exe,[kwf,kwr]),{status:3});
  }
  writeFileSync(kwf,moving);
  const rotor = execFileSync(exe,[kwf,kwr],{encoding:'utf8'}).split('wheel ')[1].trim().split(',').map(Number);
  const q = new Quaternion().setFromEuler(new Euler(-2.3,.4,0,'YXZ'));
  const native = new Quaternion(...rotor);
  const axis = v => new Vector3(-v.z,v.x,v.y);
  const suit=makeSuit();
  for (const speed of [0,20,60,1000]) {
    const f = flying(new Vector3(0,0,speed));
    assert.equal(f.player.model,'sky_suit');
    f.frame=341;
    const payload = encodeFrame(f,1,10);
    writeFileSync(kwf,payload);
    const [w,l,r] = execFileSync(exe,[kwf,kwr],{encoding:'utf8'}).split('flight ')[1].split(',').map(Number);
    const k = Math.min(1,speed/60);
    setThrust(suit,k,f.frame/60);
    const [left,right]=suit.userData.flames;
    if (k<=.02) { assert.ok(!left.visible && !w && !l && !r); continue; }
    assert.ok(Math.abs(w-left.scale.x)<1e-5);
    assert.ok(Math.abs(l*.64-left.scale.y)<1e-5 && Math.abs(r*.64-right.scale.y)<1e-5,
      JSON.stringify({speed,w,l,r,expected:[left.scale.y/.64,right.scale.y/.64]}));
  }
  disposeSuit(suit);
  for (const basis of [[1,0,0],[0,1,0],[0,0,1]]) {
    const v = new Vector3(...basis), expected = axis(v.clone().applyQuaternion(q));
    assert.ok(axis(v).applyQuaternion(native).distanceTo(expected) < .00001);
  }
  const home = { ...frame, actors:[], player:{ ...frame.player, inside:true },
    room:{ serial:3, ambient:.55,lights:[[1,2,3,.1,.8,1,2,3]] } };
  assert.throws(() => encodeFrame({ ...home, room:null },1,3));
  assert.throws(() => encodeFrame({ ...home, room:{ ...home.room, ambient:NaN } },1,3));
  const payload = encodeFrame(home,1,3);
  assert.equal(payload.length,frameSize+48);
  writeFileSync(kwf,payload);
  writeFileSync(kwr,bundle(-1,0,[{ kind:'prop',bytes:part }]));
  assert.match(execFileSync(exe,[kwf,kwr],{ encoding:'utf8' }),/indoor 1 lamps 1/);
  for (const [offset,bad] of [[0,0],[4,-1],[8,0x7fc00000],[12,1],[44,0]]) {
    const damaged = Buffer.from(payload);
    damaged.writeUInt32LE(bad >>> 0,frameSize+offset);
    writeFileSync(kwf,damaged);
    assert.throws(() => execFileSync(exe,[kwf,kwr]),{ status:3 });
  }
} finally {
  rmSync(folder,{ recursive:true,force:true });
}
console.log('[PASS] Korea coordinates, local controls, privacy, streaming, binary frames and C++ map reader');
