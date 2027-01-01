// 수배 단계별 경찰 대응 (traffic-meta wanted, src/traffic/index.js, public/traffic-ext/police-heli.js)
//  1. ★마다 쫓는 순찰차 수: ★1 2대, ★5 9대(예비 순찰차 포함), 수배가 풀리면 예비 차는 물러남. 경찰특공대 장갑차는 ★3까지 없고 ★4 1대, ★5 2대
//  2. 광화문, 강남에서 시속 80 km로 달아나도 ★3 순찰차가 90초 중 60초 넘게 120 m 안에 있고 수배가 줄지 않음
//     (예전: 순찰차 4대가 엇갈린 뒤 되돌지 못해 강남에서 120 m 안 35초, 광화문에서는 0초에 78초 만에 놓침)
//  3. 차를 세우면 순찰차가 서서 체포하고 takeBust가 그 사건의 최고 ★을 한 번 돌려줌
//  4. ★4: 앞길 300 m 쯤에 순찰차 두 대가 서서 차로를 막음
//  4b. 걸어서 달아나기: 순찰차가 곁에 서서 경찰관 둘이 내려 뛰어서 쫓고, ★3은 테이저건을 쏘고, 손이 닿으면 체포
//  5. 헬기: 낮게(지붕 위 wanted.heliAlt m) 플레이어가 가는 쪽 앞에 들어와 플레이어를 보고, 터널(가림) 안에서는 놓치고, 수배가 내려가면 떠남
// 실행: node tests/wanted-pursuit.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { createPoliceHeli } from '../public/traffic-ext/police-heli.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const B = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
globalThis.fetch = async url => {
  const s = String(url);
  if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => B('public/models/traffic-pack.fmb') };
  if (s.includes('seoul-signals.bin')) return { ok: true, arrayBuffer: async () => B('public/data/seoul-signals.bin') };
  return { ok: false, status: 404 };
};
const meta = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')), WS = meta.wanted;
setTrafficMeta(meta);
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'day' } };
globalThis.dispatchEvent = () => true;
const st = { pos: new THREE.Vector3(), mode: 'drive', yaw: 0, vy: 0, onGround: true, car: { pos: null, yaw: 0, speed: 0 } };
st.car.pos = st.pos;
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const SC = new THREE.Scene(), T = createTrafficManager({ scene: SC, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null, isLowSpec: () => false });
await T.readySignals;
globalThis.__game.traffic = T;
const { edges: E, nodes: N } = T.graph;
const step = n => { for (let i = 0; i < n; i++) T.update(1 / 30, st.pos, st.mode === 'drive' ? st.pos : null, null); };
const cops = T.agents.filter(a => a.police && a.kind === 'police'), vans = T.agents.filter(a => a.kind === 'swat');
const chasing = () => [...cops, ...vans].filter(a => a.pursuit && a.active);

// 1) 대수
assert.equal(cops.length, 4 + WS.reserve, '일반 순찰차 4대 + 예비');
assert.ok(vans.length === WS.swatReserve && vans.every(a => a.police && a.rsv && !a.active), '경찰특공대 장갑차는 예비 칸에서 기다림');
const [X0, Z0] = toXZ(37.5716, 126.9769);
st.pos.set(X0, 0, Z0); T.onTeleport(st.pos); step(30);
T.wanted.add(1); step(2);
await new Promise(r => setTimeout(r, 200)); // 추격 모듈(traffic-ext/pursuit.js)은 처음 수배될 때 받는다
assert.equal(cops.filter(a => a.pursuit).length, WS.units[1], '★1');
for (const lvl of [2, 3, 4]) {
  T.wanted.add(1); step(2);
  assert.equal(cops.filter(a => a.pursuit).length, WS.units[lvl], '★' + lvl);
  assert.equal(vans.filter(a => a.pursuit).length, lvl < 4 ? 0 : 1, '★' + lvl + ' 경찰특공대');
}
T.wanted.add(1); step(2);
assert.equal(vans.filter(a => a.pursuit).length, 2, '★5 경찰특공대');
assert.equal(cops.filter(a => a.pursuit).length, WS.units[5], '★5');
T.wanted.clear(); step(2);
assert.equal([...cops, ...vans].filter(a => a.pursuit).length, 0);

