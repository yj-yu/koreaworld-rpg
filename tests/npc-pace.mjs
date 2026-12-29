import assert from 'node:assert/strict';
import { companionTurn, pavementOffset, streetPace, schedulePace } from '../public/npc/pace.js';
import { hashString } from '../public/npc/core.js';
import { meetStride, stepGait } from '../public/npc/gait.js';
import { kerbEnd, pavementApproach, pauseAtSide, pedestrianFlow } from '../public/npc/walking.js';

// An elbow with a 20 m run on each side. A person walking back to the
// bend keeps the same kerb as someone who just turned the corner.
{
  const pts = [0,0,20,0,20,20], ch = { p:pts, c:1 };
  const a = { pts,ch,x:20,z:20,d:-1,vi:1 };
  assert.equal(kerbEnd(a),4);
  assert.equal(kerbEnd({...a,d:1}),2);
  assert.equal(kerbEnd({...a,vi:2}),4);
  const pavement = { kindAt:()=>2 };
  const aim = (actor=a,x=19,clear=()=>true,world=pavement) =>
    pavementApproach(actor,0,-1,20,x,0,world,clear);
  const legs = [];
  assert.deepEqual(aim(a,19,(...p)=>{ legs.push(p); return true; }),{x:19,z:15,ux:0,uz:-1});
  assert.deepEqual(legs,[[20,20,19,15],[19,15,19,0]]);
  assert.ok(3/(20-aim(a,17).z) <= .33+1e-9);
  assert.equal(aim(a,19.7),undefined);
  assert.equal(aim({...a,z:7}),undefined);
  assert.equal(aim(a,19,()=>false),undefined);
  assert.equal(aim(a,19,(_,z)=>z===20),undefined);
  assert.equal(aim(a,19,undefined,{kindAt:(x,z)=>z>0?1:2}),undefined);
  for (const change of [{_np:{}},{xg:1},{_crossWalk:true},{ch:{...ch,bridge:true}},{ch:{...ch,trail:1}},{vi:0}])
    assert.equal(aim({...a,...change}),undefined);
  const fwd = {...a,d:1,x:0,z:0};
  assert.deepEqual(pavementApproach(fwd,1,0,20,20,1,pavement,()=>true),{x:5,z:1,ux:1,uz:0});
  assert.deepEqual(a,{ pts,ch,x:20,z:20,d:-1,vi:1 });

  const lead = {...aim(a),pause:17};
  const back = {...a,x:19.25,z:16.45,wt:0};
  for (const change of [{_np:{}},{_nq:1},{_cp:{}},{_rd:1},{xg:1},{_crossWalk:true},
      {wsPh:true},{gesture:'phone'},{talkT:1},{re:{hot:true}},{fell:true},{z:17}]) {
    const b = {...back,...change};
    pauseAtSide(b,lead,pavement);
    assert.equal(b.wt,0);
  }
  pauseAtSide(back,lead,{kindAt:()=>1});
  pauseAtSide(back,lead,{...pavement,inTrafficLane:()=>true});
  assert.equal(back.wt,0);
  pauseAtSide(back,lead,pavement);
  assert.deepEqual(back,{...a,x:19.25,z:16.45,wt:17});
  back.wt = 22;
  pauseAtSide(back,lead,pavement);
  assert.equal(back.wt,22);
}

