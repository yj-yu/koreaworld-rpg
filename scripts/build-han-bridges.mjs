#!/usr/bin/env node
// [SENTINEL-10] 한강 27개 교량 지형 접합 프로파일 오프라인 빌더
//   입력: src/hanriver.js HAN_BRIDGES(양단 WGS84) · public/chunks 10m DEM 타일(height_*.bin, 국토지리정보원 DEM 가공)
//         · c_*.bin 청크 건물(램프-건물 겹침 회피) · src/districts.js 수상 랜드마크(세빛섬) 이격 반경
//   출력: public/data/han-river.json packed (월드 XZ 좌표 · 상판/램프 선형 프로파일 knot · 본류 스파인)
//   주의: 상판 고도(waterY+14 / 잠수교 waterY+5.5)와 램프 경사는 시각용 추정치(estimated)이며 실측 종단도가 아님.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(path.join(ROOT, p)).href);
const F = await imp('src/chunk-format.js');
const { HAN_RIVER_SPINE, HAN_BRIDGES, HAN_WATER_Y, HAN_DECK_CLEAR, HAN_LOWER_CLEAR } = await imp('src/han-bridges-src.js');
await imp('scripts/lib/world-static.mjs'); // [JS-DIET] SEOUL_HERO_LANDMARKS ← public/data/world-static.json
const { SEOUL_HERO_LANDMARKS: SEOUL_LANDMARKS } = await imp('src/districts.js').catch(() => ({}));

const CH = path.join(ROOT, 'public/chunks');
const manifest = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));
const O = manifest.origin;
const toX = lon => (lon - O.lon) * O.kx;
const toZ = lat => -(lat - O.lat) * O.kz;
const r1 = v => Math.round(v * 10) / 10;

