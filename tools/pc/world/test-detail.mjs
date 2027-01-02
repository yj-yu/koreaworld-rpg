import { sampleEdgeAt } from '../../../src/traffic/road-graph.js';
import { ownOff } from '../../../src/traffic/lanes.js';
import assert from 'node:assert/strict';
import { profile,installDetail,attachDetail } from './detail.mjs';

assert.equal(profile('auto',8,16*2**30).name,'mini');
assert.equal(profile('auto',10,32*2**30).name,'full');
assert.equal(profile('auto',32,64*2**30).name,'ultra');
assert.equal(profile('mini',32,64*2**30).name,'mini');
assert.throws(()=>profile('unlimited'));
assert.equal(globalThis.__koopDetail,undefined);
installDetail({budget:profile('shared')});
assert.equal(globalThis.__koopDetail,undefined);
await assert.rejects(()=>attachDetail({},'https://example.invalid/',profile('full')),/loopback/);
const limit=14, car={motion:[0,10,0,0,0,0,0,0,1],edge:{L:100},len:4,wid:2};
for (const name of ['mini','full','ultra']) {
  const budget=profile(name);
  installDetail({budget});
  try {
    const detail=globalThis.__koopDetail;
    for (const k of ['police','blueBus','greenBus','ambulance','taxi','delivery','garbage','coach','schoolvan'])
      assert.equal(detail.count(k,12),12);
    assert.equal(detail.count('ev',4),4*budget.cars);
    const check=(x,z,vx=0,vz=0,y=0,extras={},driver=car)=>{
      const a={x:x-.1*vx,y,z:z-.1*vz,...extras};
      const roster={active:[a],crowd:[a]};
      detail.frame(roster,.1);
      a.x=x; a.z=z;
      detail.frame(roster,.1);
      return detail.approach(driver,limit);
    };
    assert.equal(check(0,12,0,0,6),limit,'overpass');
    assert.equal(check(0,12,0,0,-4),limit,'tunnel');
    assert.equal(check(0,12,0,0,0,{ab:true}),limit,'already on a bus');
    assert.equal(check(0,12,0,0,0,{}, {...car,edge:{L:5}}),limit,'past a turn');
    assert.equal(check(0,6,0,4,0,{}, {...car,edge:{L:5}}),limit,'leaves the approach before contact');
    assert.ok(check(0,8,0,-4,0,{}, {...car,edge:{L:5}})<limit,'runs into the approach before the turn');
    assert.ok(check(0,25,0,-4)<limit,'closes distance from beyond the old forward range');
    assert.equal(check(0,-3),limit,'behind vehicle');
    assert.equal(check(3.5,12,1.6),limit,'walking away');
    assert.equal(check(3.5,12),limit,'waiting on pavement');
    assert.equal(check(0,4),0,'immediate stop');
    assert.ok(check(3.5,12,-2)<limit,'moving into lane');
    assert.ok(check(-3.5,12,2)<limit,'other side');
    assert.equal(check(3.5,12,-30),limit,'teleport');
    assert.equal(check(3.5,12,-2,0,0,{}, {...car,pursuit:true}),limit,'special mission');
    const transverse={...car,motion:[0,10,0,0,-10,0,-22,-1,0]};
    assert.ok(check(-22,-25,0,2,0,{},transverse)<limit,'westbound, negative tile');
    assert.equal(detail.stats.tracks,1);
    assert.equal(detail.approach(transverse,0),0,'never release a red light');
    const distant={...car,motion:[0,8,0,0,0,0,0,0,1]};
    const value=check(6,28,-1.7,0,0,{},distant);
    assert.equal(value<limit,name==='ultra','long horizon');
    assert.throws(()=>installDetail({budget}),/already/);
    console.log(name,detail.stats);
  } finally {
    delete globalThis.__koopDetail;
  }
}
console.log('[PASS] Original service counts, pedestrian prediction, decks, turns and red lights');

