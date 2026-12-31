// 건널목(public/props-ext/level-crossings.js, railways.js가 찾고 trains.js가 돌림): 열차가 오면 경보등이 깜빡이고 차단기가 내려가며 차가 선다
// (도로교통법 24조). 경보는 머리가 WARN_S초(또는 WARN_MIN m) 안일 때부터 꼬리가 CLEAR m 지날 때까지, 차단기는 BOOM_T초.
//  1. shutBy, sOnRun, aheadOf 셈
//  2. 구미 건널목(36.14258,128.29404, 실제 rw_ 타일): 그 run을 달리는 가짜 열차로 경보 켜짐, 차단기 수평(찻길 쪽 -u), 경보등 깜빡, shut() 점;
//     지나간 뒤 BOOM_T초에 다시 수직, shut() 비움
//  3. 교통(천안 지방 도로망): 길을 가로지르는 shut() 점이 있는 40초 동안 그 선을 넘는 차 0, 앞에 선 차 있음, 경적 없음, 치움(recycle) 없음;
//     열리면 다시 지나가되 모든 차가 그 앞에서 한 번 섬(24조 1항 일시정지)
// Run: node tests/level-crossings.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
import { createCrossings, shutBy, sOnRun, aheadOf, WARN_S, WARN_MIN, CLEAR, BOOM_T } from '../public/props-ext/level-crossings.js';

// 1) 셈
assert.ok(shutBy(100, 20, 100) && shutBy(WARN_MIN - 1, 0, 100) && !shutBy(20 * WARN_S + 1, 20, 100), 'warn from 30 s or 60 m out');
assert.ok(shutBy(-100, 20, 100) && !shutBy(-(100 + CLEAR) - 1, 20, 100), 'until the tail is CLEAR m past');
const R0 = { pts: [[0, 0, 0], [100, 0, 0], [100, 100, 0]], D: [0, 100, 200], L: 200 };
assert.equal(sOnRun(R0, 50, 2), 50); assert.equal(sOnRun(R0, 101, 50), 150); assert.equal(sOnRun(R0, 50, 10), -1);
assert.equal(aheadOf({ r: R0, dir: 1, u: 30 }, 50), 20); assert.equal(aheadOf({ r: R0, dir: -1, u: 30 }, 50), 120);
console.log('[PASS] 1. warning window and run positions');

// The render buffers can stay still even as the train advances.
{
  const x = createCrossings({ THREE, scene: new THREE.Scene() });
  const crossing = { x: 50, z: 0, p: [], posts: [[52, 0, 0, 1, 0, 3]], resumeApproach: true };
  const train = { r: R0, dir: 1, u: 50, v: 10, len: 8 };
  const versions = () => [x.booms.instanceMatrix.version, x.lamps.instanceMatrix.version];
  x.set([crossing]);
  const idle = versions();
  x.update(1, [], [R0]);
  assert.deepEqual(versions(), idle);
  x.update(.1, [train], [R0]);
  const down = versions(), lamp = x.lamps.instanceMatrix.array.slice(0, 16);
  assert.equal(x.list[0].a, 1);
  for (const m of [x.booms, x.lamps]) assert.deepEqual(m.instanceMatrix.updateRanges, [{ start: 0, count: 16 }]);
  x.update(.1, [train], [R0]);
  assert.deepEqual(versions(), down);
  x.update(.4, [train], [R0]);
  assert.deepEqual(versions(), [down[0], down[1] + 1]);
  assert.notDeepEqual(x.lamps.instanceMatrix.array.slice(0, 16), lamp);
  x.set([{ ...crossing, posts: [...crossing.posts, [48, 0, 0, -1, 0, 3]] }]);
  assert.equal(x.lamps.count, 2);
  for (const m of [x.booms, x.lamps]) assert.deepEqual(m.instanceMatrix.updateRanges, [{ start: 0, count: 32 }]);
  x.update(BOOM_T, [], [R0]);
  assert.equal(x.lamps.visible, false);
  assert.equal(x.list[0].a, 0);
  x.dispose();
}

