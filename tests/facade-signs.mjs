// 외벽 밀착 3D 간판(R17) 단위·실제 서울 청크 회귀 테스트
// 검증 항목:
//  1. 실제 서울 청크(c_0_0 시청·명동, c_1_0 명동, c_7_12 강남·테헤란로, c_-22_14 s_*.json 없음)에서 공중부양 간판 0건
//  2. 모든 간판(실제 상가 + 서울시 조례 폴백)의 외벽 밀착(back=-0.02m, front=+0.16m, wallGap<=0.001m) 및 모서리 초과 0건
//  3. 동일 외벽·동일 층 간판 겹침 0건 · 뒤벽 앵커(자기 건물 내부) 100% · 앞면 이웃 건물 침투 0건
//  4. 실제 상가 우선 보존 + 고아 POI(벽 16m 밖) 공중부양 방지 폐기 + 좁은 외벽 2층 스택
//  5. 서울시 옥외광고물 조례 기준(높이 ≤0.80m, 폭 ≤칸폭 80%) 결정론적 생성 + createSignChunkTask 동등성
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { performance } from 'node:perf_hooks';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { planChunkSigns, buildSignChunkMesh, createSignChunkTask } from '../src/signs.js';

function pip(x, z, P) {
  let ins = false;
  for (let i = 0, n = P.length >> 1, j = n - 1; i < n; j = i++) {
    const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}

// 최소 2D 캔버스 모의 객체 (Node 환경에서 buildSignChunkMesh / createSignChunkTask 정점 검증용)
globalThis.document ??= {
  createElement: () => ({
    width: 0,
    height: 0,
    getContext: () => ({
      fillStyle: '',
      font: '',
      textAlign: '',
      textBaseline: '',
      fillRect() {},
      fillText() {},
    }),
  }),
};

// chunk-worker.js 인프로세스 부팅 및 4개 실제 서울 청크 빌드
let lastMsg = null;
let readyResolve = null;
const ready = new Promise(r => { readyResolve = r; });
const worker = {
  location: { href: 'https://example.test/src/chunk-worker.js' },
  postMessage(v) {
    lastMsg = v;
    if (v.type === 'ready') readyResolve();
  },
};
const origFetch = globalThis.fetch;
globalThis.self = worker;
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const builtChunks = [];
try {
  await import('../src/chunk-worker.js');
  worker.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES } });
  await ready;
  for (const c of [
    { tx: 0, tz: 0, label: 'Myeongdong/CityHall', minReal: 15, expectFallbackOnly: false },
    { tx: 1, tz: 0, label: 'Myeongdong', minReal: 18, expectFallbackOnly: false },
    { tx: 7, tz: 12, label: 'Gangnam/Teheran', minReal: 20, expectFallbackOnly: false },
    { tx: -22, tz: 14, label: 'NoSFile-Commercial', minReal: 0, expectFallbackOnly: true },
  ]) {
    const bin = fs.readFileSync(`public/chunks/c_${c.tx}_${c.tz}.bin`);
    const ab = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength);
    lastMsg = null;
    worker.onmessage({ data: { type: 'build', lod: 'near', buffer: ab } });
    assert.equal(lastMsg?.type, 'built', `chunk (${c.tx},${c.tz}) build failed`);
    const sPath = `public/chunks/s_${c.tx}_${c.tz}.json`;
    const shops = fs.existsSync(sPath) ? JSON.parse(fs.readFileSync(sPath, 'utf8')) : [];
    builtChunks.push({ ...c, built: lastMsg, shops });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}

// 튜플 언팩: [f, t, hw, h, yBot, yTop, floor, catId, name, isReal]
// 면 f: [0:ax, 1:az, 2:bx, 3:bz, 4:y0, 5:st, 6:yT, 7:eT, 8:nx, 9:nz, 10:ux, 11:uz, 12:mx, 13:mz, 14:L, 15:own, 16:isShop]
const summary = [];

