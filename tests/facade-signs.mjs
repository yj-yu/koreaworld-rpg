// 외벽 밀착 3D 간판 단위,실제 서울 청크 회귀 테스트
// 검증 항목:
//  1. 실제 서울 청크(c_0_0 시청,명동, c_1_0 명동, c_7_12 강남,테헤란로, c_-22_14 s_*.json 없음)에서 공중부양 간판 0건
//  2. 모든 간판(실제 상가 + 서울시 조례 폴백)의 외벽 밀착(back=-0.02m, front=+0.16m, wallGap<=0.001m) 및 모서리 초과 0건
//  3. 동일 외벽,동일 층 간판 겹침 0건, 뒤벽 앵커(자기 건물 내부) 100%, 앞면 이웃 건물 침투 0건
//  4. 실제 상가 우선 보존 + 고아 POI(벽 16m 밖) 공중부양 방지 폐기 + 좁은 외벽 2층 스택
//  5. 서울시 옥외광고물 조례 기준(높이 ≤0.80m, 폭 ≤칸폭 80%) 결정론적 생성 + createSignChunkTask 동등성
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { byCell } from '../src/sign-view.js';
import { performance } from 'node:perf_hooks';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { planChunkSigns, buildSignChunkMesh, createSignChunkTask, countSignVerts, bakeGlyphSign, setSignBrands } from '../src/signs.js';
setSignBrands({}, JSON.parse(fs.readFileSync(new URL('../public/data/sign-brands.json', import.meta.url))).look);
import { cleanSignName } from '../scripts/lib/sign-names.mjs';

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

// chunk-worker.js 인프로세스 부팅 및 실제 서울 청크 빌드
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
    { tx: 0, tz: 0, label: 'Myeongdong/CityHall', minReal: 40, expectFallbackOnly: false },
    { tx: 1, tz: 0, label: 'Myeongdong', minReal: 45, expectFallbackOnly: false },
    { tx: 7, tz: 12, label: 'Gangnam/Teheran', minReal: 45, expectFallbackOnly: false },
    { tx: -10, tz: 2, label: 'Hongdae/Exit9', minReal: 1000, expectFallbackOnly: false },
    { tx: -22, tz: 14, label: 'NoSFile-Commercial', minReal: 0, expectFallbackOnly: true },
  ]) {
    const bin = fs.readFileSync(`public/chunks/c_${c.tx}_${c.tz}.bin`);
    const ab = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength);
    lastMsg = null;
    worker.onmessage({ data: { type: 'build', lod: 'near', buffer: ab } });
    assert.equal(lastMsg?.type, 'built', `chunk (${c.tx},${c.tz}) build failed`);
    const sPath = `public/chunks/s_${c.tx}_${c.tz}.json`;
    const shops = !c.expectFallbackOnly && fs.existsSync(sPath) ? JSON.parse(fs.readFileSync(sPath, 'utf8')) : [];
    builtChunks.push({ ...c, built: lastMsg, shops });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}

// 튜플 언팩: [f, t, hw, h, yBot, yTop, floor, catId, name, isReal]
// 면 f: [0:ax, 1:az, 2:bx, 3:bz, 4:y0, 5:st, 6:yT, 7:eT, 8:nx, 9:nz, 10:ux, 11:uz, 12:mx, 13:mz, 14:L, 15:own, 16:isShop]
// 간판 상호 정리: 지점명 빼고 프랜차이즈는 실제 간판 표기로
for (const [a, b] of [['스타벅스 서울대입구역점', '스타벅스'], ['마님김밥 본점', '마님김밥'], ['정석참치 2호점', '정석참치'], ['씨유영진오피스점', 'CU'], ['지에스25신사 본점', 'GS25'], ['파리바게뜨신길성애점', '파리바게뜨'], ['소용반점', '소용반점'], ['축산사랑정육점', '축산사랑정육점'], ['오디션노래주점', '오디션노래주점']]) assert.equal(cleanSignName(a), b);
const summary = [];

