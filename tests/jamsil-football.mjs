import assert from 'node:assert/strict';
import * as THREE from 'three';
import { lookFrom } from '../public/people/wardrobe.js';
import { dress } from '../public/sites/jamsil-football/squad.js';
import { pitch } from '../public/sites/jamsil-football/pitch.js';
import { stadiumSeats } from '../src/landmarks/jamsil-seats.js';
import { HZ, HALF, REST, END, interval, attack, breakAt, secondAt, endAt, finished, timeOf } from '../public/sites/jamsil-football/clock.js';
import { match, tick, PASS, SHOT, CHIP, TACKLE,
  KICKOFF, GOAL, THROW, SIX, CORNER, OFFSIDE, PENALTY } from '../public/sites/jamsil-football/match.js';
import { Session, frame, read, command } from '../public/sites/jamsil-football/session.js';

const still = {x:0,z:0,yaw:0,sprint:false,action:0};
const start = () => Object.assign(match(42),{tick:0});
const json = o => JSON.parse(JSON.stringify(o));
const step = (s,n,inputs) => { for (let i=0;i<n;i++) tick(s,inputs); };
const watch = start();
assert.equal(HALF,2700*HZ);
assert.equal(REST,900*HZ);
assert.equal(watch.players.length,22);
// Run the entire match with one fixed human slot, including its movement
// during the interval. A spectator joins and gets the same record in each phase.
const human = 9, owners = Array(22).fill('');
owners[human] = 'outfield';
const cameos = new Set(), touches = [0,0];
for (let i=0;i<END*1.4 && !finished(watch);i++) {
  const p = watch.players[human], b = watch.ball, second = +(watch.tick>=secondAt(watch));
  const x = b.x-p.x, z = b.z-p.z, length = Math.max(.1,Math.hypot(x,z));
  const has = watch.owner===human;
  if (has) touches[second]++;
  const move = {x:x/length,z:z/length,yaw:Math.atan2(-p.x,attack(watch,0)*52.5-p.z),
    action:has ? (Math.abs(p.z)>32 ? SHOT : PASS) : 0,sprint:false};
  tick(watch,{[human]:move});
  const phase = interval(watch) ? 'break' : finished(watch) ? 'over' : second ? 'second' : 'first';
  if (!cameos.has(phase)) {
    cameos.add(phase);
    const late = read(json(frame(watch,owners)));
    assert.equal(late.owners[human],'outfield');
    assert.deepEqual(late.s.stats,watch.stats);
    assert.deepEqual(late.s.added,watch.added);
    assert.equal(late.s.tick,watch.tick);
    assert.deepEqual(late.s.score,watch.score);
  }
  if (watch.tick===breakAt(watch)) assert.equal(timeOf(watch).remaining,REST);
  if (watch.tick===secondAt(watch)) {
    assert.equal(watch.owner,20);
    assert.equal(watch.restart,KICKOFF);
    assert.equal(attack(watch,0),-1);
  }
}
assert.equal(cameos.size,4);
assert.ok(touches.every(n=>n>0));
assert.ok(watch.stats.every(team=>team.passes>0 && team.complete<=team.passes && team.control>0));
assert.equal(timeOf(watch).clock,2*HALF);
assert.equal(watch.tick,END+watch.added[0]+watch.added[1]);
const result = json(watch);
step(watch,200);
assert.deepEqual(json(watch),result);
assert.ok(watch.players.every(p=>Number.isFinite(p.x+p.z)));
console.log('Jamsil two halves, 15-minute interval, added time (s)',watch.added.map(t=>t/HZ),watch.score);

const extension = Object.assign(start(),{tick:HALF-1,restart:PENALTY,wait:3});
tick(extension);
assert.equal(interval(extension),false);
assert.ok(extension.added[0]>0);
const moving = start();
const before = moving.players[7].x;
step(moving,HZ,{7:{...still,x:1}});
assert.equal(moving.restart,KICKOFF);
assert.ok(moving.players[7].x>before+2);
const hard = start(), tap = start();
tick(hard,{9:{...still,action:SHOT,power:1}});
tick(tap,{9:{...still,action:SHOT,power:0}});
assert.ok(hard.ball.vz>tap.ball.vz && hard.ball.vy>tap.ball.vy);
const ready = Object.assign(start(),{owner:-1,restart:0});
Object.assign(ready.ball,{x:0,z:-.3,y:.18});
tick(ready,{9:{...still,action:SHOT,power:.75}});
assert.equal(ready.stats[0].shots,1);
assert.ok(ready.ball.vz>26);

