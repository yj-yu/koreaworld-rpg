// 사진 명소 구도(F2)가 가까운 가림막을 피하는지(shots-1212-l: 전주 한옥마을에서 한옥 담이 카메라 앞 1~2 m 에 화면 반을 가림).
// public/journey/scenic-core.js clearShot: 화면 폭 부채꼴 광선 5개 + 위아래 2개를 카메라에서 6 m 까지, 가운데 광선은 사람까지 보고
// 막히면 카메라를 올리고 거리를 바꿈. 진짜 청크 충돌체(src/streamer.js ChunkCollider)에 담,건물을 넣어 게임 판정(roofAt, push)으로 확인하고,
// 고른 카메라 자리를 따로(0.25 m 간격) 다시 재서 6 m 안이 맑은지 봄.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const { clearShot, frame, CLEAR_M, PITCH_MAX, MIN_DIST } = await import('../public/journey/scenic-core.js');
const { ChunkCollider } = await import('../src/streamer.js');

// 상자 건물(충돌체 모양: pts 둘레 x,z, 경계, top)
const box = (x0, z0, x1, z1, top) => ({ pts: new Float32Array([x0, z0, x1, z0, x1, z1, x0, z1]), x0, z0, x1, z1, top, name: '' });
const colliderWith = list => { const c = new ChunkCollider(), by = new Map(); for (const b of list) { const k = `${Math.floor(b.x0 / 500)},${Math.floor(b.z0 / 500)}`; (by.get(k) || by.set(k, []).get(k)).push(b); } for (const [k, l] of by) c.setChunk(k, l); return c; };
// 게임과 같은 판정(city-discovery sceneBlocked)
const blockedOf = c => { const t = { x: 0, y: 0, z: 0 }; return (x, y, z) => { if (c.roofAt(x, z, Infinity) > y) return true; t.x = x; t.y = y; t.z = z; const w = c.push(t, 0.3, y); return !!(w && !w.b?._landmark); }; };
const camAt = (T, yaw, p, d) => ({ x: T.x + Math.sin(yaw) * Math.cos(p) * d, y: T.y + Math.sin(p) * d, z: T.z + Math.cos(yaw) * Math.cos(p) * d });
// 따로 재기: clearShot 보다 촘촘한 격자(가로 17 x 세로 9, 세로는 화면 반까지) 광선을 0.25 m 간격으로 6 m 까지, 가운데는 사람까지
const FOV = 65, AR = 16 / 9;
function verify(T, yaw, p, d, blocked, ground = () => 0) {
  const C = camAt(T, yaw, p, d), vf = FOV * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * AR);
  if (blocked(C.x, C.y, C.z)) return 0;
  let free = Infinity;
  for (let i = -8; i <= 8; i++) for (let j = -4; j <= 4; j++) {
    const a = yaw + i / 8 * hf / 2, e = p + j / 8 * vf / 2, ce = Math.cos(e), dx = -Math.sin(a) * ce, dy = -Math.sin(e), dz = -Math.cos(a) * ce;
    const len = i === 0 && j === 0 ? Math.max(CLEAR_M, d - 0.5) : CLEAR_M;
    for (let s = 0.25; s <= len; s += 0.25) { const x = C.x + dx * s, y = C.y + dy * s, z = C.z + dz * s; if (y < ground(x, z)) break; if (blocked(x, y, z)) { free = Math.min(free, s); break; } }
  }
  return free;
}

// 1. 가림막 없음: 그대로
const T = { x: 1000, y: 1.6, z: 1000 }, sight = { x: 1000, z: 700 };
const f0 = frame({ x: T.x, z: T.z }, sight, () => 0);
const none = clearShot(T, f0.yaw, f0.pitch, 7, blockedOf(colliderWith([])), { fov: FOV, aspect: AR, ground: () => 0 });
assert.deepEqual([none.pitch, none.dist, none.clear], [f0.pitch, 7, true], 'nothing nearby: unchanged');
assert.deepEqual(clearShot(T, 1, 0.2, 7, null), { pitch: 0.2, dist: 7, clear: true, steps: 0, free: Infinity }, 'no collider: unchanged');

