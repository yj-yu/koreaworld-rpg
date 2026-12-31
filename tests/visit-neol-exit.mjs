// The visitor can travel while the partner on the other end of the seesaw is loading.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeKit } from '../public/visit/kit.js';
import { interruptVisitors } from '../public/lib/visitor.js';
const old = [globalThis.__game,globalThis.__god,globalThis.document];
const scene = new THREE.Scene(), pos = new THREE.Vector3(), st = {pos,mode:'walk'};
const ctx = new Proxy({createRadialGradient:()=>ctx}, {get:(o,k) => o[k] ?? (() => {})});
const extra = new Set(), collider = {roadAt:()=>0,hasRoad:()=>true,
  addExtra:items=>items.forEach(x=>extra.add(x)),removeExtra:items=>items.forEach(x=>extra.delete(x))};
try {
  globalThis.document = { head:{append(){}},body:{append(){}},getElementById(){},
    createElement:()=>({remove(){},setAttribute(){},getContext:()=>ctx}) };
  globalThis.__god = {s:{},sv(){}};
  globalThis.__game = {st,scene,clockH:()=>12,heightAt:()=>0,surfaceAt:()=>0,
    streamer:{collider,isChunkLoaded:()=>true}};
  const { create, NEOL } = await import('../public/visit/namsangol.js');
  for (const exit of ['step','moved','dispose','metro','late','other','stop']) {
    st.metro = null; pos.set(NEOL.x,0,NEOL.z+1.1);
    const K = makeKit({THREE,scene,place:{id:'namsangol'}});
    K.kst = () => new Date('2026-12-24T12:00:00Z');
    const partner = Promise.withResolvers(); K.person = () => partner.promise;
    const m = create(K); assert.equal(m.destination(),null); m.step(.6); assert.ok(m.mesh);
    if (exit === 'step') {
      K.hour = () => 7; assert.match(m.destination().label,/놀이 도구를 거둬/); K.hour = () => 12;
      for (const [action, label] of [['tuho','투호 던지기'],['jegi','제기차기'],['neol','널뛰기']]) {
        const goal = m.destination(), out = [];
        m.near(goal.x,goal.z,out);
        assert.equal(goal.label,label); assert.ok(out.some(q => q.label === label && q.d < q.r));
        (K.kept.done ||= {})[action] = 1;
      }
      delete K.kept.done;
    }
    const run = m.neol(); assert.equal(typeof st.seat,'function');
    if (exit === 'metro') { st.metro = {}; interruptVisitors(st); }
    else if (exit !== 'stop' && exit !== 'moved') st.tpFrom = [pos.x,pos.z,performance.now(),'travel'];
    const target = exit === 'stop' ? new THREE.Vector3(NEOL.x-.75,0,NEOL.z+1.1) : new THREE.Vector3(734,6,-45);
    if (exit !== 'stop') pos.copy(target);
    const replacement = () => false, original = st.seat;
    if (exit === 'other') { st.seat = replacement; original(.05); }
    if (exit === 'step' || exit === 'moved') { assert.equal(st.seat(.05),false); assert.deepEqual(pos,target); }
    if (exit === 'stop') m.stop();
    let released = 0; const ready = () => partner.resolve({leave(){ released++; }});
    if (exit === 'late') { ready(); await run; assert.equal(st.seat,null); }
    m.dispose(); K.clear(); assert.equal(m.destination(),null);
    ready(); await run;
    assert.deepEqual(pos,target,exit); assert.equal(released,1);
    assert.equal(st.seat,exit === 'other' ? replacement : null); st.seat = null;
    assert.equal(scene.children.length,0); assert.equal(extra.size,0);
  }
} finally {
  [globalThis.__game,globalThis.__god,globalThis.document] = old;
}
