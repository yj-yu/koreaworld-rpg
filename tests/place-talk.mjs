// The same standing groups feed both crowd and close-up poses.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { create } from '../public/npc/npc-places.js';
import { hashString } from '../public/npc/core.js';
import { idleCue, stepGait, stepPosture } from '../public/npc/gait.js';
import { createActor } from '../public/people/gestures.js';
import { createHabits } from '../public/people/habits.js';

const read = file => JSON.parse(readFileSync('public/' + file, 'utf8'));
const data = read('data/npc/places.json');
const toX = lon => (lon-126.98)*88000, toZ = lat => (37.57-lat)*111000;
const day = new Date('2026-10-08T03:40:00Z');
const pl = await create({ THREE, scene: new THREE.Scene(), getJ: async file => read(file),
  toX, toZ, ar: Array.from({length:10},(_,i) => i), ok: () => true, now: () => day });
// Direction requests use existing spatial buckets, including the
// smaller ones around station exits. Compare with the source points.
{
  const points = { cv: [], exit: [], mk: [] };
  for (const key of ['cv', 'mk']) for (let i = 0; i < data[key].length; i += 2)
    points[key].push([toX((data[key][i+1]+12676000)/1e5), toZ((data[key][i]+3742000)/1e5)]);
  for (const s of read('data/subway-stations.json').stations) for (const [lat, lon] of s.exits || [])
    points.exit.push([toX(lon), toZ(lat)]);
  for (const [kind, list] of Object.entries(points)) {
    let covered = 0;
    for (let i = 0; i < list.length; i += 113) {
      const x = list[i][0] - 121, z = list[i][1] + 33;
      const choices = pl.directions(x, z).filter(p => p.kind === kind);
      assert.equal(choices.length, 1);
      const d = Math.min(...list.map(([u,v]) => Math.hypot(x-u,z-v)));
      assert.equal(Math.hypot(x-choices[0].x,z-choices[0].z), d, kind);
      covered++;
    }
    assert.ok(covered > 1);
  }
  assert.deepEqual(pl.directions(280000,320000), [], 'no guesses outside the loaded places');
}
function near(key,i,h,low) {
  const rows = data[key];
  const x = toX((rows[i+1]+12676000)/1e5), z = toZ((rows[i]+3742000)/1e5);
  return pl.ex(x,z,h,false,false,low).filter(p => p.i.startsWith(key+':'));
}
const group = (rows,key) => rows.filter(p => p.circle?.key === key);
const lunches = new Map();
for (let i = 0; i < data.lu.length && lunches.size < 3; i += 2) {
  const all = near('lu',i,12.7);
  if (!all.length) continue;
  const c = all[0].circle;
  if (lunches.has(c.size)) continue;
  const ring = group(all,c.key), pair = group(near('lu',i,12.7,true),c.key);
  assert.deepEqual(pair,ring.slice(0,2));
  assert.equal(ring.length,c.size);
  const queue = near('lu',i,12);
  assert.ok(queue.length && queue.every(p => !p.circle),'the lunch queue stays a queue');
  lunches.set(c.size,ring);
}
assert.deepEqual([...lunches.keys()].sort(),[2,3,4]);
let market;
for (let i = 0; i < data.mk.length && !market; i += 2) {
  const all = near('mk',i,11.5);
  if (all.length >= 4) market = all.slice(0,4);
}
assert.deepEqual(market.map(e => e.circle.kind),['vendor','customer','vendor','customer']);
assert.notEqual(market[0].circle.key,market[2].circle.key);
// A mirrored fallback on a narrow pavement used to strand the customer
// on the other side of the whole row of sellers. Keep the original cap.
let strip, pairs = 0;
const street = await create({ THREE, scene: new THREE.Scene(), getJ: async file => read(file),
  toX, toZ, ar: Array.from({length:10},(_,i) => i), ok: (x,z) => strip(x,z), now: () => day });
