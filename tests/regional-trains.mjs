// 서울 밖 열차(public/props-ext/trains.js, railways.js가 불러 씀) 검사. 실제 public/korea/rw_ 선로 타일을 railways.js가 브라우저처럼 받아 만든다(기울어진 땅).
//   1) 모양: 차종 6가지 한 기하(꼭짓점 8,000 미만), 메시 1개(그리기 1번), 상표 글자 없음(상자뿐).
//   2) 천안(KTX 경부 회랑) 10분: KTX가 다니고, 차는 모두 선로 위(가운데가 선로 꺾은선 0.6 m 안, 높이는 그 자리 노반 + 0.47 m 레일 윗면에서 0.35 m 안),
//      이웃 차 간격이 차 길이 합의 절반 + 0.8 m에서 1.5 m 안, 같은 편 차끼리 겹침 없음, 한 번에 최대 3편.
//   3) 동해(영동선, 회랑 밖) 10분: KTX 0, 무궁화,화물이 다님.
//   4) 서울 청크 안은 지방 선로가 없어 열차 0.
//   결정성: 천안을 두 번 돌려 차 자리 표본(개수, 위치 해시)이 같음. 시험은 모든 선로 타일로 다시 만든 뒤, 실제 시간으로 돈 열차 rAF를 끄고 reset()한 다음 tick(0.1)만 쓴다.
//   차 가운데는 선로 위 점(방향,기울기만 앞뒤 대차 점)이라 선로 꺾은선 0.6 m 안 검사는 곡선 현(chord) 처짐에 기대지 않는다.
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
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const hAt = (x, z) => 40 + 0.01 * x - 0.006 * z;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function site(la, lo, secs, tod = 'noon') {
  const px = (lo - O.lon) * O.kx, pz = (O.lat - la) * O.kz, scene = new THREE.Scene();
  globalThis.__game = { env: { tod }, weekday: 3 };
  rafOn = true;
  const rw = createRailways({ THREE }, scene, hAt);
  for (let k = 0; k < 400 && !rw.trains?.runs?.length; k++) { rw.update(px, pz); await sleep(10); }
  // 모든 선로 타일이 온 뒤 다시 만든 결과까지 기다림: 선로 길이 합이 30번(0.3 s) 그대로면 끝(일부 타일로 만든 run에서 시작하지 않게)
  const sig = () => (rw.trains?.runs || []).map(r => r.L.toFixed(1)).join();
  for (let k = 0, same = 0, last = ''; k < 600 && same < 30; k++) { rw.update(px, pz); await sleep(10); const s = sig(); same = s === last ? same + 1 : 0; last = s; }
  const TR = rw.trains;
  // 열차 모듈의 rAF는 실제 시간(벽시계)으로 돌았으므로 끄고 처음부터: 이후 tick(0.1)만으로 결정적
  rafOn = false; await sleep(30); TR?.reset();
  const S = { cars: 0, off: 0, offMax: 0, dyMax: 0, gapBad: 0, overlap: 0, maxTrains: 0, frames: 0, hash: 0 };
  if (TR) {
    // 선로 꺾은선(노반 높이 포함)에 가장 가까운 점
    const segs = TR.runs.flatMap(r => r.pts.slice(1).map((b, i) => [r.pts[i], b]));
    const nearest = (x, z) => { let bd = Infinity, by = 0; for (const [a, b] of segs) { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < bd) { bd = d; by = a[2] + (b[2] - a[2]) * t; } } return [bd, by]; };
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    const mesh = TR.mesh, geo = mesh.geometry, parts = geo.attributes.aPart.array;
    const spans = new Map();
    for (let i = 0; i < parts.length; i += 3) {
      assert.ok(parts[i] === parts[i + 1] && parts[i] === parts[i + 2]);
      if (!spans.has(parts[i])) spans.set(parts[i], [i]);
      spans.get(parts[i])[1] = i + 3;
    }
    const gl = { isWebGLRenderer: true };
    const kinds = geo.attributes.iKind, previous = kinds.array.slice();
    for (let f = 0; f < secs * 10; f++) {
      const version = kinds.version;
      TR.tick(0.1);
      assert.equal(kinds.version, version + Number(previous.some((k, i) => k !== kinds.array[i])));
      previous.set(kinds.array);
      S.maxTrains = Math.max(S.maxTrains, TR.trains.length);
      if (f % 20) continue;
      S.frames++;
      for (const m of [mesh, ...mesh.children]) if (m.count) {
        for (const a of [m.instanceMatrix, m.instanceColor]) {
          assert.deepEqual(a.updateRanges, m.count === a.count ? [] : [{ start: 0, count: m.count * a.itemSize }]);
        }
      }
      let first = Infinity, end = 0;
      for (let i = 0; i < mesh.count; i++) {
        const kind = geo.attributes.iKind.array[i];
        if (kind < 0) continue;
        const span = spans.get(kind);
        first = Math.min(first, span[0]); end = Math.max(end, span[1]);
      }
      mesh.onBeforeRender(gl, scene, null, geo, mesh.material);
      assert.equal(geo.drawRange.count, end ? end - first : 0);
      if (end) assert.equal(geo.drawRange.start, first);
      mesh.onAfterRender();
      mesh.onBeforeRender(gl, scene, null, geo, {});
      assert.deepEqual(geo.drawRange, { start: 0, count: Infinity });
      mesh.onAfterRender();
      const pos = [];
      for (let i = 0; i < TR.mesh.count; i++) {
        TR.mesh.getMatrixAt(i, m); m.decompose(p, q, sc); const [d, y] = nearest(p.x, p.z);
        S.cars++; S.offMax = Math.max(S.offMax, d); if (d > 0.6) S.off++; S.dyMax = Math.max(S.dyMax, Math.abs(p.y - (y + .47)));
        pos.push([p.x, p.z]); S.hash = (Math.imul(S.hash, 31) + Math.round(p.x * 100) + Math.imul(Math.round(p.z * 100), 7)) | 0;
      }
      // 같은 편 이웃 차: 화면 순서가 편,차 순서와 같다
      let i0 = 0;
      for (const t of TR.trains) {
        const vis = t.cars.filter(c => { const uc = t.u - c.o; return uc >= c.L * .35 && uc <= t.r.L - c.L * .35; });
        for (let k = 0; k + 1 < vis.length; k++) {
          const a = pos[i0 + k], b = pos[i0 + k + 1], want = vis[k + 1].o - vis[k].o, d = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (Math.abs(d - want) > 1.5) S.gapBad++; if (d < (vis[k].L + vis[k + 1].L) / 2 - .5) S.overlap++;
        }
        i0 += vis.length;
      }
    }
  }
  const out = { TR, S, scene, stats: TR?.stats };
  rw.dispose();
  return out;
}

