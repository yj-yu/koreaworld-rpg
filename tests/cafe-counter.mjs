// Counter order → actual till → collection → seat → revisit. Real shop and clock, no GPU or network.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createCityInteract } from '../public/interact/city-interact.js';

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
const city = await createCityInteract({
  THREE, st, keys:new Set(), velVec:new THREE.Vector3(), scene:new THREE.Scene(),
  camera:new THREE.PerspectiveCamera(), getPerson:()=>person, heightAt:()=>0, npc:()=>N, traffic:()=>null,
  toXZ:()=>[1e5,1e5], toLL:()=>[37.5,127], avatar:()=>null, toast:m=>messages.push(m), quests:async()=>q,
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
function leave() {
  city.exitRoom();
  // Skip street prompts on the frame that hands over any takeaway.
  st.home = { active:true, near(){} };
  city.update(.05);
  delete st.home;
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
async function sit() {
  const [x,z,yaw,seatHeight] = city.floor.seats[0], o = city.floor.group.position;
  city.run({kind:'seat',x:o.x+x,z:o.z+z,y:o.y,seatHeight,yaw});
  await advance(5);
  return [x,z,yaw];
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
  'switch on pickup','switch before sitting','world change','save change','travel',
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
      } else if (context!=='takeaway') await sit();
    }
  }
  leave();
  assert.equal(G.life.state.dining,undefined,context);
  assert.equal(saves,1,context);
  N.life=player; G.manifest.worldId='a'; q.addWon=debit;
}
console.log('Cafe counter OK: paid cup to chair, repeat greeting and menu, independent visits, no stale receipts');
