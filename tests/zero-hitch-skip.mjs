// 첫 입장 멈춤 방지(src/zero-hitch.js renderFrame): 컴파일이 덜 끝난 셰이더를 쓰는 물체만 그 프레임에 건너뛰고,
// 한 번만 그리는 그림, 다른 장면, 4초 초과, 예상 밖 오류, 컨텍스트 복구에서는 원래 방식으로 그린다. 브라우저 없이 돈다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createZeroHitch, registerCutaway, warmObj } from '../src/zero-hitch.js';

const realNow = performance.now.bind(performance);
let skew = 0;
performance.now = () => realNow() + skew;

// three의 순서를 흉내 낸다: 프로그램을 info.programs에 넣고, 그릴 때 getUniforms로 처음 쓴다(준비 전이면 여기서 막힌다)
function rig({ ext = true, gl = null } = {}) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), log = { drawn: [], blocked: 0 };
  const renderer = {
    shadowMap: { enabled: true }, info: { programs: [] }, properties: { get: () => ({}) }, extensions: { has: () => ext }, compile: () => [],
    renderBufferDirect(cam, sc, geo, mat, obj) {
      if (mat.boom) throw new Error('boom');
      if (!mat.p) this.info.programs.push(mat.p = program(mat));
      mat.p.getUniforms(); log.drawn.push(mat.name);
    },
    render(sc, cam) { for (const [s, m] of this.list) this.renderBufferDirect(cam, s === 'scene' ? scene : s, null, m, m.obj ||= {}); },
    list: [],
    ...(gl && { getContext: () => gl }),
  };
  const program = mat => mat.fresh || ({ isReady: () => !!mat.ready, getUniforms() {
    assert.equal(this, mat.p, 'the deferred call keeps its WebGL program');
    if (!mat.ready) log.blocked++;
    return {};
  } });
  const draw0 = renderer.renderBufferDirect, zh = createZeroHitch({ renderer, scene, camera });
  return { scene, camera, renderer, log, zh, draw0 };
}

let n = 0;
const test = async (name, fn) => { skew = 0; await fn(); n++; console.log('[PASS]', name); };

await test('scene and stepped warmup submit live materials only and release their probe geometry', () => {
  const { zh, scene, renderer } = rig();
  const wall = new THREE.MeshStandardMaterial(), pane = new THREE.MeshBasicMaterial({ transparent: true });
  const calls = [], textures = [], released = new Set();
  renderer.initTexture = t => textures.push(t);
  renderer.compile = root => root.traverse(o => {
    if (!o.isMesh) return;
    calls.push(o.material);
    o.geometry.addEventListener('dispose', event => released.add(event.target));
  });
  const map = new THREE.Texture();
  zh.prewarmShaders([map]);
  assert.deepEqual(calls, []);
  assert.deepEqual(textures, [map]);
  assert.equal(scene.children.length, 0);
  // Textures one a step. The materials follow one per frame, once 300 frames have passed.
  const steps = zh.prewarmSteps([wall, null, pane], [map]);
  assert.equal(steps.next().done, false);
  assert.equal(steps.next().done, true);
  assert.deepEqual(textures, [map, map]);
  for (let i = 0; i < 300; i++) zh.updateLabels([]);
  assert.deepEqual(calls, []);
  zh.updateLabels([]);
  assert.deepEqual(calls, [wall]);
  zh.updateLabels([]);
  assert.deepEqual(calls, [wall, pane]);
  assert.equal(released.size, 1);
  zh.updateLabels([]);
  assert.deepEqual(calls, [wall, pane]);
  assert.equal(wall.transparent, false);
  assert.equal(pane.transparent, true);
  zh.dispose();
});

await test('a static survey behind the camera can still cast a shadow and appear in another view', () => {
  const { renderer, camera, scene, log, zh } = rig({gl:{}});
  const geo = new THREE.BoxGeometry(80, 3, 2), obj = new THREE.Mesh(geo), mat = {name:'gallery'};
  geo.computeBoundingBox();
  obj.userData.surveyBox = geo.boundingBox;
  obj.position.z = 8;
  obj.updateMatrixWorld();
  const draw = (cam, world) => {
    cam.updateMatrixWorld();
    renderer.renderBufferDirect(cam, world, geo, mat, obj, null);
  };
  draw(camera, scene);
  assert.equal(log.drawn.length, 0);
  draw(camera, null);
  draw(camera.clone(), scene);
  assert.equal(log.drawn.length, 2);
  camera.rotation.y = Math.PI;
  draw(camera, scene);
  assert.equal(log.drawn.length, 3);
  camera.rotation.y = 0;
  obj.position.z = .5;
  obj.updateMatrixWorld();
  draw(camera, scene);
  assert.equal(log.drawn.length, 4, 'a crossing edge is kept');
  zh.dispose();
});

await test('ordinary, shadow and proven vehicle draws preserve the renderer and all six arguments', () => {
  const scene = new THREE.Scene(), camera = new THREE.Camera(), geo = {}, group = {}, obj = { visible: true };
  const surface = {}, car = { plain: {} }, program = {}, draws = [];
  const gl = { ANY_SAMPLES_PASSED: 1, createQuery: () => ({}), deleteQuery() {}, beginQuery() {}, endQuery() {}, getQueryParameter: () => true };
  const renderer = {
    getContext: () => gl, properties: { get: () => ({ currentProgram: program }) },
    renderBufferDirect(...args) { assert.equal(this, renderer); draws.push(args); },
  };
  const zh = createZeroHitch({ renderer, scene, camera });
  const draw = (sc, mat) => renderer.renderBufferDirect(camera, sc, geo, mat, obj, group);
  draw(scene, surface); draw(null, surface);
  draw(scene, car); draw(scene, car); draw(scene, car);
  const materials = [surface, surface, car.plain, car, car, car];
  assert.equal(draws.length, materials.length);
  for (const [i, mat] of materials.entries()) {
    assert.equal(draws[i].length, 6);
    [camera, i === 1 ? null : scene, geo, mat, obj, group].forEach((v, j) => assert.equal(draws[i][j], v));
  }
  zh.dispose();
});

