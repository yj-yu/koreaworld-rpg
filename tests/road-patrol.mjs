// Replay a citizen call through the real dispatcher clients, including treatment
// and loading. Move the vehicles to their stops on a fixed clock. Route choice
// and driving are tested in ambulance-dispatch.mjs and station-dispatch.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { witness as W, TALK } from '../public/life/witness.js';
import { createCallers } from '../public/life/callers.js';
import { createCasualties } from '../public/life/casualties.js';
import { createStreetEvents } from '../public/npc/street-events.js';
import { createReacts } from '../public/npc/street-reacts.js';
import { createService } from '../public/traffic-ext/incidents.js';
import { createService as ambulance } from '../public/traffic-ext/ambulance.js';

const dt = .05;
function town({ count = 3, open = () => true, busy = 0, delay = 4, van, walkers } = {}) {
  let t = 0, peak = 0, blocked = 0, attempts = 0, disposed = 0;
  const S = globalThis.__koopStreetEvents = createStreetEvents(() => t);
  const C = globalThis.__koopCasualties = createCasualties(), log = [], acts = new Set();
  C.on(name => log.push(name));
  const all = [], road = { p: [-90, 0, 90, 0], c: 2 };
  for (let i = 0; i < count; i++) all.push({ npc: { uuid: 'p' + i, age: 36 }, hs0: 103 * (i + 1), x: i * 1.6, y: 0, z: 0, ch: road, pts: road.p, d: 1, vi: 1, wt: 0, yaw: 0, spd: 1.2, gaitMode: 1, gaitSpeed: 1.2 });
  const R = createReacts(S, { ok: (x, z) => z > -1 && z < 4, solid: () => false, turn: () => 1, free() {}, join() {} }, () => t);
  const callers = createCallers({ witness: W, reacts: R, open, walkers: () => walkers?.callers });
  const st = { mode: 'walk', pos: { x: 0, y: 0, z: 0 } };
  const G = globalThis.__game = {
    st, npc: { active: all, ambient: { sim: walkers } }, traffic: {}, avatar: { makeDouble: async () => ({
      size: 1, obj: new THREE.Object3D(), body: { size: 1, row: 0, level: 3 }, step() {}, dispose() {},
      acts: { start(name) { acts.add(name); return { g: { name } }; }, stop() {} },
    }) },
  };
  const replies = [], runs = [], sent = [], phases = new Set(), scene = new THREE.Scene(), agents = [];
  const dispatch = G.traffic.dispatch = { services: [], runs, free: kind => !runs.some(r => r.kind === kind),
    call(o) {
      if (o.kind === 'police' && ++attempts <= busy) return null;
      const med = o.kind === 'ambulance', m = new Float64Array(16);
      m[4] = med ? 0 : o.x + 5; m[5] = o.y; m[6] = med ? 0 : o.z + 3; m[8] = 1;
      const ag = { slot: sent.length, active: true, motion: m, len: med ? 5.3 : 4.6, wid: 1.85 };
      if (med) ag.im = van;
      const r = { o, kind: o.kind, x: o.x, y: o.y, z: o.z, ag, start: t, state: 'drive', left: 27,
        place: (s, a) => [m[4] + s, m[6] + a], aim() {}, settle: () => true,
        release({ siren, reason = 'done' } = {}) {
          assert.notEqual(r.state, 'end'); r.end = t; r.siren = siren; r.state = 'end';
          runs.splice(runs.indexOf(r), 1); agents.splice(agents.indexOf(ag), 1);
          o.onEnd(r, reason);
        },
        cancel() { r.release(); },
      };
      agents.push(ag); runs.push(r); sent.push(r); return r;
    },
  };
  const c = { THREE, scene, st, agents, dispatch, G: () => G, random: () => .5, coll: { push: () => false }, surf: (x, z, y) => y >= 6 ? 8 : 0, ground: () => 0, veil() {} };
  const med = van && ambulance(c), api = createService(c), sites = api.roadside.sites;
  const add = (x, y, z, r, kind, ref) => { if (ref?.on && r < .25) blocked++; };
  const step = async (seconds, stop) => {
    for (let i = 0; i < seconds / dt && !stop?.(); i++) {
      t += dt; C.step(dt); W.step(dt); R.frame(all, t); callers.frame(all);
      if (walkers?.react.act[0]) walkers.react.tick(0, dt);
      for (const a of all) if (!a.kdT) R.step(a, dt, null, 0, 0);
      for (const a of all) if (a.re?.ph === 'talk' && a.gl === '괜찮아요, 고맙습니다!' && !replies.includes(a.npc.uuid)) replies.push(a.npc.uuid);
      for (const r of runs) if (r.state === 'drive' && t - r.start > delay) { r.state = 'there'; r.left = 0; r.o.onStop(r); }
      med?.frame(dt, t, add); api.frame(dt, t, add);
      for (const s of sites) {
        if (s.job) phases.add(s.job.phase);
        if (s.props && !s.watched) {
          s.watched = true;
          s.props.o.geometry.addEventListener('dispose', () => disposed++);
          s.mat.addEventListener('dispose', () => disposed++);
        }
        if (s.props) peak = Math.max(peak, s.props.cones.filter(q => q.on).length);
      }
      if (i % 10 === 0) await new Promise(resolve => setImmediate(resolve));
    }
  };
  const close = () => {
    api.dispose(); med?.dispose();
    assert.equal(sites.size, 0); assert.equal(api.crew.list.length, 0); assert.equal(api.jobs.length, 0);
    assert.equal(scene.children.length, 0); assert.equal(runs.length, 0); assert.equal(dispatch.roadside, undefined);
    for (const id of W.calls.keys()) { assert.ok(!id.startsWith('road:'), id); W.drop(id); }
  };
  return { S, C, st, all, api, med, sites, dispatch, log, acts, phases, sent, scene, step, close, replies,
    get t() { return t; }, get peak() { return peak; }, get blocked() { return blocked; },
    get attempts() { return attempts; }, get disposed() { return disposed; },
  };
}

