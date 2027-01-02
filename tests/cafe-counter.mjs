// Counter order → actual till → collection → seat → revisit. Real shop and clock, no GPU or network.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createCityInteract } from '../public/interact/city-interact.js';
import { tableCompanion } from '../public/npc/bond-greeting.js';

import { interruptVisitors } from '../public/lib/visitor.js';
import { setGameDay } from '../public/lib/game-day.js';
import '../public/interact/till.js';

const gradient = () => ({ addColorStop() {} });
const ctx = new Proxy({
  measureText: () => ({ width:40 }), createLinearGradient: gradient, createRadialGradient: gradient,
}, { get: (o,k) => o[k] ?? (() => {}) });
const nodes = [];
function element() {
  const el = {
    get ownerDocument() { return document; }, children: [], style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    getContext: () => ctx, addEventListener() {}, querySelector: element, querySelectorAll() { return this.children; },
    setAttribute(k,v) { this[k] = v; }, get firstChild() { return this.children[0]; },
    appendChild(e) { e.parentNode = this; this.children.push(e); },
    append(...items) { for (const item of items) this.appendChild(item); },
    prepend() {}, remove() { this.parentNode = null; },
    set innerHTML(s) { for (const c of this.children) c.parentNode = null; this.children = []; },
  };
  nodes.push(el);
  return el;
}
const baseURI = new URL('../public/',import.meta.url).href;
const J = JSON.parse(fs.readFileSync(new URL('data/city-interact.json',baseURI)));
Object.freeze(J.shelf); // A shop may arrange its stock without changing shared city rules.
J.crowd.cafe = [[0,24,0]]; // Leave the same chair available on the next visit.
const citizens = Array.from({length:50}, (_,i) => ({
  uuid:'c'+i, displayName:'Guest '+i, age:30, sex:i%2?'남자':'여자', plan:[],
}));
const player = {n:citizens[0]}, N = {
  ready:true, pool:()=>citizens, citizens, life:player, meshes:[], guests:[], nearAv:{ownShade:true},
};
let saves = 0, won = 1e5;
const G = {hour:14, weekday:3, life:{state:{},save:()=>saves++}, manifest:{worldId:'a'}};
const q = {stats:()=>({won}), addWon:n=>{ won += n; }};
Object.assign(globalThis, {
  window:globalThis, __game:G, location:{search:'?lowspec=1'},
  ResizeObserver:class { observe() {} }, innerWidth:960, innerHeight:600, addEventListener() {}, dispatchEvent() {},
  document:{baseURI, defaultView:globalThis, head:element(), body:element(), createElement:element, getElementById:()=>null, addEventListener() {}},
  fetch:async()=>({json:async()=>J}),
});
Date.now = () => Date.UTC(2026,11,16,5);
const st = {mode:'walk', pos:new THREE.Vector3(), camYaw:0, camPitch:0, camDist:4, yaw:0, onGround:true, vy:0};
const person = new THREE.Group(), messages = [];
const keys = new Set();
let wallet = async()=>q;
const city = await createCityInteract({
  THREE, st, keys, velVec:new THREE.Vector3(), scene:new THREE.Scene(),
  camera:new THREE.PerspectiveCamera(), getPerson:()=>person, heightAt:()=>0, npc:()=>N, traffic:()=>null,
  toXZ:()=>[1e5,1e5], toLL:()=>[37.5,127], avatar:()=>null, toast:m=>messages.push(m), quests:()=>wallet(),
});
const shop = {kind:'shop', sk:'cafe', name:'카페', cat:1, x:0, z:0, icon:'☕', word:true};
const find = cls => nodes.findLast(n => n.className===cls);
async function advance(n, done) {
  for (let i=0; i<n; i++) {
    st.seat?.(.1);
    city.update(.1);
    await new Promise(r=>setImmediate(r));
    if (done?.()) break;
  }
}
async function enter(place = shop) {
  await city.run(place);
  assert.ok(city.inside);
  await advance(8);
}
function street(dt) {
  // Skip street prompts while checking the player's takeaway.
  st.home = { active:true, near(){} };
  city.update(dt);
  delete st.home;
}
function leave() {
  city.exitRoom();
  street(.05);
}
async function order() {
  await city.run({...shop,inRoom:1});
  const row = find('ci-list').children[1], item = row.children[0].textContent;
  row.onclick();
  const confirm = find('ci-confirm').onclick;
  await Promise.all([confirm(),confirm()]);
  assert.equal(city.beforeBody(),false,'the till still has the order');
  return item;
}
async function ready() {
  await advance(180, () => city.current?.label===J.t.pickup);
  assert.equal(st.seat.hands?.[0]?.need,'pager');
  assert.equal(city.current?.label,J.t.pickup);
}
async function collect() {
  const pickup = city.current;
  city.run(pickup); city.run(pickup);
  await advance(16);
  assert.match(st.seat.hands?.[0]?.need,/^cup(-iced)?$/);
  assert.equal(city.beforeBody(),undefined,'the player can switch citizens after pickup');
}
async function sit(i = 0) {
  const [x,z,yaw,seatHeight] = city.floor.seats[i], o = city.floor.group.position;
  city.run({kind:'seat',x:o.x+x,z:o.z+z,y:o.y,seatHeight,yaw});
  await advance(5);
  return [x,z,yaw];
}
{
  // Dismount and boarding both move the player while the mode is still walk.
  const vehicle = () => true;
  G.cj = {busy:true};
  st.seat = vehicle;
  await city.run(shop);
  assert.equal(city.inside,false,'wait for the car door to close');
  assert.equal(st.seat,vehicle);

  // A vehicle can also take over while the shop loads.
  G.cj.busy = false;
  st.seat = null;
  const opening = city.run(shop);
  G.cj.busy = true;
  st.seat = vehicle;
  await opening;
  assert.equal(city.inside,false,'boarding cancelled the pending entry');
  assert.equal(st.seat,vehicle);
  st.seat = null;
  delete G.cj;
}
{
  // A short search move can land before the next frame, or while
  // the door is still guiding the first step. Both cancel the shop.
  for (const x of [4, 1]) {
    const opening = city.run(shop);
    st.tpFrom = [0, 0, performance.now(), 'search', x, 0];
    st.pos.set(x, 0, 0);
    if (x === 1) assert.equal(st.seat(.1), false, 'leave the new arrival in place');
    await opening;
    assert.equal(city.inside, false, 'the old room cannot take over a nearby arrival');
    assert.equal(st.seat, null);
    assert.deepEqual(st.pos.toArray(), [x, 0, 0]);
    st.pos.set(0, 0, 0);
  }
  // A rejected approach also cancels entry without an explicit trip.
  const opening = city.run(shop);
  st.pos.set(3, 0, 0);
  assert.equal(st.seat(.1), false);
  await opening;
  assert.equal(city.inside, false);
  assert.deepEqual(st.pos.toArray(), [3, 0, 0]);
  st.pos.set(0, 0, 0);
}
await enter();
const item = await order();
await ready();
const price = J.menu.cafe.find(([drink])=>drink===item)[1];
assert.equal(won,1e5-price,'one charge');
await collect();
assert.equal(G.life.state.dining,undefined,'a cup in hand is not a table visit');
const chair = await sit();
assert.equal(st.seat.doing?.do,'sip');
assert.equal(saves,1,'save the paid cup at the actual seat exactly once');
assert.deepEqual(G.life.state.dining[0].slice(1),[...chair,item]);
leave();

