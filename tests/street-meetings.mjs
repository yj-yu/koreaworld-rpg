import assert from 'node:assert/strict';
import fs from 'node:fs';
import { planOutings } from '../public/npc/daily-life.js';
import { interest, describe } from '../public/npc/neighbor-voice.js';
import { censusTie, tieCandidates } from '../public/npc/citizen-ties.js';
import { censusCitizen, create } from '../public/npc/npc-sim.js';
import { censusRow, dayRows, HOME, OUT, LEAVE, WORK } from '../public/npc/population-clock.js';
import { hashString } from '../public/npc/core.js';
import { canPauseAlone, pauseAtWaypoint } from '../public/npc/walking.js';
import { addDays, realKey, setGameDay } from '../public/lib/game-day.js';
import { neighborhoodQuests } from '../public/npc/neighborhood-quests.js';

// Compare the compact scan against the original double loop. Candidate
// order matters when the last conversation slot could go to either pair.
{
  const roster = Array.from({length:128},(_,i)=>({npc:{sim:{
    pop:'census',agent:i+1,household_id:i%3 ? 4+(i>>2) : 0,
    school_id:i%4 ? '' : 's'+(i%12),workplace_id:i%5 ? 0 : 3+i%10,
    home_building_id:i%2 ? i%30 : i+20
  }}}));
  const match = (L,pick,tie) => {
    const out = [];
    for (let i=0; i<L.length; i++) for (let j=i+1; j<L.length; j++) {
      if (pick && (j=pick(i))===L.length) break;
      const k=tie(L[i].npc.sim,L[j].npc.sim);
      if (k) out.push([i,j,k]);
    }
    return out;
  };
  const check = (L,tie) => {
    const next=tieCandidates(L);
    assert.ok(next);
    let tested = 0;
    const indexed = match(L,next,(a,b)=>{ tested++; return tie(a,b); });
    assert.deepEqual(indexed,match(L,null,tie));
    // Only pairs with at least one shared ID, including a possible
    // duplicate of the same agent, should reach the actual tie check.
    assert.ok(tested <= indexed.length+1);
  };
  check(roster,censusTie);
  roster.reverse();
  Object.assign(roster[7].npc.sim,roster[8].npc.sim);
  check(roster,censusTie);
  assert.equal(tieCandidates(roster.slice(0,40)),undefined);
  const feed = roster.map((_,i)=>({npc:{sim:{agent:i>>1,replica:i%2,nsim:true}}}));
  check(feed,(a,b)=>a.agent===b.agent && (a.replica>>1)===(b.replica>>1));
  assert.equal(tieCandidates(feed.concat(roster)),undefined);
  for (const a of roster) a.npc.sim.home_building_id = 1;
  assert.equal(tieCandidates(roster),undefined);
}

// Place does not decide intent. A resident's disagreement is never evidence
// about the player, even if the two also know one another at work.
for (const q of ['직장 친구랑 싸웠어요?', 'Did you have a fight at work?', '우리 동네에서 다퉜어요?', 'Have you made up with your friend?',
  '그 친구한테 사과했어요?', '친구에게 사과를 드렸나요?', 'Did you apologize to your friend?',
  'Has your friend apologised?', 'Have you two made up?', '친구가 먼저 사과했어요?', '누나한테 사과했어요?', 'Did you owe your friend an apology?'])
  assert.equal(interest(q),'strain',q);
for (const q of ['우리 싸웠어요?', '저랑 다퉜나요?', '우리 둘은 친구예요?', 'Did we have a fight?',
  'Did you argue with me at work?', 'Are you my friend?', '우린 아직 친구야?', '저흰 아직도 친구예요?',
  '우리 다시 화해할까요?', 'Am I your friend?', 'Did I argue with you?', 'Have we made up with each other?',
  '우리 친한 사이야?', '우리 좀 화해하자', '우리 둘이 좋은 친구지?', '친구 할래?', '나한테 사과해', '우리 다시 친구하자',
  '남자친구 있어요?', '여자 친구 있어요?', '사과 얼마예요?', 'Are we still good friends?', 'Can we be friends?',
  'Will you be my friend?', 'Did you apologize to me?', 'I apologize to you', 'I made up a story',
  '우리 서로 사과하자', 'Will you accept my apology?', '내가 사과했잖아', '제가 먼저 사과했어요',
  '나한테도 사과해', '제게 먼저 사과했죠?', '저한테 먼저 사과하세요', '제 사과를 받아 주세요', 'You owe me an apology.',
  'I want to apologize to you.', 'I should apologise.']) assert.equal(interest(q),undefined,q);
assert.equal(interest('친구가 이직을 권했어요?'),'career');
assert.equal(interest('Did you make a friend here?'),'company');
assert.equal(interest('우리 동네에 친구 있어요?'),'company');
assert.equal(interest('친구랑 사과를 먹었어?'),'company');
assert.equal(interest('제가 사과를 사러 간 곳에서 친구를 만났어?'),'company');
assert.equal(interest('우리 동네에 친한 친구 있어요?'),'company');
assert.equal(interest('Did our friend visit?'),'company');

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
sim.so.log.length = 5000;
sim.tick([g, h], .6);
assert.equal(sim.so.log.length, 5000, 'walks share the same log cap as conversations');
assert.match(sim.so.log.at(-1)[6], /_walk$/);
sim.so.log.length = 0;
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
    if (mode !== 'complete') assert.ok(sim.so.t < end + .11, mode);
    assert.ok(!p.st && !q.st && (mode === 'seat' ? c.st === seat && c.wt === 15 : !c.st && !c.wt));
    sim.tick([], 1);
  }
  J.p.fam = pf;
  console.log('[PASS] A third person joins on arrival, exchanges a greeting and can leave without holding up the pair');
}