{
  const a = town({ busy: 1 }); await a.step(.4);
  const e = a.S.post('crash', 0, -8, { who: {} });
  a.S.post('crash', 7, -8, { who: {} });
  await a.step(3);
  const call = W.calls.get('road:' + e.id);
  assert.equal(call.state, 'phone'); assert.equal(call.to, 112);
  assert.equal(a.all.filter(p => p.re?.phone).length, 1);
  assert.equal(a.sites.size, 1); assert.equal(a.sent.length, 0);
  const original = call.who.a; original.kdT = 10;
  await a.step(TALK - .5); assert.equal(a.attempts, 0, 'the replacement has to speak too');
  a.S.post('crash', 55, -8, { who: e.who });
  await a.step(15, () => a.sent.length);
  assert.equal(a.attempts, 2); assert.equal(a.sent.length, 1);
  const [r] = a.sent; assert.equal(r.kind, 'police'); assert.equal(r.x, 0, 'fixed impact');
  assert.equal(a.api.crew.list.length, 0); assert.equal(a.peak, 0);
  const reporter = a.api.jobs[0].F.by.key;
  assert.notEqual(reporter, original.npc.uuid);
  await a.step(90, () => !!r.end);
  assert.equal(r.siren, false); assert.equal(a.sent.length, 1);
  assert.deepEqual(a.replies, [reporter], 'only the actual caller answers the officer');
  assert.deepEqual([...a.phases], ['reported', 'enroute', 'secure', 'assist', 'clear', 'return']);
  assert.equal(a.peak, 2); assert.ok(a.blocked); assert.equal(a.disposed, 2);
  assert.equal(a.C.list.length, 0); assert.equal(a.api.crew.list.length, 0);
  for (const act of ['pick_up', 'baton', 'text']) assert.ok(a.acts.has(act), act);
  a.close();
}
{
  const a = town({ open: () => false });
  a.S.post('crash', 0, -18); await a.step(13); assert.equal(a.sent.length, 0); assert.equal(a.sites.size, 0);
  a.close();
}
// A blocked route can end an accepted run before a single officer gets
// out. Keep this report and its witness, not the previous vehicle.
for (const reason of ['stuck','gone']) {
  const a = town({ busy: 1 }); await a.step(.4); a.S.post('crash', 0, -8, { who: {} });
  await a.step(20, () => a.sent.length);
  const [first] = a.sent, [job] = a.api.jobs, reporter = job.F.by;
  const stayed = !![...a.sites][0].witness;
  assert.ok([...W.calls.values()].some(q => q.by === reporter));
  assert.equal(job.run, first);
  first.release({ reason });
  await a.step(4);
  assert.equal(job.run, null); assert.equal(a.attempts, 2);
  assert.equal(a.peak, 0); assert.equal(a.api.crew.list.length, 0);
  await a.step(3, () => a.sent.length > 1);
  assert.equal(a.attempts, 3); assert.equal(a.api.jobs[0], job); assert.equal(job.F.by, reporter);
  assert.equal(a.dispatch.runs.length, 1); assert.equal(job.run, a.sent[1]);
  first.o.onEnd(first, 'gone');
  assert.equal(job.run, a.sent[1], 'late completion cannot release the new patrol');
  await a.step(95, () => !!a.sent[1].end);
  assert.equal(a.peak, 2); assert.equal(a.disposed, 2); assert.equal(a.sites.size, 0);
  assert.equal(a.api.stats.by.road, 1);
  assert.deepEqual(a.replies, stayed ? [reporter.key] : []);
  a.close();
}
{
  const a = town(); a.S.post('crash', 0, -8);
  for (let i = 0; i < 4; i++) {
    await a.step(15, () => a.sent.length > i);
    a.sent[i].release({ reason: 'stuck' });
  }
  await a.step(10);
  assert.equal(a.attempts, 4); assert.equal(a.sites.size, 0);
  assert.equal(a.peak, 0); a.close();
}
{
  const a = town({ delay: 200 }); a.S.post('crash', 0, -8);
  await a.step(15, () => a.sent.length);
  await a.step(140);
  a.sent[0].release({ reason: 'stuck' });
  await a.step(13);
  assert.equal(a.attempts, 2);
  assert.equal(a.sites.size, 0, 'reassignment cannot restart the arrival deadline');
  assert.equal(a.dispatch.runs.length, 0); a.close();
}
for (const action of ['cancel','handoff','depart','arrived']) {
  const a = town(); a.S.post('crash', 0, -8);
  await a.step(15, () => a.sent.length);
  if (action === 'arrived') await a.step(10, () => a.api.crew.list.length);
  a.sent[0].release({ reason: action === 'cancel' ? 'cancel' : 'stuck' });
  if (action === 'handoff') a.dispatch.services.push({ wrecks() {}, scene: {x:1,z:-8,y:0} });
  if (action === 'depart') a.st.pos.x += 400;
  await a.step(10);
  assert.equal(a.attempts, 1, action); assert.equal(a.sites.size, 0); a.close();
}
// A stopped car covers both nominal cone positions. Approach from the
// free side without leaving props under the car or reaching through it.
{
  const a = town();
  a.st.car = { pos: new THREE.Vector3(5.1, 0, -10), speed: 0, yaw: 0 };
  a.S.post('crash', 0, -8);
  await a.step(42, () => a.peak === 2);
  assert.equal(a.peak, 2);
  const props = [...a.sites][0].props;
  assert.ok(props.cones.every(q => q.on && Math.abs(q.x - 5.1) >= 1.2));
  await a.step(70, () => a.sent[0].end);
  assert.ok(props.cones.every(q => !q.on)); a.close();
}
// The far crowd and the named citizens use the same witness service.
// Only the original caller may reply. A recycled slot is a new person.
import { createAmbientSim } from '../public/npc/ambient-crowd.js';
import { createWalkerCallers } from '../public/npc/ambient-callers.js';
for (const change of ['stay', 'recycle', 'fall']) {
  // Twelve nearer walkers on a bridge must not crowd the witness
  // out of the shortlist or react to the crash in the street below.
  const sim = createAmbientSim(change === 'stay' ? 13 : 1, () => .3), lines = [];
  for (let i = 0; i < sim.N; i++) {
    sim.ch[i] = {}; sim.seed[i] = 53 + i; sim.fade[i] = 1; sim.st[i] = sim.STATES.WALK;
    sim.mate[i] = sim.g3[i] = -1;
    if (i) { sim.y[i] = 5; sim.z[i] = -3; sim.x[i] = i * .3 - 2; }
  }
  sim.callers = createWalkerCallers(sim, (i, line) => lines.push(line));
  const a = town({ count: 0, walkers: sim });
  a.S.post('crash', 0, -8);
  await a.step(2, () => sim.react.phones(0));
  assert.ok(sim.react.phones(0));
  sim.react.frame(dt, { street: a.S });
  assert.ok(!sim.react.act.subarray(1).some(Boolean));
  await a.step(15, () => a.sent.length);
  assert.equal(a.sent.length, 1); assert.equal(a.api.jobs[0].F.by.key, 'walker-53');
  assert.ok(lines.some(line => line.includes('112')));
  const w = [...a.sites][0].witness; assert.ok(w?.walker && w.a.on());
  assert.equal(sim.react.phones(0), false); assert.equal(sim.gait[0], 0);
  if (change === 'recycle') sim.seed[0]++;
  if (change === 'fall') sim.falls.set(0, {});
  await a.step(65, () => !!a.sent[0].end);
  assert.equal(lines.includes('괜찮아요, 고맙습니다!'), change === 'stay');
  assert.equal(a.sites.size, 0); a.close();
}
// A patrol spending time at the kerb may arrive after the usual wait.
// The caller can still talk, but only a car on this street buys more time.
for (const deck of [0, 8]) {
  const a = town({ count: 1, delay: 92 });
  a.S.post('crash', 0, -8); await a.step(14, () => a.sent.length);
  const [site] = a.sites, [run] = a.sent, key = site.job.F.by.key;
  assert.ok(site.witness);
  run.ag.sr = true; run.ag.motion[5] = deck;
  await a.step(85);
  assert.equal(!!site.witness, !deck);
  if (!deck) {
    assert.ok(site.witness.extended);
    await a.step(60, () => !!run.end);
    assert.deepEqual(a.replies, [key]); assert.ok(run.end);
  }
  a.close();
}
{
  const a = town(); a.S.post('crash', 800, -8); a.S.post('crash', 0, -8, { power: .2 }); await a.step(.3);
  assert.equal(a.sites.size, 0); a.close();
}
{
  const a = town();
  a.S.post('crash', 0, -8); a.S.post('crash', 0, -8, { y: 8 });
  await a.step(1.5); assert.equal(a.sites.size, 2);
  a.st.pos.x = 400; await a.step(1);
  assert.equal(a.sites.size, 0); assert.equal(W.calls.size, 0); assert.ok(!a.all.some(p => p.re?.phone));
  a.st.pos.x = 0; await a.step(1); assert.equal(a.sites.size, 0, 'do not reopen stale reports');
  const ask = y => W.call({ id: 'patient' + y, x: 0, y, z: -5, kind: 'fallen', to: 119, near: 30, alone: 14 });
  assert.notEqual(ask(0), ask(8)); W.drop('patient0'); W.drop('patient8');
  a.S.post('crash', 0, -8, { who: {} }); await a.step(35, () => a.peak === 2);
  assert.equal(a.peak, 2); a.st.pos.x = 400; await a.step(1);
  assert.equal(a.disposed, 2); assert.equal(a.api.jobs.length, 0); a.close();
}
{
  const a = town({ busy: 99 }); a.S.post('crash', 0, -8);
  await a.step(35); assert.equal(a.attempts, 4); assert.equal(a.sites.size, 0); a.close();
}
{
  const a = town(); a.S.post('crash', 0, -8); a.S.post('fire', 0, -8); await a.step(12);
  assert.equal(a.sent.length, 0); a.close();
}
{
  const a = town(); a.S.post('crash', 0, -8); await a.step(13, () => a.sent.length);
  a.dispatch.services.push({ wrecks() {}, scene: { x: 1, z: -8, y: 0 } });
  await a.step(.5); assert.equal(a.sent[0].state, 'end'); assert.equal(a.api.crew.list.length, 0); a.close();
}