// A reflection must neither promote an unseen avatar nor force a new reflection
// shader to block just because the same mesh was already drawn on screen.
await test('a reflection does not mark a mesh as seen in the main view', () => {
  const { renderer, scene, camera, zh } = rig();
  const mat = new THREE.MeshBasicMaterial(), body = new THREE.Mesh(undefined, mat);
  mat.obj = body; mat.ready = 1;
  renderer.list = [['scene', mat]];
  const capture = () => zh.partial(() => renderer.render(scene, camera));
  assert.equal(capture(), 0);
  assert.equal(zh.drawnOnce(body), false);
  zh.renderFrame();
  assert.equal(zh.drawnOnce(body), true);
  mat.p = null; mat.ready = 0;
  assert.equal(capture(), 1);
  assert.equal(zh.drawnOnce(body), true);
  zh.dispose();
});

// Shadows that are on go off only with a switch to Low, which prepares its own shaders: no off variant then (src/zero-hitch.js warmObj).
// Shadows still off (a phone before the sun first casts) may come on in play: both are made.
for (const on of [true, false]) await test(`landmark warmup polls the shadow programs after yielding (shadows ${on ? 'on' : 'off'})`, async () => {
  const { renderer, zh } = rig({ gl: { fenceSync() {} } });
  renderer.shadowMap.enabled = on;
  const checked = [], state = {}, material = {};
  renderer.isWebGLRenderer = true;
  renderer.properties.get = () => state;
  renderer.compile = () => {
    const shadow = renderer.shadowMap.enabled;
    state.currentProgram = { program: {}, isReady() { checked.push(shadow); return true; } };
    return [material];
  };
  const waiting = warmObj(new THREE.Group());
  assert.deepEqual(checked, []);
  assert.equal(renderer.shadowMap.enabled, on);
  await waiting;
  assert.deepEqual(checked, on ? [true] : [false, true]);
  zh.dispose();
});

await test('a landmark orders its shaders a mesh at a time, and the city is searched for lights once a slice', async () => {
  const { renderer, scene, zh } = rig({ gl: { fenceSync() {} } }), state = new Map(), seen = [];
  renderer.isWebGLRenderer = true; renderer.shadowMap.enabled = false;
  let walks = 0; const lamp = new THREE.PointLight(), dark = new THREE.PointLight(); dark.visible = false; scene.add(lamp, dark);
  const walk = THREE.Object3D.prototype.traverseVisible; scene.children[0].traverseVisible = function (cb) { walks++; walk.call(this, cb); };
  renderer.properties.get = m => state.get(m) || {};
  renderer.compile = (o, camera, target) => {
    const lights = [], made = new Set(); target.traverseVisible(c => { if (c.isLight) lights.push(c); }); o.traverseVisible(c => { if (c.isLight) lights.push(c); });
    o.traverse(c => { if (c.isMesh) { made.add(c.material); state.set(c.material, { currentProgram: { program: {}, isReady: () => true } }); seen.push([c.name, renderer.shadowMap.enabled, lights.length]); } });
    return made;
  };
  const site = new THREE.Group(), own = new THREE.PointLight(); site.add(own);
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(undefined, new THREE.MeshBasicMaterial()); m.name = `m${i}`; if (i === 3) m.layers.mask = 0; site.add(m); }
  const waiting = warmObj(site);
  assert.ok(seen.length < 8, 'not all in one go');
  await waiting;
  assert.deepEqual(seen.map(([n, on]) => n + on), ['m0', 'm1', 'm2', 'm4'].flatMap(n => [n + false, n + true]), 'every mesh that can be seen, with and without shadows');
  assert.ok(seen.every(([, , n]) => n === 2), 'the light of the city that is on, and the one of the landmark');
  assert.ok(walks < seen.length, `${walks} searches for ${seen.length} orders`);
  assert.equal(renderer.shadowMap.enabled, false); assert.ok(!Object.hasOwn(scene, 'traverseVisible'));
  zh.dispose();
});

await test('leaving a landmark stops the next shader order and the wait for submitted programs', async () => {
  const { renderer, zh } = rig({ gl: { fenceSync() {} } });
  renderer.isWebGLRenderer = true;
  let orders = 0, polls = 0, active = true;
  const shared = { program: {}, isReady() { polls++; return true; } };
  renderer.properties.get = () => ({ currentProgram: shared });
  renderer.compile = () => { if (++orders === 1) active = false; return [{}]; };
  const site = new THREE.Group().add(new THREE.Mesh(), new THREE.Mesh(), new THREE.Mesh());
  try {
    await warmObj(site, () => active);
    assert.equal(orders, 1, 'stop between meshes');
    assert.equal(polls, 0);
    active = true;
    const waiting = warmObj(site.children[0], () => active);
    active = false;
    await waiting;
    assert.equal(orders, 2);
    assert.equal(polls, 0, 'left before the first poll');
    await warmObj(site, () => true);
    assert.equal(orders, 5);
    assert.equal(polls, 1, 'a new visit can finish the same program');
  } finally { zh.dispose(); }
});

await test('car and prop batch checks share the frame budget without polling a busy GPU', () => {
  let busy = true, polls = 0, reads = 0, links = 0;
  const gl = { UNSIGNALED: 1, fenceSync: () => ({}), getSyncParameter: () => Number(busy), deleteSync() {},
    getProgramParameter() { links++; return true; } };
  const { renderer, zh } = rig({ gl });
  zh.renderFrame();
  const p = { program: {}, isReady() { polls++; return true; }, getUniforms() { reads++; } };
  renderer.info.programs.push(p);
  assert.equal(zh.programReady(p), false);
  assert.equal(zh.programReady(p), false);
  zh.renderFrame();
  assert.equal(polls, 0);
  busy = false;
  zh.beginFrame();
  assert.equal(zh.programReady(p), true);
  assert.equal(zh.programReady(p), true);
  assert.equal(polls, 1);
  assert.equal(reads, 1);
  assert.equal(zh.linkStatus(p.program), true);
  assert.equal(zh.linkStatus({}), undefined, 'a replacement program needs its own check');
  assert.equal(links, 1);
  const retired = { program: {}, isReady() { assert.fail('retired batch'); }, getUniforms() {} };
  assert.equal(zh.programReady(retired), false);
  retired.program = null;
  zh.renderFrame();
  zh.beginFrame();
  assert.equal(zh.programReady(retired), true);
  zh.dispose();
});

