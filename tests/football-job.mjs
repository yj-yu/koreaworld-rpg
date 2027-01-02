import assert from 'node:assert/strict';
import { create, profile } from '../public/jobs/football.js';
import { look } from '../public/jobs/career.js';
import { roleOf } from '../public/jobs/roles.js';
import { settle, KINDS } from '../public/quests/shift.js';
import { HZ, breakAt, secondAt, endAt } from '../public/sites/jamsil-football/clock.js';
import { PASS, SHOT, TACKLE, tick, shirts, stint } from '../public/sites/jamsil-football/match.js';
import { Session, frame, read } from '../public/sites/jamsil-football/session.js';
import { checkPlayer } from '../tools/pc/world/progress.mjs';

assert.ok(look('football',{kinds:KINDS,career:{},count:()=>0}).ready);
assert.equal(roleOf('프로축구선수'),'football');
assert.equal(profile({slot:22}),null);
assert.equal(profile({slot:null}),null);
assert.equal(profile({slot:0,goals:-1}).goals,0);
assert.throws(()=>checkPlayer({quest:{football:{slot:22}}}));

const st = {mode:'walk',pos:{x:0,z:0}}, state = {}, paid = [];
const q = {state,saveFootball(row){ state.football={...row}; }};
const D = {here(){},show(m){ this.mission=q.dutyNow=m; },
  done(o){ paid.push(o);return settle({...o,now:1e5}); }};
const g = globalThis.__game = {st,quests:q,manifest:{origin:{lat:37,lon:127,kx:89000,kz:111000}}};
const job = create({st},D);
assert.ok(job.rest().setup);
for (let i=0;i<22;i++) {
  assert.ok(job.sign(i));
  const {gear} = st.costume.dress({});
  assert.equal(gear.outfit.number,shirts[i%11]);
  assert.equal(!!gear.gloves,i%11===0);
}
assert.ok(!job.sign(22));
job.sign(9);
const walk = job.rest().acts[0][2];
g.safeTeleport=(x,z,name,lat,lon,{signal})=>{
  assert.ok(!signal.aborted && Number.isFinite(x+z));
  assert.equal(name,'잠실 주경기장 동문');
  assert.ok(lat>37.515 && lon>127.073);
};
assert.ok(await walk());
job.sign(9);
assert.equal(await walk(),false);
assert.equal(paid.length,0);
const run = {x:.5,z:.5,yaw:0,action:0}, idle = {...run,x:0,z:0};
const move = i => i%(10*HZ)<5*HZ ? run : {...run,x:-run.x,z:-run.z};
const game = new Session(313);
game.choose(20);
const advance = (n,u=run)=>{
  for (let i=0;i<n;i++) {
    tick(game.s,{[game.slot]:u===run ? move(i) : u});
    job.post(game,game.slot);
  }
};
advance(64*HZ);
assert.equal(job.player.ticks,0,'other team');
game.choose(-1);
advance(5*HZ);
assert.equal(job.player.games,0,'spectator');
game.choose(9);
job.post(game,9);
advance(62*HZ,idle);
assert.equal(job.player.ticks,0,'no input');
Object.assign(game.s.players[9],{x:34,z:52.5});
tick(game.s,{9:run});
job.post(game,9);
assert.equal(job.player.ticks,0,'holding a direction against the pitch boundary');
Object.assign(game.s,{owner:9,last:9,restart:0,off:0});
Object.assign(game.s.players[9],{x:0,z:0,cool:0});
advance(1,{...idle,action:SHOT});
Object.assign(game.s.ball,{x:0,z:52.6,y:.11,vz:10});
advance(1);
assert.equal(job.player.goals,1);
advance(8*HZ);
assert.equal(job.player.ticks,2,'goal celebration');
advance(60*HZ-2);
assert.equal(paid.length,1);
assert.ok(paid[0].tip>0 && job.player.earned>0);
assert.match(job.status(performance.now()),/XP/);
assert.equal(job.player.games,1);
for (let i=0;i<10;i++) job.post(game,9);
assert.equal(paid.length,1);
const t = job.player.ticks;
game.s.tick=breakAt(game.s)-1;
advance(3*HZ);
assert.equal(job.player.ticks,t,'half-time');
game.s.tick=secondAt(game.s)-1;
advance(3*HZ);
assert.ok(job.player.ticks>t);
assert.equal(job.player.games,1);
job.leave();
assert.equal(state.football.ticks,job.player.ticks,'leave saves partial minutes');
game.choose(-1); game.choose(9);
advance(HZ);
assert.equal(job.player.games,1,'rejoin');
game.s.tick=endAt(game.s)-1;
advance(HZ);
assert.equal(paid.length,1);
game.start(); game.assign(); job.post(game,9); advance(1,{...idle,action:PASS}); advance(3*HZ);
assert.equal(job.player.games,2);
checkPlayer({quest:state});
job.leave();
// Clocking out pays the started minute to the citizen who played it.
const started = job.player.earned;
job.stop();
assert.equal(paid.length,2);
assert.ok(paid[1].base>0 && paid[1].base<paid[0].base && paid[1].xp<150,'part of a minute');
assert.ok(job.player.earned>started);
const old = structuredClone(state.football);
job.stop(); advance(61*HZ);
assert.deepEqual(job.player,old);
assert.deepEqual(create({st},D).player,old);
assert.equal(paid.length,2);

