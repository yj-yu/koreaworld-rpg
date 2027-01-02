// A deliberately late source module must not consume the camera's five
// simulated seconds. Run in a disposable process without a renderer.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { PerspectiveCamera } from 'three';
import { openMotion } from '../public/avatar/motion-clips.js';
import { standClip,timing } from '../public/npc/motion-pick.js';
import { STY,STYLES } from '../public/npc/walk-style.js';
import { origin } from '../tools/pc/world/player.mjs';
import { openPhysics } from '../tools/pc/world/physics.mjs';
import { streetCrowd } from '../tools/pc/world/city.mjs';
import { streetWalk } from '../tools/pc/world/walk-clips.mjs';
import { prepareSurveyCitizens } from '../tools/pc/world/survey-live.mjs';

// Freeze the walking-phase input just as the source does at a stop.
// Idle time must keep playing even across camera probes and slot changes.
{
  const bank=openMotion(readFileSync(new URL('../public/avatar-assets/motion.bin',import.meta.url)));
  const seen=[],load=streetCrowd(seen),w=(await load()).createWalkers();
  const lens=new PerspectiveCamera(65,16/9,.08,20000),reverse=lens.clone();
  reverse.rotateY(Math.PI);
  const a=w.person(0,821,'kr-office-m'),b=w.person(0,812,'kr-office-m');
  const samples=new Set();
  let time=0;
  function draw(dt,mode,style=STY.plain,waiting=false,held=false) {
    time+=dt;
    w.begin(dt,lens);
    const view={seen:true,waiting,held,turn:.17,tipsy:false};
    w.add(a,1,2,-10,.5,.63,mode,style,1,view);
    view.seen=false;
    w.add(b,2,2,10,.7,.63,mode,style,1,view);
    view.held=!held;view.waiting=!waiting;
    w.end();
    assert.deepEqual(seen,[a]);
    assert.deepEqual(load.project(reverse),[b]);
    const phase=b.idlePhase;
    assert.deepEqual(load.project(reverse),[b]);
    assert.equal(b.idlePhase,phase);
    assert.deepEqual([a.x,a.y,a.z,a.yaw,a.p],[1,2,-10,.5,.63]);
    assert.deepEqual([b.x,b.y,b.z,b.yaw,b.p],[2,2,10,.7,.63]);
    if (mode>0) return;
    for (const actor of [a,b]) {
      const {tempo,phase:offset}=timing(actor.seed);
      const slot=Math.floor(time/14+offset);
      const name=mode===-1?'standScreen':standClip(held?'plain':STYLES[style][0],{seed:actor.seed,slot,waiting});
      const p=time*tempo/bank.clips.get(name).T+offset;
      assert.equal(actor.still,name);
      assert.equal(actor.gaitMode,name==='standScreen' && !held?-1:0);
      assert.ok(Math.abs(actor.idlePhase-(p-Math.floor(p)))<1e-10);
      assert.equal(streetWalk(actor,true),undefined);
      samples.add(name);
    }
  }
  draw(.2,1);
  draw(.03,-1);
  assert.deepEqual([a.fadeMode,a.fadePhase,a.fadeWeight],[1,.63,1]);
  draw(.15,-1);
  assert.ok(Math.abs(a.fadeWeight-.5)<1e-8);
  draw(.16,0,STY.screen);
  assert.equal(a.fadeMode,null);
  assert.notEqual(a.idlePhase,b.idlePhase);
  draw(.02,0,STY.screen,true,true);
  assert.equal(a.gaitMode,0);
  assert.equal(a.fadeMode,-1);
  for (let i=0;i<480;i++) draw(.1,0,i%STYLES.length,!!(i&1));
  assert.ok(samples.size>=6);
  w.hide();
  draw(3,1);
  assert.equal(a.fadeMode,null);
  assert.equal(a.idlePhase,.63);
  w.dispose();
}

