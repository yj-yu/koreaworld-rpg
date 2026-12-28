#!/usr/bin/env node
// 서울 밖 생활 수용력(거주, 일자리, 학교, 상업 방문, 여가) 굽기: 전국 건물 매크로 타일(public/korea/m_*.bin)에서
// 500 m 청크마다 서울 capacity.bin과 같은 규칙(scripts/build-citizen-capacity.mjs ASSUMPTIONS)으로 연면적을 사람 수로 바꾼다.
//   용도 kind: 1 아파트, 2 주택 → 거주 / 3 상업, 업무 → 일자리, 가로 상점 / 4 공공, 교육(서울과 달리 섞여 있어 반반) / 6 산업
//   가로 상점 방문 수용력에는 그 청크의 실제 상가 간판 수(소상공인 상가정보, m 타일의 signs)를 더한다.
// 보정: 청크 중앙점과 SGIS 시군구 경계를 대조한다. 경계가 불분명한 곳은 45 km 내 행정 중심지로 추정한다. 시군구 거주 합이
// 주민등록 인구와 같도록, 시도 일자리 합이 전국 경제(public/data/economy/national.json) 시도 고용과 같도록 스케일한다.
// 서울 청크(public/data/citizens/capacity.bin에 있는 청크)는 건너뛴다. 결과는 추정치다(est).
//   node scripts/bake-korea-capacity.mjs          -> public/korea/cp_{gx}_{gz}.bin (deflate-raw) + public/data/npc/korea-capacity.json
//   node scripts/bake-korea-capacity.mjs --check  -> 다시 구워 바이트가 같은지만 본다
//   node scripts/bake-korea-capacity.mjs --audit  -> 기존 중심점 방식과 비교한다. 파일은 쓰지 않는다.
// 타일 레이아웃(풀면): u32 'KCAP'(0x5041434b), u16 n, u16 0, n x { u16 slot(tz&31)<<5|(tx&31), u32 res, u32 jobs, u16 stu, u16 retail, u16 leisure }
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { ASSUMPTIONS as A } from './build-citizen-capacity.mjs';
import { decodeCapacity } from '../public/npc/citizen-sim.js';
import { capacityDistricts } from './lib/capacity-districts.mjs';
import { loadAreas } from './regional-services/areas.mjs';
import { visitSites } from './lib/visit-sites.mjs';
import { calibrateVisits } from './lib/capacity-visits.mjs';
import { calibrateSchools } from './lib/capacity-schools.mjs';
import { capacityAges } from './lib/capacity-ages.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = p => fs.readFileSync(path.join(ROOT, p));
const check = process.argv.includes('--check');
const MAGIC_M = 0x42524b53, MAGIC = 0x5041434b;

// m 타일 한 청크의 건물: kind, 높이, 풋프린트 면적, 그리고 상가 간판 수 (src/korea-stream.js readSlot과 같은 형식)
function readSlot(u8, dv, sl) {
  const o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
  if (o1 <= o0 + 2) return null;
  let o = o0; const nb = dv.getUint16(o, true), out = []; o += 2;
  for (let k = 0; k < nb; k++) {
    const hd = dv.getUint16(o, true), h8 = u8[o + 2], nv = hd & 15, kd = hd >>> 4 & 7; o += 4;
    const h = h8 <= 180 ? Math.max(3.5, h8 * 0.5) : 90 + (h8 - 180) * 5;
    let area;
    if (!nv) { area = (u8[o + 4] * 0.5) * (u8[o + 5] * 0.5); o += 6; }
    else {
      const p = []; for (let i = 0; i < nv; i++, o += 4) p.push(dv.getUint16(o, true) / 64, dv.getUint16(o + 2, true) / 64);
      let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += (p[j] - p[i]) * (p[j + 1] + p[i + 1]);
      area = Math.abs(a) * 0.5;
    }
    if (!(hd >>> 13 & 3)) out.push([kd, h, area]); // bit 13 = plastic greenhouse, bit 14 = storage tank: nobody lives there and hardly anyone is employed
  }
  const ns = o < o1 ? u8[o] : 0;
  return { b: out, shops: ns };
}
const FH = k => (k === 1 ? 2.95 : k === 2 ? 3.05 : k === 6 ? 4.8 : 3.65);