for (let i=0; i<data.mk.length && pairs<24; i+=2) {
  const x = toX((data.mk[i+1]+12676000)/1e5), z = toZ((data.mk[i]+3742000)/1e5);
  const angle = i * .77;
  strip = (u,v) => Math.abs((u-x)*Math.sin(angle)+(v-z)*Math.cos(angle)-9) < 1.05;
  const prefix = 'mk:'+(x|0)+','+(z|0)+':';
  const marks = street.ex(x,z,11.5,false,false).filter(e => e.i.startsWith(prefix));
  for (const a of marks) {
    assert.ok(strip(a.x,a.z));
    for (const b of marks) if (a !== b) {
      const dx = b.x-a.x, dz = b.z-a.z, d = Math.hypot(dx,dz);
      assert.ok(d > .75,'separate standing marks');
      if (a.circle.key !== b.circle.key) continue;
      assert.ok(d < 2.3 && dx*Math.sin(a.y)+dz*Math.cos(a.y) > .45,'face the same stall');
      if (a.circle.kind === 'vendor') pairs++;
    }
  }
}
assert.ok(pairs >= 24);

function people(entries) {
  return entries.map(e => {
    assert.ok(!e.wv);
    return { x:e.x, z:e.z, y:0, yaw:e.y, wt:1e9, gaitMode:0, circle:{...e.circle},
      hs0:hashString(e.i), npc:{uuid:e.i,age:30}, activity:e.ac };
  });
}
function play(entries,hz) {
  const all = people(entries), start = all[0], heard = new Set(), spoke = new Set();
  const dt = 1/hz;
  let idle = false, quiet = false;
  for (let i = 0; i < hz*50; i++) {
    const t = i*dt;
    pl.placeTalk(all,t,start.x,start.z,null);
    const speaking = new Set();
    for (const a of all) {
      const c = a.circle, before = a.nodWeight;
      a.gesture = c.peer || c.wait ? 'none' : idleCue(a,dt,false,false,12,17);
      if (a.gesture !== 'none') idle = true;
      stepPosture(a,t,0,0);
      if (i) assert.ok(Math.abs(before-a.nodWeight) <= 3*dt,'smooth listener nod');
      if (a.nodWeight) { heard.add(a); assert.ok(c.peer?.circle.speaking); }
      assert.equal(!!a.murmur,!!c.speaking);
      if (!c.speaking) continue;
      assert.ok(!speaking.has(c.key),'one speaker per group');
      assert.equal(c.peer.circle.peer,a);
      assert.equal(c.peer.circle.key,c.key);
      assert.ok(c.age < c.length);
      if (c.kind === 'vendor') assert.equal(c.peer.circle.kind,'customer');
      speaking.add(c.key); spoke.add(a);
    }
    if (!speaking.size) quiet = true;
  }
  assert.ok(idle && quiet);
  assert.equal(spoke.size,all.length);
  assert.equal(heard.size,all.length);
}
for (const entries of [market,lunches.get(4)]) for (const hz of [15,60]) play(entries,hz);

// A waiting adult can predate the child. The first wave belongs to the
// pair, not to every rebuild of the crowd list. Use the actual gesture clock.
let school;
globalThis.__game = { weekday: 4, schoolBreak: false };
try {
  for (const [lat,lon,level] of data.sc) if (!level) {
    const rows = pl.ex(toX(lon),toZ(lat),15.3,false,false);
    const pupil = rows.find(r => r.circle?.greet);
    if (!pupil) continue;
    school = group(rows,pupil.circle.key);
    break;
  }
} finally { delete globalThis.__game; }
assert.deepEqual(school.map(e => e.circle.kind),['guardian','pupil']);
assert.ok(!school[0].ph);
for (const hz of [15,60]) {
  const family = people(school), [adult,child] = family, dt = 1/hz;
  child.npc.age = 10;
  const acts = createActor(), habits = createHabits(acts,{seed:child.hs0});
  let list = family, wave = false, waves = 0, frames = 0, talks = 0, listens = 0;
  for (let i=0; i<hz*48; i++) {
    if (!(i % (hz*4))) list = [...list].reverse();
    const t = i*dt;
    pl.placeTalk(list,t,adult.x,adult.z,null);
    const c = child.circle;
    stepGait(child,0,dt,false,c.wave ? -3 : 0);
    stepPosture(child,t,0,0);
    habits.step(child,dt,null,child.murmur); acts.advance(dt);
    if (child.gaitMode === -3) frames++;
    if (acts.playing('wave_small') && !wave) waves++;
    wave = acts.playing('wave_small');
    if (habits.get('say')) { talks++; assert.ok(!wave && !acts.playing('nod')); }
    if (habits.get('listen')) { listens++; assert.ok(adult.circle.speaking && !c.speaking); }
  }
  assert.equal(waves,1);
  assert.ok(Math.abs(frames/hz-1.44) < .1);
  assert.ok(talks && listens);
}

