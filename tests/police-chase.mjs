// 차로 달아나는 플레이어를 경찰이 세우는 법 (public/traffic-ext/chase.js, pursuit.js drive, impacts.js, traffic-stop.js).
// 실제 서울 길과 교통, 실제 차 운전(fleet-drive.js)과 충돌로 잰다. 플레이어 차는 글쇠로 길을 따라 몬다.
//  1. 순찰차가 뒤에 붙기 전에는 고지하지 않고, 붙은 뒤 5초마다 세 번. 그동안은 앞을 막거나 밀지 않는다
//  2. 고지 중에 서면(★2까지) 체포되지 않고 순찰차가 뒤에 서서 이야기한다. ★3은 체포
//  3. 서지 않으면 여러 대가 나눠 막아 차를 세우고 체포한다. 그동안 ★이 오른다
//  4. ★4 경찰특공대는 고지 없이 되풀이해 들이받아 차를 터뜨린다
// 실행: node tests/police-chase.mjs [--log]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
const LOG = process.argv.includes('--log'), B = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
globalThis.document = { getElementById: () => null, createElement: () => ({ getContext: () => new Proxy({}, { get: (o, k) => o[k] || (() => {}) }) }) };
globalThis.fetch = async url => {
  const s = String(url), f = s.includes('traffic-pack.fmb') ? 'models/traffic-pack.fmb' : s.includes('fleet') ? 'models/fleet-pack.fmb' : s.includes('seoul-signals.bin') ? 'data/seoul-signals.bin' : null;
  return f ? { ok: true, arrayBuffer: async () => B('public/' + f) } : { ok: false, status: 404 };
};
const { setTrafficMeta } = await import('../src/props/streetlights.js');
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
const { loadTrafficPack } = await import('../src/fleet/models.js');
const { createTrafficManager } = await import('../src/traffic/index.js');
const { RULE, createChase } = await import('../public/traffic-ext/chase.js');
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const meta = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')), WS = meta.wanted;
setTrafficMeta(meta); setFleetSpecs(JSON.parse(fs.readFileSync('public/data/world-static.json')).fleetSpecs);
await loadFleetPack('models/fleet-pack.fmb'); await loadTrafficPack('models/traffic-pack.fmb');
globalThis.dispatchEvent = () => true;

const said = [], coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null }, scene = new THREE.Scene();
const st = { pos: new THREE.Vector3(), mode: 'drive', yaw: 0, vy: 0, onGround: true, car: { pos: new THREE.Vector3(), yaw: 0, speed: 0, fuel: 60 } }, car = st.car, v3 = new THREE.Vector3();
let out = false; const hitBy = []; globalThis.__koopStreetEvents = { post(k, x, z, o) { if (k === 'crash') { hitBy.push(o?.who?.kind); const a = o.who, m = a.motion, s = Math.sin(car.yaw + Math.PI), c = Math.cos(car.yaw + Math.PI), dx = m[4] - car.pos.x, dz = m[6] - car.pos.z; if (LOG) console.log('  crash', a.kind, T.chase?.slotOf(a), 'power', o.power.toFixed(2), 'v', m[1].toFixed(1), 'skid', a.skid && Math.hypot(a.skid.vx, a.skid.vz).toFixed(1), 'f', (dx * s + dz * c).toFixed(1), 'r', (-dx * c + dz * s).toFixed(1), 'head', (m[7] * s + m[8] * c).toFixed(2), 'was', a._lv?.toFixed(1), 'me', car.speed.toFixed(1)); } } };
const fleet = createFleetManager({ scene, st, coll, heightAt: () => 0, clampWorld() {}, onModeChange: m => { if (m === 'wreck') out = true; } });
delete globalThis.document;
globalThis.__game = { env: { tod: 'day' }, fleet, st };
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null, isLowSpec: () => false, onToast: s => said.push(s) });
globalThis.__game.traffic = T; await T.readySignals; await T.readyImpacts; T.readyImpacts;
const { edges: E, nodes: N } = T.graph, cops = T.agents.filter(a => a.kind === 'police'), vans = T.agents.filter(a => a.kind === 'swat'), dt = 1 / 30;
const wait = ms => new Promise(r => setTimeout(r, ms)), gap = a => Math.hypot(a.motion[4] - car.pos.x, a.motion[6] - car.pos.z);
T.wanted.add(1); T.update(dt, st.pos, st.pos, null); await wait(300); T.wanted.clear();

