// A late hand animation must never put a snack, HUD or workshop into the next visit.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeKit } from '../public/visit/kit.js';
import { create } from '../public/visit/insadong.js';

const scene = new THREE.Scene(), pos = new THREE.Vector3(632,0,-811), st = { mode:'walk', pos };
const at = { x:pos.x, y:0, z:pos.z }, stall = { ...at, plate:at, at };
const flush = () => new Promise(resolve => setImmediate(resolve));
let cash = 50000, hand, held, next = 0;
const shown = new Set(), events = new Map(), frames = new Set(), css = new Set();
const ctx = new Proxy({ createImageData:() => ({data:new Uint8ClampedArray(65536)}), getImageData:() => ({data:new Uint8ClampedArray(65536)}) }, {get:(o,k) => o[k] ?? (() => {})});
function element() {
  return { children:[], style:{}, getContext:() => ctx, remove(){shown.delete(this);}, addEventListener(){}, setAttribute(){},
    append(){}, classList:{toggle(){}}, replaceChildren(...children){ this.children = children; },
    set innerHTML(v) { if (v.includes('class="row"')) this.children = [element(),element(),element()]; } };
}
const env = {
  __game:{ scene, st, hands:{ do:() => hand.promise, carry:v => { held = v; } },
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
  const m = open(), job = m.buy(stall); hand.resolve(true); await job;
  assert.equal(cash,48000); assert.equal(held,'cup'); assert.equal(scene.children.length,1);
  m.dispose(); assert.equal(held,null); assert.equal(scene.children.length,0); assert.equal(shown.size,0);
} finally { for (const [k,v] of old) if (v === undefined) delete globalThis[k]; else globalThis[k] = v; }
