// Leaving through the same subway station must drop work queued by the previous visit.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeKit } from '../public/visit/kit.js';
import { createHands } from '../public/interact/hands.js';
import { interruptVisitors } from '../public/lib/visitor.js';
import { VIEWS } from '../public/visit/bukchon-core.js';
import { create as guards } from '../public/visit/guards.js';
import { create as hanbok, SHOPS } from '../public/visit/hanbok.js';
import { create as ikseon } from '../public/visit/ikseon.js';
import { create as seochon } from '../public/visit/seochon.js';

const old = ['performance','__game','__god','__koopSfx','document','addEventListener','removeEventListener','dispatchEvent','setTimeout','clearTimeout','requestAnimationFrame','cancelAnimationFrame']
  .map(k => [k, globalThis[k]]);
const scene = new THREE.Scene(), pos = new THREE.Vector3(), st = { pos, mode:'walk', yaw:0, camYaw:0, camPitch:0 };
const timers = new Map(), dom = new Set(), css = new Map(), events = new Set(), extra = [], cues = [];
let id = 0, debit = 0, captures = 0;
const queue = (f,ms=0) => { timers.set(++id,{ f,ms }); return id; };
const pending = () => [...timers.values()].map(t => t.ms);
async function fire(ms) {
  const entry = [...timers].find(([,t]) => t.ms === ms);
  assert.ok(entry,'missing task ' + ms + ', got ' + pending()); timers.delete(entry[0]); entry[1].f();
  await new Promise(r => setImmediate(r));
}
const canvas = new Proxy({ measureText:() => ({width:100}), createLinearGradient:() => canvas,
  getImageData() { captures++; return { data:[255] }; } }, { get:(o,k) => o[k] ?? (() => {}) });
