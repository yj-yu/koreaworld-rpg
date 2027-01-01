#!/usr/bin/env node
// 청크별 생활 수용력(거주, 일자리, 학교, 상업 방문) 추정 테이블 → public/data/citizens/capacity.bin
//
// 입력 (모두 저장소 내 가공 데이터):
//   - public/chunks/c_{tx}_{tz}.bin  건물 풋프린트, 높이 (V-World GIS건물통합정보 + Overture/OSM, ODbL, 공공누리 1유형 가공)
// - public/data/arch-map/assignments.bin + index.json 건물별 아키타입 ID (, 청크 건물 순서와 1:1)
//   - public/data/building-archetypes.json  아키타입 → 용도 kind, kind별 층고
// 출력은 **추정치(estimated)**: 연면적 = 풋프린트 × (높이/층고) 에 아래 ASSUMPTIONS 계수를 곱한 값이며,
// 실측 인구, 종사자 통계가 아니다. 서울 합계만 공개 통계 규모(아래 CALIBRATION)에 맞춰 스케일한다.
// 거주는 구마다 따로 맞춘다: 청크 중심이 속한 자치구의 거주 합이 그 구의 평일 03시 내국인 생활인구
// (research/seoulsim/data/living-pop-gu-2025.json, 서울 열린데이터광장 OA-15439)가 되도록 한다. 주민등록 인구가 아니라
// 실제로 그 구에서 밤을 보내는 사람 수다(종로구는 등록 인구보다 33% 많고 양천구는 16% 적다). 건물 연면적만으로는
// 관악구처럼 좁은 집에 많이 사는 구가 3분의 1쯤 적게 나왔다
// (docs/research/frontiers/findings/2026-12-20-district-residents.md). 구 안의 분포는 여전히 건물 연면적 추정이다.
// 청크를 중심점 하나로 구에 넣으므로 구 경계에 걸친 청크만큼의 오차가 남는다.
// 런타임은 상대 가중치(어느 청크에 사람이 살고 일하는가)로 쓰고, HUD 표기는 '추정'으로 한다.
//
// 바이너리 레이아웃 (little-endian):
//   0  u32 magic 'SCAP' (0x50414353)   4 u16 version=1   6 u16 flags=1(estimated)   8 u32 chunkCount
//   12 f32 residentsScale  16 f32 jobsScale   20 u32 reserved
//   24 + i*20: i16 tx, i16 tz, u32 residents, u32 jobs, u32 students, u16 retail, u16 leisure, u16 transitHint(0), u16 pad
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-format.js';
import { SEOUL_ORIGIN, SEOUL_DISTRICTS, setSeoulDistrictBoundaries, detectSeoulDistrictStrict } from '../src/districts.js';
import './lib/world-static.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = p => fs.readFileSync(path.join(ROOT, p));

// ── 가정 계수 (근거: 일반적인 국내 면적 원단위 수준의 보수적 추정, 실측 아님) ──
export const ASSUMPTIONS = {
  netRatio: 0.8,               // 연면적 중 실사용(전용) 비율
  m2PerResident: 32,           // 1인당 주거 전용면적 (㎡)
  m2PerJobCommercial: 25,      // 상업, 업무 종사자 1인당 (㎡)
  m2PerJobIndustrial: 50,      // 산업 종사자 1인당
  m2PerJobPublic: 30,          // 공공, 교통 종사자 1인당
  m2PerStudent: 12,            // 교육시설 학생 1인당
  studentsPerStaff: 15,        // 교직원 1인당 학생
  retailGroundShare: 0.6,      // 상업 건물 1층 중 가로 상점 비율 → 방문 수용력
  m2PerRetailVisitor: 10,      // 상점 동시 방문 1인당
  m2PerLeisureVisitor: 40,     // 종교, 공공 여가 동시 방문 1인당
  maxFloors: 80,
};
// 서울 합계 규모 보정(대략치): 사업체 종사자 약 520만, 상대 분포는 건물 데이터가 결정.
// 거주는 구별 밤 생활인구에 맞춘다(guResidents, 합계 약 991만. 주민등록 약 931만보다 많다).
export const CALIBRATION = { jobsTotal: 5_200_000 };

// 서울 25개 구의 밤 인구 { 구 이름: 명 }: 평일 03시 내국인 생활인구(서울 열린데이터광장 OA-15439, 2025년 평균)
export function guResidents() {
  const lp = JSON.parse(rd('research/seoulsim/data/living-pop-gu-2025.json')), o = {};
  for (const c of lp.gus) { const d = SEOUL_DISTRICTS.find(x => x.code === c); if (d) o[d.name] = lp.tot[c].wd[3]; }
  return o;
}

function polyArea(pts) {
  let a = 0;
  for (let i = 0, n = pts.length, j = n - 2; i < n; j = i, i += 2) a += (pts[j] - pts[i]) * (pts[j + 1] + pts[i + 1]);
  return Math.abs(a) * 0.5;
}