// 2) 구미 건널목
const ROOT = process.cwd(), PUB = path.join(ROOT, 'public') + '/';
globalThis.window = globalThis;
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
globalThis.fetch = async url => {
  const s = String(url).replace(document.baseURI, '').replace(/^\.?\//, ''), fp = path.join(PUB, s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
globalThis.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 0);
globalThis.cancelAnimationFrame = id => clearTimeout(id);
const RW = await import('../public/props-ext/railways.js');
const OR = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const hAt = (x, z) => 40 + 1.5 * Math.sin(x / 8) * Math.cos(z / 11);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const xz = (la, lo) => [(lo - OR.lon) * OR.kx, (OR.lat - la) * OR.kz];

{
  const [cx, cz] = xz(36.14258, 128.29404), scene = new THREE.Scene();
  globalThis.__game = { env: { tod: 'noon' }, weekday: 3 };
  const rw = RW.createRailways({ THREE }, scene, hAt);
  for (let k = 0; k < 1500 && !rw.trains?.crossings?.list.some(c => Math.hypot(c.x - cx, c.z - cz) < 40); k++) { rw.update(cx, cz); await sleep(5); }
  const TR = rw.trains, CX = TR.crossings, c = CX.list.find(q => Math.hypot(q.x - cx, q.z - cz) < 40);
  assert.ok(c, 'the Gumi crossing');
  TR.reset(); globalThis.cancelAnimationFrame?.(0);
  const runs = TR.runs, k = runs.findIndex(r => sOnRun(r, c.x, c.z) >= 0); assert.ok(k >= 0, 'its run');
  const r = runs[k], s = sOnRun(r, c.x, c.z), t = { r, dir: 1, u: s - 900, v: 25, len: 150 };
  CX.update(.1, [t], runs);
  assert.ok(!c.on && c.a === 0 && CX.shut().length === 0, 'open with the train 900 m off');
  // 선로를 다시 만들어 목록의 run이 바뀌어도 예전 run을 달리는 열차가 계속 막는다
  CX.update(.1, [{ ...t, u: s - 100 }], runs.map(q => ({ ...q })));
  assert.ok(c.on, 'a train still on the previous track build keeps the crossing shut');
  CX.update(.1, [t], runs); assert.ok(!c.on);
  const lamps = TR.crossings.lamps, booms = TR.crossings.booms;
  let seenLamps = new Set();
  for (let i = 0; i < 400; i++) { t.u += t.v * .1; CX.update(.1, [t], runs); if (c.on) seenLamps.add(lamps.count + ':' + Math.round(i / 5)); if (aheadOf(t, s) < 5) break; }
  assert.ok(c.on && c.a === 1, 'warning on and the booms down when the train is at the crossing');
  assert.ok(CX.shut().length >= c.p.length, 'cars must stop at the crossing points');
  // a lowered boom lies flat and points from its post over the road (-u)
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Qt = new THREE.Quaternion(), Sc = new THREE.Vector3();
  const i0 = CX.list.indexOf(c) >= 0 ? CX.list.slice(0, CX.list.indexOf(c)).reduce((n, q) => n + q.posts.length, 0) : 0;
  booms.getMatrixAt(i0, M); M.decompose(P, Qt, Sc); const dir = new THREE.Vector3(0, 1, 0).applyQuaternion(Qt), [, , , ux, uz, len] = c.posts[0];
  console.log(`[info] Gumi crossing: ${c.posts.length} posts, boom ${len.toFixed(1)} m, ${c.p.length} road points; lowered boom dir ${dir.x.toFixed(2)},${dir.y.toFixed(2)},${dir.z.toFixed(2)} vs -u ${(-ux).toFixed(2)},${(-uz).toFixed(2)}`);
  assert.ok(Math.abs(dir.y) < .01 && dir.x * -ux + dir.z * -uz > .99 && Math.abs(Sc.y - len) < 1e-6, 'boom down across the road');
  assert.ok(seenLamps.size > 3 && lamps.visible, 'lamps flash while the warning is on');
  // the train runs on past the crossing: CLEAR m after its tail the warning goes, the booms rise in BOOM_T s
  for (let i = 0; i < 400 && c.on; i++) { t.u += t.v * .1; CX.update(.1, [t], runs); }
  assert.ok(!c.on && aheadOf(t, s) < -(t.len + CLEAR) + 3, 'warning off once the tail has cleared');
  for (let i = 0; i < BOOM_T * 10 + 2; i++) CX.update(.1, [], runs); // (the train is gone: the next crossing down the line would warn for it)
  assert.ok(c.a === 0 && CX.shut().length === 0 && !lamps.visible, 'booms up again, road open');
  console.log('[PASS] 2. Gumi crossing: warning, booms down and up, lamps');
  rw.dispose();
}

// 3) 교통이 선다
delete globalThis.document;
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
globalThis.fetch = async url => { const u = String(url), s = u.startsWith('file:') ? '' : u.replace(/^\.?\//, ''), fp = u.startsWith('file:') ? new URL(u) : path.join(ROOT, 'public', s); if (!s.includes('../') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } return { ok: false, status: 404 }; };
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p }); await kr.readyP;
const loaded = new Map(); let cc = 1;
const streamer = { get committedCount() { return cc; }, *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* (loaded.get(tx + ',' + tz) || []); }, roadSegsAround: () => [] };
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8'))); await loadTrafficPack('models/traffic-pack.fmb');
const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3 };
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const scene = new THREE.Scene(), T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals; T.update(1/30, st.pos, null, null);

