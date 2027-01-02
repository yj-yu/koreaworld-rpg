import { sampleEdgeAt } from '../../../src/traffic/road-graph.js';
import { ownOff } from '../../../src/traffic/lanes.js';
import assert from 'node:assert/strict';
import { doorPoint, onBus, setForm } from '../../../public/traffic-ext/bus-doors.js';
import { FORMS } from '../../../public/traffic-ext/bus-forms.js';
import { createBusRiders, createShelterWait } from '../../../public/npc/regional-crowd.js';
import { pedestrianFlow } from '../../../public/npc/walking.js';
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
    assert.ok(globalThis.__koopDetail.alert(person,true),'an approaching car interrupts a handhold');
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
// Use real reciprocal steering. A passer can acknowledge the person
// giving more room, without speaking, changing lanes or getting a new pose.
for (const name of ['mini','full','ultra']) {
  installDetail({budget:profile(name)});
  try {
    const detail=globalThis.__koopDetail;
    const walker=(id,x,z,d)=>({npc:{uuid:'local-'+id},x,y:0,z,d,hs0:id,hs:1,
      spd:d>0?1.3:1.1,gaitMode:1,yaw:d>0?0:Math.PI,gesture:'none'});
    const pos={x:2,y:0,z:1};
    for (const hz of [15,30,60]) {
      const dt=1/hz;
      let acknowledged=false;
      for (const offset of [-.4,.12,.6,1.2]) {
        const flow=pedestrianFlow(()=>true);
        const a=walker(23,0,0,1),b=walker(77,offset,5,-1),people=[a,b];
        let now=0,mutual=false,peak=[0,0],last,rate=0;
        const game={worldFrames:0,st:{mode:'walk',pos,yaw:0},
          camera:{position:pos,quaternion:{x:0,y:0,z:0,w:1},aspect:1.6,fov:65},
          manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},
          npc:{active:people,crowd:[],visualPose:()=>[1,0,hz===30?12:now,0]}};
        // A local replay may step the simulation without drawing the next
        // browser frame. Otherwise, fall back to the source pose clock.
        if (hz===30) globalThis.__seoulsim={so:{t:0}};
        for (let i=0;i<hz*5;i++) {
          now+=dt;
          if (hz===30) globalThis.__seoulsim.so.t=now;
          // Traffic examines the walkers before this step's steering.
          detail.frame(game.npc,dt);
          flow.frame(people,dt);
          for (const p of people) {
            const w=flow.steer(p,0,p.d,p.spd,dt);
            p.x+=w.fx*p.spd*w.scale*dt;
            p.z+=w.fz*p.spd*w.scale*dt;
            p.yaw=Math.atan2(w.fx,w.fz);
          }
          if (a._walk.by===b._walk && b._walk.by===a._walk) mutual=true;
          game.worldFrames++;
          const f=worldFrame(game);
          assert.equal(f.gestures,undefined);
          if (i===hz) {
            assert.deepEqual(worldFrame(game),f,'a second view cannot advance the glance');
            assert.ok(!JSON.stringify(f).includes('local-'));
          }
          for (const [j,angle,q] of f.faces) {
            peak[j]=Math.max(peak[j],Math.abs(angle));
            if (q>.51) acknowledged=true;
            if (last) rate=Math.max(rate,Math.abs(angle-last[j][1])/dt);
          }
          last=f.faces;
        }
        if (name==='mini' || !mutual) assert.deepEqual(peak,[0,0]);
        else assert.ok(Math.min(...peak)>.01 && Math.max(...peak)<.4,'small two-way look');
        assert.equal(mutual,offset!==1.2);
        assert.ok(rate<2 && last.every(row=>Math.abs(row[1])<.003),'return to walking smoothly');
      }
      delete globalThis.__seoulsim;
      assert.equal(acknowledged,name!=='mini');
    }
    // An obstacle proxy can share a steering record's shape, but only
    // two current pedestrians can exchange a glance.
    for (const reason of ['missing','level','talking','companion','crossing','reused','prop','same direction']) {
      const a=walker(31,0,0,1),b=walker(42,.6,2,-1);
      const w=a._walk={tick:1,headingX:0,headingZ:1,lean:.3,scale:1};
      b._walk=w.by={tick:1,headingX:0,headingZ:reason==='same direction'?1:-1,lean:.3,scale:1,by:w};
      if (reason==='level') b.y=1;
      if (reason==='talking') b.talkT=1;
      if (reason==='companion') a._cp=b;
      if (reason==='crossing') b.xg=1;
      if (reason==='prop') delete b.npc;
      detail.frame({active:reason==='missing'?[a]:[a,b]},.05);
      if (reason==='reused') b.npc={uuid:'another'};
      for (const t of [1,1.3,1.6]) assert.equal(detail.react(a,t,0,0,0,pos),undefined,reason);
    }
    if (name!=='mini') {
      const a=walker(31,0,0,1),b=walker(42,.6,2,-1);
      const w=a._walk={tick:1,headingX:0,headingZ:1,lean:.3,scale:.6};
      b._walk=w.by={tick:1,headingX:0,headingZ:-1,lean:.1,scale:1,by:w};
      for (let i=0;i<12;i++) {
        detail.frame({active:[a,b]},.05);
        assert.equal(detail.react(b,2+i*.05,0,0,0,pos),undefined,'no answer to an unseen glance');
      }
    }
    if (name!=='mini') for (const next of ['talkT','_cp','st','_rd']) {
      const a=walker(31,0,0,1),b=walker(42,.6,2,-1);
      const w=a._walk={tick:1,headingX:0,headingZ:1,lean:.3,scale:1};
      const q=b._walk={tick:1,headingX:0,headingZ:-1,lean:.3,scale:1};
      detail.frame({active:[a,b]},.05);
      w.by=q; q.by=w;
      detail.react(a,1,0,0,0,pos);
      assert.equal(detail.react(a,1.4,0,0,0,pos),undefined,'no simulation step, no new pose');
      for (let i=0;i<8;i++) detail.frame({active:[a,b]},.05);
      assert.ok(detail.react(a,1.4,0,0,0,pos)?.[0]>.05,'first passing step');
      a[next]=1;
      assert.equal(detail.react(a,1.5,0,0,0,pos),undefined,next+' owns the face immediately');
    }
  } finally { delete globalThis.__seoulsim; delete globalThis.__koopDetail; }
}