export function buildCapacity() {
  const arch = JSON.parse(rd('public/data/building-archetypes.json'));
  const kindOf = new Map(arch.archetypes.map(a => [a.id, a.kind]));
  const floorH = arch.floorHeightMByKind; // index = kind
  const mapIdx = JSON.parse(rd('public/data/arch-map/index.json'));
  const assign = new Uint8Array(rd('public/data/arch-map/assignments.bin'));
  const A = ASSUMPTIONS;
  const rows = [];
  let unknownKind = 0, buildings = 0;
  for (const [file, ent] of Object.entries(mapIdx.chunks)) {
    const m = /^c_(-?\d+)_(-?\d+)\.bin$/.exec(file);
    if (!m) continue;
    const buf = rd(`public/chunks/${file}`);
    const { buildings: bs } = decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    if (bs.length !== ent.count) throw new Error(`${file}: buildings ${bs.length} != arch-map count ${ent.count}`);
    let res = 0, jobs = 0, stu = 0, retail = 0, leisure = 0;
    for (let i = 0; i < bs.length; i++) {
      const b = bs[i], kind = kindOf.get(assign[ent.offset + i]);
      buildings++;
      if (!kind) { unknownKind++; continue; }
      const fp = polyArea(b.pts);
      const floors = Math.max(1, Math.min(A.maxFloors, Math.round(b.h / (floorH[kind] || 3.3))));
      const net = fp * floors * A.netRatio;
      if (kind === 1 || kind === 2) res += net / A.m2PerResident;
      else if (kind === 3) { jobs += net / A.m2PerJobCommercial; retail += fp * A.retailGroundShare / A.m2PerRetailVisitor; }
      else if (kind === 4) { const s = net / A.m2PerStudent; stu += s; jobs += s / A.studentsPerStaff; }
      else if (kind === 5) leisure += net / A.m2PerLeisureVisitor;
      else if (kind === 6) jobs += net / A.m2PerJobIndustrial;
      else if (kind === 7) { jobs += net / A.m2PerJobPublic; leisure += fp / A.m2PerLeisureVisitor; }
    }
    rows.push({ tx: +m[1], tz: +m[2], res, jobs, stu, retail, leisure });
  }
  rows.sort((a, b) => a.tz - b.tz || a.tx - b.tx);
  const sum = k => rows.reduce((s, r) => s + r[k], 0);
  // 구별 거주 보정: 행마다 resK(구 인구 / 그 구의 원시 거주 합)를 둔다. 서울 밖 청크는 서울 전체 평균 배율을 쓴다.
  setSeoulDistrictBoundaries(JSON.parse(rd('public/data/seoul-district-boundaries.json')));
  const pop = guResidents(), raw = {}, guScale = {};
  for (const r of rows) {
    const d = detectSeoulDistrictStrict(SEOUL_ORIGIN.lat - (r.tz + 0.5) * 500 / SEOUL_ORIGIN.kz, SEOUL_ORIGIN.lon + (r.tx + 0.5) * 500 / SEOUL_ORIGIN.kx);
    r.gu = d && pop[d.name] ? d.name : '';
    if (r.gu) raw[r.gu] = (raw[r.gu] || 0) + r.res;
  }
  const names = Object.keys(raw).filter(g => raw[g] > 0);
  if (names.length !== 25) throw new Error(`district residents: expected 25 Seoul districts, got ${names.length}`);
  const popSum = names.reduce((s, g) => s + pop[g], 0), rawSum = names.reduce((s, g) => s + raw[g], 0), resScale = popSum / rawSum;
  for (const g of names) guScale[g] = pop[g] / raw[g];
  for (const r of rows) r.resK = (guScale[r.gu] || resScale) / resScale;
  const jobScale = CALIBRATION.jobsTotal / (sum('jobs') || 1);
  return { rows, resScale, jobScale, guScale, buildings, unknownKind, rawResidents: sum('res'), rawJobs: sum('jobs') };
}

export function encodeCapacity({ rows, resScale, jobScale }) {
  const buf = new ArrayBuffer(24 + rows.length * 20), dv = new DataView(buf);
  dv.setUint32(0, 0x50414353, true); dv.setUint16(4, 1, true); dv.setUint16(6, 1, true); dv.setUint32(8, rows.length, true);
  dv.setFloat32(12, resScale, true); dv.setFloat32(16, jobScale, true);
  const u16 = v => Math.min(65535, Math.round(v));
  rows.forEach((r, i) => {
    const o = 24 + i * 20;
    dv.setInt16(o, r.tx, true); dv.setInt16(o + 2, r.tz, true);
    dv.setUint32(o + 4, Math.round(r.res * resScale * (r.resK ?? 1)), true);
    dv.setUint32(o + 8, Math.round(r.jobs * jobScale), true);
    dv.setUint32(o + 12, Math.round(r.stu), true);
    dv.setUint16(o + 16, u16(r.retail), true); dv.setUint16(o + 18, u16(r.leisure), true);
  });
  return buf;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const t0 = Date.now();
  const cap = buildCapacity();
  const out = path.join(ROOT, 'public/data/citizens/capacity.bin');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(encodeCapacity(cap)));
  const live = cap.rows.filter(r => r.res > 0 || r.jobs > 0).length;
  console.log(`[CIT-1] capacity.bin: ${cap.rows.length} chunks (${live} with people), ${cap.buildings} buildings, unknown kind ${cap.unknownKind}, ` +
    `raw residents ${Math.round(cap.rawResidents)} ×${cap.resScale.toFixed(3)}, raw jobs ${Math.round(cap.rawJobs)} ×${cap.jobScale.toFixed(3)}, ` +
    `${fs.statSync(out).size} bytes, ${Date.now() - t0} ms`);
}