const open = (id, make) => {
  st.metro = null;
  const K = makeKit({THREE,scene,place:{id}}); K.person = async () => null;
  const m = make(K);
  function leave() { st.metro = {}; interruptVisitors(st); m.dispose(); K.clear(); }
  return { m, leave, K };
};
function empty() {
  assert.deepEqual(pending(),[]); assert.deepEqual([...dom].map(el => el.className),[]);
  assert.equal(extra.length,0); assert.equal(events.size,0);
}
try {
  globalThis.setTimeout = queue; globalThis.requestAnimationFrame = f => queue(f,'frame');
  globalThis.clearTimeout = globalThis.cancelAnimationFrame = n => timers.delete(n);
  globalThis.dispatchEvent = () => {};
  globalThis.__koopSfx = {cue:n => cues.push(n)};
  globalThis.addEventListener = (k,f) => events.add(f);
  globalThis.removeEventListener = (k,f) => events.delete(f);
  globalThis.document = { getElementById:id => css.get(id), head:{append:e => css.set(e.id,e)},
    addEventListener,removeEventListener,body:{append:e => dom.add(e),classList:{contains:() => false}},
    createElement:() => ({ style:{},classList:{toggle(){}},getContext:() => canvas,setAttribute(){},append(){},
      querySelectorAll:() => [],replaceChildren(){},remove() { dom.delete(this); } }) };
  globalThis.__god = {s:{},sv(){}};
  const g = globalThis.__game = {st,scene,cj:{setFp(on) {this.fp=on;}},heightAt:()=>0,surfaceAt:()=>0,clockH:()=>12,
    renderer:{domElement:{height:360,width:640}},streamer:{isChunkLoaded:()=>true,collider:{extra,hits:()=>false,
      addExtra:a=>extra.push(...a),removeExtra:a=>a.forEach(w=>extra.splice(extra.indexOf(w),1))}},
    ensureQuests:async () => ({stats:()=>({won:100000}),addWon:n=>{debit-=n;}})};
  const {create:bukchon} = await import('../public/visit/bukchon.js');
  async function openGuard() {
    const gate = new THREE.Group(); scene.add(gate);
    g.landmarks = {entries:[{id:'gwanghwamun',nearObj:gate}]};
    pos.set(0,0,22); st.onGround = true; st.walkPhase = 0;
    g.hands = createHands({st,keys:new Set(),velVec:new THREE.Vector3()});
    const {m,leave,K} = open('guards',guards);
    m.rehearse('duty'); m.step(.6);
    while (pending().includes(0)) await fire(0); m.step(.6);
    return {m,K,leave() { g.hands.stop(); leave(); scene.remove(gate); delete g.hands; }};
  }
  const cases = {
    async seochon() {
      const {m,leave} = open('seochon',seochon);
      while (pending().includes(6)) await fire(6);
      const s = m.shops[0]; pos.set(s.x,0,s.z); m.step(.6);
      assert.ok(g.streamer.collider.outdoorVisitors);
      const acts = [];
      g.life = { act:k => acts.push(k) };
      for (const finish of [true,false]) {
        await m.snack(s)(); assert.equal(m.state.plate.left,3);
        for (let bite=0; bite<3; bite++) {
          const out=[]; m.near(pos.x,pos.z,out);
          const job=out[0].run();
          await out[0].run(); // A duplicate press during the animation does nothing.
          if (bite===2 && !finish) {
            leave(); const before = cues.length;
            for (const ms of [1500,1300]) if (pending().includes(ms)) await fire(ms);
            await job; assert.equal(cues.length,before); empty();
            assert.equal(g.streamer.collider.outdoorVisitors,undefined);
          } else {
            await fire(1500); await fire(1300); await job;
          }
          assert.deepEqual(acts, finish && bite===2 ? ['fun'] : []);
        }
        acts.length = 0;
      }
      delete g.life;
    },
    async seochonCoins() {
      const before = debit;
      const {m,leave,K} = open('seochon',seochon);
      while (pending().includes(6)) await fire(6);
      await m.change(); assert.equal(K.kept.box.coins,20); assert.equal(debit-before,10000);
      const s = m.shops[0]; pos.set(s.x,0,s.z);
      st.onGround = true; st.walkPhase = 0;
      g.hands = createHands({st,keys:new Set(),velVec:new THREE.Vector3()});
      const job=m.choose(s,s.id,.1)(); assert.equal(g.hands.busy,true);
      leave(); st.metro=null;
      for (let i=0; i<120 && st.seat; i++) st.seat(.05);
      await job; assert.equal(K.kept.box.coins,20); assert.equal(K.kept.box.food.length,0);
      empty(); delete g.hands;
    },
    async guardsDrum() {
      const {m,leave} = await openGuard();
      let now = 0; globalThis.performance = { now: () => now };
      pos.set(11.2,0,28.5);
      const job = m.play();
      for (let frame=0; frame<60; frame++) st.seat(.05);
      await fire(50); await fire(1100); now += 6100; await fire(12); await fire(900);
      for (let i=0; i<m.playing.turn.beat.length; i++) m.strike();
      await fire(30); assert.ok(pending().includes(350)); leave();
      const before = cues.length;
      if (pending().includes(350)) await fire(350);
      if (pending().includes(1700)) await fire(1700);
      await job; empty(); assert.equal(cues.length,before);
      globalThis.performance = old[0][1];
    },
    async guardsShot() {
      for (const end of ['leave', 'return', 'cancel', 'finish', 'repeat']) {
        const repeat = end === 'repeat', complete = end === 'finish' || repeat, acts = [], xp = [];
        g.life = { act: k => acts.push(k) };
        const {m,leave,K} = await openGuard();
        K.reward = n => xp.push(n);
        const i = m.figures.findIndex(f => f.on && !f.go); assert.notEqual(i,-1);
        const f = m.figures[i]; pos.set(f.x+.82,0,f.z+.06);
        const job = m.photo(i);
        await m.photo(i); // A repeated press cannot start a second exposure.
        for (let frame=0; frame<60; frame++) st.seat(.05);
        await fire(50); await fire(1600); await fire(0);
        assert.ok(pending().includes('frame'));
        const before = captures;
        if (end === 'return') { interruptVisitors(st); await fire('frame'); }
        if (end === 'cancel') { g.hands.stop(); await fire('frame'); }
        if (complete) {
          await fire('frame'); await fire(1200);
          for (let frame=0; frame<20 && st.seat; frame++) st.seat(.05);
          await job;
        }
        leave();
        if (pending().includes('frame')) await fire('frame');
        if (pending().includes(1200)) await fire(1200);
        await job; assert.equal(captures,before + +complete); assert.equal(K.kept.photo,repeat ? 2 : complete ? 1 : undefined);
        assert.deepEqual(xp, end === 'finish' ? [20] : []);
        assert.deepEqual(acts, complete ? ['fun'] : []); delete g.life;
        empty();
      }
    },
    async bukchon() {
      const v = VIEWS[0]; pos.set(v.x,0,v.z); st.camYaw = -v.h * Math.PI / 180;
      for (const end of ['leave', 'return', 'move', 'finish', 'repeat']) {
        const before = captures, repeat = end === 'repeat', complete = end === 'finish' || repeat, acts = [], xp = [];
        g.life = { act: k => acts.push(k) };
        const {m,leave,K} = open('bukchon',bukchon);
        K.reward = n => xp.push(n);
        // The last stamp and bonus must belong to the photographer even if they leave at once.
        if (end === 'finish') K.kept.views = Object.fromEntries(VIEWS.slice(1).map(v => [v.n,1]));
        await m.stand(1); assert.equal(m.cam.r,'ok'); const result = m.shoot();
        await m.shoot();
        await fire(0); assert.ok(pending().includes('frame'));
        if (end === 'return') { interruptVisitors(st); await fire('frame'); }
        if (end === 'move') { pos.x += 30; await fire('frame'); pos.x -= 30; }
        if (complete) { await fire('frame'); assert.ok(K.kept.views[1]); }
        leave(); if (pending().includes('frame')) await fire('frame');
        await result; assert.equal(g.cj.fp,false);
        assert.equal(captures,before + +complete); assert.equal(!!K.kept.views?.[1],complete);
        assert.equal(xp.reduce((sum,n) => sum+n,0), end === 'finish' ? 170 : 0);
        assert.equal(!!K.kept.all,complete);
        assert.deepEqual(acts, complete ? ['fun'] : []); delete g.life;
        empty();
      }
    },
    async hanbok() {
      const before = debit, s = SHOPS[0];
      function place(a) { pos.set(s.x+Math.cos(s.yaw)*a+Math.sin(s.yaw),0,s.z-Math.sin(s.yaw)*a+Math.cos(s.yaw)); }
      place(0);
      const start = open('hanbok',hanbok); start.m.step(.5); assert.ok(pending().includes(8)); start.leave(); empty();
      const late = open('hanbok',hanbok), wallet = g.ensureQuests, pendingWallet = Promise.withResolvers();
      late.m.step(.5); while (pending().includes(8)) await fire(8); late.m.step(.5);
      function choose(a) { place(a); const out=[]; late.m.near(pos.x,pos.z,out); return out[0].run(); }
      await choose(0); g.ensureQuests = () => pendingWallet.promise;
      const charge = choose(1.52); await new Promise(r=>setImmediate(r));
      late.leave(); const quiet = cues.length; pendingWallet.resolve(await wallet()); await charge;
      assert.equal(cues.length,quiet); assert.equal(debit,before); assert.equal(late.m.wearing,null);
      g.ensureQuests = wallet; empty();
      for (const returning of [false,true]) {
        const {m,leave,K} = open('hanbok',hanbok);
        m.step(.5); while (pending().includes(8)) await fire(8); m.step(.5);
        assert.equal(extra.length,4);
        async function use(a) { place(a); const out = []; m.near(pos.x,pos.z,out); await out[0].run(); }
        if (!returning) { await use(0); assert.equal(m.held,'scholar'); }
        else assert.equal(m.wearing.id,'scholar');
        await use(1.52); assert.equal(!!m.wearing,!returning); assert.equal(K.kept.n,1);
        assert.equal(debit-before,20000); if (!returning) assert.ok(pending().includes(60000));
        leave(); empty(); assert.equal(scene.children.length,0);
      }
    },
    async ikseon() {
      pos.set(1050,0,-768);
      for (const finish of [true,false]) {
        const load = Promise.withResolvers();
        g.landmarks = {entries:[{id:'palace-hanok-bukchon-5'}], ensureNear:()=>load.promise};
        const {m,leave} = open('ikseon',ikseon);
        m.step(1); assert.ok(pending().includes(12000));
        if (finish) { load.resolve(); await new Promise(r=>setImmediate(r)); empty(); }
        leave(); empty(); load.resolve(); await new Promise(r=>setImmediate(r)); empty();
      }
    },
  };
  for (const run of Object.values(cases)) await run();
} finally {
  for (const [k,v] of old) if (v === undefined) delete globalThis[k]; else globalThis[k] = v;
}
