// Feed the actual outgoing look to a fresh receiver. No server or GPU is needed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setImmediate as tick } from 'node:timers/promises';
import * as THREE from 'three';
import { getSh, lruG } from '../src/streamer.js';
import { airports } from '../public/airports/layout.js';
import { flightRoom, passengerTrip, period, schedule } from '../public/airports/service.js';
import { seatPeer,standPeer } from '../public/online/seated.js';
import { seats } from '../public/airports/cabin.js';
import { aircrew, attitude, flightPose } from '../public/online/aircrew.js';
import { createOnline } from '../public/online/univ-online.js';
import { collection } from '../public/avatar/collection.js';
import { personDouble } from './helpers/person-double.mjs';

const element = () => ({
  style: {}, classList: { add() {}, toggle() {} }, children: [],
  querySelector: element, appendChild() {}, remove() {}, addEventListener() {},
  getContext: () => ({ measureText: () => ({ width: 60 }), beginPath() {}, rect() {}, fill() {}, fillText() {} }),
});
globalThis.addEventListener = () => {};
globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element, addEventListener() {} };
const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
globalThis.fetch = async p => new Response(read(p));
globalThis.__koopLib = { THREE, lruG, getSh, ldJ: () => null, mkEl: element };
const AV = await import('../public/avatar/avatar.js');
await AV.loadAvatarMeta();
AV.setAvatarUi(JSON.parse(read('data/world-static.json')).avatarUi);
const manager = () => AV.createAvatarManager({ st: {}, skins: { casual: new THREE.Group() } });
const sender = manager();
const scene = new THREE.Scene(), st = { mode: 'walk', pos: new THREE.Vector3() };
const online = createOnline({ THREE, st, scene, COLORS: ['#778899'], makePerson: () => new THREE.Group() });
const receive = (look, ids = ['peer']) => {
  // The arrival notice has a 9 second fade timer. Do not keep Node alive for it.
  const later = globalThis.setTimeout;
  globalThis.setTimeout = (...args) => later(...args).unref();
  try { online._onState(look ? ids.map(id => ({ id, name: '다온', x: 3, y: 0, z: 0, look })) : []); }
  finally { globalThis.setTimeout = later; }
};
const sendLook = async raw => {
  globalThis.__game = { avatar: sender };
  assert.ok(await sender.apply(raw, false));
  const { look } = online._encode();
  assert.deepEqual(look.slice(0, 2), ['c100x100y0', 'mw']);
  assert.equal(look.length, 3);
  return look;
};
const detailed = await sendLook({ ...collection[0], face: 16, eyeGap: 2, irisSize: -1, irisColor: '#45dab3' });
const outfit = sender.profile;
const classic = await sendLook({ preset: 'hoodie', face: 12 });
assert.match(detailed[2], /^w[0-9a-z]{15}$/);
assert.match(classic[2], /^v[0-9a-z]{15}$/);

// On mobile the avatar module can be loaded up to eight seconds before its parts.
for (const look of [detailed, classic]) {
  const cold = manager();
  assert.equal(cold.untok(look[2]), null);
  let ready, build, count = 0;
  globalThis.__game = { ensureAvatar: async () => ({
    ensureReady() { return ready = cold.ensureReady(); },
    untok: cold.untok,
    makeDouble(p) { count++; return build = Promise.resolve(personDouble(p)); },
  }) };
  receive(look);
  await tick();
  assert.ok(ready, 'the first snapshot starts loading the manifest');
  assert.ok(await ready);
  await tick();
  assert.ok(build, 'the first token is not discarded before the avatar manifest is ready');
  const double = await build;
  await tick();
  assert.ok(online.peers()[0].av);
  assert.ok(scene.getObjectByName('mp-peers').getObjectById(double.obj.id));
  assert.ok(await cold.apply(double.profile, false));
  if (look === detailed) assert.deepEqual(cold.profile, outfit);
  else assert.equal(cold.profile.face, 12);
  receive(look);
  await tick();
  assert.equal(count, 1, '10 Hz snapshots reuse the same double');
  receive(null);
}
console.log('[PASS] cold online avatar, both 16-character formats');