// 2. 한옥 담: 카메라 오른쪽 1.5 m 에 2.6 m 높이 담(두께 0.4 m, 카메라 앞뒤로 길게) = 1212-l 장면
const C0 = camAt(T, f0.yaw, f0.pitch, 7);
const wall = box(C0.x + 0.9, C0.z - 12, C0.x + 1.3, C0.z + 6, 2.6);
const W = colliderWith([wall]), bW = blockedOf(W);
assert.ok(verify(T, f0.yaw, f0.pitch, 7, bW) < 3, 'the old framing is blocked within 3 m: ' + verify(T, f0.yaw, f0.pitch, 7, bW));
const r1 = clearShot(T, f0.yaw, f0.pitch, 7, bW, { fov: FOV, aspect: AR, ground: () => 0 });
assert.ok(r1.clear && (r1.pitch > f0.pitch || r1.dist !== 7), JSON.stringify(r1));
assert.ok(verify(T, f0.yaw, r1.pitch, r1.dist, bW) >= CLEAR_M, 'independent check: 6 m clear ' + verify(T, f0.yaw, r1.pitch, r1.dist, bW));
assert.ok(r1.pitch <= PITCH_MAX && r1.dist >= MIN_DIST);

// 3. 사람과 카메라 사이 담(뒤 3 m 가로질러, 2.5 m): 위로 넘기거나 가까이
const across = box(T.x - 8, T.z + 2.5, T.x + 8, T.z + 3.0, 2.5);
const fN = frame({ x: T.x, z: T.z }, { x: T.x, z: T.z - 300 }, () => 0);
const bA = blockedOf(colliderWith([across]));
assert.ok(verify(T, fN.yaw, fN.pitch, 7, bA) < 7);
const r2 = clearShot(T, fN.yaw, fN.pitch, 7, bA, { fov: FOV, aspect: AR, ground: () => 0 });
assert.ok(r2.clear && verify(T, fN.yaw, r2.pitch, r2.dist, bA) >= CLEAR_M, JSON.stringify(r2));

// 4. 카메라 자리가 건물 안(뒤 4~10 m 에 8 m 높이 건물): 옮김
const behind = box(T.x - 6, T.z + 4, T.x + 6, T.z + 10, 8);
const bB = blockedOf(colliderWith([behind]));
assert.equal(verify(T, fN.yaw, fN.pitch, 7, bB), 0, 'camera inside a building');
const r3 = clearShot(T, fN.yaw, fN.pitch, 7, bB, { fov: FOV, aspect: AR, ground: () => 0 });
assert.ok(r3.clear && verify(T, fN.yaw, r3.pitch, r3.dist, bB) >= CLEAR_M, JSON.stringify(r3));

// 5. 사방이 높은 건물(좁은 골목 안): 맑은 자리가 없으면 가장 멀리 맑은 자리, 범위 안
const alley = colliderWith([box(T.x - 30, T.z - 30, T.x - 1.2, T.z + 30, 40), box(T.x + 1.2, T.z - 30, T.x + 30, T.z + 30, 40), box(T.x - 1.2, T.z + 6, T.x + 1.2, T.z + 30, 40)]);
const r4 = clearShot(T, fN.yaw, fN.pitch, 7, blockedOf(alley), { fov: FOV, aspect: AR, ground: () => 0 });
assert.ok(!r4.clear && r4.free > 0 && r4.pitch <= PITCH_MAX + 1e-9 && r4.dist >= MIN_DIST, JSON.stringify(r4));
// 땅: 가운데 광선이 언덕에 막히면 올림
const hill = (x, z) => (z > T.z + 2 && z < T.z + 5 ? 4 : 0);
const r5 = clearShot(T, fN.yaw, 0.05, 7, blockedOf(colliderWith([])), { fov: FOV, aspect: AR, ground: hill });
assert.ok(r5.clear && r5.pitch > 0.05, 'hill between camera and player: raised ' + JSON.stringify(r5));

