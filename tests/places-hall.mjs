// 실내 진입 중 취소, 이전 방문의 늦은 완료, 정상 출입을 실제 hall.js로 확인한다.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { mock } from 'node:test';
import * as THREE from 'three';

const noop = () => {}, fade = { style: {} }, timers = [], clock = globalThis.setTimeout, doc = globalThis.document;
const hooks = registerHooks({ load(url, ctx, next) {
  if (!url.endsWith('/public/interact/indoor-ui.js')) return next(url, ctx);
  return { format: 'module', shortCircuit: true, source: 'export function indoorUi() { return { draw() {} }; }' };
} });
try {
  globalThis.document = { getElementById: () => fade, body: { classList: { add: noop, remove: noop } }, head: { append: noop }, createElement: () => ({}) };
  const { openHall, hallNow } = await import('../public/places/hall.js');
  globalThis.setTimeout = (f, ms) => timers.push({ f, ms });
  const advance = async ms => {
    const i = timers.findIndex(t => t.ms === ms); assert.ok(i >= 0);
    timers.splice(i, 1)[0].f(); await new Promise(setImmediate);
  };
  const pos = new THREE.Vector3(7, 3, 9), st = { mode: 'walk', pos, yaw: .24, camYaw: .81, camPitch: .43, camDist: 7 };
  const g = { camera: new THREE.PerspectiveCamera(), scene: new THREE.Scene(), st, renderer: { render: noop }, getPerson: () => null };
  const K = { THREE, g, cue: noop, tr: s => s, hour: () => 12 };
  let builds = 0, enters = 0, releases = 0, drops = 0, finish;
  const build = () => {
    builds++;
    const group = new THREE.Group(), mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    mesh.geometry.addEventListener('dispose', () => drops++); group.add(mesh);
    return { group, start: { x: 2, z: 3, yaw: 1 }, dispose() { releases++; } };
  };
  const open = (f = build) => openHall(K, { name: '대합실', build: f, onEnter() { enters++; } });
  const outside = () => {
    assert.ok(!hallNow() && !st.home && !st.seat); assert.equal(g.renderer.render, noop);
    assert.equal(g.camera.layers.mask, 1); assert.equal(st.camDist, 7); assert.equal(st.camPitch, .43);
  };
  const fading = open(); K.closed = true; await advance(360);
  assert.equal(await fading, null); assert.equal(builds, 0); assert.equal(await open(), null); outside();
  K.closed = false;
  const pending = open(() => new Promise(r => { finish = r; })); await advance(360);
  K.closed = true; finish(build()); assert.equal(await pending, null); outside();
  assert.equal(drops, 1); assert.equal(releases, 1);
  // 셰이더가 다 될 때까지 막을 열지 않고, 그 사이 거리는 그대로 그려진다. 기다리다 지역을 떠나면 실내는 버려진다.
  // The timer queue is manual. Make the first compile cross the 6 ms
  // budget in roomShaders, then test the fast path on the next visit.
  let now = 0;
  mock.method(performance, 'now', () => now);
  let ready = false, orders = 0; const program = { isReady: () => ready };
  const order = { isWebGLRenderer: true, extensions: { has: () => true }, properties: { get: () => ({ currentProgram: program }) }, compile(at) { if (!orders) now += 8; const made = new Set(); at.traverse(o => { orders++; made.add(o.material); }); return made; } };
  K.closed = false; Object.assign(g.renderer, order);
  const tick = async () => { const i = timers.findIndex(t => t.ms >= 16 && t.ms <= 100); assert.ok(i >= 0, 'the hall waits for its shaders'); timers.splice(i, 1)[0].f(); await new Promise(setImmediate); };
  const old = open(); await advance(360); assert.equal(orders, 1);
  assert.equal(enters, 0); assert.equal(fade.style.opacity, 1);
  await advance(0); // yield before polling, even on a fast test machine
  await tick(); await tick();
  assert.ok(hallNow() && !st.home && !st.seat); assert.equal(g.renderer.render, noop); assert.equal(fade.style.opacity, 1); assert.equal(enters, 0);
  K.closed = true; pos.set(31, 2, 8); await tick(); assert.equal(await old, null); outside();
  assert.deepEqual(pos.toArray(), [31, 2, 8]); assert.equal(drops, 2); assert.equal(releases, 2);
  // 셰이더가 다 되면 들어간다.
  K.closed = false;
  const yaw = st.yaw, camYaw = st.camYaw, next = open(); await advance(360); await tick(); assert.equal(enters, 0); ready = true; await tick();
  const hall = await next; assert.equal(enters, 1); assert.equal(fade.style.opacity, 0); assert.ok(st.home.active); assert.notEqual(g.renderer.render, noop);
  hall.move(8, 9, 0); hall.exit(); hall.exit(); outside();
  assert.deepEqual(pos.toArray(), [31, 2, 8]); assert.equal(st.yaw, yaw + Math.PI); assert.equal(st.camYaw, camYaw + Math.PI);
  assert.equal(builds, 3); assert.equal(releases, 3); assert.equal(drops, 3);
  // 로딩이 끝나기 전에도 즉시 다음 방문을 허용하고 늦은 결과는 폐기한다.
  const visit = new AbortController(); K.signal = visit.signal;
  const late = open(() => new Promise(r => { finish = r; })); await advance(360);
  visit.abort(); outside(); assert.equal(fade.style.opacity, 0);
  const newer = new AbortController(); K.signal = newer.signal;
  const later = open(); finish(build()); assert.equal(await late, null);
  assert.equal(fade.style.opacity, 1); await advance(360); const active = await later;
  assert.ok(active.active); newer.abort(); outside(); assert.equal(drops, 5);
  K.signal = undefined;
  const moved = open(); st.tpFrom = []; await advance(360);
  assert.equal(await moved, null); outside(); assert.equal(builds, 5);
  console.log('[PASS] 실내 로딩 취소와 재방문');
} finally {
  mock.restoreAll(); hooks.deregister(); globalThis.setTimeout = clock;
  if (doc === undefined) delete globalThis.document; else globalThis.document = doc;
}
