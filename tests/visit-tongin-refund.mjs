// A Tongin coin refund is won only. Exercise the actual quest wallet (zero XP is rejected).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { makeKit } from '../public/visit/kit.js';
import { create } from '../public/visit/seochon.js';
import { interruptVisitors } from '../public/lib/visitor.js';
import * as R from '../public/visit/market-food-core.js';

const old = ['__game','__god','__koopLib','window','document','addEventListener','dispatchEvent','fetch']
  .map(k => [k,globalThis[k]]);
const scene = new THREE.Scene(), st = { pos:new THREE.Vector3(), mode:'walk' };
const canvas = new Proxy({ measureText:() => ({width:100}) }, { get:(o,k) => o[k] ?? (() => {}) });
const el = () => ({ setAttribute(){}, children:[{},{}],style:{},querySelector:el,querySelectorAll:()=>[],getContext:()=>canvas,remove(){} });
try {
  globalThis.window = globalThis;
  globalThis.document = {head:{appendChild(){},append(){}},body:{append(){},classList:{contains:()=>false,remove(){}}},
    createElement:el,getElementById:()=>null};
  globalThis.addEventListener = globalThis.dispatchEvent = () => {};
  let blocked = false;
  // A refund reads back the last successful debit, even before a storage event.
  const [key] = JSON.parse(readFileSync(new URL('../public/data/quests-catalog.json', import.meta.url))).keys;
  const book = new Map([[key, { won: 20000 }]]);
  globalThis.__koopLib = {THREE, mkEl:el, mergeGeometries:()=>new THREE.BufferGeometry(),colGeo:g=>g,
    getSh:()=>({ui:{q:[]}}), ldJ:k=>structuredClone(book.get(k)),
    svJ(k, value) { if (blocked) return false; book.set(k, structuredClone(value)); return true; },
    Dist:{detectSeoulDistrictStrict:()=>null,SEOUL_DISTRICTS:[],SEOUL_HERO_LANDMARKS:[],TIME_MACHINE_RECONSTRUCTIONS:[]}};
  globalThis.fetch = async path => {
    assert.equal(path,'data/quests-catalog.json');
    return Response.json(JSON.parse(readFileSync(new URL('../public/'+path,import.meta.url),'utf8')));
  };
  const { createQuestManager,loadQuestMeta } = await import('../public/quests/quests.js');
  await loadQuestMeta();
  const wallet = createQuestManager({scene,st,manifest:{origin:{},grid:{},chunks:{}},heightAt:()=>0});
  // A receipt that depends on a durable debit can be retried on full storage.
  blocked = true;
  assert.equal(wallet.addWon(-5000,{requireSave:true}),false);
  assert.equal(wallet.stats().won,20000); assert.equal(book.get(key).won,20000);
  blocked = false;
  const g = globalThis.__game = { scene,st,camera:new THREE.PerspectiveCamera(),clockH:()=>12,heightAt:()=>0,surfaceAt:()=>0,ensureQuests:async()=>wallet };
  const acts = [];
  g.life = { act:k => acts.push(k) };
  const K = makeKit({THREE,scene,place:{id:'seochon'}}); globalThis.__god = {s:{},sv(){}};
  const m = create(K);
  assert.equal(m.destination(),null);
  for (let i = 0; i < 24 && !m.mesh; i++) await new Promise(resolve => setTimeout(resolve,8));
  assert.ok(m.mesh);
  const clock = K.kst, weekday = () => new Date(Date.UTC(2026,11,24));
  function follow(hour, pattern) {
    K.hour = () => hour; K.kst = weekday;
    const d = m.destination(), out = [];
    st.pos.set(d.x,0,d.z); st.yaw = 0; m.step(.6); m.near(d.x,d.z,out);
    assert.match(d.label,pattern);
    assert.ok(d.r > 0 && out.some(a => a.label === d.label && a.d <= a.r));
  }
  follow(22,/닫혀/); follow(16,/한 접시/); follow(12,/스무 냥으로/);
  K.kst = () => new Date(Date.UTC(2026,11,21)); assert.match(m.destination().label,/한 접시/);
  K.kst = clock;
  g.ensureQuests = async () => { throw Error('wallet unavailable'); };
  await m.change(); assert.equal(K.kept.box,undefined);
  g.ensureQuests = async () => wallet;
  await m.change(); const b = K.kept.box;
  assert.equal(wallet.stats().won,10000); assert.equal(b.coins,20); assert.equal(book.get(key).won,10000);
  follow(12,/냥 담기/);
  for (const id of ['mandu','tteok','chicken']) assert.equal(R.putIn(b,id),'');
  assert.equal(R.refund(b),2000); follow(12,/앉아서 도시락 먹기/);
  g.ensureQuests = async () => ({addWon:()=>false});
  await m.back(); assert.equal(b.coins,4);
  g.ensureQuests = async () => { throw Error('wallet unavailable'); };
  await m.back(); assert.equal(b.coins,4);
  const pending = Promise.withResolvers();
  g.ensureQuests = () => pending.promise;
  const previous = m.back();
  await Promise.resolve(); st.metro = {}; interruptVisitors(st); m.dispose(); st.metro = null;
  assert.equal(m.destination(),null); pending.resolve(wallet); await previous;
  assert.equal(wallet.stats().won,10000); assert.equal(b.coins,4);
  const next = create(makeKit({THREE,scene,place:{id:'seochon'}}));
  g.ensureQuests = async () => wallet;
  await Promise.all([next.back(),next.back()]);
  assert.equal(wallet.stats().won,12000); assert.equal(b.coins,0);
  assert.equal(wallet.stats().xp,0); assert.equal(b.food.length,3);
  await next.back(); assert.equal(wallet.stats().won,12000); assert.equal(book.get(key).won,12000);
  assert.deepEqual(acts, [], 'changing and refunding coins are not the meal');
  for (let i = 0; i < 24 && !next.mesh; i++) await new Promise(resolve => setTimeout(resolve,8));
  assert.ok(next.mesh);
  function sit() {
    const t = next.tables[0];
    st.pos.set(t.x,0,t.z); next.sit(t);
    for (let i=0; i<80 && !st.seat.on; i++) st.seat(.1);
    assert.ok(st.seat.on);
  }
  sit();
  for (let i=0; i<5; i++) { next.bite(); next.step(3); }
  assert.equal(b.food.at(-1).left,1);
  next.bite(); st.seat.end();
  assert.deepEqual(acts, []);
  assert.equal(b.food.at(-1).left,1, 'an interrupted bite stays in the box');
  sit(); next.bite(); next.step(3); next.bite(); next.step(3);
  assert.deepEqual(acts, ['fun']);
  next.dispose(); wallet.dispose(); assert.equal(scene.children.length,0);
} finally {
  for (const [k,v] of old) if (v === undefined) delete globalThis[k]; else globalThis[k] = v;
}
