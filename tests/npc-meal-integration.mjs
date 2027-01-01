import assert from 'node:assert/strict';
import fs from 'node:fs';
import { create } from '../public/npc/npc-sim.js';
import { createNeighbors } from '../public/npc/neighbors.js';
import { interest, describe } from '../public/npc/neighbor-voice.js';
import { addDays, realKey, setGameDay } from '../public/lib/game-day.js';

// Use the same production population capacity and social settings as the
// street-meetings regression. Only the walker and renderer fixtures are fake.
const raw = fs.readFileSync(new URL('../public/data/citizens/capacity.bin', import.meta.url));
const cap = raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
const J = JSON.parse(fs.readFileSync(new URL('../public/data/npc/social.json', import.meta.url)));
const key = 'koop.neighbor-stories.v1';
const records = new Map(), events = new EventTarget();
const originals = Object.getOwnPropertyDescriptors(globalThis);
for (const [name, value] of Object.entries({
  localStorage: {getItem: k => records.get(k) ?? null, setItem: (k,v) => records.set(k,v)},
  addEventListener: events.addEventListener.bind(events),
  removeEventListener: events.removeEventListener.bind(events),
  __game: {}
})) Object.defineProperty(globalThis, name, {value, configurable:true});
let hour = 12, sim;
const load = day => {
  sim?.dispose();
  setGameDay(addDays(realKey(),day),true);
  hour = 12;
  sim = create(cap, {econ:false, nationsim:false, sync:true, count:64,
    hr: () => hour, cam:{position:{x:20,z:20,clone:()=>null}},
    toLL: () => [35.102,129.032]});
  sim.so.J = {...J,p:{...J.p,nb:1,cow:1,fam:1}};
};
const pair = (id=101,shared=false,gap=1.1) => {
  const pts = [0,20,70,20], ch = {p:pts,c:2};
  return [0,1].map(i => ({
  isCrowd:true,_sj:1,hs0:id+i,x:20,y:0,z:20+i*gap,
  vi:1,d:1,ln:.5,spd:1.1+i*.1,pts:shared?pts:[...pts],ch:shared?ch:{p:[...pts],c:2},
  activity:'lunch_local',
  npc:{uuid:'census:'+(id+i),age:32,displayName:'김'+i,plan:[[11,13,'lunch_local']],
    sim:{agent:id+i,pop:'census',replica:0,household_id:id+i,home_building_id:1}}
  }));
};
const hide = () => events.dispatchEvent(new Event('pagehide'));
const saved = () => { hide(); return JSON.parse(records.get(key)); };
const advance = (both, dt, pose=true) => {
  // Model only the renderer's per-actor callback and wait countdown.
  // No direct call to createSharedMeals, streetStories or meals.tick.
  for (const a of both) {
    if (a.wt > 0) a.wt = Math.max(0,a.wt-dt);
    if (a.wv > 0) a.wv = Math.max(0,a.wv-dt);
    if (a.st?.sharedMeal && pose) a.snack = a.st.sharedMeal.bite(!a.st.peer && !a.wv);
  }
  sim.tick(both,dt);
};
const begin = (both,lines=4) => {
  sim.tick([],151); sim.tick(both,.6);
  if (!sim.so.say.length && both.every(a=>a.st?.peer)) {
    const b=both[1]; b.x=b.st.x; b.z=b.st.z;
    sim.tick(both,.1);
  }
  assert.equal(sim.so.say.length,lines,'conversation starts through create().tick');
  assert.ok(both.every(a=>a.st?.peer),'both have conversation reservations');
};
const finishTalk = both => {
  for (let i=0; i<100 && both.some(a=>a.st?.peer); i++) advance(both,.1);
  assert.ok(both.every(a=>!a.st?.peer),'conversation reservations released');
};
// Follow the dialogue's question, selected speaker and answer. The ordinary
// reply takes over when there is nothing to say about this subject.
const ask = async (a, text, en=false) => {
  const topic = interest(text);
  return describe(await sim.neighborFacts(a.npc,topic),topic,en);
};
const company = '동네에 친구 있어요?', fight = '누구랑 다퉜어요?';
const warm = () => {
  records.clear(); load(1);
  for (const id of [101,201]) { const both=pair(id); begin(both); finishTalk(both); }
  assert.equal(saved().quests[0][1].stage,2,'two distinct meetings unlock meal observation');
  load(2); const both=pair(); begin(both); finishTalk(both);
  assert.equal(saved().bonds.find(([k])=>k.includes('101'))[1].visits,2);
  load(3);
};
const meal = () => {
  const both = pair(); begin(both);
  assert.ok(sim.so.say.some(q=>q.s.includes('싸 온 간식')),'meal invitation with reserved actors');
  finishTalk(both);
  assert.ok(both.every(a=>a.st?.sharedMeal && !a.st.peer),'both eating reservations');
  return both;
};
const released = both => assert.ok(both.every(a=>!a.st && !a.wt && !a.snack),'both released');
try {
  warm();
  let both=meal();
  for (let i=0;i<55;i++) {
    advance(both,.25);
    assert.ok(both.every(a=>a.snack>0 && a.st?.sharedMeal),'both render meal before fourteen seconds');
  }
  assert.deepEqual(saved().homes.friends,[],'no meal credit at 13.75 seconds');
  assert.equal(saved().quests[0][1].stage,2);
  advance(both,.25); released(both);
  let data=saved();
  assert.equal(data.homes.friends.length,1);
  assert.equal(data.homes.friends[0].meals,1);
  assert.equal(data.quests[0][1].stage,3);
  load(4);
  assert.equal(saved().homes.friends[0].meals,1);
  both=pair(101,true,2.2); begin(both); finishTalk(both);
  assert.equal(saved().homes.friends[0].meals,1,'completed meal restored, no repeat grant');
  assert.ok(both[0]._cp===both[1] && both[1]._cp===both[0],'the real simulator starts a shared walk');
  for (let i=0;i<11;i++) {
    for (const a of both) a.x+=.55;
    advance(both,.5);
  }
  assert.equal(saved().quests[0][1].stage,4,'both walkers travel five metres and finish the district stamp');

  // Earn relationship milestones through completed, separately observed
  // meal days rather than granting them by calling household helpers.
  for (const day of [5,6,7,8,9,13]) {
    load(day); both=pair(); begin(both);
    if (day===6) assert.ok(sim.so.say.some(q=>q.s.includes('사귀어 볼까요')));
    if (day===13) assert.ok(sim.so.say.some(q=>q.s.includes('결혼할까요')));
    finishTalk(both);
    if ([5,7,9].includes(day)) {
      assert.ok(both.every(a=>a.st?.sharedMeal));
      for (let i=0;i<56;i++) advance(both,.25);
      released(both);
    }
    data=saved();
    if (day===5) assert.equal(data.homes.friends[0].meals,2);
    if (day===6) assert.ok(data.homes.couples[0].since && !data.homes.couples[0].formed);
    if (day===13) assert.ok(data.homes.couples[0].formed);
    assert.equal(data.quests[0][1].stage,4,'district stamp cannot be granted twice');
  }

  for (const cancel of ['missing','no-pose','phone','room','dispose','recycled','long-frame']) {
    warm(); both=meal(); advance(both,.25);
    if (cancel==='missing') advance(both.slice(0,1),.25);
    if (cancel==='no-pose') advance(both,.25,false);
    if (cancel==='phone') { both[0].talkT=1; advance(both,.25); }
    if (cancel==='room') { globalThis.__game.online={inSession:true,status:()=>({room:'test'})}; advance(both,.25); delete globalThis.__game.online; }
    if (cancel==='dispose') { sim.dispose(); sim=null; }
    if (cancel==='recycled') { both[0].npc={...both[0].npc,uuid:'census:999'}; advance(both,.25); }
    if (cancel==='long-frame') advance(both,.75);
    // A recycled slot must not have its new person's pose overwritten.
    if (cancel!=='recycled') released(both);
    else assert.ok(both.every(a=>!a.st && !a.wt));
    data=saved();
    assert.deepEqual(data.homes.friends,[],cancel+' must not award a meal');
    assert.equal(data.quests[0][1].stage,2,cancel+' must not advance quest');
  }
  warm(); both=pair(); hour=12.8; begin(both);
  assert.ok(!sim.so.say.some(q=>q.s.includes('싸 온 간식')),'not enough break left for conversation plus meal');
  finishTalk(both);
  assert.ok(both.every(a=>!a.st?.sharedMeal));
  assert.deepEqual(saved().homes.friends,[]);
  warm(); both=pair(); begin(both);
  hour=12.9; finishTalk(both);
  assert.ok(both.every(a=>!a.st?.sharedMeal),'recheck plan after conversation ends');
  assert.deepEqual(saved().homes.friends,[]);
  // A neighbour tells someone else first. Their friend hears about it
  // after a few days apart. The quarrel is real but not a shared outing.
  warm(); both=meal();
  for (let i=0;i<56;i++) advance(both,.25);
  const bond = () => saved().bonds.find(([k])=>k.includes('102'))[1];
  const link = () => JSON.parse(records.get('seoulworld-rpg.street-pairs.v1')).rows
    .find(([a,b])=>a==='census:101' && b==='census:102')[3];
  const newsDay=bond().day+2, prior=link();
  const welcome = await ask(both[0],company);
  assert.match(welcome,/친구가 됐어요/);
  assert.equal(await ask(both[0],fight),undefined);
  load(5); both=pair(); both[1]=pair(103)[1];
  if (!((both[0].hs0 ^ both[1].hs0 ^ newsDay)&3)) both[1].hs0++;
  globalThis.__game.econ={streetChange:()=>({price:1,jobs:1,sales:1})};
  begin(both); finishTalk(both); delete globalThis.__game.econ;
  assert.equal(await ask(both[1],company),undefined,'one conversation does not establish friendship');
  for (const gap of [2.2,1.1]) {
    load(6); both=pair(101,true,gap);
    const retry = gap === 1.1;
    begin(both,retry ? 2 : 4);
    if (!retry) {
      const [heard,answer,complaint,explanation] = sim.so.say;
      assert.deepEqual([complaint.a.npc.uuid,explanation.a.npc.uuid], ['census:102','census:101'],
        'the friend who heard last raises the issue before the explanation');
      assert.equal(heard.a, complaint.a);
      assert.equal(answer.a, explanation.a);
      assert.match(heard.s,/이웃한테 들었는데요/);
      assert.ok(saved().news.some(([,tip]) => tip.source === 'census:101' && heard.s.endsWith(tip.text)));
      assert.match(complaint.s,/나만 몰랐/);
      assert.match(explanation.s,/못 봐서/);
      assert.ok(!both[0].wv && !both[1].wv);
    }
    if (retry) {
      assert.deepEqual(sim.so.say.map(q=>q.s),['잠깐 얘기할까요?', '조금만 시간을 주세요.']);
      assert.ok(!both[0].wv && !both[1].wv);
      assert.ok(Math.abs(both[1].wt - (.55 + (J.gap || 1.9) + (J.bubble || 1.9))) < 1e-6);
    }
    finishTalk(both);
    assert.ok(bond().conflict && !both[0]._cp,'neither the quarrel nor a same-day retry starts a walk');
    assert.deepEqual(link(),prior,'no renewal until they make up');
    const snapshot = new Map(records);
    for (const a of both) {
      assert.match(await ask(a,company),/아직 화해/);
      assert.match(await ask(a,'Did you have a fight?',true),/haven't made up/);
      for (const q of ['우리 다퉜어요?', '우리 다시 화해할까요?', '우린 아직 친구야?', '우리 친한 사이야?', '친구 할래?',
        '여자친구 있어요?', '저한테 먼저 사과하세요', 'You owe me an apology.', 'Am I your friend?', 'Did I argue with you?', 'Can we be friends?'])
        assert.equal(await ask(a,q),undefined,'not about the player: ' + q);
    }
    hide();
    assert.deepEqual(records,snapshot,'a question cannot change either ledger');
  }
  const argument = new Map(records);
  // A shared workplace or household does not settle an argument.
  // Check both off-camera grouping and ordinary talk outside story range.
  const regroup = (group,fresh) => {
    const team=pair(101,true);
    for (const a of team) {
      a.x=58; a._sj=fresh ? 0 : 1;
      a.npc.sim.home_building_id=a.hs0; a.npc.sim[group]=18001;
    }
    return team;
  };
  for (const group of ['household_id','workplace_id']) for (const fresh of [true,false]) {
    load(6); both=regroup(group,fresh);
    sim.tick([],151); sim.tick(both,.6);
    assert.ok(!both[0]._cp && both[0].st?.peer,'no automatic walk on joining '+group);
    finishTalk(both);
    assert.ok(!both[0]._cp && bond().conflict,'ordinary chat cannot settle the quarrel');
    assert.deepEqual(link(),prior);
  }
  load(7); both=pair(101,true);
  both[1].activity='cafe_break'; both[1].npc.plan=[[11,13,'cafe_break']];
  begin(both);
  const apology = () => {
    const [opening,response,regret,reply] = sim.so.say;
    assert.equal(response.s,'저도 할 말이 있어요.');
    assert.equal(opening.a,regret.a);
    assert.equal(response.a,reply.a);
    assert.equal(regret.a.npc.uuid,'census:102');
    assert.match(regret.s,/서운한 소리/);
    assert.equal(reply.a.npc.uuid,'census:101');
    assert.match(reply.s,/연락 못/);
  };
  apology();
  assert.ok(sim.so.say.some(q=>q.s.includes('미안')),'make up before asking about a different activity');
  both[1].talkT=1; advance(both,.1);
  assert.ok(bond().conflict,'interrupted apology leaves the dispute open');
  assert.match(await ask(both[1],fight),/아직 화해/);
  load(7); both=pair(101,true); begin(both);
  apology();
  assert.match(await ask(both[0],fight),/아직 화해/,'a new attempt is not a reconciliation');
  finishTalk(both);
  assert.ok(!bond().conflict && both[0]._cp===both[1],'only the completed apology allows the walk');
  assert.ok(link()[0]>prior[0]);
  assert.match(await ask(both[0],fight),/서로 사과/);
  assert.match(await ask(both[1],'Did you make up with your friend?',true),/apologized/);
  assert.equal(await ask(both[1],company),welcome);
  load(8); both=pair(101,true); sim.tick([],151); sim.tick(both,.6);
  assert.ok(both[0]._cp===both[1] && !sim.so.say.length,'friends can walk directly again');
  assert.match(await ask(both[1],fight),/서로 사과/,'the apology survives a reload');
  assert.equal(await ask(both[0],'우리 화해했어요?'),undefined,'the player was not in the argument');
  assert.equal(await ask(both[0],'제 사과를 받아 주세요'),undefined);
  assert.equal(await ask(both[1],'I want to apologize to you.',true),undefined);
  const resolved = new Map(records);
  const memory = createNeighbors(), day = bond().day;
  for (const edits of [{visits:2},{madeUp:day+1},{madeUp:String(day)}, {madeUp:undefined}]) {
    const data = saved();
    Object.assign(data.bonds.find(([k])=>k.includes('102'))[1],edits);
    memory.load(data);
    assert.equal(memory.friendship('census:101','census:102',day),undefined);
    assert.equal(memory.save().bonds.length,data.bonds.length,'preserve an old bond without claiming an apology');
  }
  for (const day of [6,10,11]) {
    load(day); both=pair(101,true); sim.tick(both,.6);
    const reply = await ask(both[0],'친구한테 사과했어요?');
    if (day === 10) assert.match(reply,/서로 사과/);
    else assert.equal(reply,undefined,'no future or stale apologies on day '+day);
  }
  sim.dispose(); sim = null; records.clear();
  for (const [k,v] of resolved) records.set(k,v);

  for (const group of ['household_id','workplace_id']) {
    load(8); both=regroup(group,true); sim.tick([],151); sim.tick(both,.6);
    assert.ok(both[0]._cp===both[1],'companions may walk again after making up: '+group);
  }
  // Return to the quarrel, then finish a second conversation with the
  // other neighbour from day five. One friendship cannot mask the other.
  sim.dispose(); sim = null; records.clear();
  for (const [k,v] of argument) records.set(k,v);
  load(7); both=pair(); both[1]=pair(103)[1]; begin(both); finishTalk(both);
  load(8); both=pair(); sim.tick(both,.6);
  assert.equal(await ask(both[0],company),welcome,'another friend is still close');
  assert.match(await ask(both[0],'Have you made up with your friend?',true),/haven't made up/);
  assert.match(await ask(both[0],fight),/아직 화해/);
  assert.match(await ask(both[0],'그 친구한테 사과했어요?'),/아직 화해/);
  assert.match(await ask(both[0],'Did you apologize to your friend?',true),/haven't made up/);
  assert.match(await ask(both[1],company),/아직 화해/);
  globalThis.__game.online={inSession:true,status:()=>({room:'test'})};
  assert.equal(await ask(both[0],fight),undefined,'joining a room before its first tick');
  sim.tick(both,.6);
  assert.equal(await ask(both[1],company),undefined,'no local answer in a room');
  delete globalThis.__game.online;
  console.log('npc meal integration: real create().tick, 14s, restored awards, walk and household milestones, seven interruptions, two schedule guards');
} finally {
  sim?.dispose(); setGameDay(null,true);
  for (const name of ['localStorage','addEventListener','removeEventListener','__game']) {
    if (originals[name]) Object.defineProperty(globalThis,name,originals[name]);
    else delete globalThis[name];
  }
}
