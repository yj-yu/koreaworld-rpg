// 경찰 기동대 버스 (public/traffic-ext/riot-bus.js, dispatch.js, pursuit.js)
//  1. 둘러서는 자리: 겹치지 않고, 앞줄 절반은 방패를 들고, 먼저 내린 사람이 먼 쪽으로 간다
//  2. 실제 서울 도로망: ★2에서는 오지 않고, ★3에서 서 있으면 버스 한 대가 경찰서에서 와서 선다. 대원이 한 명씩 이어서 내려 플레이어를 둘러싼다
//  3. 수배가 풀리면 모두 다시 타고 버스는 떠나고, 예비 칸으로 돌아간다. 다 타기 전에는 떠나지 않는다
//  4. 버스 모델: 흰 번호판, 파란 띠, 노선 표시 없음
//  5. 함께하기: 다른 기기에도 버스와 대원 모두가 보인다 (public/online/riot-share.js)
// Run: node tests/riot-bus.mjs
// Isolated crossing checks: node tests/riot-bus.mjs --crossings
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack, readPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { createRiotBus, ringOf, RULE } from '../public/traffic-ext/riot-bus.js';
import * as S from '../public/online/riot-share.js';
import { FORMS } from '../public/traffic-ext/bus-forms.js';
import { GESTURES } from '../public/people/gestures.js';
import '../public/people/fight-moves.js';

const DT = 1 / 20;
// Run the same dispatch cases without waiting for the Seoul road network.
// The default command also runs these after the round trip.
if (process.argv.includes('--crossings')) {
  const game = globalThis.__game = {};
  await checkCrossings(game);
  console.log('ok riot-bus crossings');
  process.exit(0);
}

for (const n of [8, 20]) {
  const L = ringOf(n, 1).map(([a, r, s]) => [Math.sin(a) * r, Math.cos(a) * r, s]);
  assert.equal(L.length, n); assert.equal(L.filter(q => q[2]).length, Math.max(4, n / 2));
  L.forEach((p, i) => L.forEach((q, j) => assert.ok(i === j || Math.hypot(p[0] - q[0], p[1] - q[1]) > .9, `${n}명 ${i} ${j}`)));
  assert.ok(Math.sin(1) * L[0][0] + Math.cos(1) * L[0][1] < -2.5, '첫 사람은 버스 반대쪽');
}
assert.ok(GESTURES.shield_up?.need === 'riot-shield');

const json = p => JSON.parse(fs.readFileSync(p, 'utf8')), file = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
globalThis.fetch = async u => {
  const p = 'public/' + String(u).replace(/^.*\/public\//, '').replace(/\?.*/, '').replace(/^\.?\//, '');
  return fs.existsSync(p) ? new Response(file(p)) : { ok: false, status: 404 };
};
{ // 4
  const p = await readPack('models/bus-forms/police.fmb', false), g = p.getGeo(p.models.near), C = g.attributes.color, P = g.attributes.position; let blue = 0, led = 0;
  for (let i = 0; i < P.count; i++) { const r = C.getX(i), v = C.getY(i), b = C.getZ(i); if (b > .25 && b > 6 * r && Math.abs(P.getX(i)) > 1.2) { blue++; assert.ok(v < 1.7 * r, '버스 유리로 읽히는 파랑'); } if (v > .8 && r < .05) led++; }
  assert.ok(blue > 40, '옆 띠'); assert.equal(led, 0, '행선 LED 없음'); assert.equal(FORMS.police.route, false);
}
const el = () => ({ firstChild: { style: {} }, style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, querySelector: el, querySelectorAll: () => [el(), el()], focus() {}, remove() {}, replaceChildren() {}, appendChild() {}, append() {}, addEventListener() {}, setAttribute() {},
  getContext: () => new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : /Gradient/.test(k) ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {} }) });
