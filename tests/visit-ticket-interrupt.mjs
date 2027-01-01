// A ticket must survive the hand being stopped after the card reader accepted payment.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeKit } from '../public/visit/kit.js';
import { createHands } from '../public/interact/hands.js';
const old = [globalThis.document,globalThis.__game,globalThis.__god,Date.now];
const pos = new THREE.Vector3(-34,0,-1204), st = { pos, mode:'walk', yaw:0, walkPhase:0, onGround:true };
const scene = new THREE.Scene();
let debit = 0, asks = 0, saved = 0, pending;
try {
  Date.now = () => Date.parse('2026-12-24T12:00:00+09:00');
  globalThis.document = { getElementById() {} };
  globalThis.__god = { s:{}, sv(){ saved++; } };
  const g = globalThis.__game = { st, scene, heightAt:() => 0, surfaceAt:() => 0, clockH:() => 12,
    hands:createHands({st,keys:new Set(),velVec:new THREE.Vector3()}),
    async ensureQuests() {
      asks++;
      if (pending) await pending.promise;
      return { stats:() => ({ won:100000 }), addWon:n => { debit -= n; } };
    },
  };
  const { create } = await import('../public/visit/tickets.js');
  async function atBooth(combined, late) {
    pos.set(-34,0,-1204);
    const K = makeKit({ THREE,scene,place:{id:'tickets'} }), m = create(K);
    m.step(.5); m.near(pos.x,pos.z,[]);
    const p = m.palaces.find(p => p.id === 'gyeongbokgung'), w = p.windows.find(w => w.combi === combined);
    pos.set(w.x,0,w.z);
    const out = []; m.near(pos.x,pos.z,out);
    const buy = out.find(v => v.s === w);
    assert.ok(buy.label.includes(combined ? '6,000' : '3,000'));
    const count = asks;
    pending = late ? Promise.withResolvers() : null;
    const job = buy.run();
    for (let i=0; i<120 && asks===count; i++) st.seat(.05);
    assert.equal(asks,count+1);
    await new Promise(resolve => setImmediate(resolve)); assert.ok(g.hands.busy);
    g.hands.stop(); m.dispose(); pending?.resolve(); await job;
    assert.equal(st.seat,null); assert.equal(m.show.card,null);
    return K.kept;
  }
  const interrupted = await atBooth(false,true);
  assert.equal(debit,0); assert.equal(saved,0); assert.equal(interrupted.day,undefined);
  const single = await atBooth(false,false);
  assert.equal(debit,3000); assert.equal(saved,1); assert.equal(single.day?.gyeongbokgung,'2026-12-24');
  const multi = await atBooth(true,false);
  assert.equal(debit,9000); assert.equal(saved,2); assert.equal(multi.combi?.d,'2026-12-24');
} finally { [globalThis.document,globalThis.__game,globalThis.__god,Date.now] = old; }
