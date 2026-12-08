#!/usr/bin/env node
// [SENTINEL-10] 한강 27개 교량 지형 접합 · 수면 중복 도로/AI 경로 마스킹 · 세빛섬 이격 회귀 검증
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(path.join(ROOT, p)).href);
const F = await imp('src/chunk-format.js');
const HG = await imp('src/han-geo.js');
const SRC = await imp('src/han-bridges-src.js');
// [JS-DIET-2] 런타임 데이터 public/data/han-river.json — 노드 원천(han-bridges-src.js)과 스파인·교량 표 일치 검증 후 주입
const HAN_RIVER = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8'));
assert.deepEqual(HAN_RIVER.spine, SRC.HAN_RIVER_SPINE, 'han-river.json spine must match src/han-bridges-src.js');
assert.deepEqual(HAN_RIVER.bridges, SRC.HAN_BRIDGES, 'han-river.json bridges must match src/han-bridges-src.js');
assert.equal(HAN_RIVER.packed.length, SRC.HAN_BRIDGES.length, 'han-river.json packed profile per bridge');
HG.setHanBridgePacked(HAN_RIVER.packed);
const { HAN_BRIDGE_PROFILES, deckYAt, bridgeSurfaceAt, inHanBridgeWaterCorridor, splitPolylineOutsideHanWater, bboxTouchesHanBridges } = HG;
const { HAN_BRIDGES } = SRC;
// [JS-DIET] 브라우저는 교량 이름을 public/data/world-static.json(hanBridgeNames)에서 받는다 — 원본 표와 순서·이름 일치 검증
assert.deepEqual(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8')).hanBridgeNames, HAN_BRIDGES.map(b => b[0]), 'world-static hanBridgeNames must match HAN_BRIDGES order');
const AUDIT = JSON.parse(fs.readFileSync(path.join(ROOT, 'audit/han-bridges.json'), 'utf8'));
HAN_BRIDGE_PROFILES.forEach((b, i) => { b.name = HAN_BRIDGES[i][0]; b.decks.forEach((d, k) => Object.assign(d, { abutA: AUDIT.bridges[i].decks[k].abutA, abutB: AUDIT.bridges[i].decks[k].abutB })); });
const CH = path.join(ROOT, 'public/chunks');
const manifest = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));

const tiles = new Map();
function H(x, z) {
  const [tx, tz] = F.terrainTileCoords(x, z), k = tx + ',' + tz;
  if (!tiles.has(k)) { const f = path.join(CH, `height_${tx}_${tz}.bin`); tiles.set(k, fs.existsSync(f) ? F.decodeTerrainTile(fs.readFileSync(f)) : null); }
  const t = tiles.get(k); if (!t) return NaN;
  const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = t.n, A = t.heights;
  const ha = A[j * n + i], hb = A[j * n + i + 1], hc = A[(j + 1) * n + i], hd = A[(j + 1) * n + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
}

const fails = [];
// ① 양단 접합: 상판 끝단(sA/sB)은 지형 이하(매입), 접지점(끝단에서 8m 안쪽)은 지형 위 0.6m 이내
let joined = 0;
for (const b of HAN_BRIDGE_PROFILES) {
  for (const d of b.decks) {
    for (const [sEnd, dir] of [[d.sA, 1], [d.sB, -1]]) {
      const P = s => [b.x1 + b.ux * s, b.z1 + b.uz * s];
      const [ex, ez] = P(sEnd), endGap = deckYAt(d, sEnd) - H(ex, ez);
      const [fx, fz] = P(sEnd + dir * 8), footGap = deckYAt(d, sEnd + dir * 8) - H(fx, fz);
      if (d.abutA && dir === 1 || d.abutB && dir === -1) { fails.push(`${b.name} 교대 처리(접지 실패)`); continue; }
      if (endGap > 0.35 || footGap > 0.8) fails.push(`${b.name} ${dir > 0 ? '시점' : '종점'} 공중 절단: end ${endGap.toFixed(2)}m foot ${footGap.toFixed(2)}m`);
      else joined++;
    }
  }
}
const banpo = HAN_BRIDGE_PROFILES.find(b => b.name === '반포대교').decks[0];
const hangang = HAN_BRIDGE_PROFILES.find(b => b.name === '한강대교').decks[0];

// ③ 세빛섬 이격
const lm = AUDIT.landmarkClearance;
for (const c of lm) if (!c.ok) fails.push(`${c.bridge} ↔ ${c.lm} 평면 관통 (clearance ${c.clearance}m)`);

// ② 워커 마스킹 시뮬레이션: 청크 도로(c≠8)를 분할한 뒤 수면 회랑 내 잔류 점 0
let maskedChunks = 0, residual = 0, removedPts = 0;
for (const name of fs.readdirSync(CH)) {
  const m = /^c_(-?\d+)_(-?\d+)\.bin$/.exec(name); if (!m) continue;
  const tx = +m[1], tz = +m[2];
  if (!bboxTouchesHanBridges(tx * 500 - 20, tz * 500 - 20, tx * 500 + 520, tz * 500 + 520)) continue;
  maskedChunks++;
  const bb = fs.readFileSync(path.join(CH, name)); const dec = F.decodeChunk(bb.buffer.slice(bb.byteOffset, bb.byteOffset + bb.byteLength));
  for (const r of dec.roads) {
    if (r.c === 8 || r.pts.length < 4) continue;
    const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]);
    const runs = splitPolylineOutsideHanWater(pts);
    for (const run of runs) for (let i = 0; i + 1 < run.length; i++) {
      const [ax, az] = run[i], [bx, bz] = run[i + 1];
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (inHanBridgeWaterCorridor(mx, mz)) residual++;
    }
    for (const [x, z] of pts) if (inHanBridgeWaterCorridor(x, z)) removedPts++;
  }
}
if (residual) fails.push(`수면 회랑 잔류 도로 세그먼트 ${residual}`);

// ② AI 차량 그래프: 수면 회랑 위 샘플은 반드시 교량 간선 + 상판 고도 존재
const { buildRoadGraph } = await imp('src/traffic/index.js');
const g = buildRoadGraph(manifest.mapRoads, manifest.places, manifest.zones);
let waterViol = 0, bridgeEdges = 0;
for (const e of g.edges) {
  if (e.bridge) bridgeEdges++;
  for (let i = 0; i < e.pts.length; i += 2) {
    const x = e.pts[i], z = e.pts[i + 1];
    if (inHanBridgeWaterCorridor(x, z) && (!e.bridge || bridgeSurfaceAt(x, z, 4.7) === null)) waterViol++;
  }
}
if (waterViol) fails.push(`AI 차량 수면 주행 샘플 ${waterViol}`);

const report = {
  bridges: HAN_BRIDGE_PROFILES.length,
  decks: HAN_BRIDGE_PROFILES.reduce((a, b) => a + b.decks.length, 0),
  joinedEnds: joined,
  banpoSouth: { rampM: +(banpo.sa - banpo.sA).toFixed(0), footY: banpo.yA, grade: banpo.gA },
  hangang: { northRampM: +(hangang.sB - hangang.sb).toFixed(0), southRampM: +(hangang.sa - hangang.sA).toFixed(0) },
  sebitClearance: lm.map(c => c.clearance),
  maskedChunks, removedWaterRoadPts: removedPts, residualWaterSegments: residual,
  traffic: { edges: g.edges.length, bridgeEdges, maskedHanEdges: g.maskedHanEdges, waterViolations: waterViol },
};
console.log(JSON.stringify(report, null, 2));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('PASS han-bridges');
