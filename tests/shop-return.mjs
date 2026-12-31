import assert from 'node:assert/strict';
import { saveLifeDay } from '../public/life/life.js';
import { setGameDay, gameDay, savedKey } from '../public/lib/game-day.js';
import { lifeHour, syncDay } from '../public/npc/daily-life.js';
import { beginOrder } from '../public/npc/npc-life.js';
import { recordOrder, resumeOrders, markSlot } from '../public/npc/npc-ui.js';

// A game Sunday can span a real midnight. Its saved dinner is still paid.
const b = [19,20.5,'lunch_local','home',1,0,'lunch_local'];
const n = {uuid:'evening-guest',plan:[b]};
const fresh = () => ({n,done:new Set()});
const g = {st:{mode:'walk',pos:{x:1,y:2,z:3}},life:{state:{n:{},gd:'2026-06-14'}}};
const wallet = {state:{won:22000},paid:0,addWon(v){this.state.won+=v;this.paid++;return true;}};
const meal = {k:'food',name:'식당',key:'1,3',item:['백반',9000,'eat']};
const shop = {open:()=>true,seen:()=>{}};
const original = Date.now, prev = globalThis.__game;
const key = '19lunch_local';
const pay = (who,h) => {
  const c = {n,b,h,done:who.done.has(key),paid:(s,p)=>recordOrder(who,g,b,h,s,p)};
  return beginOrder(g,wallet,shop,meal,c,true,()=>{})?.finish(c);
};
try {
  globalThis.__game = g;
  Date.now = () => Date.parse('2026-06-12T14:58:00Z');
  setGameDay(g.life.state.gd,true);
  const first = fresh();
  resumeOrders(first,g,19.1);
  assert.ok(pay(first,19.1));
  const saved = JSON.stringify(g.life.state);
  assert.equal(wallet.paid,1);
  const reload = (state=JSON.parse(saved)) => {
    const next = fresh();
    g.life.state = state;
    resumeOrders(next,g,19.25);
    return next;
  };
  assert.ok(reload().done.has(key));
  Date.now = () => Date.parse('2026-06-12T15:01:00Z');
  assert.equal(gameDay(),'2026-06-14');
  const back = reload();
  assert.ok(back.done.has(key),'a real midnight does not undo a game-day meal');
  assert.ok(!pay(back,19.25));
  assert.ok(!markSlot(back,g,b,19.25,'eat'));
  assert.equal(wallet.paid,1);
  assert.equal(wallet.state.won,13000);
  const prior = JSON.parse(saved);
  delete prior.autoOrders.gd;
  prior.autoOrders.day = Math.floor(Date.parse('2026-06-12') / 86400000);
  assert.ok(reload(prior).done.has(key),'older saves carry the date on the life record');
  assert.equal(prior.autoOrders.gd,undefined,'loading does not rewrite the save');
  const cold = {...fresh(),beforeLifeLoad:JSON.parse(saved).autoOrders};
  resumeOrders(cold,{},19.25);
  assert.ok(cold.done.has(key));
  setGameDay('2026-06-15',true);
  assert.equal(reload().done.size,0,'a new game day does not inherit dinner');
  const changed = JSON.parse(saved);
  changed.gd = gameDay();
  assert.equal(reload(changed).done.size,0,'the date of the order survives a changed life date');
  assert.equal(wallet.paid,1);

  // 구버전은 주문에 실제 날짜를, 생활 기록에만 앞당긴 게임 날짜를 보관했다.
  // 현실 달력이 따라잡으면 몸 저장에서 생활 날짜가 사라져도 이미 낸 식비를 지킨다.
  Date.now = () => Date.parse('2026-06-13T15:01:00Z');
  setGameDay(prior.gd, true);
  const oldDay = prior.autoOrders.day;
  saveLifeDay(prior, savedKey());
  assert.equal(prior.gd, undefined);
  assert.equal(prior.autoOrders.day, oldDay);
  const revisited = reload(JSON.parse(JSON.stringify(prior)));
  assert.ok(revisited.done.has(key));
  assert.ok(!pay(revisited,19.25));
  assert.equal(wallet.paid,1);

  // 다른 몸에서 다음 날로 넘긴 뒤 돌아오면 어제 결제가 오늘의 주문을 막지 않는다.
  const older = JSON.parse(saved);
  delete older.autoOrders.gd;
  setGameDay('2026-06-15',true);
  saveLifeDay(older, savedKey());
  const next = reload(older);
  assert.equal(next.done.size,0);
  assert.ok(pay(next,19.25));
  assert.equal(wallet.paid,2);
  assert.equal(wallet.state.won,4000);

  // 중단한 견적은 불러와도 결제가 되지 않는다. 구버전에 생활 날짜도 없으면
  // day 기준으로 어제 중단한 주문을 오늘로 넘기지 않는다.
  setGameDay(null,true);
  g.life.state = { n:{} };
  const pending = fresh(), quote = {n,b,h:19.25};
  assert.ok(markSlot(pending,g,b,19.25,'eat'));
  const held = beginOrder(g,wallet,shop,{...meal,item:['김밥',3000,'eat']},quote,true,()=>assert.fail());
  held.release();
  assert.equal(held.finish(quote),false);
  const stop = structuredClone(g.life.state);
  delete stop.autoOrders.gd;
  saveLifeDay(stop, savedKey());
  assert.equal(stop.autoOrders.gd,undefined,'no migration if the date did not change');
  const stopped = reload(stop);
  assert.equal(stopped.orders.pending.fx,'eat');
  assert.equal(stopped.done.size,0);
  setGameDay('2026-06-15',true);
  saveLifeDay(stop, savedKey());
  assert.ok(!reload(stop).orders);
  assert.equal(wallet.paid,2);
  assert.equal(wallet.state.won,4000);

  // 함께하기에서 저녁을 결제하고 원래 혼자 하던 아침으로 돌아와 이어한다.
  // 같은 게임 날짜에 시계만 바뀌었으므로 다시 접속해도 같은 저녁은 한 번이다.
  Date.now = () => Date.parse('2026-06-14T10:15:00Z');
  setGameDay(null,true);
  g.life.state = {n:{}};
  const clock = {simClockH:6}, who = fresh();
  const balance = {state:{won:22000},paid:0,addWon:wallet.addWon};
  const dinner = person => {
    const h = lifeHour(clock,0);
    const c = {n,b,h,done:person.done.has(key),fin:()=>person.done.add(key),
      paid:(s,p)=>recordOrder(person,g,b,h,s,p)};
    return !!beginOrder(g,balance,shop,meal,c,true,()=>{})?.finish(c);
  };
  const day = syncDay(who,lifeHour(clock,0));
  resumeOrders(who,g,6);
  g.online = {hour:19.25};
  assert.equal(syncDay(who,lifeHour(clock,0)),day);
  assert.ok(dinner(who));
  delete g.online.hour;
  assert.equal(syncDay(who,lifeHour(clock,0)),day);
  assert.ok(day.has(key));
  g.life.state = JSON.parse(JSON.stringify(g.life.state));
  const again = fresh();
  syncDay(again,lifeHour(clock,0));
  resumeOrders(again,g,lifeHour(clock,0));
  g.online.hour = 19.25;
  syncDay(again,lifeHour(clock,0));
  const chargedAgain = dinner(again);
  assert.equal(balance.paid,1,'switching clocks during resume cannot charge one dinner twice');
  assert.equal(balance.state.won,13000);
  assert.equal(chargedAgain,false);
  assert.ok(again.done.has(key));
  delete g.online;
  // 같은 시계를 사용하면 종전처럼 큰 역행을 새날로 본다.
  markSlot(again,g,[20.5,21,'home_rest','home'],20.5);
  const morning = fresh();
  resumeOrders(morning,g,6);
  assert.ok(!morning.done.has(key));

  // A later solo date is paused while a different KST date is running online.
  // Completing a second activity there must not redate the paid solo dinner.
  Date.now = () => Date.parse('2026-06-12T07:00:00Z');
  setGameDay('2026-06-14',true);
  g.life.state = {n:{},gd:savedKey()};
  const rest = [15,17,'home_rest','home'];
  n.plan = [rest,b];
  clock.simClockH = 19.25;
  Object.assign(balance,{paid:0,state:{won:22000}});
  const guest = fresh(), local = syncDay(guest,lifeHour(clock,0));
  resumeOrders(guest,g,lifeHour(clock,0));
  assert.ok(dinner(guest));
  g.online = {hour:16};
  assert.equal(syncDay(guest,lifeHour(clock,0)),local);
  guest.done.add('15home_rest');
  assert.ok(markSlot(guest,g,rest,lifeHour(clock,0)));
  const mixed = JSON.stringify(g.life.state);
  delete g.online;
  assert.equal(syncDay(guest,lifeHour(clock,0)),local);
  g.life.state = JSON.parse(mixed);
  const returned = fresh();
  resumeOrders(returned,g,lifeHour(clock,0));
  assert.equal(dinner(returned),false,'the solo dinner has already been paid');
  assert.equal(balance.paid,1);
  assert.equal(balance.state.won,13000);
  assert.ok(returned.done.has(key));
  assert.ok(!returned.done.has('15home_rest'),'an online rest was on another date');
  g.online = {hour:16};
  const online = fresh();
  resumeOrders(online,g,lifeHour(clock,0));
  assert.ok(online.done.has('15home_rest'));
  assert.ok(!online.done.has(key),'the later solo dinner is not paid on Friday');

  // A fresh browser can be online before its first activity. A real midnight
  // should retire Friday's rest without touching Sunday's paid dinner.
  g.life.state = JSON.parse(mixed);
  g.life.state.autoOrders = g.life.state.autoOrders.otherClock;
  const connected = fresh();
  syncDay(connected,lifeHour(clock,0));
  resumeOrders(connected,g,lifeHour(clock,0));
  assert.ok(markSlot(connected,g,rest,lifeHour(clock,0)));
  Date.now = () => Date.parse('2026-06-12T15:10:00Z');
  g.online.hour = 1/6;
  syncDay(connected,lifeHour(clock,0));
  resumeOrders(connected,g,lifeHour(clock,0));
  assert.equal(connected.done.size,0);
  assert.ok(!connected.orders.slots.length);
  assert.ok(!connected.orders.otherClock.otherClock);
  delete g.online;
  g.life.state = JSON.parse(JSON.stringify(g.life.state));
  const afterMidnight = fresh();
  resumeOrders(afterMidnight,g,lifeHour(clock,0));
  assert.equal(dinner(afterMidnight),false);
  assert.equal(balance.paid,1);
  assert.equal(balance.state.won,13000);
  const stranger = {...fresh(),n:{...n,uuid:'other-guest'}};
  resumeOrders(stranger,g,lifeHour(clock,0));
  assert.ok(!stranger.orders && !stranger.done.size);
} finally {
  Date.now = original;
  setGameDay(null,true);
  globalThis.__game = prev;
}
console.log('[PASS] One dinner across a real midnight and a game-day change');