G.life.state = JSON.parse(JSON.stringify(G.life.state));
await enter();
await new Promise(r=>setTimeout(r,145));
assert.ok([J.t.oldSeatLeft,J.t.oldSeatRight,J.t.oldSeatAhead].includes(messages.at(-1)));
await sit();
await city.run({...shop,inRoom:1});
assert.equal(find('ci-sub').textContent,J.t.usualDish.replace('{s}',item));
assert.equal(find('ci-list').children[0].children[0].textContent,item);
assert.equal(won,1e5-price,'reading a usual order does not buy it');
leave();

for (const context of ['other shop','other citizen','other world']) {
  if (context==='other citizen') N.life={n:citizens[1]};
  if (context==='other world') G.manifest.worldId='b';
  const place=context==='other shop'?{...shop,x:1}:shop;
  await enter(place);
  await sit();
  await city.run({...place,inRoom:1});
  assert.notEqual(find('ci-list').children[0].children[0].textContent,item,context);
  leave();
  N.life=player; G.manifest.worldId='a';
}

for (const context of [
  'switch in queue','no funds','free fallback','uncollected','takeaway',
  'switch on pickup','switch before sitting','switch at exit','world change','save change','travel',
]) {
  G.life.state={};
  await enter();
  const start=won, debit=q.addWon;
  await order();
  if (context==='switch in queue') N.life={n:citizens[1]};
  if (context==='no funds') q.addWon=()=>false;
  if (context==='free fallback') delete q.addWon;
  if (context==='switch in queue'||context==='no funds') {
    await advance(75);
    assert.equal(st.seat.hands,null);
    assert.equal(won,start,context);
  } else {
    await ready();
    assert.equal(won,start-(context==='free fallback'?0:price),context);
    if (context!=='uncollected') {
      if (context==='switch on pickup') N.life={n:citizens[1]};
      await collect();
      if (context==='switch on pickup') N.life=player;
      if (context==='switch before sitting') N.life={n:citizens[1]};
      if (context==='world change') G.manifest.worldId='b';
      if (context==='save change') G.life.state={};
      if (context==='travel') {
        st.tpFrom = [0,0,42,'search'];
        st.seat(.1);
        assert.equal(city.inside,false,'travel ends the visit before service');
      } else if (context==='switch at exit') {
        city.exitRoom();
        N.life={n:citizens[1]};
      } else if (context!=='takeaway') await sit();
    }
  }
  if (context==='switch at exit') street(.05); else leave();
  if (context==='takeaway') {
    assert.match(st.hands?.[0]?.need,/^cup(-iced)?$/);
    N.life={n:citizens[1]};
    street(.05);
  }
  if (context==='switch at exit' || context==='takeaway') assert.equal(st.hands,null,'the next citizen starts empty-handed');
  assert.equal(G.life.state.dining,undefined,context);
  assert.equal(saves,1,context);
  N.life=player; G.manifest.worldId='a'; q.addWon=debit;
}
// Check the tray from the shelf against the counter and the shop clock.
delete G.weekday;
setGameDay('2027-02-07',true); // Seollal, this branch closes at 18 instead of 22.
G.hour = 17 + 59/60;
const bakery = {...shop,sk:'bakery',name:'더브레드',x:1349.56,z:3508.04,icon:'🥐'};
const start = won, priceOfBun = J.shelf.bakery[0][1][0][1];
await enter(bakery);
city.run({kind:'spot',sk:'shelf',si:0});
await find('ci-list').children[0].onclick();
city.close();
await advance(3);
assert.equal(city.current?.icon,'🧾');
city.run(city.current);
await advance(80,()=>city.current?.icon==='💳');
assert.equal(city.current?.icon,'💳');
G.hour = 18;
assert.equal(city.isShopOpen(bakery),false);
await advance(40);
assert.equal(won,start,'the card must not take money after closing');
assert.equal(st.seat.hands?.[0]?.need,'bread-tray');
assert.notEqual(city.current?.icon,'🧾');