/** 길을 따라 차로 하나쯤 오른쪽으로 달리는 글쇠. plan(t) -> 바라는 속력(m/s). 음수는 서 있기 */
function pilot(seed) {
  let e = null, s = 0, r = seed, bd = Infinity;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (const q of E) { if (!q.pts || q.c > 2 || q.dead || q.L < 60) continue; const d = (q.pts[0] - car.pos.x) ** 2 + (q.pts[1] - car.pos.z) ** 2; if (d < bd) { bd = d; e = q; } }
  const at = (q, d) => { const P = q.pts, C = q.cumLen; let i = 1; while (i < C.length - 1 && C[i] < d) i++; const k = (d - C[i - 1]) / Math.max(.01, C[i] - C[i - 1]), ax = P[i * 2 - 2], az = P[i * 2 - 1], dx = P[i * 2] - ax, dz = P[i * 2 + 1] - az, l = Math.hypot(dx, dz) || 1, w = Math.min(3, q.w * .25); return [ax + dx * k - dz / l * w, az + dz * k + dx / l * w, dx / l, dz / l]; };
  const pick = q => { let best = null, b = -2; for (const i of N[q.v][3]) { const n = E[i]; if (n.dead || !n.pts || n.v === q.u) continue; const k = q.dx1 * n.dx0 + q.dz1 * n.dz0 + rnd() * .3; if (k > b) { b = k; best = n; } } return best; };
  const p = at(e, 5); car.pos.set(p[0], 0, p[1]); car.yaw = Math.atan2(-p[2], -p[3]); let next = pick(e);
  return want => {
    // 지금 자리를 길 위로 옮겨 놓고 앞을 본다
    for (let k = 0; k < 40; k++) { const q = at(e, s); if ((car.pos.x - q[0]) * q[2] + (car.pos.z - q[1]) * q[3] <= 0) break; s += 1; if (s > e.L) { if (!next) break; s -= e.L; e = next; next = pick(e); } }
    const v = Math.abs(car.speed), d = s + 6 + v * .55, g = d < e.L || !next ? at(e, Math.min(d, e.L)) : at(next, Math.min(d - e.L, next.L));
    const a = Math.atan2(-(g[0] - car.pos.x), -(g[1] - car.pos.z)) - car.yaw, turn = Math.atan2(Math.sin(a), Math.cos(a)), K = new Set();
    if (turn > .04) K.add('KeyA'); else if (turn < -.04) K.add('KeyD');
    const goal = Math.abs(turn) > .5 ? Math.min(want, 9) : want; if (want < 0) { if (car.speed > .4) K.add('KeyS'); } else if (car.speed < goal) K.add('KeyW'); else if (car.speed > goal + 2) K.add('KeyS');
    return K;
  };
}
/** 한 판. each(t)가 참이면 끝낸다 */
async function chase({ la = 37.5716, lo = 126.9769, lvl, secs, plan, seed = 7, each, warm = 60 }) {
  T.wanted.clear(); T.wanted.takeBust(); T.wanted.takeEscape(); out = false; const [X, Z] = toXZ(la, lo);
  st.mode = 'drive'; fleet.selectVehicle('sedan_c', true); Object.assign(car, { speed: 0, kickX: 0, kickZ: 0, spin: 0, drift: 0, hp: 100, wrecked: false, fuel: 60 }); car.pos.set(X, 0, Z); fleet.reset?.();
  const P = pilot(seed); T.onTeleport(car.pos); for (let i = 0; i < warm; i++) T.update(dt, st.pos.copy(car.pos), car.pos, null);
  said.length = 0; T.wanted.add(lvl);
  const R = { first: null, calls: [], front: 0, near: 0, peak: lvl, stop: null, bust: 0, halt: null, end: 0, contacts: 0, hits: [], hp: 100 }; let t = 0, hp = 100;
  for (; t < secs; t += dt) {
    hitBy.length = 0; for (const a of T.agents) a._lv = a.motion[1]; fleet.update(dt, car.wrecked ? new Set() : P(plan(t, R)), v3); st.pos.copy(car.pos); st.yaw = car.yaw + Math.PI;
    T.update(dt, st.pos, car.pos, null); if (Math.round(t / dt) % 30 === 0) await null;
    const C = T.chase, on = cops.filter(a => a.active && a.pursuit);
    for (const s of said.splice(0)) { if (/📢/.test(s)) { R.calls.push(+t.toFixed(1)); R.behind ??= Math.min(...on.map(gap)); } (R.said ||= []).push(s); }
    R.peak = Math.max(R.peak, T.wanted.level); if ((car.hp ?? 100) < hp - .5) { R.hits.push([+t.toFixed(1), Math.round(hp - car.hp), hitBy.at(-1) || 'light']); hp = car.hp; }
    const b = T.wanted.takeBust(); if (b) { R.bust = b; R.end = t; break; }
    if (each?.(t, R, C)) break;
    if (LOG && Math.round(t / dt) % 30 === 0) console.log(t.toFixed(0), 'v', car.speed.toFixed(1), 'hp', (car.hp ?? 100).toFixed(0), '★' + T.wanted.level, C?.phase, C?.calm ? 'calm' : '', C?.halt ? 'HALT' : '', on.filter(a => gap(a) < 60).map(a => (C?.slotOf(a) ?? '-') + ':' + gap(a).toFixed(0) + (a.skid ? 'x' : a.fr ? '' : 'L')).join(' '), '|', vans.filter(a => a.active && a.pursuit).map(a => (C?.ramOf(a) || '-') + ':' + gap(a).toFixed(0) + 'v' + a.motion[1].toFixed(0)).join(' '));
  }
  R.end ||= t; R.hp = car.hp ?? 100; return R;
}
const say = (name, R) => console.log(name, JSON.stringify({ ...R, said: undefined })), spread = L => L.slice(1).map((x, i) => x - L[i]);
if (process.argv.includes('--try')) { // node tests/police-chase.mjs --try 별 씨앗 위도 경도 --log
  const [lvl, seed, la, lo] = process.argv.slice(process.argv.indexOf('--try') + 1).map(Number);
  say('★' + lvl, await chase({ lvl, secs: 75, plan: () => 20, seed: seed || 7, each: () => out, la: la || undefined, lo: lo || undefined })); process.exit();
}

