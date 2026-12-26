// A stale fee or hand from one visit must not start or edit a later lesson.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeKit } from '../public/visit/kit.js';
import { createHands } from '../public/interact/hands.js';
import { KNOT } from '../public/visit/bukchon-core.js';

const old = [globalThis.__game,globalThis.__god,globalThis.document];
const scene = new THREE.Scene(), pos = new THREE.Vector3(), st = {pos,mode:'walk',yaw:0,walkPhase:0,onGround:true,camYaw:2,camPitch:.1,camDist:8};
let debit=0, pending;
const dom = new Set(), wallet = {stats:()=>({won:100000}),addWon:n=>{debit-=n;return true;}};
try {
  globalThis.document = {head:{append(){}},body:{append:el=>dom.add(el)},getElementById(){},addEventListener(){},removeEventListener(){},
    createElement:()=>({setAttribute(){},remove(){dom.delete(this);}})};
  globalThis.__god = {s:{},sv(){}};
  const g = globalThis.__game = {scene,st,heightAt:()=>0,surfaceAt:()=>0,clockH:()=>12,
    ensureQuests:()=>pending?.promise ?? Promise.resolve(wallet)};
  const {create,SHOP} = await import('../public/visit/bukchon.js');
  const K = makeKit({THREE,scene,place:{id:'bukchon'}}), m = create(K);
  K.person = async () => ({leave(){}});
  pos.set(SHOP.x+.5,0,SHOP.z); await m.knock();
  const [x,z] = SHOP.bench; pos.set(x,0,z);
  pending = Promise.withResolvers();
  const oldBill = m.learn(); pos.x += 2; pending.resolve(wallet); await oldBill;
  assert.equal(debit,0); assert.equal(m.shop.knot,undefined); assert.equal(st.camDist,8);
  pending = null; pos.x=x; await m.learn(); assert.equal(debit,KNOT.price); assert.ok(m.shop.knot);
  g.hands = createHands({st,keys:new Set(),velVec:new THREE.Vector3()});
  const job = m.pull('L'); assert.ok(g.hands.busy);
  m.dispose(); K.clear();
  for (let i=0; i<120 && st.seat; i++) st.seat(.05);
  await job; assert.equal(st.seat,null);
  assert.deepEqual([st.camYaw,st.camPitch,st.camDist],[2,.1,8]);
  assert.equal(dom.size,0); assert.equal(scene.children.length,0);
} finally {
  [globalThis.__game,globalThis.__god,globalThis.document] = old;
}
