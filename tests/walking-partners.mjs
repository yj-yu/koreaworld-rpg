import assert from 'node:assert/strict';
import fs from 'node:fs';
import { create } from '../public/npc/npc-sim.js';
import { streetPace } from '../public/npc/pace.js';
import { canPauseForChat, sameLevel, censusTie } from '../public/npc/citizen-ties.js';
import { installDetail, profile } from '../tools/pc/world/detail.mjs';
import { turn } from '../apps/desktop/dialogue.js';

// Use the same social controller and walking family as walk-together-hidden.
const raw = fs.readFileSync('public/data/citizens/capacity.bin');
const sim = create(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), { econ:false });
sim.so.J = JSON.parse(fs.readFileSync('public/data/npc/social.json','utf8'));
let next = 0, news = 0;
sim.o.shareNews = () => news++;
const family = (act = 'park_leisure') => {
  const agent = ++next;
  return [0,1].map(replica => ({
    npc:{ uuid:'census:'+agent+':'+replica, displayName:'주민'+replica, age:32, sim:{ agent, replica } },
    isCrowd:true, hs0:agent*2+replica, activity:act, x:replica*23, y:1, z:12, yaw:0, ch:{}, pts:[], spd:1.4
  }));
};
function apart(patch) {
  const [a,b] = family();
  Object.assign(b,patch);
  const initial = [b.x,b.z,b.pts,b.activity,b.spd];
  sim.tick([a,b],.6);
  assert.ok(!a._cp && !b._cp, JSON.stringify(patch));
  assert.deepEqual([b.x,b.z,b.pts,b.activity,b.spd], initial);
}
for (const patch of [{activity:'commute_transit'}, {activity:'lunch_local'}, {_np:{meal:{}}}, {cmp:'other'},
  {_escort:true}, {sit:true}, {_rd:1}, {re:{hot:true}}, {fell:true}, {marketWalk:true}, {stall:1}]) apart(patch);
sim.o.unseen = (x,z) => x === 0 || x === 23;
apart({}); // Neither shoulder is hidden, although the two starting points are.
delete sim.o.unseen;
sim.o.coll = { push: (p,r,y) => y>1.5 && Math.abs(p.x-Math.round(p.x/23)*23)>.5 };
apart({});
sim.o.coll = { push: p => p.x > .5 && p.x < 1 };
const [lead, peer] = family();
sim.tick([lead,peer],.6);
assert.equal(lead._cp,peer);
assert.ok(peer.x < 0);
delete sim.o.coll;
peer.y = lead.y;
const before = news;
sim.tick([lead,peer],14);
assert.equal(news, before,'asking alone shares nothing');
assert.equal(sim.so.say.length,2);
const answer = sim.so.say.find(q => q.reply);
assert.ok(answer);
sim.tick([lead,peer],answer.t0 - sim.so.t + .05);
assert.ok(answer.heard);
assert.equal(news,before,'the other walker is still answering');
peer.y += 4;
sim.tick([lead,peer],.05);
assert.equal(sim.so.say.length,0,'no reply from another deck');
sim.tick([lead,peer],30);
assert.equal(news, before,'no shared news across levels');
sim.tick([],1);
assert.ok(!lead._cp && !peer._cp && !lead._wt);

for (const hz of [30,60,120]) {
  const count = news;
  const [a,b] = family();
  a.spd = 1.55; b.spd = 1.02;
  sim.tick([a,b],.6);
  assert.equal(a._cp,b);
  assert.equal(b.spd,1.02,'the other walker keeps their own speed');
  b.y = a.y;
  const dt = 1/hz;
  let largest = 0;
  for (let i=0;i<hz*24;i++) {
    const wet = i > 12*hz;
    const av = streetPace(a,dt,wet,false,0,1), bv = streetPace(b,dt,wet,false,0,1);
    assert.ok(av > 0 && av <= a.spd && bv > 0 && bv <= b.spd);
    a.z += av*dt;
    // A brief wait at a bollard. No teleport to one another.
    if (!(i>=hz*5 && i<hz*6.5)) b.z += bv*dt;
    sim.tick([a,b],dt);
    largest = Math.max(largest,Math.abs(a.z-b.z));
  }
  assert.ok(largest>.8 && largest<2 && Math.abs(a.z-b.z)<.15);
  assert.equal(a._cp,b);
  assert.equal(news,count+1,'one completed exchange at '+hz+' Hz');
  b.xg = 1;
  assert.equal(streetPace(a,dt,false,false,0,1),a.spd,'the other person is waiting at a signal');
  b.xg = 0;
  a._crossWalk = true;
  assert.equal(streetPace(a,dt,false,false,0,1),a.spd,'never wait in the crossing');
  a._crossWalk = false;
  b.z -= 8;
  for(let i=0;i<hz*8;i++)sim.tick([a,b],dt);
  assert.ok(!a._cp && !b._cp);
  assert.equal(streetPace(a,dt,false,false,0,1),a.spd);
}

// A missing walker must not keep the other one out of street conversations.
// The F8 selector in the PC layer sees the same pair as the street.
const [a,b] = family();
sim.tick([a,b],.6);
b.y = a.y;
const id = a.npc.uuid;
const npc = {crowd:[a,b],active:[],talkingTo:id,encounters:sim.so.log};
const g = {npc,st:{pos:{x:0,y:1,z:0}},hour:9,renderer:{}};
installDetail({budget:profile('full')});
const layer = globalThis.__koopDetail;
Object.assign(layer.calendar,{sameLevel,censusTie});
const company = layer.company(id,g);
assert.equal(company,'fam');
assert.match(turn({actor:id,company},'지금 누구랑 같이 걸어요?',true).direct,/가족/);
assert.equal(canPauseForChat(a),false);
sim.tick([a],.6);
assert.equal(layer.company(id,g),undefined);
assert.equal(canPauseForChat(a),true);
assert.ok(!a._cp && !b._cp);
const [c,d] = family();
sim.tick([c,d],.6);
const other = {};
d._cp = other;
sim.tick([c,d],.6);
assert.equal(d._cp,other,'a new partner owns that link');
assert.ok(!c._cp);
// Reassignment and a changed daily plan must immediately cancel a reply.
for (const update of [o => { o.npc = {...o.npc,uuid:'next'}; }, o => { o.activity = 'lunch_local'; }]) {
  const count = news;
  const [p,q] = family();
  sim.tick([p,q],.6);
  q.y = p.y;
  sim.tick([p,q],14);
  assert.equal(sim.so.say.length,2);
  update(q);
  sim.tick([p,q],.1);
  assert.equal(sim.so.say.length,0);
  sim.tick([p,q],.6);
  assert.ok(!p._cp && !q._cp);
  assert.equal(news,count,'a change in speaker or activity cancels the exchange');
}

// The view check probes terrain. Do it for eligible companions only.
const bystanders = Array.from({length:40},() => family()[0]);
for (const a of bystanders) a.npc.sim.pop = 'census';
let probes = 0;
sim.o.unseen = () => { probes++; return true; };
sim.tick(bystanders,.6);
assert.equal(probes,bystanders.length);
assert.ok(bystanders.every(a => !a._cp));
console.log('Street partners: daily plans, sight, two shoulders, weather, pace, separation and F8 passed');