await test('a landmark and its first draw share preparation after submission', async () => {
  let busy = true, polls = 0, reads = 0;
  const gl = { UNSIGNALED: 1, fenceSync: () => ({}), getSyncParameter: () => Number(busy), deleteSync() {} };
  const { renderer, scene, zh } = rig({ gl });
  renderer.isWebGLRenderer = true;
  zh.renderFrame();
  const p = { program: {}, isReady() { polls++; return true; }, getUniforms() { reads++; } };
  renderer.info.programs.push(p);
  let alternatePolls = 0;
  const alternate = { program: {}, isReady() { alternatePolls++; return true; } };
  renderer.properties.get = () => ({ currentProgram: renderer.shadowMap.enabled ? p : alternate });
  renderer.compile = () => [{}];
  zh.renderFrame(); // the GPU still has the previous frame
  const waiting = warmObj(new THREE.Group());
  renderer.list = [['scene', { name: 'new', p }]];
  zh.renderFrame();
  await new Promise(resolve => setTimeout(resolve, 24));
  assert.equal(polls, 0);
  assert.equal(reads, 0);
  busy = false;
  zh.beginFrame();
  assert.equal(reads, 1);
  zh.renderFrame();
  await waiting;
  assert.equal(polls, 1);
  assert.equal(alternatePolls, 0, 'the inactive variant compiles without blocking the landmark');
  const mesh = new THREE.Mesh(), state = {};
  renderer.properties.get = () => state;
  renderer.compile = () => { state.currentProgram = p; return [mesh.material]; };
  scene.add(mesh);
  skew += 20; zh.beginFrame();
  assert.equal(mesh.visible, true);
  assert.equal(polls, 1, 'adding a prepared landmark does not query readiness again');
  assert.equal(zh.info.skips, 0);
  zh.dispose();
});

for (const newer of [1, 2]) await test(`a fence missing ${newer} newer frame(s) cannot start a background read`, () => {
  let busy = true, reads = 0, polls = 0;
  const gl = { UNSIGNALED: 1, fenceSync: () => ({}), getSyncParameter: () => Number(busy), deleteSync() {} };
  const { renderer, zh } = rig({ gl });
  zh.renderFrame();
  renderer.info.programs.push({ program: {}, isReady() { polls++; return true; }, getUniforms() { reads++; } });
  for (let i = 0; i < newer; i++) zh.renderFrame();
  busy = false;
  zh.renderFrame();
  assert.equal(polls, 0, 'work behind the old fence is still in flight');
  zh.renderFrame();
  assert.equal(reads, 1, 'use the next fresh fence for background work');
  zh.dispose();
});

await test('a stale signal does not delay a background program needed by the current draw', () => {
  let busy = true, polls = 0;
  const gl = { UNSIGNALED: 1, fenceSync: () => ({}), getSyncParameter: () => Number(busy), deleteSync() {} };
  const { renderer, zh, log } = rig({ gl });
  zh.renderFrame();
  const p = { program: {}, isReady() { polls++; return true; }, getUniforms() {} };
  renderer.info.programs.push(p);
  zh.renderFrame();
  busy = false;
  zh.beginFrame();
  assert.equal(polls, 0, 'no speculative read');
  renderer.list = [['scene', { name: 'facade', p }]];
  zh.renderFrame();
  assert.deepEqual(log.drawn, ['facade']);
  assert.equal(polls, 1);
  zh.dispose();
});

await test('a first appearance after an old GPU signal reads uniforms before a later draw', () => {
  let busy = true, reads = 0, polls = 0;
  const gl = { UNSIGNALED: 1, fenceSync: () => ({}), getSyncParameter: () => Number(busy), deleteSync() {} };
  const { renderer, zh, log } = rig({ gl });
  zh.renderFrame();
  zh.renderFrame();
  zh.renderFrame();
  const fresh = { program: {}, isReady() { polls++; return true; }, getUniforms() { reads++; } };
  renderer.list = [['scene', { name: 'tree', fresh }]];
  busy = false;
  zh.renderFrame();
  assert.equal(polls, 0, 'no program query mid-draw');
  assert.equal(reads, 0);
  assert.equal(zh.info.skips, 1);
  zh.beginFrame();
  assert.equal(polls, 1);
  assert.equal(reads, 1);
  zh.renderFrame();
  assert.deepEqual(log.drawn, ['tree']);
  zh.dispose();
});

await test('even a clear previous fence cannot cover a new program linked during this draw', () => {
  const gl = { UNSIGNALED: 1, fenceSync: () => ({}), getSyncParameter: () => 0, deleteSync() {} };
  const { renderer, zh, log } = rig({ gl });
  zh.renderFrame();
  let polls = 0, reads = 0;
  const fresh = { program: {}, isReady() { polls++; return true; }, getUniforms() { reads++; } };
  renderer.list = [['scene', { name: 'new-window', fresh }]];
  zh.renderFrame();
  assert.deepEqual([polls, reads], [0, 0]);
  zh.beginFrame();
  assert.deepEqual([polls, reads], [1, 1]);
  zh.renderFrame();
  assert.deepEqual(log.drawn, ['new-window']);
  zh.dispose();
});

await test('a new reflection program waits until a later frame before checking uniforms', () => {
  const { renderer, scene, camera, zh } = rig({ gl: { fenceSync() {} } });
  let polls = 0, reads = 0;
  const p = { program: {}, isReady() { polls++; return true; }, getUniforms() { reads++; } };
  zh.renderFrame();
  renderer.list = [['scene', { name: 'pane', fresh: p }]];
  const draw = () => renderer.render(scene, camera);
  assert.equal(zh.partial(draw), 1);
  assert.equal(polls, 0);
  assert.equal(reads, 0);
  renderer.list = [];
  zh.renderFrame();
  assert.equal(polls, 1);
  assert.equal(reads, 1);
  zh.dispose();
});