// Deliberately use the game's own road and lane readers. On this eastbound
// bend, the tangent continues north across an empty pavement.
const corner={pts:[0,0,0,10,24,10],cumLen:[0,10,34],L:34,w:7,ow:true};
const turning={...car,lane:0,edge:corner,lo:-1.75,motion:[0,10,0,0,1.75,0,0,0,1]};
assert.equal(ownOff(turning,corner,0),turning.lo);
const original=structuredClone(turning);
for (const name of ['mini','full','ultra']) {
  installDetail({budget:profile(name)});
  try {
    const {frame,approach,react,stats}=globalThis.__koopDetail;
    const sense=(x,z,vz=0,y=0,driver=turning,extras={},sampler=sampleEdgeAt)=>{
      const person={x,y,z:z-.1*vz,yaw:-Math.PI/2,...extras};
      const roster={active:[person],crowd:[person]};
      frame(roster,.1,sampler,ownOff);
      person.z=z;
      frame(roster,.1,sampler,ownOff);
      const cap=approach(driver,limit);
      frame(roster,.1,sampler,ownOff);
      return {person,roster,cap};
    };
    assert.equal(sense(1.75,15).cap,limit,'sidewalk beyond the bend');
    assert.equal(sense(7,11.75).cap,limit,'opposite lane');
    assert.equal(sense(7,12,2.1).cap,limit,'moving away');
    assert.ok(sense(7,12,-2.1).cap<limit,'walking into this lane');
    assert.ok(sense(7,4,2.1).cap<limit,'walking in from the other side');
    assert.equal(sense(7,8.25,0,5).cap,limit,'walking above');
    const ramp={...turning,edge:{...corner,ys:[0,3,7.8]}};
    assert.ok(sense(7,8.25,0,4.4,ramp).cap<limit,'on the rising ramp');
    assert.equal(sense(7,8.25,0,0,ramp).cap,limit,'under the rising ramp');
    assert.equal(sense(7,8.25,0,0,{...turning,sr:true}).cap,limit);
    assert.equal(sense(7,8.25,0,0,{...turning,cv:[1]}).cap,limit,'active junction manoeuvre');
    assert.equal(sense(7,8.25,0,0,turning,{},null).cap,limit,'pre-sampler game');
    assert.equal(sense(7,8.25,0,0,{...turning,pursuit:true},{},()=>{throw Error('sampling special service')}).cap,limit);
    const blocked=sense(7,8.25,0,0,turning,{lrT:1});
    assert.equal(react(blocked.person,30,0,.2,0),undefined,'scripted crossing');
    const {person,roster,cap}=sense(7,8.25,0,0,turning,{npc:{uuid:'walker'}});
    assert.ok(cap>0 && cap<limit);
    const before=structuredClone(person);
    const face=()=>react(person,70,0,.25,.1);
    const first=face();
    assert.ok(first[0]<-.3 && first[0]>-.92);
    assert.deepEqual(first.slice(1),[.25,.1]);
    assert.deepEqual(first,face(),'view sampling must not integrate again');
    assert.deepEqual(person,before);
    assert.equal(react(person,70,.7,.25,.1),undefined,'authored turn');
    for (const state of ['chat','say','wv','nodWeight','gesture','wsPh','ab','sit']) {
      person[state]=1;
      assert.equal(face(),undefined,state);
      delete person[state];
    }
    for (let i=0;i<16;i++) frame(roster,.1,sampleEdgeAt,ownOff);
    assert.equal(face(),undefined,'return to original pose');
    approach(turning,limit);
    person.npc.uuid='next-owner';
    frame(roster,.1,sampleEdgeAt,ownOff);
    assert.equal(face(),undefined,'pooled actor');
    assert.ok(stats.paths>0 && stats.risks>0);
    assert.deepEqual(turning,original);
    console.log('[PASS] Curved lane, ramp, pedestrian glance and gesture priority',name);
  } finally {
    delete globalThis.__koopDetail;
  }
}

