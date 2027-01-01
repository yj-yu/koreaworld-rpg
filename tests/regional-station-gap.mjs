// 역 구간에서 끊긴 지방 선로 잇기(V25, public/props-ext/railways.js bridgeStationGaps, gpu-a shots-1212-g 1). 동대구역은 rw 타일의 모든 일반 선로가 역 양쪽
// 160~300 m에서 끝나(약 380 m 빔) 정거장이 run 끝(s 0 또는 L)에 놓였고 spawn의 계획 거르기가 늘 빼서 열차가 서지 않았다.
//   1) 잇기 단위: 역 가까이 마주 보는 두 자유 끝(300 m 빔) → 한 조각, 끝점이 정확히 같고 곡선이 매끄럽다. 그 이은 조각으로 buildRuns가 한 run을 만들고,
//      이음매(빔 가운데) 정거장이 run 안쪽에 와 열차 계획에 들어간다. 잇지 않는 경우: 나란한 두 선로(옆으로 4.5 m), 역에서 먼 빔, 빔 안에 이미 선로가 있음, 100 m 미만 빔.
//   2) 실제 동대구 15분: 이은 조각이 있고, 정거장이 run 안쪽, KTX와 무궁화가 선다(열차 가운데가 정거장 점에서 진행 방향 0.5 m 안, 옆 2 m 안: 곡선 위 현 처짐), 2분 서고, 갑자기 서지 않는다.
//   3) 결정성: 동대구를 다시 돌리면 도착 목록이 같다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

