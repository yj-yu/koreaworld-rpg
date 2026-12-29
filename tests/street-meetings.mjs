import assert from 'node:assert/strict';
import fs from 'node:fs';
import { create } from '../public/npc/npc-sim.js';

const raw = fs.readFileSync('public/data/citizens/capacity.bin');
const sim = create(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), { econ: false });
const J = sim.so.J = JSON.parse(fs.readFileSync('public/data/npc/social.json', 'utf8'));
let id = 0;
function pair(distance) {
  const agent = ++id;
  return [0, 1].map(replica => ({
    isCrowd: true, _sj: 1, hs0: agent * 2 + replica, x: replica * distance, y: .1 * replica, z: 0, spd: 1.2,
    npc: { uuid: agent + ':' + replica, displayName: '김' + replica, sim: { agent, replica } },
  }));
}
const blocked = (distance, properties = {}) => {
  const [a, b] = pair(distance);
  Object.assign(b, properties);
  sim.tick([a, b], .6);
  assert.ok(!a.st && !b.st && !a.npc.met && !sim.so.say.length);
};
{
  const [a,b] = pair(1.2), counts = {...sim.so.n};
  sim.guided(a,b,'other');
  for (const kind of ['cv','mk','exit']) sim.guided(a,b,kind);
  assert.deepEqual(sim.so.log.splice(0).map(r=>[r[2],r[4],r[6]]),
    ['ask_cv','ask_mk','ask_exit'].map(kind=>[a.npc.uuid,b.npc.uuid,kind]));
  assert.deepEqual(sim.so.n,counts);
  assert.ok(!a.npc.met && !b.npc.met);
}
blocked(13);
blocked(1, { y: 3.5 });
blocked(1, { _crossWalk: true });
blocked(1, { xg: 1 });
blocked(4, { spd: .45 });
blocked(.3);
sim.o.ok = x => x < 2.1 || x > 2.9;
blocked(4);
sim.o.ok = () => true;
sim.o.coll = { push: (p, r, y) => y > .6 && Math.abs(p.x - .78) < r };
blocked(1.4);
delete sim.o.coll;

