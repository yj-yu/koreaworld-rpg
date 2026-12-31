import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addDays, gameNow, realKey, setGameDay } from '../public/lib/game-day.js';
import { create } from '../public/npc/npc-sim.js';
import { hashString, stepNeighborGreeting } from '../public/npc/core.js';
import { routineTie, sharedHistory } from '../public/npc/citizen-ties.js';

const H = 3600000, D = H * 24, start = Date.parse('2026-12-21T08:00:00+09:00');
const a = 'census:1079', b = 'census:53', park = 0, office = 0xffffffff;
const pair = sharedHistory();
assert.equal(pair.recall(a,b,start,park),null);
assert.ok(pair.record(a,b,start,park,'talk'));
assert.ok(pair.record(b,a,start+20000,park,'walk'));
const first = {talks:1,walks:1,familiar:true,ageMs:30000};
assert.deepEqual(pair.recall(b,a,start+50000,park),first);
assert.deepEqual(pair.recall(a,b,start+50000,office),{...first,familiar:false});
assert.equal(pair.recall(a,'census:54',start+50000,park),null);
assert.equal(pair.recall(a,b,start,park),null);
assert.ok(!pair.record(b,a,start,office,'walk'));
assert.ok(!pair.record(b,a,start+10*H,office,'talk'));
assert.ok(!pair.record(a,b,start+10*H,office,'walk'));
assert.deepEqual(pair.recall(a,b,start+10*H,office),{...first,ageMs:10*H-20000,familiar:false});

// A completed neighbour exchange remembers only its topic number. A
// second chat can change the subject without adding a visit or a day.
{
  const h = sharedHistory();
  assert.ok(h.record(a,b,start,park,'talk',0));
  assert.equal(h.recall(b,a,start,park).topic,0);
  assert.ok(!h.record(b,a,start+H,office,'talk',2));
  assert.ok(h.record(a,b,start+2*H,park,'walk',1));
  const restored = sharedHistory(h.save(start+2*H),start+D);
  assert.deepEqual(restored.recall(b,a,start+D,office),
    {talks:1,walks:1,familiar:false,ageMs:D-2*H,topic:2});
  assert.ok(restored.record(b,a,start+D,park,'talk',1));
  assert.deepEqual(restored.save(start+D).rows[0][2],
    [[start,park,'talk'],[start+2*H,park,'walk'],[start+D,park,'talk',1]]);
  assert.ok(restored.record(a,b,start+5*D,park,'walk'));
  assert.equal(restored.recall(a,b,start+8*D,park).topic,undefined);
}

// Reopen a slot. Never share live rows across slots or with the save.
const json = JSON.parse(JSON.stringify(pair.save(start+D)));
const same = sharedHistory(json,start+D), other = sharedHistory(json,start+D);
json.rows[0][2][0][1] = office;
json.rows.length = 0;
assert.deepEqual(same.save(start+D),pair.save(start+D));
assert.ok(same.record(a,b,start+D,office,'walk'));
assert.equal(other.recall(a,b,start+D,office).familiar,false);
assert.deepEqual(same.recall(a,b,start+7*D,park),{talks:0,walks:2,familiar:true,ageMs:6*D});
assert.deepEqual(same.recall(a,b,start+7*D+20000,park),{talks:0,walks:1,familiar:false,ageMs:6*D+20000});
assert.equal(same.recall(a,b,start+8*D,office),null);
assert.deepEqual(same.save(start+8*D).rows,[]);
assert.ok(same.record(a,b,start+8*D,office,'talk'));
assert.deepEqual(same.recall(a,b,start+8*D,office),{talks:1,walks:0,familiar:true,ageMs:0});
same.clear();
assert.equal(same.recall(a,b,start+8*D,office),null);

// Adjacent days around KST midnight still count as the same outing.
const late = start+16*H-1000;
const town = sharedHistory();
assert.ok(town.record(a,b,late,park,'walk'));
assert.ok(!town.record(b,a,late+1000,park,'walk'));
assert.ok(town.record(a,b,late+6*H,office,'walk'));
for (let i=1;i<=4;i++) {
  const t = late+6*H+i*D;
  assert.ok(town.record(a,b,t,office,'walk'));
  assert.ok(town.record(b,a,t,office,'talk'));
}
assert.deepEqual(town.recall(a,b,late+6*H+4*D,park),{talks:3,walks:3,familiar:false,ageMs:0});
assert.equal(town.save(late+6*H+4*D).rows[0][2].length,6);