const ROOT = process.cwd(), PUB = path.join(ROOT, 'public') + '/';
globalThis.window = globalThis;
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
globalThis.fetch = async url => {
  const s = String(url).replace(document.baseURI, '').replace(/^\.?\//, ''), fp = path.join(PUB, s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
let rafOn = true;
globalThis.requestAnimationFrame = cb => (rafOn ? setTimeout(() => cb(performance.now()), 0) : 0);
globalThis.cancelAnimationFrame = id => clearTimeout(id);
const { createRailways } = await import('../public/props-ext/railways.js');
const { DECEL, ACCEL, DWELL, buildRuns, findStops } = await import('../public/props-ext/trains.js');
const { bridgeStationGaps } = await import('../public/props-ext/railways.js');
const RR = JSON.parse(fs.readFileSync(path.join(ROOT, 'research/nationsim/data/regional_rail.json'), 'utf8'));
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function site(name, secs) {
  const st = RR.stations.find(s => s.name === name), px = (st.lon - O.lon) * O.kx, pz = (O.lat - st.lat) * O.kz, scene = new THREE.Scene();
  globalThis.__game = { env: { tod: 'noon' }, weekday: 3 };
  rafOn = true;
  const rw = createRailways({ THREE }, scene, (x, z) => 40 + 0.004 * x);
  for (let k = 0; k < 400 && !rw.trains?.runs?.length; k++) { rw.update(px, pz); await sleep(10); }
  const sig = () => (rw.trains?.runs || []).map(r => r.L.toFixed(1) + ':' + r.stops?.length).join();
  for (let k = 0, same = 0, last = ''; k < 600 && same < 30; k++) { rw.update(px, pz); await sleep(10); const s = sig(); same = s === last ? same + 1 : 0; last = s; }
  const TR = rw.trains;
  rafOn = false; await sleep(30); TR.reset();
  const R = { name, stops: TR.stats.stops, near: 0, arr: [], alongMax: 0, sideMax: 0, moved: 0, dwellBad: 0, dvBad: 0, list: [] };
  for (const r of TR.runs) for (const q of r.stops) if (Math.hypot(q.x - px, q.z - pz) < 600) R.near++;
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  // 편마다 화면 위 차 가운데(편,차 순서 = 인스턴스 순서)
  const carsOf = () => {
    const out = new Map(); let i0 = 0;
    for (const t of TR.trains) {
      const vis = t.cars.filter(c => { const uc = t.u - c.o; return uc >= c.L * .35 && uc <= t.r.L - c.L * .35; });
      out.set(t, vis.map((c, k) => { TR.mesh.getMatrixAt(i0 + k, m); m.decompose(p, q, sc); return [p.x, p.z, c.L]; })); i0 += vis.length;
    }
    return out;
  };
  let arrived = null; TR.onArrive = e => { arrived = e; };
  const watch = new Map(), prevV = new Map();
  for (let f = 0; f < secs * 10; f++) {
    arrived = null; TR.tick(0.1);
    for (const t of TR.trains) {
      const v0 = prevV.get(t); if (v0 !== undefined && (t.v - v0 > ACCEL * .1 + 1e-6 || v0 - t.v > DECEL * .1 + 1e-6)) R.dvBad++; prevV.set(t, t.v);
    }
    const cs = carsOf();
    if (arrived) {
      const t = TR.trains.find(t => t.dwell > 0 && !watch.has(t)), c = cs.get(t);
      assert.ok(t && c && c.length === t.cars.length, 'arriving train fully on the run');
      const a = c[0], b = c[c.length - 1], fl = Math.hypot(a[0] - b[0], a[1] - b[1]), fx = (a[0] - b[0]) / fl, fz = (a[1] - b[1]) / fl;
      const cx = (a[0] + b[0]) / 2 + fx * (a[2] - b[2]) / 4, cz = (a[1] + b[1]) / 2 + fz * (a[2] - b[2]) / 4, dx = cx - arrived.x, dz = cz - arrived.z;
      R.alongMax = Math.max(R.alongMax, Math.abs(dx * fx + dz * fz)); R.sideMax = Math.max(R.sideMax, Math.abs(dx * fz - dz * fx));
      watch.set(t, { e: arrived, f, c0: JSON.stringify(c) }); R.arr.push(arrived);
      R.list.push(`${arrived.t}:${arrived.kind}:${arrived.k}:${arrived.x.toFixed(1)},${arrived.z.toFixed(1)}`);
    }
    for (const [t, w] of watch) {
      if (!w.done && t.dwell > 0 && f > w.f && JSON.stringify(cs.get(t)) !== w.c0) R.moved++;
      if (!w.done && t.dwell === 0) { w.done = 1; if (Math.abs((f - w.f) / 10 - DWELL[w.e.k]) > .11) R.dwellBad++; }
    }
  }
  R.spawned = TR.stats.spawned; R.bridged = rw.bridged; R.runs = TR.runs; R.px = px; R.pz = pz;
  rw.dispose();
  return R;
}
const show = R => console.log(`[info] ${R.name}: ${R.stops} stops (${R.near} within 600 m), spawned ${JSON.stringify(R.spawned)}, ${R.arr.length} arrivals ${JSON.stringify(R.arr.map(e => e.kind + '/' + e.k + '@' + e.t + 's'))}; centre off the platform centre max ${R.alongMax.toFixed(3)} m along, ${R.sideMax.toFixed(1)} m beside; moved while stopped ${R.moved}, wrong dwell ${R.dwellBad}, harsh speed change ${R.dvBad}`);
const common = R => {
  assert.equal(R.arr.filter(e => e.kind === 'freight').length, 0, 'freight never stops');
  assert.ok(R.alongMax < .5 && R.sideMax < 12, `train centre at the platform centre (${R.alongMax.toFixed(3)} m along, ${R.sideMax.toFixed(1)} m beside)`);
  assert.equal(R.moved, 0, 'no car moves while the train dwells'); assert.equal(R.dwellBad, 0, 'dwell time');
  assert.equal(R.dvBad, 0, 'braking and acceleration within limits');
  for (const e of R.arr) assert.ok(Number.isInteger(Math.round(e.t * 10)) && Math.abs(e.t * 10 - Math.round(e.t * 10)) < 1e-9);
};


// 1) 잇기 단위
{
  const line = (x0, z0, x1, z1, n = 20) => { const p = []; for (let k = 0; k <= n; k++) p.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n, 0.3, 0]); p.kr = 1; return p; };
  const ST = [[1000, 0, 2]];
  const A = line(0, 0, 850, 0), B = line(1150, 0, 2000, 0), out = bridgeStationGaps([[0, A], [0, B]], ST);
  assert.equal(out.length, 1, 'one bridge across a 300 m station gap');
  const q = out[0][1];
  assert.ok(q.est && q.kr && Math.hypot(q[0][0] - 850, q[0][1]) < 1e-9 && Math.hypot(q.at(-1)[0] - 1150, q.at(-1)[1]) < 1e-9, 'bridge ends on the free ends');
  for (let k = 2; k < q.length; k++) { const a = Math.atan2(q[k][1] - q[k - 1][1], q[k][0] - q[k - 1][0]), b = Math.atan2(q[k - 1][1] - q[k - 2][1], q[k - 1][0] - q[k - 2][0]); assert.ok(Math.abs(a - b) < .05, 'smooth bridge'); }
  // 한 run, 이음매 정거장(역 점 = 빔 가운데)이 run 안쪽
  const seg = p => p.map(c => [c[0], c[1], c[2]]), runs = findStops(buildRuns([seg(A), seg(q), seg(B)]), [], ST);
  assert.equal(runs.length, 1, 'one run through the bridged station');
  assert.ok(Math.abs(runs[0].L - 2000) < 1 && runs[0].stops.length === 1 && Math.abs(runs[0].stops[0].s - 1000) < 1, `seam stop inside the run (s ${runs[0].stops[0]?.s})`);
  const lt = 155.2; assert.ok(runs[0].stops[0].s + lt / 2 - lt > 10 && runs[0].stops[0].s + lt / 2 < runs[0].L - 10, 'seam stop passes the spawn plan filter');
  // 끊긴 채면 정거장이 run 끝(예전 동대구)
  const cut = findStops(buildRuns([seg(A), seg(B)]), [], ST);
  assert.ok(cut.every(r => r.stops.every(o => o.s < 1 || o.s > r.L - 1)), 'without the bridge the stop sits at a run end');
  // 잇지 않는 경우
  assert.equal(bridgeStationGaps([[0, line(0, 0, 900, 0)], [0, line(800, 4.5, 2000, 4.5)]], ST).length, 0, 'parallel tracks are not joined');
  assert.equal(bridgeStationGaps([[0, A], [0, B]], [[1000, 3000, 2]]).length, 0, 'no bridge far from a station');
  assert.equal(bridgeStationGaps([[0, A], [0, B], [0, line(700, 2, 1300, 2)]], ST).length, 0, 'no bridge where track already runs');
  assert.equal(bridgeStationGaps([[0, line(0, 0, 950, 0)], [0, line(1030, 0, 2000, 0)]], ST).length, 0, 'gaps under 100 m are left (turnouts, buffer stops)');
  const bent = bridgeStationGaps([[0, A], [0, line(1150, 0, 2000, 400)]], ST);
  assert.equal(bent.length, 0, 'ends that do not face each other are not joined');
  console.log('[info] unit: 300 m station gap bridged into one run with the seam stop inside; parallel, far, occupied, short and bent gaps left');
}