const [a, b] = pair(4);
sim.tick([a, b], .6);
assert.ok(a.st && b.st);
assert.equal(sim.so.say.length, 0);
assert.equal(sim.so.log.length, 0);
assert.ok(!a.npc.met);
sim.tick([a], .05);
assert.ok(!a.st && !b.st && !a.wt && !sim.so.log.length, 'interrupted approach releases both');
sim.tick([a, b], .6);
while (b.x > b.st.x + .15) {
  assert.equal(sim.so.say.length, 0);
  b.x = Math.max(b.x - b.spd * .1, b.st.x);
  sim.tick([a, b], .1);
}
assert.equal(sim.so.say.length, 4);
assert.equal(a.npc.met[b.npc.displayName], 1);
assert.ok(a.wt >= sim.so.say[3].t0 - sim.so.t + J.bubble, 'wait through the reply');
const lines = J.lines.fam;
const topic = lines.c.indexOf(sim.so.say[2].s);
assert.ok(topic >= 0);
assert.equal(sim.so.say[3].s, lines.d[topic]);
const seat = b.st = { s: 0 };
sim.tick([a, b], .1);
assert.ok(!a.st && b.st === seat && sim.so.say.length === 0, 'do not clobber a newer task');
b.st = b.wt = a.wv = 0;
sim.tick([b, a], 65);
assert.ok(!a.st && !b.st, 'same pair, reversed order is still cooling down');
assert.equal(sim.so.log.length, 1);
const [c, d] = pair(1.5);
sim.tick([c, d], .6);
assert.equal(c.st.x, c.x);
assert.equal(d.st.x, d.x, 'no step closer when already within speaking distance');
assert.equal(sim.so.say.length, 4);
const [e, f] = pair(30);
e._sj = f._sj = 0;
f.st = { s: 0 };
sim.tick([e, f], .6);
assert.ok(!e._cp && f.x === 30 && f.st, 'a seated person is not reassigned to a companion');
const [g, h] = pair(30);
g._sj = h._sj = 0;
sim.tick([g, h], .6);
assert.equal(g._cp, h);
sim.tick([g, h], 14);
assert.equal(sim.so.say.length, 2);
sim.tick([g], .1);
assert.equal(sim.so.say.length, 0, 'no reply after the companion leaves');
sim.tick([g], .5);
assert.ok(!g._cp && !h._cp, 'both are available even if one left the roster');
for (const reason of ['floor', 'person', 'identity', 'bus', 'seated', 'separated', 'crossing', 'scene']) {
  const [left, right] = pair(30);
  const both = [left, right];
  if (reason === 'scene') {
    // Two citizens reconciled and continued along the same path.
    left._cp = right; right._cp = left; right.x = .8;
  } else left._sj = right._sj = 0;
  sim.tick(both, .6);
  right.y = left.y;
  sim.tick([right, left], 14);
  assert.equal(sim.so.say.filter(q => q.walkWith).length, 2, reason);
  if (reason === 'person') right.npc = { ...right.npc, uuid: 'new occupant' };
  if (reason === 'identity') right.npc.uuid = 'new occupant';
  if (reason === 'bus') { right._rd = 1; right.st = { in: true }; }
  if (reason === 'seated') right.sit = true;
  if (reason === 'floor') right.y = 4.5;
  if (reason === 'separated' || reason === 'crossing') right.z += 5;
  if (reason === 'crossing') right._crossWalk = true;
  if (reason === 'scene') continue;
  sim.tick(both, .05);
  assert.ok(!sim.so.say.some(q => q.walkWith), reason + ' interrupts the exchange');
  sim.tick(both, .6);
  sim.tick(both, 7);
  if (reason === 'crossing') {
    assert.ok(left._cp === right && right._cp === left, 'wait for the other pedestrian');
    right._crossWalk = false; right.z = left.z;
    sim.tick([right, left], 21);
    assert.equal(sim.so.say.filter(q => q.walkWith).length, 2, 'resume once together');
  } else assert.ok(!left._cp && !right._cp, reason + ' releases both');
}
{
  const [a, b] = pair(30);
  a._sj = b._sj = 0;
  sim.tick([a,b], .6);
  b.y = a.y;
  b.wsPh = true;
  sim.tick([a,b], 14);
  assert.ok(a._wt.focus && a._wt === b._wt);
  assert.equal(sim.so.say.length, 0, 'wait for a phone call or a reader');
  b.wsPh = false; b.wsB = .4;
  sim.tick([b,a], .55);
  assert.equal(sim.so.say.length, 0, 'the hand is still coming down');
  b.wsB = 0;
  sim.tick([b,a], .55);
  assert.equal(sim.so.say.length, 2, 'talk once both are ready');
  b.cmp = a.npc.uuid;
  sim.tick([a,b], .55);
  assert.equal(sim.so.say.length, 2, 'a companion holding the same hand can still answer');
  a.wsPh = true;
  sim.tick([a,b], .05);
  assert.equal(sim.so.say.length, 0, 'a new call interrupts the pending reply');
  sim.tick([a,b], 5);
  assert.ok(!a._wt.focus, 'the pair need not keep their phones away after the exchange');
}
// A long walk should not turn into the same person's question on repeat.
{
  const [a, b] = pair(30);
  a._sj = b._sj = 0;
  sim.tick([a,b], .6);
  b.y = a.y;
  let previous;
  for (let i = 0; i < 3; i++) {
    const topics = new Set();
    for (let j = 0; j < lines.c.length; j++) {
      sim.tick(j % 3 ? [b,a] : [a,b], 27);
      const [ask, answer] = sim.so.say;
      assert.equal(ask.walkWith, answer.a);
      assert.equal(answer.walkWith, ask.a);
      assert.equal(ask.a, previous?.walkWith ?? a, 'both people start conversations');
      const topic = lines.c.indexOf(ask.s);
      assert.ok(topic >= 0 && !topics.has(topic));
      assert.notEqual(ask.s, previous?.s, 'also vary the question across rounds');
      assert.equal(answer.s, lines.d[topic]);
      topics.add(topic);
      previous = ask;
    }
  }
}
sim.tick([], 1);
console.log('[PASS] Street meetings wait for arrival, keep matched replies, respect barriers and release interrupted peers');