// This stub would turn on the hardware-dependent adaptive fleet in Node.
// Drive the full base fleet on both fast and busy runners.
globalThis.__koopDevTraffic = globalThis.__koopTrafficX = 0;
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, getElementById: () => null, body: el(), head: el(), createElement: el, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
const warn = console.warn; console.warn = (...a) => /\[er\]|er-room/.test(String(a[0])) || warn(...a);
const meta = json('public/data/traffic-meta.json'); setTrafficMeta(meta); await loadTrafficPack('models/traffic-pack.fmb');
const worn = [], body = p => ({ size: 1, obj: new THREE.Object3D(), dispose() {}, step() {}, acts: { start: name => (worn.push(name), { g: { name } }) } });
const G = globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3, weather: { mode: 'clear' }, avatar: { makeDouble: async () => body() }, coverAt: () => 0, fires: [] }; G.ensureAvatar = async () => G.avatar; globalThis.dispatchEvent = () => true; globalThis.addEventListener ||= () => {};
const st = G.st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true, camYaw: 0, camDist: 5 }, said = [];
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null, roofAt: () => -Infinity };
const T = G.traffic = createTrafficManager({ scene: new THREE.Scene(), manifest: json('public/chunks/manifest.json'), heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null, onToast: s => said.push(s), isLowSpec: () => false });
await T.readySignals;
const tick = ms => new Promise(r => setTimeout(r, ms));
const run = async (sec, until, each) => { for (let i = 0; i < sec / DT && !until?.(); i++) { T.update(DT, st.pos, null, null); each?.(); if (i % 5 === 0) await new Promise(r => setImmediate(r)); } return !until || until(); };
st.pos.set(-4513, 0, 8504); T.onTeleport(st.pos); await run(1);
for (let k = 0; k < 200 && !(T.dispatch?.bases('police').length && T.dispatch.custody); k++) { await tick(20); await run(.05); }
const D = T.dispatch, W = T.wanted, tickW = W.tick, buses = () => D.runs.filter(r => r.kind === 'policecoach'), rest = T.agents.length;
W.tick = () => {}; // 체포와 식는 시간은 다른 시험이 본다
W.add(2); await run(20); assert.equal(buses().length, 0, '★2에는 오지 않는다'); assert.equal(D.custody.pursuit?.riotBus ?? null, null, '★3 전에는 모듈도 받지 않는다');
W.add(1); const PU = () => D.custody.pursuit, R = () => PU()?.riotBus;
assert.ok(await run(40, () => { if (!buses().length) return false; return true; }), '버스를 부른다 ' + D.why); await tick(50);
assert.equal(T.stats().devK, 1, 'the base traffic has not been reduced');
function approach() {
  const r = R()?.run, ag = r?.ag, m = ag?.motion, y = ag?.yard, fleet = T.stats();
  return JSON.stringify({ phase: R()?.phase, dispatch: D.stats, remaining: r?.left,
    still: r?.still, edge: ag?.edge?.id, speed: m?.[1], blocked: ag?._who, detour: D.by?.stats,
    roadAt: m?.[0], target: r?.plan?.e?.id, direct: m && Math.hypot(m[4] - st.pos.x, m[6] - st.pos.z),
    yard: y && { step:y.i, steps:y.path?.length, wait:y.wait, lane:y.q?.ok, retry:!!y.retry },
    cars:fleet.activeCars, fraction:fleet.devK });
}
let most = 0; const t0 = { n: 0 }; assert.ok(await run(150, () => R()?.phase === 'out', () => { most = Math.max(most, buses().length); t0.n += DT; }), `버스가 온다 ${D.why} ${approach()}`);
const b = buses()[0], m = b.ag.motion; assert.equal(b.ag.kind, 'policecoach'); assert.ok(Math.hypot(m[4] - st.pos.x, m[6] - st.pos.z) < 95); assert.ok(m[1] < .1); console.log(`arrived after ${t0.n.toFixed(0)} s from ${b.base?.name}, ${Math.hypot(m[4] - st.pos.x, m[6] - st.pos.z).toFixed(0)} m away`);
const N = meta.wanted.riotCrew, out = []; let clock = 0, was = 0;
assert.ok(await run(60, () => PU().riot.length === N, () => { clock += DT; const n = PU().riot.length; if (n > was) { assert.equal(n, was + 1, '한 번에 한 명'); out.push(clock); was = n; } }), `${PU().riot.length}명`);
const gaps = out.slice(1).map((v, i) => v - out[i]); console.log(`${N} out in ${(out.at(-1) - out[0]).toFixed(1)} s`); assert.ok(gaps.every(g => g < 1.2), gaps.join()); assert.ok(out.at(-1) - out[0] < N * .9);
const dist = q => Math.hypot(q.x - st.pos.x, q.z - st.pos.z);
assert.ok(await run(40, () => PU().riot.every(q => dist(q) < RULE.second + .8)), PU().riot.map(q => dist(q).toFixed(1) + (q.down ? ' down' : q.hold ? ' hold' : q.ready ? '' : ' wait') + ' ' + [q.x - st.pos.x, q.z - st.pos.z, q.v].map(v => v?.toFixed(1)).join('/')).join());
{ const a = PU().riot.map(q => Math.atan2(q.x - st.pos.x, q.z - st.pos.z)).sort((p, q) => p - q), gap = Math.max(...a.map((v, i) => (i + 1 < a.length ? a[i + 1] : a[0] + 2 * Math.PI) - v)); assert.ok(gap < 1.1, '빙 둘러선다 ' + gap); }
assert.ok(PU().sees); assert.ok(worn.includes('shield_up')); assert.ok(said.some(s => s.includes('기동대원 20명')));
{ // 5. 함께하기: 알리는 글자 16자, 다른 기기는 예비 버스 한 대와 같은 수의 대원을 그린다
  let seed = 5; const rnd = n => (seed = seed * 48271 % 2147483647) % n;
  for (let k = 0; k < 2000; k++) {
    const at = [rnd(9e6) / 100 - 45000, rnd(9e6) / 100 - 45000], q = { bus: rnd(4) ? [at[0] + rnd(500) - 250, at[1] + rnd(500) - 250, rnd(628) / 100] : null, door: rnd(3), few: !!rnd(2), at: [at[0] + rnd(12) - 6, at[1] + rnd(12) - 6], here: rnd(2 ** 20), down: [rnd(20)] }, t = S.write(q), r = S.read(t, at);
    assert.match(t, /^[a-z0-9]{16}$/); assert.ok(S.TOKEN.test(t)); assert.equal(!!r.bus, !!q.bus); if (q.bus) { assert.ok(Math.hypot(r.bus[0] - q.bus[0], r.bus[1] - q.bus[1]) < .3); assert.equal(r.door, q.door); assert.ok(Math.abs(Math.sin(r.bus[2] - q.bus[2])) < .04); }
    assert.ok(Math.hypot(r.at[0] - q.at[0], r.at[1] - q.at[1]) < .5); assert.equal(r.here, q.here); assert.equal(r.few, q.few); assert.deepEqual(r.down, q.down);
  }
  const q = R().share(); assert.equal(q.here, 2 ** N - 1); assert.equal(q.door, 1); assert.ok(q.bus);
  const scene = new THREE.Scene(), share = S.createRiotShare({ THREE, scene }), e = { id: 'dana', tx: st.pos.x, ty: 0, tz: st.pos.z, heardAt: 0 }, crew = () => scene.children.filter(o => o.name === 'mp-riot'), spare = () => T.agents.filter(a => a.kind === 'policecoach' && a.active && a !== b.ag);
  const show = async (sec, q) => { let i = 0; await run(sec, null, () => { const now = e.heardAt = share.t = (share.t || 0) + DT * 1000; if (q && i++ % 20 === 0) share.hear(e, S.write(q), now); share.frame(DT, now); }); };
  const far = { ...q, bus: [q.bus[0] - Math.sin(q.bus[2]) * 40, q.bus[1] - Math.cos(q.bus[2]) * 40, q.bus[2]], door: 0, here: 0 };
  await show(4, far); assert.equal(spare().length, 1, '예비 버스 한 대'); assert.equal(crew().length, 0); await show(8, q); const v = spare()[0].motion;
  assert.ok(Math.hypot(v[4] - q.bus[0], v[6] - q.bus[1]) < .5, '같은 자리에 선다'); assert.equal(crew().length, N, '대원 모두');
  assert.ok(crew().every(o => Math.hypot(o.position.x - q.at[0], o.position.z - q.at[1]) < RULE.second + .8), '둘러싼다');
  await show(8, { ...q, door: 2, here: 0 }); assert.equal(crew().length, 0, '다시 탄다'); await show(9, null); assert.equal(spare().length, 0, '소식이 끊기면 사라진다'); assert.equal(share.all.size, 0); }
{ // 플레이어가 달아나면 따라온다
  await run(6, null, () => { st.pos.x += 3 * DT; }); await run(8); assert.ok(PU().riot.every(q => dist(q) < 8), '따라온다'); }
