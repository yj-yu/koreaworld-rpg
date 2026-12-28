// 탈것에 탄 사람(public/carjack/occupants.js, public/online/crew.js): 모든 탈것에 자리가 있고, 머리가 천장 아래에 있고,
// 유리가 비치며, 내리면 차와 사람이 원래대로 돌아온다. 진짜 차 모형과 실제 시민의 뼈대로 잰다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { personDouble } from './helpers/person-double.mjs';
import { seedOf } from '../public/people/actor.js';
import { CABIN, cabinOf, guestSeat, sitIn, carve, plates, createPanes } from '../public/carjack/occupants.js';
import { openPatrol } from '../public/traffic-ext/patrol-cabin.js';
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

const tall = personDouble({ body: 'm' }, { scale: 1.04 });

// 1. 지붕이 있는 모든 탈것에 자리가 있다 (두 바퀴는 안장 자세가 따로 있다)
const ids = Object.keys(specs).filter(id => specs[id].kind !== 'moto');
for (const id of ids) assert.ok(CABIN[id], `${id}: 좌석표에 없으면 밖에서 탄 사람이 안 보인다`);

// 2. 머리는 천장 아래에
const scene = new THREE.Scene(), P = new THREE.Vector3();
let seated = 0, held = 0;
for (const id of ids) {
  const model = Models.create(id); if (!model) continue;
  scene.add(model);
  const cabin = cabinOf(id, model, specs[id]); assert.ok(cabin, id);
  for (const [i, drives] of [[0, true], [guestSeat(cabin), false]]) {
    if (i < 0) continue;
    const n = { o: tall.obj, d: tall }; scene.add(tall.obj); tall.acts.stop('drive');
    for (let k = 0; k < 40; k++) assert.ok(sitIn(THREE, n, model, cabin, i, drives, .1), `${id} 자리 ${i}`);
    scene.updateMatrixWorld(true);
    const at = b => model.worldToLocal(tall.obj.getObjectByName(b).getWorldPosition(new THREE.Vector3())), head = at('Head'), [x, y, z] = cabin.seats[i];
    assert.ok(Math.abs(head.x - x) < .08, `${id} 자리 ${i}: 머리가 옆으로 ${(head.x - x).toFixed(2)}`);
    assert.ok(head.y > y + .45 && head.y + .16 < cabin.roofOver(x)(head.z) + .02, `${id} 자리 ${i}: 머리 높이 ${head.y.toFixed(2)}, 천장 ${cabin.roofOver(x)(head.z).toFixed(2)}`);
    // 운전자는 등받이에 기대고 두 손이 모형의 운전대 테를 쥔다. pickup_ev의 운전대는 좌석에서 1 m 앞이라 닿지 않는다
    if (drives && cabin.wheel && id !== 'pickup_ev') {
      const lean = cabin.lean ?? -.41, rim = cabin.grip || cabin.rim || .175, far = id === 'plane_4s' ? .16 : .11;
      for (const s of 'LR') { const k = model.worldToLocal(tall.joints[`Middle1.${s}`].getWorldPosition(new THREE.Vector3())), dy = k.y - cabin.wheel[0], dz = k.z - cabin.wheel[1], gap = Math.hypot(Math.hypot(k.x - x, dy * Math.cos(lean) + dz * Math.sin(lean)) - rim, dz * Math.cos(lean) - dy * Math.sin(lean)); assert.ok(gap < far, `${id}: 손(${s})과 운전대 테 사이 ${gap.toFixed(2)} m`); }
      assert.ok(cabin.wheel[1] - model.worldToLocal(tall.joints['UpperArm.L'].getWorldPosition(new THREE.Vector3())).z > .15, `${id}: 가슴이 운전대에 닿는다`); held++;
    }
    seated++;
  }
  model.removeFromParent();
}
assert.ok(seated > 20 && held > 14, `앉혀 본 자리 ${seated}, 운전대를 쥔 사람 ${held}`);