// A real contact, including the instant the helping hand is taken.
// Bystanders already busy, looking away or upstairs keep their pose.
for (const name of ['mini','full','ultra']) {
  installDetail({budget:profile(name)});
  try {
    const {frame,react}=globalThis.__koopDetail,viewer={x:0,y:0,z:0};
    const down={npc:{uuid:'fallen'},x:1,y:0,z:2,kdT:4,shv:{fall:true,t:.1}};
    const observer={npc:{uuid:'near'},x:0,y:0,z:0,yaw:0};
    const roster={active:[down,observer],crowd:[down]};
    const look=(a,t)=>react(a,t,0,0,0,viewer);
    frame(roster,.1);
    look(observer,1);
    down.shv.t=1.2;
    frame(roster,.1);
    const concerned=look(observer,1.8);
    if (name==='mini') { assert.equal(concerned,undefined); continue; }
    assert.ok(concerned[0]>.25 && concerned[1]>.6 && concerned[2]<-.2);
    for (const busy of [{y:3},{z:-5},{yaw:Math.PI},{wv:1},{talkT:2},{act:{name:'photo'}}]) {
      assert.equal(look({...observer,...busy},1.8),undefined);
    }
    down.shv.held=()=>{throw Error('a glance does not need hand coordinates')};
    frame(roster,.1);
    look(observer,1.9);
    const helped=look(observer,2.4);
    assert.ok(helped[2]>-.01 && helped[0]>0 && helped[0]<concerned[0]);
    down.kdT=0;
    frame(roster,.1);
    assert.equal(look(observer,3.35),undefined);
    assert.equal(down.shv.t,1.2);
    console.log('[PASS] Nearby witness, fall, helping hand and recovery',name);
  } finally { delete globalThis.__koopDetail; }
}