const commute = [8, 9, 'commute_transit'];
const person = () => ({ npc: { age: 28 }, spd: 1.32, hs0: 10, p: .1, hs: 1, arch: 'kr-casual-m', x: 0, z: 0 });
const distances = [];
for (const hz of [30, 60, 120]) {
  const a = person(), dt = 1 / hz;
  function advance(seconds, wet = false, nearby = false) {
    for (let i = 0; i < seconds * hz; i++) {
      const prev = a._pace ?? a.spd;
      const v = streetPace(a, dt, wet, nearby, 1, 0);
      assert.ok(v - prev <= 1.55 * dt + 1e-8 && prev - v <= 3.6 * dt + 1e-8);
      a.x += v * dt;
      stepGait(a, v * dt, dt, true);
    }
  }
  schedulePace(a, commute, 8.25, 150);
  advance(3);
  assert.equal(a._pace, a.spd);
  schedulePace(a, commute, 8.74, 140);
  advance(2);
  assert.ok(a._pace > a.spd && a.gaitMode === 1);
  schedulePace(a, commute, 8.95, 98);
  advance(3);
  assert.equal(a.gaitMode, 2);
  distances.push(a.x);
  schedulePace(a, commute, 8.97, 56);
  assert.equal(a._rush, true);
  schedulePace(a, commute, 8.98, 50);
  advance(1);
  assert.equal(a.gaitMode, 1);
  schedulePace(a, commute, 8.99, 57);
  assert.equal(a._rush, false);
  schedulePace(a, [9, 10, 'exercise_run'], 9.2);
  a.activity = 'exercise_run';
  advance(3);
  assert.equal(a.gaitMode, 2);
  stepGait(a, 0, dt, true);
  assert.equal(a.gaitMode, 2, 'a waypoint handoff does not switch gait');
  streetPace(a, dt, false, false, 0, 1);
  assert.equal(a._clear, 0, 'tight turns reset the acceleration timer');
  advance(1, true);
  assert.equal(a.gaitMode, 1);
  advance(.5);
  assert.equal(a._pace, a.spd, 'brief clearance does not start another run');
  advance(3, false, true);
  assert.equal(a._pace, a.spd);
  for (const flag of ['_crossWalk', 'xg', '_escort', 'cmp', '_rd', '_cp']) {
    a[flag] = true; advance(3); assert.equal(a._pace, a.spd, flag); a[flag] = false;
  }
  for (const age of [9, 72]) {
    a.npc.age = age; advance(3); assert.equal(a._pace, a.spd);
  }
  a.npc.age = 30;
  schedulePace(a, [10, 11, 'park_leisure'], 10.99, 180);
  advance(4);
  assert.equal(a._pace, a.spd, 'the live plan supersedes an old exercise tag');
}
assert.ok(Math.max(...distances) - Math.min(...distances) < .1);

// Ordinary pavement walkers use the cr:tile:slot seed and are outside the
// named citizens' schedule loop. Test actual gait, not just intent flags.
function streetTrip(activity, age, index = 0, hz = 30, extra = {}, wet = false, nearby = false) {
  const hs0 = hashString('cr:' + Math.floor(index / 16) + ',0:' + index % 16);
  const a = { ...person(), npc: { age }, isCrowd: true, ch: {}, hs0, activity, _tx: 120, _tz: 0, ...extra };
  const dt = 1 / hz;
  let runs = 0, duration = 0;
  for (let i = 0; i < hz * 20; i++) {
    const prev = a.gaitMode, v = streetPace(a, dt, wet, nearby, 1, 0);
    stepGait(a, v * dt, dt, true);
    a.x += v * dt;
    if (a.gaitMode === 2) { duration += dt; if (prev !== 2) runs++; }
  }
  assert.equal(a.gaitMode, 1);
  assert.ok(runs <= 1 && (!runs || duration > 3 && duration < 6));
  return { runs, duration, distance: a.x };
}
const sample = (act, age) => Array.from({ length: 256 }, (_, i) => streetTrip(act, age, i).runs);
const school = sample('commute_transit', 17), work = sample('commute_transit', 30);
const meet = sample('social_chat', 24), park = sample('park_leisure', 29);
const totals = [school, work, meet, park].map(group => group.filter(Boolean).length);
assert.ok(totals[0] < 80 && totals[0] > totals[1] && totals[1] > totals[2] && totals[2] > 0 && !totals[3]);
const id = work.indexOf(1);
const trip = (hz, options, wet, nearby) => streetTrip('commute_transit', 30, id, hz, options, wet, nearby);
const lengths = [30, 60, 120].map(hz => trip(hz).distance);
assert.ok(Math.max(...lengths) - Math.min(...lengths) < .15);
for (const option of [{ _crossWalk: true }, { xg: 1 }, { _escort: true }, { cmp: true }, { _rd: 1 },
  { _cp: true }, { _walk: { scale: .8 } }, { npc: { age: 15 } }, { npc: { age: 60 } },
  { ch: null }, { _jog: false }, { _tx: 8 }]) {
  assert.equal(trip(30, option).runs, 0, JSON.stringify(option));
}
assert.equal(trip(30, {}, true).runs, 0);
assert.equal(trip(30, {}, false, true).runs, 0);
// Approach a real endpoint instead of carrying the sprint into a crossing.
for (const hz of [30, 60, 120]) {
  const a = { ...person(), _tx: 13, _tz: 0, activity: 'commute_transit', isCrowd: true, ch: {} };
  let peak = 0;
  for (let i = 0; i < hz * 10 && a.x < a._tx - .34; i++) {
    const v = streetPace(a, 1 / hz, false, false, 1, 0);
    peak = Math.max(peak, v);
    a.x += v / hz;
  }
  assert.ok(peak > 2.65 && a.x >= a._tx - .34);
  assert.equal(a._pace, a.spd, 'back to walking before the endpoint');
}
console.log('20 s clear pavement, runners / 256 (17 and 30 transit, meeting, park)', totals);

