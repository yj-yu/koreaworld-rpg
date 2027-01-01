import assert from 'node:assert/strict';
import { familiarStep } from '../public/npc/outing.js';
import { beginOrder, beginTalk, canTalk, shopApproach, pavementStep } from '../public/npc/npc-life.js';
import { meetsPlan, autoContacts, rememberGreeting, markSlot, recordOrder, resumeOrders, localStay } from '../public/npc/npc-ui.js';
import { inConversation } from '../public/npc/citizen-ties.js';
import { citizenMemory } from '../public/npc/citizen-memory.js';
import { createWill, goalKey } from '../public/npc/will.js';
import { sleepPeriod, syncDay, SECONDS_PER_HOUR } from '../public/npc/daily-life.js';
// 가게 정기 휴무(lib/shop-hours.js WEEKLY, 일, 월, 화)는 실제 요일 따라 바뀌므로 이 검사는 수요일로 고정
globalThis.__game = { weekday: 3 };


// Reaching a location is sufficient for work, home and travel. It is not
// evidence of a paid order or a conversation, even if autopilot is off.
for (const act of ['home_rest','work_focus','commute_transit']) {
  assert.ok(meetsPlan(act));
  assert.ok(!meetsPlan(act,'conversation'));
}
for (const act of ['lunch_local','errand_shop','cafe_break','social_chat']) {
  assert.ok(!meetsPlan(act));
  assert.ok(!meetsPlan(act,'food',[]));
}
for (const [kind,items,expected] of [
  ['meat',['된장찌개'],false], ['food',['된장찌개'],true],
  ['pc',['컵라면과 음료'],true], ['street',['떡볶이'],true],
  ['ramen',['즉석 라면'],true], ['ramen',['삶은 계란'],false],
  ['food',['김치찌개 백반','공깃밥'],true], ['food',['공깃밥'],false],
  ['burger',['콜라','감자튀김'],false], ['chicken',['생맥주 500cc'],false],
  ['pub',['소주'],false], ['conv',['생수 500ml','얼음컵'],false],
  ['conv',['생수 500ml','컵라면'],true], ['bakery',['샌드위치'],true],
  ['bakery',['우유'],false], ['cafe',['카페라테'],false],
]) assert.equal(meetsPlan('lunch_local',kind,items),expected,kind+': '+items.join(' '));
assert.ok(meetsPlan('cafe_break','cafe',['카페라테']));
assert.ok(!meetsPlan('cafe_break','pharm',['피로회복 드링크']));
assert.ok(meetsPlan('errand_shop','book',['소설책']));
assert.ok(!meetsPlan('errand_shop','food',['김치찌개 백반']));
assert.ok(!meetsPlan('social_chat','cafe',['아메리카노']));
assert.ok(meetsPlan('social_chat','conversation'));

