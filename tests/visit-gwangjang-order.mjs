// Releasing the table during order animation or wallet loading cancels this order only.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { create } from '../public/visit/gwangjang.js';
import { makeKit } from '../public/visit/kit.js';
import { interruptVisitors } from '../public/lib/visitor.js';
const old = [globalThis.__game,globalThis.__god,globalThis.document,globalThis.setTimeout,globalThis.window];
const canvas = new Proxy({ measureText:() => ({width:100}) }, { get:(o,k) => o[k] ?? (() => {}) });
const scene = new THREE.Scene(), pos = new THREE.Vector3(), footprint = [];
const st = { pos, mode:'walk', yaw:0, walkPhase:0 }, keys = new Set();
let debit = 0, fire, delay, checks = 0;
const wallet = { stats:() => ({ won:50000 }), addWon:n => { debit -= n; } };
try {
  const speech = new Set(), styles = new Map();
  globalThis.window = globalThis;
  globalThis.document = {
    getElementById:id => styles.get(id),
    head:{ append:el => styles.set(el.id,el) }, body:{ append:el => speech.add(el) },
    createElement:() => ({ getContext:() => canvas, setAttribute() {}, remove() { speech.delete(this); } }),
  };
  globalThis.__god = {s:{}, sv(){}};
  const acts = [];
  globalThis.setTimeout = (f,ms) => ms === 450 ? (fire=f) : ms === 6 ? queueMicrotask(f) : old[3](f, ms);
  globalThis.__game = { st, keys, scene, streamer:{ collider:{extra:footprint} }, heightAt:() => 0, surfaceAt:() => 0,
    camera:new THREE.PerspectiveCamera(), life:{ act:k => acts.push(k) },
    ensureQuests() { checks++; return delay?.promise ?? Promise.resolve(wallet); } };
  await import('../public/street/encounters.js');
  const K = makeKit({ THREE, scene, place:{id:'gwangjang'} }), m = create(K), s = m.stalls[0];
  assert.equal(m.destination(),null);
  await new Promise(resolve => setImmediate(resolve));
  function follow(hour, pattern) {
    K.hour = () => hour;
    const d = m.destination(), out = [];
    pos.set(d.x,0,d.z); m.step(.6); m.near(d.x,d.z,out);
    assert.match(d.label, pattern);
    assert.ok(d.r > 0 && out.some(a => a.label === d.label && a.d <= a.r));
  }
  follow(6,/9시부터/); follow(12,/앉기/);
  assert.equal(checks,0);
  assert.ok(m.mesh); assert.equal(footprint.length,m.stalls.length);
  function enter() {
    pos.set(s.x,0,s.z + 1.6); m.sit(0);
    for (let i = 0; i < 80 && !st.seat.on; i++) st.seat(.1);
    assert.ok(st.seat.on);
  }
  function leave() {
    keys.add('KeyW');
    for (let i = 0; st.seat && i < 8; i++) st.seat(.1);
    keys.clear(); assert.equal(st.seat,null);
  }
  enter();
  assert.match(m.destination().label, /주문/);
  delay = Promise.withResolvers();
  const late = m.order(0); fire(); await Promise.resolve(); assert.equal(checks,1);
  leave(); delay.resolve(wallet); await late;
  assert.equal(debit,0); assert.equal(m.state.meal,null);
  enter(); const oldOrder = m.order(0); leave(); enter(); fire(); await oldOrder;
  assert.equal(debit,0); assert.equal(m.state.meal,null);
  const interrupted = m.order(0); interruptVisitors(st); fire(); await interrupted;
  assert.equal(debit,0); assert.equal(checks,1);
  const fresh = m.order(0); fire(); await fresh;
  assert.equal(debit,5000); assert.equal(m.state.meal.f,'sundae');
  assert.ok(speech.size > 0);
  function lastBite() {
    const dish = m.state.meal;
    m.step(dish.F.cook + .1);
    assert.equal(dish.stage, 'eat');
    for (let i = 1; i < dish.F.bites; i++) { m.bite(); m.step(3); }
    assert.equal(dish.left, 1);
    m.bite();
    assert.deepEqual(acts, [], 'wait for the last bite to reach the mouth');
  }
  lastBite(); leave();
  enter();
  const stale = m.order(0); fire(); await stale;
  lastBite(); interruptVisitors(st); m.step(3);
  assert.equal(m.state.meal,null);
  assert.equal(st.seat,null);
  assert.deepEqual(acts, [], 'the last bite cannot cross into a new visit');
  for (let i = 0; i < 2; i++) {
    enter();
    const order = m.order(0); fire(); await order;
    lastBite(); m.step(3); m.step(3); leave();
    assert.deepEqual(acts.splice(0), ['fun'], 'each completed dish, including repeats');
  }
  m.dispose(); K.clear(); assert.equal(m.destination(),null);
  assert.equal(speech.size,0);
  assert.equal(st.seat,null); assert.equal(scene.children.length,0);
  assert.equal(footprint.length,0);
} finally {
  [globalThis.__game,globalThis.__god,globalThis.document,globalThis.setTimeout,globalThis.window] = old;
}