// Real 119 call and ambulance, including its own claim, body and stretcher.
const fetch0 = globalThis.fetch;
globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => {
  const b = readFileSync('public/models/traffic-pack.fmb'); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
} });
const fleet = await import('../src/fleet/models.js');
await fleet.loadTrafficPack('models/traffic-pack.fmb');
globalThis.fetch = fetch0;
const g = fleet.parkedGeometry('suv_mid', 'amb').clone();
g.setAttribute('aSig', new THREE.InstancedBufferAttribute(new Float32Array(4), 1));
const van = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), 4);
van.rIM = van; van.sigA = new Float32Array(4);
// fight.js also emits a shock when a person falls without a cause tag.
// Leave the 112 response to that service. A fight on another deck is unrelated.
for (const y of [0, 8]) {
  const a = town({ count: 5, van }); await a.step(.5);
  a.C.collapse({ who: 'citizen', key: 'fallen', pos: { x: 1, y: 0, z: -9, yaw: 0 } });
  a.S.post('shock', 1, -8, { y, who: 'fist-fight' });
  const assault = W.call({ id: 'assault:9', kind: 'assault', to: 112, x: 0, y, z: -9, see: 40, alone: 30 });
  await a.step(20);
  assert.equal(a.sent.filter(r => r.kind === 'police').length, +!!y);
  assert.equal(a.sent.filter(r => r.kind === 'ambulance').length, 1);
  assert.equal(W.calls.get('assault:9'), assault);
  a.sent.find(r => r.kind === 'ambulance').cancel(); a.close();
}
for (const why of ['', 'ill', 'blow', 'alone']) {
  const alone = why === 'alone', a = town({ count: alone ? 0 : 4, van });
  await a.step(.5);
  const p = a.C.collapse({ who: 'citizen', why: alone ? '' : why, key: 'victim', pos: { x: 2.5, y: 0, z: -9, yaw: .7 } });
  if (!why) a.S.post('crash', 1, -8);
  await a.step(4); assert.equal(a.sent.length, 0);
  assert.equal(W.calls.size, 1, 'only 119 for a casualty');
  const call = W.calls.get('fallen:' + p.id);
  assert.equal(call.to, 119);
  await a.step(25, () => a.sent.some(r => r.kind === 'ambulance') && (why || a.sent.length === 2));
  assert.equal(call.state, 'done'); assert.equal(!!call.by, !alone);
  const car = a.sent.find(r => r.kind === 'police'), aid = a.sent.find(r => r.kind === 'ambulance');
  assert.ok(aid); assert.equal(p.state, 'claimed');
  if (why) {
    assert.equal(car, undefined, 'no road patrol for illness, a fight or 119 fallback');
    aid.cancel(); a.close(); continue;
  }
  assert.ok(car); assert.equal(a.api.jobs[0].F.by, call.by);
  assert.ok(aid.start <= car.start && car.o.min > 6, 'reserve the stretcher space first');
  assert.equal(a.api.jobs[0].F.to, 119); assert.equal(p.by, a.med.jobs[0].id);
  const available = (x, z) => car.o.ok(null, 0, x, z);
  assert.ok(available(0, -5), 'a travelling van leaves no phantom loading area');
  await a.step(6, () => aid.state === 'there');
  assert.equal(available(0, -5), false, 'no parking behind an unloading van');
  assert.ok(available(5, -5) && available(0, 6), 'the far lane and the front stay open');
  assert.ok(car.o.ok(null, 0, 3.2, -5, 0, 1), 'a parallel lane stays open');
  assert.ok(!car.o.ok(null, 0, 3.2, -5, 1, 0), 'turning across the door is obstructed');
  aid.ag.motion[5] += 8;
  assert.ok(available(0, -5), 'the same location on a bridge is independent');
  aid.ag.motion[5] -= 8;
  await a.step(120, () => !!aid.end);
  assert.ok(available(0, -5), 'departure releases the loading area');
  assert.deepEqual(a.log, ['down', 'claimed', 'treating', 'gone']);
  assert.equal(a.peak, 2); assert.equal(aid.siren, true); assert.ok(!car.end);
  assert.ok([...a.sites][0].props.cones.every(q => q.on), 'protected until loaded');
  assert.equal(a.api.jobs[0].phase, 'assist');
  await a.step(55, () => !!car.end);
  assert.ok(car.end > aid.end); assert.equal(a.sent.length, 2); assert.equal(a.disposed, 2);
  assert.equal(call.state, 'done', 'police cannot drop another service’s report');
  assert.ok(a.acts.has('push_bed') && a.acts.has('baton'));
  console.log('Witness, dispatch, transport, clear (simulated seconds)', [aid.start, car.start, aid.end, car.end].map(t => t.toFixed(1)));
  a.close();
}
// A broken patrol route must not reopen 119 or interrupt the ambulance.
{
  const a = town({ count: 4, van }); await a.step(.5);
  const p = a.C.collapse({ who: 'citizen', key: 'retry', pos: { x: 2.5, y: 0, z: -9, yaw: .7 } });
  a.S.post('crash', 1, -8);
  await a.step(25, () => a.sent.length === 2);
  const [aid, car] = a.sent, call = W.calls.get('fallen:' + p.id);
  assert.equal(aid.kind, 'ambulance'); assert.equal(car.kind, 'police');
  car.release({ reason: 'gone' });
  await a.step(8, () => a.sent.length === 3);
  const replacement = a.sent[2];
  assert.equal(replacement.kind, 'police');
  assert.equal(a.api.jobs[0].F.by, call.by);
  assert.equal(p.by, a.med.jobs[0].id);
  assert.equal(replacement.o.ok(null, 0, 0, -5), false, 'keep the van loading area clear');
  await a.step(160, () => replacement.end);
  assert.ok(aid.end && replacement.end > aid.end);
  assert.equal(a.sent.length, 3); assert.equal(a.peak, 2);
  assert.deepEqual(a.log, ['down', 'claimed', 'treating', 'gone']);
  assert.equal(call.state, 'done'); assert.equal(a.sites.size, 0);
  a.close();
}
// A second casualty is found during treatment. Only one van is available.
// Keep the original traffic crew in place for both transports.
await import('../public/life/er-room.js');
for (const delay of [4, 94]) {
  const a = town({ count: 4, van, delay });
  const hospital = { kind: 'hospital', name: '시험병원', x: 500, z: 0 };
  a.dispatch.nearest = kind => kind === 'hospital' ? hospital : null;
  await a.step(.5);
  // Visiting residents can be absent from the district roster. The street
  // slot is free for someone else before the emergency room opens.
  const visitors = [];
  const hurt = x => {
    const npc = { uuid: 'v' + x, name: '방문객' + x, age: x > 0 ? 35 : 52 };
    const pos = { npc, x, y: 0, z: -9, yaw: .7 };
    visitors.push(npc);
    return a.C.collapse({ who: 'citizen', key: npc.uuid, name: npc.name, pos,
      onAway() { pos.npc = { uuid: 'next' }; } });
  };
  const first = hurt(2.5);
  assert.equal({ ...first }.citizen, undefined, 'incident copies do not carry the resident profile');
  await a.step(41 + delay, () => first.state === 'treating' && a.peak === 2);
  assert.equal(first.state, 'treating');
  const second = hurt(-2.5);
  await a.step(72, () => second.state === 'claimed');
  assert.equal(first.state, 'gone'); assert.equal(second.state, 'claimed');
  assert.ok([...a.sites][0].props.cones.every(q => q.on));
  if (delay === 4) assert.equal(W.calls.get('fallen:' + first.id), W.calls.get('fallen:' + second.id));
  else { // First call aged out. Do not send another patrol with the second ambulance.
    assert.equal(W.calls.get('fallen:' + first.id), undefined);
    await a.step(130, () => second.state === 'treating');
    assert.equal(second.state, 'treating'); assert.ok(a.t > 230);
    assert.ok([...a.sites][0].props.cones.every(q => q.on));
  }
  const patrol = a.sent.find(r => r.kind === 'police');
  await a.step(125, () => !!patrol.end);
  assert.equal(second.state, 'gone');
  assert.deepEqual(a.med.er.ward.map(w => [w.id, w.base]), [[first.key, hospital.name], [second.key, hospital.name]],
    'the emergency room has both patients once, in transport order');
  for (const [i, npc] of visitors.entries()) assert.equal(a.med.er.ward[i].npc, npc, 'same resident on the ward after leaving the street');
  assert.equal(a.sent.filter(r => r.kind === 'police').length, 1);
  assert.ok(patrol.end > a.sent.at(-1).end && a.sent.length === 3);
  console.log('Two patients, last transport and patrol departure', delay, a.sent.at(-1).end.toFixed(1), patrol.end.toFixed(1));
  assert.equal(a.disposed, 2); a.close();
}
van.dispose(); g.dispose(); van.material.dispose();
console.log('Road patrol OK. Calls, joint response, handoff, cancellation, two decks and release.');