export function bake({ audit } = {}) {
  const atlas = JSON.parse(rd('public/data/korea-atlas.json')), mt = atlas.mTiles;
  const seoulCap = decodeCapacity((b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))(rd('public/data/citizens/capacity.bin')));
  const seoul = new Set(); for (let i = 0; i < seoulCap.n; i++) seoul.add(seoulCap.tx[i] + ',' + seoulCap.tz[i]);
  const G = JSON.parse(rd('public/data/gov/korea-gov.json')), N = JSON.parse(rd('public/data/economy/national.json'));
  const units = G.units.filter(u => u.short !== '서울').map(u => ({ ...u, prov: u.short === '전남광주' ? (u.type === '구' ? '광주' : '전남') : u.short }));
  const islands = new Map();
  const areas = loadAreas();
  const district = capacityDistricts(units, G.noPop, { areas, audit, islands });
  // 1. 원시 값
  const rows = [];
  for (let t = 0; t < mt.length; t += 2) {
    const gx = mt[t], gz = mt[t + 1], f = path.join(ROOT, `public/korea/m_${gx}_${gz}.bin`);
    const u8 = new Uint8Array(zlib.inflateRawSync(fs.readFileSync(f))), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    if (dv.getUint32(0, true) !== MAGIC_M) throw Error('Invalid capacity input: ' + f);
    for (let sl = 0; sl < 1024; sl++) {
      const tx = gx * 32 + (sl & 31), tz = gz * 32 + (sl >> 5);
      if (seoul.has(tx + ',' + tz)) continue;
      const S = readSlot(u8, dv, sl); if (!S) continue;
      let res = 0, jobs = 0, stu = 0, retail = S.shops * 1.5, leisure = 0;
      for (const [k, h, fp] of S.b) {
        const fl = Math.max(1, Math.min(A.maxFloors, Math.round(h / FH(k)))), net = fp * fl * A.netRatio;
        if (k === 1 || k === 2) res += net / A.m2PerResident;
        else if (k === 3) { jobs += net / A.m2PerJobCommercial; retail += fp * A.retailGroundShare / A.m2PerRetailVisitor; }
        else if (k === 4) { const s = net * 0.5 / A.m2PerStudent; stu += s; jobs += s / A.studentsPerStaff + net * 0.5 / A.m2PerJobPublic; leisure += fp / A.m2PerLeisureVisitor; }
        else if (k === 6) jobs += net / A.m2PerJobIndustrial;
        else res += net / A.m2PerResident * 0.3; // 용도 미상(0, 5, 7)은 일부만 거주로 (추정)
      }
      if (res + jobs + stu + retail < 1) continue;
      const cell = { gx, gz, sl, res, jobs, stu, retail, leisure };
      cell.u = district(tx, tz, cell);
      if (cell.u >= 0) rows.push(cell);
    }
  }
  // 2. 보정: 시군구 거주, 시도 일자리
  const uRes = new Float64Array(units.length), pJobs = new Map();
  for (const r of rows) if (r.u >= 0) { uRes[r.u] += r.res; const p = units[r.u].prov; pJobs.set(p, (pJobs.get(p) || 0) + r.jobs); }
  const uScale = units.map((u, i) => (uRes[i] > 0 ? Math.max(0.2, Math.min(5, u.pop / uRes[i])) : 1));
  const S = N.sectors.length, jobsOf = p => { const g = N.gus.indexOf(p); if (g < 0) return 0; let e = 0; for (let s = 0; s < S; s++) e += N.E0[g * S + s]; return e; };
  // 서울 밖 시도 일자리 = 전국 경제 시도 고용 (경기, 인천은 서울 청크를 빼도 그대로 자기 시도)
  const pScale = new Map([...pJobs].map(([p, v]) => [p, v > 0 ? Math.max(0.02, Math.min(5, jobsOf(p) / v)) : 1]));
  for (const r of rows) r.stu = Math.min(65535, Math.round(r.stu * uScale[r.u]));
  const schools = calibrateSchools(rows);
  if (audit) audit.schools = schools;
  for (const r of rows) {
    r.retail = Math.min(65535, Math.round(r.retail));
    r.leisure = Math.min(65535, Math.round(r.leisure + 0.5));
  }
  const visits = calibrateVisits(rows, visitSites(areas));
  if (audit) audit.visits = visits;
  const tiles = new Map(), ages = capacityAges();
  for (const r of rows) {
    const us = uScale[r.u], js = pScale.get(units[r.u].prov) || 1, k = r.gx + '_' + r.gz;
    const residents = Math.round(r.res * us);
    ages.add(k, r.district, residents);
    (tiles.get(k) || tiles.set(k, []).get(k)).push([r.sl, residents, Math.round(r.jobs * js), r.stu, r.retail, r.leisure]);
  }
  const out = new Map(), idx = [];
  for (const [k, L] of [...tiles].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const buf = Buffer.alloc(8 + L.length * 16); buf.writeUInt32LE(MAGIC, 0); buf.writeUInt16LE(L.length, 4);
    L.forEach(([sl, a, b, c, d, e], i) => { const o = 8 + i * 16; buf.writeUInt16LE(sl, o); buf.writeUInt32LE(a, o + 2); buf.writeUInt32LE(b, o + 6); buf.writeUInt16LE(c, o + 10); buf.writeUInt16LE(d, o + 12); buf.writeUInt16LE(e, o + 14); });
    out.set(`public/korea/cp_${k}.bin`, zlib.deflateRawSync(buf, { level: 9 }));
    const [gx, gz] = k.split('_').map(Number); idx.push(gx, gz);
  }
  // Sum the actual integer columns, including rounding at the cell level.
  let residents = 0, jobs = 0;
  for (const list of tiles.values()) for (const row of list) {
    residents += row[1];
    jobs += row[2];
  }
  const meta = {
    schema: 'koop.korea-capacity.v1', est: true,
    note: '서울 밖 500 m 청크 생활 수용력 추정치. 건물 연면적(브이월드, Overture 매크로 타일)을 서울 capacity.bin과 같은 면적 원단위로 사람 수로 바꾸고, 시군구 주민등록 인구와 시도 고용에 맞춰 스케일했다. 실측 인구, 종사자 통계가 아니다.',
    source: 'scripts/bake-korea-capacity.mjs (public/korea/m_*.bin, public/data/gov/korea-gov.json, public/data/economy/national.json, SGIS via vuski/admdongkor CC BY 4.0, data/places/portal-regions.json, KOIES schools 2026-09-20, MOIS age register 2026-11, docs/REGIONAL-AREAS.md)',
    chunks: rows.length, residents, jobs, tiles: idx,
    ages: ages.encode(idx, audit),
    islands: [...islands.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
  };
  out.set('public/data/npc/korea-capacity.json', Buffer.from(JSON.stringify(meta) + '\n'));
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const audit = process.argv.includes('--audit') ? {} : null;
  const t0 = Date.now(), out = bake({ audit });
  if (audit) {
    const { chunks, residents, jobs, tiles, islands } = JSON.parse(out.get('public/data/npc/korea-capacity.json'));
    const sizes = [...out].filter(([path]) => path.endsWith('.bin')).map(([, b]) => b.length);
    console.log(JSON.stringify({ ...audit, chunks, residents, jobs, tiles: tiles.length / 2,
      islandTiles: islands.length, islandBytes: Buffer.byteLength(JSON.stringify(islands)),
      compressedBytes: sizes.reduce((a, b) => a + b, 0), largestTile: Math.max(...sizes) }, null, 2));
    if (!check) process.exit(0);
  }
  if (check) {
    let bad = 0; for (const [p, b] of out) { const f = path.join(ROOT, p); if (!fs.existsSync(f) || !crypto.createHash('sha256').update(fs.readFileSync(f)).digest().equals(crypto.createHash('sha256').update(b).digest())) bad++; }
    console.log(bad ? `[FAIL] ${bad} files differ` : `[PASS] korea capacity reproduces (${out.size} files)`); process.exit(bad ? 1 : 0);
  }
  let bytes = 0; for (const [p, b] of out) { fs.writeFileSync(path.join(ROOT, p), b); bytes += b.length; }
  const m = JSON.parse(out.get('public/data/npc/korea-capacity.json'));
  console.log(`wrote ${out.size} files, ${(bytes / 1024).toFixed(0)} KB, ${m.chunks} chunks, residents ${m.residents.toLocaleString('en')}, jobs ${m.jobs.toLocaleString('en')} (${Date.now() - t0} ms)`);
}