for (const row of [[8, 9, 'work_focus', 'work'], [8, 9, 'social_chat', 'leisure']]) {
  const a = person();
  schedulePace(a, row, 8, 112);
  assert.equal(a._rush, true);
  for (const [hour, distance] of [[8.25, 112], [8, 57], [8, 800], [8, undefined]]) {
    schedulePace(a, row, hour, distance);
    assert.equal(a._rush, false, 'only hurry briefly towards a known, reachable anchor');
  }
  a._at = 1;
  schedulePace(a, row, 8, 112);
  assert.equal(a._rush, false);
}

// A runner approaching a queue on a narrow pavement must physically brake.
const a = person(), queue = {x:12,z:0}, flow = pedestrianFlow(() => false);
a.activity = 'exercise_run';
let fastest = 0;
for (let i = 0; i < 600; i++) {
  flow.frame([a,queue], 1 / 60);
  const v = streetPace(a, 1 / 60, false, false, 1, 0);
  fastest = Math.max(v, fastest);
  a.x += flow.steer(a, 1, 0, v, 1 / 60).scale * v / 60;
}
assert.ok(fastest > 2.65 && a.x < 11.4 && a.x > 11 && a._pace === a.spd);

// A companion on a clear pavement can gain on the other after a short
// delay. Both still use their own paths and the usual acceleration limits.
for (const hz of [15, 30, 60, 120]) for (const singleFile of [false, true]) {
  const a = person(), b = person(), dt = 1 / hz;
  a.pts = b.pts = [0, 0, 100, 0];
  a.d = b.d = 1;
  Object.assign(a, { _cp: b, x: 0, y: 0, z: 0, gaitMode: 1, spd: 1.57 });
  Object.assign(b, { _cp: a, x: -1.1, y: 0, z: singleFile ? .2 : .8, gaitMode: 1, spd: 1.12 });
  for (let i = 0; i < 16 * hz; i++) {
    if (i === 6 * hz) b.x -= .92;
    for (const p of i % 2 ? [a, b] : [b, a]) {
      const v = p._pace ?? p.spd;
      const next = streetPace(p, dt, false, false, 1, 0);
      assert.ok(next - v <= 1.55 * dt + 1e-8 && v - next <= 3.6 * dt + 1e-8);
      assert.ok(next >= .7 * p.spd && next <= p.spd + .16 + 1e-8);
      p.x += next * dt;
    }
    if (singleFile) assert.ok(a.x - b.x > .65, 'leave room when directly behind');
    if (i % (6 * hz) === 6 * hz - 1) assert.ok(Math.abs(a.x - b.x - (singleFile ? .85 : .16)) < .16);
  }
  assert.equal(b.z, singleFile ? .2 : .8);
  b.x = a.x - 2;
  for (const [wet, near] of [[true, false], [false, true]]) {
    b._pace = b.spd;
    assert.ok(streetPace(b, dt, wet, near, 1, 0) <= b.spd, 'no catch-up burst');
  }
  for (const other of [{ y: 4 }, { xg: 1 }, { _crossWalk: true }, { _cp: undefined }, { pts: [] }, { d: -1 }, { wt: 1 }]) {
    a._pace = a.spd;
    const prev = { ...b };
    Object.assign(b, other);
    assert.equal(streetPace(a, dt, false, false, 1, 0), a.spd);
    assert.equal(b.x, prev.x);
    for (const key of Object.keys(other)) b[key] = prev[key];
  }
}

// A meeting can begin a fraction of a step away, with someone facing
// the other way. Turn before moving and animate even the last few cm.
for (const hz of [15, 30, 60, 120]) for (const distance of [.05, .145, 1.4, 3.25]) {
  const a = person(), dt = 1 / hz;
  a.yaw = Math.PI;
  let left = distance, last = 0;
  for (let i = 0; i < 5 * hz && left > .0001; i++) {
    const yaw = a.yaw, phase = a.p;
    const step = meetStride(a, 0, 1, left, a.spd, dt);
    assert.ok(step >= 0 && step <= left && step <= a.spd * dt);
    assert.ok(Math.abs(a.yaw - yaw) <= 5.2 * dt + 1e-8);
    if (step) assert.ok(Math.cos((a.yaw + yaw) / 2) > 0, 'turn without walking backwards');
    stepGait(a, step, dt, true);
    assert.equal(phase !== a.p, step > 0);
    left -= step;
    last = step / dt;
  }
  assert.ok(left <= .0001 && last < .5, 'slow down before stopping at the meeting');
}