// 2) 달아나기: 그래프를 따라 일정 속도로(갈림길은 정해진 순서의 의사 난수)
function drive(la, lo, L, V, secs, seed = 7) {
  const [X, Z] = toXZ(la, lo);
  st.mode = 'drive'; st.pos.set(X, 0, Z); T.onTeleport(st.pos); T.wanted.clear(); step(30);
  let e = null, bd = Infinity;
  for (const ed of E) { if (!ed.pts || ed.c > 3 || ed.dead) continue; const d = (ed.pts[0] - X) ** 2 + (ed.pts[1] - Z) ** 2; if (d < bd) { bd = d; e = ed; } }
  let s = 0, r = seed, near = 0, lost = false, free = 0, close = 0;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  T.wanted.add(L);
  for (let f = 0; f < secs * 30; f++) {
    s += V / 30;
    while (s >= e.L) { s -= e.L; const outs = N[e.v][3].map(i => E[i]).filter(x => !x.dead && (x.v !== e.u || N[e.v][3].length === 1)); if (!outs.length) { s = e.L; break; } e = outs[Math.floor(rnd() * outs.length)]; }
    const P = e.pts, C = e.cumLen; let i = 1; while (i < C.length - 1 && C[i] < s) i++;
    const t = (s - C[i - 1]) / Math.max(.01, C[i] - C[i - 1]), ax = P[i * 2 - 2], az = P[i * 2 - 1], bx = P[i * 2], bz = P[i * 2 + 1];
    st.pos.set(ax + (bx - ax) * t, 0, az + (bz - az) * t); st.car.yaw = Math.atan2(-(bx - ax), -(bz - az)); st.yaw = st.car.yaw + Math.PI; st.car.speed = V;
    T.update(1 / 30, st.pos, st.pos, null);
    if (f % 30 === 0) { free = Math.max(free, chasing().filter(a => a.fr).length); if (chasing().some(a => Math.hypot(a.motion[4] - st.pos.x, a.motion[6] - st.pos.z) < 15)) close++; if (chasing().some(a => Math.hypot(a.motion[4] - st.pos.x, a.motion[6] - st.pos.z) < 120)) near++; if (T.wanted.level < L) lost = true; }
  }
  return { near, lost, e, s, free, close };
}
for (const [la, lo, name] of [[37.5716, 126.9769, '광화문'], [37.4979, 127.0276, '강남']]) {
  const r = drive(la, lo, 3, 22, 90);
  console.log(`${name} ★3 at 22 m/s: a patrol within 120 m for ${r.near}/90 s, within 15 m for ${r.close} s, off-lane cars up to ${r.free}, level kept: ${!r.lost}`);
  assert.ok(r.near >= 60, `${name}: ${r.near}`);
  // 가까이 붙은 순찰차는 차로를 벗어나 직접 몬다(예전: 차로를 지키며 120 m 안에만 머물렀다)
  assert.ok(r.free >= 1 && r.close >= 20, `${name}: off-lane ${r.free}, close ${r.close}`);
  assert.ok(!r.lost, name);
}

// 3) 서면 체포
{
  // 달아나는 90초 동안 ★이 올라 특공대가 나왔을 수 있다. 이 시험에는 충돌이 없으므로 ★3으로 다시 잡는다(police-chase.mjs가 특공대를 잰다)
  T.wanted.clear(); st.car.speed = 0; step(30); T.wanted.add(3); let t = -1;
  for (let f = 0; f < 45 * 30 && t < 0; f++) { T.update(1 / 30, st.pos, st.pos, null); if (T.wanted.held) t = f / 30; }
  console.log('stopped: arrested after', t, 's');
  assert.ok(t > 0 && t < 45, '45초 안 체포');
  assert.equal(T.wanted.level, 0);
  assert.ok(T.wanted.takeBust() >= 3);
  assert.equal(T.wanted.takeBust(), 0, '한 번만');
  step(60);
}

// 4) ★4 차단선
{
  let rb = 0; // 막 따라붙은 순찰차가 모두 보이는 곳에 있으면 한 대만 앞질러 설 수 있어 여러 길로 달려 본다
  for (const seed of [3, 11, 19, 5, 7, 23, 41, 61]) {
    const [X, Z] = toXZ(37.5665, 126.978);
    st.pos.set(X, 0, Z); T.onTeleport(st.pos); T.wanted.clear(); step(10);
    drive(37.5665, 126.978, 4, 18, 12, seed);
    rb = Math.max(rb, cops.filter(a => a.rb && a.active && a.motion[1] === 0).length);
    if (rb >= 2) break;
  }
  console.log('roadblock cars:', rb);
  assert.ok(rb >= 2, '두 대가 막아 섬');
  T.wanted.clear(); step(30);
}