// Simulate a manifest failure and a slow replacement model without sleeping.
const clock = globalThis.performance;
let now = 100, checks = 0, reads = 0, builds = 0, disposed = 0;
globalThis.performance = { now: () => now };
const model = () => ({ obj: new THREE.Group(), step() {}, dispose() { disposed++; } });
const pending = model();
let finish;
const delayed = new Promise(resolve => { finish = () => resolve(pending); });
globalThis.__game = { avatar: {
  ensureReady: async () => ++checks > 1,
  untok(t) { reads++; return sender.untok(t); },
  async makeDouble() {
    builds++;
    if (builds === 1) throw Error('interrupted transfer');
    if (builds === 3) return delayed;
    return model();
  },
} };
const frame = async ms => { now += ms; online.update(1 / 60); await tick(); };
try {
  receive(detailed);
  await tick();
  assert.equal(reads, 0, 'a failed manifest is not an invalid token');
  for (let i = 0; i < 10; i++) { receive(detailed); await frame(100); }
  assert.equal(checks, 1, 'no retry storm during repeated snapshots');
  await frame(600);
  assert.equal(builds, 1);
  await frame(2000);
  assert.equal(builds, 1, 'second failure backs off longer');
  await frame(1100);
  assert.ok(online.peers()[0].av, 'recovered without changing the token');
  const invalid = [...classic.slice(0, 2), 'w' + 'z'.repeat(15)];
  receive(invalid);
  await tick();
  const before = reads;
  await frame(60000);
  receive(invalid);
  await tick();
  assert.equal(reads, before, 'an invalid code is decoded only once');
  assert.equal(disposed, 0, 'keep the working model during failed changes');

  receive(classic);
  await tick();
  assert.equal(builds, 3);
  receive(detailed); // the previously installed model is current again
  finish();
  await tick();
  assert.equal(disposed, 1, 'release the stale replacement');
  assert.equal(pending.obj.parent, null);
  await frame(1000);
  assert.equal(builds, 3, 'no replacement for a model already shown');
  receive(null);
  assert.equal(disposed, 2, 'leaving releases the installed model');

  const room = Array.from({ length: 9 }, (_, i) => 'guest' + i);
  receive(detailed, room);
  await tick();
  assert.equal(builds, 4, 'only one avatar starts building per snapshot');
  for (let k = 0; k < 10; k++) await frame(100);
  assert.equal(online.peers().filter(p => p.av).length, 8, 'keep the eight model cap');
  receive(detailed, room.slice(1));
  await frame(100);
  await tick();
  assert.ok(online.peers().every(p => p.av), 'a freed slot goes to the waiting guest');
  receive(null);
} finally { globalThis.performance = clock; }
console.log('[PASS] bounded avatar retries, invalid code, late replacement and cleanup');

// Walking packets use station-local coordinates and the existing look channel.
const visibleIn = room => {
  st.metro=room ? {net:{x:0,y:-14,z:40,room}} : null;
  online.update(.1);
  return online.peers()[0].shown;
};
for (const room of ['s1','r1x4xq']) {
  st.metro={net:{x:0,y:-14,z:40,room}};
  const {look}=online._encode();
  assert.equal(look[1],'mw'+room);
  receive(look);
  assert.equal(visibleIn(room),true);
  assert.equal(visibleIn('s3'),false);
  assert.equal(visibleIn(null),false);
}
for(const inside of [true,false]) {
  const own=inside?'r1x4xq':'s1', room=inside?'s1':'r1x4xq';
  const pose={x:3,y:0,z:0,yaw:Math.PI/2};
  st.metro={net:{room:own,x:0,y:0,z:0},adjacent:{room,pose,inside}};
  receive(['c100x100y0','mw'+room]);
  online.update(.1);
  assert.ok(online.peers()[0].shown);
  st.metro.adjacent=null;
  online.update(.1);
  assert.ok(!online.peers()[0].shown);
}
receive(['c100x100y0','mw']);
assert.equal(visibleIn(null),true);
assert.equal(visibleIn('s1'),false);
receive(null);
console.log('[PASS] subway peers share only their station or carriage');

// Gate claims and flight packets share the departure ID. Exercise both
// terminals and the longer slots of the hubs within the wire limit.
{
  const rooms=new Set();
  for(const field of airports)for(const t of field.terminals){
    const run={slot:40000000,dest:airports[0]};
    const room=flightRoom(field,t,run);
    assert.match(room,/^jet[a-z0-9]{1,11}$/);
    assert.ok(!rooms.has(room),field.code+' duplicate departure');
    rooms.add(room);
  }
}