// 1, 3) 달아난다: 뒤에 붙은 뒤 5초마다 세 번, 그 전에는 닿지도 앞지르지도 않는다. 그 뒤 가두어 체포한다
for (const [name, la, lo] of [['을지로', 37.5663, 127.0], ['강남', 37.4979, 127.0276]]) {
  let early = 0, ahead = 0;
  const R = await chase({ la, lo, lvl: 3, secs: 75, plan: () => 20, each(t, R, C) {
    if (C?.phase === 'box') return; for (const a of cops) { const m = a.motion; if (!a.active || !a.pursuit || !a.fr) continue; const f = (m[4] - car.pos.x) * -Math.sin(car.yaw) + (m[6] - car.pos.z) * -Math.cos(car.yaw); if (gap(a) < 4) early++; if (f > 3 && gap(a) < 30 && C?.phase === 'call' && t > R.calls[0] + 6) ahead++; }
  } });
  console.log(`${name} ★3: calls at ${R.calls} s with a patrol ${R.behind.toFixed(0)} m behind, arrested at ${R.end.toFixed(0)} s, condition ${R.hp.toFixed(0)}, level up to ${R.peak}`);
  assert.equal(R.calls.length, 3, '세 번'); assert.ok(R.behind < RULE.behind, '붙은 뒤에야 고지한다'); for (const d of spread(R.calls)) assert.ok(Math.abs(d - 5) < .4, '5초마다 ' + d);
  assert.equal(early, 0, '고지하는 동안 밀지 않는다'); assert.equal(ahead, 0, '앞지르지 않는다');
  assert.ok(R.bust >= 3 && R.end > R.calls[2] + 5, '가두어 체포'); assert.ok(R.hp > 40, '살살 밀어 차가 크게 부서지지 않는다');
}