// 6. 게임: 전주 한옥마을 F2, 진짜 충돌체에 담 → 맑은 자리, 끄면 거리 되돌림
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
let poll = null, pm = false;
globalThis.setInterval = (fn, ms) => { if (ms === 500) poll = fn; return { unref() {} }; };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
globalThis.document = { createElement: () => ({ classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, getAttribute: () => null, style: {}, dataset: {}, innerHTML: '', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], appendChild() {} }), getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: c => c === 'photo-mode' && pm } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
const G = { st: { mode: 'walk', pos: { x: 0, y: 0, z: 0 }, camYaw: 0, camPitch: 0.28, camDist: 7 }, env: {}, map: { dest: null }, heightAt: () => 0, camera: { fov: FOV, aspect: AR }, streamer: { collider: null } };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast() {}, toXZ, G });
const sp = cd.scenic.find(s => s.name === '전주 한옥마을'), P = { x: sp.x + 60, z: sp.z + 40 };
const fJ = frame(P, sp, () => 0), TJ = { x: P.x, y: 1.6, z: P.z }, CJ = camAt(TJ, fJ.yaw, fJ.pitch, 7);
// 카메라 오른쪽 1.1 m 담(2.6 m 높이): 바라보는 방향을 따라 0.5 m 상자를 18 m 이어 놓음(방향이 비스듬해도 담 한 줄)
const rx = Math.cos(fJ.yaw), rz = -Math.sin(fJ.yaw), wx = CJ.x + rx * 1.1, wz = CJ.z + rz * 1.1;
const segs = []; for (let s = -9; s <= 9; s += 0.5) { const fx = -Math.sin(fJ.yaw), fz = -Math.cos(fJ.yaw), cx = wx + fx * s, cz = wz + fz * s; segs.push(box(cx - 0.25, cz - 0.25, cx + 0.25, cz + 0.25, 2.6)); }
G.streamer.collider = colliderWith(segs);
const bJ = blockedOf(G.streamer.collider);
assert.ok(verify(TJ, fJ.yaw, fJ.pitch, 7, bJ) < 3, 'Jeonju: plain framing blocked ' + verify(TJ, fJ.yaw, fJ.pitch, 7, bJ));
const tick = () => { G.st.pos.x = P.x; G.st.pos.z = P.z; poll(); };
tick(); pm = true; tick();
const st = G.st;
assert.ok(Math.abs(st.camYaw - fJ.yaw) < 1e-9, 'still faces the sight');
assert.ok(verify(TJ, st.camYaw, st.camPitch, st.camDist, bJ) >= CLEAR_M, `Jeonju: 6 m clear after F2 (pitch ${st.camPitch.toFixed(2)}, dist ${st.camDist})`);
const setDist = st.camDist;
pm = false; tick();
assert.equal(st.camDist, 7, 'camera distance restored after photo mode');
// 사진 모드 중 휠로 바꾸면 그대로 둠
pm = true; tick(); if (st.camDist !== 7) { st.camDist = 11; pm = false; tick(); assert.equal(st.camDist, 11, 'player zoom kept'); } else pm = false;
// 충돌체가 없으면(시작 직후 등) 전처럼 방향만
G.streamer.collider = null; st.camDist = 7; pm = false; tick(); pm = true; tick();
assert.deepEqual([st.camDist, +st.camPitch.toFixed(6)], [7, +fJ.pitch.toFixed(6)]); pm = false; tick();
assert.ok(rd('public/journey/city-discovery.js').includes('c.roofAt(x, z, Infinity) > y') && rd('src/lazy-entry.js').includes('coll.roofAt(x, z, Infinity) > y'), 'same building test as the game shot helper');
assert.ok(!/[\u00b7\u2013\u2014]/.test(rd('public/journey/scenic-core.js')));

console.log(`[PASS] photo occluders: clearShot ray grid (9 across the full view x 5 up and down to half view, every 0.5 m to ${CLEAR_M} m; centre ray to the player) on the real ChunkCollider; hanok wall beside the camera (shots-1212-l) moved to pitch ${r1.pitch.toFixed(2)} dist ${r1.dist}, wall across the view, camera inside a building, hill, alley best effort; independently re-measured 6 m clear; distance restored after photo mode`);