const sign = (x, name) => [x, 0, 0, name, 0];
const signInfo = [sign(100, 'A')];
const g = { st: {}, streamer: { root: { children: [{ children: [{ userData: { signInfo } }] }] } } };
const ci = { re: [['food', /./]], menu: {}, meal: { food: ['meal', 7000] }, open: { food: [10, 19] } };
const n = { uuid: 'auto', plan: [[12, 13, 'lunch_local'], [13, 18, 'work_focus']] };
const context = { n, b: n.plan[0], h: 12, tx: 0, tz: 0 };
const state = { p: { x: 0, z: 0 }, need: { hun: 12 }, won: 20000 };
const will = await createWill({ n, g, ci, secondsPerHour: SECONDS_PER_HOUR });
const choose = (c, s) => will.choose({ ...context, ...c }, { ...state, ...s });
assert.ok(!choose()?.do.shop, 'cannot walk 100 m and eat before work on accelerated clock');
signInfo.unshift(sign(20, 'B'));
{
  const store = { ...ci, re: [['conv', /./]], meal: { conv: ['삼각김밥', 1500] }, open: { conv: [0, 24] } };
  const shopper = await createWill({ n, g, ci: store, secondsPerHour: SECONDS_PER_HOUR });
  const b = [18, 18.5, 'dinner_local', 'home', 1, 1, 'meal_home'];
  const supper = (d, done = false) => shopper.choose({ ...context, b, h: 18, d, tx: d, done }, state);
  const away = supper(90);
  assert.ok(away?.do.shop, 'far from home a hungry resident can still buy a meal');
  assert.ok(away.plan, 'paying for that meal should also complete the home dinner');
  assert.ok(!supper(0)?.do.shop, 'no extra order before a home dinner is served');
  assert.ok(!supper(0, true)?.do.shop, 'no extra order after a home dinner');
  const lunch = [12, 13, 'lunch_local', 'home', 1, 1, 'meal_home'];
  const atHome = shopper.choose({ ...context, b: lunch, d: 0 }, state);
  assert.ok(atHome?.do.stay && !atHome.do.shop, 'a day off lunch is served at home');
  assert.ok(shopper.choose({ ...context, b: [...lunch.slice(0, 6), 'lunch_local'], d: 0 }, state)?.do.shop,
    'an outing meal near home still selects a restaurant');
}
assert.ok(!choose({}, { won: null })?.do.shop, 'cannot spend an unknown balance');
const first = choose();
assert.equal(first.do.shop.name, 'B');
assert.ok(first.plan, 'satisfying hunger also completes the planned meal');
assert.ok(!will.open(first.do.shop, 19));
will.cur = first;
signInfo.push(sign(18, 'C'));
assert.equal(choose().do.shop.name, 'B', 'new nearby alternative does not interrupt a feasible trip');
will.failed(first);
const second = choose();
assert.equal(second.do.shop.name, 'C', 'unreachable shop is skipped');
will.seen(second.do.shop.key, 12, 'food');
assert.ok(!choose({ h: 12.04 })?.do.shop, 'no immediate second purchase');
assert.ok(!choose({ h: 12.98 })?.do.shop);
const target = { x: 2, z: 1 };
assert.notEqual(goalKey({ t: target, do: { fx: 'wash' } }), goalKey({ t: target, do: { stay: 1 } }));
assert.notEqual(goalKey({ t: target, do: { stroll: 1 } }), goalKey({ t: target, do: { stay: 1 } }));
const home = [0, 7, 'home_rest', 'home', 1, 1, 'sleep'];
assert.equal(sleepPeriod(n, home, 3), true);
assert.equal(sleepPeriod({ plan: [[0, 6, 'work_focus']] }, [7, 18, 'home_rest'], 12), true);
assert.equal(sleepPeriod(n, [7, 18, 'home_rest'], 12), false);
assert.equal(choose({ sleeping: true, b: home, h: 1 }, { need: { fun: 0, ene: 0 } }).k, 'stay');
const life = { done: new Set(['breakfast']), k: 'dinner' };
life.fxd = new Set(['9social_chat']);
const before = syncDay(life, 23.9);
assert.ok(life.fxd.has('9social_chat'), 'keep a completed conversation effect within the same day');
const after = syncDay(life, .2);
assert.equal(life.fxd.size, 0, 'allow the same conversation slot to give its effect tomorrow');
assert.equal(after.size, 0);
assert.notEqual(before, after);
assert.equal(syncDay(life, 1), after);
const player = { x: 0, y: 4, z: 0 }, passer = { npc: { uuid: 'peer' }, x: 8, y: 4, z: 0 };
assert.equal(beginTalk(passer, player, 20, 'hi'), null, 'do not chase a distant pedestrian');
passer.x = 1.8;
const wall = { push(p, r, y) { return y > 5 && Math.abs(p.x - .8) < r; } };
assert.ok(!canTalk(passer, player, null, wall), 'wall between speakers at eye height');
assert.ok(canTalk(passer, player, null, { push: () => null }));
assert.ok(!canTalk({ ...passer, y: 7 }, player), 'other floor');
assert.ok(!canTalk({ ...passer, xg: 1 }, player), 'crossing');
assert.ok(!canTalk({ ...passer, talkT: 2 }, player), 'already talking');
const chat = beginTalk(passer, player, 20, 'hi');
assert.ok(chat.present([passer]) && passer.w === player && passer.talkT >= 20);
assert.ok(!chat.present([]), 'speaker left the active neighborhood');
player.z = 5;
assert.ok(!chat.present([passer]), 'interrupt when separated');
chat.release();
assert.equal(passer.talkT, 0);
assert.equal(passer.w, null);
player.z = 0;
const interrupted = beginTalk(passer, player, 5, 'hi');
passer.w = { x: 2, z: 0 }; passer.talkT = 3;
assert.ok(!interrupted.present([passer]));
interrupted.release();
assert.equal(passer.talkT, 3, 'preserve new conversation');
// In place, the listener turns toward +Z through the short arc. Crossing
// the +/-pi seam must not spin the body around or take the camera with it.
for (const hz of [30, 60, 120]) for (const target of [.12, -Math.PI + .18]) {
  const a = { ...passer, w: null, talkT: 0, x: Math.sin(target), z: Math.cos(target) };
  const exchange = beginTalk(a, player, 20, 'hello', null, 'reply');
  const camera = { camYaw: -.7, camPitch: .23, camDist: 5, lastMouse: 13 };
  const st = { yaw: Math.PI - .07, lifeChat: exchange.focus, ...camera };
  for (let f = 1; f <= hz * 2; f++) {
    const before = st.yaw;
    exchange.update(20 - f / hz, st, 1 / hz);
    const turn = (st.yaw - before) * Math.sign(-target);
    assert.ok(turn >= -1e-8 && turn <= 3.21 / hz, 'brief, rate-limited turn toward peer');
    if (f === Math.round(hz / 5)) assert.ok(exchange.focus?.yaw * -target > 0, 'look leads shoulders');
  }
  assert.ok(Math.cos(st.yaw - target) > .99999, 'player faces the speaker');
  for (const k in camera) assert.equal(st[k], camera[k]);
  exchange.release();
  st.yaw = .13;
  exchange.update(15.18, st, 1 / hz);
  assert.equal(st.yaw, .13);
  assert.ok(!exchange.focus.yaw && !exchange.focus.nod, 'no delayed cue after cancellation');
}
// A nearby familiar face wins close ties. A passer outside conversational range never wins.
const self = { uuid: 'me', displayName: 'Ada', plan: [[12, 13, 'social_chat'], [13, 18, 'work_focus']] };
const actor = (uuid, x) => ({ npc: { uuid, age: 33, displayName: uuid }, x, z: 0, y: 4 });
const stranger = actor('Sam', 1.5), known = actor('Kim', 1.8), distant = actor('Far', 2.7);
const affinity = new Map([['Kim', .1], ['Far', 1]]);
const nearby = [stranger, known, distant];
const social = await createWill({ g, n: self, affinity, active: () => nearby.filter(a => canTalk(a, player)), secondsPerHour: SECONDS_PER_HOUR });
const meeting = h => social.choose({ n: self, b: self.plan[0], h, tx: 0, tz: 0 }, { p: player })?.do.talk;
assert.equal(meeting(12), known);
known.x = 2.4;
assert.equal(meeting(12), stranger, 'affinity has a limited effect on distance');
known.x = 1.8;
known.xg = 1;
assert.equal(meeting(12), stranger, 'busy peers stay ineligible');
known.xg = 0;
known._crossWalk = true;
assert.equal(meeting(12), stranger, 'crossing is still in progress after release from the signal');
known._crossWalk = false;

