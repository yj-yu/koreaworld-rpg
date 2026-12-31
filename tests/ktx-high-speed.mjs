// 고속선 KTX (public/props-ext/trains.js minRadius, HS_R, HS_V): KTX 회랑 run 가운데 곡선 반경 7,000 m 이상인 고속선에는 KTX만,
//   최고 300 km/h. 예전엔 모든 KTX가 42 m/s(151 km/h)였고 고속선에 무궁화, 화물도 다녔다. 천안아산(고속선) 곡선 반경 15,800~65,800 m,
//   천안역(경부선) 466~3,520 m, 동해(영동선) 485~696 m.
//   기존선 곡선 제한 4.69 sqrt(R) km/h (curveLimits, 철도의 건설기준에 관한 규정 식, 최대 캔트 가정): 천안 경부선 반경 466 m에서 101 km/h.
// Run: node tests/ktx-high-speed.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

const ROOT = process.cwd(), PUB = path.join(ROOT, 'public') + '/';
globalThis.window = globalThis;
// Asan has platforms now, so its departure board draws on a canvas
const ink = new Proxy({}, { get: () => () => {}, set: () => true });
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, createElement: () => ({ getContext: () => ink }) };
globalThis.fetch = async url => {
  const s = String(url).replace(document.baseURI, '').replace(/^\.?\//, ''), fp = path.join(PUB, s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
let rafOn = true;
globalThis.requestAnimationFrame = cb => (rafOn ? setTimeout(() => cb(performance.now()), 0) : 0);
globalThis.cancelAnimationFrame = id => clearTimeout(id);
const { createRailways } = await import('../public/props-ext/railways.js');
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const hAt = (x, z) => 40 + 0.01 * x - 0.006 * z;
const sleep = ms => new Promise(r => setTimeout(r, ms));


const { minRadius, HS_R, HS_V, CURVE_K, CURVE_STEP, rateOf, hsWx } = await import('../public/props-ext/trains.js');
// 열차 수(run마다 한 시간 양방향 합, 경부고속선 평택~오송 2017 하루 176회 등으로 추정): 고속선 6, KTX 회랑 기존선 4.5, 광역전철 6, 그 밖 2
assert.deepEqual([{ hs: 1, ktx: 1 }, { ktx: 1 }, { stops: [{ k: 0 }] }, {}].map(r => Math.round(rateOf(r) * 3600 * 10) / 10), [6, 4.5, 6, 2]);
{ const pts = [], D = []; for (let k = 0; k <= 40; k++) { const a = k * 100 / 1000; pts.push([1000 * Math.sin(a), 1000 * (1 - Math.cos(a)), 0]); D.push(k * 100); }
  const R = minRadius(pts, D, 4000); assert.ok(Math.abs(R - 1000) < 30, `a 1 km circle measures ${R.toFixed(0)} m`);
  const P2 = [[0, 0, 0], [5000, 0, 0]]; assert.equal(minRadius(P2, [0, 5000], 5000), 400 / 1e-6, 'a straight line'); }
assert.equal(hsWx(null), HS_V); assert.equal(Math.round(hsWx({ mode: 'snow', snowCover: 0 }) * 3.6), 230); assert.equal(Math.round(hsWx({ mode: 'snow', snowCover: 1 }) * 3.6), 170);
assert.equal(Math.round(hsWx({ mode: 'clear', liveOn: true, liveData: { windSpeedMs: 16 } }) * 3.6), 170); assert.equal(hsWx({ mode: 'rain', liveOn: true, liveData: { windSpeedMs: 5 } }), HS_V);
console.log('[PASS] 1. curve radius along a run; KTX slows to 230 in snow, 170 in deep snow or a gale');
// Delays use the date as well as the timetable weekday. A wall-clock date
// can leave only stopping services inside a short sample. Replay a
// Wednesday with a stop at Cheonan-Asan and a through train (320).
const realNow = Date.now;
const wednesday = Date.parse('2026-12-23T12:03:00+09:00');
Date.now = () => wednesday;
async function load(la, lo) {
  const px = (lo - O.lon) * O.kx, pz = (O.lat - la) * O.kz, scene = new THREE.Scene(); globalThis.__game = { env: { tod: 'noon' }, hour: 12 + 3 / 60, weekday: 3 };
  rafOn = true; const rw = createRailways({ THREE }, scene, hAt);
  for (let k = 0; k < 400 && !rw.trains?.runs?.length; k++) { rw.update(px, pz); await sleep(10); }
  const sig = () => (rw.trains?.runs || []).map(r => r.L.toFixed(1)).join();
  for (let k = 0, same = 0, last = ''; k < 600 && same < 30; k++) { rw.update(px, pz); await sleep(10); const s = sig(); same = s === last ? same + 1 : 0; last = s; }
  rafOn = false; await sleep(30); return rw;
}
const A = await load(36.794, 127.104), B = await load(36.81, 127.15), C = await load(37.49, 129.12);
const hs = rw => rw.trains.runs.filter(r => r.hs).length;
console.log(`[info] high-speed runs: Cheonan-Asan ${hs(A)} of ${A.trains.runs.length}, Cheonan (Gyeongbu line) ${hs(B)}, Donghae ${hs(C)}`);
assert.ok(hs(A) >= 2 && hs(C) === 0, 'the high-speed line found, not the Yeongdong line');
console.log('[PASS] 2. high-speed line runs');
// Half an hour: trains that call at Cheonan-Asan brake for its platforms, so the full speed shows on one that runs through
const TR = A.trains;
// Stable track geometry does not imply that the timetable tiles have
// arrived. Yield to their requests and to the sliced route matcher before
// the synchronous half-hour replay. Never sample the estimated service.
for (let step = 0; step < 200 && !TR.timetable.list.length; step++) {
  TR.tick(.1);
  await sleep(10);
}
assert.ok(TR.timetable.list.some(p => p.r.hs), 'Cheonan-Asan high-speed timetable ready');
TR.reset();
let vmax = 0, through = 0, stopping = 0, onHs = { ktx: 0, other: 0 };
// Keep the original ten-minute frequency limit throughout the longer speed sample.
// reset() clears the active trains but the spawn counters also include loading.
const counted = () => {
  const { ktx, mugunghwa, freight } = TR.stats.spawned;
  return ktx + mugunghwa + freight;
};
const ticksPerWindow = 6000, history = new Uint32Array(ticksPerWindow);
history.fill(counted());
let peak = 0;
for (let f = 0; f < 3 * ticksPerWindow; f++) {
  TR.tick(0.1);
  const slot = f % ticksPerWindow, total = counted();
  peak = Math.max(peak, total - history[slot]);
  history[slot] = total;
  for (const t of TR.trains) {
    if (!t.r.hs) continue;
    onHs[t.kind === 'ktx' ? 'ktx' : 'other']++;
    vmax = Math.max(vmax, t.v);
    if (t.plan.length) stopping++;
    else through = Math.max(through, t.v);
  }
}
Date.now = realNow;
assert.ok(stopping > 0 && through * 3.6 > 250, 'observe a stop and a fast non-stop service on the same line');
console.log(`[info] Cheonan-Asan 30 min: on the high-speed line ${onHs.ktx} KTX samples, ${onHs.other} other, top speed ${(vmax * 3.6).toFixed(0)} km/h`);
assert.ok(onHs.ktx > 0 && onHs.other === 0 && vmax * 3.6 > 250 && vmax <= HS_V + 1e-6, 'only KTX on the high-speed line, up to 300 km/h');
console.log(`[info] Cheonan-Asan peak trains in any 10 min: ${peak}`);
assert.ok(peak <= 20, 'at most 20 trains in any ten minutes near Cheonan-Asan');
console.log('[PASS] 3. KTX at 300 km/h on the high-speed line');
// 4) 기존선 곡선 제한: 천안 경부선(반경 466 m)에서 열차 머리가 그 자리 제한(4.69 sqrt(R) km/h)을 넘지 않음
//    시계를 빼서 추정 간격의 열차로 본다. 시각표가 제때 도착하면 실제 열차만 드물게 와서 10분 안에 급곡선을 지나는 열차가 없을 수 있다.
delete globalThis.__game.hour;
{ const T2 = B.trains; T2.reset(); let over = 0, n = 0, slow = Infinity, ktxTop = 0;
  for (let f = 0; f < 6000; f++) { T2.tick(0.1); for (const t of T2.trains) { const A = t.r.vl, s = t.dir > 0 ? t.u : t.r.L - t.u; if (!A || s < 0 || s > t.r.L) continue; const l = A[Math.min(A.length - 1, Math.floor(s / CURVE_STEP))]; n++; slow = Math.min(slow, l); if (t.v > l + 0.6) over++; if (t.kind === 'ktx') ktxTop = Math.max(ktxTop, t.v); } }
  console.log(`[info] Cheonan (Gyeongbu line) 10 min: ${n} samples, tightest limit ${(slow * 3.6).toFixed(0)} km/h, over the limit ${over}, KTX top ${(ktxTop * 3.6).toFixed(0)} km/h`);
  assert.ok(n > 0 && over === 0 && slow * 3.6 < 120, 'trains slow for the curves'); }
console.log('[PASS] 4. curve speed limits on the old lines');
process.exit(0);
