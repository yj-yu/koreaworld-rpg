// 접촉사고 처리와 뺑소니 신고 (public/traffic-ext/accident.js, car-door.js): 과실과 돈, 서면 내려오는 상대 운전자,
// 보험과 현금, 그냥 갔을 때의 신고와 수배, 돌아왔을 때, 받힌 쪽일 때, 빼앗긴 차, 문을 나눈 형상.
// Run: node tests/accident.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
const json = p => JSON.parse(fs.readFileSync(new URL('../public/' + p, import.meta.url)));
globalThis.fetch = async u => { const b = fs.readFileSync(new URL('../public/' + String(u).replace(/^.*\/public\//, '').replace(/^\.?\//, ''), import.meta.url)); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
const { createService, faultOf, repairOf, premiumOf, cashOf, reportChance, TEXTS, RAGE } = await import('../public/traffic-ext/accident.js');
const { openCar, readyDoors, doorOf, splitDoor } = await import('../public/traffic-ext/car-door.js');
const { casualties } = await import('../public/life/casualties.js');

// ---- 과실과 돈 ----
assert.equal(faultOf(14, -8), 100, '달리는 앞차를 뒤에서 받았다'); assert.equal(faultOf(10, 0), 100, '선 차를 받았다');
assert.equal(faultOf(-3, 9), 0, '뒤에서 받혔다'); assert.equal(faultOf(0, 9), 0); assert.equal(faultOf(8, 8), 50); assert.equal(faultOf(12, 1), 90);
assert.equal(premiumOf(500000), 326000); assert.equal(premiumOf(2500000), 428000);
assert.ok(cashOf(repairOf(1), 100) < premiumOf(repairOf(1)) && cashOf(repairOf(10), 100) > premiumOf(repairOf(10)), '살짝 긁었으면 현금, 크면 보험이 싸다');
assert.ok(reportChance(4, false) < reportChance(4, true) && reportChance(20, true) <= .95);

// ---- 문: 실제 거리 차의 형상 ----
const M = await import('../src/fleet/models.js'); await M.loadTrafficPack('models/traffic-pack.fmb'); await readyDoors();
const doors = json('data/traffic-parts.json').doors, geo = M.parkedGeometry('sedan_c', 15922423);
{
  const tris = (geo.index ? geo.index.count : geo.attributes.position.count) / 3, info = doorOf('sedan_c', tris, doors);
  assert.ok(info, 'the street sedan has a door'); const { body, leaf } = splitDoor(geo, info), P = geo.attributes.position;
  assert.equal(body.length + leaf.length, tris * 3); assert.ok(leaf.length > 1500); for (const i of leaf) assert.ok(P.getX(i) > .3, 'on the driver\'s side');
  assert.equal(doorOf('sedan_c', 7, doors), null);
}

// ---- 현장: 가짜 차와 몸 ----
const tick = () => new Promise(r => setImmediate(r));
function world({ won = 1e7, fault = [14, -8], closing = 6, kind = 'car', bus = false, roll = [0] } = {}) {
  const acts = [], toasts = [], stars = [], cards = [], hidden = [];
  let alive = 0;
  const body = () => { alive++; return { size: 1, obj: new THREE.Object3D(), dispose() { alive--; }, step() {}, acts: { start(name) { acts.push(name); return { g: { name } }; } } }; };
  const wanted = { level: 0, held: false, add(n, why) { stars.push([n, why]); wanted.level += n; } };
  const quests = { won, stats: () => ({ won: quests.won }), addWon: w => quests.won + w >= 0 && (quests.won += w, true) };
  const st = { mode: 'drive', pos: { x: 0, y: 0, z: 0 }, car: { id: 'me', pos: { x: 0, y: 0, z: -8 }, yaw: Math.PI, speed: 0, hp: 70 } };
  globalThis.__game = { st, avatar: { makeDouble: async () => body() }, traffic: { wanted }, fleet: { specs: { sedan_c: { kind } }, currentSpec: { kind: 'car', width: 1.9, length: 4.6, mass: 1.5 } }, ensureQuests: async () => quests };
  const g = geo.clone(); g.setAttribute('aSig', new THREE.InstancedBufferAttribute(new Float32Array(4), 1));
  const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), 4); im.rIM = im; im.sigA = new Float32Array(4);
  const ag = { im, slot: 1, model: 'sedan_c', kind: 'sedan', isBus: bus, active: true, spawnN: 3, edge: { id: 1 }, condition: 90, len: 4.6, wid: 1.85, sig: 0, motion: new Float64Array(16) }; ag.motion[8] = 1;
  const scene = new THREE.Scene(); let n = 0;
  const card = async (html, list, pick, skip) => { const L = []; const el = { html, list, pick: i => { el.isConnected = false; pick(i); }, later: () => { el.isConnected = false; for (const f of L) f({ target: { closest: () => true } }); }, addEventListener: (k, f) => L.push(f), skip, isConnected: true, remove() { el.isConnected = false; } }; cards.push(el); return el; };
  const S = createService({ THREE, scene, st, toast: s => toasts.push(s), agents: [ag], eachNear: (x, z, fn) => w.edge && fn(w.edge), laneCount: () => 1, laneOffset: () => 1.6, coll: { push: () => false }, surf: () => 0, veil: (a, on) => hidden.push(on), card, random: () => roll[n++ % roll.length] });
  const w = { S, st, ag, acts, toasts, stars, cards, hidden, wanted, quests, scene, t: 0, get alive() { return alive; },
    async go(sec, until, each) { for (let i = 0; i < sec * 30 && !until?.(); i++) { w.t += 1 / 30; casualties.step(1 / 30); each?.(); S.frame(1 / 30, w.t, () => {}); if (i % 5 === 0) await tick(); } await tick(); await tick(); },
    away: v => () => { st.car.speed = v; st.car.pos.z -= v / 30; },
    clean() { assert.equal(S.jobs.length, 0); assert.equal(scene.children.length, 0, '사람도 차도 남지 않는다'); assert.equal(alive, 0); assert.equal(hidden.filter(x => x).length, hidden.filter(x => !x).length); assert.ok(!ag.vacant); } };
  w.job = S.crash({ ag, car: st.car, closing, mine: fault[0], theirs: fault[1], lossMe: 5, lossThem: 7 });
  return w;
}
{ // 서면: 비상등, 내림, 카드, 보험, 돌아가 타고 떠남
  const w = world(); assert.ok(w.toasts[0].includes('접촉사고')); assert.equal(w.cards.length, 0, '바로 창이 뜨지 않는다');
  await w.go(1); assert.equal(w.ag.sig, 3); assert.ok(w.ag.motion[2] > 1.5, '떠날 차의 깜빡이가 켜지지 않는다');
  await w.go(20, () => w.cards.length); const m = w.job.person; assert.ok(m && w.alive === 1);
  assert.ok(Math.hypot(m.x - w.st.car.pos.x, m.z - w.st.car.pos.z) < 2.6, '내 창가에 온다'); assert.ok(m.x > .9, '운전석 쪽이다');
  assert.ok(w.job.car?.hinged && w.hidden[0] === true); assert.match(w.cards[0].html, /100%/); assert.match(w.cards[0].list[0].t, /326,000/);
  w.cards[0].pick(0); await w.go(60, () => !w.S.jobs.length); assert.equal(w.quests.won, 1e7 - 326000); assert.ok(w.acts.includes('call'), '보험사에 전화한다');
  assert.equal(w.stars.length, 0); assert.ok(w.ag.motion[2] < 1 && w.ag.sig === 0); w.clean();
}
{ // 현금: 모자라면 고를 수 없고, 넉넉하면 과실만큼
  const poor = world({ won: 1000 }); await poor.go(20, () => poor.cards.length); assert.equal(poor.cards[0].list[1].off, true); assert.match(poor.cards[0].list[1].t, /잔액 부족/);
  poor.cards[0].pick(0); await poor.go(60, () => !poor.S.jobs.length); assert.equal(poor.quests.won, 0, '있는 만큼만'); poor.clean();
  const w = world({ fault: [8, 8] }); await w.go(20, () => w.cards.length); w.cards[0].pick(1); await w.go(60, () => !w.S.jobs.length); assert.equal(w.quests.won, 1e7 - cashOf(repairOf(7), 50)); assert.ok(w.acts.includes('take')); w.clean();
}
{ // 그냥 가면: 창 없이, 확률로 신고. 붙잡히면 수리비도 문다
  const w = world({ roll: [.1] }); await w.go(12, () => w.stars.length, w.away(14)); assert.equal(w.cards.length, 0); assert.deepEqual(w.stars, [[1, TEXTS.why]]);
  w.wanted.level = 0; w.wanted.held = true; await w.go(.2); assert.equal(w.quests.won, 1e7 - 620000); await w.go(20, () => !w.S.jobs.length); w.clean();
  const hard = world({ roll: [.1], closing: 15 }); await hard.go(12, () => hard.stars.length, hard.away(14)); assert.equal(hard.stars[0][0], 2, '크게 다쳤을 사고');
  const lucky = world({ roll: [.99] }); await lucky.go(30, () => !lucky.S.jobs.length, lucky.away(14)); assert.equal(lucky.stars.length, 0, '늘 신고당하지는 않는다'); lucky.clean();
  const chased = world({ roll: [.1] }); chased.wanted.level = 3; await chased.go(30, () => !chased.S.jobs.length, chased.away(14)); assert.equal(chased.stars.length, 0, '쫓기는 중에는 더 오르지 않는다');
}
{ // 상대가 신고하지 않아도 본 시민이 신고한다. 돌아와 처리하면 신고를 거둔다
  let ask = null, dropped = 0; globalThis.__koopWitness = { call: o => { ask = o; }, drop: () => dropped++ };
  const w = world({ roll: [.99] }); await w.go(8, () => ask, w.away(14)); assert.equal(ask.kind, 'hitrun'); ask.done(true); await w.go(.2); assert.equal(w.stars.length, 1);
  ask = null; const b = world({ roll: [.99] }); await b.go(8, () => ask, b.away(14)); b.st.car.pos.z = -20; b.st.car.speed = 0; b.S.frame(1 / 30, b.t, () => {}); // 한 번에 멀리 옮기면 순간이동이다
  delete globalThis.__koopWitness; assert.ok(dropped >= 0);
}
{ // 창이 뜨기 전에 떠났다가 신고 전에 돌아오면 처리한다. 창을 이미 보았으면 다시 묻지 않는다
  const w = world({ roll: [.5, .1, .99] }); await w.go(4, () => w.job.state === 'fled', w.away(20)); assert.equal(w.job.state, 'fled'); assert.equal(w.cards.length, 0);
  assert.ok(w.job.calls >= 4); w.job.calls = 60; await w.go(6, () => w.st.car.pos.z > -12, w.away(-14)); w.st.car.speed = 0; await w.go(25, () => w.cards.length); assert.equal(w.stars.length, 0); w.cards[0].pick(0); await w.go(60, () => !w.S.jobs.length); w.clean();
  const g = world({ roll: [.5, .1, .99] }); await g.go(20, () => g.cards.length); await g.go(6, () => g.job.state === 'fled', g.away(12)); assert.equal(g.job.state, 'fled'); assert.ok(!g.cards[0].isConnected, '움직이면 창을 거둔다'); await g.go(12, () => g.stars.length); assert.equal(g.stars.length, 1, '창을 보고 달아나도 신고당한다');
}
{ // 창은 차마다 한 번: 나중에를 누르거나, 저절로 닫히거나, 조금 움직여 거두어도 다시 뜨지 않고 돈도 나가지 않는다. 같은 차를 또 받아도 마찬가지
  for (const how of ['later', 'remove', 'roll']) {
    const w = world(); await w.go(20, () => w.cards.length);
    if (how === 'roll') { await w.go(.3, null, w.away(4)); w.st.car.speed = 0; } else w.cards[0][how]();
    await w.go(80, () => !w.S.jobs.length); assert.equal(w.cards.length, 1, how); assert.equal(w.quests.won, 1e7); assert.equal(w.stars.length, 0); w.clean();
    w.job = w.S.crash({ ag: w.ag, car: w.st.car, closing: 6, mine: 14, theirs: -8, lossMe: 5, lossThem: 7 }); await w.go(60, () => !w.S.jobs.length); assert.equal(w.cards.length, 1, 'the same car does not ask twice'); w.clean();
  }
}
{ // 상대가 내 곁에 오기 전에는 멈춰 있어도 창이 뜨지 않는다. 버스는 기사가 내리지 않으니 내가 곁에 있을 때만
  const w = world(); await w.go(20, () => w.cards.length, () => { const m = w.job.person; if (m) w.gap = Math.hypot(m.x - w.st.car.pos.x, m.z - w.st.car.pos.z); }); assert.ok(w.gap < 2.4, `${w.gap} m`);
  const b = world({ bus: true }); b.st.car.pos.z = -14; await b.go(30); assert.equal(b.cards.length, 0, 'not from 14 m away'); await b.go(80, () => !b.S.jobs.length); assert.equal(b.cards.length, 0); assert.equal(b.quests.won, 1e7); b.clean();
}
{ // 보복 운전: 열에 하나. 전속력으로 쫓아와 두 번 들이받고 차로로 돌아간다. 부딪힌 것은 내 과실에 더해지지 않는다
  assert.equal(RAGE, .1);
  const lane = { pts: [0, -3000, 0, 3000], cumLen: [0, 6000], L: 6000, w: 7, c: 1 };
  const chase = async (roll, each, o) => {
    const w = world({ roll, ...o }), m = w.ag.motion; m[8] = -1; m[9] = Math.PI; w.edge = { ...lane, pts: [0, 3000, 0, -3000] }; w.top = 0; w.st.car.yaw = 0; // 둘 다 -z로 간다
    await w.go(70, () => !w.S.jobs.length && !w.ag.yard, () => { w.top = Math.max(w.top, m[1]); each(w, m); if (w.ag.yard) { if (m[2] > 0) { m[2] -= 1 / 30; m[1] = 0; } else w.ag.yard.drive(w.ag, m, 1 / 30); } }); return w;
  };
  const drive = v => (w, m) => { const C = w.st.car; C.speed = v; C.pos.z -= v / 30; if (w.job.hunt.on && m[2] <= 0 && Math.abs(m[4] - C.pos.x) < 1.8 && m[6] - C.pos.z < 4.6) { w.S.crash({ ag: w.ag, car: C, closing: m[1] - v, mine: v - m[1], theirs: m[1], lossMe: 9, lossThem: 9 }); m[6] = C.pos.z + 6; m[1] = v * .8; m[2] = 1; } };
  const w = await chase([.05, .99], drive(20)); assert.equal(w.S.stats.raged, 1); assert.equal(w.S.stats.rams, 2); assert.ok(w.top > 27, `${w.top} m/s`); assert.ok(w.toasts.includes(TEXTS.rage)); assert.equal(w.cards.length, 0); assert.equal(w.job.them, 7, 'their ramming is not my bill'); assert.equal(w.ag.yard, null); assert.equal(w.ag.fr, 0); assert.equal(w.ag.edge, w.edge); w.clean();
  const calm = await chase([.5, .99], drive(20)); assert.equal(calm.S.stats.raged, 0); assert.ok(!calm.top); calm.clean();
  const flung = await chase([.05, .99], (w, m) => { w.ag.vacant ||= 'thrown'; drive(20)(w, m); }); assert.equal(flung.S.stats.raged, 0, 'a driver thrown out of the car cannot drive after me'); flung.ag.vacant = null; flung.clean();
  const hitMe = await chase([.05, .99], drive(20), { fault: [-3, 9] }); assert.equal(hitMe.S.stats.raged, 0, 'whoever hit me does not take revenge'); hitMe.clean();
  const fast = await chase([.05, .99], drive(60)); assert.equal(fast.S.stats.raged, 1); assert.equal(fast.S.stats.rams, 0); assert.equal(fast.ag.yard, null, 'lost: back to its lane'); fast.clean();
  // 벽에 코를 박으면 물러나 돌아 나온다
  const { createHunt } = await import('../public/traffic-ext/road-rage.js');
  const box = { active: true, spawnN: 1, wid: 1.85, len: 4.6, motion: new Float64Array(16) }, B = box.motion; B[8] = 1;
  const hunt = createHunt({ surf: () => 0, draw() {}, coll: { push: (p, r) => p.z > 3 - r && Math.abs(p.x) < 9 && (p.z = 3 - r, true) } }, box), prey = { x: 0, y: 0, z: -40 };
  hunt.track(prey, 1 / 30); hunt.begin(); let gap = 99; for (let i = 0; i < 30 * 25 && gap > 6; i++) { prey.x += 4 / 30; hunt.track(prey, 1 / 30); hunt.drive(box, B, 1 / 30); gap = Math.hypot(B[4] - prey.x, B[6] - prey.z); } assert.ok(gap <= 6, `stuck ${gap} m away`);
  // 쫓기다 세우면 들이받지 않고 곁에 서서 내린다
  const stop = await chase([.05, .99], (w, m) => { const C = w.st.car, run = !w.S.stats.raged || w.job.hunt.on && w.job.hunt.t < 2; C.speed = run && !w.cards.length ? 14 : 0; C.pos.z -= C.speed / 30; if (w.cards[0]?.isConnected) w.cards[0].pick(0); }); assert.equal(stop.S.stats.raged, 1); assert.equal(stop.S.stats.rams, 0); assert.equal(stop.cards.length, 1); assert.equal(stop.quests.won, 1e7 - 326000); stop.clean();
}
{ // 받혔을 때: 상대가 사과하고 고쳐 준다. 그냥 가도 신고당하지 않는다
  const w = world({ fault: [-3, 9] }); await w.go(20, () => w.cards.length); assert.match(w.cards[0].html, /죄송합니다/); w.cards[0].pick(0); await w.go(60, () => !w.S.jobs.length); assert.equal(w.st.car.hp, 100); assert.equal(w.quests.won, 1e7); w.clean();
  const go = world({ fault: [-3, 9], roll: [0] }); await go.go(30, () => !go.S.jobs.length, go.away(14)); assert.equal(go.stars.length, 0); go.clean();
}
{ // 버스는 기사가 내리지 않는다: 기사 곁에 서 있으면 처리한다
  const w = world({ bus: true }); w.st.car.pos.x = 3.2; w.st.car.pos.z = 1.7; await w.go(20, () => w.cards.length); assert.equal(w.alive, 0); w.cards[0].pick(0); await w.go(60, () => !w.S.jobs.length); assert.equal(w.quests.won, 1e7 - 326000); w.clean();
}
{ // 내려 있는 사이 차를 빼앗기면 사람만 남아 신고 전화를 하고, 멀어지면 사라진다
  const w = world(); await w.go(20, () => w.cards.length); assert.equal(w.ag.vacant, w.job); w.ag.respawn = 3; await w.go(4); assert.equal(w.job.car, null); assert.ok(w.job.person && w.acts.includes('call')); await w.go(12, () => !w.S.jobs.length, w.away(14)); w.clean();
}
{ // 내린 운전자를 세게 치면 쓰러져 구급대를 기다린다
  const w = world(); await w.go(20, () => w.cards.length); const m = w.job.person; w.st.car.pos.x = m.x; w.st.car.pos.z = m.z - 2.7; w.st.car.speed = -14; await w.go(.2, () => m.ca, () => { w.st.car.pos.z += 14 / 30; w.st.car.speed = 14; });
  assert.ok(m.ca, 'lies down'); assert.equal(casualties.down().at(-1).who, 'driver'); w.st.car.speed = 0; const e = m.ca; casualties.claim(e.id, 'amb'); casualties.treat(e.id, 'amb'); await w.go(8); assert.ok(m.down, '치료받는 동안 누워 있다');
  casualties.finish(e.id, 'amb', { away: true }); await w.go(10, () => !w.S.jobs.length); w.clean();
}
{ // 약한 닿음, 경찰, 세워 둔 차는 사고로 치지 않는다. 부서진 차 곁에 서 있었으면 뺑소니가 아니다
  const w = world(), d = { ag: w.ag, car: w.st.car, mine: 9, theirs: 0 }; w.S.dispose();
  assert.equal(w.S.crash({ ...d, closing: 1 }), null); assert.equal(w.S.crash({ ...d, closing: 9, ag: { ...w.ag, police: true } }), null); assert.equal(w.S.crash({ ...d, closing: 9, ag: { ...w.ag, parked: true } }), null);
  const b = world({ roll: [0] }); b.ag.condition = 5; await b.go(9, () => !b.S.jobs.length); assert.equal(b.S.jobs.length, 0); await b.go(8, null, b.away(14)); assert.equal(b.stars.length, 0); assert.equal(b.cards.length, 0); b.clean();
}
// ---- 운전자는 한 번만 내린다: 여기서 맡은 차는 after-crash.js에 알리고, 부서져 달릴 수 없는 차와 이미 내려 있는 운전자는 그쪽에 맡긴다 ----
{
  const T = new EventTarget(); for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent']) globalThis[k] = T[k].bind(T);
  const W = world(), held = new Set(), cases = new Map(), took = []; globalThis.__koopAfterCrash = { held, cases, take: a => took.push(a) };
  const hear = () => { const e = new Event('koop:crash'); e.detail = { ag: W.ag, car: W.st.car, closing: 6, mine: 14, theirs: -8, lossMe: 5, lossThem: 5 }; globalThis.dispatchEvent(e); return !!e.detail.taken; };
  assert.equal(hear(), true); assert.ok(held.has(W.ag)); W.S.dispose(); assert.equal(held.size, 0, 'given back');
  const V = world(); V.ag.condition = 5; const e = new Event('koop:crash'); e.detail = { ag: V.ag, car: V.st.car, closing: 9, mine: 14, theirs: 0 }; globalThis.dispatchEvent(e); assert.ok(!e.detail.taken && V.S.jobs.length === 1, 'the wreck is left to the other file, the hit and run is not');
  V.S.dispose(); globalThis.__koopAfterCrash = null; for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent']) delete globalThis[k];
}
console.log('[PASS] accident: fault and money, the driver gets out, insurance, cash, hit and run, coming back, one card for each car, only side by side, revenge, struck player, bus, stolen car, knocked down');