function cross(x,y,z,last=9) {
  const s = start();
  Object.assign(s,{owner:-1,restart:0,last});
  Object.assign(s.ball,{x,y,z,vz:9});
  tick(s);
  return s;
}
assert.deepEqual(cross(0,.11,52.6).score,[1,0]);
assert.equal(cross(0,.11,52.6).restart,GOAL);
assert.equal(cross(0,3,52.6).restart,SIX);
assert.equal(cross(8,.11,52.6,11).restart,CORNER);
assert.equal(cross(-34.12,.11,0).restart,THROW);
assert.equal(cross(3.66,.6,52.37).score[0],0);
const catchNearLine = Object.assign(start(),{restart:0,owner:11,last:11});
Object.assign(catchNearLine.players[11],{z:51.9,dz:1});
step(catchNearLine,HZ);
assert.deepEqual(catchNearLine.score,[0,0]);
assert.ok(catchNearLine.ball.z<51.9);
const dive = Object.assign(start(),{restart:0});
Object.assign(dive.players[9],{x:0,z:48.2,dz:1});
Object.assign(dive.ball,{x:0,z:49});
tick(dive,{9:still,11:still});
assert.equal(dive.owner,9);
tick(dive,{9:still,11:{...still,yaw:Math.PI,action:TACKLE}});
assert.equal(dive.owner,11);
const free = start();
tick(free,{9:{...still,action:SHOT}});
assert.equal(free.owner,-1);
assert.ok(free.ball.vz>22);
const lob = start();
tick(lob,{9:{...still,action:CHIP}});
assert.ok(lob.ball.vy>2);
// In open play only. A kickoff keeps the other players in their own half.
const pass = Object.assign(start(),{restart:0});
Object.assign(pass.players[8],{x:0,z:39});
tick(pass,{9:{...still,action:PASS}});
assert.ok(pass.off & 1<<8);
Object.assign(pass.ball,{x:0,z:38.8,y:.11});
tick(pass);
assert.equal(pass.restart,OFFSIDE);
const foul = start();
Object.assign(foul,{restart:0,seed:1972});
Object.assign(foul.players[9],{x:2,z:38,dz:1});
Object.assign(foul.players[16],{x:2,z:37});
tick(foul,{9:still,16:{...still,action:TACKLE}});
assert.equal(foul.restart,PENALTY);

// Exercise the same JSON contracts as a room. Each peer gets only the
// authoritative snapshot and its own inputs can affect only its one slot.
const sessions = new Map();
let time = 10000, host = 'a';
function add(id) {
  const g = new Session(421);
  g.room = 'test';
  const live = sessions.get(host);
  g.receive({t:'welcome',id,host,world:live && json(frame(live.s,live.owners))});
  sessions.set(id,g); g.step(time);
  return g;
}
function run(n) {
  for (let i=0;i<n;i++) {
    time+=100;
    const players = Array.from(sessions,([id,g])=>({...g.pose(),id}));
    for (const g of sessions.values()) {
      g.receive({t:'state',players,host});
      g.step(time);
    }
    const live = sessions.get(host), world = json(frame(live.s,live.owners));
    for (const g of sessions.values()) if (g!==live) g.receive({t:'world',world});
  }
}
const a = add('a'), b = add('b'), c = add('c');
assert.ok(a.choose(2));
assert.ok(!a.choose(9));
assert.ok(b.choose(9));
assert.ok(c.choose(9));
run(3);
assert.equal(a.slot,2);
assert.equal(b.slot,9);
assert.equal(c.slot,-1);
assert.equal(c.want,-1);
c.button(SHOT);
assert.equal(c.action,0);
b.button(PASS);
run(2);
assert.equal(a.s.owner,-1);
assert.equal(a.s.restart,0);
b.keys.z=1;
const z = b.s.players[9].z;
run(7);
assert.ok(b.s.players[9].z>z+1);
a.s.score = [2,1];
const late = add('late');
assert.deepEqual(late.s.score,[2,1]);
assert.equal(late.s.tick,a.s.tick);
assert.equal(late.s.ball.x,Number(a.s.ball.x.toFixed(3)));
const timeBefore = late.s.tick;
sessions.delete('a'); host = 'b';
run(4);
assert.equal(b.slot,9);
assert.equal(b.owners[2],'');
assert.equal(late.s.tick,timeBefore+10);
assert.ok(b.choose(-1));
run(3);
assert.equal(late.owners[9],'');
assert.ok(c.choose(9));
run(3);
assert.equal(c.slot,9);
assert.deepEqual(c.s.score,b.s.score);
assert.equal(command({id:'guest',y:23,x:0,z:0,speed:0,yaw:0}),undefined);
const bad = frame(a.s,a.owners);
bad.people[8][0]=Infinity;
assert.equal(read(bad),undefined);
console.log('Jamsil ball, restarts, slot arbitration, spectators, relay handoff OK');