// Local, regional, streamed and server replicas never borrow each other's memories.
const ids = ['sim:10','sim:r-3,7:10','sim:r2,7:10','sim:seoul:10:1','nsim:10:1','nsim:10:2','10:1'];
for (const id of ids) {
  assert.equal(town.recall(id,b,start,park),null);
  assert.ok(town.record(b,id,start,park,'talk'));
  assert.equal(town.recall(id,b,start,park).talks,1);
}
for (const id of [b,'me','census:053','Kim','sim:1|sim:3','',null,4,{},'sim:1'.repeat(1000)]) {
  assert.ok(!town.record(b,id,start,park,'talk'));
  assert.equal(town.recall(id,b,start,park),null);
}
for (const place of [-1,4294967296,1.5,NaN,Infinity,null,'private',{x:9,z:7}])
  assert.ok(!town.record(b,a,start+6*D,place,'talk'));
for (const kind of ['invite','cancel','interrupt',null,{},'part'])
  assert.ok(!town.record(a,b,start+6*D,park,kind));
for (const at of [NaN,Infinity,-1,'123',Number.MAX_SAFE_INTEGER+1])
  assert.ok(!town.record(a,b,at,park,'walk'));

const malformed = {version:1,rows:[
  null, [a,b,'private'],[a,a,[[start,park,'talk']]],
  [a,b,[[start-7*D,0,'walk'], [start,'private','walk'], [start,office,'interrupt'], [start,park,'talk','private'],[start+2,office,'walk']]],
  [b,a,[[start,office,'talk']]], ['private',a,[[start,park,'talk']]]
]};
assert.deepEqual(sharedHistory(malformed,start).save(start),{version:1,rows:[[a,b,[[start,park,'talk']]]]});
assert.deepEqual(sharedHistory({...malformed,version:2},start).save(start).rows,[]);

// Bound even a busy station. Looking at a pair cannot extend its retention.
const station = sharedHistory();
const id = i => 'sim:' + i;
for (let i=1;i<=128;i++) assert.ok(station.record(id(0),id(i),start+i,park,'walk'));
assert.ok(station.record(id(1),id(0),start+129,office,'talk'));
assert.ok(station.recall(id(0),id(2),start+130,park));
assert.ok(station.record(id(0),id(129),start+131,park,'walk'));
const ends = station.save(start+132);
assert.equal(ends.rows.length,128);
assert.equal(station.recall(id(0),id(2),start+132,park),null);
assert.equal(station.recall(id(0),id(1),start+132,park).talks,1);
assert.deepEqual(sharedHistory(ends,start+132).save(start+132),ends);

// An introduction is not a talk, a walk or permission to greet elsewhere.
// Only two independent days of conversation can outlive a week of detail.
{
  const h = sharedHistory();
  assert.ok(h.introduce(b,a,start,park));
  assert.ok(!h.introduce(a,b,start+D,office),'passing through another group cannot renew it');
  assert.equal(h.recall(a,b,start+D,park),null);
  assert.equal(h.recognize(b,a,start-1,park),undefined);
  assert.equal(h.recognize(a,b,start+D,park),'face');
  assert.equal(h.recognize(a,b,start+D,office),undefined);
  assert.equal(h.recognize(a,b,start+7*D,park),undefined);
  assert.deepEqual(h.save(start+7*D).rows,[]);
  assert.ok(h.record(a,b,start+D,park,'talk',0,true));
  assert.ok(!h.record(b,a,start+D+7*H,park,'talk',1,true));
  assert.ok(h.record(a,b,start+D+8*H,park,'walk'));
  assert.equal(h.hasFriend(a,start+2*D),false);
  assert.equal(h.recognize(b,a,start+2*D,park),'regular');
  assert.equal(h.recognize(b,a,start+2*D,office),undefined);
  assert.ok(h.record(b,a,start+2*D,park,'talk',1,true));
  assert.equal(h.recognize(a,b,start+2*D,office),'friend');
  assert.ok(h.record(b,a,start+3*D,park,'walk'));
  const old = h.save(start+10*D);
  assert.deepEqual(old.rows,[[a,b,[],[start+3*D,park,2]]],'no old words, dates of prior talks or topics');
  const loaded = sharedHistory(old,start+11*D);
  old.rows[0][3][2] = 0;
  assert.ok(loaded.activeAt(start + 30*D));
  assert.ok(!loaded.activeAt(start + 31*D));
  assert.equal(loaded.recall(b,a,start+11*D,park),null);
  for (const id of [a,b]) {
    assert.equal(loaded.hasFriend(id,start+11*D),true);
    assert.equal(loaded.hasFriend(id,start+31*D),false);
    assert.equal(loaded.hasFriend(id+'1',start+11*D),false);
  }
  assert.equal(loaded.recognize(b,a,start+11*D,office),'old');
  assert.equal(loaded.recognize(b,a,start+31*D,office),undefined);
  assert.ok(loaded.record(a,b,start+11*D,office,'talk',0,true));
  assert.equal(loaded.recognize(b,a,start+11*D,office),'friend');
  assert.deepEqual(loaded.save(start+39*D).rows,[]);
  assert.deepEqual([...loaded.peers(a)],[b]);
  loaded.clear();
  assert.equal(loaded.hasContacts,false);
  assert.ok(!loaded.recognize(a,b,start+11*D,office));
}