// A completed, not just scheduled, conversation changes the next encounter.
// Reuse real dialogue and movement targets. Force admission only, so the
// checks below test decisions, not the random chance of greeting a neighbour.
{
  const events = new EventTarget(), key = 'seoulworld-rpg.street-pairs.v1';
  let rawSave = null, writes = 0, news = 0, hour = 12, denied = false, socket, feed;
  const fake = {
    WebSocket:class {
      constructor() { socket = this; this.readyState = 0; }
      send() {}
      close() { this.readyState = 3; this.onclose?.(); }
    },
    localStorage:{
      getItem:k => k === key ? rawSave : null,
      setItem(k,v) {
        if (denied) throw Error('quota');
        assert.equal(k,key); writes++; rawSave = v;
      }
    },
    addEventListener:events.addEventListener.bind(events),
    removeEventListener:events.removeEventListener.bind(events),
    __game:{},
  };
  const originals = Object.getOwnPropertyDescriptors(globalThis);
  for (const [name,value] of Object.entries(fake)) Object.defineProperty(globalThis,name,{value,configurable:true});
  const hide = () => events.dispatchEvent(new Event('pagehide'));
  const load = (options={}) => {
    const s = create(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),
      {econ:false,count:64,hr:() => hour,shareNews:() => news++,...options});
    s.so.J = {...J,p:{...J.p,nb:1,cow:1}};
    return s;
  };
  const neighbours = (id=101,x=20,family=false) => {
    const p = [x-20,20,x+50,20], ch = {p,c:2};
    return [0,1].map(i => ({
      isCrowd:true,_sj:1,hs0:id+i,x,y:0,z:20+i*1.1,vi:1,d:1,ln:.5,spd:1.1+i*.1,pts:p,ch,
      activity:'lunch_local',
      npc:{uuid:'census:'+(id+i),age:32,displayName:'김'+i,plan:[[11,13,'lunch_local']],
        sim:{agent:id+i,pop:'census',replica:0,household_id:family ? id : id+i,home_building_id:1}}
    }));
  };
  const meet = (s,both) => {
    s.tick([],151); s.tick(both,.6);
    const turn = s.so.say.slice();
    assert.equal(turn.length,4);
    for (let i=0;i<84;i++) s.tick(both,.1);
    assert.ok(both.every(a => !a.st));
    return turn;
  };
  const change = (a,act,end=13) => { a.activity=act; a.npc.plan=[[11,end,act]]; };
  try {
    const s = load();
    for (const raised of [{wy:[0,5]}, {sky:true}]) {
      const pair = neighbours();
      pair[1].ch = {...pair[1].ch,...raised};
      s.tick([],151); s.tick(pair,.6);
      assert.equal(s.so.say.length,0,'no street conversation with someone on an overpass');
      assert.ok(pair.every(a => !a.st && !a._cp));
    }
    for (const interrupt of ['uuid','person','phone','seat','bus','escort','path','fall','stop','drop','cross','skip']) {
      const [a,b] = neighbours();
      s.tick([],151); s.tick([a,b],.6);
      assert.equal(s.so.say.length,4);
      if (interrupt === 'uuid') a.npc.uuid = 'census:1001';
      if (interrupt === 'person') a.npc = {...a.npc};
      if (interrupt === 'phone') a.wsPh = true;
      if (interrupt === 'seat') a.sit = true;
      if (interrupt === 'bus') a._rd = true;
      if (interrupt === 'escort') a._escort = true;
      if (interrupt === 'path') a._np = true;
      if (interrupt === 'fall') a.kdT = 1;
      if (interrupt === 'stop') a.ab = 1;
      if (interrupt === 'cross') a._crossWalk = true;
      s.tick(interrupt === 'drop' ? [b] : [a,b],interrupt === 'skip' ? 10 : .1);
      assert.ok(!a.st && !b.st && !s.so.say.length && !a._cp && !b._cp,interrupt);
      assert.equal(Object.keys(b.npc.met).length,0,interrupt);
    }
    hide();
    assert.equal(news,0); assert.equal(writes,0);
    const strangers = neighbours();
    const first = meet(s,strangers);
    assert.ok(!strangers[0]._cp);
    assert.equal(news,1);
    const elsewhere = neighbours(101,550);
    const second = meet(s,elsewhere);
    assert.ok(!elsewhere[0]._cp,'one earlier encounter in another district');
    assert.equal(second[0].a.npc.uuid,first[1].a.npc.uuid,'the previous listener takes the lead');
    assert.notEqual(second[2].s,first[2].s);
    const both = neighbours(), [a,b] = both;
    const route = a.pts, saved = JSON.stringify(both);
    const talk = meet(s,both);
    assert.ok(a._cp === b && b._cp === a && a.pts === route && b.pts === route);
    assert.equal(a._wt.ask,talk[0].a,'continue the speaking order on foot');
    for (const [i,c] of both.entries()) {
      const before = JSON.parse(saved)[i];
      for (const field of ['x','y','z','spd','vi','d','activity']) assert.equal(c[field],before[field],field);
      assert.deepEqual(c.npc.plan,before.npc.plan);
    }
    for (let i=0;i<12;i++) {
      a.x += .55; b.x += .55;
      s.tick([b,a],.5);
    }
    assert.ok(a._wt.walked);
    hour = 13;
    s.tick(both,.5);
    assert.ok(!a._cp && !b._cp,'release at the end of a break');
    hour = 12;
    assert.equal(writes,0,'no write in a simulation tick');
    denied = true; hide(); denied = false; hide(); hide();
    assert.equal(writes,1);
    assert.deepEqual(JSON.parse(rawSave).rows[0][2].map(e => e[2]),['talk','walk']);
    assert.ok(!rawSave.includes('김'));
    s.dispose();

    const again = load();
    const errands = neighbours(101,550).reverse();
    change(errands[0],'cafe_break');
    meet(again,errands);
    assert.equal(errands[0]._cp,errands[1],'a shared walk survives a reload and a change of plans');
    change(errands[1],'work_focus'); again.tick(errands,.5);
    assert.ok(!errands[0]._cp && !errands[1]._cp);
    for (const mode of ['opposite','separate','end','work','due','barrier','child','turn','hurry']) {
      const [a,b] = neighbours();
      if (mode === 'opposite') b.d = -1;
      if (mode === 'separate') b.ch = {...b.ch,p:b.pts=b.pts.slice()};
      if (mode === 'end') a.pts[2] = a.x+6;
      if (mode === 'work') change(b,'work_focus');
      if (mode === 'due') change(a,'lunch_local',12.04);
      if (mode === 'barrier') again.o.ok = x => x < 22;
      if (mode === 'child') b.npc.age = 12;
      if (mode === 'turn') a._arc = true;
      if (mode === 'hurry') a._rush = true;
      meet(again,[a,b]);
      assert.ok(!a._cp && !b._cp,mode);
      delete again.o.ok;
    }
    const family = neighbours(201,20,true);
    meet(again,family);
    assert.ok(family[0]._cp);
    for (let j=0;j<14;j++) {
      if (j === 8) for (const q of family) q.x += 8;
      again.tick(family,.5);
    }
    assert.ok(!family[0]._cp && !family[1]._cp,'a jump ends the shared leg');
    hide();
    assert.deepEqual(JSON.parse(rawSave).rows[1][2].map(e => e[2]),['talk']);
    const beforeOnline = rawSave;
    let room = 'one';
    fake.__game.online = {hour:12,status:()=>({room})};
    const visitors = neighbours();
    meet(again,visitors);
    assert.ok(!visitors[0]._cp,'online does not borrow a local history');
    const repeated = neighbours();
    meet(again,repeated);
    assert.ok(repeated[0]._cp,'online does remember in this session');
    room = 'two';
    const other = neighbours();
    meet(again,other);
    assert.ok(!other[0]._cp,'another channel cannot borrow these encounters');
    hide();
    assert.equal(rawSave,beforeOnline,'online conversations leave private topics unchanged');
    delete fake.__game.online;
    const returned = neighbours(101,550);
    change(returned[1],'cafe_break');
    const ownTalk = meet(again,returned);
    assert.equal(returned[0]._cp,returned[1],'the private world still remembers its own shared walk');
    again.dispose();
    const expected = JSON.parse(beforeOnline);
    expected.rows[0][2][0][3] = J.lines.nb.d.indexOf(ownTalk[3].s);
    const beforeServer = JSON.stringify(expected);
    assert.equal(rawSave,beforeServer,'the private repeat only updates its topic');

    // A stable feed object can change servers, fall back to a local crowd
    // and reconnect. The same NSIM numbers can be used in every one.
    const A = 'a'.repeat(32), B = 'b'.repeat(32);
    const {start} = await import('../public/nationsim/nationsim-feed.js');
    let serverMs = 43200*25, duty = 'shop';
    feed = start({getPlayerXZ:()=>[20,20],nowMs:()=>serverMs,reconnect:false});
    feed.agent = id=>({id,activity:duty,archetype:0,x:20,z:20});
    const connect = instance => {
      feed.setServer('ws://127.0.0.1:5371/'+instance[0]);
      socket.readyState = 1; socket.onopen();
      const communityState = {v:1,world:'seoulworld-rpg',instance,rev:0,gameS:43200,msPerS:25,weekday0:1};
      socket.onmessage({data:JSON.stringify({communityState})});
      assert.equal(feed.communityId(),instance);
    };
    connect(A);
    let left = 0;
    const server = load({nationsim:true,feed:()=>feed,toLL:()=>[37.55,126.98],leaveCommunity:()=>left++});
    const replicas = (different=false) => neighbours().map((actor,i) => {
      const {npc,act} = server.nsAgent(44,i);
      actor.npc = npc; actor.activity = act;
      if (different && i) change(actor,'cafe_break');
      return actor;
    });
    const stroll = () => {
      const pair = replicas();
      assert.equal(pair[0].activity,'lunch_local');
      assert.equal(pair[0].npc.plan[0][2],'errand_shop');
      meet(server,pair);
      assert.equal(pair[0]._cp,pair[1],'noon is a shared break without changing the underlying errand');
      for (let i=0;i<12;i++) {
        for (const a of pair) a.x += .55;
        server.tick(pair,.5);
      }
      assert.ok(pair[0]._wt?.walked);
    };
    stroll();
    const same = replicas(true);
    assert.equal(server.visitingId(same[0].npc),'nsim:44:0@'+A);
    assert.equal(server.visitingId(same[1].npc),'nsim:44:1@'+A);
    meet(server,same);
    assert.equal(same[0]._cp,same[1],'on this server a walk can continue on different errands');
    // A served resident can describe a real shared break without a second
    // mind endpoint. Neither lookalikes nor a reply for another ID own it.
    const originalAsk = feed.ask;
    const embedded = { id:'nsim:44:0', thought:'셋이 이렇게 쉬는 것도 좋네.', circle:'together' };
    const sent = [];
    feed.ask = async (...args) => { sent.push(args); return {id:44, mind:embedded}; };
    const topic = interest('이 동네에 친구가 있나요?');
    assert.equal(topic,'company');
    const story = await server.neighborFacts(same[0].npc,topic);
    assert.match(describe(story,topic,false),/지금 셋이서/);
    assert.equal(await server.neighborFacts(same[1].npc,topic),undefined);
    assert.deepEqual(sent,[[44,1200]],'only the ID and timeout, only the primary citizen');
    for (const [circle, circleEvent, ko, en] of [
      ['together','reunion',/두 분을 또 만났어요/,/same two neighbors again/],
      ['known','catchup',/오늘은 그중 한 분이랑/,/one of them today/],
      ['known','reunion',/얼마 전 함께/,/two neighbors recently/],
      ['together','catchup',/다들 시간이 맞았/,/all three of us/],
    ]) {
      feed.ask = async () => ({id:44,mind:{...embedded,circle,circleEvent}});
      const facts = await server.neighborFacts(same[0].npc,topic);
      assert.match(describe(facts,topic,false),ko);
      assert.match(describe(facts,topic,true),en);
    }
    feed.ask = async () => ({id:44,mind:embedded});
    assert.equal(describe({career:{field:'secret',stage:'seek',reason:'pay'}},'career',true),undefined);
    const main = await server.nsTalk(44);
    assert.equal(main.npc.sim.mind,embedded);
    assert.ok(main.npc.persona.includes(embedded.thought));
    assert.ok(!(await server.nsTalk(44,1)).npc.sim.mind);
    feed.ask = async () => ({ id:44, mind:{...embedded,id:'nsim:45:0'} });
    assert.equal(await server.neighborFacts(same[0].npc,topic),undefined);
    assert.ok(!(await server.nsTalk(44)).npc.sim.mind);
    feed.ask = async () => { throw Error('disconnected'); };
    assert.equal(await server.neighborFacts(same[0].npc,topic),undefined);
    feed.ask = async () => ({id:44,mind:embedded});
    const pending = server.neighborFacts(same[0].npc,topic);
    feed.ask = originalAsk;
    const stale = server.nsTalk(44);
    const frozen = {npc:{uuid:'me'},st:{s:0},wt:99}, bystander = neighbours(999)[0];
    bystander.st = {s:0}; bystander.wt = 30;
    const fixed = JSON.stringify([frozen,bystander]);
    const ids = same.map(a=>a.npc), coords = same.map(a=>[a.x,a.z,a.vi]);
    server.minds.set(ids[0].uuid,{thought:'old'});
    connect(B);
    server.tick([frozen,bystander,...same],.1);
    assert.equal(await pending,undefined,'old world cannot answer in a new one');
    assert.equal(left,1);
    feed.ask = async () => ({id:44,mind:embedded});
    assert.equal(await server.neighborFacts(same[0].npc,topic),undefined,'an open drawer still belongs to the previous world');
    feed.ask = originalAsk;
    assert.equal(await stale,null,'ignore replies requested on the old server');
    assert.ok(!server.minds.size && !server.so.say.length && !server.so.log.length);
    assert.ok(same.every((a,i)=>!a._cp && !a._wt && a.npc===ids[i] && !a.npc.met));
    assert.deepEqual(same.map(a=>[a.x,a.z,a.vi]),coords);
    assert.equal(JSON.stringify([frozen,bystander]),fixed);
    const fresh = replicas(true);
    assert.equal(server.visitingId(same[0].npc),undefined,'stale actor cannot claim a new body');
    assert.equal(server.visitingId(fresh[0].npc),'nsim:44:0@'+B);
    assert.equal(fresh[0].npc.uuid,'nsim:44:0','the mind API always uses the original key');
    meet(server,fresh);
    assert.ok(!fresh[0]._cp,'new server, same citizen numbers');
    stroll();
    const interrupted = replicas();
    server.tick([],151); server.tick(interrupted,.6);
    assert.equal(server.so.say.length,4);
    const known = news;
    socket.close(); assert.equal(feed.communityId(),null);
    server.tick(interrupted,.1);
    assert.ok(!server.so.say.length && interrupted.every(a=>!a.st && !a.wt && !a.npc.met));
    assert.equal(news,known,'no news from the interrupted exchange');
    const offline = replicas(true);
    meet(server,offline);
    assert.ok(!offline[0]._cp,'offline has a separate temporary ledger');
    connect(B);
    const back = replicas(true);
    meet(server,back);
    assert.ok(!back[0]._cp,'rejoining starts a fresh session, even at the same server');
    stroll();
    serverMs += 8*86400*25;
    const afterWeek = replicas(true);
    meet(server,afterWeek);
    assert.ok(afterWeek.every(a=>!a._cp),'a week on the server expires an old walk even if the personal clock is still');
    server.tick([],1);
    socket.close(); server.tick([],.05);
    connect(B); server.tick([],.05);
    const fast = replicas(true);
    meet(server,fast);
    assert.ok(!fast[0]._cp,'a brief disconnect also expires the previous visit');
    for (duty of ['work','school','home','transit']) {
      const busy = replicas(), plans = JSON.stringify(busy.map(a=>a.npc.plan));
      // Force only the greeting, including the commuter's 0.4 multiplier.
      if (duty === 'transit') server.so.J.p.fam = 2.5;
      meet(server,busy);
      server.so.J.p.fam = J.p.fam;
      assert.ok(busy.every(a=>!a._cp),duty+' is not a break, even at noon');
      assert.equal(JSON.stringify(busy.map(a=>a.npc.plan)),plans);
    }
    duty = 'shop';
    hour = 8; serverMs += 3*3600*25;
    const afternoon = replicas();
    assert.equal(afternoon[0].activity,'errand_shop');
    assert.deepEqual(afternoon[0].npc.plan[0].slice(0,2),[15,16]);
    meet(server,afternoon);
    assert.equal(afternoon[0]._cp,afternoon[1],'server time decides when the pair can leave together');
    hour = 9; server.tick(afternoon,.5);
    assert.equal(afternoon[0]._cp,afternoon[1],'changing the screen clock cannot end the walk');
    serverMs += 3600*25; server.tick(afternoon,.5);
    assert.ok(afternoon.every(a=>!a._cp),'a new server hour ends the scheduled errand');
    const later = replicas();
    meet(server,later);
    assert.equal(later[0]._cp,later[1]);
    serverMs += 86400*25; server.tick(later,.5);
    assert.ok(later.every(a=>!a._cp),'the same hour on another server day is a different outing');
    for (const [msPerS,gameS,canWalk] of [[1,15*3600,false],[1000,16*3600-9,true],[1000,16*3600-4,false]]) {
      const communityState = {v:1,world:'seoulworld-rpg',instance:B,rev:Math.floor(gameS/900),gameS,msPerS,weekday0:1};
      socket.onmessage({data:JSON.stringify({communityState})});
      const short = replicas();
      meet(server,short);
      assert.equal(!!short[0]._cp,canWalk,'six real seconds of overlap at the actual server speed');
    }
    hour = 12;
    hide(); server.dispose();
    assert.equal(rawSave,beforeServer,'server, offline fallback and reconnect cannot rewrite private history');
    for (const bad of ['broken','{"version":2,"rows":[]}',null]) {
      rawSave = bad;
      const check = load();
      meet(check,neighbours());
      if (bad === null) rawSave = 'another tab';
      check.dispose();
      assert.equal(rawSave,bad ?? 'another tab');
    }
    // The population worker splits long outings into shorter activities.
    // A greeter on the street needs the current one, including on a refresh.
    const zero = [0,0], tile = {
      id:[501,502], index:[0,1], household:[5,5], sexage:[32,31], chars:[[44608,44608],[49688,48124]],
      unit:[10,10], home:[9,9], work:[4,4], school:zero, job:zero, dong:zero,
      spouse:zero, father:zero, mother:zero, x:zero, z:zero, dx:zero, dz:zero
    };
    const meta = {origin:{lat:37,lon:127,kx:88000,kz:111000},dong:['서울 성동구'],school:[],job:['사무원'],schoolName:[]};
    const plan = dayRows([[44,HOME],[62,OUT],[96,HOME]]);
    const row = (i,slot,act=OUT) => censusRow(tile,meta,{plan:()=>plan,stats:{slot}},i,act);
    assert.deepEqual([49,50,55,56,61].map(slot=>row(0,slot).act),
      ['errand_shop','cafe_break','cafe_break','park_leisure','park_leisure']);
    assert.deepEqual([HOME,WORK,LEAVE].map(act=>row(0,50,act).act),['home_rest','work_focus','commute_transit']);
    rawSave = null;
    const local = load(), walkers = neighbours(501,20,true);
    local.so.J = J;
    hour = 12.5;
    for (const [i,a] of walkers.entries()) {
      const r = row(i,50);
      a.npc = censusCitizen(r); a.activity = r.act;
    }
    meet(local,walkers);
    assert.equal(walkers[0]._cp,walkers[1],'a cafe break is not a shopping errand');
    hour = 14;
    local.tick(walkers,.5);
    assert.ok(walkers.every(a=>!a._cp),'let go at the next part of the outing');
    local.dispose();

    // Seongsu: the pair walks 5.50 and 5.41 m before turning. Waiting for
    // the first poll to start measuring leaves only 4.95 m on this leg.
    rawSave = null;
    const outing = load();
    outing.so.J = J;
    for (const [i,mode] of ['together','phone','slow','jump','turn','level'].entries()) {
      const both = neighbours(801+2*i,15,true), [a,b] = both;
      a.pts[0] = 0; a.pts[2] = 20.771;
      a._sj = b._sj = 0; a.yaw = Math.PI/2;
      b.x = -25; b.wsPh = mode === 'phone';
      outing.tick(both,.5);
      assert.equal(a._cp,b);
      const w = a._wt;
      assert.ok(!w.walked,'placement does not count');
      for (let j=1;j<=10;j++) {
        b.wsPh = false;
        a.x = 15+.55*j;
        b.x = 15+(mode==='slow' ? .47 : .55)*j-.09;
        if (mode==='jump' && j===4) b.x += 1.1;
        if (mode==='turn' && j===10) { a.vi=b.vi=0; a.d=b.d=-1; }
        b.y = mode==='level' && j===10 ? 3 : 0;
        outing.tick(both,.5);
        assert.equal(!!w.walked,mode==='together' && j===10,mode+' at step '+j);
      }
      if (mode==='together') {
        // At the next vertex a 6.5 s solo stop would put the other walker
        // over seven metres ahead. Keep the same roll for after they part.
        const shop = JSON.parse(fs.readFileSync('public/data/npc/templates.json')).ib.errand_shop;
        const draws = [.01,.5];
        const pause = c => pauseAtWaypoint(c,null,8.9,shop,.6,()=>draws.shift());
        for (const c of both) {
          assert.equal(canPauseAlone(c,null,8.9),false);
          assert.equal(pause(c),undefined);
        }
        assert.equal(draws.length,2);
        b.xg = 1; b.wt = 2;
        pause(b);
        assert.equal(b.wt,2,'preserve a signal wait');
        b.x += 9;
        outing.tick(both,.5);
        assert.ok(!a._cp && !b._cp,'separate routes still end the walk');
        assert.equal(canPauseAlone(a,null,8.9),true);
        pause(a);
        assert.equal(a.wt,6.5,'a solo walker can stop again');
      }
    }
    outing.dispose();
    assert.deepEqual(JSON.parse(rawSave).rows.map(([u,v,e])=>[u,v,e.map(x=>x[2])]),
      [['census:801','census:802',['walk']]]);

    // Two Seongsu neighbours reappear in different crowd slots on Sunday.
    // Replay the slot seeds with the shipped chances, greetings and replies.
    function weekend(sunday,interrupt) {
      setGameDay(sunday ? addDays(realKey(),1) : null,true);
      const sim = load(), both = neighbours(701), slots = sunday ? [8,10] : [12,14];
      sim.so.J = J;
      for (const [i,a] of both.entries()) {
        a.hs0 = hashString('cr:13,4:'+slots[i]);
        a.npc.districtShort = '성동구';
        change(a,sunday ? 'park_leisure' : 'cafe_break',17);
      }
      if (!sunday) sim.tick([],9);
      sim.tick(both,.6);
      const words = sim.so.say.map(q=>q.s);
      const subject = J.lines.nb.d.indexOf(words[3]);
      assert.ok(subject>=0);
      assert.equal(words[2],J.lines.nb.c[subject].replace('{g}','성동구'));
      for (let j=0;j<84;j++) {
        if (interrupt && j===30) both[1].wsPh = true;
        sim.tick(both,.1);
      }
      sim.dispose();
      return words;
    }
    rawSave = null;
    const missedSaturday = weekend(false,true);
    assert.equal(rawSave,null);
    const withoutMemory = weekend(true,false);
    assert.equal(withoutMemory[2],missedSaturday[2],'without a completed chat the original topic is available');
    rawSave = null;
    const completed = weekend(false,false), againSunday = weekend(true,false);
    assert.deepEqual(againSunday.slice(0,2),['어, 안녕하세요! 여기서 또 뵙네요.', '네, 반가워요.']);
    assert.notDeepEqual(againSunday.slice(0,2),withoutMemory.slice(0,2));
    assert.notEqual(againSunday[2],completed[2],'remember the last subject after a day and a reload');

    // The social.v1 reader iterates all fields in a speaker group as lists.
    for (const group of Object.values(J.lines)) assert.ok(Object.values(group).every(Array.isArray));

    // Same building, same two voices, different reasons for being out.
    // Only the listener's current, confirmed break can supply the reply.
    hour = 12;
    for (const [act, answer] of [
      ['errand_shop', '살 게'], ['cafe_break', '카페'], ['park_leisure', '공원'], ['lunch_local', '점심시간'],
    ]) for (const current of [false, true]) {
      rawSave = null;
      const play = load(), both = neighbours(1201);
      change(both[0], act === 'lunch_local' ? 'errand_shop' : 'lunch_local');
      change(both[1], act, current ? 13 : 11.5);
      const lines = meet(play, both).map(q => q.s);
      assert.equal(lines.join(' ').includes(answer), current, act);
      assert.ok(!lines.join('').includes('애들'), 'an address is not a family history');
      if (current) assert.deepEqual(lines.slice(2), J.lines.nb['during_' + act]);
      play.dispose();
      assert.ok(!rawSave || !rawSave.includes(act));
    }

    // planOutings also calls eating out in the evening lunch_local.
    const evening = planOutings([[0,7,'home_rest'],[7,18,'work_focus'],[18,19,'errand_shop']],0,10,34);
    assert.equal(evening[2][2], 'lunch_local');
    for (const h of [18.5, 8, 10, 15.5, 16]) {
      hour = h;
      rawSave = null;
      const play = load(), both = neighbours(1201);
      change(both[0], 'park_leisure', h + .5);
      both[0].npc.plan[0][0] = h - .5;
      both[1].npc.plan = h === 18.5 ? evening : [[h - .5,h + .5,'lunch_local']];
      const lines = meet(play, both).map(q => q.s);
      const lunch = h >= 10 && h < 16;
      assert.equal(lines[2], lunch ? '점심시간이세요?' : '식사하러 나오셨어요?', 'meal at ' + h);
      assert.deepEqual(lines.slice(2), lunch ? J.lines.nb.during_lunch_local : J.lines.nb.during_meal);
      play.dispose();
    }

    // Yeongdeungpo -13,11. These neighbours can meet on different breaks
    // on consecutive days. A coincident heading alone isn't a friendship.
    rawSave=null;
    for (const [day,slots,acts] of [[0,[7,5],['errand_shop','lunch_local']],
                                     [1,[6,1],['cafe_break','errand_shop']]]) {
      setGameDay(addDays(realKey(),day),true);
      hour=day?14:12.5;
      const s=load(), both=neighbours(1201);
      s.so.J=J;
      for (const [i,a] of both.entries()) {
        a.hs0=hashString('cr:-13,11:'+slots[i]);
        change(a,acts[i],16);
      }
      s.tick([],3); s.tick(both,.6);
      assert.equal(s.so.say.length,4);
      if (day) assert.deepEqual(s.so.say.slice(0,2).map(q=>q.s),againSunday.slice(0,2));
      if (!day) assert.deepEqual(s.so.say.slice(2).map(q => q.s), ['점심시간이세요?', '네, 잠깐 나왔어요.']);
      else assert.ok(!s.so.say.some(q => q.s.includes('점심시간')), 'yesterday\'s lunch has ended');
      for (let i=0;i<84;i++) s.tick(both,.1);
      assert.equal(both[0]._cp===both[1],day===1,'second day of conversation opens a shared leg');
      assert.deepEqual(both.map(a=>a.activity),acts);
      for (const a of both) {
        const story = await s.neighborFacts(a.npc,'company');
        assert.equal(!!story?.companion,day===1);
        assert.equal(await s.neighborFacts(a.npc,'career'),undefined);
        if (story) assert.match(describe(story,'company',true),/made a friend/);
      }
      s.dispose();
    }

    // A work trip and a break can fall on the same short game day.
    // Keep one talk on the card but let the second day change the walk.
    rawSave = null;
    for (const day of [0,1]) {
      setGameDay(addDays(realKey(),day),true);
      for (const rest of [false,true]) {
        const both = neighbours(1211,rest ? 20 : 502), s = load();
        hour = rest ? 14 : 12;
        for (const [i,a] of both.entries())
          change(a,rest ? ['park_leisure','cafe_break'][i] : 'commute_transit',16);
        const lines = meet(s,both);
        assert.equal(lines[0].meeting.personal, rest);
        if (rest && day === 1) {
          assert.deepEqual(lines.slice(0,2).map(t => t.s),againSunday.slice(0,2),
            'a commute this morning did not erase the last visit to the park');
        }
        assert.equal(both[0].npc.met[both[1].npc.displayName] || 0, +!rest);
        assert.equal(both[0]._cp === both[1], rest && day === 1);
        s.dispose();
        assert.equal(JSON.parse(rawSave).rows[0][2].filter(e=>e[2]==='talk').length,day+1);
      }
    }

    // Seongdong. A witnessed walk counts even if the pair chose a café
    // reply or already exchanged local news on their commute.
    {
      const district = {id:'district:서울 성동구',name:'서울 성동구'};
      const stories = 'koop.neighbor-stories.v1', q = neighborhoodQuests(), notices = [];
      q.advance(district,1,'census:90','census:91','lead');
      q.advance(district,1,'census:92','census:93','talk');
      q.advance(district,1,'census:92','census:93','meal');
      let records = new Map([[stories,JSON.stringify({version:1,quests:q.save()})]]);
      Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
        getItem:k=>records.get(k) ?? null, setItem:(k,v)=>records.set(k,v),
      }});
      const saved = () => JSON.parse(records.get(stories));
      function scene(commute=false,cafe=false) {
        const x = commute ? 6020 : 6520, both = neighbours(1211,x);
        hour = commute ? 12 : 14;
        both[0].pts[1] = both[0].pts[3] = 2020;
        for (const [i,a] of both.entries()) {
          a.z += 2000;
          change(a,commute ? 'commute_transit' : cafe && i ? 'cafe_break' : 'park_leisure',16);
        }
        const eye = {x,z:2020,clone:()=>null};
        const s = load({cam:{position:eye},toLL:()=>[37.55,127.05],ts:t=>notices.push(t),
          dongs:[{gu:'성동구',lat:37.55,lon:127.05}]});
        return {s,both,eye};
      }
      function steps(s,both,metres) {
        for (let i=0;i<metres*2;i++) {
          for (const a of both) a.x+=.5;
          s.tick(both,.5);
        }
      }
      setGameDay(null,true);
      const first = scene();
      meet(first.s,first.both);
      first.s.dispose();
      const initial = new Map(records);
      setGameDay(addDays(realKey(),1),true);
      for (const mode of ['story','cafe','commute','far','swap','online','short']) {
        records = new Map(initial);
        notices.length = 0;
        if (mode === 'commute') {
          const work = scene(true);
          meet(work.s,work.both);
          work.s.dispose();
        }
        const before = saved(), cafe = mode !== 'story' && mode !== 'commute';
        const {s,both,eye} = scene(false,cafe);
        const lines = meet(s,both);
        if (cafe) assert.deepEqual(lines.slice(2).map(t=>t.s),J.lines.nb.during_cafe_break);
        assert.equal(both[0]._cp,both[1],mode);
        steps(s,both,4);
        assert.equal(notices.length,0,mode);
        if (mode === 'far') eye.x-=20;
        if (mode === 'swap') both[1].npc.uuid='census:5001';
        if (mode === 'online') fake.__game.online={hour:14,status:()=>({room:'other'})};
        if (mode !== 'short') steps(s,both,2);
        s.dispose();
        delete fake.__game.online;
        const earned = ['story','cafe','commute'].includes(mode);
        assert.equal(saved().quests[0][1].stage,earned ? 4 : 3,mode);
        assert.equal(notices.length,+earned,mode);
        if (mode !== 'story') assert.deepEqual(saved().bonds,before.bonds,mode);
      }
      // Retry after the short leg. Friends can continue silently after
      // reloading. A third walk must not pay the same stamp again.
      for (let i=0;i<2;i++) {
        const {s,both} = scene(false,true);
        s.tick([],151); s.tick(both,.6);
        assert.ok(!s.so.say.length && both[0]._cp===both[1]);
        steps(s,both,6);
        s.dispose();
        assert.equal(saved().quests[0][1].stage,4);
        assert.equal(notices.length,1);
        assert.match(notices[0],/성동구 이웃 산책 완료/);
      }
      Object.defineProperty(globalThis,'localStorage',{configurable:true,value:fake.localStorage});
    }

    // A coworker and a relative of the same person, as in census tile
    // -9,18 slots 6,2,7. Control the footpath and time of arrival, use the
    // shipped chances. Neither the route nor these IDs are real residents.
    const realNow = Date.now;
    Date.now = () => Date.parse('2026-12-26T12:30:00+09:00');
    setGameDay(null,true);
    hour = 12.5;
    function corner(local=false) {
      const all = neighbours();
      all.push({...all[1],z:22.2,npc:{...all[1].npc,uuid:'census:103',displayName:'김2'}});
      for (const [i,a] of all.entries()) {
        a.hs0 = hashString('cr:-9,18:' + (local ? [2,6,7] : [6,2,7])[i]);
        a.npc.sim = {agent:101+i,pop:'census',replica:0,household_id:i===1?2:1,
          home_building_id:!local && i===1 ? 42:43,workplace_id:local ? 0 : i===2 ? 9:8};
        change(a,'park_leisure');
      }
      return all;
    }
    function group(mode,local=false) {
      rawSave = null;
      const s = load(), all = corner(local), [host,listener,c] = all;
      s.so.J = J;
      change(host,'errand_shop',13.5); change(listener,'lunch_local',13.25); change(c,'errand_shop',13.5);
      s.tick([],3); s.tick([host,listener],.6); s.tick(all,.6);
      assert.equal(c.st.peer,host);
      c.x=c.st.x; c.z=c.st.z;
      s.tick(all,.1);
      const greeting = s.so.say.at(-2), answer = s.so.say.at(-1);
      assert.equal(greeting.a,c); assert.equal(answer.a,host);
      if (mode==='skip') s.tick(all,answer.t0+.1-s.so.t);
      for (let i=0;i<135;i++) {
        if (s.so.t >= greeting.t0) {
          if (mode==='phone') c.wsPh=true;
          if (mode==='gone') all.length=2;
          if (mode==='host') host.wsPh=true;
          if (mode==='hide') {
            // The original reply finished. The later greeting hasn't received its answer.
            hide();
            assert.ok(rawSave);
            break;
          }
          if (mode==='work') change(listener,'work_focus');
          if (mode==='swap') c.npc={...c.npc};
        }
        s.tick(all,.1);
      }
      assert.ok(!c.npc.met,'the guest did not have a private talk');
      if (mode!=='hide') assert.equal(rawSave,null,'the social tick does not write storage');
      s.dispose();
      return JSON.parse(rawSave || '{"rows":[]}').rows;
    }
    function returnVisit(day,seed,setup=()=>{}) {
      setGameDay(addDays(realKey(),day),true);
      const s=load(), both=corner().slice(1);
      s.so.J=J;
      setup(both,s);
      s.tick([],seed); s.tick(both,.6);
      return {s,both,words:s.so.say.map(q=>q.s)};
    }
    try {
      for (const mode of ['phone','gone','work','swap','skip','host','hide']) {
        const before = news, rows = group(mode);
        assert.ok(rows.every(([u,v])=>u!=='census:103' && v!=='census:103'),mode);
        // The call and slot replacement happen after the pair's reply.
        // Jumping to the guest's answer skips that reply entirely.
        assert.deepEqual(rows.map(([u,v,e])=>[u,v,e.map(r=>r[2])]), mode==='skip' ? [] :
          [['census:101','census:102',['talk']]],mode);
        assert.equal(news-before,mode==='skip' ? 0 : 1,mode);
      }
      // Change the original two into neighbours. Remember the answer the
      // next day, but give no acquaintance or companion to the departing guest.
      for (const mode of ['phone','hide','skip']) {
        group(mode,true);
        setGameDay(addDays(realKey(),1),true);
        const next = load(), pair = corner(true).slice(0,2);
        next.so.J = J;
        for (const a of pair) change(a,'lunch_local',13.5);
        next.tick([],3); next.tick(pair,.6);
        const heard = mode!=='skip';
        assert.equal(next.so.say.some(q=>q.s.includes('여기서 또 뵙네요')),heard,mode);
        for (let i=0;i<85;i++) next.tick(pair,.1);
        assert.equal(pair[0]._cp===pair[1] && pair[1]._cp===pair[0],heard,mode);
        assert.equal(!!(await next.neighborFacts(pair[0].npc,'company'))?.companion,heard,mode);
        next.dispose();
        setGameDay(null,true);
      }
      const rows=group('complete');
      assert.deepEqual(rows.map(([u,v,e])=>[u,v,e.length]),
        [['census:101','census:102',1],['census:102','census:103',0]]);
      assert.equal(rows[1][3][2],0);
      const face=rawSave;
      for (const mode of ['absent','elsewhere','phone','duplicate','cross','wall','short','online','decline']) {
        rawSave=mode==='absent'?null:face;
        if (mode==='online') fake.__game.online={hour:12.5,status:()=>({room:'other'})};
        // At second 2 the two independent choices disagree.
        const {s,both,words}=returnVisit(1,mode==='decline'?2:1,(pair,s)=>{
          if (mode==='elsewhere') for (const a of pair) a.x+=500;
          if (mode==='phone') pair[1].wsPh=true;
          if (mode==='duplicate') pair.push({...pair[0]});
          if (mode==='cross') pair[0].xg=1;
          if (mode==='wall') s.o.ok=(x,z)=>Math.abs(z-21.65)>.2;
          if (mode==='short') change(pair[0],'park_leisure',12.58);
        });
        assert.equal(words.length,0,mode);
        assert.ok(both.every(a=>!a.st && !a._cp),mode);
        s.dispose();
        assert.equal(rawSave,mode==='absent'?null:face);
        delete fake.__game.online;
      }
      rawSave=face;
      for (const [day,seed,stop,walk] of [
        [1,1,true,false], [2,0,true,true], [3,0,false,true],
        [13,1,true,true], [14,0,false,true], [43,0,false,false]
      ]) {
        const before=rawSave;
        const {s,both,words}=returnVisit(day,seed,pair=>{
          if (day>=2) change(pair[0],'cafe_break');
          if (day%2) pair.reverse();
        });
        const [a,b]=both, route=a.pts;
        assert.equal(words.length,stop?4:0,'stop on day '+day);
        assert.equal(!!a._cp,!stop && walk,'already walking on day '+day);
        if (stop) {
          assert.ok(!words.join('').includes('애들'),'no guess about family');
          for (let i=0;i<84;i++) s.tick(both,.1);
        }
        assert.equal(a._cp===b && b._cp===a,walk,'after reunion on day '+day);
        assert.ok(a.pts===route && b.pts===route && a.x===20 && b.x===20);
        if (walk) for (let i=0;i<11;i++) {
          a.x+=.55; b.x+=.55; s.tick(both,.5);
        }
        assert.equal(rawSave,before);
        s.dispose();
        if (day===43) assert.equal(rawSave,before,'reading a faded bond cannot restore it');
        else assert.equal(JSON.parse(rawSave).rows.at(-1)[3][2],day===1?1:2);
        if (day===2) {
          // Going the other way prevents the immediate shared walk. Only
          // this pair and the same square can bring up yesterday's stroll.
          for (const elsewhere of [false,true]) {
            const next=returnVisit(3,0,pair=>{
              pair[1].d=-1;
              if (elsewhere) for (const a of pair) a.x+=500;
            });
            assert.equal(next.words.length,4);
            const opening=['여기 오니까 지난번 생각 안 나세요?', '그날은 나란히 걷는 것만으로도 참 편했어요.'];
            if (elsewhere) assert.notDeepEqual(next.words.slice(0,2),opening);
            else assert.deepEqual(next.words.slice(0,2),opening);
            next.s.tick([],.1); next.s.dispose();
          }
        }
      }
    } finally {
      Date.now=realNow;
      delete fake.__game.online;
    }
  } finally {
    setGameDay(null,true);
    feed?.stop();
    for (const name of Object.keys(fake)) {
      if (originals[name]) Object.defineProperty(globalThis,name,originals[name]);
      else delete globalThis[name];
    }
  }
  console.log('[PASS] Verified encounters change turns and walks, while plans, interruptions and worlds stay separate');
}