// 1) + 2) 천안
const A = await site(36.80, 127.15, 600);
assert.ok(A.TR, 'trains module loaded for regional tracks');
const meshes = []; A.scene.traverse(o => { if (o.name === 'regional-trains') meshes.push(o); });
assert.equal(meshes.length, 0, 'train mesh removed on dispose');
const nV = A.TR.mesh.geometry.attributes.position.count;
assert.ok(nV < 8000, `train geometry ${nV} vertices`);
console.log(`[info] Cheonan (KTX Gyeongbu corridor), 10 min: ${A.stats.runs} runs (${A.stats.ktxRuns} on the corridor), spawned ${JSON.stringify(A.stats.spawned)}, up to ${A.S.maxTrains} trains at once; ${A.S.cars} car samples, max ${A.S.offMax.toFixed(2)} m off the track, max ${A.S.dyMax.toFixed(2)} m off rail height, ${A.S.gapBad} bad gaps, ${A.S.overlap} overlaps; ${nV} vertices, 1 mesh`);
assert.ok(A.stats.ktxRuns > 0 && A.stats.spawned.ktx > 0, 'KTX on the Gyeongbu corridor');
assert.ok(A.S.cars > 100, `cars seen (${A.S.cars})`);
assert.equal(A.S.off, 0, 'every car centre within 0.6 m of the track');
assert.ok(A.S.dyMax < 0.35, `cars at rail height (${A.S.dyMax.toFixed(2)} m)`);
assert.equal(A.S.gapBad, 0, 'coupled car spacing');
assert.equal(A.S.overlap, 0, 'no overlapping cars');
assert.ok(A.S.maxTrains <= 3, 'at most 3 trains');

// 결정성(V22): 같은 자리를 다시 돌리면 차 자리 표본이 하나도 다르지 않음(벽시계 rAF 몫,일부 타일 빌드에 기대지 않음)
const A2 = await site(36.80, 127.15, 600);
console.log(`[info] Cheonan rerun: ${A2.S.cars} car samples, hash ${A2.S.hash} (first ${A.S.hash})`);
assert.equal(A2.S.cars, A.S.cars, 'deterministic car samples'); assert.equal(A2.S.hash, A.S.hash, 'deterministic car positions');

// 3) 동해(영동선)
const B = await site(37.49, 129.11, 600, 'night');
console.log(`[info] Donghae (Yeongdong line, off the corridor), 10 min at night: ${B.stats.runs} runs (${B.stats.ktxRuns} corridor), spawned ${JSON.stringify(B.stats.spawned)}; ${B.S.cars} car samples, ${B.S.off} off track, ${B.S.gapBad} bad gaps`);
assert.equal(B.stats.ktxRuns, 0, 'no corridor runs at Donghae');
assert.equal(B.stats.spawned.ktx, 0, 'no KTX off the Gyeongbu/Honam corridor');
assert.ok(B.stats.spawned.mugunghwa + B.stats.spawned.freight >= 3, 'Mugunghwa and freight trains run');
assert.equal(B.S.off + B.S.gapBad + B.S.overlap, 0, 'cars on track, coupled, no overlap');

// 4) 서울 청크 안(시청): 지방 선로 없음
const C = await site(37.5665, 126.978, 30);
assert.ok(!C.TR || C.stats.runs === 0, 'no regional trains in Seoul');
console.log(`[PASS] regional trains: KTX on the Gyeongbu corridor at Cheonan, Mugunghwa and freight on the Yeongdong line, all cars on the rails and coupled, 1 draw call; none in Seoul`);
process.exit(0);