// 4a) 서 있는 사람: 순찰차는 앞에서 선다. 경찰관 모듈(police-foot.js)은 비동기로 오므로 첫 구간은 순찰차만 있는 상태다
//     (예전: 그 사이 사람을 장애물로 보지 않아 3.6 ~ 17 m/s로 치고 지나갔다)
for (const [la, lo, name] of [[37.5716, 126.9769, '광화문'], [37.4979, 127.0276, '강남'], [37.4812, 126.9527, '서울대입구']]) {
  const [X, Z] = toXZ(la, lo);
  let e = null, bd = Infinity;
  for (const ed of E) { if (!ed.pts || ed.dead || ed.ys) continue; for (let i = 0; i < ed.pts.length; i += 2) { const d = (ed.pts[i] - X) ** 2 + (ed.pts[i + 1] - Z) ** 2; if (d < bd) { bd = d; e = ed; } } }
  const p = e.pts, k = Math.max(1, p.length >> 2);
  st.mode = 'walk'; st.pos.set((p[k * 2 - 2] + p[k * 2]) / 2 + e.w * .2, 0, (p[k * 2 - 1] + p[k * 2 + 1]) / 2);
  T.onTeleport(st.pos); T.wanted.clear(); step(150); T.wanted.add(3);
  let hit = 0, near = Infinity;
  for (let f = 0; f < 30 * 30; f++) { // 기다림 없이 이어 돌려 모듈이 끼어들지 않는다
    T.update(1 / 30, st.pos, null, null);
    for (const a of chasing()) {
      const m = a.motion, dx = st.pos.x - m[4], dz = st.pos.z - m[6], al = dx * m[7] + dz * m[8], l = dx * m[8] - dz * m[7];
      const gap = Math.max(Math.abs(al) - a.len / 2, Math.abs(l) - a.wid / 2);
      near = Math.min(near, gap);
      if (gap < 0.36 && !(m[2] > 0) && m[1] > 2.2) hit++;
    }
  }
  console.log(`${name}: standing on foot at ★3, closest patrol body ${near.toFixed(1)} m`);
  assert.ok(near < 40, 'a patrol comes'); assert.equal(hit, 0, 'no patrol runs over a person who stands still');
}
T.wanted.clear(); step(30);

// 4b) 걸어서 달아나기
{
  const [X, Z] = toXZ(37.5716, 126.9769);
  st.mode = 'walk'; st.pos.set(X, 0, Z); T.onTeleport(st.pos); T.wanted.clear(); step(30);
  T.wanted.add(3);
  const officers = () => SC.children.filter(o => o.name === 'police-officer');
  let first = -1, tased = -1, caught = -1, maxO = 0, minD = Infinity;
  for (let f = 0; f < 120 * 30 && caught < 0; f++) {
    if (!T.wanted.held) st.pos.x += 5 / 30; // 동쪽으로 뛴다(초속 5 m), 붙잡히거나 맞으면 선다
    T.update(1 / 30, st.pos, null, null);
    if (f === 10 || f === 20) await new Promise(r => setTimeout(r, 200)); // pursuit.js, police-foot.js
    const n = officers().length; maxO = Math.max(maxO, n);
    if (n && first < 0) first = f / 30;
    for (const o of officers()) minD = Math.min(minD, Math.hypot(o.position.x - st.pos.x, o.position.z - st.pos.z));
    if (T.wanted.held && tased < 0 && n) tased = f / 30;
    if (T.wanted.level === 0) caught = f / 30;
  }
  console.log(`on foot: officers out at ${first} s (up to ${maxO}), first held at ${tased} s, arrested at ${caught} s, closest ${minD.toFixed(1)} m`);
  assert.ok(first >= 0 && maxO >= 2, '경찰관이 내림');
  assert.ok(caught > 0, '뛰어서 쫓아 체포');
  st.mode = 'drive'; T.wanted.clear(); step(600);
  assert.equal(officers().length, 0, '수배가 풀리면 차로 돌아감');
}