// 3-1) 가두는 동안 맞은편에서 오는 순찰차와 정면으로 부딪치지 않는다
for (const [ahead, seed] of [[45, 7], [70, 7], [100, 7]]) {
  let put = 0, lost = 0, hp = 0;
  const R = await chase({ la: 37.5663, lo: 127.0, lvl: 2, secs: 60, seed, plan: () => 16, each(t, R, C) {
    if (C?.phase !== 'box') return; const a = put ? 0 : cops.find(a => a.active && a.pursuit && a.fr && gap(a) > 9) || cops.find(a => a.active && a.pursuit && a.fr);
    if (a) { const m = a.motion; m[4] = car.pos.x + C.fx * ahead; m[6] = car.pos.z + C.fz * ahead; m[7] = -C.fx; m[8] = -C.fz; m[9] = Math.atan2(-C.fx, -C.fz); m[1] = 18; a.sa = 0; put = t; hp = car.hp ?? 100; }
    if (put) { lost = Math.max(lost, ...R.hits.filter(h => h[0] > put && h[2] === 'police').map(h => h[1]), 0); return t > put + 6; }
  } });
  console.log(`oncoming patrol ${ahead} m ahead: worst single hit ${lost} %`); assert.ok(put && lost < 12, '정면 충돌 없음');
}

// 2) 첫 고지 뒤에 선다. ★3은 시작 시각마다 둘레의 순찰차가 달라 다섯 번 본다: 선 차를 세게 받아 부수지 않고 체포한다
for (const lvl of [2, 3]) {
  if (lvl > WS.talk) {
    const got = [];
    for (const warm of [60, 120, 380, 480, 500]) { let halt = 0; const R = await chase({ la: 37.5663, lo: 127.0, lvl, secs: 60, warm, plan: (t, R) => R.calls.length ? -1 : 18, each(t, R, C) { if (C?.halt) halt = 1; } }); assert.ok(!halt, '★3은 이야기로 끝나지 않는다'); got.push(R.bust); assert.ok(R.hp > 60, `선 차를 세게 받지 않는다: 상태 ${R.hp.toFixed(0)}`); }
    console.log(`★3 stops: arrested with ${got.join(', ')} stars`); assert.ok(got.every(b => b === 3), '★3은 체포: ' + got); continue;
  }
  // 시작 시각마다 앞뒤 순찰차가 다르다. 옆이나 앞에 서거나, 뒤에 섰다가 다른 자리로 돌아 나가면 안 된다
  let halt = null, behind = 0, R = null;
  for (const warm of [60, 180, 480, 380]) {
    halt = null; R = await chase({ la: 37.5663, lo: 127.0, lvl, secs: 60, warm, plan: (t, R) => R.calls.length ? -1 : 18, each(t, R, C) { if (C?.halt) { halt = C.halt; const m = halt.ag.motion; behind = (m[4] - car.pos.x) * Math.sin(car.yaw) + (m[6] - car.pos.z) * Math.cos(car.yaw); return true; } } });
    assert.ok(halt && behind > 5 && behind < 18, `뒤에 선다: ${behind.toFixed(1)} m (${warm})`);
  }
  console.log(`★2 stops after ${R.calls.length} call(s): a patrol parks ${behind.toFixed(1)} m behind at ${R.end.toFixed(0)} s`);
  assert.ok(halt && !R.bust, '체포가 아니라 이야기'); assert.ok(behind > 5 && behind < 18 && halt.ag.motion[1] < .5, '뒤에 선다'); assert.equal(R.calls.length < 3, true);
  for (let i = 0; i < 150; i++) { fleet.update(dt, new Set(), v3); st.pos.copy(car.pos); T.update(dt, st.pos, car.pos, null); } assert.equal(T.wanted.level, 2); assert.equal(T.wanted.takeBust(), 0, '이야기하는 동안 체포 시간이 가지 않는다');
  // 이야기 도중 달아나면 ★이 오르고 다시 쫓는다
  const h = T.chase.halt; for (let i = 0; i < 200 && !h.over; i++) { fleet.update(dt, new Set(['KeyW']), v3); st.pos.copy(car.pos); T.update(dt, st.pos, car.pos, null); }
  assert.ok(h.over && h.why === 'fled'); assert.equal(T.wanted.level, 3); assert.equal(T.chase.phase, 'box');
}

