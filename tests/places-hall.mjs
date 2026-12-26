// 실내 진입 중 취소, 이전 방문의 늦은 완료, 정상 출입을 실제 hall.js로 확인한다.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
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
  // 셰이더 대기 중에 지역을 떠나도 닫힌 실내가 다시 그려지지 않는다.
  K.closed = false; g.renderer.compileAsync = () => new Promise(r => { finish = r; });
  const old = open(); await advance(360); assert.ok(st.home.active);
  K.closed = true; pos.set(31, 2, 8); g.renderer.render(g.scene, g.camera); outside();
  assert.deepEqual(pos.toArray(), [31, 2, 8]); assert.equal(drops, 2);
  // 지난 방문의 화면 전환이나 컴파일 완료가 새 방문의 암전을 해제하지 않는다.
  K.closed = false; delete g.renderer.compileAsync;
  const yaw = st.yaw, camYaw = st.camYaw, next = open(); await advance(120);
  finish(); assert.equal(await old, null); assert.equal(fade.style.opacity, 1); assert.equal(enters, 0);
  await advance(360); const hall = await next; assert.equal(enters, 1); assert.equal(fade.style.opacity, 0);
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
  hooks.deregister(); globalThis.setTimeout = clock;
  if (doc === undefined) delete globalThis.document; else globalThis.document = doc;
}
