import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setNpcTemplates, hashString, fitLook, computeSpawnWeight } from '../public/npc/core.js';
import { citizenMemory, TTL } from '../public/npc/citizen-memory.js';
import { chime, gate, parkArtist, stepSong } from '../public/npc/step-song.js';
import { createAudienceWave } from '../public/npc/audience-wave.js';

const data = name => JSON.parse(readFileSync('public/data/' + name + '.json', 'utf8'));
const templates = data('npc/templates'), pool = data('npc/seoul-citizens').citizens;
const {plans, plansRest} = data('npc/routines');
setNpcTemplates(templates);
const place = 'bk:37.55395', at = 1700000000000, h = hashString(place);
const [,npc] = fitLook(templates.ar[2 + (h & 1)],pool[h % pool.length],pool,h >>> 3,() => true);
const id = npc.uuid;
const {lat,lon} = data('world-static').heroLandmarks.find(p => p.id === 'peace-gate');
assert.deepEqual(gate,{lat,lon});
for (const plan of [plans[id], plansRest[id]]) {
  const morning = computeSpawnWeight({...npc,plan},{todHour:8,weather:'clear'});
  assert.equal(morning.activity,'park_leisure');
  assert.equal(morning.target.label,'올림픽공원');
}
const win = {type:'freezeWin',id,place,at};
const event = {type:'stepSong',id,place,at:at + 1000,ref:at,notes:[3,4,3,2]};
const journal = citizenMemory();
assert.equal(journal.apply(event),null);
const ticket = journal.apply(win);
assert.ok(parkArtist(npc,ticket,at));
assert.ok(!parkArtist(npc,ticket,at + 7 * TTL));
assert.ok(!parkArtist(npc,{...ticket,place:'elsewhere'},at));
for (const patch of [{id:'other'},{ref:0},{at:at-1},{at:at+7*TTL},{place:'elsewhere'},
  {notes:[0,2,4]},{notes:[0,1,2,5]},{notes:[0,.2,1,2]},{notes:Array(4)}])
  assert.equal(journal.apply({...event,...patch}), null);
const input = event.notes.slice();
assert.ok(journal.apply({...event,notes:input}));
input[0] = 1;
assert.equal(journal.apply(event),null);
const snapshot = JSON.parse(JSON.stringify(journal.snapshot()));
const restored = citizenMemory(snapshot);
snapshot.people[0].freeze.tune[0] = -1;
assert.deepEqual(restored.recall(id).freeze.tune,event.notes);
assert.deepEqual(citizenMemory(snapshot).recall(id).freeze,ticket);
assert.ok(journal.apply({...win,at:at+2000}));
assert.equal(journal.apply({...event,at:at+3000}),null);

function rehearsal(hz) {
  const memory = citizenMemory(), actor = {x:0,z:0,npc}, pos = {x:0,z:3.5}, heard = [];
  const song = stepSong(actor,memory.apply(win),0,memory,n=>heard.push(n),()=>event.at);
  let frames = 0;
  function run(seconds, speed = 0, visible = true) {
    for (let i = 0; i < Math.round(seconds * hz); i++) {
      pos.z += speed / hz;
      if (!song.step(++frames / hz,1/hz,pos,Math.abs(speed)/hz,visible)) return false;
    }
    return true;
  }
  return {actor,run,heard,notes:()=>memory.recall(id).freeze.tune};
}
for (const hz of [15,30,60,120]) {
  for (const dir of [-1,1]) {
    const {actor,run,heard,notes} = rehearsal(hz);
    run(1);
    assert.match(actor.gl,/네 걸음/);
    run(1,dir*1.4);
    assert.equal(notes(),undefined);
    run(1,-dir*1.4);
    const expected = dir === -1 ? event.notes : [1,0,1,2];
    assert.deepEqual(notes(),expected);
    assert.deepEqual(heard,expected);
    assert.match(actor.gl,/^♪/);
    assert.equal(run(1),false);
    assert.match(actor.gl,/홍대/);
  }
}
// Even the last note of a descending line fits from the outer greeting radius.
{
  const {run,notes} = rehearsal(60);
  run(.9,1);
  run(1);
  run(2,1.4);
  assert.deepEqual(notes(),[1,0,0,0]);
}
for (const hidden of [true,false]) {
  const {run,notes,heard} = rehearsal(30);
  run(1,2);
  assert.deepEqual(heard,[]);
  run(1);
  run(.5,1.4);
  assert.equal(run(3,1.4,!hidden),false);
  assert.equal(notes(),undefined);
}

function visit({person = npc, visible = true, venue = place, leave = false, now = event.at} = {}) {
  const heard = [], lines = new Set();
  const show = createAudienceWave(()=>restored,()=>now,n=>heard.push(n));
  const host = {x:0,y:0,z:0,yaw:0,npc:person}, fans = Array.from({length:5},()=>({}));
  show.cast({id:venue,host,fans,sin:0,cos:1});
  for (let i = 1; i <= 180; i++) {
    const t = i/30;
    show.step(t,1/30,{x:0,y:0,z:leave && t > 2.4 ? 15 : 6},{onGround:true},true);
    if (host.gm > t && visible) { host.buskSeen = t; lines.add(host.gl); }
  }
  return {heard,lines:[...lines],host,fans};
}
const replay = visit();
assert.deepEqual(replay.heard,event.notes);
assert.ok(replay.host.nodAt > 0);
assert.deepEqual(replay.fans.map(a => !!(a.wv > 0 && a.nodAt > 0)),[false,false,true,true,true]);
assert.ok(visit({visible:false}).fans.every(a => !a.wv));
assert.deepEqual(replay.lines.slice(1,5),['♪ G','♪ G A','♪ G A G','♪ G A G E']);
assert.match(replay.lines.at(-1),/재대결/);
assert.deepEqual(visit({leave:true}).heard,[3]);
for (const opt of [{person:{uuid:'bystander'}},{visible:false},{venue:'other'},{now:at+7*TTL}])
  assert.deepEqual(visit(opt).heard,[]);
assert.equal(restored.recall('bystander')?.freeze,undefined);

let count = 0, disconnected = 0;
const settings = {snd:false}, env = {__game:{ui:{settings}},__koopAC:{
  state:'running',currentTime:5,
  createOscillator:()=>({frequency:{},connect(){},disconnect(){disconnected++;},
    start(){count++; assert.equal(this.frequency.value,440);},stop(){this.onended();}}),
  createGain:()=>({gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},
    connect(){},disconnect(){disconnected++;}})
}};
chime(4,env);
assert.equal(count,0);
settings.snd = true;
chime(4,env);
assert.equal(count,1);
assert.equal(disconnected,2);
env.document = {hidden:true};
chime(4,env);
assert.equal(count,1);
console.log('[PASS] Hongdae to Olympic Park: real plans, steps, interruption, saved song, stage and opt-in sound');