// Reuse the actual simulator and its Korean lines, with the actors in reverse order.
for (const mode of ['complete','interrupted','expired','other']) {
  const [p,q] = pair(1.5);
  sim.tick([p,q],.6);
  const initial = sim.so.say.map(s => s.s);
  const follow = lines.again[lines.c.indexOf(initial[2])];
  assert.equal(follow.length,4);
  for (let i=0;i<86;i++) sim.tick(mode === 'interrupted' ? [p] : [p,q],.1);
  sim.tick([],mode === 'expired' ? 610 : 143.4);
  p.wv = q.wv = 0;
  if (mode === 'other') q.npc = {...q.npc,uuid:'different'};
  sim.tick([q,p],.6);
  if (mode === 'complete') {
    assert.deepEqual(sim.so.say.map(s => s.s),follow);
    assert.deepEqual(sim.so.say.map(s => s.a.npc.uuid),[p,q,p,q].map(s => s.npc.uuid));
  } else assert.ok(lines.b.includes(sim.so.say[1].s),mode);
}

// A third walker does not get a line until they actually reach the group.
// Even a short stop, a different floor or a recycled actor can interrupt it.
{
  const pf = J.p.fam; J.p.fam = 2;
  for (const mode of ['floor', 'phone', 'stuck', 'leave', 'seat', 'swap', 'before', 'after', 'complete']) {
    const [p, q] = pair(1.5);
    sim.tick([p, q], .6);
    const end = sim.so.say[3].t0 + J.bubble, facing = [p.st.yaw, q.st.yaw];
    const c = { isCrowd: true, _sj: 1, hs0: p.hs0 + 7, x: .75, y: .05, z: 4, spd: 1.2,
      npc: { uuid: p.npc.uuid + ':c', displayName: '김2', sim: { ...q.npc.sim } } };
    if (mode === 'floor') c.y += 4;
    if (mode === 'phone') c.wsPh = true;
    const all = [p, q, c];
    sim.tick(all, .6);
    if (mode === 'floor' || mode === 'phone') {
      assert.ok(!c.st && !sim.so.say.some(s => s.a === c), mode);
      sim.tick([], .1);
      continue;
    }
    assert.ok(c.st && c.st.peer === p);
    for (let i = 0; i < 18; i++) sim.tick(all, .1);
    assert.deepEqual([p.st.yaw, q.st.yaw], facing, 'do not face an empty mark');
    assert.ok(!sim.so.say.some(s => s.a === c), 'do not answer from across the street');
    if (mode !== 'stuck') {
      if (mode === 'before') c.npc = { ...c.npc, uuid: 'someone-else' };
      c.x = c.st.x; c.z = c.st.z;
      sim.tick(all, .05);
      if (mode !== 'before') {
        const [first, second] = sim.so.say.slice(-2);
        assert.ok(first.a === c && second.a === p && first.t0 >= end && second.t0 >= first.t0 + J.bubble);
        assert.ok(J.lines.fam.join.some(([u, v]) => u === first.s && v === second.s));
      }
    }
    const seat = { s: 0 };
    if (mode === 'leave') all.pop();
    if (mode === 'seat') { c.st = seat; c.wt = 15; }
    if (mode === 'swap') c.npc.uuid = 'another';
    if (mode === 'after') c.y += 4;
    sim.tick(all, .05);
    const before = sim.so.log.length;
    const news = [];
    sim.o.shareNews = (u, v) => news.push([u.uuid, v.uuid]);
    assert.ok(!c.npc.met && !p.npc.met[c.npc.displayName], 'a scheduled line is not a contact');
    if (mode === 'complete') {
      const d = (u, v) => Math.hypot(u.x-v.x, u.z-v.z);
      assert.ok(Math.abs(d(c, p) - 1.1) < .25 && Math.abs(d(c, q) - 1.1) < .25 && c.z > 0, 'a triangle on the near side');
      const mx = (p.x + q.x + c.x) / 3, mz = (p.z + q.z + c.z) / 3;
      for (const u of all) assert.ok(Math.abs(Math.atan2(mx - u.x, mz - u.z) - u.st.yaw) < 1e-6, 'facing the middle');
    } else {
      assert.deepEqual([p.st.yaw, q.st.yaw], facing, mode);
      assert.ok(sim.so.say.every(s => s.t0 < end), 'remove both parts of an interrupted greeting');
    }
    const speakers = [];
    for (let i = 0; i < 160 && p.st; i++) {
      sim.tick(all, .1);
      const active = sim.so.say.filter(s => s.t0 <= sim.so.t && s.t0 >= end);
      assert.ok(active.length <= 1);
      if (active.length && speakers.at(-1) !== active[0].a) speakers.push(active[0].a);
    }
    assert.deepEqual(speakers, mode === 'complete' ? [c, p] : [], mode);
    assert.equal(sim.so.log.length, before + Number(mode === 'complete'), mode);
    assert.deepEqual(news, mode === 'complete' ? [[c.npc.uuid, p.npc.uuid]] : []);
    assert.ok(!q.npc.met[c.npc.displayName], 'a bystander has not met the guest');
    if (mode === 'complete') {
      assert.deepEqual(c.npc.met, { [p.npc.displayName]: 1 });
      assert.equal(p.npc.met[c.npc.displayName], 1);
      const [, , u, , v, , role] = sim.so.log.at(-1);
      assert.deepEqual([u, v, role], [c.npc.uuid, p.npc.uuid, 'fam']);
      assert.ok(sim.so.cd.get([u, v].sort().join('|')) > sim.so.t);
    }
    delete sim.o.shareNews;
    if (mode !== 'complete') assert.ok(sim.so.t < end + .11, mode);
    assert.ok(!p.st && !q.st && (mode === 'seat' ? c.st === seat && c.wt === 15 : !c.st && !c.wt));
    sim.tick([], 1);
  }
  J.p.fam = pf;
  console.log('[PASS] A third person joins on arrival, exchanges a greeting and can leave without holding up the pair');
}