// 4b2) ★4 경찰특공대: 장갑차가 곁에 와서 서고 대원 넷이 내린다. 이때 순찰차는 한 대만 내려 밖에 있는 사람은 여섯을 넘지 않는다
{
  const { createPoliceFoot } = await import('../public/traffic-ext/police-foot.js');
  const run = (lvl, lowSpec) => {
    const car = (kind, slot, z) => { const motion = new Float64Array(14); motion[7] = 1; motion[6] = z; return { kind, motion, slot, wid: kind === 'swat' ? 2.4 : 1.9, fr: true, active: true, pursuit: true }; };
    const list = [car('police', 0, 0), car('police', 1, 6), car('swat', 0, -6)], said = []; let t = 0;
    const foot = createPoliceFoot({ THREE, scene: new THREE.Scene(), heightAt: () => 0, coll, cops: list, T: () => t, WS, unseen: () => true, lifeText: k => k, onToast: k => said.push(k), lowSpec });
    for (let f = 0; f < 5; f++, t += 1 / 30) foot.frame(1 / 30, 25, 0, 0, lvl, null);
    const out = list.map(a => a.ofc?.length || 0), spots = new Set(foot.officers.map(o => o.x.toFixed(1) + ',' + o.z.toFixed(1)));
    assert.equal(spots.size, foot.officers.length, '서로 다른 자리에 내림');
    for (const a of list) a.pursuit = false;
    for (let f = 0; f < 900 && foot.officers.length; f++, t += 1 / 30) foot.frame(1 / 30, 25, 0, 0, 0, null);
    assert.equal(foot.officers.length, 0, '수배가 풀리면 모두 차로 돌아감'); assert.ok(list.every(a => !a.ofc && a.motion[2] < 1));
    foot.dispose(); return [out, said];
  };
  assert.deepEqual(run(4), [[2, 0, 4], ['foot', 'swatFoot']]);
  assert.deepEqual(run(4, true)[0], [2, 0, 2], '저사양');
  assert.deepEqual(run(2)[0].slice(0, 2), [2, 2], '★2는 순찰차 두 대');
}
// 장갑차가 실제로 따라붙는다: ★4로 달아나는 90초 동안
{
  let near = 0, seen = 0; const upd = T.update;
  T.update = (...a) => { upd.apply(T, a); const v = vans.filter(x => x.active && x.pursuit); if (v.length) seen++; if (v.some(x => Math.hypot(x.motion[4] - st.pos.x, x.motion[6] - st.pos.z) < 120)) near++; };
  drive(37.5716, 126.9769, 4, 16, 90); T.update = upd;
  console.log(`★4 at 16 m/s: the SWAT truck is out ${(seen / 30).toFixed(0)} s and within 120 m for ${(near / 30).toFixed(0)} of 90 s`);
  assert.ok(near / 30 > 40, '장갑차가 따라붙음'); T.wanted.clear(); step(60);
  assert.ok(vans.every(a => !a.pursuit), '수배가 풀리면 물러남');
}

// 4c) After a long chase the car can be 70 m behind its officers.
// Use a one-star chase so this distance is independent of taser hits.
{
  const { createPoliceFoot } = await import('../public/traffic-ext/police-foot.js');
  const scene = new THREE.Scene(), dt = 1 / 30, motion = new Float64Array(14);
  motion[7] = 1;
  const patrol = { motion, slot: 0, fr: true, active: true, pursuit: true };
  let t = 0;
  const foot = createPoliceFoot({ THREE, scene, heightAt: () => 0, coll,
    cops: [patrol], T: () => t, WS, unseen: () => false });
  for (let f = 0; f < 390; f++, t += dt) foot.frame(dt, 18 + t * 5, 0, 0, 1, null);
  assert.equal(foot.officers.length, 2);
  assert.ok(foot.officers.every(o => o.x > 69) && motion[2] > 1e5, 'departed patrol must stay parked');
  patrol.pursuit = false;
  const walked = new Set();
  for (let f = 0; f < 600; f++, t += dt) {
    foot.frame(dt, 83, 0, 0, 0, null);
    for (const o of foot.officers) {
      assert.ok(o.v <= 5.6, 'return at most at pursuit speed');
      if (Math.hypot(o.x, o.z) < 5 && o.v <= 2.41) walked.add(o);
    }
  }
  assert.equal(foot.officers.length, 0, 'both officers back within 20 s after a long chase');
  assert.ok(walked.size === 2 && !patrol.ofc && motion[2] < 1, 'both slow down and release the parking brake');
  assert.equal(scene.getObjectByName('police-officer'), undefined);

  // 같은 순찰차의 재출동과 복귀 도중 다시 걸린 수배.
  const tick = () => {
    foot.frame(dt, 18, 0, 0, T.wanted.level, null);
    T.wanted.tick(dt, foot.near, foot.hold);
    t += dt;
  };
  patrol.pursuit = true;
  T.wanted.add(1);
  for (let f = 0; f < 60; f++) tick();
  const team = [...foot.officers];
  assert.equal(team.length, 2, '같은 차에서 두 명이 다시 내림');
  patrol.pursuit = false;
  T.wanted.clear();
  for (let f = 0; f < 24; f++) tick();
  assert.ok(!foot.hold && !foot.near && motion[2] > 1e5, '복귀 중에는 붙잡지 않고 차는 대기');
  patrol.pursuit = true;
  T.wanted.add(1);
  for (let f = 0; f < 240 && T.wanted.level; f++) tick();
  assert.ok(team.includes(foot.hold) && foot.officers.length === 2, '복귀 중이던 조가 그대로 붙잡음');
  assert.equal(T.wanted.takeBust(), 1);
  assert.equal(T.wanted.takeBust(), 0, '한 사건에 한 번만 체포');
  patrol.pursuit = false;
  for (let f = 0; f < 240; f++) tick();
  assert.ok(!foot.officers.length && !patrol.ofc && !T.wanted.held && motion[2] < 1, '다시 복귀 완료');
  foot.dispose();
}

