import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { create } from '../../../public/npc/npc-sim.js';
import { sameLevel,censusTie,introductionTie } from '../../../public/npc/citizen-ties.js';
import { stepNeighborGreeting } from '../../../public/npc/core.js';
import { createStreetScenes } from '../../../public/npc/street-scenes.js';
import { peopleScenes } from '../../../public/npc/incident-people.js';
import { worldFrame } from './frame.mjs';
import { attachDetail,profile } from './detail.mjs';
import { installConversations } from './conversations.mjs';
import { cues } from './gesture-cues.mjs';

const capacity=readFileSync('public/data/citizens/capacity.bin');
const sim=create(capacity.buffer.slice(capacity.byteOffset,capacity.byteOffset+capacity.length),{econ:false});
const so=sim.so;
so.J=JSON.parse(readFileSync('public/data/npc/social.json'));
so.J.p.fam=2;
const actor=(seed,x,agent=123)=>({x,y:0,z:0,yaw:x?-Math.PI/2:Math.PI/2,hs:1,hs0:seed,
  _sj:1,spd:1.2,isCrowd:true,gaitMode:0,arch:'kr-office-m',
  npc:{uuid:'local-'+seed,displayName:'김'+seed,sim:{agent,replica:seed%2}}});
const game={worldFrames:1,st:{mode:'walk',pos:{x:0,y:0,z:3},yaw:0},keys:new Set(),
  manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},env:{sun:{h:12,alt:40,az:0}},
  camera:{position:{x:0,y:1,z:4},quaternion:{x:0,y:0,z:0,w:1},aspect:1,fov:65},
  npc:{active:[],crowd:[],visualPose:a=>[a.gaitMode,0,so.t%10000,0]}};