// ── 10m DEM 타일 캐시 (없으면 100m 개요 폴백) ──
const ovb = fs.readFileSync(path.join(CH, path.basename(manifest.terrain.overview)));
const OV = F.decodeTerrainOverview(ovb.buffer.slice(ovb.byteOffset, ovb.byteOffset + ovb.byteLength));
const tiles = new Map();
function tileAt(x, z) {
  const [tx, tz] = F.terrainTileCoords(x, z);
  const k = tx + ',' + tz;
  if (!tiles.has(k)) {
    const f = path.join(CH, `height_${tx}_${tz}.bin`);
    let t = null;
    if (fs.existsSync(f)) { const b = fs.readFileSync(f); t = F.decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }
    tiles.set(k, t);
  }
  return tiles.get(k);
}
function H(x, z) {
  const t = tileAt(x, z);
  const g = t ? { x0: t.x0, z0: t.z0, cell: t.cell, nx: t.n, nz: t.n, h: t.heights } : { x0: OV.x0, z0: OV.z0, cell: OV.cell, nx: OV.nx, nz: OV.nz, h: OV.heights };
  let fx = (x - g.x0) / g.cell, fz = (z - g.z0) / g.cell;
  fx = Math.min(Math.max(fx, 0), g.nx - 1.0001); fz = Math.min(Math.max(fz, 0), g.nz - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = g.nx, A = g.h;
  const ha = A[j * n + i], hb = A[j * n + i + 1], hc = A[(j + 1) * n + i], hd = A[(j + 1) * n + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
}
function C(x, z) {
  const t = tileAt(x, z);
  if (t) { const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell); if (i >= 0 && j >= 0 && i < t.n && j < t.n) return t.cover[j * t.n + i]; }
  const i = Math.round((x - OV.x0) / OV.cell), j = Math.round((z - OV.z0) / OV.cell);
  return i < 0 || j < 0 || i >= OV.nx || j >= OV.nz ? 0 : OV.cover[j * OV.nx + i];
}
const WATER = 3;

// ── 청크 건물 (램프 회피용) ──
const chunkCache = new Map();
function chunk(tx, tz) {
  const k = tx + '_' + tz;
  if (!chunkCache.has(k)) {
    const f = path.join(CH, `c_${tx}_${tz}.bin`);
    let d = null;
    if (fs.existsSync(f)) {
      const b = fs.readFileSync(f); d = F.decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
      for (const o of d.buildings) {
        let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
        for (let i = 0; i < o.pts.length; i += 2) { x0 = Math.min(x0, o.pts[i]); x1 = Math.max(x1, o.pts[i]); z0 = Math.min(z0, o.pts[i + 1]); z1 = Math.max(z1, o.pts[i + 1]); }
        Object.assign(o, { x0, z0, x1, z1, base: H((x0 + x1) / 2, (z0 + z1) / 2) });
      }
    }
    chunkCache.set(k, d);
  }
  return chunkCache.get(k);
}
function pip(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
// 상판 밑면(y-2.2)이 건물 지붕보다 낮으면 관통으로 집계
function buildingHits(B, sFrom, sTo, yOf, hw) {
  const hit = new Set();
  const step = 5;
  for (let s = Math.min(sFrom, sTo); s <= Math.max(sFrom, sTo); s += step) {
    const y = yOf(s) - 2.2;
    for (const o of [-hw, 0, hw]) {
      const x = B.x1 + B.ux * s + B.nx * o, z = B.z1 + B.uz * s + B.nz * o;
      const d = chunk(Math.floor(x / 500), Math.floor(z / 500));
      if (!d) continue;
      for (let bi = 0; bi < d.buildings.length; bi++) {
        const b = d.buildings[bi];
        if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue;
        if (b.base + b.h > y && pip(x, z, b.pts) && process.env.HAN_DEBUG) console.log("hit", x.toFixed(0), z.toFixed(0), "s", s, "bTop", (b.base + b.h).toFixed(1), "deckBot", y.toFixed(1), "h", b.h);
        if (b.base + b.h > y && pip(x, z, b.pts)) hit.add(Math.floor(x / 500) + ':' + Math.floor(z / 500) + ':' + bi);
      }
    }
  }
  return hit.size;
}

// ── 수상 랜드마크 이격 대상 ──
const WATER_LM = (SEOUL_LANDMARKS || []).filter(l => l.id === 'sebit').map(l => ({ id: l.id, x: toX(l.lon), z: toZ(l.lat), r: l.exclusionRadius || 80 }));
if (!WATER_LM.length) WATER_LM.push({ id: 'sebit', x: toX(126.9953), z: toZ(37.5121), r: 85 });

const GRADES = [0.05, 0.065, 0.08, 0.1, 0.13];
const MAX_RAMP = 520;
const SINK = 8; // 램프 끝단 지중 매입 (DEM 삼각 보간 차이 흡수)

function minT(B, x, z, hw) {
  return Math.min(H(x, z), H(x + B.nx * hw, z + B.nz * hw), H(x - B.nx * hw, z - B.nz * hw));
}

function solveSide(B, sBank, dir, D, hw, sLimitOther) {
  // dir=-1: 시점(p1) 바깥쪽, +1: 종점(p2) 바깥쪽. sBank: 수면 가장자리 + 교대 여유
  let best = null;
  for (const g of GRADES) {
    let foot = null;
    for (let d = 0; d <= MAX_RAMP; d += 2) {
      const s = sBank + dir * d;
      const x = B.x1 + B.ux * s, z = B.z1 + B.uz * s;
      // 폭 방향 3점 중 최저 지형까지 내려와야 접지 (횡경사에서 한쪽 모서리 공중 부유 방지)
      const t = minT(B, x, z, hw);
      const y = D - g * d;
      if (y <= t + 0.3) {
        // 끝단 지중 매입: SINK 이후에도 최저 지형 아래(-0.2m)가 될 때까지 최대 40m 연장
        let e = SINK;
        while (e < 40 && D - g * (d + e) > minT(B, x + B.ux * dir * e, z + B.uz * dir * e, hw) - 0.2) e += 2;
        foot = { s, y, d, sink: e }; break; // 언덕(지형>상판)이면 상판선이 사면에 매입되며 접합
      }
    }
    if (!foot) continue;
    const yOf = s => D - g * Math.abs(s - sBank);
    const hits = buildingHits(B, sBank, foot.s, yOf, hw);
    const cand = { g, foot, hits };
    if (!best || hits < best.hits) best = cand;
    if (hits === 0) break;
  }
  if (!best) {
    // 접지 실패: 최대 경사로 MAX_RAMP 끝에서 수직 교대(abutment) 처리
    const g = GRADES[GRADES.length - 1], s = sBank + dir * MAX_RAMP;
    best = { g, foot: { s, y: D - g * MAX_RAMP, d: MAX_RAMP, sink: SINK }, hits: -1, abutment: true };
  }
  return best;
}

const out = [];
const report = [];
for (const [name, la1, lo1, la2, lo2, width, style] of HAN_BRIDGES) {
  let x1 = toX(lo1), z1 = toZ(la1), x2 = toX(lo2), z2 = toZ(la2);
  const len = Math.hypot(x2 - x1, z2 - z1);
  const ux = (x2 - x1) / len, uz = (z2 - z1) / len, nx = -uz, nz = ux;

  // ③ 수상 랜드마크 평면 이격: 축과 랜드마크 중심 수직거리 < r + 반폭 + 6m 이면 횡방향 평행 이동
  let shift = 0;
  for (const lm of WATER_LM) {
    const px = lm.x - x1, pz = lm.z - z1, s = px * ux + pz * uz;
    if (s < -150 || s > len + 150) continue;
    const lat = px * nx + pz * nz;
    const need = lm.r + width * 0.5 + 6;
    if (Math.abs(lat) < need) shift += (lat >= 0 ? -1 : 1) * (need - Math.abs(lat));
  }
  x1 += nx * shift; z1 += nz * shift;
  const B = { x1, z1, ux, uz, nx, nz };

  // 수면 구간: 10m DEM 피복=수면(3) 최장 연속 구간 (노들섬·선유도 등 250m 이하 섬은 병합)
  //   ※ HAN_RIVER_SPINE은 실제 수로와 최대 반폭 2배까지 어긋나 수면 판정에 쓰지 않음
  const runs = [];
  for (let s = -300; s <= len + 300; s += 5) {
    const x = x1 + ux * s, z = z1 + uz * s;
    if (C(x, z) !== WATER) continue;
    const last = runs[runs.length - 1];
    if (last && s - last[1] <= 250) last[1] = s; else runs.push([s, s]);
  }
  runs.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
  let [sw0, sw1] = runs[0] || [len * 0.15, len * 0.85];

  const ABUT = 30; // 고수부지 강변도로 위 교대 여유
  const decks = [];
  const specs = [{ D: HAN_WATER_Y + HAN_DECK_CLEAR, w: width, t: 2.2, lower: false }];
  if (style === 'double') specs.push({ D: HAN_WATER_Y + HAN_LOWER_CLEAR, w: r1(width * 0.82), t: 1.4, lower: true });
  for (const sp of specs) {
    const hw = sp.w * 0.5;
    const sa = sw0 - ABUT * (sp.lower ? 0.3 : 1), sb = sw1 + ABUT * (sp.lower ? 0.3 : 1);
    const A = solveSide(B, sa, -1, sp.D, hw);
    const Bs = solveSide(B, sb, +1, sp.D, hw);
    decks.push({
      D: r1(sp.D), w: sp.w, t: sp.t,
      sA: r1(A.foot.s - A.foot.sink), yA: r1(A.foot.y - A.g * A.foot.sink), sa: r1(sa),
      sb: r1(sb), sB: r1(Bs.foot.s + Bs.foot.sink), yB: r1(Bs.foot.y - Bs.g * Bs.foot.sink),
      gA: A.g, gB: Bs.g, abutA: !!A.abutment, abutB: !!Bs.abutment,
      hits: Math.max(0, A.hits) + Math.max(0, Bs.hits),
    });
  }
  // 이중 상판 상호 간섭: 하층 상면 > 상층 하면이면 하층 램프를 상층 아래로 재클램프 (경사 상향)
  if (decks.length === 2) {
    const [U, L] = decks;
    const yU = s => deckY(U, s), yL = s => deckY(L, s);
    let clash = 0;
    for (let s = L.sA; s <= L.sB; s += 2) if (s >= U.sA && s <= U.sB && yL(s) + L.t * 0.5 > yU(s) - U.t - 0.5) clash++;
    if (clash) report.push(`${name}: 2층 간섭 ${clash}샘플`);
  }

  // 교량 종단 지형 샘플 (교각 길이 산정용, 20m 간격)
  out.push({
    name, style, w: width, x1: r1(x1), z1: r1(z1), ux: +ux.toFixed(6), uz: +uz.toFixed(6), len: r1(len),
    shift: r1(shift), sw0: r1(sw0), sw1: r1(sw1), decks,
  });
  const U = decks[0];
  report.push(`${name.padEnd(7)} shift ${shift.toFixed(1).padStart(6)}m | 수면 ${sw0.toFixed(0)}~${sw1.toFixed(0)} / L ${len.toFixed(0)} | 시점램프 ${(U.sa - U.sA).toFixed(0)}m@${(U.gA * 100).toFixed(1)}% → y${U.yA} · 종점램프 ${(U.sB - U.sb).toFixed(0)}m@${(U.gB * 100).toFixed(1)}% → y${U.yB} | 건물관통 ${decks.reduce((a, d) => a + d.hits, 0)}${U.abutA || U.abutB ? ' (교대)' : ''}`);
}

function deckY(d, s) {
  if (s <= d.sa) return d.yA + (d.D - d.yA) * (s - d.sA) / Math.max(1e-6, d.sa - d.sA);
  if (s >= d.sb) return d.D + (d.yB - d.D) * (s - d.sb) / Math.max(1e-6, d.sB - d.sb);
  return d.D;
}

// 세빛섬 이격 검증 (램프 포함 전 상판 사각형 vs 랜드마크 원)
const lmCheck = [];
for (const b of out) for (const d of b.decks) for (const lm of WATER_LM) {
  const px = lm.x - b.x1, pz = lm.z - b.z1, s = px * b.ux + pz * b.uz, lat = px * -b.uz + pz * b.ux;
  const sc = Math.max(d.sA, Math.min(d.sB, s));
  const dist = Math.hypot(s - sc, Math.max(0, Math.abs(lat) - d.w / 2));
  if (dist < 200) lmCheck.push({ bridge: b.name, lm: lm.id, clearance: r1(dist - lm.r), ok: dist >= lm.r });
}

// 런타임 번들(메인+워커 중복 포함)은 최소 packed 배열만, 진단·근거는 audit/han-bridges.json(비번들)으로 분리
const STYLE = ['beam', 'arch', 'cable', 'truss', 'double'];
const packed = out.map(b => [STYLE.indexOf(b.style), b.w, b.x1, b.z1, +b.ux.toFixed(5), +b.uz.toFixed(5), b.sw0, b.sw1,
  ...b.decks.flatMap(d => [d.D, d.sA, d.yA, d.sa, d.sb, d.sB, d.yB])]);
// [JS-DIET-2] 런타임 데이터는 JS 번들 대신 public/data/han-river.json (AUTO-GENERATED — 수동 편집 금지)
// 출처: src/han-bridges-src.js 스파인·양단 좌표(순서 동일) · public/chunks 10m DEM 타일(국토지리정보원 DEM 가공, 공공누리 1유형) · 청크 건물(OSM/Overture ODbL)
// 상판 고도와 램프 경사는 실측 종단도가 아닌 시각용 추정치(estimated). 진단 리포트: audit/han-bridges.json
// packed: [style(0 beam·1 arch·2 cable·3 truss·4 double), w, x1, z1, ux, uz, sw0, sw1, (D, sA, yA, sa, sb, sB, yB) × decks]
const body = JSON.stringify({ spine: HAN_RIVER_SPINE, bridges: HAN_BRIDGES, packed }) + '\n';
fs.writeFileSync(path.join(ROOT, 'public/data/han-river.json'), body);
fs.mkdirSync(path.join(ROOT, 'audit'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'audit/han-bridges.json'), JSON.stringify({
  task: 'SENTINEL-10', estimated: true, waterY: HAN_WATER_Y,
  method: '10m DEM 수면 피복 최장 구간 + 교대 30m → 5~13% 경사 하강, 폭 3점 최저 지형 접지 후 8~40m 지중 매입, 청크 건물 관통 최소 경사 선택',
  landmarkClearance: lmCheck, bridges: out,
}, null, 1) + '\n');
console.log(report.join('\n'));
console.log('landmark clearance:', JSON.stringify(lmCheck));
console.log(`wrote public/data/han-river.json (${body.length / 1024 | 0} KB) + audit/han-bridges.json`);