// Run the actual steering choice through the PC reader. A pair headed
// into a narrow gap should not walk differently because somebody looked.
function passing(name,reverse,interrupt,path='head') {
  const cross=path==='corner',along=path==='overtake';
  installDetail({budget:profile(name)});
  try {
    const detail=globalThis.__koopDetail;
    const flow=pedestrianFlow(()=>true),dt=1/30;
    const make=(id,side)=>({npc:{uuid:'passer-'+id},x:side*.08,y:1,z:side*2.64,
      yaw:side<0?0:Math.PI,hs0:id,hs:1,gaitMode:1,gesture:'none'});
    const a=make(7,-1),b=make(8,1),order=reverse?[b,a]:[a,b],pos={x:0,y:1,z:0};
    if (along) Object.assign(b,{z:.06,yaw:0});
    if (cross) Object.assign(b,{x:2.6,z:.08,yaw:-Math.PI/2});
    const game={worldFrames:0,st:{mode:'walk',pos,yaw:0},
      camera:{position:pos,quaternion:{x:0,y:0,z:0,w:1},aspect:1.6,fov:60},
      manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},
      npc:{active:order,crowd:[],visualPose:()=>[0,0,game.worldFrames*dt,0]}};
    const frames=[],looks=[];
    for (let i=0;i<(along?210:99);i++) {
      flow.frame(order,dt);
      for (const p of order) {
        const speed=along ? (p===a?1.65:.95) : (p===a?1.21:1.28);
        const west=cross && p===b;
        const {fx,fz,scale}=flow.steer(p,west?-1:0,west?0:along||p===a?1:-1,speed,dt);
        p.x+=fx*dt*speed*scale;
        p.z+=fz*dt*speed*scale;
        const yaw=Math.atan2(fx,fz)-p.yaw;
        p.yaw+=Math.atan2(Math.sin(yaw),Math.cos(yaw))*7*dt;
      }
      game.worldFrames++;
      if (interrupt) interrupt(i,a,b,game);
      detail?.frame(game.npc,dt);
      const sample=worldFrame(game);
      assert.equal(faceBlock(sample).length,88);
      if (i===39 || along && Math.abs(a.z-b.z)<.2) {
        const original=structuredClone(order);
        assert.deepEqual(worldFrame(game),sample,'read twice on the same simulation tick');
        assert.deepEqual(order,original);
        assert.ok(!JSON.stringify(sample).includes('passer-'));
      }
      frames.push([a.x,a.z,b.x,b.z]);
      const faces=sample.faces.map(f=>f.slice(1,4));
      looks.push(reverse?faces.reverse():faces);
    }
    return {frames,looks};
  } finally { delete globalThis.__koopDetail; }
}
const quiet=pose=>pose.every(n=>!n);
const reference=passing('shared',false);
assert.ok(reference.looks.flat().every(quiet));
assert.deepEqual(passing('mini',false),reference);
for (const name of ['full','ultra']) {
  const {frames,looks}=passing(name,false);
  assert.deepEqual(frames,reference.frames);
  assert.deepEqual(passing(name,true),{frames,looks},'neither role depends on who was drawn first');
  const first=looks.findIndex(([face])=>!quiet(face));
  const reply=looks.findIndex(([,face])=>!quiet(face));
  assert.ok(first>0 && reply>=first+4 && reply<=first+9);
  assert.ok(looks.some(([a,b])=>a[0]>.1 && b[0]>.1 && b[1]>.59));
  assert.ok(looks.every(([a])=>a[1]===0),'one answering nod');
  assert.ok(looks.slice(65).flat().every(quiet),'eyes ahead once past');
  const atCorner=passing(name,false,null,'corner');
  assert.deepEqual(atCorner,passing(name,true,null,'corner'));
  assert.ok(atCorner.looks.some(([a,b])=>a[0]>.1 && b[0]<-.1),'look across a crossing path');
  assert.ok(atCorner.looks.slice(65).flat().every(quiet));
}
// A walker passing from behind can see the person ahead first.
// Wait for the actual pass before answering. Keep the web trajectory.
const overtake=(name,reverse=false,interrupt)=>passing(name,reverse,interrupt,'overtake');
const file=overtake('shared');
assert.ok(file.looks.flat().every(quiet));
assert.deepEqual(overtake('mini'),file);
const abreast=file.frames.findIndex(([,az,,bz])=>az>=bz);
for (const name of ['full','ultra']) {
  const {frames,looks}=overtake(name);
  assert.deepEqual(frames,file.frames);
  assert.deepEqual(overtake(name,true),{frames,looks});
  const start=looks.findIndex(([a])=>a[0]>.01),reply=looks.findIndex(([,b])=>b[0]<-.01);
  assert.ok(start>0 && start<abreast && reply>=abreast && reply<abreast+7);
  assert.ok(looks.some(([a])=>a[0]>.15) && looks.some(([,b])=>b[0]<-.1));
  assert.ok(looks.flat().every(([,tilt,smile])=>!tilt && !smile));
  assert.ok(looks.slice(abreast+23).flat().every(quiet));
}
for (const stop of [
  b=>{ b.wsPh=1; },
  b=>{ b._walk.by={}; },
  b=>{ b.npc={uuid:'new-walker'}; },
  b=>{ b._crossWalk=true; }
]) {
  const {looks}=overtake('full',false,(i,a,b)=>{ if (i===abreast-2) stop(b); });
  assert.ok(looks.slice(0,abreast-2).some(([a])=>a[0]>.05));
  assert.ok(looks.slice(abreast-2).flat().every(quiet));
}
// A missing partner, a different level, an interruption, another body
// or a new occupant of a pooled slot must release both faces.
for (const change of [
  b=>{ b.xg=1; },
  b=>{ b.lrT=1; },
  b=>{ b._rd=1; },
  b=>{ b.nodWeight=.3; },
  b=>{ b.stall={}; },
  b=>{ b.gesture='phone'; },
  b=>{ b.act={name:'photo'}; },
  b=>{ b.npc={uuid:'replacement'}; },
  b=>{ b.y+=2; },
  b=>{ b.z+=24; },
  (b,game)=>{ game.st.pos.x+=23; },
  (b,game)=>{ game.npc.life={n:{uuid:'another-owner'}}; }
]) {
  const {looks}=passing('full',false,(i,a,b,g)=>{ if (i===38) change(b,g); });
  assert.ok(looks.slice(0,38).flat().some(face=>!quiet(face)));
  assert.ok(looks.slice(38).flat().every(quiet));
}
console.log('[PASS] Passing walkers exchange a glance once, then yield to the original poses');
// Keep the shelter's real standing spots, including its offset and yaw.
// The second person walks the last metre and checks the time first.
function settle(name,reverse=false,change) {
  const fps=30;
  const people=Array.from({length:2},(_,i)=>({
    npc:{uuid:'rider-'+i},x:-3-i*.3,z:4+i*.2,y:1,hs0:7*i,hs:1,gaitMode:0
  }));
  const wait=createShelterWait(null,{seoul:1});
  for (let t=1;t<=24;t++) wait.frame(1,t,18.2,[{x:-2,z:4,tx:1,tz:0}],[],people,{px:0,pz:0,unseen:()=>true});
  const [a,b]=people,active=reverse?[b,a]:[a,b];
  for (const p of people) Object.assign(p,{x:p.st.x,z:p.st.z,yaw:p.st.yaw});
  const eye={x:0,y:1,z:0},dt=1/fps;
  const game={worldFrames:0,st:{mode:'walk',pos:eye,yaw:0},
    camera:{position:eye,quaternion:{x:0,y:0,z:0,w:1},aspect:1.6,fov:60},
    manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},
    npc:{active,crowd:[],visualPose:()=>[0,0,game.worldFrames*dt,0],life:{n:{uuid:'viewer'}}}};
  const rows=[];
  installDetail({budget:profile(name)});
  try {
    for (let i=0;i<fps*8;i++) {
      const time=i*dt;
      b.z=b.st.z+Math.max(0,1-time);
      b.gaitMode=time<1 ? 1 : 0;
      b.gesture=time>=1 && time<5 ? 'watch' : 'none';
      game.worldFrames++;
      if (change) change(i,a,b,game,wait);
      globalThis.__koopDetail?.frame(game.npc,dt);
      const sample=worldFrame(game);
      if (i===Math.round(fps*5.55)) {
        assert.deepEqual(worldFrame(game),sample);
        assert.ok(!JSON.stringify(sample).includes('rider-'));
      }
      const faces=sample.faces.map(f=>f.slice(1,4));
      rows.push(reverse?faces.reverse():faces);
    }
  } finally { delete globalThis.__koopDetail; }
  return rows;
}
for (const name of ['shared','mini']) assert.ok(settle(name).flat().every(quiet));
for (const name of ['full','ultra']) {
  const rows=settle(name);
  assert.deepEqual(settle(name,true),rows);
  assert.ok(rows.slice(0,150).flat().every(quiet),'finish looking at the watch');
  const start=rows.findIndex(([a])=>a[0]<-.02),reply=rows.findIndex(([,b])=>b[0]>.02);
  assert.ok(start>150 && reply-start>=6 && reply-start<16);
  assert.ok(rows.some(([,b])=>b[1]>.5),'small answering nod');
  assert.ok(rows.slice(191).flat().every(quiet));
}
for (const change of [
  a=>{ a._rd=11; },
  (a,b,g,wait)=>{
    // A bus just opened its door, before the first person steps out.
    const bus={slot:2,active:true,isBus:true,len:11,spawnN:1,doorAt:1,_dw:10,
      edge:{id:3},motion:[0,0,9,0,0,0,4,0,1]};
    wait.frame(.05,25,18.2,[{x:-2,z:4,tx:1,tz:0}],[bus],[a,b],{px:0,pz:0,unseen:()=>true});
    assert.equal(wait.stats.calls,1);
    assert.equal(a._rd,10);
    assert.equal(b._rd,10);
    a.yaw=a.st.yaw;
    b.yaw=b.st.yaw;
  },
  a=>{ a.wsPh=true; },
  a=>{ a.npc={uuid:'replacement'}; },
  a=>{ a.y+=3; },
  a=>{ a.st={...a.st}; },
  a=>{ a.st.qk.line.reverse(); },
  a=>{ a.st.qk.line.shift(); },
  (a,b,g)=>{ g.npc.life.n.uuid='changed'; },
  (a,b,g)=>{ g.st.pos.x+=30; }
]) {
  const rows=settle('full',false,(i,a,b,g,w)=>{ if (i===157) change(a,b,g,w); });
  assert.ok(rows.slice(150,157).some(([a])=>a[0]<-.02));
  assert.ok(rows.slice(157).flat().every(quiet));
}
console.log('[PASS] Neighbours at a bus shelter acknowledge an arrival, wait for idle gestures and stop at boarding');