await test('a clear frame fence admits one pending read before the next draw', () => {
  let busy = true, uniforms = 0;
  const gl = { UNSIGNALED: 1, fenceSync: () => ({}), getSyncParameter: () => Number(busy), deleteSync() {} };
  const { renderer, zh } = rig({ gl });
  const p = { program: {}, isReady: () => true, getUniforms() { uniforms++; } };
  zh.renderFrame();
  renderer.info.programs.push(p);
  renderer.list = [['scene', { name: 'new', p }]];
  zh.renderFrame();
  assert.equal(uniforms, 0);
  busy = false;
  renderer.list = [];
  zh.beginFrame();
  assert.equal(uniforms, 1);
  zh.renderFrame(); zh.renderFrame();
  assert.equal(uniforms, 1);
  zh.dispose();
});
await test('준비된 물체는 그리고 덜 된 물체만 건너뛴 뒤, 끝나면 그린다', () => {
  const { renderer, log, zh } = rig(), a = { name: 'a', ready: 1 }, b = { name: 'b' };
  renderer.list = [['scene', a], ['scene', b], [null, b]]; // null: 그림자
  zh.renderFrame();
  assert.deepEqual(log.drawn, ['a']); assert.equal(log.blocked, 0); assert.equal(zh.info.skips, 2);
  b.ready = 1; skew += 20; log.drawn.length = 0; zh.renderFrame(); // a "not yet" is believed for 16 ms
  assert.deepEqual(log.drawn, ['a', 'b', 'b']); assert.equal(zh.info.skips, 0); zh.dispose();
});
await test('새 몸은 모든 부분이 본 화면에 실제로 그려진 뒤에만 다 그려졌다고 답한다', () => {
  const { scene, renderer, zh } = rig(), body = new THREE.Group(), part = name => { const m = new THREE.Mesh(undefined, Object.assign(new THREE.MeshBasicMaterial(), { name, ready: 1 })); m.material.obj = m; body.add(m); return m; };
  const skin = part('skin'), hair = part('hair'), hat = part('hat'); hat.visible = false; hair.material.ready = 0; scene.add(body);
  renderer.list = [['scene', skin.material], ['scene', hair.material]];
  assert.equal(zh.drawnOnce(body), false); zh.renderFrame(); assert.equal(zh.drawnOnce(body), false, 'the hair is still missing');
  hair.material.ready = 1; skew += 20; zh.renderFrame(); assert.equal(zh.drawnOnce(body), true, 'a hidden part does not count');
  hair.material = new THREE.MeshBasicMaterial(); assert.equal(zh.drawnOnce(body), false, 'another material counts anew'); zh.dispose();
  const plain = rig({ ext: false }); assert.equal(plain.zh.drawnOnce(body), true, 'nothing is skipped here, so nobody waits'); plain.zh.dispose();
});
await test('숨은 물체의 셰이더는 시작 뒤 조금씩, 재질마다 한 번 미리 건다', () => {
  const { scene, camera, renderer, zh } = rig(), took = [];
  let most = 0;
  renderer.compile = o => { if (o.isObject3D) return []; let k = 0; o.traverse(c => { took.push(c.name); k++; skew += 1.5; }); most = Math.max(most, k); return []; };
  const mat = new THREE.MeshBasicMaterial(), mk = (name, m = new THREE.MeshBasicMaterial()) => Object.assign(new THREE.Mesh(undefined, m), { name });
  const night = new THREE.Group(); night.visible = false; night.add(mk('lamp a', mat), mk('lamp b', mat), mk('pool'));
  scene.add(mk('house'), night); zh.beginFrame();
  for (let i = 0; i < 299; i++) zh.updateLabels([], camera);
  assert.deepEqual(took, []);
  const late = mk('late'); late.visible = false; scene.add(late); skew += 10; zh.beginFrame(); zh.warmHidden(late);
  for (let i = 0; i < 100; i++) zh.updateLabels([], camera);
  assert.deepEqual(took, ['lamp a', 'pool', 'late', 'late']); assert.equal(most, 2, 'two at a time when each takes 1.5 ms');
  assert.equal(night.visible, false); assert.equal(late.visible, false);
  zh.dispose();
});
await test('자주 숨은 물체를 더해도 대기열은 첫 물체 뒤 90 프레임에 비워진다', () => {
  const { scene, camera, renderer, zh } = rig(), took = [];
  renderer.compile = o => { if (o.isObject3D) return []; o.traverse(c => took.push(c.name)); return []; };
  const mk = name => Object.assign(new THREE.Mesh(undefined, new THREE.MeshBasicMaterial()), { name, visible: false });
  for (let i = 0; i < 300; i++) zh.updateLabels([], camera);
  took.length = 0;
  const pool = mk('pool'); scene.add(pool); zh.warmHidden(pool); skew += 10; zh.beginFrame();
  for (let i = 0; i < 200; i++) { if (i % 10 === 5) { const w = mk('wheel'); scene.add(w); zh.warmHidden(w); } skew += 10; zh.beginFrame(); zh.updateLabels([], camera); }
  assert.ok(took.includes('pool'), 'a caller adding every 10 frames (car wheels) no longer holds the street lamp pools back');
  zh.dispose();
});
await test('새 셰이더는 한 프레임에 셋까지만 쓰고, 앞 화면이 아직 그려지는 중이면 다음으로 미룬다', () => {
  const syncs = [], gl = { SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, UNSIGNALED: 3, isContextLost: () => false,
    fenceSync() { const s = { v: 3 }; syncs.push(s); return s; }, getSyncParameter: s => s.v, deleteSync(s) { s.gone = 1; } };
  const { renderer, log, zh } = rig({ gl }), all = [...'abcdefgh'].map(name => ({ name, ready: 1 }));
  renderer.list = all.map(m => ['scene', m]);
  const frame = () => { log.drawn.length = 0; zh.renderFrame(); return log.drawn.join(''); };
  assert.equal(frame(), 'abc'); assert.equal(syncs.length, 1);
  assert.equal(frame(), 'abc', 'the card is still busy'); assert.equal(syncs.length, 1, 'one fence at a time');
  syncs[0].v = 4; assert.equal(frame(), 'abcdef'); assert.ok(syncs[0].gone); assert.equal(syncs.length, 2);
  assert.equal(frame(), 'abcdef'); skew += 1100;
  assert.equal(frame(), 'abcdefgh', 'a fence that never answers holds nothing back for more than a second');
  assert.equal(log.blocked, 0); zh.dispose();
});
await test('한 번만 그리는 그림은 건너뛰지 않는다', () => {
  const { renderer, scene, camera, log, zh } = rig();
  renderer.list = [['scene', { name: 'photo' }]]; renderer.render(scene, camera);
  assert.deepEqual(log.drawn, ['photo']); assert.equal(log.blocked, 1); zh.dispose();
});
await test('본 화면 도중에 끼어든 다른 장면도 건너뛰지 않는다', () => {
  const { renderer, log, zh } = rig();
  renderer.list = [[new THREE.Scene(), { name: 'other' }]]; zh.renderFrame();
  assert.deepEqual(log.drawn, ['other']); zh.dispose();
});
await test('오래 걸리는 셰이더는 계속 건너뛰고, 2분이 지나도 안 끝나면 원래처럼 기다려서 그린다', () => {
  const { renderer, log, zh } = rig();
  renderer.list = [['scene', { name: 'slow' }]]; zh.renderFrame(); assert.equal(log.drawn.length, 0);
  for (const t of [4100, 31000, 119000]) { skew = t; zh.renderFrame(); assert.equal(log.drawn.length, 0, `${t} ms`); }
  assert.equal(log.blocked, 0); skew = 120100; zh.renderFrame(); assert.deepEqual(log.drawn, ['slow']); zh.dispose();
});
await test('셰이더가 하나씩 끝나고 있는 동안에도 덜 된 셰이더는 건너뛴다', () => {
  const { renderer, log, zh } = rig(), slow = { name: 'slow' };
  renderer.list = [['scene', slow]]; zh.renderFrame();
  for (let i = 1; i <= 7; i++) { skew = i * 3900; renderer.list = [['scene', { name: 'n' + i, ready: 1 }], ['scene', slow]]; zh.renderFrame(); }
  assert.equal(log.blocked, 0); assert.ok(!log.drawn.includes('slow'));
  slow.ready = 1; skew += 250; zh.renderFrame(); assert.ok(log.drawn.includes('slow')); assert.equal(log.blocked, 0); zh.dispose();
});
await test('끝난 셰이더도 처음 쓰는 일은 한 프레임에 조금씩 한다', () => {
  const { renderer, log, zh } = rig(), mats = Array.from({ length: 6 }, (_, i) => ({ name: 'm' + i, ready: 1 }));
  renderer.list = mats.map(m => ['scene', m]);
  const p0 = renderer.info.programs.push;
  assert.ok(p0 !== Array.prototype.push, 'hooked');
  // 처음 쓸 때마다 GPU 프로세스를 3 ms 기다리는 기기
  const slow = o => { const g = Object.getOwnPropertyDescriptor(o, 'ready'); Object.defineProperty(o, 'ready', { get() { skew += 1.5; return g.value; } }); }; mats.forEach(slow);
  zh.renderFrame(); const first = log.drawn.length;
  assert.ok(first >= 1 && first < 6, 'first frame drew ' + first);
  for (let i = 0; i < 6 && new Set(log.drawn).size < 6; i++) zh.renderFrame();
  assert.equal(new Set(log.drawn).size, 6); assert.equal(log.blocked, 0); zh.dispose();
});
await test('같은 장면을 따로 찍는 그림(유리 반사)은 덜 된 물체를 빼고 그 수를 알린다', () => {
  const { renderer, scene, camera, log, zh } = rig(), late = { name: 'late' };
  renderer.list = [['scene', { name: 'a', ready: 1 }], ['scene', late]];
  assert.equal(zh.partial(() => renderer.render(scene, camera)), 1);
  assert.deepEqual(log.drawn, ['a']); assert.equal(log.blocked, 0);
  late.ready = 1; skew += 20; assert.equal(zh.partial(() => renderer.render(scene, camera)), 0); zh.dispose();
});
await test('이미 보이는 물체라도 그림자는 기다리지 않는다', () => {
  const { renderer, log, zh } = rig(), a = { name: 'a', ready: 1 };
  renderer.list = [[null, a]]; zh.renderFrame(); a.ready = 0; a.p = null; log.drawn.length = 0;
  zh.renderFrame(); assert.deepEqual(log.drawn, []); assert.equal(log.blocked, 0); zh.dispose();
});
await test('진짜 오류는 감추지 않고, 그 뒤로는 원래 방식으로 돌아간다', () => {
  const { renderer, log, zh, draw0 } = rig(), bad = { name: 'bad', boom: 1 };
  renderer.list = [['scene', bad]]; assert.throws(() => zh.renderFrame(), /boom/);
  assert.equal(zh.info.skipping, false); assert.equal(renderer.renderBufferDirect, draw0);
  renderer.list = [['scene', { name: 'next' }]]; zh.renderFrame(); assert.deepEqual(log.drawn, ['next']); zh.dispose();
});
await test('한 번 보인 물체는 셰이더를 다시 만들 때도 사라지지 않는다', () => {
  const { renderer, log, zh } = rig(), a = { name: 'a', ready: 1 }, late = { name: 'late' };
  renderer.list = [['scene', a]]; zh.renderFrame();
  a.ready = 0; a.p = null; renderer.list.push(['scene', late]); log.drawn.length = 0; zh.renderFrame(); // 조명이 늘어 새 프로그램이 필요해짐
  assert.deepEqual(log.drawn, ['a']); assert.equal(log.blocked, 1); assert.equal(zh.info.skips, 1, '처음 나오는 물체만 건너뛴다'); zh.dispose();
});
await test('컨텍스트가 복구되어 프로그램 목록이 새로 생겨도 이어서 동작한다', () => {
  const { renderer, log, zh } = rig(), a = { name: 'a' };
  renderer.list = [['scene', a]]; zh.renderFrame(); renderer.info.programs = []; a.p = null;
  zh.renderFrame(); assert.equal(zh.info.skips, 1); assert.equal(log.blocked, 0); zh.dispose();
});
await test('컨텍스트가 복구된 뒤에도 차량을 두 번 그리지 않는다', () => {
  const { scene, camera, log } = rig(), P = {}, plain = { name: 'plain' }, mat = { name: 'car', plain };
  const gl = { ANY_SAMPLES_PASSED: 1, QUERY_RESULT: 2, QUERY_RESULT_AVAILABLE: 3, now: 0, createQuery: () => ({ of: gl.now }), deleteQuery() {}, beginQuery() {}, endQuery() {}, getQueryParameter: q => q.of === gl.now };
  const table = () => { const t = new Map(); return { get: m => { if (!t.has(m)) t.set(m, m === mat ? { currentProgram: { isReady: () => true } } : {}); return t.get(m); } }; };
  const renderer = Object.assign(P, { getContext: () => gl, info: { programs: [] }, properties: table(), extensions: { has: () => true }, compile: () => [],
    renderBufferDirect(c, s, g, m) { log.drawn.push(m.name); }, render(s, c) { this.renderBufferDirect(c, scene, null, mat, { visible: true, count: 1 }); } });
  const zh = createZeroHitch({ renderer, scene, camera }), frame = () => { log.drawn.length = 0; zh.renderFrame(); return log.drawn.join(); };
  assert.equal(frame(), 'plain,car'); assert.equal(frame(), 'car');
  assert.equal(frame(), 'car');
  frame(); gl.now++; renderer.properties = table(); // 확인이 끝나기 전에 잃어도 옛 질의를 기다리지 않는다
  assert.equal(frame(), 'plain,car'); gl.now++; renderer.properties = table();
  assert.equal(frame(), 'plain,car'); assert.equal(frame(), 'car'); assert.equal(frame(), 'car'); zh.dispose();
});
await test('병렬 컴파일을 모르는 브라우저에서는 아무것도 바꾸지 않는다', () => {
  const { renderer, log, zh, draw0 } = rig({ ext: false });
  assert.equal(renderer.renderBufferDirect, draw0);
  renderer.list = [['scene', { name: 'a' }]]; zh.renderFrame(); assert.deepEqual(log.drawn, ['a']); zh.dispose();
});
await test('로딩 화면은 빠진 물체가 없을 때 걷히고, 끝내 안 끝나도 제한 시간에 걷힌다', async () => {
  const { renderer, zh } = rig(), a = { name: 'a' }; renderer.list = [['scene', a]];
  let open = 0; const t = setInterval(() => zh.renderFrame(), 5), w = zh.whenWhole(3000).then(() => { open = 1; });
  await new Promise(r => setTimeout(r, 120)); assert.equal(open, 0, '덜 된 동안에는 열지 않는다');
  a.ready = 1; await w; assert.equal(open, 1); clearInterval(t);
  const t0 = realNow(); await zh.whenWhole(80); assert.ok(realNow() - t0 < 1000, '프레임이 없어도 제한 시간에 열린다'); zh.dispose();
});
await test('dispose는 렌더러를 원래대로 돌려놓는다', () => {
  const { renderer, zh, draw0 } = rig(); zh.dispose();
  assert.equal(renderer.renderBufferDirect, draw0); assert.ok(!Object.hasOwn(renderer.info.programs, 'push'));
});
// 차량: 셰이더가 늦거나 기기에서 조용히 실패해도 단순한 재질로는 꼭 보인다
const vehicle = mk => {
  const r = rig(), log = r.log, real = r.draw0; r.zh.dispose();
  const gl = { ANY_SAMPLES_PASSED: 1, QUERY_RESULT_AVAILABLE: 2, QUERY_RESULT: 3, createQuery: () => ({ n: 0 }), deleteQuery() {}, beginQuery(_, q) { q.n = 0; this.q = q; }, endQuery() { this.q = null; }, getQueryParameter: (q, k) => k === 2 || q.n > 0 };
  r.renderer.getContext = () => gl; r.renderer.properties.get = m => ({ currentProgram: m.p });
  r.renderer.renderBufferDirect = function (...a) { const n = log.drawn.length; real.apply(this, a); if (log.drawn.length > n && gl.q && !a[3].broken && !a[4].hidden) gl.q.n = 1; };
  r.zh = createZeroHitch({ renderer: r.renderer, scene: r.scene, camera: r.camera });
  const car = { name: 'car', plain: { name: 'plain', ready: 1 }, obj: { name: 'taxi', visible: true, count: 1 }, ...mk }; r.renderer.list = [['scene', car]];
  return { ...r, car, gl, frame: () => { log.drawn.length = 0; r.zh.renderFrame(); return log.drawn.join(); } };
};
await test('차량 셰이더가 끝내 준비되지 않으면 4초 뒤에도 멈추지 않고 단순한 재질로 그린다', () => {
  const t = vehicle(); assert.equal(t.frame(), 'plain'); skew = 9000; assert.equal(t.frame(), 'plain'); assert.equal(t.log.blocked, 0); assert.equal(t.zh.info.skips, 0);
  t.car.ready = 1; skew += 250; t.frame(); t.frame(); assert.equal(t.frame(), 'car'); t.zh.dispose();
});
await test('준비됐다는데 아무것도 그리지 못하는 차량 셰이더는 단순한 재질로 바꾼다', () => {
  const warn = console.warn; console.warn = () => {};
  const t = vehicle({ ready: 1, broken: 1 }); t.frame(); for (let i = 1; i < 6; i++) assert.match(t.frame(), /plain/, `frame ${i}`);
  assert.equal(t.frame(), 'plain'); console.warn = warn; t.zh.dispose();
});
await test('가려져 둘 다 안 보인 차로는 실패를 판정하지 않는다', () => {
  const t = vehicle({ ready: 1 }); t.car.obj.hidden = true; for (let i = 0; i < 9; i++) t.frame();
  t.car.obj.hidden = false; t.frame(); t.frame(); assert.equal(t.frame(), 'car'); t.zh.dispose();
});