// Someone new knows the second speaker only. The reserved lines must
// both play with those same people still available and within earshot.
{
  const pf = J.p.fam, pc = J.p.cow;
  J.p.fam = J.p.cow = 2;
  for (const mode of ['reply', 'skip', 'call', 'injury', 'reused', 'blocked', 'unheard', 'split', 'recent']) {
    const [a, b] = pair(1.5);
    const c = pair(1)[0], all = [a, b, c];
    c.x = .75; c.z = 3;
    c.npc.displayName = '김2';
    for (const [j, u] of all.entries()) u.npc.sim = {
      pop:'census', agent:2000 + id * 3 + j, household_id:j === 2 ? 2 : 1, workplace_id:j ? 5 : 6
    };
    sim.tick([a, b], .6);
    if (mode === 'recent') sim.so.cd.set([c.npc.uuid,b.npc.uuid].sort().join('|'),sim.so.t + 60);
    sim.tick(all, .6);
    if (mode === 'recent') {
      assert.ok(!c.st && !c.npc.met);
      sim.tick([], 1);
      continue;
    }
    assert.equal(c.st.peer, b);
    c.x = c.st.x; c.z = c.st.z;
    sim.tick(all, .1);
    const [hello, reply] = sim.so.say.slice(-2);
    assert.ok(hello.to === b && reply.to === c);
    const before = sim.so.log.length;
    if (mode !== 'skip') {
      if (mode === 'unheard') sim.o.ok = () => false;
      sim.tick(all, hello.t0 - sim.so.t + .01);
      assert.equal(sim.so.log.length, before);
      sim.o.ok = () => true;
    }
    if (mode === 'call') b.wsPh = true;
    if (mode === 'injury') c.re = { hot:true };
    if (mode === 'reused') b.npc.uuid = 'changed';
    if (mode === 'split') a.x += 5;
    if (mode === 'blocked') sim.o.ok = () => false;
    sim.tick(all, reply.t0 - sim.so.t + .01);
    sim.tick(all, .1);
    assert.equal(sim.so.log.length, before + Number(mode === 'reply'), mode);
    if (mode === 'reply') {
      assert.deepEqual(c.npc.met, { [b.npc.displayName]: 1 });
      assert.equal(sim.so.log.at(-1)[6], 'cow');
      assert.equal(b.npc.met[c.npc.displayName], 1);
    } else assert.ok(!c.npc.met);
    sim.o.ok = () => true;
    sim.tick([], 1);
  }
  J.p.fam = pf; J.p.cow = pc;
  console.log('[PASS] Only answered greetings update the two contacts, encounter log and cooldown');
}