// A 180 degree survey turn must retire the old view, admit the opposite
// pavement and keep the elbow at the frame edge. The manager reuses HOW.
{
  const visible=[],load=streetCrowd(visible),{createWalkers}=await load(),w=createWalkers();
  const camera=new PerspectiveCamera(65,16/9,.08,20000);
  const other=camera.clone();
  other.rotateY(Math.PI);
  const person=seed=>({seed,arch:'kr-office-m',m:{age:32,female:false}});
  const first=person(1),behind=person(2),edge=person(3),dark=person(4),outside=person(5);
  const source={seen:true,turn:.3,tipsy:false};
  const draw=()=>{
    w.begin(1/60,camera);
    source.seen=true;
    w.add(first,0,0,-10,.2,.13,1,0,1,source);
    source.seen=false;
    w.add(behind,0,0,10,.7,.63,1,1,1,source);
    w.add(edge,12.5,0,10,.9,.37,2,0,1,source);
    w.add(dark,0,0,11,.9,.5,1,0,0,source);
    w.add(outside,16,0,10,.9,.5,1,0,1,source);
    w.end();
  };
  draw();
  assert.deepEqual(visible,[first]);
  assert.equal(behind.x,undefined);
  draw();
  assert.equal(load.project(camera),visible);
  assert.equal(behind.x,undefined);
  draw();
  source.turn=-.4;
  const selected=load.project(other);
  assert.deepEqual(selected,[behind,edge]);
  assert.equal(selected[0],behind);
  assert.deepEqual([behind.x,behind.z,behind.yaw,behind.p,behind.gaitMode,behind.hdY],[0,10,.7,.63,1,.3]);
  assert.ok(streetWalk(behind,true)?.id>0);
  assert.deepEqual(visible,[first]);
  assert.equal(visible[0],first);
  assert.equal(dark.x,undefined);
  assert.equal(outside.x,undefined);
  assert.equal(load.project(camera),visible);
  assert.deepEqual(load.project(other),[behind,edge]);
  draw();
  assert.equal(selected.length,0);
  w.hide();
  assert.deepEqual(load.project(other),[]);
  w.dispose();
}

let release;
globalThis.__inspectionBarrier=new Promise(ok=>{release=ok;});
const hook=registerHooks({load(url,ctx,next) {
  const data=next(url,ctx);
  if (!url.endsWith('/public/npc/ambient-crowd.js')) return data;
  return {...data,source:'await globalThis.__inspectionBarrier;\n'+data.source};
}});
const utc=Date.parse('2026-09-12T14:00:00+09:00');
const play=await openPhysics({...origin({place:'sejong'}),utcMs:utc-5000,weather:'clear',city:true,quality:'ultra'});
try {
  const game=globalThis.__game,first=game.worldFrames,start=play.st.pos.clone();
  const pending=prepareSurveyCitizens(play);
  for (let i=0;i<10;i++) await nextTurn();
  assert.equal(game.worldFrames,first);
  release();
  await pending;
  assert.equal(game.worldFrames,first+30);
  for (let i=1;i<10;i++) {
    await nextTurn();
    await play.step(30);
  }
  const frame=play.frame(),stats=game.npc.ambient?.stats();
  assert.equal(game.worldFrames,first+300);
  assert.ok(Math.abs(frame.sky.utcMs-utc)<1);
  assert.deepEqual([play.st.pos.x,play.st.pos.z],[start.x,start.z]);
  // This specific street has a non-zero capacity tile, unlike an empty
  // inspection location where the original manager must still draw none.
  assert.ok(stats?.want>0 && stats.n>0 && game.streetCrowd.length>0);
  assert.equal(game.streetCrowd.length,stats.visible);
  assert.deepEqual(play.residents.streetView(game.camera),game.streetCrowd);
  assert.ok(frame.walks?.length>0);
  // Ordinary play may turn completely between two writes. The first
  // emitted frame must already contain the opposite view. Returning to
  // the same lens cannot reshuffle actor IDs or advance a single phase.
  const {sim}=game.npc.ambient;
  const state=()=>['seed','ch','x','y','z','yaw','ph','gait','d','lat','mate','hd'].map(k=>sim[k].slice());
  const before=state(),original=game.streetCrowd.slice();
  play.look(Math.PI/.004,0);
  const reverse=play.frame(),visible=new Set(play.residents.streetView(game.camera));
  const ids=new Set(reverse.actors.map(row=>row[0]));
  const id=a=>globalThis.__koopLocalActors.ids.get(a);
  assert.ok([...visible].some(a=>!original.includes(a)));
  for (const a of visible) assert.ok(ids.has(id(a)));
  for (const a of original) assert.equal(ids.has(id(a)),visible.has(a));
  assert.deepEqual(play.frame({probe:true}).actors,frame.actors);
  assert.deepEqual(game.streetCrowd,original);
  play.look(-Math.PI/.004,0);
  const again=play.frame();
  for (const key of ['actors','gait','faces','walks']) assert.deepEqual(again[key],frame[key]);
  assert.deepEqual(state(),before);
  assert.equal(game.worldFrames,first+300);
  console.log('[PASS] Deferred Sejong census,',stats.want,'source pedestrians,',stats.visible,'in view');
} finally {
  release();
  play.close();
  hook.deregister();
  delete globalThis.__inspectionBarrier;
}