await test('가려진 동안 뗐다 다시 붙인 물체(프로필 사진을 찍은 몸)도 셰이더가 끝나면 보인다', async () => {
  const { scene, renderer, zh } = rig(), mat = new THREE.MeshBasicMaterial(), state = { currentProgram: null }; let ready = false;
  renderer.properties.get = m => (m === mat ? state : {});
  renderer.compile = () => { state.currentProgram ||= { isReady: () => ready }; return [mat]; };
  const body = new THREE.Mesh(new THREE.BufferGeometry(), mat), host = new THREE.Group(); scene.add(host); host.add(body);
  assert.equal(body.visible, false); state.currentProgram = null; // 사진 장면은 조명이 달라 셰이더를 또 만든다
  new THREE.Scene().add(body); host.add(body); ready = true;
  await new Promise(r => setTimeout(r, 400)); assert.equal(body.visible, true); assert.equal(Object.getOwnPropertyDescriptor(body, 'visible').get, undefined); zh.dispose();
});

await test('새 물체는 셰이더가 4초 넘게 걸려도 다 될 때까지 가려 둔다', async () => {
  const { scene, renderer, zh } = rig(), mat = new THREE.MeshBasicMaterial(), state = { currentProgram: null }; let ready = false;
  renderer.properties.get = m => (m === mat ? state : {});
  renderer.compile = () => { state.currentProgram ||= { isReady: () => ready }; return [mat]; };
  const body = new THREE.Mesh(new THREE.BufferGeometry(), mat); scene.add(body);
  skew = 5000; await new Promise(r => setTimeout(r, 40)); assert.equal(body.visible, false);
  ready = true; await new Promise(r => setTimeout(r, 400)); assert.equal(body.visible, true); zh.dispose();
});

