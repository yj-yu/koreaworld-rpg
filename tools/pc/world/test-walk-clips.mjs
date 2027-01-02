// Compare source walking choices and the Unreal reader, including legacy
// KWF4 and a moving resident being fitted off the simulation thread.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STYLES,STY } from '../../../public/npc/walk-style.js';
import { WALK,walkClip } from '../../../public/npc/motion-pick.js';
import { pickClip,seedOf } from '../../../public/people/actor.js';
import { recordings,streetWalk,walkBlock } from './walk-clips.mjs';
import { streetCrowd } from './city.mjs';
import { worldFrame } from './frame.mjs';
import { closeups } from './nearby.mjs';
import { capabilitiesExt,extensionShift,crowdTables,frameWriter,gaitBlock,withLayers } from './layers.mjs';
import { encodeFrame } from './protocol.mjs';

assert.deepEqual(new Set(recordings),new Set([...Object.values(WALK).flat(),'narrow','tipsy']));
const visible=[],source=(await streetCrowd(visible)()).createWalkers({
  look:()=>({lk:[0x442211,0x131211,0x111122],c:0x112244,hs:.98,wf:1.02})
});
const names=new Set();
for (let id=0;id<STYLES.length;id++) for (let seed=1;seed<=128;seed++) {
  const arch=seed%2?'kr-office-f':'kr-office-m',a=source.person(0,seed,arch);
  source.begin(.3);
  source.add(a,3,2,-4,.34,.81,1,id,1,{seen:true,tipsy:seed===1});
  const ref=walkClip(STYLES[id][0],{seed,female:a.m.female,tipsy:seed===1});
  assert.equal(recordings[streetWalk(a,true).id-1],ref);
  names.add(ref);
}
assert.equal(names.size,recordings.length);
const anon=source.person(0,151,'kr-child-boy');
const play=(style,dt)=>{
  source.begin(dt);
  source.add(anon,8,2,-4,-.54,.98,1,style,1,{seen:true});
  return streetWalk(anon,true);
};
assert.equal(recordings[play(STY.plain,.01).id-1],'kid');
assert.equal(play(STY.screen,.01).weight,1);
assert.ok(Math.abs(play(STY.screen,.15).weight-.5)<1e-8);
assert.equal(play(STY.screen,.16).weight,0);
const resident={arch:'kr-office-f',x:1,y:24,z:0,yaw:0,spd:.6,hs:.92,p:.225,ws:STY.behind,
  wsP:STY.reserved,wsB:.42,avatar:{body:'f'},gaitMode:1,fadeMode:-2,fadePhase:.625,fadeWeight:.375,
  npc:{uuid:'local-fixture',age:37}};
const saved=structuredClone(resident),reference=pickClip(.6,resident,
  {seed:seedOf(resident.npc.uuid),female:true,age:37});
assert.equal(recordings[streetWalk(resident,false).id-1],reference);
for (const gated of [{ab:true},{sit:true},{gaitMode:-1},{gaitMode:0},{gaitMode:2},{carry:{}},{ws:undefined}])
  assert.equal(streetWalk({...resident,...gated},false),undefined);
const peer={...resident,arch:'kr-worker',gaitMode:2,p:.8,fadeWeight:0};
const game={manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},worldFrames:52,keys:new Set(),
  st:{mode:'walk',pos:{x:9,y:2,z:0},yaw:.9},env:{sun:{h:12,alt:30,az:180}},
  camera:{position:{x:9,y:3,z:2},quaternion:{x:0,y:0,z:0,w:1},aspect:16/9,fov:61},
  npc:{active:[resident],crowd:[resident,peer]},streetCrowd:visible};