// A started minute never follows the player into the next citizen.
{
  const events = {};
  globalThis.addEventListener = (name,f) => { (events[name] ||= []).push(f); };
  globalThis.removeEventListener = (name,f) => { events[name] = (events[name] || []).filter(x=>x!==f); };
  const fire = name => { for (const f of [...events[name] || []]) f({}); };
  const match = new Session(77), count = paid.length;
  const play = (shift,n) => {
    for (let i=0;i<n;i++) { tick(match.s,{9:move(i)}); shift.post(match,9); }
  };
  globalThis.__koopDuty = {stop(){ first.stop(); }};
  const first = create({st},D);
  first.sign(9); first.start();
  st.duty = {m:D.mission};
  match.choose(9); first.post(match,9);
  play(first,40*HZ);
  assert.equal(paid.length,count);
  fire('koop:body-save');
  assert.equal(paid.length,count+1,'the leaving citizen is paid before the wallet changes');
  assert.ok(paid.at(-1).base<paid[0].base);
  play(first,10*HZ);
  const record = first.player.earned;
  fire('koop:body');
  assert.equal(paid.length,count+1,'play after the save is dropped with the old body');
  assert.equal(first.player.earned,record);
  assert.deepEqual(events['koop:body'],[]);
  const next = create({st},D);
  next.start(); next.post(match,9);
  play(next,55*HZ);
  assert.equal(paid.length,count+1,'the next citizen starts a new minute');
  play(next,10*HZ);
  assert.equal(paid.length,count+2);
  assert.equal(paid.at(-1).base,paid[0].base);
  next.stop();
  delete globalThis.addEventListener; delete globalThis.removeEventListener; delete globalThis.__koopDuty; delete st.duty;
}

// A released shirt cannot receive a previous occupant's pass or goal.
const m = new Session(19);
m.choose(9);
const s = m.s;
s.restart=0;
tick(s,{9:{...idle,action:PASS}});
assert.ok(s.manual);
m.choose(-1); m.choose(9);
assert.ok(!s.manual);
const send = () => {
  Object.assign(s.ball,{x:s.players[8].x,z:s.players[8].z,y:.11,vx:0,vz:0});
  s.off=0;
  tick(s,{8:idle,9:idle});
};
send();
assert.equal(s.players[9].play.passes,0);
s.owner=s.last=9; s.players[9].cool=0;
tick(s,{9:{...idle,action:PASS}});
send();
assert.equal(s.players[9].play.passes,1);
const keeper = new Session(21);
keeper.choose(11);
const k = keeper.s;
Object.assign(k,{restart:0,owner:-1,last:9,delivery:SHOT});
Object.assign(k.ball,{x:0,z:49,y:.11,vz:12});
tick(k,{11:{...idle,action:TACKLE}});
assert.equal(k.players[11].play.saves,1);
Object.assign(k,{owner:9,last:9});
Object.assign(k.players[9],{x:0,z:48.2,dz:1});
tick(k,{9:idle,11:{...idle,action:TACKLE}});
assert.equal(k.players[11].play.tackles,1);

// Observe a whole minute as the guest. Omit frames, replay a frame and
// hand over authority midway. Only this guest's play can enter the wallet.
const host = new Session(125), peer = new Session(0), id='45cd62ab-bcca-4493-9e75-ebc5493cf7ad';
const work = create({st},D), before = paid.length;
work.sign(0);
host.choose(9);
peer.id=id; peer.host=host.id; peer.want=0;
host.rows=[{...run,id,slot:0,serial:0}];
host.assign();
function sync() {
  const world=JSON.parse(JSON.stringify(frame(host.s,host.owners)));
  assert.ok(world.people[0][15].length<=48);
  peer.receive({t:'world',world});
  assert.equal(peer.slot,0);
  assert.deepEqual(peer.s.players[0].play,host.s.players[0].play);
  work.post(peer,0);
  return world;
}
const first=sync(), start=work.player.ticks;
for(let i=0;i<30*HZ;i++) {
  tick(host.s,{0:move(i),9:idle});
  if (i%11===0) sync();
}
sync();
peer.receive({t:'world',world:first}); work.post(peer,0);
sync();
peer.receive({t:'state',host:id,players:[]});
assert.ok(peer.authority);
for(let i=0;i<30*HZ;i++) { tick(peer.s,{0:move(i)}); work.post(peer,0); }
assert.equal(work.player.ticks,start+60*HZ);
assert.equal(paid.length,before+1);
const corrupted=frame(peer.s,peer.owners);
corrupted.people[0][15]+='x';
assert.equal(read(corrupted),undefined);
peer.choose(-1); peer.choose(0);
assert.deepEqual(peer.s.players[0].play,stint());
console.log('Jamsil contracts, active minutes, bonuses, substitutes, guest handover and career save OK');