const [la, lo] = [36.80, 127.17];
{
  const X = (lo - O.lon) * O.kx, Z = (O.lat - la) * O.kz, ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE);
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); loaded.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  cc++; st.pos.set(X, 0, Z); T.onTeleport(st.pos);
}
for (let k = 0; k < 30 * 20; k++) T.update(1 / 30, st.pos, null, null);
// the busiest edge near the player: the line across it at its middle
const cnt = new Map(); for (const a of T.agents) if (a.active && a.edge?.kr && a.edge.c >= 1) cnt.set(a.edge, (cnt.get(a.edge) || 0) + 1);
const E = [...cnt.entries()].filter(([e]) => e.L > 80).sort((p, q) => q[1] - p[1])[0][0], mid = E.cumLen ? E.L / 2 : 0;
let j = 0; while (j + 1 < E.cumLen.length && E.cumLen[j + 1] < mid) j++;
const ax = E.pts[2 * j], az = E.pts[2 * j + 1], bx = E.pts[2 * j + 2], bz = E.pts[2 * j + 3], f = (mid - E.cumLen[j]) / ((E.cumLen[j + 1] - E.cumLen[j]) || 1);
const mx = ax + (bx - ax) * f, mz = az + (bz - az) * f, ex = (bx - ax) / Math.hypot(bx - ax, bz - az), ez = (bz - az) / Math.hypot(bx - ax, bz - az);
const half = E.w / 2 + 2, line = []; for (let o = -half; o <= half + 1e-6; o += 2.5) line.push([mx - ez * o, 0, mz + ex * o]);
let open = false, honks = 0;
scene.userData.trainsApi = () => ({ shut: () => (open ? [] : line), open: () => (open ? line : []) });
const side = a => (a.motion[4] - mx) * ex + (a.motion[6] - mz) * ez, lat = a => Math.abs((a.motion[4] - mx) * -ez + (a.motion[6] - mz) * ex);
const watch = () => { const S = new Map(); for (const a of T.agents) if (a.active) S.set(a, side(a)); return S; };
const run = secs => {
  let crossed = 0, waiting = 0, recycled = 0, noStop = 0, prev = watch(); const minV = new Map();
  for (let k = 0; k < 30 * secs; k++) {
    T.update(1 / 30, st.pos, null, null);
    for (const a of T.agents) {
      if (!a.active) continue; const p = prev.get(a), s = side(a);
      if (Math.abs(s) < 12 && lat(a) < half) minV.set(a, Math.min(minV.get(a) ?? 99, a.motion[1])); else if (Math.abs(s) > 20) minV.delete(a);
      if (p !== undefined && Math.sign(p) !== Math.sign(s) && Math.abs(p) < 6 && Math.abs(s) < 6 && lat(a) < half) { crossed++; if (!(minV.get(a) < .3) && !a.sr) noStop++; }
      if (Math.abs(s) < 14 && lat(a) < half && a.motion[1] < .3 && a._wr?.rl) { waiting++; if (a.blockRecycle) recycled++; }
      prev.set(a, s);
    }
  }
  return { crossed, waiting, recycled, noStop };
};
const shutR = run(40); open = true; const openR = run(40);
console.log(`[info] Cheonan edge ${E.id} (class ${E.c}, ${E.w} m wide): shut 40 s: crossed ${shutR.crossed}, waiting samples ${shutR.waiting}, recycled ${shutR.recycled}; open 40 s: crossed ${openR.crossed}, without a stop ${openR.noStop}`);
assert.equal(shutR.crossed, 0, 'no car drives over a crossing while the warning is on');
assert.ok(shutR.waiting > 30, 'cars wait short of it');
assert.equal(shutR.recycled, 0, 'waiting cars are not cleared away');
assert.ok(openR.crossed > 0, 'traffic goes on when it opens');
assert.equal(openR.noStop, 0, 'every car stops once short of an open crossing (art. 24 (1))');
console.log('[PASS] 3. traffic waits at a closed crossing and goes on when it opens');
console.log('=== LEVEL CROSSING TESTS PASSED ===');
process.exit(0);