// 3
W.clear(); let early = false; assert.ok(await run(140, () => !PU().riot.length && !R().run, () => { if (PU().riot.length && !R().run) early = true; }), `다시 탄다 ${PU().riot.length} ${R().phase}`); assert.ok(!early, '다 타기 전에 떠나지 않는다');
assert.equal(R().phase, ''); assert.equal(buses().length, 0); assert.ok(b.ag.home || !b.ag.active || b.ag.off, '돌아간다'); assert.equal(most, 1);
st.pos.x += 4000; T.onTeleport(st.pos); assert.ok(await run(120, () => !T.agents.some(a => a.kind === 'policecoach')), '예비 칸으로'); assert.ok(T.agents.length <= rest + 1);
W.tick = tickW;
await checkCrossings(G);
console.log('ok riot-bus'); process.exit(0);

// 6. 교차 차량은 우회로 탐색 때 움직여 비어 보이지만, 첫 30cm를 갈 때 다시 앞을 가로막는다.
// 새 우회마다 정차 시간이 그대로라, 예전에는 150초가 지나도 현장 55m 앞에서 내리지 못했다.
async function checkCrossings(G) {
  const { createDispatch } = await import('../public/traffic-ext/dispatch.js');
  const old = G.traffic;
  function crossing(test, x = 85) {
    const st = { mode: 'walk', pos: { x, y: 0, z: 2 } }, edge = { u: 1, v: 2, L: 200, sep: true };
    const ag = { kind: 'policecoach', active: true, ru: true, _who: 0, edge, len: 12, wid: 2.5, lo: 2, motion: [30, 0, 0, 0, 30, 0, 2, 1, 0, Math.PI / 2, 0, 0] };
    const cars = Array.from({ length: 7 }, () => ({ active: true, len: 4.8, wid: 2, motion: [0, 3, 0, 0, 37.5, 0, 0, 0, 1] }));
    const c = { st, THREE, scene: new THREE.Scene(), agents: [ag, ...cars], coll: {}, spec: { riot: 3, riotCrew: 1 },
      sample(e, m, p) { p[0] = m[0]; p[1] = p[3] = 0; p[2] = 1; }, eachNear: (x, z, f) => f(edge), laneMin: () => 1.5,
      laneCount: () => 1, laneOffset: () => 2, laneRight: () => 4, rider: () => null, ready: () => true, closed: () => true, surf: () => 0, ground: () => 0, barNow() {} };
    const d = createDispatch(c), bus = createRiotBus({ ...c, dispatch: d });
    G.traffic = { wanted: { level: 3 } };
    try {
      bus.frame(RULE.wait + DT, 0);
      const r = bus.run;
      assert.ok(r);
      assert.equal(r.walk, 60);
      assert.equal(r.left, ({85:42, 93:50, 152:108})[x], 'the approach to the planned parking point');
      const step = () => {
        cars.forEach((a, i) => { a.motion[6] = (i - 3) * 7 + r.t * 3 % 7; });
        d.frame(DT, r.t + DT, st.pos.x, st.pos.z);
        if (ag.yard) d.yard(ag, ag.motion, DT);
      };
      test({ d, bus, r, ag, cars, c, step });
    } finally { bus.dispose(); d.dispose(); G.traffic = old; }
  }
  crossing(({ d, bus, ag, step }) => {
    for (let i = 0; i < 7.9 / DT; i++) step();
    assert.equal(bus.phase, 'come', '잠깐의 정체에 미리 내리지 않는다');
    for (let i = 0; i < 1 / DT; i++) step();
    assert.equal(bus.phase, 'out', '계속 막히면 걸어 간다');
    assert.equal(d.stats.arrived, 1); assert.equal(ag.motion[4], 30, '횡단하는 차에 파고들지 않는다');
  });
  crossing(({ d, bus, ag, cars, step }) => {
    for (let i = 0; i < 2.5 / DT; i++) step();
    for (const a of cars) a.active = false;
    ag._who = -1;
    for (let i = 0; i < 6.5 / DT; i++) {
      const v = d.speed(ag, ag.edge, ag.motion[0], 3);
      ag.motion[1] = v; ag.motion[0] += v * DT; ag.motion[4] = ag.motion[0]; step();
    }
    assert.ok(ag.motion[4] > 48 && bus.phase === 'come', '정체가 풀리면 계속 달린다');
  });
  crossing(({ d, bus, r, ag, step }) => {
    r.y = 3;
    for (let i = 0; i < 3 / DT && !r.search; i++) step();
    assert.ok(r.search);
    r.y = 0; // 우회 도중 목표와 같은 높이가 되어도 횡단하는 차를 피하면서 기존 경로를 따른다
    for (let i = 0; i < 400 && r.search; i++) d.by.watch(r, DT);
    assert.ok(ag.yard && ag.yard.by === r);
    const route = ag.yard; step();
    assert.equal(ag.yard, route); assert.equal(bus.phase, 'come');
  });
  // The planned stop is inside the walking radius, but the target starts
  // outside it. One short detour changes that only if the crew has a safe walk.
  for (const blocked of [false,true]) crossing(({ d, bus, r, ag, cars, c, step }) => {
    const m = ag.motion;
    assert.equal(r.x - m[4],63);
    cars.forEach(a => { a.motion[4] = 42.5; });
    if (blocked) c.coll.push = p => Math.abs(p.x - 65) < .3;
    let detour = false, stop;
    for (let i = 0; i < 20 / DT && bus.phase === 'come'; i++) {
      step();
      if (ag.yard?.by === r) detour = true;
      if (detour && m[4] > 33 && !m[1]) stop ??= r.t;
      assert.ok(m[4] + ag.len / 2 <= 42.5 - cars[0].wid / 2, '교차 차량과의 간격');
      if (blocked && d.by.stats.tries > 1) break;
    }
    assert.ok(detour && stop, '처음에는 차로 우회한다');
    if (blocked) {
      assert.equal(bus.phase,'come');
      assert.equal(d.stats.arrived,0);
      assert.ok(d.by.stats.tries > 1,'보행로가 막히면 재탐색한다');
    } else {
      assert.ok(r.t - stop >= 8,'우회한 뒤에도 충분히 정차한다');
      assert.equal(d.by.stats.back,1);
      assert.equal(bus.phase,'out');
      assert.equal(d.stats.arrived,1);
    }
  }, 93);
  // A second crossing blocks the coach after its tail has cleared the
  // start of the bypass. It is aligned again, but still too far to walk.
  crossing(({ d, r, ag, cars, bus, step }) => {
    for (const a of cars) a.motion[4] = 44.7;
    const m = ag.motion;
    let stopped = 0;
    for (let i = 0; i < 300 && !d.by.stats.back && d.by.stats.tries < 2; i++) {
      step();
      if (m[4] > 36 && !m[1]) stopped ||= m[4];
      assert.ok(m[4] + ag.len / 2 <= 44.7 - cars[0].wid / 2, 'cross traffic retains its lane');
    }
    assert.ok(stopped && !m[1] && Math.abs(m[4] - stopped) < .01, 'return without jumping forward');
    assert.equal(d.by.stats.back, 1, 'let ordinary traffic handle the next signal');
    assert.equal(d.by.stats.tries, 1);
    assert.equal(ag.yard, null);
    assert.equal(r.search, null);
    assert.equal(bus.phase, 'come');
    assert.equal(d.stats.arrived, 0, 'still outside walking distance');
  }, 152);

  // The nose stops 12 mm short of a fast crossing. Looking only 200 ms
  // ahead sees an empty lane while the rear bumper is still passing us.
  const { gap } = await import('../public/traffic-ext/bypass.js');
  crossing(({ d, r, ag, cars }) => {
    cars.forEach(({ motion: q }, i) => { q[1] = 15; q[4] = 37.012; q[6] = -27 + i * 7; });
    for (let i = 0; i < 450 && !ag.yard; i++) d.by.watch(r, DT);
    assert.ok(ag.yard?.path);
    const m = ag.motion;
    let retry = false;
    for (let i = 0; i < 46; i++) {
      d.by.watch(r, DT);
      d.yard(ag, m, DT);
      retry ||= !!ag.yard.retry;
      for (const a of cars) {
        const q = a.motion;
        q[6] += q[1] * DT;
        const clearance = gap(m[4], m[6], m[7], m[8], ag.len, ag.wid, q[4], q[6], q[7], q[8], a.len, a.wid);
        assert.ok(clearance >= 0, 'hit a departing rear bumper at step ' + i + ', gap ' + clearance);
      }
    }
    assert.ok(retry && !r.search && m[4] > 30, 'move as soon as the last bumper clears');
  }, 152);
  // The planned stop is still 108 m down the road. A stream of
  // crossing cars may clear between two slices of the next detour search.
  crossing(({ d, r, ag, cars, bus, step }) => {
    for (let i = 0; i < 400 && !ag.yard; i++) step();
    const Y = ag.yard, path = Y?.path;
    assert.ok(path); assert.equal(r.left, 108);
    for (let i = 0; i < 90 && !r.search; i++) step();
    const pending = r.search;
    assert.ok(pending, 'the crossing stayed blocked long enough to replan');
    d.yard(ag, ag.motion, DT);
    assert.equal(ag.motion[4], 30, 'the live collision check still blocks the first step');
    assert.equal(r.search, pending);
    // The last car clears before the path finder gets another slice.
    for (const car of cars) car.motion[6] += 60;
    d.yard(ag, ag.motion, DT);
    assert.ok(ag.motion[4] > 30, 'use the gap without waiting for a new route');
    assert.equal(r.search, null);
    assert.equal(ag.yard.path, path);
    assert.equal(bus.phase, 'come');
    for (const car of cars) car.active = false;
    for (let i = 0; i < 600 && ag.yard; i++) step();
    assert.equal(ag.yard, null);
    assert.equal(d.by.stats.back, 1);
  }, 152);
  // A car stops across the nose during the next search. If the search
  // fails just BEFORE it clears, the coach can still use the live gap.
  for (const next of ['clear', 'blocked', 'moved', 'ended']) crossing(({ d, r, ag, cars, bus, step }) => {
    for (let i = 0; i < 400 && !ag.yard?.retry; i++) step();
    const Y = ag.yard, path = Y?.path, m = ag.motion;
    assert.ok(path && Y.retry && Y.retry === r.search);
    for (const car of cars) car.active = false;
    const blocker = cars[3];
    blocker.active = true;
    blocker.motion[1] = 0; blocker.motion[6] = 2;
    const frame = () => {
      d.frame(DT, r.t + DT, 152, 2);
      if (ag.yard) d.yard(ag, m, DT);
    };
    for (let i = 0; i < 400 && r.search; i++) frame();
    assert.ok(!r.search && r.misses === 1, 'the stopped car closed the replacement route');
    assert.equal(m[4], 30);
    const attempts = d.by.stats.tries;
    blocker.active = next === 'blocked';
    if (next === 'moved' || next === 'ended') {
      if (next === 'moved') r.aim(30, 60);
      else r.state = 'end';
      frame();
      assert.equal(m[4], 30, 'do not set off for a stale destination');
      assert.equal(ag.yard, null, 'handoff to dispatch in the original lane');
      return;
    }
    for (let i = 0; i < 30; i++) frame();
    assert.equal(bus.phase, 'come');
    assert.equal(d.by.stats.tries, attempts, 'no extra search during the wait');
    if (next === 'clear') {
      assert.ok(m[4] > 32, 'resume along the same path when the gap opens after the result');
      assert.equal(ag.yard?.path, path);
      assert.equal(r.misses, 0);
      assert.equal(r.rest, 0);
    } else {
      for (let i = 0; i < 400 && ag.yard; i++) {
        frame();
        assert.equal(m[4], 30, 'never cross the stopped car');
      }
      assert.equal(d.by.stats.tries, attempts + 1);
      assert.equal(ag.yard, null, 'leave the blocked detour on a second failure');
      assert.ok(!Y.trail?.length);
    }
  }, 152);
  crossing(({ d, r, ag, step }) => {
    // If the gap never opens, the replacement still takes over. Several
    // searches while stationary must not create a fictitious reverse path.
    for (let i = 0; i < 400 && !ag.yard; i++) step();
    const Y = ag.yard;
    for (let attempt = 0; attempt < 2; attempt++) {
      const path = Y.path;
      for (let i = 0; i < 90 && !r.search; i++) step();
      assert.ok(r.search);
      for (let i = 0; i < 400 && r.search; i++) d.by.watch(r, DT);
      assert.ok(!r.search && Y.path && Y.path !== path);
      assert.equal(ag.motion[4], 30);
      assert.ok(!Y.trail?.length);
    }
  }, 152);
  for (const [name, change] of [
    ['60m 밖', ({ r }) => { r.x = 90.1; }], ['다른 층', ({ r }) => { r.y = 3; }],
    ['플레이어가 멀어짐', ({ c }) => { c.st.pos.x = 91; }], ['플레이어가 올라감', ({ c }) => { c.st.pos.y = 4; }],
    ['앞문 옆 주차', ({ c }) => { c.agents.push({ active: true, len: 4, wid: 2, motion: [0, 0, 0, 0, 34, 0, 4, 1, 0] }); }],
    ['보행자 양보', ({ ag }) => { ag._who = 1; }], ['회전 중', ({ ag }) => { ag.cv = [1]; }],
    ['이송 중', ({ r }) => { r.carry = true; }], ['벽', ({ c }) => { c.coll.push = p => Math.abs(p.x - 65) < .3; }],
  ]) crossing(ctx => {
    change(ctx);
    for (let i = 0; i < 40 && !ctx.d.by.stats.tries; i++) ctx.step();
    assert.equal(ctx.d.by.stats.tries, 1, name + '이면 우회를 시도한다');
  });
}