// The same tray on the menu still has to wait for the wallet.
setGameDay('2027-02-08',true);
G.hour = 21 + 59/60;
await city.run({...bakery,inRoom:1});
const row = find('ci-list').children[0];
assert.equal(row.children[0].textContent,J.t.basketPay.replace('{n}',1));
row.onclick();
const pending = find('ci-confirm').onclick();
G.hour = 22;
await pending;
assert.equal(won,start,'a stale basket panel cannot charge');
assert.equal(city.open,false);

// A payment made before closing still hands the bread over afterwards.
setGameDay('2027-02-09',true);
G.hour = 21 + 59/60;
await advance(4);
assert.equal(city.current?.icon,'🧾');
city.run(city.current);
await advance(80,()=>won!==start);
assert.equal(won,start-priceOfBun);
G.hour = 22;
await advance(20);
assert.equal(st.seat.hands?.[0]?.need,'bun');
assert.equal(won,start-priceOfBun,'one payment after reopening');
leave();

// Opening a fresh counter and leaving without paying again must neither
// drop the bun nor restart its original 120 seconds in the street.
assert.equal(st.hands?.[0]?.need,'bun');
street(115);
setGameDay('2027-02-10',true);
G.hour = 15;
await enter(bakery);
assert.equal(city.current?.label,J.t.orderShort,'second visit has a live counter');
await city.run({...bakery,inRoom:1});
assert.ok(find('ci-confirm').hidden);
const bun = find('ci-list').children.find(el=>el.children[0]?.textContent==='소보로빵');
bun.onclick();
city.close();
leave();
assert.equal(won,start-priceOfBun,'previewing another bun is free');
assert.equal(st.hands?.[0]?.need,'bun','a second visit does not drop the takeaway');
street(5);
assert.equal(st.hands,null,'looking around did not restart the outdoor timer');