const older=worldFrame(game),frame=worldFrame({...game,streetWalk});
const {walks,...same}=frame;
assert.deepEqual(same,older);
assert.deepEqual(resident,saved);
assert.deepEqual(walks.map(a=>a[0]),[0,2]);
assert.ok(!JSON.stringify(frame).includes('local-fixture'));
const dir=mkdtempSync(join(tmpdir(),'koop-walks-'));
const save=(name,bytes)=>writeFileSync(join(dir,name),bytes);
try {
  const session=81,tables=await crowdTables(session);
  assert.equal(tables.walks.length,16+tables.faces.length*(36+recordings.length*16*20*24));
  const base=encodeFrame(frame,session,7),gait=gaitBlock(frame),data=walkBlock(frame);
  const old=withLayers(base,{GAI1:gait}),fresh=withLayers(base,{GAI1:gait,WLK1:data});
  assert.deepEqual(base,encodeFrame(older,session,7));
  assert.equal(data.length,16);
  assert.equal(walkBlock({...frame,player:{inside:true}}),undefined);
  assert.equal(walkBlock(older),undefined);
  const bad=row=>assert.throws(()=>walkBlock({...frame,walks:[row]}),/Invalid/);
  for (const row of [[1,1,0,0],[0,25,0,0],[0,1,1,.5],[0,1,0,.5],[0,1,0,NaN]]) bad(row);
  for (const [mask,expected] of [[0,base],[1,old],[capabilitiesExt.walks,base],[1|capabilitiesExt.walks,fresh]]) {
    const link=frameWriter(dir,session);
    const ack=Buffer.alloc(12);
    ack.write('KXA1');ack.writeUInt32LE(session,4);ack.writeUInt32LE(mask&1,8);
    const second=Buffer.from(ack);
    second.write('KXB1');
    second.writeUInt32LE((mask&capabilitiesExt.walks)<<extensionShift,8);
    save('Features2.kxl',second);
    save('Features.kxl',ack);
    await link.prepare(tables);
    assert.deepEqual(link.write(frame,7),expected);
    assert.deepEqual(link.write(older,7),(mask&1)?old:base);
  }
  const absent=frameWriter(dir,session);
  await absent.prepare({...tables,walks:undefined});
  assert.deepEqual(absent.write(frame,7),old);
  save('modern.kwf',fresh);save('legacy.kwf',old);
  save('reverse.kwf',withLayers(base,{WLK1:data,GAI1:gait}));
  save('orphan.kwf',withLayers(base,{WLK1:data}));
  const take=[],slot=closeups(dir,session,'full',()=>({
    follow(b,s,l,{walk}){take.push(walk);},set(){},async close(){},get ready(){return take.length;}
  }));
  const fit=async(t,f)=>slot.advance({...frame,walks:f,candidates:[[0,1,6]]},t,()=>({base:{},look:{}}),true,{walks:true});
  await fit(0,walks);await fit(230,walks);await fit(350,[]);await fit(600,walks);
  assert.deepEqual(take,[walks[0][1]]);
  await fit(700,[[0,8]]);await fit(950,[[0,8]]);
  assert.deepEqual(take,[walks[0][1],8]);
  await slot.close();
  // Keep a confirmed visitor through a brief crossing. Hold the same
  // outfit while only the gait changes. Retire it on a real handoff.
  let busy=false,ready=0,requested=0;
  const display=closeups(dir,session,'full',()=>({
    follow(base){busy=true;ready=0;requested=base.token;},set(){busy=false;ready=0;},
    get ready(){return ready;},get busy(){return busy;},async close(){}
  }));
  const offer=async(t,d,clip=5,id=13)=>{
    const f={player:frame.player,actors:[[id],[14]],walks:[[0,clip,0,0]],candidates:[[0,1,7],[1,2,d]]};
    await display.advance(f,t,token=>({base:{token}}),true,{compact:true,walks:true});
    return f.near;
  };
  await offer(0,12);await offer(240,12);
  assert.equal(requested,1);
  assert.equal(await offer(290,4),undefined);
  assert.ok(busy);
  busy=false;ready=1;
  assert.deepEqual(await offer(720,4),[[0,0,1,13]]);
  await offer(800,4,12);
  assert.deepEqual(await offer(1100,4,12),[[0,0,1,13]]);
  assert.ok(busy);
  assert.equal(await offer(1200,4,12,37),undefined);
  busy=false;ready=2;
  assert.deepEqual(await offer(1700,4,12),[[0,0,2,13]]);
  assert.equal(await offer(1750,2,12),undefined);
  assert.equal(ready,0);
  await offer(2000,2,12);
  assert.equal(requested,2);
  await display.close();
  const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/walks.cpp',import.meta.url));
  const flags=process.argv.includes('--sanitize')
    ? ['-O1','-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all'] : ['-O3'];
  const bin=join(dir,'walks');
  execFileSync(process.env.CXX||'c++',['-std=c++17','-Wall','-Wextra','-Wshadow','-Werror',...flags,cpp,'-o',bin],{stdio:'inherit'});
  execFileSync(bin,[],{cwd:dir,stdio:'inherit'});
  console.log('[PASS]',names.size,'source clips and stable pedestrian identity,',tables.walks.length,'bytes');
} finally {
  rmSync(dir,{recursive:true,force:true});
}