// A local story replaces the household's question and reply, so it does
// not leave a family follow-up. The next real question still should.
{
  const s = create(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), { econ: false, count: 64 });
  s.so.J = J;
  s.o.cam = { position: { x: 0, z: 0 } };
  s.o.toLL = () => [35.102, 129.032];
  const [p, q] = pair(1.5);
  p.hs0 = 6; q.hs0 = 7;
  function conversation() {
    p.wv = q.wv = 0;
    s.tick([p, q], .6);
    const said = s.so.say.map(turn => turn.s);
    assert.equal(said.length, 4);
    for (let i = 0; i < 16; i++) s.tick([p, q], .5);
    s.tick([], 151);
    return said;
  }
  assert.match(conversation()[2], /자갈치/);
  delete s.o.cam; // Next meeting outside earshot, even if the date changed.
  const next = conversation();
  const heard = lines.c.indexOf(next[2]);
  assert.ok(heard >= 0, 'heard a new question after the local story: ' + next[0]);
  assert.equal(next[3], lines.d[heard]);
  assert.deepEqual(conversation(), lines.again[heard]);
  console.log('[PASS] A local story leaves no phantom family question. The next real topic has its own follow-up.');
}

// Exercise the entire simulator-to-meal transition in the existing CI suite.
await import('./npc-meal-integration.mjs');