for (const c of builtChunks) {
  const { built, shops } = c;
  const gBlds = (built.coll || []).filter(b => b && !b.tank && !b.ledge && b.bx === undefined && b.pts?.length >= 6 && b.k !== undefined);
  const bldSet = new Set(gBlds);
  const ctx = { shop: built.shop, blds: built.coll, heightAt: () => 0, pip };

  const t0 = performance.now();
  const placed = planChunkSigns(shops, ctx);
  const planMs = performance.now() - t0;

  assert.ok(placed.length > 0 && placed.length <= 36, `${c.label}: expected 1..36 signs, got ${placed.length}`);
  assert.ok(planMs < 25, `${c.label}: planChunkSigns too slow (${planMs.toFixed(2)}ms)`);

  // 결정론성 검증
  const placed2 = planChunkSigns(shops, ctx);
  assert.equal(placed2.length, placed.length, `${c.label}: deterministic length mismatch`);
  for (let i = 0; i < placed.length; i++) {
    assert.equal(placed2[i][8], placed[i][8]);
    assert.equal(placed2[i][1], placed[i][1]);
  }

  let realCount = 0;
  let fallbackCount = 0;
  let maxWallGap = 0;
  const byFaceFloor = new Map();

  for (const it of placed) {
    const [f, t, hw, h, yBot, yTop, floor, , name, isReal] = it;
    const [ax, az, , , , eaveTop, nx, nz, ux, uz, L, own, isShop] = f;
    const bx = ax + ux * L, bz = az + uz * L;
    if (isReal) realCount++; else fallbackCount++;

    // 1) 소속 건물 실존 + 공공/한옥 제외 + 지붕 아래
    assert.ok(bldSet.has(own), `${c.label}: sign host building missing from chunk colliders`);
    assert.notEqual(own.k, 7, `${c.label}: public building k=7 should not receive commercial sign`);
    assert.ok(!own.gw, `${c.label}: hanok building should not receive commercial sign`);
    assert.ok(yTop <= eaveTop - 0.44, `${c.label}: sign yTop=${yTop} exceeds eaveTop=${eaveTop}`);
    assert.ok(name && name.length >= 1, `${c.label}: empty sign name`);

    // 2) 모서리 초과 0건
    const pad = isReal ? 0.299 : 0.399;
    assert.ok(t - hw >= pad, `${c.label}: sign overhangs wall start (t=${t}, hw=${hw})`);
    assert.ok(t + hw <= L - pad, `${c.label}: sign overhangs wall end (t=${t}, hw=${hw}, L=${L})`);

    // 3) 서울시 조례 기준 검증 (폴백 간판)
    if (!isReal) {
      assert.ok(isShop, `${c.label}: fallback sign must be on 1F commercial shop face`);
      assert.equal(floor, 1, `${c.label}: fallback sign must be on 1F fascia`);
      assert.ok(h >= 0.70 && h <= 0.80, `${c.label}: fallback sign height ${h} violates Seoul <=0.80m ordinance`);
      const bays = Math.max(1, Math.round(L / 4.5));
      const bayW = L / bays;
      assert.ok(hw * 2 <= bayW * 0.80 + 0.01, `${c.label}: fallback width ${hw * 2} exceeds 80% of bay ${bayW}`);
    }

    // 4) 뒤벽 앵커(건물 내부) + 앞면 비침투(이웃 건물 밖)
    for (const s of [t - hw, t, t + hw]) {
      const px = ax + ux * s, pz = az + uz * s;
      assert.ok(pip(px - nx * 0.18, pz - nz * 0.18, own.pts), `${c.label}: sign back anchor outside host building`);
      for (const ob of gBlds) {
        if (ob === own || ob.top <= yBot) continue;
        const fx = px + nx * 0.25, fz = pz + nz * 0.25;
        if (fx >= ob.x0 && fx <= ob.x1 && fz >= ob.z0 && fz <= ob.z1) {
          assert.ok(!pip(fx, fz, ob.pts), `${c.label}: sign front clips into neighbor building`);
        }
      }
    }

    // 5) 동일 외벽·층 겹침 0건 수집
    const ffKey = `${ax.toFixed(2)},${az.toFixed(2)},${bx.toFixed(2)},${bz.toFixed(2)}:${floor}`;
    let ivs = byFaceFloor.get(ffKey);
    if (!ivs) byFaceFloor.set(ffKey, ivs = []);
    ivs.push([t - hw, t + hw]);
  }

  for (const [ffKey, ivs] of byFaceFloor) {
    ivs.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < ivs.length; i++) {
      const gap = ivs[i][0] - ivs[i - 1][1];
      assert.ok(gap >= 0.34, `${c.label}: overlapping signs on ${ffKey} (gap=${gap.toFixed(3)}m)`);
    }
  }

  if (c.expectFallbackOnly) {
    assert.equal(realCount, 0, `${c.label}: expected 0 real shops`);
    assert.ok(fallbackCount >= 20, `${c.label}: expected >=20 Seoul-guideline fallback signs, got ${fallbackCount}`);
  } else {
    assert.ok(realCount >= c.minReal, `${c.label}: expected >=${c.minReal} real shops preserved, got ${realCount}`);
  }

  // 6) 실제 3D 메시 정점 검증: 20정점/30인덱스 + back=-0.02m, front=+0.16m + 법선/와인딩 정방향
  const mesh = buildSignChunkMesh(shops, () => 0, 0.08, ctx);
  assert.ok(mesh && mesh.userData.isSign && mesh.userData.ownMat, `${c.label}: invalid sign mesh metadata`);
  const pos = mesh.geometry.attributes.position.array;
  const norm = mesh.geometry.attributes.normal.array;
  const idx = mesh.geometry.index.array;
  assert.equal(pos.length, placed.length * 20 * 3, `${c.label}: unexpected vertex count`);
  assert.equal(idx.length, placed.length * 30, `${c.label}: unexpected index count`);

  for (let i = 0; i < placed.length; i++) {
    const f = placed[i][0];
    const ax = f[0], az = f[1], nx = f[6], nz = f[7];
    const baseV = i * 20;
    // 정면 4정점(0..3) → 벽 법선 방향 거리 +0.16m 검증
    for (let k = 0; k < 4; k++) {
      const p = (baseV + k) * 3;
      const sd = (pos[p] - ax) * nx + (pos[p + 2] - az) * nz;
      const err = Math.abs(sd - 0.16);
      if (err > maxWallGap) maxWallGap = err;
      assert.ok(err <= 0.001, `${c.label}: front face distance err=${err} (expected +0.16m)`);
      const ndot = norm[p] * nx + norm[p + 2] * nz;
      assert.ok(ndot > 0.999, `${c.label}: front normal misaligned (dot=${ndot})`);
    }
    // 상단 케이싱 뒤쪽 2정점(6,7) → 벽 안쪽 매립 -0.02m 검증 (틈 0)
    for (const k of [6, 7]) {
      const p = (baseV + k) * 3;
      const sd = (pos[p] - ax) * nx + (pos[p + 2] - az) * nz;
      const err = Math.abs(sd - (-0.02));
      if (err > maxWallGap) maxWallGap = err;
      assert.ok(err <= 0.001, `${c.label}: back rim embed err=${err} (expected -0.02m)`);
    }
    // 정면 쿼드 와인딩 외적 → 외벽 법선 방향 확인 (글자 좌우 반전 방지)
    const p0 = baseV * 3, p1 = (baseV + 1) * 3, p3 = (baseV + 3) * 3;
    const e1x = pos[p1] - pos[p0], e1y = pos[p1 + 1] - pos[p0 + 1], e1z = pos[p1 + 2] - pos[p0 + 2];
    const e2x = pos[p3] - pos[p0], e2y = pos[p3 + 1] - pos[p0 + 1], e2z = pos[p3 + 2] - pos[p0 + 2];
    const cx = e1y * e2z - e1z * e2y;
    const cz = e1x * e2y - e1y * e2x;
    assert.ok(cx * nx + cz * nz > 0, `${c.label}: front quad winding inverted (mirrored text!)`);
  }

  // 7) createSignChunkTask 분할 빌드 동등성 + dispose 무누수 검증 (지연 step-0 계획 포함)
  const task = createSignChunkTask(shops, () => 0, 0.08, ctx);
  assert.ok(task && task.total === 0);
  task.step(0, 1, () => 0.5);
  assert.equal(task.total, placed.length);
  let tMesh = null;
  let steps = 0;
  while (!task.done && steps < 100) {
    tMesh = task.step(Infinity, 4, () => 0.5);
    steps++;
  }
  assert.ok(tMesh && tMesh.geometry.attributes.position.count === placed.length * 20);
  assert.equal(tMesh.material.emissiveIntensity, 0.5);
  task.dispose();
  mesh.geometry.dispose(); mesh.material.map.dispose(); mesh.material.dispose();
  tMesh.geometry.dispose(); tMesh.material.map.dispose(); tMesh.material.dispose();

  summary.push({
    chunk: `(${c.tx},${c.tz}) ${c.label}`,
    total: placed.length,
    real: realCount,
    fallback: fallbackCount,
    droppedOrphans: Math.max(0, shops.length - realCount),
    maxWallGapMm: +(maxWallGap * 1000).toFixed(3),
    planMs: +planMs.toFixed(2),
  });
}