await test('cutaway warming follows the world target, shares programs and leaves live materials intact', () => {
  const { scene, camera, renderer, zh } = rig();
  const material = name => {
    const m = new THREE.MeshStandardMaterial({ name, side: THREE.DoubleSide, opacity: .91 });
    m.ready = true;
    m.obj = new THREE.Mesh(undefined, m);
    m.obj.parent = scene;
    return m;
  };
  const a = material('wall'), b = material('same program'), c = material('skyline'), d = material('removed');
  registerCutaway([a, b, d]);
  registerCutaway([c], .25);
  let target = null, interrupted = false;
  const programs = new Map([a, b, c, d].map(m => [m, { program: {} }]));
  programs.set(b, programs.get(a));
  const calls = [];
  renderer.isWebGLRenderer = true;
  renderer.getRenderTarget = () => target;
  renderer.properties.get = m => ({ currentProgram: programs.get(m) });
  renderer.compile = (slice, cam, world) => {
    slice.traverse(o => {
      const m = o.material;
      calls.push([m.name, m.transparent, m.depthWrite, m.opacity, target, cam === camera, world === scene]);
      if (interrupted) { m.side = THREE.BackSide; throw Error('link interrupted'); }
    });
  };
  renderer.list = [a, b, c, d].map(m => ['scene', m]);
  const frames = n => { for (let i = 0; i < n; i++) zh.renderFrame(); };
  frames(93);
  assert.equal(calls.length, 0);
  d.obj.parent = null;
  frames(1);
  assert.deepEqual(calls, [['wall', true, false, .34, null, true, true]]);
  frames(2);
  assert.equal(calls.length, 1);
  frames(10);
  assert.deepEqual(calls[1], ['skyline', true, false, .25, null, true, true]);
  assert.equal(calls.length, 2);
  target = { texture: { colorSpace: '' } };
  frames(12);
  assert.deepEqual(calls.slice(2).map(v => [v[0], v[4]]), [['wall', target], ['skyline', target]]);
  target = { texture: { colorSpace: 'srgb' } };
  const warn = console.warn;
  let errors = 0;
  interrupted = true;
  try { console.warn = () => errors++; frames(12); } finally { console.warn = warn; }
  assert.equal(errors, 2);
  for (const m of [a, b, c, d]) {
    assert.deepEqual([m.transparent, m.depthWrite, m.opacity, m.side], [false, true, .91, THREE.DoubleSide]);
  }
  zh.dispose();
});