// The second half cannot be ended or restarted by a guest.
const leader = sessions.get(host);
leader.s.score = [3,2];
leader.s.tick = endAt(leader.s)-5;
leader.s.restart = 0;
run(2);
assert.ok(finished(late.s));
assert.deepEqual(late.s.score,[3,2]);
late.start(); run(1);
assert.ok(finished(leader.s));
leader.start(); run(4);
assert.ok(late.s.tick<2*HZ);
assert.deepEqual(late.s.score,[0,0]);
const message = command({...c.pose(),id:'c'});
assert.equal(message.slot,9);
c.button(SHOT,.85);
assert.ok(Math.abs(command({...c.pose(),id:'c'}).power-.85)<.002);

// Mount the actual stadium and uniforms, including the gradual audience
// build. Catch a broken site initializer even when the match engine passes.
const scene = new THREE.Scene();
const rows = stadiumSeats();
let stadium;
do { stadium = rows.next(); } while (!stadium.done);
let lit, freed = 0;
const originalImage = globalThis.Image;
globalThis.Image = class {
  set src(url) {
    assert.ok(url.endsWith('/supporters.webp'));
    this.onload();
  }
  removeAttribute() { assert.equal(this.onload,null); freed++; }
};
const kit = {THREE,scene,night:()=>1,st:{pos:{x:0}},spill:lights=>{
  assert.ok(lights.length);
  return on=>{ lit=on; };
}};
const entry = {x:0,y:0,z:0,seating:stadium.value};
const actors = new Map();
const avatar = {async makeDouble(profile,opts) {
  const obj = new THREE.Group(), actions = [], look = lookFrom(profile,opts);
  const actor = {obj,look,actions,acts:{start:name=>actions.push(name),end(){}},
    step(dt,speed) { this.speed=speed; },
    dispose() { obj.removeFromParent(); freed++; }};
  assert.ok(opts.stillNeeded());
  assert.ok(!actors.has(opts.id));
  actors.set(opts.id,actor);
  return actor;
}};
const field = pitch(kit,entry,{avatar});
const local = new Session(1);
local.start();
local.step(0);
const settle = ()=>new Promise(ok=>setImmediate(ok));
for (let i=1;i<=24;i++) {
  local.step(i*50);
  field.draw(local,-1,.05,68,null);
  await settle();
}
assert.equal(scene.children.length,3);
const crowd = scene.getObjectByName('Jamsil supporters');
assert.equal(crowd.geometry.drawRange.count,9500*6);
assert.ok(crowd.visible);
const {position,uv} = crowd.geometry.attributes;
const seen = new Set();
for (let i=0;i<position.count;i+=4) {
  assert.ok(position.getX(i)<0);
  seen.add([uv.getX(i),uv.getY(i)].join(','));
}
assert.equal(seen.size,32);
assert.equal(scene.getObjectByName('Jamsil football').visible,true);
assert.equal(lit,true);
assert.equal(scene.getObjectByName('Jamsil squad').children.length,25);
const role = i=>actors.get(dress(i).opts.id);
for (const offset of [0,11]) {
  assert.deepEqual(Array.from({length:11},(_,i)=>role(i+offset).look.wear[0].number),[1,2,4,5,3,6,8,10,7,9,11]);
  assert.ok(role(offset).look.props.some(p=>p.name==='gloves'));
}
assert.notDeepEqual(role(1).look.wear[0].tint,role(12).look.wear[0].tint);
assert.notDeepEqual(role(1).look.face,role(2).look.face);
assert.ok(!role(22).look.wear[0].number);
const striker = local.s.players[9];
field.draw(local,9,.05,24,striker);
assert.equal(role(9).obj.visible,false);
assert.equal([...actors.values()].filter(d=>d.obj.visible).length,24);
Object.assign(striker,{kick:8,vx:3,vz:4});
for (let j=0;j<4;j++) field.draw(local,-1,.05,24,null);
assert.equal(role(9).obj.visible,true);
assert.equal(role(9).speed,5);
assert.deepEqual(role(9).actions,['football_ready','kick']);
assert.equal(role(9).obj.position.x,striker.x);
field.dispose();
assert.equal(freed,26);
assert.equal(lit,false);
assert.equal(scene.children.length,0);

// Leaving while four workers are waiting must retire late actors too.
const pending = [];
const early = pitch(kit,entry,{avatar:{makeDouble:(_,opts)=>new Promise(resolve=>{
  pending.push(()=>{ assert.equal(opts.stillNeeded(),false); resolve({dispose(){freed++;}}); });
})}});
early.draw(local,-1,.05,68,null);
assert.equal(pending.length,4);
early.dispose();
for (const finish of pending) finish();
await settle();
assert.equal(freed,31);
assert.equal(scene.children.length,0);
globalThis.Image = originalImage;
stadium.value.dispose();
console.log('Jamsil citizen teams, seated fans, night lights and teardown OK');