// 8) 고아 POI 공중부양 방지 + 2층 스택 단위 검증
{
  const narrowBld = { pts: [0, 0, 5, 0, 5, 10, 0, 10], x0: 0, z0: 0, x1: 5, z1: 10, top: 14, k: 3 };
  const orphanShops = [[80, 80, 0, 0, '공중부양금지카페'], [-50, -50, 100, 1, '허공편의점']];
  assert.equal(planChunkSigns(orphanShops, { shop: null, blds: [narrowBld], heightAt: () => 0, pip }).length, 0, 'orphan POIs far from walls must be dropped (0 floating signs)');
  assert.equal(buildSignChunkMesh(orphanShops, () => 0, 0.08, null), null, 'missing facade context must never spawn floating signs');
  // 5m 좁은 상가 외벽에 2개 실제 상가 → 1층 + 2층 스택, 겹침 0
  const narrowShop = {
    pos: new Float32Array([0, 0, 10, 5, 0, 10, 5, 4.2, 10, 0, 4.2, 10]),
    norm: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
  };
  const twoShops = [[2.5, 11, 0, 0, '명동칼국수'], [2.5, 11.2, 0, 2, '명동온누리약국']];
  const stacked = planChunkSigns(twoShops, { shop: narrowShop, blds: [narrowBld], heightAt: () => 0, pip });
  assert.equal(stacked.length, 2, 'two shops on narrow tall facade should stack cleanly onto 1F + 2F');
  assert.deepEqual(stacked.map(s => s[6]).sort(), [1, 2]);
}

console.log('[PASS] Facade-flush 3D signage regression (0 floating signs, 0 overhang, 0 overlap):');
for (const s of summary) {
  console.log(`  ${s.chunk}: total=${s.total} (real=${s.real}, fallback=${s.fallback}, droppedOrphans=${s.droppedOrphans}), maxWallGap=${s.maxWallGapMm}mm, plan=${s.planMs}ms`);
}