const actors=(...people)=>{
  game.npc.active=people;game.npc.crowd=[...people].reverse();
};
const view=()=>worldFrame(game);
function step(dt=.05,run=true) {
  if (run) sim.tick(game.npc.active,dt);else so.t+=dt;
  game.worldFrames++;
  return view();
}
function sample(n,run=false) {
  let frame;
  for (let i=0;i<n;i++) frame=step(.05,run);
  return frame;
}
const byIndex=(f,i)=>f.gestures?.find(g=>g[0]===i);
const hands=f=>(f.gestures||[]).filter(g=>g[4]>0).map(g=>g[0]);
const attach=async name=>{
  const url='http://127.0.0.1:5050/';
  // Match Playwright's serialization boundary, including origin checks.
  const page={addInitScript(fn,data) {
    const page={};
    const source=typeof fn==='function'?'('+fn+')(data)':fn.content;
    Function('window','location','data',source)(Object.assign(page,{top:page}),{origin:url.slice(0,-1)},structuredClone(data));
  }};
  await attachDetail(page,url,profile(name));
};
globalThis.__seoulsim=sim;
try {
  for (const budget of ['shared','mini']) {
    await attach(budget);
    assert.equal(globalThis.__koopConversations,undefined);
    assert.equal(view().gestures,undefined);
    delete globalThis.__koopDetail;
  }
  await attach('full');
  const a=actor(2,0),b=actor(3,1.5),c=actor(9,.75);
  c.npc.sim={...b.npc.sim};c.z=4;
  actors(a,b);
  assert.equal(step(.6).gestures,undefined,'no line yet');
  assert.equal(so.say.length,4);
  actors(a,b,c);step(.6);
  assert.equal(c.st.peer,a);
  const join=so.say.find(q=>q.a===c);
  assert.ok(join);
  for (const q of so.say) Object.defineProperty(q,'s',{get(){throw Error('read speech');}});
  c.x=c.st.x;c.z=c.st.z;
  for (const p of [a,b,c]) p.yaw=p.st.yaw;
  a.wv=0;
  const facesOnly=installConversations({budget:profile('full')});
  const seen=new Set();
  let third=false;
  for (let i=0;i<220;i++) {
    sim.tick([a,b,c],.05);game.worldFrames++;
    const before=structuredClone([a,b,c]),f=view();
    const cast=facesOnly(game.st.pos,undefined,game.worldFrames);
    const poses=[a,b,c].map((actor,j)=>{
      const row=[j,0,.5,0,so.t];
      cast.observe(actor,row);
      return row;
    });
    assert.equal(cast.finish(),undefined,'Electron keeps the stock gesture animation');
    assert.deepEqual([a,b,c],before,"view leaves the actors untouched");
    assert.deepEqual(f,view(),'reading twice in one frame');
    assert.equal(f.faces.length,3,'duplicate rosters');
    assert.ok(!JSON.stringify(f).includes('local-'));
    for (const [index,mode,side,t,w,brow,voice] of f.gestures??[]) {
      assert.ok([index,mode,side,t,w,brow,voice].every(Number.isFinite));
      if (voice>.04) seen.add(index);
      if (index===2 && voice>.05 && so.t>join.t0+.16) {
        assert.ok(f.faces[0][1]<0 && f.faces[1][1]>0,'both turn towards the arrival');
        assert.ok(poses[0][1]<0 && poses[1][1]>0,'both Electron listeners follow the third speaker');
        third=true;
      }
    }
  }
  assert.deepEqual(seen,new Set([0,1,2]));
  assert.ok(third);
  assert.equal(view().gestures,undefined);
  sim.tick([],1);
  const w=actor(14,0,88),v=actor(15,30,88);
  w._sj=v._sj=0;w.gaitMode=v.gaitMode=1;w.yaw=v.yaw=0;
  actors(w,v);step(.6);
  assert.equal(w._cp,v);
  v.y=0; // the pavement query after joining a companion
  step(14);
  assert.equal(so.say.length,2);
  const layer=globalThis.__koopDetail;
  Object.assign(layer.calendar,{sameLevel,censusTie,introductionTie});
  game.npc.talkingTo=w.npc.uuid;
  assert.equal(layer.company(w.npc.uuid,game),'fam','use the walking pair recorded by npc-sim');
  v.y=3;
  assert.equal(layer.company(w.npc.uuid,game),undefined,'reject a different floor');
  v.y=0;
  delete game.npc.talkingTo;
  let walk=sample(13,true);
  assert.deepEqual(hands(walk),[0]);
  assert.equal(byIndex(walk,0)[2],1,'outside hand');
  assert.ok(byIndex(walk,0)[4]<=.38 && walk.faces[1][1]<-.1);
  actors(v,w);walk=sample(38,true);
  assert.deepEqual(hands(walk),[0],'the reply survives reordering');
  assert.equal(byIndex(walk,0)[2],-1);
  actors(v);
  assert.equal(step().gestures,undefined,'the companion left');
  sim.tick([],.5);

  const p=actor(24,0,99),q=actor(25,1,99);
  p.talkT=q.talkT=5;p.w=q;q.w=p;p.say=true;
  actors(p,q);
  assert.deepEqual(hands(sample(12)),[0]);
  p.carry={w:.1,rigid:true};
  assert.equal(byIndex(sample(5),0)[2],-1,'a briefcase leaves the left hand free');
  p.sbg=3;
  assert.deepEqual(hands(step(.05,false)),[],'both hands occupied');
  delete p.carry;
  assert.equal(byIndex(sample(5),0)[2],1,'the shopping bag stays in the left hand');
  delete p.sbg;
  for (const flag of ['hih','carry','sbg','soloCanopy','passGrip','strl','hH','task']) {
    p[flag]=true;assert.ok(!hands(step(.05,false)).length,flag);delete p[flag];
  }
  for (const flag of ['xg','_crossWalk','shv','ab','sit','kdT','wsPh','re','hl','specT','dgT','fell','_escort']) {
    p[flag]=true;
    assert.equal(step(.05,false).gestures,undefined,flag);
    delete p[flag];sample(12);
  }
  q.y=3;assert.equal(step(.05,false).gestures,undefined,'another deck');q.y=0;
  assert.deepEqual(hands(sample(10)),[0]);
  game.npc.life={n:p.npc};assert.equal(step(.05,false).gestures,undefined,'controlled body');
  delete game.npc.life;
  game.home={active:true};assert.equal(step(.05,false).gestures,undefined);delete game.home;
  step(.05,false);
  assert.deepEqual(hands(sample(10)),[0]);
  p.npc={...p.npc,uuid:'different'};
  assert.equal(step(.05,false).gestures,undefined,'pooled actor, no old gesture');
  game.st.mode='fly';assert.equal(view().gestures,undefined);game.st.mode='walk';
  so.t=0;assert.equal(step(.05,false).gestures,undefined,'time reversal');

  const one=actor(44,0),two=actor(45,1);
  one.gu=two.gu='district';actors(one,two);
  assert.equal(stepNeighborGreeting([one,two],1,.05),1);
  const bow=sample(6);
  assert.ok(byIndex(bow,0)[5]>byIndex(bow,1)[5],'greeting and response are offset');
  assert.deepEqual(hands(bow),[],'no extra wave over an authored bow');
  stepNeighborGreeting([one,two],3,2);
  assert.equal(sample(20).gestures,undefined);

  for (const kind of ['ask','quarrel','friend']) {
    const scenes=createStreetScenes({ok:()=>true,wall:()=>false,rand:()=>kind==='friend' ? .55 : .21});
    const roster=[actor(50,-3),actor(51,3)];
    if (kind==='friend') roster[0].carry={w:.1};
    for (const a of roster) {
      Object.assign(a,{z:8,ws:0,_cid:'cr:'+a.hs0,gaitMode:1});
      a.npc.age=26;
    }
    actors(...roster);
    const advance=()=>{
      scenes.step(so.t,.05,roster,0,0,18);
      for (const a of roster) if (a.st) Object.assign(a,{x:a.st.x,z:a.st.z,yaw:a.st.yaw,gaitMode:0});
      return step(.05,false);
    };
    advance();assert.ok(scenes.start(kind),kind);
    const moves=new Set();
    let nod=false,contact=false;
    for (let i=0;i<700 && scenes.live.length;i++) {
      const f=advance();
      for (const [,n] of f.gestures??[]) if (n) moves.add(n);
      if (kind==='friend') {
        assert.ok((f.gestures??[]).filter(g=>g[6]>.01).length<=1,'one speaker at a time');
        if (byIndex(f,0)?.[1]===cues.high_five[0]) {
          const x=byIndex(f,0),y=byIndex(f,1);
          assert.deepEqual([x[7],x[2],y[7],y[2]],[1,-1,0,1]);
          if (x[4]>.95 && y[4]>.95) contact=true;
        }
      }
      if (f.faces.some(face=>face[2]>.6)) nod=true;
      if (kind==='quarrel') assert.ok(f.faces.every(face=>face[3]<=0),'no smiling at an argument');
    }
    assert.ok(!scenes.live.length);
    if (kind==='friend') assert.ok(contact && moves.has(cues.wave_small[0]),'paired greeting and smaller farewell');
    else assert.ok(nod,kind+' includes a nod or bow');
    assert.ok(moves.has(cues[kind==='ask'?'point':kind==='quarrel'?'talk_both':'wave'][0]),kind);
    assert.equal(sample(22).gestures,undefined,'let go after a scene');
  }
  // The street director, including the person who stops to help, belongs
  // to the game. Exercise the same cast and timed actions as a live scene.
  for (const kind of ['elder','child']) {
    const scenes=createStreetScenes({ok:()=>true,wall:()=>false,rand:()=>.24});
    scenes.install(peopleScenes);
    const roster=[actor(63,-3),actor(64,3)];
    roster[0].npc.age=kind==='elder'?78:8;
    roster[1].npc.age=35;
    for (const a of roster) Object.assign(a,{z:7,ws:0,_cid:'cr:'+a.hs0,gaitMode:1});
    actors(...roster);
    scenes.step(so.t,.05,roster,0,0,18);
    assert.ok(scenes.start(kind),kind);
    let worried=false,help=false;
    for (let i=0;i<370 && scenes.live.length;i++) {
      scenes.step(so.t,.05,roster,0,0,18);
      for (const a of roster) if (a.st) Object.assign(a,{x:a.st.x,z:a.st.z,yaw:a.st.yaw,gaitMode:0});
      const frame=step(.05,false);
      assert.ok(frame.faces.every(face=>face[3]<=0),'no friendly reaction during a search');
      const move=byIndex(frame,0);
      if (move?.[1]===cues[kind==='elder'?'think':'tears'][0] && move[4]>.6) worried=true;
      if (frame.faces[1][2]>.62) help=true;
      if (worried && help) break;
    }
    assert.ok(worried && help,kind+' with a helper');
    scenes.leave(roster[0]);
    assert.equal(sample(12).gestures,undefined);
  }
  const guests=Array.from({length:30},(_,i)=>actor(100+i,i%2));
  for (let i=0;i<guests.length;i+=2) {
    const [x,y]=guests.slice(i,i+2);
    x.z=y.z=i/4;x.w=y;y.w=x;x.talkT=y.talkT=5;x.say=true;
  }
  actors(...guests);
  assert.equal(sample(14).gestures.length,6);
  delete globalThis.__koopDetail;delete globalThis.__koopConversations;
  await attach('ultra');
  assert.equal(sample(14).gestures.length,12);
  game.st.pos.x=30;assert.equal(step(.05,false).gestures,undefined,'out of range');
  console.log('[PASS] PC conversation turns, third speaker, walking companions, interruptions and distance budgets');
} finally {
  delete globalThis.__koopDetail;delete globalThis.__koopConversations;
  delete globalThis.__seoulsim;delete globalThis.__koopLocalActors;sim.dispose();
}