for (const c of builtChunks) {
  const { built, shops } = c;
  const gBlds = (built.coll || []).filter(b => b && !b.tank && !b.ledge && b.bx === undefined && b.pts?.length >= 6 && b.k !== undefined);
  const bldSet = new Set(gBlds);
  const ctx = { shop: built.shop, blds: built.coll, heightAt: () => 0, pip, plain: () => true };
  if (c.expectFallbackOnly) { assert.equal(planChunkSigns(shops, ctx).length, 0, `${c.label}: no fake shop names without real data`); continue; }

  // One warm-up, then best of 5: other tests running in parallel only add time, so the fastest run is the real cost.
  let placed = planChunkSigns(shops, ctx), planMs = Infinity;
  for (let r = 0; r < 5; r++) { const t0 = performance.now(); placed = planChunkSigns(shops, ctx); planMs = Math.min(planMs, performance.now() - t0); }

  assert.ok(placed.length > 0 && placed.filter(it => it[6] < 5).length <= 1200 && placed.length <= 1500, `${c.label}: expected 1..1200 wall signs (+300 projecting/top), got ${placed.length}`);
  assert.ok(planMs < 25, `${c.label}: planChunkSigns too slow (${planMs.toFixed(2)}ms)`);

  // 결정론성 검증
  const placed2 = planChunkSigns(shops, ctx);
  assert.ok(placed.some(p => p[12]), `${c.label}: no small projecting box`);
  for (const plain of [undefined, () => false]) assert.ok(!planChunkSigns(shops, { ...ctx, plain }).some(p => p[12]), `${c.label}: a modelled building keeps its fitted blades`);
  assert.equal(placed2.length, placed.length, `${c.label}: deterministic length mismatch`);
  for (let i = 0; i < placed.length; i++) {
    assert.equal(placed2[i][8], placed[i][8]);
    assert.equal(placed2[i][1], placed[i][1]);
  }

  let realCount = 0;
  let fallbackCount = 0;
  let maxWallGap = 0;
  let windowed = 0;
  const byFaceFloor = new Map(), vCols = new Map();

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

    // A board set over its own window never runs across the pillar into the next shop.
    if (it[14]) {
      const bay = L / Math.max(1, Math.round(L / 4.5));
      assert.equal(Math.floor((t - hw) / bay), Math.floor((t + hw) / bay), `${c.label}: ${name} runs into the next shop`);
      windowed++;
    }

    // 5) 동일 외벽,층 겹침 0건 수집
    // 세로 돌출 간판(fl 5)은 같은 모서리에 층층이 쌓일 수 있으므로 높이 구간도 키에 넣고, 같은 기둥끼리 세로 겹침을 따로 검사
    const ffKey = `${ax.toFixed(2)},${az.toFixed(2)},${bx.toFixed(2)},${bz.toFixed(2)}:${floor}${floor === 5 ? '@' + yBot.toFixed(2) : ''}`;
    if (floor === 5) {
      const ck = `${ax.toFixed(2)},${az.toFixed(2)},${t.toFixed(2)}`;
      let cy = vCols.get(ck);
      if (!cy) vCols.set(ck, cy = []);
      for (const [a, b] of cy) assert.ok(yBot >= b + 0.2 || yTop <= a - 0.2, `${c.label}: stacked vertical signs overlap at ${ck}`);
      cy.push([yBot, yTop]);
    }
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

  if (!c.expectFallbackOnly) assert.ok(windowed > 40, `${c.label}: only ${windowed} boards over their windows`);
  if (c.expectFallbackOnly) {
    assert.equal(realCount, 0, `${c.label}: expected 0 real shops`);
    assert.ok(fallbackCount >= 20, `${c.label}: expected >=20 Seoul-guideline fallback signs, got ${fallbackCount}`);
  } else {
    assert.ok(realCount >= c.minReal, `${c.label}: expected >=${c.minReal} real shops preserved, got ${realCount}`);
  }

  // 6) 공용 글리프 아틀라스 메시 검증: 정점 수 일치 + 모든 정점이 외벽 -0.02m..+0.21m 안 + 정면 쿼드 와인딩/법선 정방향
  const mesh = buildSignChunkMesh(shops, () => 0, 0.08, ctx);
  assert.ok(mesh && mesh.userData.isSign && !mesh.userData.ownMat && mesh.material.userData.shared, `${c.label}: invalid sign mesh metadata`);
  const pos = mesh.geometry.attributes.position.array;
  const norm = Array.from(mesh.geometry.attributes.normal.array, v => v / 127).filter((_, i) => i % 4 < 3);
  byCell(placed); // the mesh keeps the signs of one square of ground together (sign-view.js)
  const [nvAll, niAll] = countSignVerts(placed);
  assert.equal(pos.length, nvAll * 3, `${c.label}: unexpected vertex count`);
  assert.equal(mesh.geometry.index.count, niAll, `${c.label}: unexpected index count`);
  const years = mesh.geometry.attributes.aSgAge;
  if (c.minReal > 1) { let lo = 1, hi = 0; for (let i = 0; i < nvAll; i++) { const y = years.getX(i); lo = Math.min(lo, y); hi = Math.max(hi, y); } assert.ok(lo > 0 && lo < .3 && hi > .8 && hi <= 1, `${c.label}: signs of all ages, ${lo} to ${hi}`); }
  for (const k of ['color', 'uv', 'aSgEm']) assert.equal(mesh.geometry.attributes[k].count, nvAll, `${c.label}: ${k} count`);
  assert.deepEqual(mesh.userData.signInfo.map(s => s[7]), placed.filter(it => it[6] < 5).map(it => it[6]), 'retain the visible floor of each tenant');
  const lg = c.tx === -10 && gBlds.find(b => pip(-4813.4, 1153.2, b.pts));
  if (c.tx === -10) {
    assert.ok(lg, 'LG Palace footprint');
    const tenants = shops.filter(s => pip(s[0], s[1], lg.pts)).map(s => s[4]).sort();
    assert.equal(tenants.length, 11);
    assert.deepEqual(placed.filter(it => it[0][11] === lg && it[6] < 5).map(it => it[8]).sort(), tenants);
    const targets = mesh.userData.signInfo.filter(s => tenants.includes(s[3]));
    for (const name of tenants) assert.ok(targets.some(s => s[3] === name), 'missing interaction target ' + name);
  }
  let medical = 0, pharmacies = 0;
  const finishes = new Set();
  let v0 = 0;
  for (let i = 0; i < placed.length; i++) {
    const f = placed[i][0], [nv] = countSignVerts([placed[i]]);
    const ax = f[0], az = f[1], nx = f[6], nz = f[7];
    // A pharmacy cross consists of two solid, lit quads, independent of
    // the number of text glyphs and the sign's frame or backplate.
    if (placed[i][6] === 1 && placed[i][7] === 2) {
      const { aSgEm, uv, color } = mesh.geometry.attributes, name = placed[i][8];
      let lit = 0;
      for (let q = v0; q < v0 + nv; q += 4)
        if (aSgEm.getX(q) === 1 && uv.getX(q) === uv.getX(q + 1)) lit++;
      assert.equal(lit, name.includes('약국') ? 2 : 0, name);
      if (f[11] === lg) {
        medical++;
        if (lit) pharmacies++;
        finishes.add(color.array.slice(v0 * 3, v0 * 3 + 3).join());
      }
    }
    let fronts = 0;
    for (let v = v0; v < v0 + nv; v++) {
      const p = v * 3, sd = (pos[p] - ax) * nx + (pos[p + 2] - az) * nz;
      // 돌출 세로 간판(fl 5)은 외벽에서 0.12m 띄워 폭 0.5..0.74m 로 내민 판, 그 사이는 벽에 닿는 철물 두 개
      // 작은 돌출 간판(12번 값): 서울시 규정대로 바깥 끝이 벽에서 1m 안
      if (placed[i][12]) { assert.ok(sd >= -0.0211 && sd <= 1, `${c.label}: small box too far from the wall (sd=${sd})`); continue; }
      if (placed[i][6] === 5) { assert.ok(sd >= -0.011 && sd <= 0.861, `${c.label}: projecting sign off bracket (sd=${sd})`); continue; }
      // 불 없는 판 위의 작은 등은 벽에서 0.5m 안까지 나온다
      assert.ok(sd >= -0.0211 && sd <= (pos[p + 1] > placed[i][5] + .05 ? .5 : 0.211), `${c.label}: sign vertex off wall (sd=${sd})`);
      if (sd < -0.019) maxWallGap = Math.max(maxWallGap, Math.abs(sd + 0.02));
    }
    if (placed[i][12]) { assert.ok(placed[i][4] - f[2] >= 3, `${c.label}: small box lower than 3 m`); v0 += nv; continue; }
    if (placed[i][6] === 5) {
      // 양면 글자: 법선이 외벽 접선(+/-)인 쿼드가 글자 수 x 2 이상
      for (let q = v0; q < v0 + nv; q += 4) if (Math.abs(norm[q * 3] * f[8] + norm[q * 3 + 2] * f[9]) > 0.99) fronts++;
      assert.ok(fronts >= [...placed[i][8]].length * 2, `${c.label}: projecting sign missing double-sided text`);
      v0 += nv; continue;
    }
    for (let q = v0; q < v0 + nv; q += 4) {
      const p0 = q * 3;
      if (norm[p0] * nx + norm[p0 + 2] * nz < 0.99) continue;
      fronts++;
      const p1 = (q + 1) * 3, p3 = (q + 3) * 3;
      const e1x = pos[p1] - pos[p0], e1y = pos[p1 + 1] - pos[p0 + 1], e1z = pos[p1 + 2] - pos[p0 + 2];
      const e2x = pos[p3] - pos[p0], e2y = pos[p3 + 1] - pos[p0 + 1], e2z = pos[p3 + 2] - pos[p0 + 2];
      const cx = e1y * e2z - e1z * e2y, cz = e1x * e2y - e1y * e2x;
      if (Math.abs(e1x) + Math.abs(e1z) > 1e-6) assert.ok(cx * nx + cz * nz > 0, `${c.label}: front quad winding inverted (mirrored text!)`);
    }
    assert.ok(fronts >= 2, `${c.label}: sign without front faces`);
    v0 += nv;
  }

  // 7) createSignChunkTask 분할 빌드 동등성 + dispose 무누수 검증 (지연 step-0 계획 포함)
  if (lg) {
    assert.equal(medical, 6);
    assert.equal(pharmacies, 3);
    assert.ok(finishes.size >= 3, 'clinic and pharmacy panels should not all match');
  }
  let checks = 0, most = 0;
  const task = createSignChunkTask(shops, () => 0, 0.08, { ...ctx, plain(b) { checks++; return ctx.plain(b); } });
  assert.ok(task && task.total === 0);
  // 계획도 시간 예산(deadline 0)으로 나뉘어 여러 step에 걸쳐 끝남
  let planSteps = 0;
  while (!task.total && !task.done && planSteps < 20000) {
    checks = 0;
    task.step(0, 1, () => 0.5);
    most = Math.max(most, checks);
    planSteps++;
  }
  assert.ok(most > 0 && most <= 256, c.label + ': model checks in a single sign planning step ' + most);
  assert.ok(planSteps > 1, 'sign planning must be time-sliced');
  assert.equal(task.total, placed.length);
  let tMesh = null;
  let steps = 0;
  while (!task.done && steps < 1000) {
    tMesh = task.step(Infinity, 4, () => 0.5);
    steps++;
  }
  assert.ok(tMesh && tMesh.geometry.attributes.position.count === nvAll);
  assert.equal(tMesh.material, mesh.material, 'all chunks share one sign material');
  for (const k of ['signNames', 'signInfo', 'spots', 'rects']) {
    assert.deepEqual(tMesh.userData[k], mesh.userData[k], `time slicing preserves ${k}`);
  }
  const sphere = tMesh.geometry.boundingSphere.clone();
  tMesh.geometry.computeBoundingSphere();
  assert.deepEqual(sphere, tMesh.geometry.boundingSphere, 'batched bounds match the engine exactly');
  task.dispose();
  mesh.geometry.dispose();
  tMesh.geometry.dispose();

  summary.push({
    chunk: `(${c.tx},${c.tz}) ${c.label}`,
    total: placed.length,
    real: realCount,
    fallback: fallbackCount,
    droppedOrphans: Math.max(0, shops.length - realCount),
    vertical: placed.filter(i => i[6] === 5).length, plaques: placed.filter(i => i[6] === 7), stacked: [...vCols.values()].reduce((a, v) => a + v.length - 1, 0),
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
  // 7*z + yaw was identical for these two signs, reusing a wall
  // 40 m away. The opposite shop must use its own building.
  const other = { ...narrowBld, z0: 40, z1: 50, pts: [0, 40, 5, 40, 5, 50, 0, 50] };
  const pair = planChunkSigns([[2.5, 9, 0, 0, 'A'], [2.5, 49, -280, 0, 'B']],
    { shop: null, blds: [narrowBld, other], heightAt: () => 0, pip });
  for (const [i, b] of [narrowBld, other].entries()) {
    const sign = pair.find(s => s[8] === 'AB'[i] && s[6] < 5);
    assert.equal(sign?.[0][11], b);
  }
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

// The window film and a normal sign share the quad writer. Verify that
// the stripe sits above the film and that only the ink uses glyph UVs.
{
  const wall = [0, 0, 0, 4, 4, 6.5, 0, 1, 1, 0, 12, { glassLobby: true }];
  wall[19] = .27;
  const slot = [wall, 6, 1.75, .7, 4.2, 4.9, 2, 0, '가 가'];
  const b = { v: 0, i: 0, pos: [], norm: [], uv: [], em: [], col: [], idx: [] };
  const atlas = {
    solidUv(a) { a[0] = .1; a[1] = .2; },
    glyph(c) { return c; },
    uv(c, a) { a[0] = .3; a[1] = .4; a[2] = .5; a[3] = .6; },
    adv() { return 1; },
  };
  bakeGlyphSign(b, slot, atlas);
  assert.deepEqual(countSignVerts([slot]), [16, 24]);
  assert.deepEqual([b.v, b.i], [16, 24]);
  for (let i = 0; i < 16; i++) {
    const depth = i < 4 ? .29 : i < 8 ? .299 : .30;
    assert.ok(Math.abs(b.pos[i * 3 + 2] - depth) < 1e-6);
    assert.equal(b.em[i], i < 4 ? 0 : i < 8 ? .6 : 1);
  }
  const atlasAt = a => Array.from(a, v => +(Math.floor(v) / 65535).toFixed(3)); // 16 bits
  assert.deepEqual(atlasAt(b.uv.slice(0, 16)), Array(8).fill([.1, .2]).flat());
  assert.deepEqual(atlasAt(b.uv.slice(16)), Array(2).fill([.3,.6, .5,.6, .5,.4, .3,.4]).flat());
  assert.ok(b.pos[12 * 3] > b.pos[9 * 3], 'keep the space between the two letters');
}

// A mounted sign bridges the light mullions with a closed dark tray.
// Its rear letter layer must stay clear of the front of the tray.
{
  const f = [0, 0, 0, 4, 4, 6.5, 0, 1, 1, 0, 12, { glassLobby: true }];
  f[19] = .27;
  const slot = [f, 6, 1.75, .7, 4.2, 4.9, 6, 0, '한글'];
  function bake(colors = false) {
    const b = { v: 0, i: 0, pos: [], norm: [], uv: [], em: [], col: [], idx: [] };
    bakeGlyphSign(b, slot, { solidUv() {}, glyph() { return {}; }, uv() {}, adv() { return 1; } });
    assert.deepEqual(countSignVerts([slot]), [b.v, b.i]);
    return colors ? b.col : b.pos.filter((_, i) => i % 3 === 2);
  }
  const z = bake(), plate = z.slice(0, 20);
  assert.ok(Math.abs(Math.min(...plate) + .02) < 1e-6 && Math.abs(Math.max(...plate) - .33) < 1e-6);
  assert.ok(Math.min(...z.slice(20)) > Math.max(...plate) + .009);
  f[11].glassLobby = false;
  const ordinary = bake();
  assert.equal(ordinary.length, z.length - 12, 'ordinary walls retain their two flat rails');
  assert.ok(ordinary.slice(0, 8).every(t => Math.abs(t - .30) < 1e-6));

  // At Gateway Tower the window text cleared the mullion but the
  // white-on-white middle character still disappeared at street level.
  slot.splice(6, 3, 2, 4, '동양사진실');
  const plain = bake(), colors = bake(true);
  assert.deepEqual(colors, bake(true), 'the stripe colour must not depend on the last glyph');
  assert.ok(colors[0] > .85 && colors[1] > .83 && colors[2] > .75, 'warm white stripe, linear RGB');
  assert.equal(plain.length, 24, 'a flush window only needs the stripe and five letters');
  f[11].glassLobby = true;
  const decal = bake();
  assert.deepEqual(bake(true).slice(12), colors, 'the dark film cannot tint the lettering or the stripe');
  assert.equal(decal.length, plain.length + 4);
  assert.ok(decal.slice(0, 4).every(t => Math.abs(t - .29) < 1e-6));
  assert.ok(decal.slice(4).every(t => t > .298));
  f[19] = 0;
  assert.deepEqual(bake().map(v => Math.round(v * 1000)), plain.map(v => Math.round(v * 1000) - 270));
}

// A projecting sign has to clear the column beside a shop, and the next
// sign in the stack has to clear the canopy. The shop stays in its bay.
{
  const host = {pts:[0,0,24,0,24,10,0,10], x0:0,x1:24,z0:0,z1:10,top:36,k:3};
  const shop = {
    pos: new Float32Array([0,0,10,24,0,10,24,4.2,10,0,4.2,10]),
    norm: new Float32Array([0,0,1,0,0,1,0,0,1,0,0,1]),
  };
  const rows = ['가나의원','다라안경','동경약국','영주개발','차홍룸','가람부동산']
    .map((name,i) => [5+i%5*3,10.1,0,0,name]);
  const plan = cm => planChunkSigns(rows, {shop, blds:[host], heightAt:()=>0, pip, signMountCm:{'0,100':cm}});
  const before = plan([28,0,0]), after = plan([28,0,0,0,[58,320,660]]);
  const wall = signs => signs.filter(s => s[6] !== 5).map(s => s.slice(1));
  assert.deepEqual(wall(after), wall(before));
  const blades = signs => signs.filter(s => s[6] === 5);
  const [first, next] = blades(after), [oldFirst, oldNext] = blades(before);
  assert.equal(first[1], next[1]);
  assert.equal(first[4], oldFirst[4]);
  assert.ok(oldNext[4] < first[0][3]+3.2 && oldNext[5] > first[0][3]+3.2);
  assert.equal(next[4], first[0][3]+6.6, 'move only the upper blade past the canopy');
  function tip(slot) {
    const b = {v:0,i:0,pos:[],norm:[],uv:[],em:[],col:[],idx:[]};
    bakeGlyphSign(b, slot, {solidUv(){}, glyph(){return {};}, uv(){}, adv(){return 1;}});
    assert.deepEqual(countSignVerts([slot]), [b.v,b.i]);
    return Math.max(...b.pos.filter((_,i) => i%3 === 2));
  }
  assert.ok(Math.abs(tip(first)-tip(oldFirst)-.30) < 1e-5);
  // A numeric width on a glass lobby and a separate column mount
  // are both encoded at index 4. Neither may change the other's tip.
  const glass = { ...host, glassLobby:true };
  const front = cm => blades(planChunkSigns(rows, {shop, blds:[glass], heightAt:()=>0, pip,
    signMountCm:{'0,100':cm}}))[0];
  const plain = front([28,0,0,120]);
  const narrow = front([28,0,0,120,47,36]);
  const column = front([28,0,0,0,[58,320,660]]);
  const tallColumn = front([28,0,0,120,[58,320,660]]);
  assert.equal(tallColumn[0][21], 1.2);
  assert.equal(tip(tallColumn), tip(column));
  assert.ok(Math.abs(tip(narrow)-tip(plain)+.15) < 1e-5);
  assert.ok(Math.abs(tip(column)-tip(plain)-.30) < 1e-5);
  assert.equal(tip(column),tip(first));
}

// An uphill wall can lose its sign band when a streamable high-rise
// replaces the upper storeys. Its downhill wall still has two safe rows.
{
  const host = {
    x0: 0, x1: 38, z0: 0, z1: 60, pts: [0, 0, 38, 0, 38, 60, 0, 60], top: 6.5, k: 3,
    glassLobby: true, porch: [38, 30, 6.5],
  };
  const layout = (blds, x, maxSigns = 400, hill = () => 3) => {
    const shops = Array.from({ length: 18 }, (_, i) => [x, 30, 0, 0, '상업시설상호' + i]);
    return planChunkSigns(shops, { blds, heightAt: (u, z) => u < 5 ? hill(z) : 0, pip, maxSigns }).filter(s => s[6] < 5);
  };
  const panels = layout([host], 15);
  assert.equal(new Set(panels.map(s => s[8])).size, 18);
  assert.ok(panels.some(s => s[6] === 2));
  for (const [f, t, hw, , bot, top] of panels) {
    assert.equal(f[11], host);
    assert.equal(f[0] + f[8] * t, 38);
    assert.ok(Math.abs(f[1] + f[9] * t - 30) - hw >= 6.5, 'keep the lobby free');
    assert.ok(bot >= 2.6 && top <= 6.5 - .65);
  }
  assert.equal(layout([host], 15, 3).length, 3, 'respect the low-spec cap');
  assert.deepEqual(layout([host], 18), [], 'no wall within 16 m of the source point');
  assert.deepEqual(layout([host], 13), [], 'do not extend beyond 24 m on the same building');
  assert.deepEqual(layout([{ ...host, glassLobby: false }], 15), [], 'leave ordinary lots alone');
  assert.deepEqual(layout([host, { ...host }], 15), [], 'two possible addresses');
  // A 3.85 m reveal still takes a first row, even though the ordinary
  // shop planner requires 4.2 m before it considers a candidate wall.
  const short = layout([host], 3, 400, () => 2.65);
  assert.ok(short.length);
  for (const [f, , , , bottom, top, row] of short) {
    assert.equal(f[0], 0);
    assert.equal(row, 1);
    assert.ok(bottom >= 2.65 + 1.8 && top < 6.5);
  }
  assert.deepEqual(layout([host], 3, 400, z => z === 60 ? 3.2 : 2.65), [], 'no room at the uphill end');
  assert.deepEqual(layout([{ ...host, glassLobby: false }], 3, 400, () => 2.65), [], 'no short row on a plain lot');
}

// 9) 3D 입체 채널 간판(bar/panel/halo) 알파 마스크 무결성 + createChannelSign() 공용 API 검증
{
  const { drawChannelSignCell, createChannelSign } = await import('../src/signs.js');
  const recordCell = spec => {
    const ops = [];
    const ctxRec = {
      fillStyle: '',
      font: '',
      textAlign: '',
      textBaseline: '',
      globalAlpha: 1,
      clearRect(x, y, w, h) { ops.push({ op: 'clear', x, y, w, h, a: this.globalAlpha }); },
      fillRect(x, y, w, h) { ops.push({ op: 'rect', x, y, w, h, a: this.globalAlpha, c: this.fillStyle }); },
      fillText(t, x, y, mw) { ops.push({ op: 'text', t, x, y, mw, a: this.globalAlpha, c: this.fillStyle }); },
    };
    drawChannelSignCell(ctxRec, 0, 0, spec);
    assert.equal(ctxRec.globalAlpha, 1, `${spec.style}: globalAlpha must reset to 1`);
    return ops;
  };

  // Style A ('bar'): 코너 메타(alpha=0) 없이 투명 배경 + 텍스트 폭에 맞춘 2줄 스틸 레일(alpha=0.35 < 0.68) + alpha=1.0 입체 문자
  const barOps = recordCell({ text: '성수커피', style: 'bar', cat: 0 });
  assert.ok(barOps.some(o => o.op === 'clear' && o.w === 384 && o.h === 96), 'bar style must clear cell to alpha 0');
  assert.equal(barOps.filter(o => o.op === 'rect' && o.x === 0 && o.y === 0).length, 0, 'bar style must leave meta corner transparent (alpha 0)');
  const barRails = barOps.filter(o => o.op === 'rect' && o.a > 0.25 && o.a < 0.50);
  assert.equal(barRails.length, 2, 'bar style must draw 2 horizontal mounting rails at alpha=0.35 (< 0.68 threshold)');
  const barText = barOps.find(o => o.op === 'text');
  assert.ok(barText && barText.t === '성수커피' && barText.a === 1, 'bar style text must be drawn at alpha=1.0');

  // Style B ('panel'): 코너 메타(a=0.55) + 갈바 패널(a=0.55) + 포인트 띠(a=0.62 < 0.80) + 입체 문자(a=1.0) + 약국 십자(a=1.0)
  const panelOps = recordCell({ text: '온누리약국', style: 'panel', cat: 2, bg: '#1c4a38' });
  const panelMeta = panelOps.find(o => o.op === 'rect' && o.x === 0 && o.y === 0 && o.w === 3 && o.h === 3);
  assert.ok(panelMeta && panelMeta.a > 0.25 && panelMeta.a < 0.72, 'panel style meta corner must be in (0.25, 0.72)');
  const panelBg = panelOps.find(o => o.op === 'rect' && o.w === 376 && o.h === 88);
  assert.ok(panelBg && panelBg.a < 0.72, 'panel backing alpha must remain below letter threshold 0.80');
  const panelCross = panelOps.filter(o => o.op === 'rect' && o.a === 1);
  assert.equal(panelCross.length, 2, 'pharmacy cross (cat=2) must be extruded at alpha=1.0');
  const panelText = panelOps.find(o => o.op === 'text');
  assert.ok(panelText && panelText.a === 1, 'panel style text must be drawn at alpha=1.0');
  for (const style of ['panel', 'halo', 'bar']) {
    const clinic = recordCell({ text: '치과의원', style, cat: 2 });
    assert.equal(clinic.filter(o => o.op === 'rect' && o.a === 1).length, 0);
    assert.equal(clinic.find(o => o.op === 'text').x, 192);
  }

  // Style C ('halo'): 코너 메타(a=0.85 > 0.72) + 어두운 패널(a=0.55) + 입체 문자(a=1.0)
  const haloOps = recordCell({ text: '을지로로스터스', style: 'halo', cat: 0, bg: '#1f242c' });
  const haloMeta = haloOps.find(o => o.op === 'rect' && o.x === 0 && o.y === 0 && o.w === 3 && o.h === 3);
  assert.ok(haloMeta && haloMeta.a > 0.72, 'halo style meta corner must exceed 0.72');
  const haloText = haloOps.find(o => o.op === 'text');
  assert.ok(haloText && haloText.a === 1, 'halo style text must be drawn at alpha=1.0');

  // createChannelSign() 단독 3D 간판 API 검증 (3가지 스타일 모두)
  for (const style of ['bar', 'panel', 'halo']) {
    const sm = createChannelSign({ text: '성수커피', style, width: 3.0, height: 0.78, depth: 0.16, em: 0.42 });
    assert.ok(sm.isMesh && sm.userData.isSign && sm.userData.ownMat, `createChannelSign(${style}): invalid mesh flags`);
    assert.equal(sm.userData.channelStyle, style);
    assert.equal(sm.geometry.attributes.position.count, 20, `createChannelSign(${style}): expected 20 vertices`);
    assert.equal(sm.geometry.index.count, 30, `createChannelSign(${style}): expected 30 indices`);
    assert.equal(sm.material.emissiveIntensity, 0.42);
    assert.equal(sm.material.customProgramCacheKey(), 'sg3d2');
    assert.ok(sm.material.map.generateMipmaps);
    assert.equal(sm.material.map.flipY, false);
    assert.equal(typeof sm.material.onBeforeCompile, 'function');
    assert.deepEqual([sm.material.userData.uSgGrid.value.x, sm.material.userData.uSgGrid.value.y], [1, 1]);
    // 정면 +Z(+0.16m) 및 후면 매립(-0.02m) + 측면 UV가 셀 메타 코너(su, sv) 안에 있는지 검증
    const p = sm.geometry.attributes.position.array;
    const u = sm.geometry.attributes.uv.array;
    for (let k = 0; k < 4; k++) {
      assert.ok(Math.abs(p[k * 3 + 2] - 0.16) < 1e-5, `createChannelSign(${style}): front z mismatch`);
      assert.ok(u[k * 2] > 0.01 && u[k * 2] < 0.99, `createChannelSign(${style}): front u out of interior bounds`);
    }
    assert.ok(Math.abs(p[6 * 3 + 2] - (-0.02)) < 1e-5, `createChannelSign(${style}): back embed mismatch`);
    assert.ok(u[4 * 2] < 0.009 && u[4 * 2 + 1] < 0.035, `createChannelSign(${style}): casing side UV must map to meta corner`);
    sm.geometry.dispose(); sm.material.map.dispose(); sm.material.dispose();
  }
}

// An office tower of glass without shop fronts keeps its glass clear: small names low on the lobby front, on a slope above
// people's heads, none on upper floors and no blades. The same walls with rows of windows keep ordinary boards.
{
  const pts = [0, 0, 40, 0, 40, 30, 0, 30], tower = { x0: 0, x1: 40, z0: 0, z1: 30, pts, top: 60, k: 3, fl: false, win: 12 };
  const rows = ['가나식당', '다라의원', '마바커피', '사아약국', '자차학원', '카타분식'].map((n, i) => [6 + i * 5, 31, 0, 0, n]), H = x => x * .03;
  const plan = b => planChunkSigns(rows, { shop: null, blds: [b], heightAt: H, pip, plain: () => true });
  const glass = plan(tower), windows = plan({ ...tower, fl: 14 });
  assert.equal(glass.length, 6, 'every tenant keeps a name to walk up to');
  assert.ok(new Set(glass.map(s => s[3])).size > 1, 'names on the glass differ in size');
  for (const it of glass) assert.equal(countSignVerts([it])[0], [...it[8]].filter(c => c !== ' ').length * 4, 'letters stuck on the pane, without a board');
  // On dark curtain glass the little vinyl names have no signboard.
  // Check the ink that actually reached the mesh, in linear RGB.
  const finishes = new Set();
  for (const it of glass) {
    const b = { v: 0, i: 0, pos: [], norm: [], uv: [], em: [], col: [], idx: [] };
    bakeGlyphSign(b, it, { solidUv() {}, glyph() { return {}; }, uv() {}, adv() { return 1; } });
    const [r, g, blue] = b.col;
    assert.ok(.2126 * r + .7152 * g + .0722 * blue > .35, 'pale vinyl on tinted glass: ' + it[8]);
    finishes.add(b.col.slice(0, 3).join());
  }
  assert.ok(finishes.size >= 3, 'different shops still choose different films');
  for (const [f, t, hw, h, yB, , fl] of glass) {
    assert.ok(fl === 1 && h < .5 && hw <= 1.3, 'small and on the ground floor');
    for (const s of [t - hw, t, t + hw]) { const over = yB - H(f[0] + f[8] * s); assert.ok(over > 2.2 && over < 3.4, 'above heads, on the pane over the door bar ' + over); }
  }
  assert.deepEqual(planChunkSigns(rows, { shop: null, blds: [tower], heightAt: H, pip, plain: () => false }).map(s => s[3]), planChunkSigns(rows, { shop: null, blds: [tower], heightAt: H, pip }).map(s => s[3]), 'a modelled building keeps its boards');
  assert.ok(windows.some(s => s[3] > .6 && s[4] - H(20) > 2.8), 'windowed walls keep their boards');
}

// Night can come before the first sign is on screen: the glow set then is the glow the signs start with.
{
  const { setSignGlow, getSignMaterial } = await import('../src/sign-glyphs.js?night'); // a fresh copy without a material yet
  setSignGlow(1.25);
  assert.equal(getSignMaterial(.08).emissiveIntensity, 1.25);
}

console.log('[PASS] Facade-flush 3D channel-letter signage regression (0 floating signs, 0 overhang, 0 overlap, bar/panel/halo + createChannelSign OK):');
for (const s of summary) {
  console.log(`  ${s.chunk}: total=${s.total} (real=${s.real}, fallback=${s.fallback}, droppedOrphans=${s.droppedOrphans}), vertical=${s.vertical} (stacked ${s.stacked}), plaques=${s.plaques.length}${process.env.PLQ ? " " + JSON.stringify(s.plaques.slice(0, 6).map(p => [p[8], +(p[0][0] + p[0][8] * p[1]).toFixed(1), +(p[0][1] + p[0][9] * p[1]).toFixed(1), +p[0][6].toFixed(2), +p[0][7].toFixed(2)])) : ""}, maxWallGap=${s.maxWallGapMm}mm, plan=${s.planMs}ms`);
}