// 2) 실제 동대구
const R = await site('동대구역', 900); show(R);
const nearRuns = R.runs.filter(r => r.stops.some(q => Math.hypot(q.x - R.px, q.z - R.pz) < 300));
const inside = nearRuns.filter(r => r.stops.some(q => q.s > 100 && q.s < r.L - 100));
console.log(`[info] Dongdaegu: ${R.bridged.n} bridged pieces (${R.bridged.pieces.map(q => q.length * 10 - 10 + ' m').join(', ')}), ${nearRuns.length} runs with the stop, ${inside.length} with it inside`);
assert.ok(R.bridged.n >= 4 && R.bridged.n <= 20, `station tracks bridged (${R.bridged.n})`);
assert.ok(inside.length >= 4, 'stop inside the runs');
assert.ok(R.arr.some(e => e.kind === 'ktx' && e.k === 2), 'a KTX stops at Dongdaegu');
assert.ok(R.arr.some(e => e.kind === 'mugunghwa'), 'a Mugunghwa stops at Dongdaegu');
assert.ok(R.arr.every(e => Math.hypot(e.x - R.px, e.z - R.pz) < 250), 'stops at the station');
// 옆 오차: 열차 가운데를 첫,끝 차를 잇는 현으로 셈하므로 이은 곡선(S자) 위에서는 현 처짐만큼(1 m 안) 옆으로 나온다; 승강장 기준(12 m)보다 훨씬 엄격
assert.ok(R.sideMax < 2, `stop point on the track (${R.sideMax.toFixed(2)} m beside)`);
common(R);
// 3) 결정성
const R2 = await site('동대구역', 900);
console.log(`[info] Dongdaegu rerun: ${R2.arr.length} arrivals, same list ${R2.list.join() === R.list.join()}`);
assert.deepEqual(R2.list, R.list, 'deterministic arrivals');
// 다른 역에서 잇기 수(참고)
for (const nm of ['대전역', '광주송정역', '기장']) { const o = await site(nm, 1); console.log(`[info] ${nm}: ${o.bridged.n} bridged pieces`); }
console.log(`[PASS] station gap: free track ends facing across a station are joined by estimated track, so runs pass through Dongdaegu and KTX and Mugunghwa stop there (${R.arr.length} arrivals in 15 min, centre within ${R.alongMax.toFixed(2)} m), deterministic`);
process.exit(0);