// A scheduled flight uses one local room despite missed simulation ticks.
// Two departures can reuse a flight number without sharing passengers.
st.metro=null;
{
  let now=1800000150000;
  const origin=airports.find(a=>a.terminals.length===2 && !a.terminals[0].big), [t1,t2]=origin.terminals;
  const flight=(who,t=t1,when=now)=>passengerTrip(who,origin,t,schedule(origin,t,when),()=>{},{now:()=>now});
  const other={mode:'walk',pos:new THREE.Vector3()};
  const second=createOnline({THREE,st:other,scene:new THREE.Scene(),COLORS:['#778899'],makePerson:()=>new THREE.Group()});
  const later=flight(other,t1,now+20*period*1000);
  st.airRide=flight(st);
  other.airRide=flight(other);
  assert.equal(later.run.number,st.airRide.run.number);
  assert.notEqual(later.net.room,st.airRide.net.room);
  assert.notEqual(flight(other,t2).net.room,st.airRide.net.room);
  const {look}=second._encode();
  assert.match(look[1],/^mwjet[a-z0-9]{1,11}$/);
  assert.equal(online._encode().look[1],look[1]);
  receive(look,['A','B']);
  const members=()=>online.peers().filter(e=>e.aboard).length;
  online.update(.1);
  assert.equal(members(),2);
  assert.ok(online.peers().every(e=>!e.shown),'no airborne pedestrians');
  const plate=()=>scene.getObjectByName('mp-peers').children.find(o=>o.isSprite);
  assert.ok(plate());
  const step=who=>who.airRide.step(.1,scene,()=>new THREE.Group(),{},new THREE.Vector3());
  now=st.airRide.run.at*1000;
  for(let i=0;i<120;i++){now+=100;step(st);}
  step(other);
  assert.equal(other.airRide.elapsed,12);
  const mine=st.airRide.seats;
  assert.equal(mine.mine.label,'12C');
  assert.ok(mine.choose(seats.at(-1)));
  assert.equal(st.airRide.net.x,seats.length);
  assert.equal(online._encode().look[1],look[1],'seat changes preserve the flight and avatar tokens');
  assert.deepEqual(st.pos.toArray(),other.pos.toArray());
  now+=91000;
  step(st);step(other);online.update(.1);
  assert.equal(st.airRide.stage,'cruise');
  assert.deepEqual(st.pos.toArray(),other.pos.toArray());
  assert.equal(plate().position.x,st.pos.x);
  now-=1500;step(other);
  assert.equal(other.airRide.elapsed,103,'a clock adjustment never rewinds the aircraft');
  other.airRide=later;
  receive(second._encode().look);
  online.update(.1);
  assert.equal(members(),0);
  assert.ok(!plate());
  receive(look);online.update(.1);
  assert.equal(members(),1);
  receive(null);online.update(.1);
  assert.ok(!plate());
  st.airRide=null;
  receive(look);online.update(.1);
  assert.ok(!online.peers()[0].shown,'a flying passenger does not appear on the ground');
  receive(['c100x100y0','mw']);online.update(.1);
  assert.ok(online.peers()[0].shown,'peers reappear after arrival');
  receive(null);

  // A delayed timetable can give the same Yeosu slot a different destination.
  // A seat bid in the fallback cabin must not reserve a seat on the other jet.
  const rsu=airports.find(a=>a.code==='RSU'), terminal=rsu.terminals[0];
  const run=schedule(rsu,terminal,1800000000000);
  const board=(who,dest)=>passengerTrip(who,rsu,terminal,{...run,dest},()=>{},{now:()=>now});
  st.airRide=board(st,airports.find(a=>a.code==='GMP'));
  for(const code of ['CJU','GMP']){
    other.airRide=board(other,airports.find(a=>a.code===code));
    assert.ok(other.airRide.seats.choose(seats[2]));
    const packet=second._encode().look;
    assert.match(packet[1],/^mwjet[a-z0-9]{1,11}$/);
    receive(packet); // receive() sends seat ID 3
    online.update(.1);
    const [peer]=online.peers();
    assert.equal(peer.room,other.airRide.net.room);
    assert.equal(peer.aboard,code==='GMP',code+' passenger on the Gimpo manifest');
    st.airCrew=aircrew(()=>true,[{...peer,has:true}]);
    st.airRide.seats.refresh();
    assert.equal(st.airRide.seats.busy(seats[2]),code==='GMP');
  }
  st.airCrew=st.airRide=null;
  receive(null);online.update(.1);
  console.log('[PASS] scheduled flight sharing, clock catch-up, room isolation and arrival');
}