// 4d) 추격하며 돌아간 건물이 순찰차와 경찰관 사이에 남는다.
for (const repeat of [false, true]) {
  const { createPoliceFoot } = await import('../public/traffic-ext/police-foot.js');
  const { Collider } = await import('../src/world.js');
  const building = { x0: 25, x1: 45, z0: -8, z1: 8, top: 9, pts: [25, -8, 45, -8, 45, 8, 25, 8] };
  const wall = new Collider([building]);
  const scene = new THREE.Scene(), dt = 1 / 30, motion = new Float64Array(14);
  motion[7] = 1;
  const patrol = { motion, slot: 0, fr: true, active: true, pursuit: true };
  let t = 0;
  const foot = createPoliceFoot({ THREE, scene, heightAt: () => 0, coll: wall,
    cops: [patrol], T: () => t, WS, unseen: () => false });
  for (let f = 0; f < 390; f++, t += dt) foot.frame(dt, 18 + t * 5, 0, Math.max(-15, Math.min(0, t * 2.5 - 25)), 1, null);
  const team = [...foot.officers], passed = new Set();
  assert.ok(team.length === 2 && team.every(o => o.x > 65), '둘 다 건물을 돌아 추격');
  if (repeat) {
    // 복귀 중 다시 수배됐다가 풀린다. 처음 쫓아갔던 위치까지 되돌아가지 않는다.
    for (const lvl of [0, 1]) {
      patrol.pursuit = !!lvl;
      for (let f = 0; f < 90; f++, t += dt) foot.frame(dt, 83, 0, 0, lvl, null);
    }
    assert.ok(team.every(o => foot.officers.includes(o)), '같은 조가 재추격');
  }
  patrol.pursuit = false;
  for (let f = 0; f < 600 && foot.officers.length; f++, t += dt) {
    const prev = team.map(o => [o.x, o.z]);
    foot.frame(dt, 83, 0, 0, 0, null);
    for (const [i, o] of team.entries()) {
      assert.ok(Math.hypot(o.x - prev[i][0], o.z - prev[i][1]) < .35, '순간 이동하지 않음');
      assert.ok(!wall.push({ x: o.x, z: o.z }, .3, .5), '벽을 뚫지 않음');
      if (o.x > building.x0 && o.x < building.x1 && Math.abs(o.z) > building.z1) passed.add(o);
    }
  }
  assert.equal(passed.size, 2, '둘 모두 건물 바깥을 돌아감');
  assert.ok(!foot.officers.length && !patrol.ofc && motion[2] < 1, '둘 다 복귀하고 순찰차가 다시 움직일 수 있음');
  foot.dispose();
}

// 5) 헬기
{
  const scene = new THREE.Scene(), H = createPoliceHeli({ THREE, scene, heightAt: () => 0, spec: WS });
  let sees = false, t = 0;
  for (; t < 40 && !sees; t += 1 / 30) sees = H.update(1 / 30, 0, 0, 0, true, 0, false);
  console.log('heli on scene after', t.toFixed(1), 's at', H.pos && Math.round(H.pos.y), 'm');
  assert.ok(sees && t < 30);
  assert.ok(H.pos.y > WS.heliAlt * 0.7 && H.pos.y < WS.heliAlt * 2, '높이');
  for (let i = 0; i < 900; i++) sees = H.update(1 / 30, i * 0.6, 0, 0, true, 1, false);
  assert.ok(sees, '따라온다');
  // +x로 18 m/s: 헬기는 플레이어 앞(+x)에 있어 추격 화면 위쪽에 보인다
  console.log('heli ahead of the player by', Math.round(H.pos.x - 539.4), 'm, up', Math.round(H.pos.y), 'm');
  assert.ok(H.pos.x - 539.4 > 50, '앞에 있음');
  assert.equal(H.update(1 / 30, 540, 0, 0, true, 1, true), false, '가리면 놓침');
  for (let i = 0; i < 60 * 30 && H.active; i++) H.update(1 / 30, 540, 0, 0, false, 0, false);
  assert.ok(!H.active, '떠남');
  H.dispose();
}
T.dispose?.();
console.log('wanted-pursuit ok');
