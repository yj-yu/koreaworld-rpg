// A late hand animation must never put a snack, HUD or workshop into the next visit.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeKit } from '../public/visit/kit.js';
import { create, rows } from '../public/visit/insadong.js';

const scene = new THREE.Scene(), pos = new THREE.Vector3(632,0,-811), st = { mode:'walk', pos };
const at = { x:pos.x, y:0, z:pos.z }, stall = { ...at, plate:at, at };
const flush = () => new Promise(resolve => setImmediate(resolve));
const acts = [];
let cash = 50000, hand, held, next = 0;
const shown = new Set(), events = new Map(), frames = new Set(), css = new Set();
const ctx = new Proxy({ measureText:() => ({width:100}), createImageData:() => ({data:new Uint8ClampedArray(65536)}), getImageData:() => ({data:new Uint8ClampedArray(65536)}) }, {get:(o,k) => o[k] ?? (() => {})});
function element() {
  return { children:[], style:{}, getContext:() => ctx, remove(){shown.delete(this);}, addEventListener(){}, setAttribute(){},
    append(){}, classList:{toggle(){}}, replaceChildren(...children){ this.children = children; },
    set innerHTML(v) { if (v.includes('class="row"')) this.children = [element(),element(),element()]; } };
}
const env = {
  __game:{ scene, st, life:{ act:k => acts.push(k) }, hands:{ do:() => hand.promise, carry:v => { held = v; } },
    ensureQuests:async () => ({stats:() => ({won:cash}), addWon:n => { cash += n; }}) },
  __god:{ s:{}, sv(){} }, innerWidth:960, innerHeight:640, devicePixelRatio:1,
  document:{ body:{append:n => shown.add(n), classList:{add:n => css.add(n), remove:n => css.delete(n)}},
    head:{append(){}}, getElementById() {}, createElement:element },
  addEventListener:(type,fn) => events.set(type,fn), removeEventListener:(type,fn) => { if (events.get(type)===fn) events.delete(type); },
  requestAnimationFrame:() => { frames.add(++next); return next; }, cancelAnimationFrame:id => frames.delete(id),
};
const old = Object.keys(env).map(k => [k,globalThis[k]]);
Object.assign(globalThis,env);
try {
  // Make the normal street builder place its tables against a wall along the lane.
  {
    const [x,z,ux,uz] = rows()[45], pts = [[-16,7],[16,7],[16,10],[-16,10]].flatMap(([a,b]) => [x+ux*a-uz*b,z+uz*a+ux*b]);
    const xx = pts.filter((_,i) => !(i%2)), zz = pts.filter((_,i) => i%2);
    const wall = { pts, top:8, x0:Math.min(...xx), x1:Math.max(...xx), z0:Math.min(...zz), z1:Math.max(...zz) };
    const collider = { byChunk:{ get:() => [wall] }, hasRoad:() => true, roadAt:() => 0 };
    const g = globalThis.__game;
    Object.assign(g, { heightAt:() => 0, surfaceAt:() => 0, streamer:{ collider, isChunkLoaded:() => true, roadsOfChunk:() => [] } });
    const K = makeKit({THREE,scene,place:{id:'insadong'}}), m = create(K);
    K.person = async () => null;
    assert.equal(m.destination(),null); m.step(.6);
    for (let i=0; i<90 && !m.stats; i++) await new Promise(r => setTimeout(r,13));
    m.step(.6); assert.ok(m.mesh);
    const follow = pattern => {
      const d = m.destination(), out = [];
      m.near(d.x,d.z,out); assert.match(d.label,pattern); assert.ok(out.some(a => a.label === d.label && a.d < a.r));
    };
    follow(/붓글씨/); K.kept.sheet = 1; follow(/도장/); delete K.kept.sheet;
    K.hour = () => 22; follow(/쉬기/);
    m.dispose(); assert.equal(m.destination(),null);
    delete g.streamer;
  }
  const open = () => {
    hand = Promise.withResolvers();
    const K = makeKit({THREE,scene,place:{id:'insadong'}}), m = create(K);
    m.spots.write = m.spots.seal = stall;
    return m;
  };
  const clean = () => {
    assert.deepEqual([scene.children.length,shown.size,css.size,frames.size,events.size],[0,0,0,0,0]);
    assert.ok(!st.seat); assert.equal(held,'new'); assert.equal(cash,50000);
  };
  for (const action of ['buy','buyTea','buyIce','writeIt','carveIt']) {
    const m = open(), job = m[action](stall); await flush();
    m.dispose(); held = 'new'; hand.resolve(false); await flush();
    clean(); await job;
  }
  for (const action of ['writeIt','carveIt']) {
    const m = open(), job = m[action](); hand.resolve(true); await flush();
    assert.ok(st.seat); assert.equal(frames.size,1); assert.equal(events.size,2);
    m.dispose(); await flush(); clean(); await job;
  }
  assert.deepEqual(acts, [], 'a cancelled workshop must not raise fun');
  const m = open(), job = m.buy(stall); hand.resolve(true); await job;
  assert.equal(cash,48000); assert.equal(held,'cup'); assert.equal(scene.children.length,1);
  m.dispose(); assert.equal(held,null); assert.equal(scene.children.length,0); assert.equal(shown.size,0);
  assert.deepEqual(acts, [], 'buying or leaving a snack is not finishing it');
  for (const action of ['buy', 'buyTea', 'buyIce', 'buy']) {
    const shop = open(), purchase = shop[action](stall);
    hand.resolve(true); await purchase;
    const bites = shop.bun.left;
    if (!shop.bun.ice) {
      shop.bite();
      assert.equal(shop.bun.left, bites, 'too hot to swallow');
      for (let i = 0; i < 5; i++) shop.puff();
    }
    for (let i = 1; i < bites; i++) shop.bite();
    assert.deepEqual(acts, []);
    shop.bite(); shop.bite(); shop.dispose();
    assert.deepEqual(acts.splice(0), ['fun'], action);
  }
  const late = open(), ice = late.buyIce(stall); hand.resolve(true); await ice;
  for (let i = late.bun.left; i > 1; i--) late.bite();
  st.tpFrom = pos.clone(); late.bite(); late.dispose();
  assert.deepEqual(acts, [], 'the last bite cannot cross into a new visit');
} finally { for (const [k,v] of old) if (v === undefined) delete globalThis[k]; else globalThis[k] = v; }
