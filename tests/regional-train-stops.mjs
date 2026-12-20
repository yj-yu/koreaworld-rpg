// 지방 열차 정차(public/props-ext/trains.js, V23) 검사. 실제 public/korea/rw_ 선로,승강장 타일을 railways.js가 브라우저처럼 받아 만든다.
//   1) 대전역, 광주송정역(큰 KTX역) 15분: 정거장이 역 가까이 있고, KTX,무궁화가 선다. 도착 때 열차 가운데(첫 차 앞과 끝 차 뒤의 가운데, 차 행렬에서 셈)가
//      승강장 가운데에서 진행 방향으로 0.5 m 안, 옆으로 12 m 안. 서 있는 동안 차가 움직이지 않고, 정확히 120초(0.1초 tick 하나 안) 선 뒤 떠난다.
//      속도는 한 tick에 감속 0.8 m/s², 가속 0.5 m/s²보다 크게 바뀌지 않는다(갑자기 서지 않음). 화물은 서지 않는다.
//   2) 동해선 기장(작은 광역전철역) 15분: 광역 전동차가 30초(또는 무궁화가 60초) 서고 KTX는 작은 역(종류 0)에 서지 않는다.
//   3) 결정성: 대전을 다시 돌리면 도착 목록(시각, 자리, 차종)이 같다.
// 역 좌표는 research/nationsim/data/regional_rail.json(읽기만).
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
const { DECEL, ACCEL, DWELL, EMU_DWELL } = await import('../public/props-ext/trains.js');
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
      const v0 = prevV.get(t); if (v0 !== undefined && (t.v - v0 > (t.acc || ACCEL) * .1 + 1e-6 || v0 - t.v > DECEL * .1 + 1e-6)) R.dvBad++; prevV.set(t, t.v);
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
      if (!w.done && t.dwell === 0) { w.done = 1; if (Math.abs((f - w.f) / 10 - (w.e.kind === "emu" ? EMU_DWELL : DWELL[w.e.k])) > .11) R.dwellBad++; }
    }
  }
  R.spawned = TR.stats.spawned;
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

// 1) 큰 KTX역
for (const nm of ['대전역', '광주송정역']) {
  const R = await site(nm, 900); show(R);
  assert.ok(R.near > 0, `stops at ${nm}`);
  assert.ok(R.arr.some(e => e.kind === 'ktx' && e.k === 2), `a KTX stops at ${nm}`);
  assert.ok(R.arr.some(e => e.kind === 'mugunghwa'), `a Mugunghwa stops at ${nm}`);
  assert.ok(R.arr.filter(e => e.k === 2 && e.kind !== "emu").every(e => e.dwell === 120), "major station dwell 2 min");
  common(R);
  if (nm === '대전역') {
    // 3) 결정성
    const R2 = await site(nm, 900);
    console.log(`[info] ${nm} rerun: ${R2.arr.length} arrivals, same list ${R2.list.join() === R.list.join()}`);
    assert.deepEqual(R2.list, R.list, 'deterministic arrivals');
  }
}
// 2) 작은 역: 동해선 기장
{
  const R = await site('기장', 900); show(R);
  assert.ok(R.near > 0, 'stop at Gijang');
  // 광역전철 노선: 전동차(emu)는 EMU_DWELL초, 무궁화는 1분 선다
  assert.ok(R.arr.some(e => e.kind === 'emu' && e.k === 0 && e.dwell === EMU_DWELL || e.kind === 'mugunghwa' && e.k === 0 && e.dwell === 60), 'a commuter EMU (30 s) or a Mugunghwa (1 min) stops at a small station');
  assert.equal(R.arr.filter(e => e.kind === 'ktx' && e.k === 0).length, 0, 'KTX does not stop at small stations');
  common(R);
}
console.log('[PASS] regional train stops: KTX and Mugunghwa brake to the platform centre (within 0.5 m) at Daejeon and Gwangju-Songjeong, dwell 2 min (Gijang: EMU 30 s or Mugunghwa 1 min), no freight stops, smooth braking, deterministic arrivals');
process.exit(0);