// The normal seated clip can cross a leg. A driver keeps both heels in the footwell, even in a low car.
for (const id of ['sedan_l', 'kcar_box']) {
  const car = Models.create(id), cabin = cabinOf(id, car, specs[id]), [x] = cabin.seats[0];
  for (const [body, scale] of [['m', 1], ['f', .94]]) {
    const d = personDouble({ body }, { seed: seedOf(''), scale }), n = { o: d.obj, d };
    for (let i = 0; i < 30; i++) sitIn(THREE, n, car, cabin, 0, true, .05, .4);
    const at = b => car.worldToLocal(d.joints[b].getWorldPosition(new THREE.Vector3()));
    for (const side of 'LR') {
      const foot = at('Foot.' + side), toe = at('Toe.' + side), k = side === 'L' ? 1 : -1;
      assert.ok((foot.x - x) * k > .06 && foot.z > n.spot.z + .32, id + ' ' + body + side + ' feet crossed or behind the seat');
      assert.ok(foot.y > cabin.floor + .055 * scale && foot.y < cabin.floor + .15 * scale, id + ' ' + body + side + ' heel off the floor');
      assert.ok(toe.z > foot.z && (k < 0 ? toe.y > foot.y : toe.z < cabin.arch), id + ' ' + body + side + ' toe outside footwell');
    }
    d.acts.stop('drive');
    for (let i = 0; i < 12; i++) d.step(.05);
    assert.ok(at('Foot.R').z < n.spot.z + .18, id + ' ' + body + ' foot stuck on pedal');
    d.dispose();
  }
}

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

// 3-1. 태우러 온 순찰차와 택시(public/traffic-ext/patrol-cabin.js): 문을 열면 그 문의 유리만 모두 돌고, 앞뒤 유리와 다른 문의 유리는 그대로다
for (const id of ['police_ev', 'sedan_mid']) {
  const fresh = Models.create(id), g = { fleet: { model: () => Models.create(id), specs } }, car = await openPatrol({ THREE, scene, g, ag: { active: true, motion: Array(12).fill(0) }, veil() {}, id }), isPane = a => Math.abs(a - .42) < 1e-3;
  const trim = () => car.model.getObjectByName('patrol-trim')?.geometry.attributes, glassy = () => { const c = trim()?.color; return !!c && Array.from({ length: c.count }, (_, i) => c.getW(i)).some(isPane); };
  for (let n = 0; !glassy(); n++) { assert.ok(n < 5000, `${id}: 유리`); car.step(.01); }
  const { position: A, color: C } = trim(), rest = A.array.slice(), spot = (R, i) => [0, 1, 2].map(k => Math.round(R[i * 3 + k] * 500)).join(), glassOf = [];
  for (const i of [0, 1, 2, 3]) { // 문짝만 따로 놓고 찾은 유리가 정답이다
    const alone = new THREE.Group(), panes = createPanes(THREE); alone.add(fresh.getObjectByName('door-' + i).clone()); while (!panes.show(alone, id)); glassOf[i] = panes.mesh.geometry.attributes.position.array.slice(); panes.hide();
    car.swing(i, 1); const moved = [];
    for (let q = 0; q < A.count; q++) if (isPane(C.getW(q)) && Math.hypot(A.array[q * 3] - rest[q * 3], A.array[q * 3 + 2] - rest[q * 3 + 2]) > 1e-4) moved.push(spot(rest, q));
    const want = Array.from({ length: glassOf[i].length / 3 }, (_, q) => spot(glassOf[i], q));
    assert.ok(want.length > 30, `${id} 문 ${i}: 문 유리`); assert.deepEqual(moved.sort(), want.sort(), `${id} 문 ${i}: 제 유리만 모두 돈다`);
    car.swing(i, 0); assert.ok(A.array.every((v, q) => Math.abs(v - rest[q]) < 1e-5), `${id} 문 ${i}: 닫으면 제자리`);
  }
  car.dispose();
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

// 5. 친구 차: 운전자와 같이 탄 두 명이 서로 다른 자리에 앉고, 걸으면 풀려난다
{
  const peers = new Map(), F = { specs, root: new THREE.Group() }; globalThis.__game = { fleet: F };
  const peer = async (id, mode, x) => { const root = new THREE.Group(); root.position.set(x, 0, 0); scene.add(root); const av = personDouble({ body: 'm' }); root.add(av.obj); av.obj.visible = false; const e = { id, mode, has: true, x, y: 0, z: 0, root, av, car: null }; peers.set(id, e); return e; };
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
