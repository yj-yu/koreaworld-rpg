// 순간 이동과 재진입 사이에 이전 방문의 로딩이 끝나는 경우를 재현한다.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeKit } from '../public/visit/kit.js';
import { createVisit } from '../public/visit/index.js';
import { PLACES } from '../public/visit/places.js';
import { create as ikseon } from '../public/visit/ikseon.js';
import { create as insadong } from '../public/visit/insadong.js';

const scene = new THREE.Scene(), pos = new THREE.Vector3(), flush = () => new Promise(r => setImmediate(r));
const old = ['__game', '__koopSfx', '__god', 'document', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame']
  .map(k => [k, globalThis[k]]);
const sites = PLACES.slice(), timers = new Map(), warn = console.warn;
const tick = (dt = 1) => scene.userData.nearby?.step(dt, pos);
let n = 0, made = 0, dropped = 0, pending;
const avatar = { makeDouble() { made++; return { obj: new THREE.Group(), step() {}, dispose() { dropped++; } }; } };
const game = { st: { pos, mode: 'walk' }, heightAt: () => 0, surfaceAt: () => 0, clockH: () => 15,
  ensureAvatar: () => pending?.promise ?? avatar, camera: new THREE.PerspectiveCamera() };
const kit = id => makeKit({ THREE, scene, place: { id } });
try {
  globalThis.__game = game;
  globalThis.__god = { s: {} };
  globalThis.setInterval = globalThis.requestAnimationFrame = () => assert.fail("extra update loop");
  globalThis.cancelAnimationFrame = () => {};
  globalThis.setTimeout = f => { timers.set(++n, f); return n; };
  globalThis.clearTimeout = k => timers.delete(k);

  const p = { id: 'test', x: 0, z: 0, r: 100 }, deferred = Promise.withResolvers();
  PLACES.splice(0, PLACES.length, p);
  const service = () => ({ hooks: [], register(p) { this.hooks.push(p); } });
  const first = game.interact = service();
  const offered = service => { const out = []; for (const h of service.hooks) h.near(0, 0, out); return out; };
  const make = () => createVisit({ THREE }, scene);
  const api = make();
  let started = 0, steps = 0;
  const mod = { create() { started++; return { near(x, z, out) { out.push(1); }, step() { steps++; } }; } };
  p.load = () => deferred.promise; tick(); pos.x = 126; deferred.resolve(mod); await flush();
  assert.equal(started, 0); assert.equal(api.live.size, 0);
  p.load = async () => mod; pos.x = 0; tick(); pos.x = 120; await flush();
  assert.equal(started, 1); assert.deepEqual(offered(first), [1]); tick();
  const other = game.interact = service(); tick(); assert.deepEqual(offered(first), []);
  assert.deepEqual(offered(other), [1]); assert.equal(steps, 2);
  pos.x = 126; tick(); assert.deepEqual(offered(other), []); assert.equal(steps, 2);
  console.warn = () => {};
  p.load = async () => ({ create(K) { K.show(new THREE.Group()); throw Error('중단'); } });
  pos.x = 0; tick(); await flush(); console.warn = warn;
  assert.equal(scene.children.length, 0); assert.equal(timers.size, 0);
  assert.ok(api.live.get(p.id).retry > performance.now());
  p.load = async () => mod; tick(); await flush(); assert.equal(started, 1);
  api.live.get(p.id).retry = -1; tick(); await flush(); assert.equal(started, 2);
  api.dispose(); assert.equal(timers.size, 0); assert.equal(game.visit, undefined);

  assert.deepEqual(offered(other), []);
  const again = make(); tick(); await flush(); tick(.016);
  assert.equal(other.hooks.length, 1); assert.deepEqual(offered(other), [1]);
  pos.x = 1000; tick(.016); assert.deepEqual(offered(other), []);
  pos.x = 0; tick(); await flush();
  const active = again.live.get(p.id).kit.signal, count = started;
  // Reserve the shortcut only for the passenger that accepted this offer.
  const ferry = again.get(p.id);
  ferry.settling = false;
  ferry.near = (x, z, out) => out.push({ run() { ferry.settling = true; } });
  assert.ok(!again.settling);
  offered(other)[0].run();
  assert.ok(again.settling);
  game.st.tpFrom = [];
  assert.ok(!again.settling);
  offered(other)[0].run();
  assert.ok(again.settling);
  scene.userData.nearby.below(pos); assert.deepEqual(offered(other), []); assert(active.aborted); assert.equal(again.live.size, 0);
  assert.ok(!again.settling, 'dispose releases the shortcut');
  pos.x = 126; scene.userData.nearby.below(pos); assert.equal(again.live.size, 0);
  pos.x = 0; scene.userData.nearby.below(pos); assert.equal(started, count); assert.equal(again.live.size, 0);
  tick(.01); scene.userData.nearby.below(pos); await flush(); assert.equal(started, count);
  tick(.01); await flush(); assert.equal(started, count + 1);
  again.dispose(); again.dispose(); tick(); assert.equal(game.visit, undefined);
  // An async builder may settle after a second visit. It owns only its first result.
  const lateModule = Promise.withResolvers(), constructed = Promise.withResolvers();
  let retired = 0;
  p.load = async () => ({ create(K) { constructed.resolve(K); return lateModule.promise; } });
  const waiting = make(); tick(); const lost = await constructed.promise;
  pos.x = 200; tick(.01); assert(lost.signal.aborted);
  p.load = async () => mod; pos.x = 0; tick(.01); await flush();
  const latest = waiting.get(p.id);
  lateModule.resolve({ dispose() { retired++; } });
  await flush(); assert.equal(retired, 1); assert.equal(waiting.get(p.id), latest);
  waiting.dispose();
  // A broken step or a half-written prompt cannot leave a model or retry every frame.
  for (const phase of ['step', 'near']) {
    console.warn = () => {};
    let calls = 0;
    p.load = async () => ({ create(K) {
      K.show(new THREE.Group());
      return { [phase](x, z, out) { calls++; out?.push({ run() {} }); throw Error('중단'); } };
    } });
    const broken = make(); tick(); await flush();
    tick(.01); assert.deepEqual(offered(other), []); tick(); await flush();
    assert.equal(calls, 1); assert.equal(scene.children.length, 0);
    assert.ok(broken.live.get(p.id).retry > performance.now());
    broken.dispose(); console.warn = warn;
  }
  pending = Promise.withResolvers();
  const K = kit('test'), loading = K.person({ id: 'cancel', x: 0, z: 0 });
  K.clear(); pending.resolve(avatar); pending = null;
  assert.equal(await loading, null); assert.equal(made, 0);
  const building = Promise.withResolvers(), startedBody = Promise.withResolvers();
  game.avatar = { makeDouble() { startedBody.resolve(); return building.promise; } };
  assert.equal(await K.person({ id: 'already gone', x: 0, z: 0 }), null);
  const secondKit = kit('test');
  const late = secondKit.person({ id: 'late', x: 0, z: 0 });
  await startedBody.promise; secondKit.clear(); building.resolve(avatar.makeDouble()); delete game.avatar;
  assert.equal(await late, null); assert.equal(dropped, 1); assert.equal(scene.children.length, 0);

  // 가까운 거리로 순간이동하거나 다른 인물이 지갑을 넘겨받아도 이전 안내와 결제는 취소한다.
  let debit = 0, attempts = 0, wallet;
  game.ensureQuests = async () => { if (wallet) await wallet.promise; return { stats: () => ({ won: 1000 }), addWon(n) { debit -= n; } }; };
  game.npc = { life: { n: { uuid: 'a' } } };
  p.load = async () => ({ create(K) { return {
    near(x, z, out) { out.push({ run: () => { attempts++; return K.pay(100); } }); },
  }; } });
  pos.x = 0; const prices = make(); tick(); await flush();
  const offer = () => offered(other)[0].run;
  assert.equal(await offer()(), true); assert.equal(debit, 100);
  const sameStation = async () => {
    const last = prices.get(p.id);
    game.st.metro = {}; scene.userData.nearby.below(pos);
    assert.equal(prices.live.size, 0); assert.deepEqual(offered(other), []);
    delete game.st.metro; tick(.01); await flush();
    assert(prices.get(p.id)); assert.notEqual(prices.get(p.id), last);
  };
  for (const stop of [() => game.st.tpFrom = {}, () => game.npc.life.n.uuid = 'b', () => game.st.metro = {}, sameStation, () => prices.dispose()]) {
    wallet = Promise.withResolvers(); const run = offer(), request = run(), calls = attempts;
    await stop(); wallet.resolve();
    assert.equal(await request, false); assert.equal(debit, 100);
    await run(); assert.equal(attempts, calls); delete game.st.metro;
  }
  // A completed reward belongs to the original player. Its sound belongs to the visit.
  const earned = [], sounds = [], earning = kit('east');
  globalThis.__koopSfx = { cue: name => sounds.push(name) };
  game.ensureQuests = async () => { await wallet.promise; return { addXp(xp, won) { earned.push([xp, won]); } }; };
  wallet = Promise.withResolvers();
  const staleReward = earning.reward(7, 300);
  game.npc.life.n.uuid = 'other'; wallet.resolve(); await staleReward;
  assert.deepEqual(earned, []); assert.deepEqual(sounds, []);
  await earning.reward(8, 200);
  assert.deepEqual(earned, [[8, 200]]); assert.deepEqual(sounds, ['reward']);
  wallet = Promise.withResolvers();
  const won = earning.reward(9, 100);
  earning.clear(); wallet.resolve(); await won;
  await earning.reward(10, 1000);
  assert.deepEqual(earned, [[8, 200], [9, 100]]); assert.deepEqual(sounds, ['reward']);
  delete game.ensureQuests; delete game.npc;
  // 인사동의 모의 벽 앞에 노점을 놓고 익선동의 기존 식탁에서도 손님이 오가는지 본다.
  const wall = { x0: 615, x1: 635, z0: -812, z1: -794, top: 7, pts: [619, -812, 635, -799, 631, -794, 615, -807] };
  const collider = { extra: [], hasRoad: () => true, hits: () => false, roadAt: () => 0, byChunk: new Map([['0,-2', [{}]], ['1,-2', [wall]]]) };
  game.streamer = { collider, isChunkLoaded: () => true, roadsOfChunk: () => [] };
  const ctx = new Proxy({ measureText: s => ({ width: s.length * 20 }), createLinearGradient: () => ctx, createRadialGradient: () => ctx }, { get: (o, k) => o[k] ?? (() => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  const people = () => scene.children.filter(o => o.name === 'visit-person');
  for (const [create, x, z, farX, farZ, count] of [[ikseon, 1119, -747, 1250, -558, 2], [insadong, 632, -811, 1040, -1110, 1]]) {
    const v = create(kit('market'));
    const move = (x, z) => { pos.set(x, 0, z); for (let i = 0; i < 15; i++) v.step(.1); };
    pos.set(x, 0, z);
    for (let i = 0; !v.mesh && i < 300; i++) {
      v.step(.1);
      for (const [k, run] of [...timers]) { timers.delete(k); run(); }
    }
    assert.ok(v.mesh); move(x, z); await flush(); move(x, z);
    assert.equal(people().length, count);
    assert.ok(scene.children.some(o => !o.frustumCulled));
    move(farX, farZ); assert.equal(scene.children.filter(o => o.visible).length, 0);
    pending = Promise.withResolvers(); move(x, z); move(farX, farZ);
    const previous = pending; pending = null; move(x, z); await flush();
    const current = people(), before = made; assert.equal(current.length, count);
    previous.resolve(create === ikseon ? avatar : null); await flush(); move(x, z);
    assert.equal(made, before); assert.deepEqual(people(), current);
    move(farX, farZ); assert.equal(people().length, 0);
    v.dispose(); assert.equal(scene.children.length, 0); assert.equal(dropped, made);
  }
  console.log('visit lifecycle ok');
} finally {
  PLACES.splice(0, PLACES.length, ...sites); console.warn = warn;
  for (const [k, v] of old) if (v === undefined) delete globalThis[k]; else globalThis[k] = v;
}