// A drink fits in the pause, including when it was due mid-sentence.
for (const hz of [15,60]) {
  const all = people(lunches.get(4)), drinker = all[1], dt = 1/hz;
  drinker.sbg = 4;
  const acts = createActor(), habits = createHabits(acts,{seed:drinker.hs0});
  let drank = false, spoke = false;
  for (let i=0; i<hz*90; i++) {
    const t = i*dt;
    pl.placeTalk(all,t,drinker.x,drinker.z,null);
    const c = drinker.circle;
    drinker.gesture = c.peer || c.wait ? 'none' : idleCue(drinker,dt,false,false,12,17);
    habits.step(drinker,dt,null,drinker.murmur); acts.advance(dt);
    if (habits.get('say')) {
      spoke = true;
      assert.equal(habits.get('say').side,'R');
    }
    assert.equal(habits.get('cup').side,'L');
    if (acts.playing('sip')) {
      drank = true;
      assert.ok(!c.peer && !drinker.murmur && !habits.get('say'));
      assert.equal(drinker.gesture,'none');
    }
  }
  assert.ok(spoke && drank);
}

// Use the real close-up hand allocator. The speaker's normal idle wave
// must not own their hands or stop the listener from answering.
const pair = people(market.slice(0,2)), [a,b] = pair;
const step = (list,t,selected=null,coll) => pl.placeTalk(list,t,list[0].x,list[0].z,selected,coll);
let t = 0;
for (; t < 30; t += .05) {
  step(pair,t);
  if (a.circle.speaking && a.circle.age < .1) break;
}
assert.ok(t < 30);
const acts = createActor(), habits = createHabits(acts,{seed:77});
for (let j=0; j<10; j++) {
  step(pair,t+j*.05); habits.step(a,.05,null,a.murmur); acts.step(.05);
}
assert.ok(acts.playing('talk_hand'));
assert.ok(!acts.playing('wave'));
step(pair,t+.55,b.npc.uuid);
assert.ok(!a.murmur && !b.circle.peer);
step(pair,t+.65);
assert.ok(!a.murmur,'no half sentence after the player leaves');
step(pair,t+1);
for (const prop of [{ph:1},{gesture:'watch'},{yaw:a.yaw},{y:1},{x:a.x+4},{re:{}},{wv:1},{kdT:1},{gaitMode:1},{st:{}},{act:{}}]) {
  const list = people(market.slice(0,2));
  Object.assign(list[1],prop);
  step(list,t);
  assert.ok(list.every(p => !p.murmur && !p.circle.peer));
}
const wall = {kindAt:(x,z) => Math.hypot(x-(a.x+b.x)*.5,z-(a.z+b.z)*.5)<.1 ? 1 : 0};
const blocked = people(market.slice(0,2));
step(blocked,t,null,wall);
assert.ok(blocked.every(p => !p.circle.peer));
const fence = people(market.slice(0,2));
step(fence,t,null,{hits: p => Math.abs(p.x-(a.x+b.x)/2)+Math.abs(p.z-(a.z+b.z)/2)<.2});
assert.ok(fence.every(p => !p.circle.peer));
let closed = true, checks = 0;
const gate = {hits: () => { checks++; return closed; }};
const waiting = people(market.slice(0,2)), resumed = new Set();
for (let i=0; i<1200; i++) {
  closed = i<300 || i>=900;
  step(waiting,t+i/30,null,gate);
  if (i<300 || i>=1000) assert.ok(waiting.every(p => !p.circle.peer));
  if (!closed) for (const p of waiting) if (p.murmur) resumed.add(p);
}
assert.ok(checks > 2 && checks < 50);
assert.equal(resumed.size,2,'both directions checked after the gate opens');
const pickup = people(school);
for (let i=0; i<300 && !pickup[0].circle.peer; i++) step(pickup,t+i/10);
assert.ok(pickup[0].circle.peer);
pickup[0].circle = undefined;
step([pickup[0]],t+30);
assert.ok(!pickup[1].circle.peer && !pickup[1].murmur);
const live = people(market.slice(0,2));
step(live,t);
assert.ok(live[0].murmur);
step([live[0]],t+.1);
assert.ok(live.every(p => !p.circle.peer && !p.murmur),'clear both sides on removal');
console.log('[PASS] Standing groups, low-spec pairs, nod timing, hand use, separation and interruptions');