// Talk takes up to 30 real seconds and washing takes 15, independent of the world clock.
const wash = h => social.choose({ n: self, b: [12, 13, 'home_rest'], h, tx: 0, tz: 0, done: true }, { p: player, home: player, need: { hyg: 0 } })?.do.fx;
for (const scale of [SECONDS_PER_HOUR, 3600]) {
  globalThis.__game.online = scale === 3600 ? { hour: 12 } : null;
  assert.equal(meeting(13 - 30 / scale), known);
  assert.equal(meeting(13 - 29 / scale), undefined);
  assert.equal(wash(13 - 15 / scale), 'wash');
  assert.equal(wash(13 - 14 / scale), undefined);
}
delete globalThis.__game.online;

const entries = [], writes = [];
const memory = {
  S: {active:nearby, crowd:[], curGu:'관악구'}, social:{journal:citizenMemory()},
  findAg: id => nearby.find(a => a.npc.uuid === id),
  pAff: affinity, st: { pos: player }, toLL: (x, z) => [37 + x, 127 + z],
  getMem: peer => { assert.equal(peer, known.npc); return entries; },
  addMem: (list, ...args) => list.push(args),
  saveMem: peer => writes.push([peer.uuid, affinity.get(peer.uuid)]),
};
const greet = () => beginTalk(known, player, 20, 'Morning!', (peer, line) => {
  social.talked(peer.uuid);
  rememberGreeting(memory, self, peer, line);
});
const missed = greet();
assert.equal(missed.finish([stranger]), false);
assert.equal(meeting(12), known, 'leaving early does not use the conversation cooldown');
assert.equal(entries.length, 0);
assert.equal(writes.length, 0);
assert.equal(memory.social.journal.recall('Kim'), undefined);
const completed = greet();
assert.equal(completed.finish(nearby), true);
assert.equal(completed.finish(nearby), false);
assert.equal(entries.length, 1);
assert.match(entries[0][0], /Kim.*Ada.*Morning!/);
assert.deepEqual(entries[0].slice(3, 5), [37, 127]);
assert.ok(entries[0][5].includes('p'), 'the active body saves this memory');
assert.deepEqual(writes, [['Kim', .14]]);
rememberGreeting(memory, self, known.npc, 'See you!');
assert.equal(affinity.get('Kim'), .14, 'the same visit earns familiarity only once');
assert.equal(entries.length, 2, 'the second remark still belongs in memory');
const seenAgain = citizenMemory(memory.social.journal.snapshot()).recall('Kim');
assert.equal(seenAgain.visits, 1);
assert.equal(seenAgain.place, '관악구');
assert.equal(seenAgain.promise, undefined);
assert.equal(meeting(12), stranger, 'do not pick a familiar person twice in succession');
{
  const book = memory.bondBook = {};
  const pool = autoContacts(memory);
  const today = {rain:true,h:13};
  const [first, rain] = pool.exchange(stranger,today);
  assert.match(first,/안녕하세요/);
  assert.match(rain,/빗소리/);
  assert.ok(!pool.nearby().includes(known), 'do not immediately greet a second time');
  for (const id of ['census:112','sim:113','regional-114']) {
    const local = actor(id,1.8);
    local.activity = 'park_leisure';
    if (!id.startsWith('census:')) Object.assign(local.npc,{plan:[[10,14,'park_leisure']],anchors:{home:{}}});
    memory.S.crowd = [local];
    assert.ok(!pool.nearby().includes(local), 'unmet crowds are not automatic conversation targets');
    const now = Date.now();
    book[id] = {bond:{trust:2,at:now-1}};
    memory.social.journal.apply({id,type:'talk',at:now-80000,place:memory.S.curGu});
    assert.ok(pool.nearby().includes(local));
    assert.match(pool.exchange(local,today)[0],/또 뵙네요/);
    local.xg = 1;
    assert.ok(!pool.nearby().includes(local));
    local.xg = 0;
    local.activity = 'commute_transit';
    assert.ok(!pool.nearby().includes(local));
    local.activity = 'park_leisure';
    local.y += 1;
    assert.ok(!pool.nearby().includes(local), 'no talking across an overhead walkway');
    local.y -= 1;
    let completed = 0;
    const ongoing = beginTalk(local, player, 20, first, () => completed++,rain);
    assert.ok(ongoing.present(pool));
    ongoing.update(15.18);
    assert.ok(ongoing.focus.nod > .99 && !local.chatNod && !local.say, 'listener acknowledges the opening');
    ongoing.update(14);
    assert.ok(!ongoing.focus.nod && !local.chatNod && !local.say, 'listen without a pinned bubble');
    ongoing.update(9);
    assert.equal(local.say,rain);
    ongoing.update(4.9);
    assert.ok(local.chatNod && !ongoing.focus.nod && !local.say, 'the other person takes the next beat');
    book[id].bond.status = 'hurt';
    assert.equal(ongoing.finish(pool),false);
    assert.equal(completed,0);
    assert.ok(!local.w && !local.say && !local.chatNod);
    assert.ok(!pool.nearby().includes(local));
    book[id].bond.status = 'cooling';
    assert.ok(!pool.nearby().includes(local));
    book[id].bond.at -= 180001;
    assert.ok(pool.nearby().includes(local), 'a requested break has an end');
    const again = beginTalk(local, player, 20, first, () => completed++);
    memory.S.open = true;
    assert.ok(!again.finish(pool), 'the player takes the conversation over');
    assert.equal(completed,0);
    memory.S.open = false;
  }
  memory.S.crowd = [];
  // An earlier chat must not keep drawing the new actor, or either
  // participant into the road at an alley mouth.
  const gap = [player.x,(stranger.x+player.x)/2,stranger.x];
  for (const road of gap) {
    const p = autoContacts({...memory,coll:{kindAt:x=>x===road?1:2}});
    assert.ok(!p.nearby().includes(stranger));
    assert.equal(p.includes(stranger),false);
  }
  const local = autoContacts({...memory,coll:{kindAt:()=>2}});
  assert.ok(local.nearby().includes(stranger));
  const held = beginTalk(stranger,player,28,'Wait');
  assert.equal(inConversation(stranger,player,null),true);
  assert.equal(inConversation(stranger,{...player},null),false);
  held.release();
  assert.equal(inConversation(stranger,player,null),false);
  assert.equal(inConversation(stranger,player,stranger.npc),true);
  assert.equal(inConversation(stranger,player,{...stranger.npc}),false);
  assert.equal(inConversation({...stranger,xg:1},player,stranger.npc),false);
  assert.equal(inConversation({...stranger,y:7},player,stranger.npc),false);
  assert.equal(inConversation({...stranger,x:4.6},player,stranger.npc),false);

  const now = Date.now(), here = memory.S.curGu;
  const b = {friends:true,at:now-80000,last:'quiet',walked:true};
  book.Sam = {bond:b};
  const talkAt = (h,rain,activity) => pool.exchange({...stranger,activity},{h,rain});
  const firstReply = talkAt(14,false,'park_leisure')[1];
  assert.match(firstReply,/가만히 들어/);
  assert.equal(talkAt(14,false,'park_leisure')[1],firstReply,'a cancelled attempt keeps the reply');
  const support = {askQuiet:/말 안 하고/,askCheer:/한 걸음씩/,askJoke:/절전 모드/};
  for (const [last,expected] of Object.entries(support)) {
    const reply = () => talkAt(12,false,'lunch_local')[1];
    const request = {friends:true,at:now-80000,last};
    book.Sam = {bond:request};
    assert.match(reply(),expected);
    assert.match(reply(),expected,'a cancelled conversation does not use up support');
    request.walked = true;
    assert.match(reply(),/같이 걸은/);
    request.walked = false;
    request.at -= 7*86400000;
    assert.doesNotMatch(reply(),expected);
  }
  memory.social.journal.apply({type:'talk',id:'Sam',place:here,at:now-40000});
  for (const [last,expected] of Object.entries(support)) {
    book.Sam = {bond:{friends:true,at:now-80000,last}};
    assert.doesNotMatch(talkAt(12,false,'lunch_local')[1],expected,'a completed conversation spends it once');
  }
  book.Sam = {bond:b};
  const cafe = talkAt(9,true,'cafe_break'), late = talkAt(22,false,'social_chat'), lunch = talkAt(12,false,'lunch_local');
  assert.match(cafe[1],/창가/);
  assert.match(late[1],/밤/);
  assert.match(lunch[1],/점심/);
  const afterLunch = pool.exchange({...stranger,activity:'lunch_local'},{h:12,done:true,b:[12,13,'lunch_local']});
  assert.match(afterLunch[1],/점심 먹고/);
  assert.doesNotMatch(afterLunch[1],/어디서 점심/);
  assert.equal(new Set([firstReply,cafe[1],late[1],lunch[1]]).size,4);
  book.Sam = {bond:{at:Date.now(),status:'hurt'}};
  assert.ok(!pool.nearby().includes(stranger));
}
{
  const life={done:new Set()};
  for(const act of ['social_chat','lunch_local','cafe_break','errand_shop','work_focus']) {
    const b=[13.5,15,act];
    assert.equal(localStay(life,b,1,1),undefined);
    life.done.add(b[0]+b[2]);
    const at = localStay(life,b,-2118,9412,'관악구');
    if (act==='work_focus') { assert.equal(at,undefined); continue; }
    assert.deepEqual([at.x,at.z,at.label],[-2118,9412,'관악구']);
    assert.equal(localStay(life,b,-2100,9423,'관악구'),at,'do not drift with a stroll');
    assert.notEqual(localStay(life,b,0,0,'종로구'),at,'do not undo a later journey');
    life.done=new Set();
    assert.equal(localStay(life,b,-2118,9412,'관악구'),undefined);
  }
}
// A quote is not a debit. An order belongs to one body, appointment and entrance.
{
  const shop = { key: '1,2', name: 'CU', k: 'conv', item: ['삼각김밥', 1500, 'eat'] };
  const stamp = Date.parse('2026-10-07T03:00:00Z');
  const person = { uuid: 'A', plan: [[12, 13, 'lunch_local', 'home']] };
  const fresh = () => ({ n: person, done: new Set() });
  const body = fresh(), g = { st: { mode: 'walk', pos: { x: 1, z: 2, y: 3 } }, life: { state: { n: { hun: 5 } } }, manifest: { worldId: 'A' } };
  const wallet = { state: { won: 4000 }, addWon(v) { this.state.won += v; return true; } };
  const events = [], signals = [];
  g.nationsim = { observe: (...args) => signals.push(args) };
  const seller = { open: (_s, h) => h < 12.8, seen: () => events.push('seen') };
  const ctx = { n: person, b: person.plan[0], h: 12, paid: (s, plan) => recordOrder(body, g, person.plan[0], 12.2, s, plan, stamp), fin: () => events.push('done') };
  const order = () => beginOrder(g, wallet, seller, shop, ctx, true, (fx, detail) => {
    assert.equal(detail.autoOrder, true, 'an automatic completion must not look like a second manual order');
    events.push(fx);
  });
  resumeOrders(body, g, 12, stamp);
  const interrupted = order();
  interrupted.release();
  assert.ok(!interrupted.finish(ctx));
  for (const change of [{ h: 12.9 }, { h: 11.8 }, { b: [12, 13, 'work_focus'] }, { sleeping: true }, { done: true }, { n: { uuid: 'B' } }]) {
    assert.ok(!order().finish({ ...ctx, ...change }));
  }
  for (const [obj, key, value] of [[g.st, 'mode', 'car'], [g.st, 'seat', true], [g.st.pos, 'x', 50], [g.st.pos, 'y', 9], [g, 'life', null], [wallet.state, 'won', 1400]]) {
    const pending = order(), prev = obj[key];
    obj[key] = value;
    assert.ok(!pending.finish(ctx));
    obj[key] = prev;
  }
  assert.equal(wallet.state.won, 4000);
  assert.deepEqual(events, []);
  assert.deepEqual(signals, [], 'no sale when the quote expired or the customer left');
  assert.ok(!g.life.state.autoOrders);
  const paid = order();
  assert.ok(paid.finish({ ...ctx, h: 12.2 }));
  assert.ok(!paid.finish(ctx));
  assert.equal(wallet.state.won, 2500);
  assert.deepEqual(events, ['seen', 'eat', 'done']);

  const saved = JSON.stringify(g.life.state), key = '12lunch_local';
  const restore = ({ state = JSON.parse(saved), n = person, worldId = 'A', h = 12.3, now = stamp } = {}) => {
    const body = { ...fresh(), n };
    resumeOrders(body, { life: { state }, manifest: { worldId } }, h, now);
    return body;
  };
  const again = restore();
  assert.ok(again.done.has(key));
  assert.deepEqual(events, ['seen', 'eat', 'done'], 'restoring a paid slot never repeats a reward');
  assert.equal(restore({ state: {} }).done.size, 0, 'new save');
  assert.equal(restore({ state: { autoOrders: { slots: null } } }).done.size, 0, 'old or partial save');
  assert.equal(restore({ n: { ...person, uuid: 'B' } }).done.size, 0, 'different citizen');
  assert.equal(restore({ n: { ...person, plan: [[12, 13, 'lunch_local', 'work']] } }).done.size, 0, 'different anchor');
  assert.equal(restore({ worldId: 'B' }).done.size, 0, 'different world');
  assert.equal(restore({ now: stamp + 86400000 }).done.size, 0, 'next calendar day');
  again.prevH = 23.95; syncDay(again, .1);
  resumeOrders(again, g, .1, stamp);
  assert.equal(again.done.size, 0, 'midnight on accelerated clock');
  assert.ok(!g.life.state.autoOrders);
  assert.ok(restore().done.has(key), 'restoring an earlier save restores its own record');
  const manual = fresh();
  recordOrder(manual, g, ctx.b, ctx.h, null, true, stamp);
  assert.ok(restore({ state: g.life.state }).done.has(key), 'manual purchase during an auto trip completes the same slot');
  assert.equal(g.life.state.autoOrders.item, undefined, 'do not invent a manually chosen item');
  const beforeLoad = { ...fresh(), beforeLifeLoad: JSON.parse(saved).autoOrders };
  resumeOrders(beforeLoad, { manifest: g.manifest }, 12.3, stamp);
  assert.ok(beforeLoad.done.has(key), 'late-loaded life module does not trigger a duplicate arrival reward');
  assert.deepEqual(signals, [['meal']], 'one charge, without the order, buyer or price');

  // A rest-day purchase at the old home anchor still belongs to the same shopping slot.
  const atHome = [12, 13, 'errand_shop', 'home'], atStation = [12, 13, 'errand_shop', 'shelter'];
  const shopper = { ...person, planR: [atHome], plan: [atStation] };
  for (const fx of [null, 'eat']) {
    const old = fresh();
    markSlot(old, { manifest: g.manifest }, atHome, 12.1, fx, stamp);
    const state = { autoOrders: structuredClone(old.orders) };
    const visit = restore({ n: shopper, state });
    assert.equal(visit.done.has('12errand_shop'), !fx);
    assert.ok(!markSlot(visit, {}, atStation, 12.4, 'eat', stamp));
    assert.equal(restore({ state, n: { ...shopper, planR: [atStation] } }).done.size, 0);
    assert.equal(restore({ state, n: shopper, now: stamp + 86400000 }).done.size, 0);
  }

  // A new rest schedule can move the single shopping trip as well as its anchor.
  for (const [start, end, next, last, hour] of [[15, 16.5, 14.25, 15.75, 15.25], [12.5, 14, 10.5, 12, 12.75]]) {
    const before = [start, end, 'errand_shop', 'home'], after = [next, last, 'errand_shop', 'shelter'];
    const n = { ...person, planR: [[next, last, 'errand_shop', 'home']], plan: [after] };
    for (const fx of [null, 'eat']) {
      const prior = fresh();
      markSlot(prior, { manifest: g.manifest }, before, hour, fx, stamp);
      const state = { autoOrders: structuredClone(prior.orders) };
      const back = restore({ n, state, h: hour });
      assert.equal(back.done.has(next + 'errand_shop'), !fx, 'preserve an earlier purchase across rebakes');
      assert.ok(!markSlot(back, {}, after, hour, 'eat', stamp), 'no repeat after the time change');
      if (fx) assert.equal(back.orders.pending.slot, JSON.stringify(after));
      assert.deepEqual(state.autoOrders, prior.orders, 'loading alone does not rewrite the earlier save');
      assert.equal(restore({ n, state, now: stamp + 86400000 }).done.size, 0);
      const two = { ...n, plan: [after, [18, 19, 'errand_shop', 'shelter']] };
      assert.equal(restore({ n:two, state }).done.size, 0, 'do not guess between two trips');
    }
  }

  const supper = [20, 20.5, 'dinner_local', 'home', 1, 1, 'meal_home'];
  const mealState = { autoOrders: { ...JSON.parse(saved).autoOrders, slots: ['[20,20.5,"lunch_local","home"]'] } };
  const dinner = row => restore({ state: mealState, n: { ...person, plan: [row] }, h: 20.2 }).done;
  assert.ok(dinner(supper).has('20dinner_local'), 'preserve a paid day-off dinner after the activity change');
  assert.equal(dinner([20, 20.5, 'dinner_local', 'work', 1, 1, 'meal_home']).size, 0);

  // The 45 m manual arrival fallback and paid orders share one daily slot.
  const manualArrival = fresh(), cold = { manifest: g.manifest };
  assert.ok(markSlot(manualArrival, cold, ctx.b, 12.1, null, stamp));
  assert.ok(!markSlot(manualArrival, cold, ctx.b, 12.2, null, stamp));
  const afterArrival = restore({ state: { autoOrders: structuredClone(manualArrival.orders) } });
  assert.ok(afterArrival.done.has(key), 'cold-start arrival cannot pay again after reloading');
  assert.ok(!markSlot(afterArrival, cold, ctx.b, 12.2, 'eat', stamp), 'completed meal cannot be reserved again');

  // Stopping the automatic trip must not turn it into a free manual arrival
  // after reloading. Only a real purchase completes it, not a second quote.
  const trip = fresh();
  assert.ok(markSlot(trip, g, ctx.b, ctx.h, 'eat', stamp));
  const stopped = restore({ state: structuredClone(g.life.state) });
  assert.equal(stopped.done.size, 0);
  assert.deepEqual(stopped.orders.pending, { slot: JSON.stringify(ctx.b), fx: 'eat' });
  assert.ok(!markSlot(stopped, g, ctx.b, 12.1, 'eat', stamp), 'same quote does not write every decision tick');
  const coffee = { key: '2,3', k: 'cafe', item: ['아메리카노', 4000, 'boost'] };
  recordOrder(stopped, g, ctx.b, 12.2, coffee, false, stamp);
  assert.equal(g.life.state.autoOrders.pending.fx, 'eat', 'an unrelated purchase cannot finish a meal');
  assert.equal(g.life.state.autoOrders.slots.length, 0);
  recordOrder(stopped, g, ctx.b, 12.3, shop, true, stamp);
  assert.equal(g.life.state.autoOrders.pending, undefined);
  assert.ok(restore({ state: structuredClone(g.life.state) }).done.has(key));
  const next = [14, 18, 'work_focus', 'work'];
  assert.ok(markSlot(stopped, g, next, 14.1, null, stamp));
  const ledger = g.life.state.autoOrders;
  assert.equal(ledger.h, 12.3, 'work arrival must not move the last purchase forward');
  assert.equal(ledger.item, shop.item[0]);
  assert.equal(ledger.slots.length, 2);
  assert.equal(restore({ state: structuredClone(g.life.state), h: .1 }).done.size, 0, 'detect a new simulated day from the last action');
  assert.equal(restore({ state: { autoOrders: { ...ledger, clock: 'bad' } } }).done.size, 0, 'invalid progress clock');
}
// Ground floor facade normal +Z. The adjacent carriageway and the back
// side of this wall are close enough for the old 4.5 m radius to accept.
{
  const shopSign = [4,0,5,'김밥집',0,0,1];
  const pos = {x:4,z:1.5,y:2};
  let wall = false, curb = 12, blocked = false;
  const col = {
    kindAt: (x,z) => z >= curb ? 1 : z >= 4 ? 2 : 0,
    sidewalkAt: (x,z) => col.kindAt(x,z) === 2 ? 2 : -Infinity,
    push: ({x,z}) => blocked || wall && Math.abs(z-.95) < .25,
  };
  const game = { st:{mode:'walk',pos},heightAt:()=>2,life:{state:{n:{}}},streamer:{
    collider:col,root:{children:[{children:[{userData:{signInfo:[shopSign]}}]}]},
  }};
  const w = await createWill({n,g:game,ci,secondsPerHour:SECONDS_PER_HOUR});
  const sh = w.choose(context,{...state,p:pos}).do.shop;
  assert.deepEqual(sh.front,{x:0,z:1,y:5});
  assert.deepEqual(shopApproach(game,sh),{x:4,z:1.5,r:1});
  assert.equal(shopApproach(game,{...sh,front:undefined}),undefined,'old tile lacks a facade');
  col.roadReady = () => false;
  col.sidewalkAt = () => assert.fail('never sync-build a cold road grid');
  assert.deepEqual(shopApproach(game,sh),{x:4,z:1.5,r:1});
  assert.equal(await pavementStep(game,{shop:sh}),undefined);
  col.roadReady = () => true;
  col.sidewalkAt = (x,z) => col.kindAt(x,z) === 2 ? 2 : -Infinity;
  assert.equal(sh.key,'4,0','the order key remains the original shop');
  const wallet = {state:{won:20000},addWon(v){this.state.won+=v;return true;}};
  const fire = () => assert.fail('an invalid arrival cannot earn a meal');
  const order = () => beginOrder(game,wallet,w,sh,context,true,fire);
  const quote = order();
  wall = true;
  assert.equal(quote.finish(context),false,'a blocked doorway cancels before debit');
  wall = false;
  for (const [x,y,z] of [[4,2,-1],[4,2,4.4],[4,7,1],[6.5,2,1.5]]) {
    Object.assign(pos,{x,y,z});
    assert.equal(order(),null);
  }
  Object.assign(pos,{x:4,y:2,z:1.5});
  blocked = true;
  assert.equal(shopApproach(game,sh),null);
  blocked = false;
  curb = 1.89;
  assert.equal(order(),null,'part of the body is already over the kerb');
  assert.deepEqual(shopApproach(game,sh),{x:4,z:1,r:1},'stand one step nearer the wall to clear the kerb');
  const fast = () => beginOrder(game,wallet,w,sh,context,true,fire,true);
  assert.equal(fast(),null,'fast travel must respect a loaded carriageway');
  curb = 0;
  col.inTrafficLane = (x,z,y) => y === 2 && z >= 1.89;
  assert.deepEqual(shopApproach(game,sh),{x:4,z:1,r:1},'the shared alley ends at the traffic lane');
  assert.equal(order(),null,'the lane reaches one shoulder');
  col.inTrafficLane = () => false;
  assert.deepEqual(shopApproach(game,sh),{x:4,z:1.5,r:1},'shared alley at this height');
  assert.ok(order());
  const push = col.push;
  col.push = p => p.z < .6 || push(p);
  wall = true;
  assert.equal(shopApproach(game,sh),null,'no approach with a wall across the threshold');
  assert.equal(fast(),null,'fast travel cannot pay through the wall');
  wall = false;
  col.push = push;
  col.roadReady = () => false;
  assert.ok(fast(),'fast travel at the actual door may precede road data');
  pos.z = -1;
  assert.equal(fast(),null,'the wrong side of the wall is never the door');
  pos.z = 1.5;
  col.roadReady = () => true;
  delete col.inTrafficLane;
  curb = 12;
  assert.equal(shopApproach(game,{...sh,front:{...sh.front,y:11}}),null,'wrong floor');
  assert.equal(wallet.state.won,20000);
  curb = 12;
  const t = await pavementStep(game,{shop:sh});
  assert.equal(col.kindAt(t.x,t.z),2);
  assert.equal(col.kindAt(t.x,t.z-2.5),2,'the approach still ends on the pavement');
  curb = 3;
  assert.equal(await pavementStep(game,{shop:sh}),undefined,'never invent a crossing');
}