// Keep the same side through a bend, allow only as much space as the
// pavement has, and never move somebody off their own crossing line.
{
  const a = person(), b = person(), path = [0, 0, 20, 0];
  a._cp = b; b._cp = a; a._wt = b._wt = { a, b };
  a.pts = b.pts = path; a.d = b.d = 1; a.z = .4; b.z = -.4;
  for (const share of [.02, .5, .98]) {
    a.ln = b.ln = share;
    for (const [ux, uz] of [[1, 0], [0, 1], [-1, 0]]) {
      const x = pavementOffset(1.2, .8, share, a, ux, uz), y = pavementOffset(1.2, .8, share, b, ux, uz);
      assert.ok(x <= 1.2 && y >= -.8 && Math.abs(x - y - 1) < 1e-8);
    }
    assert.equal(pavementOffset(.4, .3, share, a, 1, 0), pavementOffset(.4, .3, share, b, 1, 0));
    b.xg = 1;
    assert.equal(pavementOffset(1, 1, share, a, 1, 0), pavementOffset(1, 1, share));
    b.xg = 0;
  }
}

// The same pair should merge into single file in either update order.
// Snapshot both positions with the real pedestrian grid before each step.
for (const hz of [15, 30, 60, 120]) {
  function merge(reverse) {
    const a = person(), b = person(), grid = pedestrianFlow(() => true);
    a._cp = b; b._cp = a; a._wt = b._wt = { a, b };
    a.pts = b.pts = [0, 0, 18, 0]; a.z = .4; b.z = -.4;
    const pair = reverse ? [b, a] : [a, b], dt = 1 / hz;
    for (const p of pair) Object.assign(p, { d: 1, vi: 1, _tx: 18, _tz: 0, y: 0, gaitMode: 1 });
    for (let k = 0; k < 10 * hz; k++) {
      grid.frame(pair, dt);
      for (const p of pair) {
        const dx = p._tx - p.x, dz = p._tz - p.z, d = Math.hypot(dx, dz);
        const v = streetPace(p, dt, false, false, dx / d, dz / d);
        const r = grid.steer(p, dx / d, dz / d, v, dt);
        p.x += v * r.scale * dt * r.fx; p.z += v * r.scale * dt * r.fz;
      }
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= .65);
    }
    assert.ok(a.x - b.x > .7 && b.x > 10);
    return [a.x, a.z, b.x, b.z];
  }
  assert.deepEqual(merge(false), merge(true));
}

// At a fork the second person can only follow a currently legal exit.
{
  const path = {}, next = {}, on = [next, 0], back = [next, 1], other = [{}, 0];
  const exits = [other, back, on];
  const a = { x: 0, z: 0, y: 2, d: 1, ch: path };
  const b = a._cp = { _cp: a, x: .8, z: .2, y: 2, pCh: path, ch: next, d: 1 };
  assert.equal(companionTurn(a, exits), on);
  assert.equal(companionTurn(a, [other, back]), undefined, 'closed or wrong direction');
  for (const blocked of [{ _g: [1,2] }, { pCh: {} }, { y: 4 }, { x: 4 }, { _rd: 6 }, { _cp: null }]) {
    const copy = { ...b, ...blocked };
    a._cp = copy;
    assert.equal(companionTurn(a, exits), undefined);
  }
  a._cp = b;
  b._np = { via: back, from: true };
  assert.equal(companionTurn(a, exits), back);
  assert.equal(companionTurn(a, [on]), undefined);
  a._g = [1,2];
  assert.equal(companionTurn(a, exits), undefined, 'keep an assigned destination');
  delete a._g;
  assert.ok(!a._np && !a.xg, 'the signal and crossing path remain independent');
  a.d = -1;
  assert.equal(companionTurn(a, exits), undefined, 'opposite end');
}

console.log('[PASS] NPC pace, schedules, safe crossings, companions, queue and weather at 15/30/60/120 Hz');