// Two independent passengers follow one real pose, not the scheduled curve.
// All coordinates here are in the same units as a decoded room snapshot.
{
  const field=airports[0],t=field.terminals[0];
  const run=schedule(field,t,1800000150000);
  let ms=run.at*1000;
  const ground=7;
  const car={id:'airliner',pitch:.25,roll:-.45};
  const pilot={mode:'drive',car,pos:new THREE.Vector3(),airPilot:{run,gear:0,net:{}}};
  const sender=createOnline({THREE,st:pilot,scene:new THREE.Scene(),COLORS:['#778899'],isAircraft:()=>true});
  const passengers=[0,1].map(()=>{
    const peers=new Map(), airCrew=aircrew(()=>true,peers);
    const who={mode:'walk',pos:new THREE.Vector3(),airCrew};
    const ride=who.airRide=passengerTrip(who,field,t,run,()=>{},{now:()=>ms});
    const jet=new THREE.Group();
    const step=()=>ride.step(.1,scene,()=>jet,{},new THREE.Vector3(),()=>ground);
    return {who,peers,ride,jet,step};
  });
  const [a,b]=passengers;
  pilot.airPilot.net.room=a.ride.net.room;
  const pilotLook=sender._encode().look;
  assert.equal(pilotLook[1],'ma'+a.ride.net.room);
  assert.ok(pilotLook[1].length<=16);
  for(let gear=0;gear<=3;gear++)assert.deepEqual(attitude(flightPose(car,gear)),{gear,pitch:.25,roll:-.45});
  for(let gear=0;gear<=3;gear++)assert.deepEqual(attitude(flightPose(car,gear,seats.length)),{gear,pitch:.25,roll:-.45,seat:seats.length});
  const peer={id:'pilot',name:'Alex',has:true,flight:a.ride.net.room,received:performance.now(),
    tx:1200,ty:400,tz:3300,tyaw:1.9,attitude:attitude(flightPose(car,0))};
  for(const rider of passengers){
    rider.peers.set(peer.id,peer);
    rider.step();
    assert.equal(rider.ride.stage,'manual');
    assert.deepEqual(rider.who.pos.toArray(),[1200,400,3300]);
    assert.equal(rider.jet.rotation.x,-.25);
    assert.equal(rider.jet.rotation.z,-.45);
    assert.ok(!rider.ride.canExit);
    rider.ride.leave();rider.step();
    assert.ok(rider.who.airRide);
  }
  ms+=600000;
  peer.tx+=550;
  a.step();b.step();
  assert.equal(a.who.pos.x,1750,'the scheduled landing does not interrupt the pilot');
  b.peers.clear();
  b.step();assert.ok(b.who.airRide,'brief packet loss');
  for(let i=0;i<22 && b.who.airRide;i++)b.step();
  assert.ok(!b.who.airRide && b.who.airBail && !b.jet.parent);
  peer.ty=ground;
  peer.attitude=attitude(flightPose({pitch:0,roll:0},3));
  a.step();assert.ok(a.ride.canExit);
  a.ride.leave();a.step();
  assert.ok(!a.who.airRide && a.who.onGround && !a.jet.parent);
}
console.log('[PASS] manual airliner, two passengers, pilot loss and disembarkation');

// Exercise the same seated double and seat anchor used by the live peer loop.
{
  const av=personDouble(outfit);
  const jet=new THREE.Group(), root=new THREE.Group(), person=new THREE.Group();
  const label=new THREE.Group();
  root.add(person,av.obj,label);
  const e={av,root,person,label,legs:{}};
  const seat=seats.find(s=>s.label==='16D');
  jet.position.set(-46000,320,13000);
  jet.rotation.set(-.18,1.3,.55,'YXZ');
  for(let i=0;i<3;i++)seatPeer(e,seat,{model:jet},.1);
  assert.ok(root.position.distanceTo(jet.localToWorld(new THREE.Vector3(seat.x,3.45,15.7-seat.z)))<1e-6);
  assert.ok(root.quaternion.angleTo(jet.quaternion)<1e-6);
  assert.ok(e.seated==='16D' && !label.visible);
  const y=av.obj.position.y;
  jet.rotation.set(0,0,0);
  seatPeer(e,seat,{model:jet},.1);
  assert.ok(Math.abs(av.obj.position.y-y)<.025,'seat height stays stable during a bank');
  standPeer(e);
  assert.ok(!e.seated&&label.visible);
  av.dispose();
  console.log('[PASS] Occupied seat follows aircraft attitude and restores peer visibility');
}
