import { idleCue,stepGait } from '../../../public/npc/gait.js';
import { lookFor } from '../../../public/npc/citizen-avatar.js';
import { createSharedMeals } from '../../../public/npc/shared-meal.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { create } from '../../../public/npc/npc-sim.js';
import { stepNeighborGreeting } from '../../../public/npc/core.js';
import { createStreetScenes } from '../../../public/npc/street-scenes.js';
import { peopleScenes } from '../../../public/npc/incident-people.js';
import { worldFrame } from './frame.mjs';
import { attachDetail,profile } from './detail.mjs';
import { STY } from '../../../public/npc/walk-style.js';
import { cues } from './conversations.mjs';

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
// Use the same look as the pedestrian renderer. A cane has no width.
function shopper(i,x=i) {
  const arch=['kr-office-m','kr-office-f','kr-youth-f','kr-senior-f','kr-senior-m'][i%5];
  const a=actor(270+i,x);
  a.npc.age=i%5>=3?76:31;
  a.npc.sex=arch.endsWith('-m')?'남자':'여자';
  for (let seed=1;seed<128;seed++) {
    const {carry}=lookFor(a.npc,arch,seed,1.7);
    if (carry) return Object.assign(a,{arch,carry,gaitMode:1,p:.2});
  }
  assert.fail(arch);
}
const attach=async name=>{
  const url='http://127.0.0.1:5050/';
  // Match Playwright's serialization boundary, including origin checks.
  const page={addInitScript(fn,data) {
    const page={};
    Function('window','location','data','('+fn+')(data)')(Object.assign(page,{top:page}),{origin:url.slice(0,-1)},structuredClone(data));
  }};
  await attachDetail(page,url,profile(name));
};
globalThis.__seoulsim=sim;
try {
  for (const budget of ['shared','mini']) {
    await attach(budget);
    actors(shopper(0));
    assert.equal(view().bags,undefined);
    assert.equal(globalThis.__koopConversations,undefined);
    assert.equal(view().gestures,undefined);
    delete globalThis.__koopDetail;
  }
  await attach('full');
  {
    const [walk,shop,tote,senior,cane]=Array.from({length:5},(_,i)=>shopper(i));
    actors(walk,shop,tote,senior,cane);
    const take=()=>step(.04,false);
    const first=take();
    assert.deepEqual(first.bags,[[0,1],[1,2]]);
    assert.deepEqual(first,view());
    // Keep the selection through a small wobble near the cutoff.
    tote.x=.9;
    assert.deepEqual(take().bags,first.bags);
    tote.x=2;
    const current=walk.npc;
    for (const key of ['trl','strl','hH','hih','hihK','act','sit','smk','_dog','shv','fell','re','ab']) {
      walk[key]=true;
      assert.ok(!take().bags?.some(([,kind])=>kind===1),key);
      delete walk[key];
    }
    Object.assign(walk,{ws:STY.call,wsPh:true,w:true});
    shop.sbg=4;
    const dual=take();
    assert.equal(byIndex(dual,0)[2],-1);
    assert.equal(byIndex(dual,1)[1],cues.cup[0]);
    assert.deepEqual(dual.bags,[[0,1],[1,2],[2,3],[3,4]]);
    assert.ok(!byIndex(dual,4),'never draw a cane as a bag');
    delete walk.wsPh;delete walk.w;walk.ws=0;
    actors(walk,cane);
    walk.gaitMode=2;
    assert.equal(take().bags,undefined);
    walk.gaitMode=1;walk.fadeMode=2;walk.fadeWeight=.4;
    assert.equal(take().bags,undefined);
    walk.fadeMode=0;
    assert.deepEqual(take().bags,[[0,1]]);
    walk.x=8;
    assert.equal(take().bags,undefined);
    walk.x=1;walk.npc={...current,uuid:'new'};walk.carry=tote.carry;
    assert.deepEqual(take().bags,[[0,3]]);
    // Occupied right hand. Keep its load through the visible fold,
    // lowering the bare arm and reaching for the next opening.
    walk.yaw=0;
    walk.soloCanopy={x:walk.x+.22,y:2,z:.35,solo:true};
    for (const phase of [0,.15,.66,1.22,1.28,1.41]) {
      walk.coverPhase=phase;
      const f=take();
      assert.equal(byIndex(f,0)?.[1],cues.umbrella[0]);
      assert.deepEqual(f.bags,[[0,3]],'bag lost during umbrella fold at '+phase);
    }
    delete walk.soloCanopy;
    walk.coverPhase=1.83;
    walk.liftGrip={x:walk.x+.22,y:2,z:.35,weight:.42};
    assert.deepEqual(take().bags,[[0,3]]);
    delete walk.liftGrip;delete walk.coverPhase;
    // A phone check can remain pending for several seconds. This intent
    // can last throughout another idle cue, including a sleeve tug.
    walk.ph=1;walk.gaitMode=0;
    for (const cue of ['none','sleeve']) {
      walk.gesture=cue;
      assert.deepEqual(take().bags,[[0,3]],'keep the bag while deciding to check a phone');
    }
    delete walk.ph;delete walk.gesture;
    delete walk.carry;
    assert.equal(take().bags,undefined);
  }
  // The conversation ended. The two people still have 14 seconds
  // at the same place. No seller or ordinary speaking turn is needed.
  {
    const a=actor(250,0),b=actor(251,1),meal=createSharedMeals();
    actors(a,b);
    a.hdY=.24;b.hdY=-.32;
    let done=0;
    assert.ok(meal.start(a,b,()=>done++));
    const eating=(actor,dt)=>{
      actor.snack=actor.st.sharedMeal.bite(true);
      actor.wt-=dt;
    };
    const count=[0,0],yes=[false,false];
    let listening=0,looks=0;
    for (let i=0;i<280;i++) {
      eating(a,.05);eating(b,.05);
      const f=step(.05,false);
      for (const [j,diner] of [a,b].entries()) {
        const offer=byIndex(f,j);
        if (!i) continue;
        assert.equal(offer?.[1],cues.snack[0],'meal after a street conversation');
        assert.equal(offer[2],1);
        assert.equal(offer[3],diner.st.sharedMeal.foodTime%cues.snack[1]);
        if (offer[6] && !yes[j]) count[j]++;
        yes[j]=!!offer[6];
        if (offer[5] && !offer[6]) {
          listening++;
          if (Math.abs(f.faces[j][1])<.19) looks++;
        }
        if (offer[6]>.15) assert.ok(Math.abs(f.faces[j][1])<.04);
      }
      assert.ok(!yes.every(Boolean),'give the other person time to eat');
      if (i===40) {
        const covered=game.npc.visualPose;
        game.npc.visualPose=()=>[0,0,so.t,1];
        const hidden=view();
        for (const j of [0,1]) {
          const g=byIndex(hidden,j);
          assert.ok(g && !g[3] && !g[5] && !g[6],'do not bite or follow a masked companion');
        }
        game.npc.visualPose=covered;
        actors(b);
        assert.equal(byIndex(view(),0)[5],0,'no offscreen acknowledgement');
        actors(b,a);
        assert.deepEqual(view().gestures.map(g=>g.slice(1)),f.gestures.slice().reverse().map(g=>g.slice(1)));
        actors(a,b);
      }
      if (i===20) {
        a.carry={};
        assert.equal(byIndex(step(.01,false),0)?.[2],-1);
        a.sbg=1;
        assert.equal(byIndex(step(.01,false),0),undefined);
        delete a.sbg;delete a.carry;
      }
      meal.tick([a,b],.05,()=>true);
    }
    assert.deepEqual(count,[3,3]);
    assert.ok(listening>0 && looks>0);
    assert.equal(done,1);
    assert.equal(step(.05,false).gestures,undefined);
    assert.ok(meal.start(a,b));
    eating(a,.05);eating(b,.05);
    meal.tick([a,b],.4,()=>true);
    eating(a,.05);eating(b,.05);
    assert.ok(byIndex(step(.05,false),0));
    const occupant=a.npc;
    a.npc=actor(252,0).npc;
    assert.equal(byIndex(step(.05,false),0),undefined,'no borrowed meal on a new occupant');
    a.npc=occupant;
    meal.clear();
    const crowd=Array.from({length:8},(_,j)=>actor(260+j,j));
    actors(...crowd);
    for (let j=0;j<crowd.length;j+=2) assert.ok(meal.start(crowd[j],crowd[j+1]));
    for (const c of crowd) eating(c,.05);
    meal.tick(crowd,.25,()=>true);
    for (const c of crowd) eating(c,.05);
    assert.deepEqual(view().gestures.map(g=>g[0]),[0,1,2,3,4,5]);
    meal.clear();
  }

  // The standing screen animation starts only after idleCue grants a
  // long enough pause. The previous hand belongs to the same person.
  {
    const a=actor(240,0);
    actors(a);
    Object.assign(a,{ph:1,gesture:'none',wt:8,restSeed:2,idlePhase:.21});
    const show=()=>byIndex(step(.05,false),0);
    assert.equal(show(),undefined,'no phone for a possible future pause');
    a.gesture=idleCue(a,.05,false,false,12,22);
    assert.equal(a.gesture,'phone');
    stepGait(a,0,.05,false,-1);
    assert.equal(show(),undefined,'wait for client features');
    game.residentBody={street:{begin(){},consider(){},screen:false}};
    assert.equal(show(),undefined,'an older phone reader cannot fit this pose');
    game.residentBody.street.screen=true;
    let weight=0;
    for (let i=0;i<12;i++) {
      if (i) a.gesture=idleCue(a,.05,false,false,12,22);
      stepGait(a,0,.05,false,-1);
      const g=show();
      assert.equal(g[1],cues.phone[0]);
      assert.equal(g[2],-1);
      assert.ok(g[4]>=weight && g[4]-weight<.2);
      weight=g[4];
    }
    assert.equal(weight,1);
    for (const [k,v] of Object.entries({ab:true,sit:true,task:true,sbg:1,act:{name:'wave'},
          wv:1,st:{scene:'chat'},re:{hot:true},snack:true,hH:true,wt:0,gesture:'none'})) {
      const save=a[k];
      a[k]=v;
      if (k==='sbg') a.carry={};
      assert.notEqual(show()?.[1],cues.phone[0],k);
      a[k]=save;
      a.carry=undefined;
    }
    // Keep a bag on the other hand when standing or putting the device away.
    a.carry=shopper(0).carry;
    const up=sample(5,false);
    assert.equal(byIndex(up,0)[2],-1);
    assert.deepEqual(up.bags,[[0,1]]);
    a.gesture='none';
    stepGait(a,.06,.05,true);
    const f=step(.05,false);
    assert.ok(byIndex(f,0)[4]>0 && byIndex(f,0)[4]<byIndex(up,0)[4]);
    assert.deepEqual(f.bags,up.bags);
    a.npc=actor(260,0).npc;
    assert.notEqual(show()?.[1],cues.phone[0],'no inherited phone on release');
    assert.equal(view().bags,undefined);
    const b=actor(250,1);
    actors(b);
    Object.assign(b,{ph:1,gesture:'none',wt:7,restSeed:2,idlePhase:.3});
    let last=0,peak=0;
    for (let i=0;i<6*60;i++) {
      b.wt-=1/60;
      b.gesture=idleCue(b,1/60,false,false,12,22);
      stepGait(b,0,1/60,false,b.gesture==='phone'?-1:0);
      const current=byIndex(step(1/60,false),0);
      assert.ok(b.gesture!=='phone' || current?.[1]===cues.phone[0]);
      const w=current?.[4]||0;
      assert.ok(Math.abs(w-last)<.075,'raising and lowering the phone');
      last=w;
      peak=Math.max(peak,w);
    }
    assert.equal(peak,1);
    assert.equal(last,0);
  }

  // Leave halfway through the change from ear to screen. The phone
  // must keep travelling on the same hand after the short gait fade.
  for (const stop of [2,5,12]) {
    const a=actor(253+stop,0);
    actors(a);
    Object.assign(a,{ws:STY.call,wsPh:true,gaitMode:1,w:true,carry:shopper(0).carry,
      restSeed:2,idlePhase:.2,ph:1});
    const call=byIndex(step(.05,false),0);
    assert.deepEqual(call.slice(1,3),[cues.call[0],-1]);
    let last=2;
    for (let i=0;i<stop+22;i++) {
      const walk=i>=stop;
      a.wt=walk?0:8-.05*i;
      a.w=walk;
      a.gesture=idleCue(a,.05,walk,false,12,22);
      Object.assign(a,{ws:0,wsPh:false,wsP:STY.call,wsB:Math.max(0,1-(i+1)/8)});
      stepGait(a,walk ? .06 : 0,.05,walk,walk?0:-1);
      const f=step(.05,false),g=byIndex(f,0);
      assert.deepEqual(view(),f);
      assert.deepEqual(f.bags,[[0,1]]);
      if (g[1]) {
        assert.equal(g[1],cues.phone[0]);
        assert.equal(g[2],call[2]);
      } else assert.deepEqual(g,[0,0,1,0,0,0,0],'the bag remains after lowering the phone');
      const current=g[7]===-1?2-g[4]:g[4];
      assert.ok(current<=last && last-current<.19,'keep travelling through a cancelled pause');
      if (i===stop+4) assert.ok(current>0 && !a.fadeWeight);
      last=current;
    }
    assert.equal(last,0);
  }

  delete game.residentBody;

  // A real walking pair closes a gap without another line of dialogue.
  // Passers-by, old slots, traffic and two people already abreast stay quiet.
  for (const hz of [10,30,60]) for (const role of ['behind','reverse','traffic','wrong','level','glance','brief','wave','player','turn','pause']) {
    const a=actor(154,0),b=actor(155,.82);
    const reverse=role==='reverse';
    for (const p of [a,b]) Object.assign(p,{yaw:0,gaitMode:1,w:true,hdY:0});
    actors(...(reverse?[b,a]:[a,b]));
    a._cp=b;b._cp=a;
    const route=a._wt=b._wt={a,b,na:a.npc,nb:b.npc,ua:a.npc.uuid,ub:b.npc.uuid};
    if (role==='traffic') b._crossWalk=true;
    if (role==='glance') a.chatGaze=true;
    if (role==='wave') b.wv=1;
    if (role==='player') a.chat=1;
    if (role==='turn') b.yaw=1.5;
    let first=-1,reply=-1,peak=0,nod=0,last=0;
    for (let i=0;i<4*hz;i++) {
      const t=i/hz;
      const gap=role==='level'?0:role==='brief'?(i?0:1):Math.min(1,Math.max(0,1.48-t));
      a.z=t;
      b.z=t+(reverse?gap:-gap);
      if (role==='wrong' && t>=1 && b.npc===route.nb) b.npc={...b.npc};
      if (role==='pause') a.chatGaze=t>=.7 && t<1;
      const f=step(1/hz,false);
      assert.ok(!f.gestures?.length,'no hand or voice needed');
      const [lead,back]=f.faces,side=reverse?-1:1;
      const seen=side*lead[1],look=-side*back[1];
      if (look>.13 && first<0) first=t;
      if (seen>.13 && reply<0) reply=t;
      peak=Math.max(peak,Math.abs(look),Math.abs(seen));
      nod=Math.max(nod,lead[2]);
      assert.ok(Math.abs(look-last)<=3.1/hz+.001);
      last=look;
      if (i===2*hz) assert.deepEqual(f,view(),'do not advance on a second read');
    }
    if (role==='behind' || reverse) {
      assert.ok(first>1 && reply>first && reply<first+.74,'look back after catching up');
      assert.ok(peak>.27 && peak<.5 && nod>.56);
      assert.ok(Math.abs(last)<.005);
    } else assert.equal(peak,0,role);
    assert.equal(a._wt,route);assert.equal(b._wt,route);
  }

  // A quick stop or a traffic check must not rearm the same nod.
  {
    const a=actor(158,0),b=actor(159,.85);
    for (const p of [a,b]) Object.assign(p,{yaw:0,gaitMode:1,w:true,hdY:0});
    actors(a,b);
    a._cp=b;b._cp=a;
    a._wt=b._wt={a,b,na:a.npc,nb:b.npc,ua:a.npc.uuid,ub:b.npc.uuid};
    const peaks=[];
    for (let k=0;k<4;k++) {
      let peak=0;
      for (let i=0;i<32;i++) {
        b.z=-Math.min(1,Math.max(0,1.42-i/10));
        a._crossWalk=i===0 || k===0 && i===20;
        const f=step(.1,false);
        peak=Math.max(peak,-f.faces[1][1]);
      }
      peaks.push(peak);
    }
    assert.ok(peaks[0]>.32 && peaks[3]>.32,peaks.join(','));
    assert.ok(peaks[1]<.005 && peaks[2]<.005,'do not repeat at each stop');
  }

  // Follow a citizen's actual walk style even when no conversation
  // with another simulated person is in progress.
  {
    const reader=actor(225,0),caller=actor(226,2);
    actors(reader,caller);
    const view=(dt=.04)=>{game.npc.simTime+=dt;return step(dt,false);};
    game.npc.simTime=12;
    Object.assign(reader,{ws:STY.screen,wsPh:true,gaitMode:1,w:true});
    Object.assign(caller,{ws:STY.call,wsPh:true,gaitMode:1,w:true});
    const phones=view();
    assert.equal(byIndex(phones,0)?.[1],cues.phone[0],'missing screen in the reading hand');
    assert.equal(byIndex(phones,1)?.[1],cues.call[0],'no device at the ear');
    assert.deepEqual(phones,worldFrame(game));
    const hold=()=>byIndex(view(),0);
    reader.carry={};
    assert.equal(hold()[2],-1);
    reader.sbg=1;
    assert.equal(hold(),undefined,'no third hand');
    reader.sbg=0;
    reader.carry=undefined;
    assert.equal(hold()[2],1);
    Object.assign(reader,{ws:STY.call,wsP:STY.screen,wsB:.5});
    const swap=hold();
    assert.deepEqual([swap[1],swap[2],swap[4],swap[7],swap[9]],[cues.call[0],1,.5,-1,1]);
    Object.assign(reader,{wsPh:false,ws:0,wsP:STY.call,wsB:.5});
    const down=hold();
    assert.deepEqual([down[1],down[4]],[cues.call[0],.5]);
    reader.npc=actor(227,0).npc;
    assert.equal(hold(),undefined,'release belongs to the previous occupant');
    Object.assign(reader,{wsPh:true,ws:STY.screen,wsB:0});
    for (const [key,value] of Object.entries({sit:true,gaitMode:2,gesture:'wave',task:true,wv:1,
          st:{scene:'photo'},re:{hot:true},snack:true,hH:true,act:{name:'wave'},hih:true,ab:true})) {
      const was=reader[key];
      reader[key]=value;
      assert.ok(hold()?.[1]!==cues.phone[0],key);
      reader[key]=was;
    }
    reader.sbg=5;
    reader.buy={code:5,id:'cup',who:reader.npc};
    const one=hold();
    assert.deepEqual([one[1],one[3],one[7],one[8],one[10]],[cues.cup[0],0,5,cues.phone[0],1]);
    Object.assign(reader,{ws:STY.call,wsP:STY.screen,wsB:.5});
    const two=hold();
    assert.deepEqual([two[8],two[10],two[11],two[13]],[cues.call[0],.5,-1,1]);
    reader.carry={};
    assert.equal(hold()[8],0);
    reader.carry=null;
    reader.sbg=0;
    reader.buy=null;
    reader.x=13;
    assert.equal(hold(),undefined,'outside the full profile radius');
    const group=Array.from({length:10},(_,i)=>({...actor(230+i,i),ws:STY.screen,wsPh:true,gaitMode:1,w:true}));
    actors(...group);
    assert.deepEqual(view().gestures.map(g=>g[0]),[0,1,2,3,4,5]);
    delete game.npc.simTime;
  }

  // Takeaway drinks share one slot with a conversation. The
  // customer keeps the cup while replying with the free hand.
  {
    const guest=actor(170,0),host=actor(171,1);
    actors(guest,host);
    const watch=(dt=.1)=>{game.npc.simTime+=dt;return byIndex(step(dt,false),0);};
    game.npc.simTime=0;
    guest.sbg=4;
    guest.buy={code:4,id:'bouquet',who:guest.npc};
    assert.equal(watch(),undefined);
    guest.buy={code:4,id:'cup-iced',who:guest.npc,sip:true};
    const hold=watch();
    assert.ok(hold && hold[1]===cues.cup[0],'cold cup disappeared');
    assert.deepEqual([hold[2],hold[3],hold[7]],[-1,0,4]);
    guest.circle={key:'cup',peer:host,kind:'customer',speaking:true,age:.62,length:2.25};
    host.circle={key:'cup',peer:guest,kind:'vendor',speaking:false,age:.62,length:2.25};
    for(let i=0;i<50;i++) watch(.2);
    const reply=watch();
    assert.ok(reply[6]>0 && reply[8]===cues.talk_hand[0] && reply[3]===0);
    // The last word can continue after a hand has come to rest.
    // Do not reuse an old arm clock in a face-only reply.
    let listening=0;
    guest.circle.speaking=false;host.circle.speaking=true;
    for (let i=0;i<26;i++) {
      const r=watch(.05);
      assert.equal(r[1],cues.cup[0]);
      if (!r[8] && r[5]) {
        listening++;
        assert.deepEqual(r.slice(8),[0,0,0],'a listening face has no hand clock');
      }
    }
    assert.ok(listening);
    guest.circle={pause:4.2};host.circle=null;guest.restIn=9;
    for(let i=0;i<18;i++) assert.equal(watch()[3],0);
    guest.circle.pause=7;
    let level=0;
    for(let i=0;i<18;i++) {
      const u=watch()[3];
      assert.ok(u>=level && u-level<.24);
      level=u;
    }
    assert.equal(level,1);
    guest.w=true; guest.gaitMode=1;
    assert.ok(watch()[3]>0);
    for(let i=0;i<6;i++) watch();
    assert.equal(watch()[3],0);
    guest.buy=null;guest.sbg=5;
    assert.equal(watch()[7],5);
    guest.hH={};
    assert.notEqual(watch()?.[1],cues.cup[0]);
    guest.hH=null;guest.sbg=0;
    assert.notEqual(watch()?.[1],cues.cup[0]);
    delete game.npc.simTime;
  }

  // Only the game can initiate a rescue. Read the same actors and
  // timers when they enter the camera halfway through one.
  {
    const patient=actor(461,0),helper=actor(462,1),caller=actor(463,-2);
    const event={kind:'hit',who:patient};
    patient.hdY=.75;
    patient.kdT=9;
    patient.kdA=true;
    const helperRole=helper.re={ph:'help',e:event};
    const call=caller.re={ph:'watch',e:event,phone:'emergency',pose:'call',t:.5};
    actors(helper,caller,patient);
    const tick=(dt=.05)=>{
      game.npc.simTime=so.t+dt;
      return step(dt,false);
    };
    const shown=(f,i,name)=>{
      const g=byIndex(f,i);
      assert.equal(g?.[1],cues[name][0],name);
      assert.equal(g.length,7);
      assert.ok(g.every(Number.isFinite));
      return g;
    };
    const next=()=>{
      call.t+=.05;
      if (helperRole.pose) helperRole.down+=.05;
      return tick();
    };
    // The solo fainting scene has a direction marker instead of a
    // conversation partner. Lower one hand before resting on both knees.
    const mark=patient.st={scene:'faint',loud:true,peer:{x:0,z:3}};
    const scene={kind:'faint',loud:true,w:1.4,cast:[patient],held:new Map([[patient,mark]])};
    patient.kdT=0;patient.kdA=false;
    patient.act={name:'touch',hold:true,arg:{point:[-.02,1.28,.16]}};
    game.npc.scenes={live:[scene],speechAge:a=>a===patient ? .4 : undefined};
    actors(patient);
    const lead=sample(14);
    assert.equal(byIndex(lead,0)?.[1],cues.touch[0]);
    assert.ok(byIndex(lead,0)[6]>0);
    patient.act={name:'lean_knees',hold:true};
    const tired=sample(26);
    assert.ok(shown(tired,0,'lean_knees')[4]>.9);
    for (const [carry,sbg,side,free] of [[{},0,-1,1],[null,1,1,1],[{},1,1,0]]) {
      Object.assign(patient,{carry,sbg});
      const g=byIndex(sample(18),0);
      assert.deepEqual([g?.[1],g?.[7]],[cues.lean_knees[0],free]);
      if (free) assert.equal(g[2],side);
    }
    patient.carry=null;patient.sbg=0;
    scene.w=.03;
    const last=sample(9);
    assert.ok(!(byIndex(last,0)?.[4]>.1));
    patient.act=null;patient.st=null;patient.kdT=9;patient.kdA=true;
    delete game.npc.scenes;
    actors(helper,caller,patient);
    tick();
    const start=next();
    assert.ok(shown(start,2,'knocked_down')[4]<1);
    assert.ok(start.faces[2][1]>.6 && start.faces[2][1]<.75);
    assert.equal(byIndex(start,0),undefined);
    patient.kdA=false;
    helperRole.pose='squat';helperRole.down=0;
    const knee=shown(next(),0,'by_fallen');
    for (let i=0;i<21;i++) next();
    const near=next();
    assert.ok(knee[4]<shown(near,0,'by_fallen')[4]);
    assert.equal(shown(near,2,'knocked_down')[3],1);
    assert.equal(near.faces[2][1],0);
    assert.equal(patient.hdY,.75);
    assert.equal(shown(near,1,'call')[2],1);
    helperRole.told=1;helper.gl='asking';helper.gm=so.t+3.2-(helperRole.down-.8);
    call.told=1;caller.gl=call.phone;caller.gm=so.t+4.5-(call.t-1.6);
    const help=next();
    assert.ok(shown(help,0,'by_fallen')[6]>0 && shown(help,1,'call')[6]>0);
    assert.ok(!JSON.stringify(help.gestures).includes('emergency'));
    // The hand already carrying a bag stays by the hip. A helper with
    // two bags can still bend and ask a question.
    for (const [carry,sbg,side,free] of [[{},0,-1,1],[{},1,1,0],[null,1,1,1]]) {
      Object.assign(helper,{carry,sbg});
      const g=byIndex(next(),0);
      assert.deepEqual([g?.[1],g?.[2],g?.[7]],[cues.by_fallen[0],side,free]);
      assert.ok(g[6]>0 && g[4]>.95);
    }
    helper.task='tray';
    assert.equal(byIndex(next(),0),undefined);
    helper.task=null;
    helper.sbg=0;
    caller.gl='different speaker';assert.equal(shown(next(),1,'call')[6],0);
    caller.carry={};assert.equal(shown(next(),1,'call')[2],-1);
    caller.sbg=1;assert.equal(byIndex(next(),1),undefined);
    patient.kdT=.55;
    assert.ok(Math.abs(shown(next(),2,'knocked_down')[3]-1.5)<1e-6);
    patient.kdT=0;helperRole.pose=null;helperRole.up=.05;
    const releasing=next();
    assert.equal(byIndex(releasing,2),undefined);
    const lower=shown(releasing,0,'by_fallen')[4];
    assert.ok(lower>0 && lower<1);
    for (let i=0;i<12;i++) next();
    assert.ok(!byIndex(next(),0)?.[4]);
    patient.re={ph:'up',friend:helper,e:event,told:1,t:1.65};
    patient.gl='answer';patient.gm=so.t+2.45;
    assert.ok(byIndex(next(),2)?.[6]>0);
    patient.re=null;
    patient.kdT=9;patient.fell={bed:{}};
    assert.equal(shown(next(),2,'on_stretcher')[4],1);
    patient.ab=1;assert.ok(!next().gestures?.some(g=>g[1]===cues.on_stretcher[0]));
    patient.ab=0;patient.fell=null;patient.shv={fall:true};
    assert.equal(byIndex(next(),2),undefined,'a player-assisted fall has a separate clock');
    // Starting late and then helping must not restart the fall or
    // turn the nearby helper into the player. Read the contact itself.
    const hit=patient.shv={fall:true,front:true,t:2.8,k:1};
    assert.deepEqual(byIndex(next(),2),[2,cues.tumble[0],1,2.8,1,0,0,1,1]);
    hit.rise=true;
    hit.offer={k:.68,x:.21,z:-.36,y:.74,side:'L'};
    const rising=byIndex(next(),2);
    assert.deepEqual(rising,[2,cues.tumble[0],-1,2.8,1,0,0,1,3,.68,.21,.74,-.36]);
    hit.offer.y=Infinity;
    assert.equal(byIndex(next(),2).length,9);
    hit.k=0;
    patient.kdT=0;
    assert.ok(!byIndex(next(),2));
    const push=patient.shv={fall:false,t:.17,x:.8,z:.6,hard:.74};
    const bumped=()=>byIndex(next(),2);
    assert.equal(bumped()[1],cues.bumped[0]);
    patient.carry={};
    const left=bumped();
    assert.deepEqual([left[2],...left.slice(7)],[-1,.8,.6,.74,1]);
    patient.sbg=1;
    assert.equal(bumped()[10],0);
    patient.hH=true;
    assert.ok(!bumped());
    patient.hH=false;patient.sbg=0;patient.carry=null;
    push.t=1.41;
    assert.ok(!bumped());
    patient.kdT=9;
    actors(helper);
    helperRole.pose='squat';assert.equal(byIndex(next(),0),undefined);
    for (const [pose,name] of [['duck','cover_head'],['puff','lean_knees'],['part','calm_down'],['film','photo']]) {
      helper.re={e:event,ph:'watch',t:1.5,pose};
      next();shown(next(),0,name);
      helper.sbg=1;
      const one=byIndex(next(),0);
      assert.deepEqual([one?.[1],one?.[2],one?.[7]],[cues[name][0],1,1]);
      helper.carry={};
      const both=byIndex(next(),0);
      if (pose==='film') assert.equal(both,undefined);
      else assert.deepEqual([both?.[1],both?.[7]],[cues[name][0],0]);
      helper.carry=null;helper.sbg=0;
    }
    helper.gaitMode=1;
    assert.equal(byIndex(next(),0),undefined);
    helper.gaitMode=0;
    // A crouching helper never uses a place the casualty did not get.
    patient.shv=null;patient.x=8;
    helper.re={e:event,ph:'help',pose:'squat',down:2};
    const others=Array.from({length:6},(_,i)=>Object.assign(actor(470+i,2),{re:{e:event,ph:'duck',pose:'duck',t:1}}));
    actors(...others,helper,patient);
    next();const full=next();
    assert.equal(full.gestures.length,6);
    shown(full,7,'knocked_down');
    assert.equal(byIndex(full,6),undefined,'helper is too far away');
    patient.x=14;
    assert.equal(byIndex(next(),7),undefined);
    // The same visual slot can hold a different citizen next time.
    // Forget the old role even if the other person has also fallen.
    actors(helper,patient);
    patient.x=.05;
    shown(next(),0,'by_fallen');
    patient.npc=actor(487,0).npc;
    for (let i=0;i<16;i++) {
      const recycled=next();
      shown(recycled,1,'knocked_down');
      assert.equal(byIndex(recycled,0),undefined,'do not kneel by an unrelated citizen');
    }
    helper.re={e:{kind:'hit',who:patient},ph:'help',pose:'squat',down:1.4};
    let previous=shown(next(),0,'by_fallen')[3];
    for (let i=0;i<220;i++) {
      helper.re.down+=.05;
      const g=shown(next(),0,'by_fallen');
      assert.ok(Math.abs(g[3]-previous-.05)<1e-6,'the helper keeps moving while the ambulance is on its way');
      assert.equal(g[6],0,'do not repeat the question');
      previous=g[3];
    }
    patient.fell={state:'treating'};
    assert.equal(byIndex(next(),0),undefined,'give the crew space');
    patient.fell.bed={};
    const carried=next();
    assert.equal(byIndex(carried,0),undefined);
    assert.ok(shown(carried,1,'on_stretcher')[3]<.1);
    for (let i=0;i<8;i++) next();
    const lifted=shown(next(),1,'on_stretcher')[3];
    patient.fell=null;
    helper.re=null;
    const lowerArm=shown(next(),1,'on_stretcher')[3];
    assert.ok(Math.abs(lowerArm-lifted)<.055);
    const partway=shown(next(),1,'on_stretcher')[3];
    assert.ok(partway<lowerArm);
    patient.fell={bed:{}};
    assert.ok(Math.abs(shown(next(),1,'on_stretcher')[3]-partway)<.055);
    for (let i=0;i<15;i++) next();
    patient.fell=null;patient.kdT=1.4;
    for (let i=0;i<8;i++) {
      const lowered=shown(next(),1,'on_stretcher');
      assert.ok(Math.abs(lowered[3]-.68*(1-i/8))<1e-6);
      patient.kdT-=.05;
    }
    assert.ok(shown(next(),1,'knocked_down')[3]>=1);
    delete game.npc.simTime;
    actors();
  }
  // Use the game's grip. Rain alone does not put an umbrella over
  // everyone, and a colour left on a reused actor is not a grip.
  {
    const holder=actor(74,0);
    actors(holder);
    holder.yaw=Math.PI/2;holder.gaitMode=1;
    holder._umb=0xff8040;
    game.weather={mode:'rain'};
    const now=()=>byIndex(view(),0);
    assert.equal(now(),undefined);
    const grip=holder.soloCanopy={x:.35,y:1.99,z:.23,solo:true};
    const open=now();
    assert.ok(open,'the visible canopy needs a hand on PC');
    assert.equal(open[1],cues.umbrella[0]);
    assert.equal(open[2],1);
    assert.equal(open[3],0);
    assert.equal(open.at(-1),holder._umb);
    // A bag leaves only the left hand. The source moves the shaft.
    holder.carry={w:.1};
    assert.equal(now(),undefined);
    grip.z=-.19;
    assert.equal(now()[2],-1);
    holder.carry=null;
    // The transition is authored by the simulation. Follow the sole
    // grip even when sharedCanopy and passGrip exist on the same tick.
    holder.sharedCanopy={...grip,weight:1};
    holder.passGrip={...grip,mix:.6,lean:[.14,1,-.15]};
    const shared=now();
    assert.equal(shared[2],-1);
    assert.ok(Math.abs(shared[7]-.19)<1e-6 && Math.abs(shared[8]-1.22)<1e-6 && Math.abs(shared[9]-.35)<1e-6);
    assert.ok(Math.abs(shared[10]-.15)<1e-6 && Math.abs(shared[11]-.14)<1e-6);
    assert.equal(shared[12],.6);
    holder.passGrip.exchange=-1;
    assert.equal(now()[13],-1,'a second hand helps move the grip');
    holder.sbg=1;
    assert.equal(now()[13],0,'keep hold of the shopping bag');
    holder.sbg=0;
    holder.passGrip.mix=1;
    assert.equal(now()[13],0,'release the second hand after the transfer');
    assert.equal(view().gestures.length,1);
    holder.passGrip=holder.sharedCanopy=null;
    holder.coverPhase=.7;
    assert.equal(now()[3],.7);
    holder.coverPhase=1.35;
    assert.ok(now()[4]>.42 && now()[4]<.62,'release the stowed grip');
    grip.opening=true;
    assert.equal(now()[4],1,'keep hold before the canopy appears');
    holder.soloCanopy=null;
    holder.coverPhase=1.83;
    holder.liftGrip={...grip,weight:.5};
    assert.equal(now()[4],.5);
    holder.liftGrip.weight=0;
    assert.equal(now(),undefined);
    holder.liftGrip=null;
    holder.soloCanopy=grip;
    holder.coverPhase=0;
    for (const key of ['sit','ab','hih','strl','kdT','snack']) {
      holder[key]=1;
      assert.equal(now(),undefined,key);
      delete holder[key];
    }
    holder.x=18;
    assert.equal(now(),undefined);
    holder.x=0;
    grip.y=NaN;
    assert.equal(now(),undefined);
    holder.soloCanopy=null;
    assert.equal(now(),undefined);
    // An umbrella does not grow the gesture budget or force a
    // companion out of a greeting on a crowded pavement.
    const many=Array.from({length:10},(_,i)=>{
      const p=actor(75+i,1+i*.6);
      p.yaw=0;
      p.soloCanopy={x:p.x-.22,y:2,z:.35,solo:true};
      return p;
    });
    actors(...many);
    const limited=view().gestures;
    assert.deepEqual(limited.map(r=>r[0]),[0,1,2,3,4,5]);
    assert.ok(limited.every(r=>r[1]===cues.umbrella[0]));
    const speaker=actor(57,8),listener=actor(58,9);
    speaker.yaw=Math.PI/2;
    speaker.st={scene:'ask',peer:listener};
    listener.st={scene:'ask',peer:speaker};
    const cast=[speaker,listener];
    game.npc.scenes={live:[{kind:'ask',cast}],speechAge:p=>p===speaker ? .73 : undefined};
    actors(...many,...cast);
    const crowded=sample(3).gestures;
    assert.deepEqual(crowded.map(r=>r[0]),[0,1,2,3,10,11]);
    assert.ok(crowded[4][6]>0 && crowded[5][5]>0,'keep the conversation under load');
    many[4].x=many[3].x-.08;
    many[4].soloCanopy.x=many[4].x-.22;
    assert.deepEqual(view().gestures.map(r=>r[0]),[0,1,2,3,10,11],'steady a close tie');
    many[4].x-=.45;
    many[4].soloCanopy.x-=.45;
    assert.deepEqual(view().gestures.map(r=>r[0]),[0,1,2,4,10,11],'admit a closer grip');
    delete game.npc.scenes;
    delete game.weather;
  }
  // First the person who just stepped under the canopy nods, then
  // the holder answers. No new line, grip or pose budget is required.
  for (const side of [-1,1]) for (const hz of [10,30,60]) {
    const a=actor(87,0),b=actor(88,side*.8);
    a._cp=b;b._cp=a;
    a.yaw=b.yaw=0;a.gaitMode=b.gaitMode=1;
    const canopy={since:2};
    a._wt=b._wt=side===1 ? {a,b,na:a.npc,nb:b.npc,ua:a.npc.uuid,ub:b.npc.uuid,canopy} :
      {a:b,b:a,na:b.npc,nb:a.npc,ua:b.npc.uuid,ub:a.npc.uuid,canopy};
    a.passGrip={x:side*.4,y:2,z:.2,mix:1};
    b.wet=false;
    const pair=side<0?[b,a]:[a,b],i=pair.indexOf(a),j=1-i;
    actors(...pair);
    const start=so.t;
    const closer=Array.from({length:6},(_,n)=>({...actor(900+n,0),z:2,soloCanopy:{x:.2,y:2,z:2.3}}));
    actors(...pair,...closer);
    canopy.now=a.coverAt=canopy.since+.68;
    const crowded=sample(9);
    assert.ok(!byIndex(crowded,i) && crowded.faces.slice(0,2).every(f=>Math.abs(f[1])<.01),
      'wait until the shared canopy is in the picture');
    actors(...pair);
    let guest,owner,last=[0,0],look=false;
    for (let k=0;k<=3*hz;k++) {
      const age=k/hz;
      canopy.now=a.coverAt=2+age;
      const frame=step(1/hz,false),faces=frame.faces;
      assert.equal(frame.gestures.length,1);
      assert.equal(byIndex(frame,i)[1],cues.umbrella[0]);
      assert.ok(!frame.gestures[0][6]);
      const yaw=faces.map(f=>f[1]);
      if (yaw[i]*side>.19 && yaw[j]*side<-.19) look=true;
      for (const slot of [i,j]) assert.ok(Math.abs(yaw[slot]-last[slot])*hz<3.11);
      last=yaw;
      if (faces[j][2]>.59) guest??=age;
      if (faces[i][2]>.56) owner??=age;
      if (k===hz) assert.deepEqual(view().faces,faces);
    }
    assert.ok(look && guest>.12 && owner>guest+.23 && owner<1.5,'return the nod under the umbrella');
    assert.ok(last.every(v=>Math.abs(v)<.01),'keep looking ahead after the first thanks');
    canopy.since=canopy.now-.3;
    so.say.push({a:b,walkWith:a,t0:so.t-.35});
    assert.ok(byIndex(step(.05,false),j)?.[6]>0,'spoken replies take priority');
    so.say.pop();
    b.xg=true;
    assert.ok(sample(6).faces.every(f=>Math.abs(f[1])<.01),'watch the crossing');
    b.xg=false;b.npc={...b.npc};
    assert.ok(sample(6).faces.every(f=>Math.abs(f[1])<.01),'a new occupant is not the companion');
    so.t=start;
  }
  const a=actor(2,0),b=actor(3,1.5),c=actor(9,.75);
  c.npc.sim={...b.npc.sim};c.z=4;
  actors(a,b);
  assert.equal(step(.6).gestures,undefined,'no line yet');
  assert.equal(so.say.length,4);
  actors(a,b,c);step(.6);
  assert.equal(c.st.peer,a);
  assert.ok(!so.say.some(q=>q.a===c),'the newcomer is still walking');
  c.x=c.st.x;c.z=c.st.z;step();
  const join=so.say.find(q=>q.a===c);
  assert.ok(join && join.to===a && so.say.at(-1).to===c);
  for (const q of so.say) Object.defineProperty(q,'s',{get(){throw Error('read speech');}});
  for (const p of [a,b,c]) p.yaw=p.st.yaw;
  a.wv=0;
  const seen=new Set();
  let third=false,wave=false,returned=false;
  for (let i=0;i<270;i++) {
    sim.tick([a,b,c],.05);game.worldFrames++;
    const before=structuredClone([a,b,c]),f=view();
    assert.deepEqual([a,b,c],before,"view leaves the actors untouched");
    assert.deepEqual(f,view(),'reading twice in one frame');
    assert.equal(f.faces.length,3,'duplicate rosters');
    assert.ok(!JSON.stringify(f).includes('local-'));
    for (const [index,mode,side,t,w,brow,voice] of f.gestures??[]) {
      assert.ok([index,mode,side,t,w,brow,voice].every(Number.isFinite));
      if (voice>.04) seen.add(index);
      if (index===2 && voice>.05 && so.t>join.t0+.16) {
        assert.ok(f.faces[0][1]<0 && f.faces[1][1]>0,'both turn towards the arrival');
        third=true;
        if (mode===cues.wave_small[0] && w>.3) wave=true;
      }
      if (index===0 && voice>.05 && so.t>join.t0+so.J.bubble+.2) {
        if (f.faces[0][1]<-.12 && f.faces[2][1]>.12) returned=true;
      }
    }
  }
  assert.deepEqual(seen,new Set([0,1,2]));
  assert.ok(third && wave,'the guest gives a small wave');
  assert.ok(returned,'the host looks back at the guest to answer');
  assert.equal(view().gestures,undefined);
  sim.tick([],1);
  // Only the second listener knows the colleague. Address that person,
  // then follow the reply. Keep a parcel in its original hand.
  {
    const withGuest=[actor(75,0),actor(76,1.5),actor(77,.75)];
    const [left,right,guest]=withGuest;
    for (const [i,p] of withGuest.entries()) p.npc.sim={pop:'census',agent:800+i,
      household_id:i===2 ? 2 : 1,workplace_id:i===0 ? 6 : 5};
    const prev=so.J.p.cow;
    so.J.p.cow=2;
    guest.z=2;right.sbg=1;
    actors(left,right);step(.6);
    actors(...withGuest);step(.6);
    assert.equal(guest.st.peer,right);
    guest.x=guest.st.x;guest.z=guest.st.z;
    step();
    const [hello,reply]=so.say.slice(-2);
    assert.ok(hello.a===guest && hello.to===right && reply.a===right && reply.to===guest);
    assert.ok(so.J.lines.cow.join.some(([x,y])=>x===hello.s && y===reply.s));
    for (const p of withGuest) p.yaw=p.st.yaw;
    left.wv=0;
    let bow=false,nod=false;
    for (let i=0;i<260 && guest.st;i++) {
      const f=step();
      const g=byIndex(f,2),r=byIndex(f,1);
      if (so.t>hello.t0 && g?.[6]>.05 && g[1]===cues.bow[0] && g[4]>.25) {
        assert.ok(f.faces[2][1]<0 && f.faces[1][1]>0);
        bow=true;
      }
      if (so.t>reply.t0 && r?.[6]>.05) {
        assert.equal(r[4],0);
        if (f.faces[1][2]>.6) nod=true;
      }
    }
    assert.ok(bow && nod);
    so.J.p.cow=prev;
    sim.tick([],1);
  }
  const w=actor(14,0,88),v=actor(15,30,88);
  w._sj=v._sj=0;w.gaitMode=v.gaitMode=1;w.yaw=v.yaw=0;
  actors(w,v);step(.6);
  assert.equal(w._cp,v);
  v.y=0; // the pavement query after joining a companion
  step(14);
  assert.equal(so.say.length,2);
  let walk=sample(13,true);
  assert.deepEqual(hands(walk),[0]);
  assert.equal(byIndex(walk,0)[2],1,'outside hand');
  assert.ok(byIndex(walk,0)[4]<=.38 && walk.faces[1][1]<-.1);
  actors(v,w);walk=sample(38,true);
  assert.deepEqual(hands(walk),[0],'the reply survives reordering');
  assert.equal(byIndex(walk,0)[2],-1);
  // Gripping a hand should not silence a walk-and-talk or remove the
  // glance at the current speaker. Use the ongoing reply from the game.
  v.x=w.x+.42;v.z=w.z-.12;v.cmp=w.npc.uuid;v.hih=true;w.hihK=v;
  // The game keeps the last colour even after putting an umbrella
  // away. It must not block a handhold, a conversation or an order.
  w._umb=v._umb=0x2b3a55;
  w.hH=v.hH={x:w.x+.23,y:.72,z:w.z};
  const linked=sample(9);
  assert.deepEqual(hands(linked),[0,1]);
  assert.ok(linked.gestures.every(a=>a.length===11));
  assert.ok(linked.gestures[0][6]>.05 && linked.gestures[1][6]===0,'keep the reply');
  assert.ok(linked.gestures[0][3]>0 && linked.gestures[1][3]===0,'gesture with the outside hand');
  assert.ok(linked.faces[1][1]>.1,'listener glances across');
  v.sbg=1;
  assert.equal(byIndex(step(.05,false),0)[3],0,'keep the outside hand on a bag');
  actors(v);
  assert.equal(step().gestures,undefined,'the companion left');
  sim.tick([],.5);

  // When the path narrows, the person in front can still speak
  // without twisting around or switching arms behind their back.
  const front=actor(16,0,89),back=actor(17,30,89);
  front._sj=back._sj=0;front.gaitMode=back.gaitMode=1;front.yaw=back.yaw=0;
  actors(front,back);step(.6);
  back.y=0;back.x=0;back.z=-1;
  step(14);
  const file=sample(13,true);
  assert.ok(byIndex(file,0)?.[6]>.05,'the leading walker is still talking');
  assert.ok(!byIndex(file,1)?.[6] && Math.abs(file.faces[0][1])<.01);
  assert.deepEqual(hands(file),[]);
  sim.tick([],1);

  const p=actor(24,0,99),q=actor(25,1,99);
  p.talkT=q.talkT=5;p.w=q;q.w=p;p.say=true;
  p._umb=0x2b3a55;
  actors(p,q);
  assert.deepEqual(hands(sample(12)),[0]);
  const angle=q=>q<.5?-q*.14:(q-.5)*.44;
  p.hM=1.84;q.hM=1.49;
  const [high,low]=sample(20).faces;
  assert.ok(angle(high[2])>.06 && angle(low[2])<-.03,'different eye heights on level ground');
  q.y=.92*(p.hM-q.hM);
  assert.ok(sample(16).faces.every(f=>Math.abs(angle(f[2]))<.005),'level eyes on a step');
  q.y=0;delete p.hM;delete q.hM;
  p.carry={w:.1,rigid:true};
  assert.equal(byIndex(sample(5),0)[2],-1,'a briefcase leaves the left hand free');
  p.sbg=3;
  assert.deepEqual(hands(step(.05,false)),[],'both hands occupied');
  delete p.carry;
  assert.equal(byIndex(sample(5),0)[2],1,'the shopping bag stays in the left hand');
  delete p.sbg;
  for (const flag of ['hih','carry','sbg','soloCanopy','passGrip','sharedCanopy','liftGrip','strl','hH','task']) {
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

  // A question and its answer after an incident. The live pair and the
  // line clocks come from street-reacts, even when arriving mid-sentence.
  {
    const a=actor(56,0),b=actor(57,1.4),e={x:.6,z:2};
    a.re={e,ph:'talk',mate:b,at:.3,t:0,line:'first'};
    b.re={e,ph:'talk',mate:a,at:2.7,t:0,line:'second'};
    actors(a,b);
    function exchange(at,n=9) {
      let frame;
      for (let i=n-1;i>=0;i--) {
        for (const p of [a,b]) {
          const r=p.re;
          r.t=at-i*.05;
          if (r.t>r.at) { r.told=1;p.gl=r.line; }
        }
        frame=step(.05,false);
      }
      return frame;
    }
    const first=exchange(.99);
    assert.ok(byIndex(first,0)?.[6]>0 && byIndex(first,1)?.[5]>0,'speaker and listener');
    assert.equal(byIndex(first,1)[6],0);assert.deepEqual(hands(first),[0]);
    assert.ok(first.faces[1][2]>.5 && first.faces.every(f=>f[3]<=0),'a concerned nod');
    const glance=exchange(1.72);
    assert.ok(glance.faces[1][1]>.08,'the listener looks towards the incident');
    const back=exchange(2.65,18);
    assert.ok(Math.abs(back.faces[1][1])<.05,'the listener turns back before answering');
    const second=exchange(3.41,15);
    assert.ok(byIndex(second,1)?.[6]>0 && byIndex(second,0)?.[5]>0);
    assert.equal(byIndex(second,0)[6],0);assert.deepEqual(hands(second),[1]);
    actors(b,a);
    b.carry={};
    const busy=exchange(3.85);
    assert.equal(byIndex(busy,0)[2],-1,'the free hand follows the speaker, independent of order');
    b.sbg=3;
    const full=exchange(4.22);
    assert.deepEqual(hands(full),[]);assert.ok(byIndex(full,0)[6]>0,'both hands full');
    b.gl='another line';
    assert.ok(!byIndex(step(.05,false),0)?.[6],'a replacement line interrupts the jaw motion');
    for (const change of [{phone:'in use'},{mate:null},{e:{...e}},{ph:'help'},{ph:'watch'},{ph:'flee'}]) {
      const re=b.re;b.re={...re,...change};
      assert.equal(step(.05,false).gestures,undefined,'both speakers leave when interrupted');
      b.re=re;
    }
    actors(a);assert.equal(step(.05,false).gestures,undefined,'no offscreen reply');
    actors(a,b);b.y=4;
    assert.equal(step(.05,false).gestures,undefined,'another floor');
    b.y=0;
    assert.ok(!exchange(5.56).gestures,'no extra line after the reply');
  }

  // The bubble can belong to either neighbour. The face follows the
  // current speaker even when the first sample is halfway through.
  {
    const one=actor(42,0),two=actor(43,1);
    one.gu=two.gu='district';actors(one,two);
    assert.equal(stepNeighborGreeting([one,two],22,.05),1);
    const hello=two._gr;
    hello.first=two;two.gl=hello.line='hello';two.gm=hello.until=24.4;
    stepNeighborGreeting([two,one],22.4,.4);
    const greeted=sample(2);
    assert.ok(byIndex(greeted,1)[6]>.025 && !(byIndex(greeted,0)?.[6]>0));
    assert.deepEqual(hands(greeted),[]);
    two.gl='other';
    assert.ok(!byIndex(sample(2),1)?.[6],'a different bubble cancels the greeting voice');
    stepNeighborGreeting([two],22.6,.2);
    assert.equal(sample(24).gestures,undefined);
  }

  const one=actor(44,0),two=actor(45,1);
  one.gu=two.gu='district';actors(one,two);
  assert.equal(stepNeighborGreeting([one,two],1,.05),1);
  const bow=sample(6);
  assert.ok(byIndex(bow,0)[5]>byIndex(bow,1)[5],'greeting and response are offset');
  assert.deepEqual(hands(bow),[],'no extra wave over an authored bow');
  stepNeighborGreeting([one,two],3,2);
  assert.equal(sample(20).gestures,undefined);

  // A greeting may arrive before the other person steps into view
  // or before they take a street marker. Do not invent a reaching arm.
  {
    const missing=actor(180,19);
    const callers=Array.from({length:7},(_,i)=>{
      const a=actor(181+i,1+i*.45);
      a.st={scene:'friend',peer:missing};
      a.act={name:'wave'};
      return a;
    });
    game.npc.scenes={live:callers.map(a=>({kind:'friend',cast:[a,missing]})),
      speechAge:p=>p===missing ? undefined : .39};
    // Check both the single speaker and the overflow path. Keep the
    // same six voices across one small change in relative position.
    actors(callers[0]);
    const first=step(.05,false);
    assert.ok(byIndex(first,0)[6]>.01);
    assert.deepEqual(hands(first),[]);
    actors(...callers);
    const speaking=()=>step(.05,false).gestures.map(g=>g[0]);
    assert.deepEqual(speaking(),[0,1,2,3,4,5]);
    callers[6].x=callers[5].x-.04;
    assert.deepEqual(speaking(),[0,1,2,3,4,5]);
    callers[5].npc=actor(199,4).npc;
    assert.deepEqual(speaking(),[0,1,2,3,4,6]);
    delete game.npc.scenes;
    assert.equal(step(.05,false).gestures,undefined);
  }

  // Enter mid-stride, after the pickup and after the owner heard the
  // call. The original finder is still carrying the one phone.
  {
    const finder=actor(204,0),owner=actor(205,4);
    finder.gaitMode=2;
    finder.st={scene:'dropped',peer:owner,returnTo:owner.npc,follow:true};
    finder.act={name:'surprise'};
    owner.st={scene:'dropped',peer:finder};
    actors(finder,owner);
    const inView=step(.05,false);
    const held=byIndex(inView,0);
    assert.deepEqual(held?.slice(7),[-1,1],'retain the grip while the owner waits');
    assert.equal(byIndex(inView,1)?.[7],undefined);
    owner.npc=actor(206,4).npc;
    assert.equal(byIndex(step(.05,false),0)?.[7],undefined,'another person has no claim on the phone');
  }

  // Two exchanges next to one another keep separate speakers. Read the
  // original scene clock, even when the social clock runs at another rate.
  {
    const a=actor(50,0),b=actor(51,1),c=actor(52,0),d=actor(53,1);
    c.z=d.z=4;
    for (const [p,q] of [[a,b],[b,a],[c,d],[d,c]]) p.st={scene:'ask',peer:q};
    const ages=new Map([[a,.1],[d,.5]]);
    game.npc.scenes={live:[{kind:'ask',cast:[a,b]},{kind:'ask',cast:[c,d]}],speechAge:p=>ages.get(p)};
    actors(a,d,b,c);
    const first=step(.05,false);
    assert.ok(byIndex(first,0)?.[6]>0 && byIndex(first,1)?.[6]>0);
    assert.ok(!byIndex(first,2)?.[5],'a listener has not reacted yet');
    ages.set(a,.73);
    const nod=step(.05,false);
    assert.ok(byIndex(nod,2)?.[5]>0 && nod.faces[2][2]>.5,'delayed acknowledgment');
    assert.deepEqual(hands(nod),[]);
    ages.set(b,.26);
    const reply=step(.05,false);
    assert.ok(!byIndex(reply,0)?.[6] && byIndex(reply,2)?.[6]>0,'the later line takes priority');
    assert.equal(byIndex(reply,1)[6],byIndex(first,1)[6],'independent timing');
    ages.clear();
    assert.ok(!step(.05,false).gestures?.some(g=>g[6]),'no speech after interruption');
    delete game.npc.scenes;
  }

  for (const quiet of [true,false]) for (const kind of ['ask','quarrel','friend','seniors','seeoff']) {
    const scenes=createStreetScenes({ok:()=>true,wall:()=>false,quiet:()=>quiet,rand:()=>kind==='friend' ? .55 : .21,
      directions:()=>[{kind:'exit',x:0,z:79}]});
    const roster=[actor(50,-3),actor(51,3)];
    if (kind==='friend') roster[0].carry={w:.1};
    for (const a of roster) {
      Object.assign(a,{z:8,ws:0,_cid:'cr:'+a.hs0,gaitMode:1});
      a.npc.age=kind==='seniors'?72:26;
    }
    actors(...roster);
    const advance=()=>{
      scenes.step(so.t,.05,roster,0,0,18);
      for (const a of roster) if (a.st) Object.assign(a,{x:a.st.x,z:a.st.z,yaw:a.st.yaw,gaitMode:0});
      return step(.05,false);
    };
    game.npc.scenes=scenes;
    advance();assert.ok(scenes.start(kind==='seniors'?'friend':kind),kind);
    const spoken=new Set();
    const moves=new Set();
    let nod=false,contact=false,raised=false,farewell=false,answered=false,turned=false,noticed=false;
    let firstWave;
    for (let i=0;i<(kind==='seniors'?850:700) && scenes.live.length;i++) {
      const f=advance();
      if (quiet) assert.ok(!roster.some(a=>a.gm>so.t),'faces do not expose a hidden line');
      const active=roster.filter(a=>a.st && scenes.speechAge(a)!=null).sort((a,b)=>scenes.speechAge(a)-scenes.speechAge(b))[0];
      if (active && scenes.speechAge(active)>.24 && scenes.speechAge(active)<.72) {
        const i=roster.indexOf(active);
        assert.ok(byIndex(f,i)?.[6]>0,kind+' mouth follows the current line during '+active.act?.name);
        assert.ok(!byIndex(f,1-i)?.[6],kind+' the previous speaker listens');
        const started=Math.round((so.t-scenes.speechAge(active))*1000);
        if (!spoken.has(started)) {
          assert.deepEqual(view(),f,'sampling a line twice does not move the mouth');
          spoken.add(started);
        }
      }
      for (const [,n] of f.gestures??[]) if (n) moves.add(n);
      if (kind==='friend') {
        assert.ok((f.gestures??[]).filter(g=>g[6]>.01).length<=1,'one speaker at a time');
        if (byIndex(f,0)?.[1]===cues.high_five[0]) {
          const x=byIndex(f,0),y=byIndex(f,1);
          assert.deepEqual([x[7],x[2],y[7],y[2]],[1,-1,0,1]);
          if (x[3]<.18 && [x,y].some(q=>q[9]>.7)) raised=true;
          assert.deepEqual(view(),f,'sampling again does not advance the reach');
          if (x[4]>.95 && y[4]>.95) contact=true;
        }
      }
      if (kind==='seniors') {
        const x=byIndex(f,0),y=byIndex(f,1);
        if (x?.[1]===cues.take[0]) {
          assert.deepEqual([x[7],y[1],y[7]],[1,cues.take[0],0]);
          if (x[4]>.95 && y[4]>.95) {
            contact=true;
            assert.deepEqual(view(),f,'no drift when sampling a clasp twice');
          }
          if (x[9] || y[9]) raised=true;
        }
      }
      if (kind==='seeoff') {
        const [a,b]=roster;
        const x=byIndex(f,0),y=byIndex(f,1);
        if (x?.[1]===cues.hug[0]) {
          assert.deepEqual([x[7],y[1],y[7]],[1,cues.hug[0],0]);
          if (x[4]>.95 && y[4]>.95) {
            assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.54);
            assert.deepEqual(view(),f);
            if (f.faces.every(r=>r[1]>.19)) turned=true;
            contact=true;
          }
        }
        const i=a.st?0:1;
        if (!!a.st!==!!b.st && byIndex(f,i)?.[1]===cues.wave[0] && byIndex(f,i)[4]>.6) { farewell=true;firstWave ??= i; }
        if (farewell && f.gestures?.filter(r=>r[1]===cues.wave[0] && r[4]>.4).length===2) answered=true;
        if (answered && a.st && b.st && byIndex(f,firstWave)?.[5]>.1 &&
            f.faces.find(row=>row[0]===firstWave)[1]>.22) noticed=true;
      }
      if (f.faces.some(face=>face[2]>.6)) nod=true;
      if (kind==='quarrel') assert.ok(f.faces.every(face=>face[3]<=0),'no smiling at an argument');
    }
    assert.ok(!scenes.live.length);
    if (kind==='friend') assert.ok(raised && contact && moves.has(cues.wave_small[0]),'raised wave, contact and smaller farewell');
    else if (kind==='seniors') assert.ok(raised && contact && nod,'wave, hold both hands, then bow');
    else if (kind==='seeoff') assert.ok(contact && turned && farewell && answered && noticed,'embrace, wave and look up at the returning hand');
    else assert.ok(nod,kind+' includes a nod or bow');
    assert.ok(moves.has(cues[kind==='ask'?'point':kind==='quarrel'?'talk_both':'wave'][0]),kind);
    assert.equal(spoken.size,kind==='seeoff'?2:kind==='ask'||kind==='quarrel'?3:4,kind+' complete exchange');
    delete game.npc.scenes;
    assert.equal(sample(22).gestures,undefined,'let go after a scene');
  }
  for (const kind of ['tipsy','bye']) {
    const centre=actor(20,0),left=actor(21,.9),right=actor(22,-.9);
    const roster=[centre,left,right];
    for (const [i,p] of roster.entries()) {
      Object.assign(p,{z:7,yaw:0,ws:0,_cid:'cr:'+p.hs0});
      p.npc.age=40-i*5;
    }
    centre._tx=0;centre._tz=35;
    actors(...roster);
    let narrow=false;
    const scenes=createStreetScenes({ok:()=>!narrow,wall:()=>false,rand:()=>.71});
    const advance=()=>{
      scenes.step(so.t,.05,roster,0,0,20);
      if (centre.drunk) centre.z+=.01;
      for (const p of roster) {
        if (p.st) Object.assign(p,{x:p.st.x,z:p.st.z,yaw:p.st.yaw});
        p.gaitMode=centre.drunk?1:0;
      }
      return step(.05,false);
    };
    advance();assert.ok(scenes.start(kind),kind);
    let walking=false,letGo=false,resumed=false,bowed=false,answered=false;
    const speakers=new Set();
    for (let i=0;i<700 && scenes.live.length;i++) {
      const f=advance();
      if (kind==='tipsy' && centre.drunk) {
        const x=byIndex(f,1),y=byIndex(f,2);
        if (x?.[1]===cues.reach[0] && y?.[1]===cues.reach[0] && x[4]>.96 && y[4]>.96) {
          assert.deepEqual([x[7],x[2],y[7],y[2]],[0,1,0,-1],'inside arms steady the same walker');
          assert.deepEqual(view(),f,'no new step from reading the same frame');
          if (!walking) { walking=true;narrow=true; }
          if (letGo) resumed=true;
        }
        if (narrow && !hands(f).length) { narrow=false;letGo=true; }
      }
      if (kind==='bye') {
        const speakersNow=(f.gestures||[]).filter(g=>g[6]>.04);
        assert.ok(speakersNow.length<=1,'the next colleague takes the floor');
        for (const [speaker,,,age] of speakersNow) if (age>.4) {
          const facing=roster.every((p,j)=>{
            if (j===speaker) return true;
            const target=Math.atan2(roster[speaker].x-p.x,roster[speaker].z-p.z)-p.yaw;
            return f.faces[j][1]*Math.sin(target)>.05;
          });
          if (facing) speakers.add(speaker);
        }
        if (!centre.st && right.st?.peer===centre && right.act?.name==='bow' && f.faces[2][2]>.68) bowed=true;
        if (bowed && right.st?.peer===left && left.st?.peer===right && right.act?.name==='nod' &&
            byIndex(f,1)?.[1]===cues.wave_small[0] && byIndex(f,1)?.[4]>.5 && f.faces[2][2]>.05) answered=true;
      }
    }
    assert.ok(!scenes.live.length);
    if (kind==='tipsy') assert.ok(walking && letGo && resumed,'step back on a narrow path, then help again');
    else {
      assert.ok(speakers.size>=2,'both listeners turn to successive speakers');
      assert.ok(bowed,'one last bow to the departing colleague');
      assert.ok(answered,'the remaining pair wave and nod in reply');
    }
    assert.equal(sample(22).gestures,undefined,'release the walking group');
  }

  // Follow a live request rather than a pair selected from the crowd.
  // On a longer answer the visitor points too, after the guide.
  for (const mode of ['market','unknown','interrupt']) for (const dir of [-1,1]) {
    const a=actor(311,0),b=actor(312,1.7),roster=[a,b];
    for (const p of roster) Object.assign(p,{z:8,ws:0,_cid:'cr:'+p.hs0});
    const scenes=createStreetScenes({ok:()=>true,wall:()=>false,quiet:()=>dir<0,rand:()=>.9,
      directions:(x,z)=>mode==='unknown'?[]:[{kind:'mk',x,z:z+dir*113}]});
    actors(a,b);
    game.npc.scenes=scenes;
    const advance=()=>{
      scenes.step(so.t,.05,roster,0,0,16);
      for (const p of roster) if (p.st) Object.assign(p,{x:p.st.x,z:p.st.z,yaw:p.st.yaw,gaitMode:0});
      return step(.05,false);
    };
    advance();
    assert.deepEqual(scenes.start('ask').cast,roster);
    let screen=false,read=false,reply=false,lookBack=false,no=false,nod=false;
    const pointed=new Set();
    for (let i=0;i<440 && scenes.live.length;i++) {
      const f=advance(),u=byIndex(f,0),v=byIndex(f,1);
      assert.ok(!(u?.[6] && v?.[6]),'one voice');
      if (u?.[1]===cues.text[0] && u[4]>.8) {
        if (f.faces[0][2]>.78) screen=true;
        if (f.faces[1][2]>.70) read=true;
        if (screen && b.act?.name==='think' && f.faces[0][2]<.55) reply=true;
      }
      if (mode==='interrupt' && read) b.hl=true;
      if (v?.[1]===cues.point[0] && v[4]>.5) pointed.add(1);
      if (b.act?.name==='point' && f.faces[1][1]*dir<-.34) lookBack=true;
      if (u?.[1]===cues.point[0] && u[4]>.5) {
        assert.ok(pointed.has(1) && v?.[1]!==cues.point[0]);
        pointed.add(0);
      }
      if (v?.[1]===cues.shrug[0] && v[4]>.55) no=true;
      if (a.act?.name==='point' && b.act?.name==='nod' && f.faces[1][2]>.59) nod=true;
      if (!(i%28)) assert.deepEqual(view(),f);
    }
    assert.ok(!scenes.live.length && screen && read);
    assert.equal(reply,mode!=='interrupt');
    assert.equal(no,mode==='unknown');
    assert.deepEqual([...pointed],mode==='market'?[1,0]:[]);
    assert.equal(lookBack,mode==='market');
    assert.equal(nod,mode==='market');
    assert.equal(sample(18).gestures,undefined);
    delete game.npc.scenes;
  }

  // Keep the right wrist occupied as the guide speaks, points with
  // the left hand, then drops it to listen to the next question.
  {
    const guide=shopper(0,0),guest=actor(370,1);
    guide.gaitMode=0;
    guide.st={scene:'ask',peer:guest,yaw:guide.yaw};
    guest.st={scene:'ask',peer:guide,yaw:guest.yaw};
    const cast=[guide,guest];
    actors(...cast);
    game.npc.scenes={live:[{kind:'ask',cast}],speechAge:p=>p===guide ? .6:undefined};
    for (const cue of ['talk_hand','point',null]) {
      guide.act=cue?{name:cue}:null;
      let raised=false;
      for (let i=0;i<28;i++) {
        const f=step(.05,false),arm=byIndex(f,0);
        assert.deepEqual(f.bags,[[0,1]],'lost bag when giving directions');
        if (arm[1]) assert.equal(arm[2],-1);
        if (cue && arm[1]===cues[cue][0] && arm[4]>.45) raised=true;
      }
      if (cue) assert.ok(raised,cue);
    }
    delete game.npc.scenes;
  }
  // An existing direction request. Wait for the speaker to point, then
  // look along the indicated street and turn back to the speaker.
  {
    const a=actor(520,0),b=actor(521,1);
    a.yaw=Math.PI/2;b.yaw=Math.PI;
    a.st={scene:'ask',peer:b,yaw:a.yaw};
    b.st={scene:'ask',peer:{x:1,z:-2},yaw:b.yaw};
    b.act={name:'point'};
    actors(a,b);
    assert.ok(Math.abs(sample(5).faces[0][1])<.1);
    assert.ok(sample(13).faces[0][1]>.58);
    assert.ok(Math.abs(sample(24).faces[0][1])<.1);
  }
  // Let the game's original street director choose all roles, requests,
  // targets and timings. Only the approach walk is advanced to its mark.
  for (const [kind,loaded,flip] of [['photo'],['selfie'],['selfie',null,true],['way'],['way',null,true],['way',[-1,1]],['dropped'],['phone'],
    ['dropped',[-1,1]],['dropped',[1,-1]],['dropped',[-1,-1]],['dropped',[0,1]],['dropped',[0,-1]]]) {
    const scenes=createStreetScenes({ok:()=>true,wall:()=>false,rand:()=>.92});
    const roster=[actor(54,-2),actor(55,-1)];
    if (kind==='photo') roster.push(actor(56,3));
    if (kind==='selfie') {
      roster[0].yaw=0;
      if (flip) roster[1].x=-3;
    }
    if (kind==='selfie' || kind==='photo' || kind==='way') game.npc.scenes=scenes;
    if (kind==='way') {
      roster[0].yaw=0;
      if (flip) roster[1].x=-3;
      if (loaded) { roster[0].carry={w:.1};roster[1].sbg=1; }
    }
    // The photographer was looking at a screen on the way here.
    // habits.js suspends that walk style until the scene ends.
    if (kind==='photo') roster[2].wsPh=true;
    if (kind==='dropped') {
      roster[1].x=3;
      for (const a of roster) a.yaw=Math.PI/2;
      for (const [i,side] of (loaded||[]).entries()) {
        if (side<=0) roster[i].carry={w:.1,rigid:true};
        if (side>=0) roster[i].sbg=1;
      }
    }
    for (const a of roster) {
      Object.assign(a,{z:8,ws:0,_cid:'cr:'+a.hs0,gaitMode:kind==='dropped'?1:0});
      a.npc.age=26;
    }
    actors(...roster);
    const advance=()=>{
      scenes.step(so.t,.05,roster,0,0,15);
      for (const a of roster) if (a.st) {
        // Walk back from the photo mark. The owner already has the
        // phone while the other friend is still several steps away.
        const walking=kind==='photo' && a===roster[1] && roster[0].act?.name==='text';
        const dx=a.st.x-a.x,dz=a.st.z-a.z;
        const k=walking?Math.min(1,.08/Math.hypot(dx,dz)):1;
        Object.assign(a,{x:a.x+k*dx,z:a.z+k*dz,yaw:a.st.yaw});
      }
      return step(.05,false);
    };
    advance();assert.ok(scenes.start(kind),kind);
    const offered=new Set(),actions=new Set();
    const owners=[];
    let reading=false,freeThumb=false,framed=false,glance=false,back=false;
    let mapFrames=0,answer=false;
    const sign=flip?-1:1;
    for (let i=0;i<650 && scenes.live.length;i++) {
      const f=advance(),list=f.gestures||[];
      if (kind==='way' && roster[0].act?.hold) {
        const [owner]=roster,age=owner.act.arg?.age;
        const a=byIndex(f,0),b=byIndex(f,1);
        if (loaded) {
          if (a?.[1]===cues.phone[0]) { assert.equal(a[2],-1);mapFrames++; }
        } else if (age>.35) {
          assert.equal(a?.[1],cues.map_point[0]);
          assert.equal(a[2],-sign,'hold the map on the side of the companion');
          assert.ok(Math.abs(a[3]*2-Math.min(age,12))<.01);
          mapFrames++;
          if (age>.84 && age<1.34)
            reading ||= f.faces[1][2]>.64 && f.faces[0][2]>.64 && sign*f.faces[0][1]>.35;
          if (age>2.3 && age<3.2) glance ||= Math.abs(f.faces[1][1])>.27;
          if (age>8.55) back ||= f.faces[1][2]>.64 && f.faces[0][2]>.64;
        }
        if (b?.[1]===cues.point[0] && b[4]>.48) {
          if (loaded) assert.equal(b[2],1);
          else assert.ok(age>4.4);
          answer=true;
        }
      }
      if (kind!=='way' && scenes.live.length) {
        const devices=list.filter(g=>g.length===9 || g[1]===cues.call[0] || g[1]===cues.photo[0] ||
          g[1]===cues.text[0] || g[1]===cues.selfie[0] || g[1]===cues.pick_up[0] ||
          g.length===8 && g[1]===(g[3]<.67?cues.give:cues.take)[0]);
        assert.ok(devices.length<2,'never duplicate a borrowed phone');
        if (devices.length) {
          const [index,code,side,,,,,partner]=devices[0];
          if (loaded) assert.equal(side,loaded[index],'keep the phone in the free hand');
          if (kind==='selfie') {
            assert.equal(side,-sign,'keep the inside hand from the pose through the preview');
            if (code===cues.selfie[0] && devices[0][3]>1.4 && devices[0][4]>.9) {
              const [a,b]=f.faces;
              framed=sign*a[1]>.27 && sign*b[1]<-.1 && a[3]>.25 && b[3]>.25;
            }
          }
          if (kind==='photo' && code===cues.photo[0]) {
            const heart=byIndex(f,0);
            if (heart?.[1]===cues.big_heart[0]) {
              const [a,b]=f.faces;
              if (heart[3]<1) glance ||= a[1]>.2 && b[1]<-.12;
              if (heart[3]>1.8) back ||= Math.abs(a[1])<.1 && Math.abs(b[1])<.1;
            }
          }
          if (index!==owners.at(-1)) owners.push(index);
          if (code===cues.thumb_up[0] && side===-1 && partner===-1) freeThumb=true;
          if (kind==='photo' && code===cues.text[0] && f.faces[1][2]>.65 && !roster[2].st) reading=true;
        } else assert.equal(owners.length,0,'phone disappeared at step '+i);
      }
      for (const [index,code,side,age,strength,,,peer] of list) if (strength>.3) {
        actions.add(code);
        if (code===cues.pick_up[0]) {
          const g=byIndex(f,index);
          assert.ok(Math.abs(g[7])<.01 && Math.abs(g[8]-.006)<.001 && Math.abs(g[9]-.4)<.01);
          assert.equal(g[10],loaded?0:1,'brace on a knee only when the other hand is free');
        }
        if (code===cues.give[0] || code===cues.take[0]) {
          const other=byIndex(f,peer);
          assert.equal(other[7],index);
          assert.equal(other[3],age);
          assert.equal(other[1],code===cues.give[0]?cues.take[0]:cues.give[0]);
          assert.equal(side,loaded?.[index]??1);
          if (code===cues.give[0] && strength>.95) offered.add(index);
        }
      }
    }
    assert.ok(!scenes.live.length);
    if (kind==='photo') {
      assert.equal(offered.size,2,'lend the phone and return it');
      assert.deepEqual(owners,[0,2,0],'hand over and return the same phone');
      assert.ok(reading && freeThumb,'signal with the free hand, then look at the picture together');
      assert.ok(glance && back,'glance at each other and turn back to the photographer');
      for (const key of ['photo','v_sign','big_heart']) assert.ok(actions.has(cues[key][0]),key);
    }
    if (kind==='dropped') {
      if (loaded?.includes(0)) {
        assert.deepEqual(owners,[1],'only the owner picks up the phone when the finder has no free hand');
        assert.ok(actions.has(cues.pick_up[0]) && !offered.size);
        continue;
      }
      assert.deepEqual(owners,[0,1],'return the dropped phone only once');
      assert.ok(actions.has(cues.pick_up[0]));
      if (!loaded) assert.ok(actions.has(cues.surprise[0]));
      assert.ok(actions.has(cues.take[0]));
    }
    if (kind==='selfie') {
      assert.equal(owners.length,1,'keep the same handset between shots');
      assert.ok(framed,'both friends smile and look at the raised phone');
      for (const key of ['selfie','text','v_sign']) assert.ok(actions.has(cues[key][0]),key);
    }
    if (kind==='way') {
      assert.ok(answer && mapFrames>180,'keep the phone up through the reply');
      if (!loaded) {
        assert.ok(reading && glance && back,'follow the hand, then look back at the map');
        for (const key of ['map_point','point','shrug']) assert.ok(actions.has(cues[key][0]),key);
      }
    }
    if (kind==='phone') assert.ok(owners.length===1 && actions.has(cues.call[0]));
    assert.equal(sample(18).gestures,undefined,'no held object after a street scene');
    delete game.npc.scenes;
  }
  // The walker answering a leaflet offer is not part of the cast.
  // Take the real street director through each of its three answers.
  for (const [rand,name,side=0,bag=0,stepUp=0] of [[.1,'take',1],[.1,'take',1,-1],[.1,'take',-1,1],
      [.1,'take',-1,-1],[.1,'take',1,0,.35],[.5,'wave_small'],[.8,'shake_head']]) {
    const scenes=createStreetScenes({ok:()=>true,rand:()=>rand});
    const seller=actor(72,0),walker=actor(73,1.15),other=actor(74,1.8);
    seller.npc.age=35;walker.npc.age=other.npc.age=22;
    const roster=[walker,seller,other];
    for (const p of roster) Object.assign(p,{z:7,ws:0,_cid:'cr:'+p.hs0,gaitMode:1});
    walker.z+=side*.42;walker.y+=stepUp;
    if (bag<0) walker.sbg=1;
    if (bag>0) walker.carry={};
    actors(...roster);
    scenes.step(so.t,.05,roster,0,0,16);
    const live=scenes.start('flyer');
    assert.deepEqual(live.cast,[seller]);
    other.act={name:'take'};
    let offer=0,response=0,min=Infinity,max=-Infinity,culled=false;
    for (let i=0;i<42;i++) {
      scenes.step(so.t,.05,roster,0,0,16);
      const f=step(.05,false),hand=byIndex(f,1),answer=byIndex(f,0);
      if (hand && hand[1]===cues.flyer?.[0]) offer=Math.max(offer,hand[3]*hand[4]);
      assert.equal(byIndex(f,2),undefined,'no response inferred from proximity');
      if (!walker.act) { assert.equal(answer,undefined);continue; }
      assert.equal(walker.act.name,bag?'give':name);
      if (stepUp) {
        assert.ok(!answer?.[4],'do not reach across a step');
        continue;
      }
      if (bag && bag===side) {
        assert.ok(!answer?.[4],'keep the occupied hand on the bag');
        continue;
      }
      if (answer && answer[1]===cues[name]?.[0]) {
        response=Math.max(response,answer[4]);
        if (name==='take') {
          assert.equal(answer[2],side,'reach on the side of the offer');
          assert.equal(answer[7],1,'only the hand holding the paper');
          assert.equal(hand[1],cues.flyer[0]);
          if (!culled && response>.4) {
            actors(walker,other);
            assert.ok(!byIndex(step(.05,false),0)?.[4],'the next occupant of the slot has no paper');
            actors(...roster);
            culled=true;
          }
        } else assert.equal(answer.length,7,'decline without reaching');
      }
      min=Math.min(min,f.faces[0][1]);max=Math.max(max,f.faces[0][1]);
    }
    assert.ok(offer>.8,'offer the flyer');
    if (!stepUp && (!bag || bag!==side)) assert.ok(name==='shake_head'?max-min>.23:response>.4,name);
    assert.ok(!walker.st && walker.gaitMode===1,'the walker stays on their route');
    walker._crossWalk=true;
    assert.equal(byIndex(step(.05,false),0),undefined,'crossing has priority');
    scenes.cancel();
    assert.equal(sample(14).gestures,undefined,'release paper and passer');
  }
  {
    const a=actor(75,0);
    a.npc.age=33;Object.assign(a,{z:7,ws:0,_cid:'cr:'+a.hs0,_tx:22,_tz:7});
    actors(a);
    const scenes=createStreetScenes({ok:()=>true,rand:()=>.4});
    scenes.step(so.t,.05,[a],0,0,16);
    assert.ok(scenes.start('late'));
    let watch=0,surprise=0,bend=0;
    for (let i=0;i<65;i++) {
      scenes.step(so.t,.05,[a],0,0,16);
      const f=step(.05,false),hand=byIndex(f,0);
      if (hand && hand[1]===cues.watch?.[0]) {
        watch=Math.max(watch,hand[4]);bend=Math.max(bend,f.faces[0][2]);
      }
      if (hand && hand[1]===cues.surprise[0]) surprise=Math.max(surprise,hand[4]);
    }
    assert.ok(watch>.9 && bend>.7 && surprise>.27 && a._rush,'look at wrist, react, run');
    assert.equal(view().gestures,undefined,'watch released before running');
    scenes.cancel();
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
  // Search scenes reuse the current speaker without exposing the line.
  // The companion flag stays on while the parent comes back to the child.
  for (const [quiet,far] of [[false,false],[true,false],[true,true]]) {
    const scenes=createStreetScenes({ok:()=>true,wall:()=>false,rand:()=>.24,quiet:()=>quiet});
    scenes.install(peopleScenes);game.npc.scenes=scenes;
    const kid=actor(61,0),helper=actor(62,far?12:4),parent=actor(63,.7),roster=[kid,helper,parent];
    Object.assign(parent,{_escort:true,hM:1.72,yaw:Math.PI/2});
    Object.assign(kid,{arch:'kr-child-girl',hM:1.15});
    parent.npc.age=37;kid.npc.age=7;kid.npc.guardianUuid=parent.npc.uuid;helper.npc.age=32;
    for (const a of roster) Object.assign(a,{z:7,ws:0,_cid:'cr:'+a.hs0,gaitMode:1});
    actors(...roster);
    scenes.step(so.t,.05,roster,0,0,18);
    const s=scenes.start('child');
    assert.equal(s.F.g,parent);
    const speakers=new Set();
    let kneeling=0,pointed=false;
    for (let i=0;i<700 && scenes.live.length;i++) {
      scenes.step(so.t,.05,roster,0,0,18);
      if (!scenes.live.length) break;
      if (!parent.st) { parent.x+=.08;parent._kidLag=parent.x; }
      for (const a of roster) if (a.st) Object.assign(a,{x:a.st.x,z:a.st.z,yaw:a.st.yaw,gaitMode:0});
      const f=step(.05,false);
      const speaking=roster.map((a,j)=>[scenes.speechAge(a),j])
        .filter(([age])=>age!==undefined).sort((a,b)=>a[0]-b[0])[0];
      if (speaking && speaking[0]>.22 && speaking[0]<1.24) {
        const j=speaking[1];
        assert.ok(byIndex(f,j)?.[6]>.01,'move the current speaker jaw');
        for (const k of [0,1,2]) if (k!==j) assert.ok(!byIndex(f,k)?.[6]);
        speakers.add(j);
      }
      const g=byIndex(f,2),hand=byIndex(f,1);
      if (!pointed && hand?.[1]===cues.point[0] && hand[4]>.8) {
        assert.equal(parent.st.peer,helper);
        pointed=true;
      }
      if (g?.[1]===cues.reassure[0] && g[4]>.9) {
        if (!kneeling++) {
          assert.equal(parent.act.name,'reassure');
          assert.equal(parent.st.peer,kid);assert.equal(kid.st.peer,parent);
          assert.deepEqual(view(),f,'looking again must not start the crouch twice');
          assert.ok(!JSON.stringify(f).includes(parent.gl || '한참 찾았잖아'));
        }
      }
      if (quiet) assert.ok(roster.every(a=>!a.gl));
    }
    assert.equal(pointed,far);
    assert.ok(s.F.found && kneeling>28);
    assert.equal(speakers.size,3);
    assert.equal(sample(12).gestures,undefined);
    delete game.npc.scenes;
  }
  // The officer may leave with one actor. The helper still faces the
  // departure point for the final wave or bow, without following a new
  // occupant of the old actor slot.
  for (const kind of ['child','elder']) {
    const scenes=createStreetScenes({ok:()=>true,wall:()=>false,rand:()=>.24});
    scenes.install(peopleScenes);game.npc.scenes=scenes;
    const a=actor(68,0),h=actor(69,4),roster=[a,h];
    a.npc.age=kind==='child'?8:79;h.npc.age=33;
    for (const p of roster) Object.assign(p,{z:7,ws:0,_cid:'cr:'+p.hs0,gaitMode:1});
    actors(...roster);scenes.step(so.t,.05,roster,0,0,18);
    const s=scenes.start(kind),f=s.F;
    let seen=false;
    for (let i=0;i<600 && scenes.live.length;i++) {
      if (f.called && !f.law) { f.led=a;f.rides=true;f.law='come'; }
      else if (f.law) f.law='end';
      scenes.step(so.t,.05,roster,0,0,18);
      for (const p of roster) if (p.st) Object.assign(p,{x:p.st.x,z:p.st.z,yaw:p.st.yaw,gaitMode:0});
      if (a.ab) actors(h);
      const hand=byIndex(step(.05,false),0);
      if (a.ab && hand?.[1]===cues[kind==='child'?'wave_small':'bow'][0] && hand[4]>.5) seen=true;
    }
    assert.ok(a.ab && seen,kind+' departure');
    assert.equal(sample(12).gestures,undefined);
    delete game.npc.scenes;
  }
  // The child keeps the companion flag while looking at a shop window.
  // Neither is still holding hands when the game sends the child ahead.
  {
    const scenes=createStreetScenes({ok:()=>true,wall:x=>x>2,rand:()=>.92});
    const adult=actor(91,0),kid=actor(92,.42),roster=[adult,kid];
    Object.assign(adult,{_escort:true,hihK:kid,hM:1.72,z:6.8});
    Object.assign(kid,{arch:'kr-child-girl',hih:true,hM:1.15,z:8});
    adult.npc.age=35;kid.npc.age=7;kid.npc.guardianUuid=adult.npc.uuid;
    for (const a of roster) Object.assign(a,{yaw:0,ws:0,isCrowd:false,gaitMode:1});
    actors(...roster);
    const advance=()=>{
      scenes.step(so.t,.05,roster,0,0,15);
      for (const a of roster) if (a.st) Object.assign(a,{x:a.st.x,z:a.st.z,yaw:a.st.yaw,gaitMode:0});
      return step(.05,false);
    };
    advance();assert.ok(scenes.start('window'));
    let point=false,follow=false,call=false,turn=false,glass=false,reach=false,spot;
    for (let i=0;i<370 && scenes.live.length;i++) {
      const f=advance(),a=byIndex(f,0),b=byIndex(f,1);
      if (b?.[1]===cues.point[0] && b[4]>.6 && b[6]>.01) {
        point=true;
        if (f.faces[0][1]>.28) follow=true;
      }
      if (a?.[1]===cues.beckon[0] && a[4]>.6 && a[6]>.01) {
        call=true;
        if (f.faces[1][1]>.36) turn=true;
      }
      if (kid.act?.name==='touch') spot=kid.act.arg.point;
      if (b?.[1]===cues.touch[0] && b[4]>.6) {
        glass=true;
        assert.deepEqual(b.slice(7),spot);
      }
      if (a?.[1]===cues.reach[0] && a[4]>.55) reach=true;
    }
    assert.deepEqual({point,follow,call,turn,glass,reach},
      {point:true,follow:true,call:true,turn:true,glass:true,reach:true});
    assert.equal(sample(12).gestures,undefined);
    adult.st={scene:'window',peer:kid};
    kid.st={scene:'window',peer:{x:kid.x+2,z:kid.z}};
    kid.hH={x:kid.x,y:.72,z:kid.z};
    adult.act={name:'beckon'};kid.act={name:'point'};
    kid.npc={...kid.npc,guardianUuid:'different'};
    assert.deepEqual(hands(sample(8)),[],'no beckoning at a recycled slot or pointing with a held hand');
    kid.npc.guardianUuid=adult.npc.uuid;
    adult.xg=true;
    assert.deepEqual(hands(sample(6)),[],'a crossing takes precedence over the window');
  }
  // A child looks up first. Parent and child already have the right
  // heading and one shared grip. Only their vertical gaze should change.
  {
    const parent=actor(81,0),kid=actor(82,.42);
    const point={x:.22,y:.7,z:2};
    Object.assign(parent,{yaw:0,gaitMode:1,z:2,hM:1.79,_escort:true,hihK:kid,hH:point,hdY:.85});
    Object.assign(kid,{yaw:0,gaitMode:1,z:1.88,hM:1.13,hih:true,hH:point,hdY:-.9,arch:'kr-child-girl'});
    kid.npc.guardianUuid=parent.npc.uuid;
    actors(parent,kid);
    const look=(dt,who=kid)=>{
      game.npc.simTime=so.t+dt;
      parent._bd=who;parent._bdT=so.t+dt+.25;
      return step(dt,false);
    };
    const pitch=(frame,i)=>{
      const q=frame.faces[i][2];
      return q<.5?-q*.14:(q-.5)*.44;
    };
    const plain=f=>assert.deepEqual(f.faces.map(row=>row[2]),[0,0]);
    for (let i=0;i<10;i++) plain(look(.05));
    parent.chat=kid.chat=1;
    for (let i=0;i<9;i++) plain(look(.05,actor(351,1)));
    const start=look(.05),early=look(.15);
    assert.ok(pitch(early,1)<-.007 && pitch(early,0)<.002,'the child leads');
    let last;
    for (let i=0;i<15;i++) last=look(.05);
    assert.deepEqual(view(),last);
    assert.deepEqual(last.gestures,start.gestures);
    assert.deepEqual(last.faces.map(row=>row[1]),[.85,-.9]);
    assert.ok(pitch(last,0)>.09 && pitch(last,1)<-.034,'meet closer to eye level');
    actors(kid,parent);
    const swapped=look(.05);
    assert.ok(pitch(swapped,1)>.09 && pitch(swapped,0)<-.034);
    actors(parent,kid);
    kid.chat=parent.chat=0;
    assert.ok(pitch(look(.05),0)>.06,'look back smoothly');
    // Resuming partway through a release must not snap the head back.
    for (let i=0;i<5;i++) last=look(.05);
    kid.chat=parent.chat=1;
    assert.ok(Math.abs(pitch(look(.02),0)-pitch(last,0))<.014);
    kid.chat=parent.chat=0;
    for (let i=0;i<14;i++) last=look(.05);
    plain(last);
    kid.chat=parent.chat=1;
    for (let i=0;i<15;i++) last=look(.05);
    parent.xg=true;
    const crossing=look(.05);
    plain(crossing);
    assert.deepEqual(hands(crossing),[0,1]);
    parent.xg=false;
    for (let i=0;i<14;i++) last=look(.05);
    assert.ok(pitch(last,0)>.09);
    kid.npc={...kid.npc};
    plain(look(.05));
    kid.hM=parent.hM;
    for (let i=0;i<15;i++) plain(look(.05));
    kid.hM=NaN;
    plain(look(.05));
    delete game.npc.simTime;
  }
  // npc.js has already chosen who holds hands and written the grip in
  // world space. A nearby stranger, even in the same lane, is not a partner.
  for (const child of [false,true]) {
    const leader=actor(72,0),walker=actor(73,.42),stranger=actor(74,.45);
    leader._escort=child;leader.hihK=walker;walker.hih=true;
    for (const a of [leader,walker,stranger]) Object.assign(a,{yaw:0,gaitMode:1,z:2});
    walker.z=1.88;
    if (child) {
      walker.arch='kr-child-girl';walker.npc.guardianUuid=leader.npc.uuid;
      walker._crossWalk=leader.xg=true;
    } else walker.cmp=leader.npc.uuid;
    const grip={x:.23,y:.72,z:2};
    leader.hH=walker.hH=grip;
    actors(leader,walker,stranger);
    const start=step(.05,false);
    const moving=sample(10);
    assert.deepEqual(hands(moving),[0,1]);
    assert.deepEqual(view(),moving);
    if (child) {
      leader.lrT=so.t;
      globalThis.__koopDetail.frame(game.npc,.05);
      assert.ok(globalThis.__koopDetail.alert(leader));
      assert.deepEqual(hands(step(.05,false)),[0,1],'keep holding hands while looking both ways');
    }
    for (const [i,code,side,,w,,,other,x,y,z] of moving.gestures) {
      assert.equal(code,cues.reach[0]);
      assert.deepEqual([other,side,x,y,z],[1-i,i?1:-1,grip.x,grip.y,grip.z]);
      assert.ok(w>.98 && (byIndex(start,i)?.[4]||0)<.1,'ease into the shared grip');
    }
    actors(walker,stranger,leader);
    const reordered=step(.05,false);
    assert.deepEqual(reordered.gestures.map(g=>[g[0],g[7]]),[[0,2],[2,0]]);
    // Same point in a different tile, including a crossing of x=0.
    for (const p of [leader,walker,stranger,grip,game.st.pos]) { p.x-=.1;p.z+=3000; }
    const shifted=step(.05,false);
    assert.ok(Math.abs(shifted.gestures[0][8]-shifted.actors[2][3]-.23)<1e-9);
    assert.equal(shifted.gestures[1][10],2);
    for (const p of [leader,walker,stranger,grip,game.st.pos]) { p.x+=.1;p.z-=3000; }
    // Following the moving mark puts the second walker about half a
    // metre behind on a straight stretch. Both hands are still in reach.
    walker.z=1.48;grip.z=1.8;
    assert.ok(sample(10).gestures.every(g=>g[4]>.995),'hold on between strides');
    walker.z=1.88;grip.z=2;
    walker.soloCanopy=true;
    assert.equal(step(.05,false).gestures,undefined);
    delete walker.soloCanopy;
    walker.yaw=Math.PI;
    assert.equal(sample(10).gestures,undefined);
    walker.yaw=0;
    assert.deepEqual(hands(sample(10)),[0,2]);
    actors(leader,stranger);
    assert.equal(step(.05,false).gestures,undefined,'no hand reaching for an absent partner');
    actors(leader,walker);
    walker.hH=null;
    assert.equal(sample(10).gestures,undefined);
    walker.hH=grip;walker.npc={...walker.npc,guardianUuid:stranger.npc.uuid};walker.cmp=undefined;
    assert.equal(sample(10).gestures,undefined,'ignore a stale link after reuse');
  }
  {
    game.st.pos.x=0;
    const stall='vd:myeongdong-central:12:34',at=2.4;
    game.npc.simTime=0;
    const seller=Object.assign(actor(361,0),{wt:1e9,stall,_cid:stall});
    const guest=Object.assign(actor(748,2.4),{wt:1e9,stall,_cid:'guest:'+stall,snackAt:at,z:.78});
    guest._umb=seller._umb=0x2b3a55;
    const quiet=()=>assert.equal(view().gestures,undefined);
    actors(guest,seller);
    quiet();
    game.npc.simTime=at-1.5;
    const order=view();
    assert.ok(byIndex(order,0)[6]>0 && byIndex(order,0)[1]===cues.talk_hand[0]);
    assert.ok(order.faces[1][1]<-.1 && !byIndex(order,1)?.[6]);
    for (const [person,key,value] of [[seller,'stallDone',true],[seller,'y',1],
      [seller,'yaw',-Math.PI/2],[seller,'gm',at+2],[guest,'gesture','phone'],
      [guest,'x',3.8],[guest,'ph',1],[guest,'wsPh',true],[guest,'gaitMode',1],[guest,'_cid','guest:elsewhere']]) {
      const old=person[key];person[key]=value;quiet();person[key]=old;
    }
    game.weather={mode:'rain'};quiet();delete game.weather;
    actors(seller,guest);
    game.npc.simTime=at-.48;
    const reply=view(),action=byIndex(reply,0);
    assert.ok(action[6]>0 && [cues.talk_hand[0],cues.give[0]].includes(action[1]));
    assert.ok(!byIndex(reply,1)?.[6]);
    game.npc.simTime=at+1.63;
    quiet(); // reaching the expected time alone cannot create a snack
    guest.hdY=-.23;
    guest.snack=1.63;
    const served=view(),bite=byIndex(served,1);
    assert.ok(Math.abs(served.faces[1][1])<1e-6,'look at the skewer as it reaches the mouth');
    assert.deepEqual(bite.slice(1,5),[cues.snack[0],1,1.63,1]);
    assert.ok(bite[6]>.4 && !byIndex(view(),0));
    actors(guest);
    assert.deepEqual(byIndex(view(),0).slice(1),bite.slice(1),'a guest keeps eating when the seller goes out of view');
    const visual=game.npc.visualPose;
    game.npc.visualPose=()=>[.38*.81,0,so.t,0];
    assert.ok(Math.abs(view().faces[0][2])<1e-6,'the bite uses the neutral pitch');
    game.npc.visualPose=()=>[0,0,so.t,1];
    const mask=byIndex(view(),0);
    assert.ok(mask[1]===cues.snack[0] && !mask[3] && !mask[6],'keep it low with a mask');
    assert.equal(view().faces[0][1],guest.hdY);
    game.npc.visualPose=visual;
    guest.snack+=cues.snack[1];
    assert.ok(Math.abs(byIndex(view(),0)[3]-bite[3])<1e-8);
    guest.carry={};
    assert.equal(byIndex(view(),0)[2],-1,'the cane stays in the right hand');
    guest.sbg=1;quiet();guest.sbg=0;guest.carry=null;
    game.weather={mode:'snow'};quiet();delete game.weather;
    guest.snack=0;quiet();
    // Two neighbouring counters can have different turns at the same
    // instant. Reordering the crowd must not swap the two conversations.
    const stall2=stall+'-2';
    const vendor2={...actor(362,0),wt:1e9,stall:stall2,_cid:stall2,z:1.5};
    const guest2={...actor(749,2.4),wt:1e9,stall:stall2,_cid:'guest:'+stall2,z:1.5,snackAt:at-1};
    game.npc.simTime=at-1.5;
    for (const group of [[guest,vendor2,seller,guest2],[guest2,guest,seller,vendor2]]) {
      actors(...group);
      const frame=view();
      for (const [i,a] of group.entries())
        assert.equal(byIndex(frame,i)?.[6]>0,a===guest || a===vendor2,'speak only to the correct partner');
    }
    // At the full profile's six-actor limit only the closest orders
    // survive. Neither a reused slot nor a rewind keeps its old partner.
    const queue=[];
    for (let i=0;i<8;i++) {
      const id=stall+'-'+i,z=i;
      queue.unshift({...actor(800+i,0),z,wt:1e9,stall:id,_cid:id},
        {...actor(900+i,2.4),z,wt:1e9,stall:id,_cid:'guest:'+id,snackAt:at});
    }
    actors(...queue);
    for (const frame of [view(),view()]) {
      assert.equal(frame.gestures.length,6);
      for (const g of frame.gestures) assert.ok(g[6]>0 && queue[g[0]].snackAt===at);
    }
    actors(seller,guest);
    guest.npc=actor(380,1).npc;
    guest.stall=stall2;guest._cid='guest:'+stall2;
    game.npc.simTime=at-1.7;
    quiet();
    delete game.npc.simTime;
  }
  // Only five of the six nearby slots remain. Keep both hands of the
  // first two pairs, even if the third pair would straddle the limit.
  const near=actor(80,0),far=actor(81,4.5);
  near.z=far.z=3;near.w=far;far.w=near;near.say=true;near.talkT=far.talkT=2;
  const walkers=Array.from({length:4},(_,k)=>{
    const a=actor(82+2*k,0),b=actor(83+2*k,.42);
    a.hihK=b;b.hih=true;b.cmp=a.npc.uuid;
    a.yaw=b.yaw=0;a.z=b.z=4+k;
    a.hH=b.hH={x:.23,y:.72,z:a.z};
    return [a,b];
  }).flat();
  actors(near,far,...walkers);
  const limited=sample(10).gestures;
  assert.deepEqual(limited.map(g=>g[0]),[0,2,3,4,5]);
  // Two pairs are at the edge of the six gestures. Small sideways steps
  // should not repeatedly release the hands of the pair in the picture.
  for (let i=0;i<4;i++) {
    const [a,b]=walkers.slice(i*2,i*2+2);
    const x=[-1,1,-2.6,2.6][i];
    a.x=x-.21;b.x=x+.21;
    a.z=b.z=i<2?4:8;
    a.hH=b.hH={x,y:.72,z:a.z};
  }
  actors(...walkers);
  game.st.pos.x=-.09;
  const [leader,follower,other,kid]=walkers.slice(4);
  const bid=(adult,child)=>{
    delete child.cmp;
    child.npc.guardianUuid=adult.npc.uuid;
    Object.assign(adult,{hM:1.74,_bd:child,_bdT:so.t+3,chat:1,hdY:.9});
    Object.assign(child,{hM:1.19,chat:1,hdY:-.86});
  };
  bid(leader,follower);bid(other,kid);
  let held;
  for (let j=0;j<18;j++) {
    game.npc.simTime=so.t+.05;
    held=step(.05,false);
  }
  assert.ok(held.faces[4][2]>.65);
  assert.deepEqual(held.faces.slice(6).map(f=>f[2]),[0,0],'leave the pair outside the limit alone');
  delete game.npc.simTime;
  const firstPair=hands(sample(10));
  assert.deepEqual(firstPair,[0,1,2,3,4,5]);
  for (const x of [.09,-.09,.09]) {
    game.st.pos.x=x;
    assert.deepEqual(hands(step(.05,false)),firstPair);
    assert.deepEqual(hands(view()),firstPair,'the same frame can be sampled twice');
  }
  game.st.pos.x=.65;
  const nearer=step(.05,false);
  assert.deepEqual(hands(nearer),[0,1,2,3,6,7]);
  assert.ok(byIndex(nearer,6)[4]<.15,'join gently after regaining both slots');
  assert.equal(byIndex(nearer,6)[4],byIndex(nearer,7)[4]);
  assert.ok(byIndex(sample(8),6)[4]>.99);
  game.st.pos.x=0;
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
  actors(shopper(0,10),shopper(1),shopper(2),shopper(3),shopper(4),shopper(5,11));
  assert.deepEqual(step(.04,false).bags,[[0,1],[1,2],[2,3],[3,4]]);
  game.st.pos.x=30;assert.equal(step(.05,false).gestures,undefined,'out of range');
  game.st.pos.x=0;
  {
    const seller=actor(32,0),customer=actor(33,1);
    const role=(a,kind,peer,speaking)=>a.circle={key:'mk:1,1:2',kind,peer,speaking,age:.54,length:2.25,emphasis:true};
    role(seller,'vendor',customer,true);
    role(customer,'customer',seller,false);
    actors(seller,customer);
    const sale=sample(10);
    const arm=(f,i,name)=>assert.equal(byIndex(f,i)?.[1],cues[name][0],name);
    const speaks=(f,i)=>assert.deepEqual((f.gestures||[]).filter(g=>g[6]>0).map(g=>g[0]),[i]);
    speaks(sale,0);arm(sale,0,'talk_both');
    seller.circle.age=customer.circle.age=1.4;
    const thinking=sample(10);
    speaks(thinking,0);arm(thinking,1,'think');
    seller.carry={w:.1};customer.sbg=1;
    const laden=sample(12);
    arm(laden,0,'talk_hand');
    assert.equal(byIndex(laden,0)[2],-1);
    assert.deepEqual(hands(laden),[0]);
    seller.circle.speaking=false; customer.circle.speaking=true;
    const answer=sample(12);
    speaks(answer,1);arm(answer,1,'talk_hand');
    assert.equal(byIndex(answer,1)[2],1);
    const silent=()=>assert.ok(!sample(12).gestures?.some(g=>g[4]||g[6]));
    customer.gesture='phone';silent();
    customer.gesture='none';seller.circle.key='mk:1,1:3';silent();
    seller.circle.key=customer.circle.key;customer.x=4;silent();
    actors(customer);silent();
    seller.carry=null;customer.sbg=0;customer.x=1;
    role(seller,'guardian',customer,false);
    role(customer,'pupil',seller,true);
    customer.npc.age=10;customer.circle.wave=true;customer.gaitMode=-3;
    actors(seller,customer);
    const hello=sample(13);
    speaks(hello,1);assert.ok(!byIndex(hello,1)?.[4],'the base wave keeps its hand');
    customer.circle.wave=false;customer.gaitMode=0;
    arm(sample(14),1,'talk_hand');
  }
  console.log('[PASS] PC conversation turns, third speaker, walking companions, interruptions and distance budgets');
} finally {
  delete globalThis.__koopDetail;delete globalThis.__koopConversations;
  delete globalThis.__seoulsim;delete globalThis.__koopLocalActors;sim.dispose();
}