{
  const bad = [null,{},[],[start,park,1],[start,park,2],[start,park,-1],[start,park,'2'],
    [start,park,0,'private'],[start+1,park,0],[start,'private',0],[start-28*D,park,2]];
  const h = sharedHistory({version:1,rows:bad.map(e=>[a,b,[],e])},start);
  assert.equal(h.hasContacts,false);
  for (const id of ['me','private','sim:2|3',a,null,'census:01','census:10'.repeat(20)])
    assert.ok(!h.introduce(a,id,start,park));
  const long = i => 'sim:' + String(i).padStart(60,'9');
  for (let i=0;i<129;i++) for (let d=0;d<3;d++) {
    const t = start + d*D;
    assert.ok(h.record(long(1000+i),long(2000+i),t,office,'talk',255,true));
    assert.ok(h.record(long(1000+i),long(2000+i),t+1,office,'walk'));
  }
  const full = h.save(start+3*D);
  assert.equal(full.rows.length,128);
  assert.ok(JSON.stringify(full).length < 65536,'the existing slot still accepts a full ledger');
  assert.equal(h.peers(long(1000)),undefined,'eviction also frees the lookup');
  assert.deepEqual(sharedHistory(full,start+3*D).save(start+3*D),full);
}

// A player advances two days locally, joins a real-time room, then closes
// the tab. Even a pagehide before the next social tick sees the room clock.
{
  const key = 'seoulworld-rpg.street-pairs.v1', events = new EventTarget();
  const raw = readFileSync('public/data/citizens/capacity.bin');
  const J = JSON.parse(readFileSync('public/data/npc/social.json','utf8'));
  const online = {hour:12,inSession:true,status:() => ({room:'demo'})};
  let stored, writes;
  const fake = {
    __game:{}, addEventListener:events.addEventListener.bind(events),
    removeEventListener:events.removeEventListener.bind(events),
    localStorage:{getItem:k => k === key ? stored : null, setItem(k,v) { if (k === key) { stored=v; writes++; } }},
  };
  const originals = Object.getOwnPropertyDescriptors(globalThis);
  for (const [name,value] of Object.entries(fake)) Object.defineProperty(globalThis,name,{value,configurable:true});
  function load(nationsim=false) {
    let completed = 0;
    const s = create(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),
      {econ:false,count:64,nationsim,shareNews:() => completed++});
    s.so.J = J;
    function talk(agent) {
      const both = [0,1].map(replica => ({
        isCrowd:true,_sj:1,hs0:agent*2+replica,x:replica*1.1,y:0,z:0,spd:1.2,
        npc:{uuid:agent+':'+replica,displayName:'김'+replica,sim:{agent,replica}},
      }));
      const before = completed;
      s.tick([],.6); s.tick(both,.6);
      for (let i=0;i<84;i++) s.tick(both,.1);
      assert.equal(completed,before+1);
    }
    return {s,talk};
  }
  try {
    const day = setGameDay(addDays(realKey(),2),true);
    for (const exit of ['pagehide','dispose','before tick','return']) {
      stored = null; writes = 0;
      delete fake.__game.online;
      const {s,talk} = load();
      talk(1);
      assert.equal(writes,0);
      fake.__game.online = online;
      assert.notEqual(realKey(gameNow()),day);
      if (exit !== 'before tick') talk(2);
      if (exit === 'return') { delete fake.__game.online; s.tick([],.6); }
      assert.equal(writes,0,exit);
      if (exit !== 'dispose') {
        events.dispatchEvent(new Event('pagehide'));
        assert.equal(writes,1,exit);
      }
      s.dispose();
      assert.equal(writes,1,exit);
      const rows = JSON.parse(stored).rows;
      assert.deepEqual(rows.map(row => row.slice(0,2)),[['1:0','1:1']],exit);
      assert.equal(realKey(rows[0][2][0][0]),day);
    }

    // The simulation can warm before the start button restores the local
    // date. Even then, a row beyond the restored date remains invalid.
    const midnight = Date.parse(day+'T00:00:00+09:00');
    const seed = JSON.stringify({version:1,rows:[
      ['1:0','1:1',[[midnight,0,'talk']]],
      ['9:0','9:1',[[midnight+D,0,'talk']]],
    ]});
    for (const boot of ['normal','early','room then local','room only','server only']) {
      stored = seed; writes = 0;
      if (boot === 'early') setGameDay(null,true);
      if (boot.startsWith('room')) fake.__game.online = online;
      const {s,talk} = load(boot === 'server only');
      if (boot === 'early') {
        const preview = [8,10].map((slot,i)=>({
          isCrowd:true,_sj:1,hs0:hashString('cr:13,4:'+slot),x:i*1.1,y:0,z:0,
          npc:{uuid:'census:'+slot,displayName:'김'+i,sim:{pop:'census',agent:slot,home_building_id:9}}
        }));
        s.tick(preview,.6);
        assert.equal(s.so.say.length,4);
        s.tick([],.1); // Lost the actors before the local date was restored.
        setGameDay(day,true);
      }
      if (fake.__game.online || boot === 'server only') talk(3);
      if (boot === 'room then local') delete fake.__game.online;
      if (!boot.endsWith('only')) talk(2);
      s.dispose();
      delete fake.__game.online;
      if (boot.endsWith('only')) {
        assert.equal(writes,0,boot);
        assert.equal(stored,seed,boot);
      } else {
        assert.equal(writes,1,boot);
        assert.deepEqual(JSON.parse(stored).rows.map(row => row.slice(0,2)),[['1:0','1:1'],['2:0','2:1']],boot);
      }
    }
    // Drive the ordinary cast from its real routine links. These citizens
    // have neither a population slot nor a separate PC schedule.
    const {rel} = JSON.parse(readFileSync('public/data/npc/routines.json','utf8'));
    const cast = JSON.parse(readFileSync('public/data/npc/seoul-citizens.json','utf8')).citizens;
    const people = new Map(cast.map(n => [n.uuid,{...n,rel:rel[n.uuid]}]));
    function actors(k) {
      const a = cast.find(n => rel[n.uuid]?.some(r => r[1] === k));
      const u = rel[a.uuid].find(r => r[1] === k)[0];
      const pts = [0,0,80,0], ch = {p:pts};
      return [a.uuid,u].map((id,i) => ({
        npc:people.get(id), hs0:hashString(id), gu:'서울', activity:'lunch_local',
        x:5, y:0, z:1.2*i, vi:1, d:1, pts, ch, spd:1.2
      }));
    }
    function greet(s,pair,hz,interrupt) {
      const [a,b] = pair;
      stepNeighborGreeting(pair,0,1/hz);
      const g = a._gr;
      assert.ok(g && g.b === b);
      g.checked = true;
      assert.ok(s.greet(g,0));
      for (let i=1;i<=2*hz && a._gr;i++) {
        if (i === hz && interrupt) interrupt(a,b);
        stepNeighborGreeting(i%2?[b,a]:pair,i/hz,1/hz);
        s.tick(pair,1/hz);
      }
      assert.ok(!a._gr);
      return [a.gl,b.gl];
    }
    function stroll(s,pair,change) {
      const [a,b] = pair;
      a._escort = true; b.cmp = a.npc.uuid;
      s.o.leader = u => u === b.cmp ? a : undefined;
      for (let i=0;i<=18;i++) {
        a.x += .55; b.x += .55;
        if (i === 9 && change) change(a,b);
        s.tick(i%2?[b,a]:pair,.51);
        if (i <= 9) assert.equal(s.so.log.length,0);
      }
    }
    for (const [k,role,hz] of [['f','friend',30],['c','cow',60],['n','nb',120]]) {
      stored = null; writes = 0;
      const [a,b] = actors(k);
      assert.equal(routineTie(b.npc,a.npc),role);
      for (const fields of [{local:true},{uuid:'me'},{base:a.npc.uuid},{sim:{}}])
        assert.equal(routineTie({...a.npc,...fields},b.npc),undefined);
      const {s} = load();
      s.tick([],.6);
      for (const change of [
        (p,q)=>{ q.kdT=5; }, (p,q)=>{ q.y=4; }, (p,q)=>{ q.gl='busy'; },
        (p,q)=>{ q.wsPh=1; }, (p,q)=>{ q.npc={...q.npc}; }
      ]) greet(s,actors(k),hz,change);
      assert.equal(s.so.log.length,0);
      for (const change of [
        (p,q)=>{ q.y=4; }, (p,q)=>{ q.activity='commute_transit'; },
        (p,q)=>{ q.x+=10; p.x+=10; }, (p,q)=>{ q.cmp=null; },
        (p,q)=>{ q.ch={...q.ch}; }, (p,q)=>{ q.kdT=2; }
      ]) stroll(s,actors(k),change);
      assert.equal(s.so.log.length,0);
      assert.deepEqual(greet(s,actors(k),hz),J.passing[role][0]);
      assert.equal(s.so.log.length,1);
      assert.equal(s.so.log[0][6],role);
      assert.equal(s.so.log[0].earlier,undefined);
      s.dispose();
      assert.equal(writes,1);
      const data = JSON.parse(stored);
      assert.deepEqual(data.rows[0].slice(0,2),[a,b].map(p=>'cast:'+p.npc.uuid).sort());
      assert.equal(data.rows[0][2].length,1);
      const next = load().s;
      setGameDay(addDays(day,1),true);
      stroll(next,actors(k));
      assert.equal(next.so.log.length,1);
      assert.equal(next.so.log[0][6],role+'_walk');
      assert.equal(next.so.log[0].earlier,'talk');
      assert.deepEqual(greet(next,actors(k).reverse(),hz),J.passing[role][1]);
      assert.equal(next.so.log[1].earlier,'both');
      fake.__game.online=online;
      next.tick([],.6);
      assert.deepEqual(greet(next,actors(k),hz),J.passing[role][0]);
      assert.equal(next.so.log[0].earlier,undefined);
      next.dispose();
      delete fake.__game.online;
      setGameDay(day,true);
    }

    // KST midnight can move the *time* on an advanced game date backwards.
    // Finish a real encounter so the room/slot writer owns the snapshot.
    const realNow = Date.now;
    try {
      let wall = Date.parse('2026-12-30T23:50:00+09:00');
      Date.now = () => wall;
      setGameDay('2027-01-01',true);
      const at = gameNow(), friends = sharedHistory();
      for (const t of [at-D,at]) friends.record(a,b,t,park,'talk',1,true);
      const original = stored = JSON.stringify(friends.save(at));
      const late = load();
      late.talk(1);
      late.s.dispose();
      const valid = stored;
      const npc = {uuid:a,sim:{pop:'census',agent:1079}};
      async function asks(snapshot,persist=false) {
        stored = snapshot;
        const {s,talk} = load();
        s.tick([{npc}],.1);
        const reply = await s.neighborFacts(npc,'company');
        if (persist) talk(2);
        s.dispose();
        return !!reply?.companion;
      }
      wall -= 60000;
      assert.equal(await asks(valid),false,'a wall-clock correction is not a new calendar day');
      wall += 16*60000;
      assert.ok(gameNow() < at && realKey(gameNow()) === realKey(at));
      assert.equal(await asks(original),false,'unmarked future rows are still rejected');
      assert.ok(await asks(valid,true),'same saved game day after real midnight still has the friend');
      assert.ok(await asks(stored),'another pair can save without erasing that friend');
      const edited = JSON.parse(valid);
      edited.rows[0][0] = 'census:2000';
      edited.rows[0][1] = a;
      assert.equal(await asks(JSON.stringify(edited)),false,'edited future rows cannot borrow a clock');
      setGameDay('2026-12-31',true);
      assert.equal(await asks(valid),false,'a later game date cannot be pulled into a new save');
    } finally { Date.now = realNow; }
  } finally {
    setGameDay(null,true);
    for (const name of Object.keys(fake)) {
      if (originals[name]) Object.defineProperty(globalThis,name,originals[name]);
      else delete globalThis[name];
    }
  }
}
console.log('Shared street history: a pair remembers real talks and walks, places, elapsed days, separation and reload');