// A second-floor sign can be below the old 7 m cutoff on a slope. Its
// unsnapped point is a different grid cell, not another ground-floor shop.
{
  const sign = [4,0,7,'김밥집',0,0,1,2], info = [];
  const raw = [15,0,0,0,sign[3]], p = {x:15,z:0,y:2};
  const game = {st:{mode:'walk',pos:p},life:{state:{n:{}}},heightAt:()=>2,streamer:{
    collider:{push:()=>false,kindAt:()=>2},
    root:{children:[{children:[{userData:{signInfo:info}}]}]},
    shopsAt:(x,z)=>!x&&!z ? [raw] : [],
  }};
  const w = await createWill({n,g:game,ci,secondsPerHour:SECONDS_PER_HOUR});
  const pick = () => w.choose(context,{...state,p})?.do.shop;
  pick();
  await Promise.resolve();
  const rawShop = pick();
  assert.equal(rawShop.name,sign[3]);
  info.push(sign);
  assert.equal(pick(),undefined,'do not order through an upper facade or its raw alias');
  const wallet = {state:{won:20000},addWon:()=>assert.fail('upper-floor debit')};
  assert.equal(beginOrder(game,wallet,w,rawShop,context,true,()=>{}),null,'facade appeared after routing');
  info.push([4,0,5,sign[3],0,0,1,1]);
  assert.equal(pick().front.y,5,'a same-name ground-floor entrance is still reachable');
}
{
  const col = {
    kindAt: (x,z) => Math.abs(z) < 1.2 ? 2 : 1,
    sidewalkAt: (x,z) => col.kindAt(x,z) === 2 ? 2 : -Infinity,
    push: () => false,
  };
  const game = {st:{pos:{x:0,z:0,y:2}},heightAt:()=>2,streamer:{collider:col}};
  const t = await pavementStep(game,{heading:0});
  assert.equal(col.kindAt(t.x,t.z),2,'exploring does not target the carriageway');
  assert.ok(Math.abs(t.x)>6 && Math.abs(t.z)<.8);
  col.push = ({x}) => Math.abs(x)>6;
  const turn = await pavementStep(game,{heading:0});
  assert.ok(Math.abs(turn.x)>4 && Math.abs(turn.x)<6,'take a short corner on a narrow footway');
  col.inTrafficLane = () => true;
  assert.equal(await pavementStep(game,{heading:0}),undefined,'a road decal does not make an active lane a pavement');
}


// A narrow diagonal pavement can lie between two of the original bearings.
{
  const r = {first:{key:1},walk:{key:2,lon:80,lat:0}};
  const history = {origin:1,favorite:'walk',next:'walk',walk:2};
  const start = {x:0,y:2,z:0};
  const col = {sidewalkAt:(x,z) => Math.abs(.556*x+.831*z)<.3 ? 2 : -Infinity};
  const step = () => familiarStep(r,history,start,col,x=>x,z=>z);
  const t = step();
  assert.ok(t.x>6 && t.z<0 && col.sidewalkAt(t.x,t.z)===2);
  col.roadReady = () => false;
  col.sidewalkAt = () => assert.fail('never build an unfinished road for an optional walk');
  assert.equal(step(),undefined);
}

console.log('auto-life passed');
