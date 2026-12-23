// 탈것에 탄 사람(public/carjack/occupants.js, public/online/crew.js): 모든 탈것에 자리가 있고, 머리가 천장 아래에 있고,
// 유리가 비치며, 내리면 차와 사람이 원래대로 돌아온다. 진짜 차 모형과 진짜 아바타로 잰다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeGeo, getSh, lruG } from '../src/streamer.js';
import { CABIN, cabinOf, guestSeat, sitIn, carve, plates, createPanes } from '../public/carjack/occupants.js';
import { createCrew } from '../public/online/crew.js';

const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
const el = () => ({ style: {}, classList: { add() {}, toggle() {} }, children: [], querySelector: el, appendChild() {}, remove() {}, addEventListener() {}, getContext: () => new Proxy({ measureText: () => ({ width: 60 }), getTransform: () => ({ e: 0 }) }, { get: (o, k) => o[k] || (() => {}) }) });
globalThis.addEventListener = () => {};
globalThis.document = { getElementById: el, body: el(), head: el(), createElement: el, addEventListener() {}, baseURI: 'http://x/' };
globalThis.fetch = async p => new Response(read(String(p).replace(/^(https?:\/\/[^/]+)?\/?/, '')));
const { setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
const Models = await import('../src/fleet/models.js');
const world = JSON.parse(read('data/world-static.json'));
setFleetSpecs(world.fleetSpecs); await loadFleetPack('models/fleet-pack.fmb');
const specs = Models.specs;

// 아바타
class Loader extends GLTFLoader { async loadAsync(p) { const b = read(p); return this.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); } }
globalThis.__koopLib = { THREE, GLTFLoader: Loader, lruG, getSh, makeGeo, ldJ: () => null, mkEl: el };
const AV = await import('../public/avatar/avatar.js');
await AV.loadAvatarMeta(); AV.setAvatarUi(world.avatarUi);
const mgr = AV.createAvatarManager({ st: {}, skins: { casual: new THREE.Group() } });
assert.ok(await mgr.ensureReady());
const person = async profile => { const d = await mgr.makeDouble(profile); assert.ok(d); return d; };
const tall = await person({ preset: 'hoodie', ht: 1 });

// 1. 지붕이 있는 모든 탈것에 자리가 있다 (두 바퀴는 안장 자세가 따로 있다)
const ids = Object.keys(specs).filter(id => specs[id].kind !== 'moto');
for (const id of ids) assert.ok(CABIN[id], `${id}: 좌석표에 없으면 밖에서 탄 사람이 안 보인다`);

// 2. 머리는 천장 아래에, 손은 운전대에
const scene = new THREE.Scene(), P = new THREE.Vector3();
let seated = 0;
for (const id of ids) {
  const model = Models.create(id); if (!model) continue;
  scene.add(model);
  const cabin = cabinOf(id, model, specs[id]); assert.ok(cabin, id);
  for (const [i, drives] of [[0, true], [guestSeat(cabin), false]]) {
    if (i < 0) continue;
    const n = { o: tall.obj, d: tall }; scene.add(tall.obj);
    assert.ok(sitIn(THREE, n, model, cabin, i, drives, .016), `${id} 자리 ${i}`);
    scene.updateMatrixWorld(true);
    const at = b => model.worldToLocal(tall.obj.getObjectByName(b).getWorldPosition(new THREE.Vector3())), head = at('Head'), [x, y, z] = cabin.seats[i];
    assert.ok(Math.abs(head.x - x) < .08, `${id} 자리 ${i}: 머리가 옆으로 ${(head.x - x).toFixed(2)}`);
    assert.ok(head.y > y + .45 && head.y + .16 < cabin.roofOver(x)(head.z) + .02, `${id} 자리 ${i}: 머리 높이 ${head.y.toFixed(2)}, 천장 ${cabin.roofOver(x)(head.z).toFixed(2)}`);
    if (drives && cabin.wheel) for (const h of ['WristL', 'WristR']) { const w = at(h); assert.ok(Math.hypot(w.y - cabin.wheel[0], w.z - cabin.wheel[1]) < .3, `${id}: ${h}가 운전대에서 멀다`); }
    n.fit.clear(); seated++;
  }
  model.removeFromParent();
}
assert.ok(seated > 20, `앉혀 본 자리 ${seated}`);

// 3. 유리: 켜면 투명한 메시 하나, 끄면 차의 형상과 보임이 그대로 돌아온다 (기체의 유리는 모형이 이미 비친다)
const state = m => { const l = []; m.traverse(o => { if (o.isMesh) l.push([o, o.geometry, o.visible]); }); return l; };
for (const id of ids.filter(id => !/plane|heli|boat/.test(specs[id].kind))) {
  const model = Models.create(id); if (!model) continue; scene.add(model);
  const before = state(model), panes = createPanes(THREE); let n = 0;
  while (!panes.show(model, id)) assert.ok(++n < 5000, `${id}: 유리 나누기가 끝나지 않는다`);
  const glass = model.getObjectByName('cabin-glass');
  assert.ok(glass?.material.transparent && glass.geometry.attributes.position.count > 30, `${id}: 비치는 유리`);
  assert.ok(panes.show(model, id) && model.children.filter(o => o.name === 'cabin-glass').length === 1, `${id}: 매 프레임 불러도 하나`);
  panes.hide();
  const after = state(model); assert.equal(after.length, before.length, id);
  before.forEach(([o, g, v], i) => { assert.equal(after[i][0], o); assert.equal(after[i][1], g, `${id} ${o.name}: 형상`); assert.equal(after[i][2], v, `${id} ${o.name}: 보임`); });
  model.removeFromParent();
}

