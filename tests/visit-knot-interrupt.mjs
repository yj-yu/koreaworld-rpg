// A stale fee or hand from one visit must not start or edit a later lesson.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeKit } from '../public/visit/kit.js';
import { createHands } from '../public/interact/hands.js';
import { KNOT, VIEWS } from '../public/visit/bukchon-core.js';

const old = [globalThis.__game,globalThis.__god,globalThis.document];
const scene = new THREE.Scene(), pos = new THREE.Vector3(), st = {pos,mode:'walk',yaw:0,walkPhase:0,onGround:true,camYaw:2,camPitch:.1,camDist:8};
let debit=0, pending;
const dom = new Set(), wallet = {stats:()=>({won:100000}),addWon:n=>{debit-=n;return true;}};
try {
  globalThis.document = {head:{append(){}},body:{append:el=>dom.add(el)},getElementById(){},addEventListener(){},removeEventListener(){},
    createElement:()=>({getContext:()=>null,setAttribute(){},remove(){dom.delete(this);}})};
  globalThis.__god = {s:{},sv(){}};
  const g = globalThis.__game = {scene,st,heightAt:()=>0,surfaceAt:()=>0,clockH:()=>12,
    ensureQuests:()=>pending?.promise ?? Promise.resolve(wallet)};
  const {create,SHOP} = await import('../public/visit/bukchon.js');
  const K = makeKit({THREE,scene,place:{id:'bukchon'}}), m = create(K);
  K.person = async () => ({leave(){}});
  assert.equal(m.destination(),null);
  // Six gate-sized footprints let the normal lane builder finish.
  const extra = Array.from({ length:6 }, (_,i) => {
    const x = 390 + i * 3, z = -1750;
    return { x0:x, x1:x+1, z0:z, z1:z+2, top:3, pts:[x,z,x+1,z,x+1,z+2,x,z+2] };
  });
  g.streamer = { isChunkLoaded:() => true, collider:{extra, hasRoad:() => true, roadAt:() => 0, addExtra(){}, removeExtra(){}} };
  const v = VIEWS.find(v => v.red);
  pos.set(v.x,0,v.z); m.step(1);
  for (let i=0; !m.mesh && i<80; i++) await new Promise(r => setTimeout(r,15));
  assert.ok(m.mesh);
  const follow = re => {
    const d = m.destination(), out = []; m.near(d.x,d.z,out);
    assert.match(d.label,re); assert.ok(out.some(a => a.label === d.label && a.d < a.r)); return d;
  };
  const first = follow(/발자국/); assert.equal(first.x,v.x);
  K.kept.views = {[v.n]:1}; assert.notEqual(follow(/발자국/).x,v.x);
  K.hour = () => 18;
  const evening = follow(/발자국/);
  assert.ok(VIEWS.some(u => !u.red && u.x === evening.x && u.z === evening.z));
  K.hour = () => 12;
  pos.set(SHOP.x+.5,0,SHOP.z); follow(/두드리기/); await m.knock(); follow(/매듭 배우기/);
  const [x,z] = SHOP.bench; pos.set(x,0,z);
  pending = Promise.withResolvers();
  const oldBill = m.learn(); pos.x += 2; pending.resolve(wallet); await oldBill;
  assert.equal(debit,0); assert.equal(m.shop.knot,undefined); assert.equal(st.camDist,8);
  pending = null; pos.x=x; await m.learn(); assert.equal(debit,KNOT.price); assert.ok(m.shop.knot);
  follow(/고리 짓기/);
  g.hands = createHands({st,keys:new Set(),velVec:new THREE.Vector3()});
  const job = m.pull('L'); assert.ok(g.hands.busy);
  m.dispose(); K.clear(); assert.equal(m.destination(),null);
  for (let i=0; i<120 && st.seat; i++) st.seat(.05);
  await job; assert.equal(st.seat,null);
  assert.deepEqual([st.camYaw,st.camPitch,st.camDist],[2,.1,8]);
  assert.equal(dom.size,0); assert.equal(scene.children.length,0);
} finally {
  [globalThis.__game,globalThis.__god,globalThis.document] = old;
}