// A bakery stop followed by coffee. Only outdoor time counts for each purchase.
{
  const before = won;
  await enter(bakery);
  city.run({kind:'spot',sk:'shelf',si:0});
  await find('ci-list').children[0].onclick();
  city.close();
  await advance(3);
  city.run(city.current);
  await advance(80,()=>won!==before);
  assert.equal(won,before-priceOfBun);
  leave();
  const bread = st.hands[0].need;
  assert.equal(bread,'bun');
  street(75);
  await enter();
  const drink = await order();
  await ready();
  assert.equal(st.seat.hands[1].need,bread);
  await collect();
  assert.equal(st.seat.hands[1].need,bread);
  const cup = st.seat.hands[0].need;
  leave();
  assert.equal(won,before-priceOfBun-J.menu.cafe.find(([name])=>name===drink)[1]);
  assert.deepEqual(st.hands.map(h=>h.need),[cup,bread]);
  assert.equal(new Set(st.hands.map(h=>h.side)).size,2);
  street(45);
  assert.deepEqual(st.hands.map(h=>h.need),[cup]);
  street(75);
  assert.equal(st.hands,null);
}

// A round trip can restore the same body, shop and position while the
// wallet is opening. A fresh till action can still buy that notebook.
{
  const store = {...shop,sk:'stat',name:'모퉁이문구',icon:'✏️'};
  const si = J.display.stat.indexOf('공책'), [item,price] = J.menu.stat.find(([name])=>name===J.display.stat[si]);
  const balance = won, featured = () => city.floor.spots.filter(s => s[1] > 1).map(s => s[4]);
  await enter(store);
  assert.deepEqual(featured(),[]);
  city.run({kind:'spot',sk:'shelf',si});
  await find('ci-list').children[0].onclick();
  city.close();
  await advance(4);
  assert.equal(city.current?.icon,'🧾');
  for (const action of ['ride','walk']) {
    let resume;
    wallet = () => new Promise(resolve => { resume = () => resolve(q); });
    city.run(city.current);
    await advance(240,()=>resume);
    assert.equal(typeof resume,'function');
    if (action==='ride') interruptVisitors(st);
    else {
      keys.add('KeyS');
      await advance(1);
      keys.clear();
    }
    resume();
    wallet = async()=>q;
    await advance(16);
    assert.equal(won,balance,action+' while the wallet loads');
    assert.equal(G.life.state.shopPicks,undefined);
    assert.equal(city.current?.icon,'🧾');
  }
  const bill = city.current;
  city.run(bill);
  city.run(bill);
  await advance(240,()=>won!==balance);
  assert.equal(won,balance-price);
  assert.equal(G.life.state.shopPicks.length,1);
  assert.equal(G.life.state.shopPicks[0][1],item);
  leave();
  assert.equal(st.hands.length,1);
  street(121);
  await enter(store);
  assert.deepEqual(featured(),[si]);
  assert.equal(won,balance-price,'returning is free');
  leave();
  await enter({...store,x:3});
  assert.deepEqual(featured(),[]);
  leave();
}

