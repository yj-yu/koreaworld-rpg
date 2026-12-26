// Leaving through the subway must not keep a disposed rack for the next instance.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeKit } from '../public/visit/kit.js';
import { create } from '../public/visit/palace-play.js';
import { createHands } from '../public/interact/hands.js';
import { interruptVisitors } from '../public/lib/visitor.js';

const old = [globalThis.__game,globalThis.__god,globalThis.document];
const scene = new THREE.Scene(), pos = new THREE.Vector3(), st = { mode:'walk',yaw:0,pos,onGround:true,walkPhase:0 };
const ctx = new Proxy({}, { get:(o,k) => o[k] ?? (() => {}) });
try {
  globalThis.document = { head:{append(){}},createElement:()=>({remove(){},getContext:()=>ctx}) };
  globalThis.__god = {s:{},sv(){}};
  const hands = createHands({st,keys:new Set(),velVec:new THREE.Vector3()});
  globalThis.__game = {st,scene,hands,clockH:()=>19,heightAt:()=>0,surfaceAt:()=>0};
  function enter(x=-138.4,z=171) {
    st.metro = null; pos.set(x,0,z);
    const K = makeKit({THREE,scene,place:{id:'palace-play'}});
    K.kst = () => new Date('2026-12-24T19:00:00Z');
    const m = create(K); m.step(.6);
    const rack = scene.getObjectByName('visit-lantern-rack');
    const action = () => {
      const out = []; m.near(pos.x,pos.z,out);
      const v = out.find(q => q.s === m.state.rack); assert.ok(v); return v.run();
    };
    return { m,rack,action,leave() {st.metro={}; interruptVisitors(st); m.dispose(); K.clear();} };
  }
  async function finish(job) {
    for (let i=0; i<120 && st.seat; i++) st.seat(.05);
    await job; hands.step(.1); assert.equal(hands.busy,false);
  }
  const a = enter(); assert.ok(a.rack); a.leave(); assert.equal(scene.children.length,0);
  const b = enter(); assert.ok(b.rack); assert.notEqual(a.rack,b.rack);
  const late = b.action(); assert.ok(hands.busy);
  b.leave(); st.metro = null; await finish(late);
  assert.equal(scene.children.length,0); assert.equal(b.m.state.held,null); assert.ok(!st.doing);
  const c = enter(); await finish(c.action()); assert.equal(st.doing?.do,'hold_lantern');
  assert.ok(scene.getObjectByName('visit-lantern'));
  const back = c.action(); hands.stop(); c.leave(); await finish(back);
  assert.equal(scene.children.length,0); assert.ok(!st.doing);
  for (let i=0; i<2; i++) {
    const d = enter(1603.6,-1361); assert.ok(d.rack);
    await finish(d.action()); assert.ok(d.m.state.held);
    await finish(d.action()); assert.equal(d.m.state.held,null); assert.ok(!st.doing);
    d.leave(); assert.equal(scene.children.length,0);
  }
} finally {
  [globalThis.__game,globalThis.__god,globalThis.document] = old;
}
