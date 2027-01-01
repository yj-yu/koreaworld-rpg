// A stale offer must not charge and pull the player back into a seat after walking away.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeKit } from '../public/visit/kit.js';
import { create } from '../public/visit/ikseon.js';
import { PRICE } from '../public/visit/ikseon-core.js';
const keys = new Set();
const old = [globalThis.__game,globalThis.__god,globalThis.document];
const scene = new THREE.Scene(), pos = new THREE.Vector3(1050,0,-768), st = { pos, mode:'walk',yaw:0,camYaw:1,camPitch:.5,camDist:9 };
const ctx = new Proxy({ measureText:s=>({width:s.length*20}),createLinearGradient:()=>ctx,createRadialGradient:()=>ctx },
  { get:(o,k) => o[k] ?? (() => {}) });
const collider = {extra:[],hits:()=>false,hasRoad:()=>true,roadAt:()=>0};
let debit = 0, pending, fun = 0;
const wallet = { stats:()=>({won:100000}),addWon:n=>{debit-=n;return true;} };
try {
  globalThis.document = {createElement:()=>({getContext:()=>ctx})};
  globalThis.__god = {s:{},sv(){}};
  globalThis.__game = {st,scene,keys,clockH:()=>15,heightAt:()=>0,surfaceAt:()=>0,velVec:new THREE.Vector3(),getPerson:()=>null,
    life:{act:k=>{assert.equal(k,'fun'); fun++;}},
    streamer:{collider,isChunkLoaded:()=>true},ensureQuests:()=>pending?.promise ?? Promise.resolve(wallet)};
  const K = makeKit({THREE,scene,place:{id:'ikseon'}}), m = create(K);
  assert.equal(m.destination(),null);
  for(let i=0; i<300 && !m.mesh; i++) m.step(.1);
  assert.ok(m.mesh);
  K.hour = () => 9; assert.match(m.destination().label,/오전 10시/);
  for (const [h, text] of [[10,/인형 뽑기/],[12,/다과상/],[15,/갈매기살/]]) {
    K.hour = () => h;
    const d = m.destination(), out = [];
    m.near(d.x,d.z,out); assert.match(d.label,text); assert.equal(out[0].label,d.label);
  }
  K.kept.meat = 1; assert.match(m.destination().label,/다과상/);
  K.kept.tea = 1; assert.match(m.destination().label,/인형 뽑기/);
  delete K.kept.meat; delete K.kept.tea; assert.equal(debit,0);
  const foreign = () => true;
  const { TABLES, TEA, ARCADE, arcadeX } = m.spots;
  for (const [kind,[x,z],price] of [['meat',TABLES[0],PRICE.meat],['tea',TEA,PRICE.cafe],['claw',[arcadeX-.9,ARCADE.z[0]],PRICE.claw]]) {
    const start=debit, before=fun;
    pos.set(x,0,z);
    const out=[]; m.near(x,z,out); assert.equal(out.length,1);
    const offer = out[0];
    pending = Promise.withResolvers();
    const gone = offer.run(); assert.equal(m.destination(),null); pos.x = offer.x + offer.r + .1;
    pending.resolve(wallet); await gone;
    assert.equal(debit,start); assert.equal(m.session,null); assert.ok(!st.seat);
    pos.set(x,0,z);
    pending = Promise.withResolvers();
    const waiting = offer.run(); st.seat = foreign;
    pending.resolve(wallet); await waiting;
    assert.equal(st.seat,foreign); assert.equal(debit,start); st.seat = null;
    assert.deepEqual([st.camYaw,st.camPitch,st.camDist],[1,.5,9]);
    pending = null; await offer.run();
    assert.equal(m.session.kind,kind); assert.equal(debit-start,price);
    assert.equal(fun,before,'no fun for abandoned orders or getting seated');
    if (kind === 'claw') {
      assert.match(m.destination().label,/집게 내리기/);
      // The starting corner is always empty. A centered grab always wins.
      for (const wins of [0,1,2]) {
        if (wins) { pos.set(x,0,z); await offer.run(); }
        st.seat(1);
        if (wins) {
          const {u,v} = m.shelf.find(t=>!t.gone);
          Object.assign(m.session.c,{u,v});
        }
        m.session.use();
        for(let i=0; i<150 && m.session; i++) m.step(.05);
        assert.equal(m.session,null);
        assert.equal(K.kept.toys || 0,wins);
        assert.equal(fun,before+wins,'one boost per toy, including repeat wins');
      }
    } else {
      st.seat(1);
      if (kind === 'tea') {
        // Get up just before the last sip. The hand must not finish while leaving.
        m.session.cakes.fill(0); m.session.sips=1; m.session.use();
        for(let i=0; i<14; i++) m.step(.1);
        assert.equal(m.session.sips,1);
      }
      keys.add('KeyW'); st.seat(.2); m.step(.2); st.seat(.2); keys.clear();
      assert.equal(st.seat,null); assert.equal(m.session,null);
      assert.equal(fun,before,'left before finishing');
      await offer.run(); st.seat(1);
      for(let i=0; i<600 && !m.session.fed; i++) {
        assert.equal(fun,before,'no boost per bite');
        if (!m.session.move) m.session.use();
        m.step(.1);
      }
      assert.ok(m.session.fed,kind);
      for(let i=0; i<30; i++) m.step(.1);
      assert.equal(fun,before+1,'one boost for the whole table');
      keys.add('KeyW'); st.seat(1); keys.clear();
    }
  }
  m.dispose(); assert.equal(m.destination(),null); assert.equal(st.seat,null); assert.equal(collider.extra.length,0); assert.equal(scene.children.length,0);
} finally {
  [globalThis.__game,globalThis.__god,globalThis.document] = old;
}