// A real exchange is already paired by the game. No search through the
// crowd, second social decision, or conversational data in the packet.
const {worldFrame}=await import('./frame.mjs');
const {faceBlock}=await import('./faces.mjs');
// Two moving walkers cross a bin boundary. Only the native facial layer
// gets a cue. Heading, style, the actor list and original positions survive.
for (const name of ['shared','mini','full','ultra']) {
  installDetail({budget:profile(name)});
  try {
    const detail=globalThis.__koopDetail;
    const pos={x:12,y:1,z:-14},me={uuid:'owner'};
    const walker=(id,x,z,yaw)=>({npc:{uuid:id},x,y:1,z,yaw,hs:1,gaitMode:1,hs0:3,gesture:'none'});
    const a=walker('walker-a',11.65,-13.4,0),b=walker('walker-b',12.35,-10.6,Math.PI);
    const game={worldFrames:1,st:{mode:'walk',pos,yaw:0},
      camera:{position:pos,quaternion:{x:0,y:0,z:0,w:1},aspect:1.6,fov:60},
      manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},
      npc:{life:{n:me},active:[a,b],crowd:[a],visualPose:()=>[0,0,now,0]}};
    let now=12;
    function step() {
      a.z+=.11; b.z-=.11; now+=.1;
      const before=structuredClone([a,b]);
      detail?.frame(game.npc,.1);
      const frame=worldFrame(game);
      assert.deepEqual([a,b],before);
      assert.equal(faceBlock(frame).length,88);
      assert.deepEqual(frame,worldFrame(game));
      assert.ok(!JSON.stringify(frame).includes('walker-'));
      return frame.faces[0][1];
    }
    assert.equal(step(),0);
    assert.equal(step(),0);
    const yaw=step();
    if (name==='shared'||name==='mini') { assert.equal(yaw,0); continue; }
    assert.ok(yaw>.07 && yaw<.45);
    assert.equal(detail.stats.encounters,2,'one encounter per actor despite repeated reads');
    assert.equal(detail.stats.tracks,2);
    a.wv=1;
    assert.equal(step(),0,'wave');
    delete a.wv;
    assert.equal(step(),0);
    assert.ok(step()>.07);
    me.uuid='other-body';
    assert.equal(step(),0,'body switch');
    assert.ok(step()>.07);
    now=0;
    assert.equal(step(),0,'clock wrap');
    a.npc.uuid='reused';
    assert.equal(step(),0,'recycled actor');
    for (let i=0;i<15;i++) step();
    assert.equal(step(),0,'after passing');
    const probe=(peer,extras={})=>{
      const left=walker('left',0,0,0),right=walker('right',.6,2,Math.PI);
      Object.assign(left,extras);
      Object.assign(right,peer);
      for (let i=0;i<6;i++) {
        left.z+=.1; right.z+=peer.dz??-.1;
        detail.frame({active:[left,right]},.1);
        assert.equal(detail.react(left,i*.1,0,0,0,left,'player'),undefined);
      }
    };
    probe({y:4}); probe({z:-2}); probe({x:2}); probe({dz:.1}); probe({dz:0});
    probe({npc:{uuid:'player'}}); probe({talkT:2}); probe({ab:true}); probe({xg:true});
    probe({}, {act:{kind:'photo'}}); probe({}, {yaw:Math.PI});
    console.log('[PASS] Predicted close pass, crossing bins, gesture priority, identity and release',name);
  } finally { delete globalThis.__koopDetail; }
}
for (const name of ['shared','mini','full','ultra']) {
  installDetail({budget:profile(name)});
  try {
    const pos={x:0,y:1,z:0}, me={uuid:'viewer'};
    const make=(id,x,yaw)=>({npc:{uuid:id},x,y:1,z:2,yaw,hs:1,gaitMode:0,hs0:3,gesture:'none',talkT:5});
    const a=make('private-speaker',0,0),b=make('private-peer',.6,Math.PI);
    b.z=3.5;
    a.w=b; b.w=a; a.say='unpublished line';
    const game={worldFrames:1,st:{mode:'walk',pos,yaw:0},
      camera:{position:pos,quaternion:{x:0,y:0,z:0,w:1},aspect:1.6,fov:60},
      manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},
      npc:{life:{n:me},active:[a,b],crowd:[b],visualPose:()=>[0,0,now,0]}};
    let now=1;
    const sample=t=>{now=t;const frame=worldFrame(game);assert.equal(faceBlock(frame).length,88);return frame;};
    const original=structuredClone(a),first=sample(1),speaker=sample(1.35),listener=sample(1.86);
    assert.deepEqual(first.actors,listener.actors);
    assert.deepEqual(first.gait,listener.gait);
    assert.deepEqual(listener,sample(1.86),'reading the same frame twice');
    assert.deepEqual(a,original);
    assert.ok(!JSON.stringify(listener).match(/private-|unpublished/));
    const tilt=q=>q<.5?-q*.14:(q-.5)*.44;
    const lean=(f,i)=>0+tilt(f.faces[i][2]);
    if (name==='mini'||name==='shared') {
      assert.equal(lean(speaker,0),0);
      assert.equal(lean(listener,1),0);
      continue;
    }
    assert.ok(lean(speaker,0)>.015 && lean(speaker,1)===0);
    assert.ok(lean(listener,1)>.025 && listener.faces[1][1]>0);
    a.lauW=.5;
    const laugh=sample(2.05);
    assert.equal(lean(laugh,0),0);
    assert.ok(sample(2.84).faces[1][3]>.2,'listener returns a laugh after a delay');
    a.lauW=0;
    a.say='';b.say='reply';
    sample(3);
    assert.ok(lean(sample(3.84),0)>.025,'roles swap');
    a.nodWeight=.4;
    assert.equal(lean(sample(3.9),0),0,'the authored nod wins');
    delete a.nodWeight;
    b.w=null;
    assert.deepEqual(sample(4).faces[0].slice(1,4),[0,0,0],'no stale partner');
    a.w=pos;a.yaw=Math.PI-.25;
    sample(4.1);
    assert.ok(lean(sample(4.95),0)>.03,'listening to the player');
    me.uuid='switched';
    assert.deepEqual(sample(5).faces[0].slice(1,4),[0,0,0],'new body');
    a.talkT=0;a.ntX=.5;
    sample(5.1);
    assert.ok(lean(sample(5.7),0)<-.02,'making room for the player');
    a.ntX=0;
    assert.ok(Math.abs(lean(sample(6.3),0))<.002);
    a.ntZ=.7;
    sample(6.4);
    assert.ok(lean(sample(7),0)<-.02);
    a.npc.uuid='reused';
    assert.equal(lean(sample(7.1),0),0,'pooled pedestrian');
    for (const extra of [{wv:1},{gesture:'photo'},{wsPh:true},{y:4},{ab:true},{kdT:1},{xg:1}]) {
      const person={...a,...extra};
      const react=globalThis.__koopDetail.react;
      react(person,1,0,0,0,pos);
      assert.equal(react(person,1.6,0,0,0,pos),undefined);
    }
    console.log('[PASS] Speaker, listener, shared laughter, passing and body switch',name);
  } finally { delete globalThis.__koopDetail; }
}
