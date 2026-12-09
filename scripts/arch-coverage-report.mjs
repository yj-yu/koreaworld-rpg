#!/usr/bin/env node
// [ARCH-COV] 아키타입 미커버 건물군 집계: 청크 건물 중 arch-inst 레코드가 없는 동을 용도,높이,평면,도로 접촉으로 묶어 상위 군을 보고한다.
// 도로 접촉 = 원본 건물의 최소 외접 사각형(MBR)이 ARCH-4 도로 포장 폭(전폭,사각 끝)과 겹침 — 인스턴스 MBR도 같은 검사로 탈락한다.
// 사용: node scripts/arch-coverage-report.mjs [--json out.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BFLAG_FILL, decodeChunk } from '../src/chunk-format.js';
import { minAreaRect, polygonArea } from '../src/footprint-metrics.js';
import { createInstanceSafety } from './lib/arch-instance-safety.mjs';
import { isConcave } from './lib/compound-footprints.mjs';
import { archStorefrontReasons, loadArchSigns } from './lib/arch-storefronts.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const chunkDir = path.join(root, 'public/chunks'), instDir = path.join(root, 'public/data/arch-inst');
const kindNames = ['기타', '공동주택', '저층 주거', '상업,미분류', '교육', '종교', '산업', '공공,교통'];
const hBucket = h => h < 6 ? '<6m' : h < 12 ? '6-12m' : h < 21 ? '12-21m' : '21m+';

// [ARCH-COV2b] ARCH-QA4가 원본 메시로 보호하는 상업, 간판, 1층 상가 건물은 분모에서 뺀 커버리지도 함께 보고한다.
const origin = JSON.parse(fs.readFileSync(path.join(chunkDir, 'manifest.json'), 'utf8')).origin;
const signs = loadArchSigns(chunkDir, origin, JSON.parse(fs.readFileSync(path.join(root, 'public/data/community.json'), 'utf8')).signs);
let protectedCount = 0;
const roadsOnly = createInstanceSafety([]);
const rows = [];
let total = 0, covered = 0;
for (const filename of fs.readdirSync(chunkDir).filter(n => /^c_-?\d+_-?\d+\.bin$/.test(n)).sort()) {
  const bytes = fs.readFileSync(path.join(chunkDir, filename));
  const chunk = decodeChunk(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  for (const road of chunk.roads) roadsOnly.addRoad(road);
  const reasons = archStorefrontReasons(chunk, signs);
  const instFile = path.join(instDir, `${chunk.tx}_${chunk.tz}.bin`), have = new Set();
  if (fs.existsSync(instFile)) {
    const b = fs.readFileSync(instFile), n = b.readUInt16LE(12);
    for (let k = 0; k < n; k++) have.add(b.readUInt16LE(48 + k * 28 + 26));
  }
  for (const [index, b] of chunk.buildings.entries()) {
    total++;
    if (have.has(index)) { covered++; continue; }
    if (reasons[index]) { protectedCount++; continue; }
    if (b.flags & BFLAG_FILL) { rows.push({ fill: true }); continue; }
    const { w: a, d: c, cx, cz, yaw: angle } = minAreaRect(b.pts);
    const w = Math.max(a, c), d = Math.min(a, c), area = polygonArea(b.pts);
    const yaw = (angle + (a < c ? Math.PI / 2 : 0) + Math.PI) % Math.PI;
    rows.push({ k: b.k, h: b.h, w, d, area, rect: Math.min(1, area / (w * d || 1)), v: b.pts.length / 2,
      concave: b.pts.length >= 8 && isConcave(b.pts), x: cx, z: cz, yaw, offset: rows.length });
  }
}
// 원본 MBR의 도로 접촉(인스턴스 MBR과 같은 검사; 건물 색인은 쓰지 않도록 매번 새 offset)
let roadTouch = 0;
for (const r of rows) {
  if (r.fill || !(r.w > 0 && r.d > 0)) continue;
  r.road = roadsOnly.assess({ x: r.x, z: r.z, yaw: r.yaw, w: r.w, d: r.d, offset: -1 - r.offset }) === 'road';
  if (r.road) roadTouch++;
}
const groups = new Map();
for (const r of rows) {
  const key = r.fill ? '채움(fill)' : [kindNames[r.k] ?? `k${r.k}`, hBucket(r.h),
    r.rect >= 0.85 && r.v <= 6 ? '직사각' : r.concave ? '오목' : '기타 평면', r.road ? '도로 접촉' : '도로 비접촉'].join(', ');
  const g = groups.get(key) ?? { key, n: 0, area: 0, h: [] };
  g.n++; g.area += r.area || 0; if (r.h) g.h.push(r.h);
  groups.set(key, g);
}
const top = [...groups.values()].sort((a, b) => b.n - a.n).slice(0, 25).map(g => {
  g.h.sort((a, b) => a - b);
  return { group: g.key, buildings: g.n, percentOfAll: +(100 * g.n / total).toFixed(2), hP50: g.h.length ? +g.h[g.h.length >> 1].toFixed(1) : null };
});
const report = { total, covered, coveragePercent: +(100 * covered / total).toFixed(2),
  protectedByStorefrontRule: protectedCount, eligible: total - protectedCount,
  coveragePercentOfEligible: +(100 * covered / (total - protectedCount)).toFixed(2), uncovered: total - covered - protectedCount,
  uncoveredRoadTouch: roadTouch, top };
console.log(JSON.stringify(report, null, 1));
const out = process.argv.indexOf('--json');
if (out > 0) fs.writeFileSync(process.argv[out + 1], JSON.stringify(report, null, 2) + '\n');