// Every shader ordered costs the driver seconds on Windows. These four rules keep it from building what no picture shows.
const stage = () => {
  const r = rig(), made = [], programs = new Map();
  r.renderer.properties.get = m => ({ currentProgram: programs.get(m) });
  r.renderer.compile = root => { const ms = new Set(); root.traverse(o => { if (!o.material) return; made.push(o.name + (o.instanceColor ? ' coloured' : '')); ms.add(o.material); if (!programs.has(o.material)) { const p = { program: {}, asked: 0, ready: false, isReady() { this.asked++; return this.ready; }, getUniforms: () => ({}) }; programs.set(o.material, p); r.renderer.info.programs.push(p); } }); return ms; };
  const mesh = (name, m = new THREE.MeshBasicMaterial()) => Object.assign(new THREE.Mesh(new THREE.BufferGeometry(), m), { name });
  return { ...r, made, programs, mesh, frame: (ms = 17) => { skew += ms; r.zh.renderFrame(); r.zh.updateLabels([], r.camera); } };
};
await test('a mesh without layers orders no shader, on arrival, before the start and in the later sweep', () => {
  const { scene, zh, made, mesh, frame } = stage(), tile = new THREE.Group(), road = mesh('road stand-in'), sign = mesh('sign');
  road.layers.mask = 0; tile.add(road, sign); scene.add(tile);
  assert.equal(tile.visible, false, 'hidden until its shader is there');
  frame(); assert.deepEqual(made, ['sign']);
  const alone = mesh('shop stand-in'); alone.layers.mask = 0; scene.add(alone);
  assert.equal(alone.visible, true, 'nothing to wait for');
  made.length = 0; zh.prewarmShaders(); assert.ok(made.includes('sign') && !made.some(n => /stand-in/.test(n)));
  made.length = 0; const dark = mesh('night stand-in'); dark.layers.mask = 0; dark.visible = false; scene.add(dark); zh.warmHidden(dark);
  for (let i = 0; i < 400; i++) frame(); assert.ok(!made.some(n => /stand-in/.test(n))); zh.dispose();
});
await test('a thing finished right after it was added gets one shader, the one of the finished thing', () => {
  const { scene, zh, made, frame, programs } = stage(), cars = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 2); cars.name = 'cars';
  scene.add(cars); assert.deepEqual(made, []); cars.setColorAt(0, new THREE.Color());
  frame(); assert.deepEqual(made, ['cars coloured']);
  assert.equal(programs.get(cars.material).asked, 0, 'no question in the same breath as the order');
  const gone = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); scene.add(gone); scene.remove(gone); frame(); assert.equal(made.length, 1, 'taken away again: no order'); assert.equal(gone.visible, true);
  programs.get(cars.material).ready = true; for (let i = 0; i < 4; i++) frame(); assert.equal(cars.visible, true); zh.dispose();
});
await test('unfinished shaders are asked about seldom, however many things wait for them', () => {
  const { scene, zh, mesh, frame, programs } = stage(), all = Array.from({ length: 40 }, (_, i) => mesh('m' + i)); for (const m of all) scene.add(m, mesh('again', m.material));
  for (let i = 0; i < 60; i++) frame(); // one second
  const asked = [...programs.values()].reduce((n, p) => n + p.asked, 0); assert.equal(programs.size, 40);
  assert.ok(asked <= 122, `${asked} questions`); assert.ok(asked >= 40, 'every shader is still asked about');
  for (const p of programs.values()) p.ready = true; for (let i = 0; i < 45; i++) frame(); assert.ok(all.every(m => m.visible)); zh.dispose();
});
await test('what may be needed later waits for what the picture needs now, but not for ever', () => {
  const { scene, zh, made, mesh, frame, programs } = stage(), house = mesh('house'), pool = mesh('pool'); scene.add(house); pool.visible = false;
  for (let i = 0; i < 310; i++) frame(); scene.add(pool); zh.warmHidden(pool); [...zh.prewarmSteps([new THREE.MeshBasicMaterial({ name: 'landmark' })])];
  for (let i = 0; i < 200; i++) frame(); assert.deepEqual(made, ['house']);
  programs.get(house.material).ready = true; for (let i = 0; i < 120; i++) frame(); assert.deepEqual(made, ['house', 'pool', '']);
  const slow = mesh('slow'), lamp = mesh('lamp'); lamp.visible = false; scene.add(slow, lamp); zh.warmHidden(lamp);
  for (let i = 0; i < 200; i++) frame(); assert.equal(made.at(-1), 'slow'); for (let i = 0; i < 200; i++) frame(700); assert.equal(made.at(-1), 'lamp'); zh.dispose();
});