// 4) ★4: 특공대가 되풀이해 들이받아 터뜨린다. 열 번에 한 번은 순찰차들이 먼저 차를 부수므로, 그때는 다른 시각에 한 번 더 본다
for (const [name, la, lo] of [['광화문', 37.5716, 126.9769], ['잠실', 37.5133, 127.1]]) {
  let van = [];
  for (const warm of [60, 150]) {
    const seen = new Set(); let turns = 0, was = '';
    const R = await chase({ la, lo, lvl: 4, secs: 100, warm, plan: () => 18, each(t, R, C) { const s = vans.map(a => C?.ramOf(a) || '').join(); if (s !== was && /charge/.test(s)) turns++; was = s; for (const a of vans) if (C?.ramOf(a)) seen.add(C.ramOf(a)); return out; } });
    van = R.hits.filter(h => h[2] === 'swat');
    console.log(`${name} ★4: hit by the truck ${van.map(h => h[1] + ' % at ' + h[0] + ' s').join(', ')}; states ${[...seen]}, charges ${turns}, wrecked: ${out}`); assert.ok(out, '차가 터진다'); if (van.length) break;
  }
  assert.ok(van.length >= 1, '특공대가 들이받는다');
}

// 4-1) 쫓다가 터진 순찰차: 경찰관이 튕겨 나온 빈 차라 다시 내리지 않는다
{
  let a = null, n = 0;
  await chase({ la: 37.5663, lo: 127.0, lvl: 2, secs: 60, plan: () => 14, each(t, R, C) {
    if (!a && C?.phase === 'box') { a = cops.find(q => q.active && q.pursuit && q.fr && !q.skid && gap(q) < 40); if (a) n = a.spawnN; }
    if (a && a.condition !== 0) { const m = a.motion; a.condition = Math.min(a.condition ?? 100, 12); if (!globalThis.__koopWear.of(a)) { m[4] = car.pos.x + Math.sin(car.yaw) * 4.6; m[6] = car.pos.z + Math.cos(car.yaw) * 4.6; m[7] = -Math.sin(car.yaw); m[8] = -Math.cos(car.yaw); m[9] = car.yaw + Math.PI; m[1] = car.speed + 2; } }
    return a?.condition === 0;
  } });
  assert.ok(a && a.condition === 0 && a.spawnN === n, '쫓던 순찰차가 터진다'); assert.ok(a.flung, '안에 있던 경찰관이 튕겨 나온다');
  st.mode = 'walk'; st.pos.set(a.motion[4] + 5, a.motion[5], a.motion[6]); for (let i = 0; i < 120; i++) { T.update(dt, st.pos, null, null); if (i % 20 === 0) await wait(5); assert.ok(!a.ofc || a.spawnN !== n, '터진 차에서 멀쩡한 경찰관이 또 내리지 않는다'); }
  console.log('a patrol blown up in the chase is left empty');
}

// 5) 달아난 시간만큼 오르는 ★, 자리 나누기 (가짜 차)
{
  const mk = (z, x = 0, kind = 'police') => ({ kind, active: true, pursuit: true, fr: 1, len: 4.8, wid: 1.9, spawnN: 1, motion: Object.assign(new Float64Array(14), { 1: 20, 4: x, 6: z, 8: 1 }) });
  const list = [mk(-9), mk(-20), mk(-30, 3), mk(-40)], stars = [], C = createChase({ cops: list, T: () => 0, WS }), o = { lvl: 1, car: {}, road: true, x: 0, z: 0, fx: 0, fz: 1, vx: 0, vz: 20, sees: true, wanted: { add: n => { stars.push(n); o.lvl += n; } } };
  let t = 0; const go = s => { for (let i = 0; i < s * 30; i++) { t += dt; C.step(dt, o); } };
  go(5); assert.equal(C.calls, 1); go(5); assert.equal(C.calls, 2); go(7); assert.equal(C.phase, 'box');
  assert.deepEqual(list.map(a => C.slotOf(a)).sort(), ['front', 'left', 'rear', 'right'], '네 대면 앞뒤옆');
  go(WS.flee[1] - 2); assert.equal(stars.length, 0); go(3); assert.equal(o.lvl, 2); go(WS.flee[2] + 1); assert.equal(o.lvl, 3); o.sees = false; go(60); assert.equal(o.lvl, 3, '보지 못하는 동안에는 오르지 않는다');
  o.sees = true; go(200); assert.equal(o.lvl, 5); o.lvl = 0; go(.1); assert.equal(C.phase, ''); o.lvl = 1; list.forEach(a => { a.motion[6] = -90; }); go(20); assert.equal(C.calls, 0, '멀리서 오는 동안에는 멈추라고 하지 않는다');
  o.road = false; list[0].motion[6] = -9; go(5); assert.equal(C.calls, 0, '도로 위의 차가 아니면 고지하지 않는다');
}
T.dispose?.();
console.log('police-chase ok'); process.exit(0);