// 4. 벽 오리기: 유리 크기만큼만 뚫린다
{
  const pane = plates([[[0, 0, .05], [1, 0, .05], [1, 1, .05]], [[0, 0, .05], [1, 1, .05], [0, 1, .05]]]);
  assert.equal(pane.length, 1, '이어진 평면은 한 판');
  const area = p => { let s = 0; for (let k = 2; k < p.length; k++) s += new THREE.Vector3(...p[k - 1].p).sub(P.set(...p[0].p)).cross(new THREE.Vector3(...p[k].p).sub(P)).length() / 2; return s; };
  const wall = [[[-1, -1, 0], [3, -1, 0], [-1, 3, 0]]].map(t => carve(t, pane))[0];
  assert.ok(Math.abs(wall.reduce((s, p) => s + area(p), 0) - 7) < .03, '8 m2 벽에서 1 m2만 뚫린다');
  assert.equal(carve([[-1, -1, -1], [3, -1, -1], [-1, 3, -1]], pane), null, '유리에서 먼 벽은 그대로');
  assert.equal(carve([[-1, -1, 0], [-1, 3, 0], [3, -1, 0]], pane), null, '안쪽을 보는 면은 그대로');
}

// 5. 앉은 몸을 한 메시로 굳히고, 내리면 원래 메시와 그림자, 뼈가 돌아온다
{
  const model = Models.create('sedan_c'); scene.add(model, tall.obj);
  model.position.set(-2200, 40, 9400); model.rotation.y = 2; // 세계 원점에서 먼 곳에서도 몸이 흩어지지 않는다
  const parts = []; tall.obj.traverse(o => { if (o.isMesh) parts.push([o, o.visible, o.castShadow]); });
  const bones = []; tall.obj.traverse(o => { if (o.isBone) bones.push([o, o.quaternion.clone(), o.position.clone()]); });
  const n = { o: tall.obj, d: tall }; tall.step = () => {}; // 걷는 자세가 섞이지 않게
  sitIn(THREE, n, model, cabinOf('sedan_c', model, specs.sedan_c), 0, true, .016);
  let drawn = 0; tall.obj.traverse(o => { if (o.isMesh && o.visible) drawn++; });
  assert.ok(tall.obj.getObjectByName('seated-body') && drawn < parts.filter(p => p[1]).length, `그리기 ${drawn}회`);
  const body = tall.obj.getObjectByName('seated-body').geometry; body.computeBoundingBox();
  const size = body.boundingBox.getSize(new THREE.Vector3());
  assert.ok(size.x < 1.2 && size.y > .9 && size.y < 1.6 && size.z < 1.6, `굳힌 몸 크기 ${size.toArray().map(v => v.toFixed(2))}`);
  n.fit.clear();
  assert.ok(!tall.obj.getObjectByName('seated-body'));
  for (const [o, v, s] of parts) { assert.equal(o.visible, v, o.name); assert.equal(o.castShadow, s, o.name); }
  for (const [b, q, p] of bones) assert.ok(b.quaternion.angleTo(q) < 1e-6 && b.position.distanceTo(p) < 1e-9, b.name);
}

// 6. 친구 차: 운전자와 같이 탄 두 명이 서로 다른 자리에 앉고, 걸으면 풀려난다
{
  const peers = new Map(), F = { specs, root: new THREE.Group() }; globalThis.__game = { fleet: F };
  const peer = async (id, mode, x) => { const root = new THREE.Group(); root.position.set(x, 0, 0); scene.add(root); const av = await person({ preset: 'hoodie' }); root.add(av.obj); av.obj.visible = false; const e = { id, mode, has: true, x, y: 0, z: 0, root, av, car: null }; peers.set(id, e); return e; };
  const a = await peer('a', 'd', 0), b = await peer('b', 'p', .4), c = await peer('c', 'p', -.4);
  a.car = new THREE.Group(); a.car.rotation.y = 1; const m = Models.create('suv_mid'); m.userData.fleetId ||= 'suv_mid'; m.rotation.y = Math.PI; a.car.add(m); a.root.add(a.car);
  const crew = createCrew({ THREE, st: { mode: 'walk' }, peers, getPerson: () => null, myId: () => 'me', riding: () => null }), cam = new THREE.Vector3(0, 2, 5);
  for (let i = 0; i < 200 && (crew.seated.length < 3 || !m.getObjectByName('cabin-glass')); i++) { crew.step(.016, cam); await new Promise(r => setTimeout(r, 5)); }
  assert.deepEqual(crew.seated.sort(), ['a', 'b', 'c']);
  scene.updateMatrixWorld(true);
  const heads = [a, b, c].map(e => m.worldToLocal(e.av.obj.getObjectByName('Head').getWorldPosition(new THREE.Vector3())));
  assert.ok(heads[0].x > .2 && heads[1].x < -.2 && heads[0].distanceTo(heads[2]) > .5 && heads[1].distanceTo(heads[2]) > .5, '세 자리');
  assert.ok(a.av.obj.visible && b.av.obj.visible && c.av.obj.visible && m.getObjectByName('cabin-glass'));
  b.mode = 'w'; crew.step(.016, cam); assert.deepEqual(crew.seated.sort(), ['a', 'c'], '내린 사람은 풀려난다');
  peers.clear(); crew.step(.016); assert.equal(crew.seated.length, 0); assert.ok(!m.getObjectByName('cabin-glass'), '차가 사라지면 유리도 되돌린다');
}
console.log(`[PASS] vehicle occupants: ${ids.length} vehicles, ${seated} seats, glass, walls, shared cars`);
process.exit(0);