{
  // Stop at the first display on release, or keep walking without
  // losing the last part of a stride at the end of the entry path.
  globalThis.requestAnimationFrame = cb => setImmediate(cb);
  globalThis.cancelAnimationFrame = id => clearImmediate(id);
  document.hidden = true;
  try {
    for (const steps of [4, 30]) {
      await city.run({...shop,sk:'stat',name:'모퉁이문구',icon:'✏️'});
      assert.ok(city.inside);
      const { group, door } = city.floor, start = group.position.z;
      for (let i=0;i<4;i++) st.seat(.05);
      const z = st.pos.z;
      assert.ok(Math.abs(z-start-door[1]+.65)<1e-5);
      keys.add('KeyW');
      for (let i=0;i<steps;i++) st.seat(.05);
      assert.ok(Math.abs(z-st.pos.z-steps*.11)<1e-5,'uninterrupted walk in');
      keys.clear();
      for (let i=0;i<3;i++) st.seat(.05);
      assert.ok(Math.abs(z-st.pos.z-steps*.11)<1e-5,'stop at the display on release');
      leave();
    }
  } finally {
    keys.clear();
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
    delete document.hidden;
  }
}

// Packaged food remains in the buyer's hands. It has not been eaten,
// even if the label describes something normally served over a counter.
{
  const store = {...shop,sk:'mart',name:'동네마트',icon:'🛒'};
  const si = J.display.mart.indexOf('우유 1L'), [item,price] = J.menu.mart.find(([name])=>name===J.display.mart[si]);
  const balance = won, start = messages.length, later = [], timeout = globalThis.setTimeout;
  await enter(store);
  try {
    globalThis.setTimeout = (fn,ms,...args) => ms === 1500 ? later.push(() => fn(...args)) : timeout(fn,ms,...args);
    city.run({kind:'spot',sk:'shelf',si});
    await find('ci-list').children[0].onclick();
    city.close();
    keys.add(city.floor.counter[0] < 0 ? 'KeyA' : 'KeyD');
    await advance(6);
    keys.clear();
    await advance(4);
    assert.equal(city.current?.icon,'🧾');
    city.run(city.current);
    await advance(220);
    assert.equal(won,balance-price);
    assert.equal(G.life.state.shopPicks[0][1],item);
    assert.deepEqual(G.life.state.groceries?.food,[['milk',5,price]]);
    leave();
    assert.equal(st.hands[0].grocery,true);
    assert.equal(st.hands.length,1);
    for (const callback of later) callback();
    assert.ok(!messages.slice(start).includes(J.t.eat), 'the carton is still sealed');
    street(121);
  } finally { keys.clear(); globalThis.setTimeout = timeout; }
}

// Only the walk to this door may keep the invitation alive during loading.
{
  st.pos.set(shop.x,0,shop.z);
  const friend = {uuid:'census:peer',age:42,displayName:'동행'};
  const day = player.done = new Set(), at = Date.now(), bond = {friends:true,at,revision:3};
  const actor = {npc:friend,activity:'social_chat',x:shop.x,z:shop.z+.3,y:0};
  N.takeCompanion = (_,preview,admission) => {
    const check = state => tableCompanion(player,actor,bond,Date.now(),G.hour,state,{},admission);
    if (admission) assert.equal(check({...st,seat:()=>true}),undefined,'another seat still blocks the walk');
    const peer = check(st);
    if (peer && !preview) player.lastWalk.entered = true;
    return peer;
  };
  const arrive = async () => {
    st.seat?.(.1); // release the previous shop's walking control
    actor.shared = player.lastWalk = {id:friend.uuid,at,day,body:player.n.uuid,start:12,end:16,revision:3,tp:st.tpFrom};
    await enter();
    assert.equal(player.lastWalk.entered,true,'the friend at the door gets a seat');
    const guest = city.people().list.find(row=>row[3]==='company');
    assert.equal(guest?.[0],friend.displayName);
    const {seats,seatTables} = city.floor;
    const peer = seats.findIndex(([x,z])=>Math.hypot(x-guest[5],z-guest[6])<.01);
    const mine = seatTables.findIndex((id,i)=>i!==peer && id===seatTables[peer]);
    assert.ok(mine>=0);
    return [peer,mine];
  };
  const balance = won, pair = await arrive(), drink = await order();
  await ready();
  await collect();
  await sit(pair[1]);
  assert.deepEqual(G.life.state.dining[0].slice(4),[drink,friend.uuid,...pair]);
  leave();
  assert.deepEqual(await arrive(),pair);
  assert.equal(won,balance-J.menu.cafe.find(([name])=>name===drink)[1]);
  leave();
}

console.log('Cafe counter OK: paid cup to chair, repeat greeting and menu, independent visits, no stale receipts');