await test('behind the loading screen nothing waits for a shader that is made again, and afterwards nothing seen vanishes', () => {
  const { renderer, log, zh } = rig(), a = { name: 'a', ready: 1 }, again = () => { a.ready = 0; a.p = null; };
  renderer.list = [['scene', a]]; zh.cover(true); zh.renderFrame(); assert.deepEqual(log.drawn, ['a']);
  again(); log.drawn.length = 0; zh.renderFrame(); assert.deepEqual([log.drawn.length, log.blocked, zh.info.skips], [0, 0, 1]);
  zh.cover(false); skew += 20; zh.renderFrame(); assert.equal(log.blocked, 0, 'not in the picture yet, so it may still come later');
  a.ready = 1; skew += 250; zh.renderFrame(); zh.renderFrame(); assert.ok(log.drawn.includes('a')); assert.equal(log.blocked, 0);
  again(); log.drawn.length = 0; zh.renderFrame(); assert.deepEqual(log.drawn, ['a'], 'in the open what was seen stays'); assert.equal(log.blocked, 1); zh.dispose();
});

await test('a refinement of something already drawn is not counted as missing', () => {
  const { renderer, log, zh } = rig(), relief = { name: 'relief', userData: { extra: true } }, road = { name: 'road' };
  renderer.list = [['scene', relief], ['scene', road]]; zh.renderFrame(); assert.equal(zh.info.skips, 1, 'the road'); assert.equal(log.blocked, 0);
  road.ready = 1; skew += 20; zh.renderFrame(); assert.equal(zh.info.skips, 0); assert.deepEqual(log.drawn, ['road']);
  relief.ready = 1; skew += 250; zh.renderFrame(); zh.renderFrame(); assert.ok(log.drawn.includes('relief')); zh.dispose();
});

await test('a shader at the end of a long row is not waited for on the spot, however old it is', () => {
  const { renderer, log, zh } = rig(), late = { name: 'late' }, others = Array.from({ length: 6 }, (_, i) => ({ name: 'other' + i }));
  renderer.list = [['scene', late], ...others.map(o => ['scene', o])]; zh.renderFrame();
  for (const o of others) { skew += 50000; o.ready = 1; for (let i = 0; i < 4; i++) { skew += 260; zh.renderFrame(); } } // five minutes
  assert.equal(log.blocked, 0); assert.ok(!log.drawn.includes('late')); assert.ok(others.every(o => log.drawn.includes(o.name)));
  skew += 121000; zh.renderFrame(); assert.equal(log.blocked, 1, 'a driver that finishes nothing any more is not trusted for ever'); zh.dispose();
});

// 본 루프가 이 경로로 그리고, three가 이 방식이 기대는 구조를 그대로 갖고 있는지
const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8');
assert.match(read('src/main.js'), /zeroHitch\.renderFrame\(\)/); assert.match(read('src/main.js'), /await zeroHitch\.whenWhole\(\)/);
assert.match(read('src/main.js'), /zeroHitch\.cover\(true\);\s*requestAnimationFrame\(loop\)/); assert.match(read('src/main.js'), /const enter = \(\) => \{\s*frameWork\.cover\(0\); zeroHitch\.cover\(false\);/);
assert.match(read('node_modules/three/src/renderers/webgl/WebGLPrograms.js'), /programs\.push\(\s*program\s*\)/);
assert.match(read('node_modules/three/src/renderers/WebGLRenderer.js'), /_this\.renderBufferDirect\(/);
assert.match(read('node_modules/three/src/renderers/webgl/WebGLShadowMap.js'), /renderer\.renderBufferDirect\(/);
for (const f of ['src/zero-hitch.js', 'tests/zero-hitch-skip.mjs']) assert.ok(!/[\u00b7\u2013\u2014]/.test(read(f)), f);
console.log(`zero-hitch-skip: ${n} passed`);
