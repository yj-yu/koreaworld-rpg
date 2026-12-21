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