// Take a real door, detour and exit from the bus managers. The person
// who made room keeps their place while the first passenger steps down.
function steppingOff(name,reverse=false,change,fps=30) {
  const bus={slot:7,active:true,isBus:true,kind:'bus',spawnN:1,doorAt:91,len:FORMS.metro.len,
    edge:{id:3,stopS:5},_dw:10,motion:[5,0,10,0,101,0,217,0,1]};
  setForm(bus,FORMS.metro);
  const [x,z]=doorPoint(bus,0,1.95),spot=[{x:x-1.1,z:z-1.5,tx:0,tz:1}];
  const ctx={px:x,pz:z,unseen:()=>true,ok:(x,z)=>onBus(bus,x,z)[0]<2.65};
  const riders=createBusRiders({seoul:1}),wait=createShelterWait(riders,{seoul:1});
  riders.env={h:18.2,pavement:ctx.ok};
  const people=Array.from({length:12},(_,i)=>({
    x:x+50+i,z:z+20,y:0,spd:1.3,hs0:(10+i)*7+161,npc:{uuid:'board-'+i},gaitMode:0,yaw:0
  }));
  for (let t=1;t<=90;t++) wait.frame(1,t,18.2,spot,[],people,ctx);
  for (const a of people) if (a.st) { a.x=a.st.x; a.z=a.st.z; }
  wait.spots[0].t=90;
  const eye={x:x-2,y:0,z:z-2},dt=1/fps;
  const game={worldFrames:0,st:{mode:'walk',pos:eye,yaw:0},
    camera:{position:eye,quaternion:{x:0,y:0,z:0,w:1},aspect:1.6,fov:60},
    manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},
    npc:{active:[],crowd:[],visualPose:()=>[0,0,game.worldFrames*dt,0],life:{n:{uuid:'viewer'}}}};
  installDetail({budget:profile(name)});
  let a,b;
  const rows=[];
  try {
    for (let i=0;i<4*fps;i++) {
      riders.frame(dt,91+i*dt,[bus],people,ctx);
      wait.frame(dt,91+i*dt,18.2,spot,[bus],people,ctx);
      bus.motion[2]-=dt;
      a??=people.find(p=>p._rd===2 && !p.ab);
      if (!a) continue;
      b??=people.find(p=>p.st?.side && p.st.avoid===a._rb.exit &&
        p.st.z<z && p.st.z>z-1 && p._rd===10);
      assert.ok(b);
      Object.assign(b,{x:b.st.x,z:b.st.z,yaw:b.st.yaw,y:0});
      a.gaitMode=1; a.y=0;
      a.x-=a.spd*dt;
      if (a.x<a.pts[2]) a.vi=2;
      game.npc.active=reverse?[b,a]:[a,b];
      game.worldFrames++;
      if (change) change(i,a,b,game);
      globalThis.__koopDetail?.frame(game.npc,dt);
      const sample=worldFrame(game);
      if (i===2*fps) {
        assert.deepEqual(worldFrame(game),sample);
        assert.ok(!JSON.stringify(sample).includes('board-'));
      }
      const faces=sample.faces.map(f=>f.slice(1,4));
      rows.push({i,step:a.buskLift,faces:reverse?faces.reverse():faces,x:a.x,z:a.z});
    }
  } finally { delete globalThis.__koopDetail; }
  return rows;
}
const neutral=steppingOff('shared');
assert.ok(neutral.some(r=>r.step>0) && neutral.every(r=>r.faces.every(quiet)));
assert.deepEqual(steppingOff('mini'),neutral);
for (const name of ['full','ultra']) for (const fps of [15,30,60]) {
  const rows=steppingOff(name,false,null,fps);
  assert.deepEqual(steppingOff(name,true,null,fps),rows);
  if (fps===30) assert.deepEqual(rows.map((r,i)=>({...r,faces:neutral[i].faces})),neutral);
  const first=rows.find(r=>!quiet(r.faces[0])),reply=rows.find(r=>!quiet(r.faces[1]));
  assert.ok(first && reply && reply.i-first.i>=.2*fps && reply.i-first.i<=.42*fps);
  assert.ok(rows.every(r=>!(r.step>0) || r.faces.every(quiet)));
  assert.ok(rows.some(r=>r.faces[0][0]<-.15 && r.faces[0][1]>.55));
  assert.ok(rows.some(r=>r.faces[1][1]>.53));
  assert.ok(rows.filter(r=>r.i>first.i+fps).every(r=>r.faces.every(quiet)));
}
for (const change of [
  (a,b)=>{ b.wsPh=true; },
  (a,b)=>{ b.npc={uuid:'different'}; },
  (a,b)=>{ b.y=3; },
  (a,b)=>{ b.st.avoid={...b.st.avoid}; },
  (a,b)=>{ b.st.side=null; },
  a=>{ a.lrT=1; },
  a=>{ a.pts=a.pts.slice(); },
  (a,b,g)=>{ g.st.pos.x+=30; },
  (a,b,g)=>{ g.npc.life.n.uuid='different'; }
]) {
  const rows=steppingOff('full',false,(i,a,b,g)=>{ if (i===57) change(a,b,g); });
  assert.ok(rows.some(r=>r.i<57 && !quiet(r.faces[0])));
  assert.ok(rows.filter(r=>r.i>=57).every(r=>r.faces.every(quiet)));
}
console.log('[PASS] A passenger thanks the neighbour who made room at the same door');
await import('./test-conversations.mjs');
