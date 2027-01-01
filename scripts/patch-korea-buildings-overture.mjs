#!/usr/bin/env node
// 서울 밖 매크로타일(public/korea/m_*.bin) 건물 보강: Overture Maps buildings(ODbL)로
//  (a) 440동 상한에 잘린 청크를 M_CAP까지 채우고 (b) 사각형으로 줄인 외곽선을 실제 다각형으로 바꾼다.
// 원본 V-World 캐시 없이 보강 전 타일(git BASE_REV)을 읽어 고친다. 기존 레코드의 용도(k), 높이, 지붕, 유리 비트는 그대로 두고,
// 새로 더한 건물만 Overture 높이/층수(없으면 추정, hdr 비트 12 = 높이 추정, korea-stream readSlot이 hEst로 넘김)로 만든다.
// 범위: data/overture-korea-cores.json region(남한 전역, 북한과 일본 제외). 서울 청크(public/chunks/manifest.json)는 건드리지 않는다.
// 언제나 BASE_REV의 원래 타일에서 다시 만들고, 범위 밖이거나 바뀌지 않는 타일은 원래 바이트로 되돌린다.
// 그래서 몇 번을 다시 돌려도 결과는 (원래 타일, parquet, 규칙)만으로 정해진다. 입력이 같으면 출력 바이트도 같다.
//
// 입력: scripts/fetch-overture-korea-buildings.py가 만든 parquet (타일별로 DuckDB에서 읽어 메모리를 작게 쓴다)
//   node scripts/patch-korea-buildings-overture.mjs --overture=<file.parquet> [--bbox-json=<cores.json>] [--base=<rev>|worktree]
//     [--min-bldgs=N (원래 N동 이상인 청크만)] [--stats=<out.json>] [--dry]
// 출처: Overture Maps Foundation, release 2026-11-18.0, buildings theme (ODbL-1.0; OpenStreetMap contributors,
//   Microsoft Global ML Building Footprints 등). 저작자 표시는 README.md, docs/ASSETS.md.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { minAreaRect, sliverReason, polygonArea } from '../src/footprint-metrics.js';

export const SKRB_MAGIC = 0x42524b53;
export const CHUNK = 500;
export const OLD_CAP = 440;
// 청크당 새 상한. 서울 청크는 1,449동까지 같은 워커로 짓는다(manifest b 최댓값). korea-stream buildChunk 상한(REGIONAL_BLDG_CAP)도 이 값 이상이어야 한다.
export const M_CAP = 900;
export const IOU_MIN = 0.62; // 사각형 레코드와 Overture 다각형이 같은 건물이라고 볼 최소 IoU
export const FILL_MAX = 0.93; // Overture 다각형이 외접 사각형을 이만큼 이상 채우면 사각형으로 충분 (바꾸지 않음)
export const HEST_BIT = 1 << 12; // hdr 비트 12: 높이 추정 (readSlot이 hEst로 읽음, 하위 12비트는 기존 의미 그대로)
const ORIGIN = { lat: 37.5665, lon: 126.9780 };
ORIGIN.kx = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
ORIGIN.kz = 110950;
export const toXZ = (lat, lon) => [(lon - ORIGIN.lon) * ORIGIN.kx, -(lat - ORIGIN.lat) * ORIGIN.kz];
export const toLL = (x, z) => [ORIGIN.lat - z / ORIGIN.kz, ORIGIN.lon + x / ORIGIN.kx];

// ---------- geometry ----------
const sA2 = P => { let s = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) s += P[j] * P[i + 1] - P[i] * P[j + 1]; return s; };
export function pip(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
const bbox = P => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { if (P[i] < x0) x0 = P[i]; if (P[i] > x1) x1 = P[i]; if (P[i + 1] < z0) z0 = P[i + 1]; if (P[i + 1] > z1) z1 = P[i + 1]; } return { x0, z0, x1, z1 }; };
const segX = (ax, az, bx, bz, cx, cz, dx, dz) => {
  const d1 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx), d2 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
  const d3 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax), d4 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
};
// 닫힌(첫 점 반복 없음), 3점 이상, 중복 정점 없음, 비자기교차, 면적 > 0
export function isSimplePolygon(P) {
  const n = P.length >> 1;
  if (n < 3 || Math.abs(sA2(P)) < 1e-6) return false;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (P[i * 2] === P[j * 2] && P[i * 2 + 1] === P[j * 2 + 1]) return false; }
  for (let i = 0; i < n; i++) {
    const i2 = (i + 1) % n;
    for (let j = i + 1; j < n; j++) {
      const j2 = (j + 1) % n;
      if (j === i2 || j2 === i) continue;
      if (segX(P[i * 2], P[i * 2 + 1], P[i2 * 2], P[i2 * 2 + 1], P[j * 2], P[j * 2 + 1], P[j2 * 2], P[j2 * 2 + 1])) return false;
    }
  }
  return true;
}
// 교집합 면적: 두 bbox 교차 영역을 격자 표본(결정적). 같은 입력이면 같은 값.
export function interArea(A, ba, B, bb) {
  const x0 = Math.max(ba.x0, bb.x0), x1 = Math.min(ba.x1, bb.x1), z0 = Math.max(ba.z0, bb.z0), z1 = Math.min(ba.z1, bb.z1);
  if (x1 <= x0 || z1 <= z0) return 0;
  const st = Math.min(1, Math.max(0.2, Math.sqrt((x1 - x0) * (z1 - z0)) / 40));
  let n = 0;
  for (let x = x0 + st / 2; x < x1; x += st) for (let z = z0 + st / 2; z < z1; z += st) if (pip(x, z, A) && pip(x, z, B)) n++;
  return n * st * st;
}

// build-korea-buildings.mjs와 같은 Douglas-Peucker 단순화 (3..15 정점)
function simplifyRing(pts, tol) {
  const n = pts.length >> 1;
  if (n <= 4) return pts;
  const tol2 = tol * tol;
  let iA = 0, iB = n >> 1, maxD2 = -1;
  for (let i = 0; i < n; i++) {
    const j = (i + (n >> 1)) % n, dx = pts[j * 2] - pts[i * 2], dz = pts[j * 2 + 1] - pts[i * 2 + 1], d2 = dx * dx + dz * dz;
    if (d2 > maxD2) { maxD2 = d2; iA = i; iB = j; }
  }
  const keep = new Uint8Array(n); keep[iA] = 1; keep[iB] = 1;
  const dp = (s, e) => {
    const cnt = (e - s + n) % n; if (cnt <= 1) return;
    const ax = pts[s * 2], az = pts[s * 2 + 1], dx = pts[e * 2] - ax, dz = pts[e * 2 + 1] - az, L2 = dx * dx + dz * dz;
    let bestI = -1, bestD2 = tol2;
    for (let step = 1; step < cnt; step++) {
      const idx = (s + step) % n, px = pts[idx * 2], pz = pts[idx * 2 + 1];
      const t = L2 > 1e-9 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)) : 0;
      const ex = px - (ax + t * dx), ez = pz - (az + t * dz), d2 = ex * ex + ez * ez;
      if (d2 > bestD2) { bestD2 = d2; bestI = idx; }
    }
    if (bestI >= 0) { keep[bestI] = 1; dp(s, bestI); dp(bestI, e); }
  };
  dp(iA, iB); dp(iB, iA);
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[i * 2], pts[i * 2 + 1]);
  return (out.length >> 1) >= 3 ? out : pts.slice(0, 6);
}
export function fitPolygon(raw) {
  let pts = raw;
  for (const tol of [0.35, 0.75, 1.4, 2.6, 4.5]) { pts = simplifyRing(pts, tol); if ((pts.length >> 1) <= 15) break; }
  if ((pts.length >> 1) > 15) {
    const n = pts.length >> 1, t = [];
    for (let k = 0; k < 15; k++) { const i = Math.floor(k * n / 15); t.push(pts[i * 2], pts[i * 2 + 1]); }
    pts = t;
  }
  return pts;
}

// build-korea-buildings.mjs와 같은 용도, 높이 규칙 (Overture class/subtype, height, num_floors)
const rnd = (i, j, s = 0) => { let h = (i * 374761393 + j * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function mapOvertureKind(cls, sub, hRaw, fl, area, aspect) {
  const s = `${cls || ''} ${sub || ''}`.toLowerCase();
  if (/industrial|warehouse|factory|manufactur|barn|greenhouse|shed/.test(s)) return 6;
  if (/school|university|college|hospital|civic|government|public|religious|church|temple|cultural/.test(s)) return 4;
  if (/apartments|dormitory/.test(s) || ((fl >= 5 || hRaw >= 16) && aspect >= 1.8 && !/commercial|office|retail|hotel/.test(s))) return 1;
  if (/commercial|retail|office|hotel|supermarket|kiosk|service|train_station/.test(s)) return 3;
  if (/house|residential|detached|terrace|hut/.test(s)) return 2;
  if (hRaw >= 24) return aspect >= 2.0 ? 1 : 3;
  return area >= 200 ? 3 : 2;
}
export function resolveHeight(kind, hRaw, fl, area, aspect, cx, cz) {
  const fh = kind === 1 ? 2.95 : kind === 2 ? 3.05 : kind === 6 ? 4.8 : 3.65;
  let h = 0, est = 0;
  if (fl > 0 && hRaw >= fl * 2.1 && hRaw <= fl * 9 + 12) h = hRaw;
  else if (fl > 0 && fl <= 130) h = fl * fh;
  else if (hRaw >= 2.8 && hRaw <= 465) h = hRaw;
  else {
    est = 1;
    const hs = rnd(Math.round(cx * 3), Math.round(cz * 3));
    if (kind === 1) h = area >= 320 && aspect >= 1.8 ? 35 + Math.floor(hs * 13) * 2.9 : 12.5 + Math.floor(hs * 3) * 3.0;
    else if (kind === 3) h = area >= 420 ? 15 + Math.floor(hs * 7) * 3.6 : 8.5 + Math.floor(hs * 4) * 3.5;
    else if (kind === 4) h = 13.5 + Math.floor(hs * 3) * 3.6;
    else if (kind === 6) h = 7.2 + hs * 4.5;
    else h = 4.6 + Math.floor(hs * 3) * 2.9;
  }
  return { h: Math.max(3.5, Math.min(465, h)), est };
}
const ROOF_LOW = [1, 2, 6, 8, 9, 15], ROOF_MID = [1, 3, 4, 5, 10, 14];
export function pickRoofAndGlass(kind, h, cx, cz) {
  const rs = rnd(Math.round(cz * 5), Math.round(cx * 2));
  const roofIdx = kind === 6 ? (rs < 0.6 ? 11 : 9) : (kind === 2 ? ROOF_LOW : ROOF_MID)[Math.floor(rs * 6) % 6];
  return { roofIdx, glass: kind === 3 && h >= 26 && rs < 0.55 ? 1 : 0 };
}
export const encodeH8 = h => h <= 90 ? Math.max(7, Math.min(180, Math.round(h * 2))) : Math.max(181, Math.min(255, 180 + Math.round((h - 90) / 5)));
const decodeH8 = h8 => h8 <= 180 ? Math.max(3.5, h8 * 0.5) : 90 + (h8 - 180) * 5;
const quant = (w, base) => Math.max(0, Math.min(65535, Math.round((w - base + 250) * 64)));
const deq = (q, base) => Math.round((base - 250 + q / 64) * 10) * 0.1; // korea-stream readSlot dc()와 같은 복원

// ---------- Overture feature -> candidate ----------
const SKIP_CLASS = new Set(['roof', 'carport', 'canopy']);
// f: { id, ring: [lon, lat, ...] (닫힘 점 있어도 됨), height, floors, cls, sub }
export function prepareFeature(f) {
  if (SKIP_CLASS.has(String(f.cls || '').toLowerCase())) return null;
  const r = f.ring; let n = r.length >> 1;
  if (n >= 2 && r[0] === r[n * 2 - 2] && r[1] === r[n * 2 - 1]) n--;
  if (n < 3) return null;
  const raw = new Array(n * 2);
  for (let i = 0; i < n; i++) { const [x, z] = toXZ(r[i * 2 + 1], r[i * 2]); raw[i * 2] = x; raw[i * 2 + 1] = z; }
  const b0 = bbox(raw);
  if (b0.x1 - b0.x0 > 480 || b0.z1 - b0.z0 > 480) return null;
  const area = Math.abs(sA2(raw)) * 0.5;
  if (area < 18) return null;
  let simp = fitPolygon(raw);
  if (sA2(simp) < 0) { const t = []; for (let i = simp.length - 2; i >= 0; i -= 2) t.push(simp[i], simp[i + 1]); simp = t; }
  const mr = minAreaRect(simp), minD = Math.min(mr.w, mr.d), maxD = Math.max(mr.w, mr.d);
  if (minD < 2.35 || maxD / minD > 16) return null;
  let cx = 0, cz = 0; const sn = simp.length >> 1;
  for (let i = 0; i < simp.length; i += 2) { cx += simp[i]; cz += simp[i + 1]; }
  cx /= sn; cz /= sn;
  const sArea = polygonArea(simp);
  return { id: String(f.id), pts: simp, cx, cz, area: sArea, fill: sArea / Math.max(1e-6, mr.w * mr.d), aspect: maxD / minD, hRaw: +f.height || 0, fl: +f.floors || 0, cls: f.cls, sub: f.sub, ...bbox(simp) };
}

// ---------- SKRB slot codec ----------
export function decodeSlotRecords(u8, o0, o1, tx, tz) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const cx0 = tx * CHUNK, cz0 = tz * CHUNK;
  let o = o0; const nb = dv.getUint16(o, true); o += 2;
  const recs = new Array(nb);
  for (let k = 0; k < nb; k++) {
    const s = o, hd = dv.getUint16(o, true), ay = u8[o + 3], nv = hd & 15; o += 4;
    let pts;
    if (!nv) {
      const cx = deq(dv.getUint16(o, true), cx0), cz = deq(dv.getUint16(o + 2, true), cz0);
      const hw = u8[o + 4] * .25, hd2 = u8[o + 5] * .25, a = ay * Math.PI / 256, ux = Math.cos(a) * hw, uz = Math.sin(a) * hw, nx = -Math.sin(a) * hd2, nz = Math.cos(a) * hd2; o += 6;
      pts = [cx - ux - nx, cz - uz - nz, cx + ux - nx, cz + uz - nz, cx + ux + nx, cz + uz + nz, cx - ux + nx, cz - uz + nz];
    } else {
      pts = new Array(nv * 2);
      for (let i = 0; i < nv * 2; i += 2, o += 4) { pts[i] = deq(dv.getUint16(o, true), cx0); pts[i + 1] = deq(dv.getUint16(o + 2, true), cz0); }
    }
    let cx = 0, cz = 0; const m = pts.length >> 1;
    for (let i = 0; i < pts.length; i += 2) { cx += pts[i]; cz += pts[i + 1]; }
    recs[k] = { bytes: u8.subarray(s, o), hdr: hd, h8: u8[s + 2], nv, pts, cx: cx / m, cz: cz / m, area: polygonArea(pts), ...bbox(pts) };
  }
  return { recs, tail: u8.subarray(o, o1) };
}
export function encodePolyRecord(hdr, h8, pts, tx, tz) {
  const nv = pts.length >> 1, b = Buffer.alloc(4 + nv * 4), cx0 = tx * CHUNK, cz0 = tz * CHUNK;
  b.writeUInt16LE((hdr & 0xfff0) | nv, 0); b[2] = h8; b[3] = 0;
  for (let i = 0; i < nv; i++) { b.writeUInt16LE(quant(pts[i * 2], cx0), 4 + i * 4); b.writeUInt16LE(quant(pts[i * 2 + 1], cz0), 6 + i * 4); }
  return b;
}
// 인코딩 후 readSlot이 복원할 좌표(0.1 m)로 검사
function roundTrip(pts, tx, tz) {
  const cx0 = tx * CHUNK, cz0 = tz * CHUNK, out = new Array(pts.length);
  for (let i = 0; i < pts.length; i += 2) { out[i] = deq(quant(pts[i], cx0), cx0); out[i + 1] = deq(quant(pts[i + 1], cz0), cz0); }
  return out;
}
function validPoly(pts, h) {
  return isSimplePolygon(pts) && polygonArea(pts) >= 12 && !sliverReason(pts, h);
}

// ---------- slot patch ----------
// cands: prepareFeature 결과 중 중심이 이 청크에 든 것 (id 순 정렬)
export function patchSlot(u8, o0, o1, tx, tz, cands, opts = {}) {
  const cap = opts.cap ?? M_CAP, iouMin = opts.iouMin ?? IOU_MIN, fillMax = opts.fillMax ?? FILL_MAX;
  const { recs, tail } = decodeSlotRecords(u8, o0, o1, tx, tz);
  const st = { before: recs.length, replaced: 0, added: 0, capped: recs.length >= OLD_CAP, rects: recs.filter(r => !r.nv).length, matched: 0, rectish: 0, invalid: 0 };
  // 1) 사각형 레코드 -> Overture 다각형 (IoU 내림차순 탐욕 1:1 매칭)
  const pairs = [];
  for (let i = 0; i < recs.length; i++) {
    const r = recs[i];
    for (let j = 0; j < cands.length; j++) {
      const c = cands[j];
      if (c.x1 < r.x0 || c.x0 > r.x1 || c.z1 < r.z0 || c.z0 > r.z1) continue;
      const ia = interArea(r.pts, r, c.pts, c);
      if (ia <= 0) continue;
      pairs.push([ia / (r.area + c.area - ia), i, j, ia]);
    }
  }
  pairs.sort((a, b) => b[0] - a[0] || a[1] - b[1] || a[2] - b[2]);
  const usedR = new Uint8Array(recs.length), usedC = new Uint8Array(cands.length), out = recs.map(r => ({ bytes: r.bytes, pts: r.pts, cx: r.cx, cz: r.cz, area: r.area, x0: r.x0, z0: r.z0, x1: r.x1, z1: r.z1 }));
  for (const [iou, i, j] of pairs) {
    if (usedR[i] || usedC[j]) continue;
    const r = recs[i], c = cands[j];
    // 같은 건물로 보는 쌍은 채우기 후보에서 뺀다 (사각형이든 다각형이든)
    if (iou >= 0.3) usedC[j] = 1;
    if (iou < iouMin) continue;
    usedR[i] = 1;
    if (r.nv) continue;
    st.matched++;
    if (c.fill >= fillMax) { st.rectish++; continue; }
    const q = roundTrip(c.pts, tx, tz);
    if (!validPoly(q, decodeH8(r.h8))) { st.invalid++; continue; }
    out[i] = { bytes: encodePolyRecord(r.hdr, r.h8, c.pts, tx, tz), pts: q, cx: c.cx, cz: c.cz, area: polygonArea(q), ...bbox(q) };
    st.replaced++;
  }
  // 2) 채움: 기존(교체 후) 건물과 겹치지 않는 Overture 건물을 우선순위대로 cap까지.
  //    440 상한에 잘린 청크와, 원본에 아예 빠진 건물(대전 둔산 아파트 단지처럼 상한 아래 청크)을 함께 메운다
  if (cap > recs.length) {
    const pool = [];
    for (let j = 0; j < cands.length; j++) {
      if (usedC[j]) continue;
      const c = cands[j], kind = mapOvertureKind(c.cls, c.sub, c.hRaw, c.fl, c.area, c.aspect);
      const { h, est } = resolveHeight(kind, c.hRaw, c.fl, c.area, c.aspect, c.cx, c.cz);
      pool.push({ c, kind, h, est, pri: h * 3.5 + Math.min(700, c.area) });
    }
    pool.sort((a, b) => b.pri - a.pri || (a.c.id < b.c.id ? -1 : a.c.id > b.c.id ? 1 : 0));
    const CELL = 16, grid = new Map(), gk = (x, z) => x * 100003 + z;
    const addG = o => { for (let x = Math.floor(o.x0 / CELL); x <= Math.floor(o.x1 / CELL); x++) for (let z = Math.floor(o.z0 / CELL); z <= Math.floor(o.z1 / CELL); z++) { const k = gk(x, z); (grid.get(k) || grid.set(k, []).get(k)).push(o); } };
    for (const o of out) addG(o);
    for (const p of pool) {
      if (out.length >= cap) break;
      const c = p.c, q = roundTrip(c.pts, tx, tz);
      if (!validPoly(q, p.h)) continue;
      const qb = bbox(q), qa = polygonArea(q);
      let dup = false; const seen = new Set();
      for (let x = Math.floor((qb.x0 - 2) / CELL); x <= Math.floor((qb.x1 + 2) / CELL) && !dup; x++) for (let z = Math.floor((qb.z0 - 2) / CELL); z <= Math.floor((qb.z1 + 2) / CELL) && !dup; z++) {
        for (const o of grid.get(gk(x, z)) || []) {
          if (seen.has(o)) continue; seen.add(o);
          if (o.x1 < qb.x0 - 1 || o.x0 > qb.x1 + 1 || o.z1 < qb.z0 - 1 || o.z0 > qb.z1 + 1) continue;
          if (Math.hypot(c.cx - o.cx, c.cz - o.cz) < 4.2 || pip(c.cx, c.cz, o.pts) || pip(o.cx, o.cz, q)) { dup = true; break; }
          if (interArea(q, qb, o.pts, o) > 0.08 * Math.min(qa, o.area)) { dup = true; break; }
        }
      }
      if (dup) continue;
      const { roofIdx, glass } = pickRoofAndGlass(p.kind, p.h, c.cx, c.cz);
      const hdr = ((p.kind & 7) << 4) | (glass << 7) | ((roofIdx & 15) << 8) | (p.est ? HEST_BIT : 0);
      const o = { bytes: encodePolyRecord(hdr, encodeH8(p.h), c.pts, tx, tz), pts: q, cx: c.cx, cz: c.cz, area: qa, ...qb };
      out.push(o); addG(o); st.added++;
    }
  }
  st.after = out.length;
  if (!st.replaced && !st.added) return { buf: null, st };
  let len = 2; for (const o of out) len += o.bytes.length; len += tail.length;
  const buf = Buffer.alloc(len); let w = 0;
  buf.writeUInt16LE(out.length, 0); w = 2;
  for (const o of out) { buf.set(o.bytes, w); w += o.bytes.length; }
  buf.set(tail, w);
  return { buf, st };
}

// ---------- tile patch ----------
// isTarget(tx, tz, n): 이 청크(원래 n동)를 고칠지 (Overture 범위 안 + 서울 청크 아님). candsFor(tx, tz): 후보 배열. opts.onSlot(tx, tz, st): 칸별 통계
export function patchTile(compressed, gx, gz, isTarget, candsFor, opts = {}) {
  const u8 = zlib.inflateRawSync(compressed), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (dv.getUint32(0, true) !== SKRB_MAGIC) throw new Error(`bad magic m_${gx}_${gz}`);
  const parts = [], tot = { slots: 0, replaced: 0, added: 0, cappedSlots: 0, maxAfter: 0, before: 0, after: 0, rects: 0, matched: 0, rectish: 0, invalid: 0 };
  let changed = false;
  for (let sl = 0; sl < 1024; sl++) {
    const o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
    let seg = u8.subarray(o0, o1);
    const tx = gx * 32 + (sl & 31), tz = gz * 32 + (sl >> 5);
    if (o1 > o0 + 2 && isTarget(tx, tz, dv.getUint16(o0, true))) {
      const { buf, st } = patchSlot(u8, o0, o1, tx, tz, candsFor(tx, tz), opts);
      opts.onSlot?.(tx, tz, st);
      tot.slots++; tot.replaced += st.replaced; tot.added += st.added; if (st.capped) tot.cappedSlots++;
      tot.maxAfter = Math.max(tot.maxAfter, st.after);
      for (const k of ['before', 'after', 'rects', 'matched', 'rectish', 'invalid']) tot[k] += st[k];
      if (buf) { seg = buf.length & 1 ? Buffer.concat([buf, Buffer.alloc(1)]) : buf; changed = true; }
    }
    parts.push(seg);
  }
  if (!changed) return { out: null, tot };
  let payload = 0; for (const p of parts) payload += p.length;
  const raw = Buffer.alloc(4104 + payload);
  raw.writeUInt32LE(SKRB_MAGIC, 0);
  let cur = 4104;
  for (let i = 0; i < 1024; i++) { raw.writeUInt32LE(cur, 4 + i * 4); raw.set(parts[i], cur); cur += parts[i].length; }
  raw.writeUInt32LE(cur, 4 + 1024 * 4);
  return { out: zlib.deflateRawSync(raw, { level: 9 }), tot };
}

// ---------- range ----------
// data/overture-korea-cores.json region 규칙 (fetch-overture-korea-buildings.py in_region과 같음): 남한이면 true
export function makeInRegion(R) {
  const inB = (lon, lat, [w, s, e, n]) => lon >= w && lon <= e && lat >= s && lat <= n;
  return (lon, lat) => {
    if (!inB(lon, lat, R.bbox)) return false;
    if (R.keep.some(b => inB(lon, lat, b))) return true;
    if (R.drop.some(b => inB(lon, lat, b))) return false;
    const L = R.mdl;
    for (let i = 0; i + 1 < L.length; i++) {
      const [x0, y0] = L[i], [x1, y1] = L[i + 1];
      if (lon >= x0 && lon <= x1) return lat < y0 + (y1 - y0) * (lon - x0) / (x1 - x0);
    }
    return true;
  };
}

// ---------- CLI ----------
// 원래(보강 전) 타일이 있는 커밋: 726f99a7e(첫 Overture 보강)의 부모. 출력은 언제나 이 타일에서 다시 만든다
export const BASE_REV = '812b32007';
const gitShow = (ROOT, rev, rel) => {
  try { return execFileSync('git', ['show', `${rev}:${rel}`], { cwd: ROOT, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; }
};

async function openOverture(file) {
  const { DuckDBInstance } = await import('@duckdb/node-api');
  const db = await DuckDBInstance.create(':memory:', { threads: '8', memory_limit: '4GB' });
  const conn = await db.connect();
  const esc = file.replace(/'/g, "''");
  // 외접 상자 중심이 [lo0, lo1] x [la0, la1]에 든 건물, id 순 (앞 네 조건은 행 그룹 건너뛰기용)
  const read = async (lo0, la0, lo1, la1) => {
    const res = await conn.runAndReadAll(`SELECT id, height, num_floors, class, subtype, ring FROM '${esc}'
      WHERE bbox.xmin <= ${lo1} AND bbox.xmax >= ${lo0} AND bbox.ymin <= ${la1} AND bbox.ymax >= ${la0}
        AND (bbox.xmin + bbox.xmax) / 2 >= ${lo0} AND (bbox.xmin + bbox.xmax) / 2 < ${lo1}
        AND (bbox.ymin + bbox.ymax) / 2 >= ${la0} AND (bbox.ymin + bbox.ymax) / 2 < ${la1} ORDER BY id`);
    const out = [];
    for (const r of res.getRowObjectsJson()) {
      const ring = String(r.ring || '').split(',').map(Number);
      if (ring.length >= 8) out.push({ id: r.id, ring, height: r.height == null ? 0 : +r.height, floors: r.num_floors == null ? 0 : +r.num_floors, cls: r.class, sub: r.subtype });
    }
    return out;
  };
  return { read, close: () => { conn.closeSync?.(); db.closeSync?.(); } };
}

async function main() {
  const arg = (k, d) => { const f = process.argv.find(a => a.startsWith(`--${k}=`)); return f ? f.slice(k.length + 3) : d; };
  const ROOT = path.resolve(arg('root', '.'));
  const file = arg('overture'); if (!file) throw new Error('--overture=<parquet> required');
  const cfg = JSON.parse(fs.readFileSync(arg('bbox-json', path.join(ROOT, 'data/overture-korea-cores.json')), 'utf8'));
  const base = arg('base', BASE_REV); // 'worktree'면 지금 파일에서 시작 (이미 고친 타일이면 또 더하므로 시험용)
  const dry = process.argv.includes('--dry'), minB = +arg('min-bldgs', 0), statsFile = arg('stats');
  const stats = [];
  const opts = { iouMin: +arg('iou', IOU_MIN), fillMax: +arg('fill', FILL_MAX), cap: +arg('cap', M_CAP), onSlot: statsFile ? (tx, tz, st) => { if (st.added || st.replaced) stats.push([tx, tz, st.before, st.after, st.added, st.replaced]); } : null };
  const t0 = Date.now();
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
  const seoul = (tx, tz) => !!manifest.chunks?.[`${tx},${tz}`];
  let inRange, tileKeys, featIn = () => true;
  const allTiles = (base === 'worktree' ? fs.readdirSync(path.join(ROOT, 'public/korea')) : execFileSync('git', ['ls-tree', '--name-only', `${base}:public/korea`], { cwd: ROOT, encoding: 'utf8' }).split('\n'))
    .filter(f => /^m_-?\d+_-?\d+\.bin$/.test(f)).map(f => f.slice(2, -4));
  if (cfg.region) {
    // 남한 전역: 청크 중심이 region 안
    const inR = makeInRegion(cfg.region);
    inRange = (tx, tz) => inR(...toLL((tx + 0.5) * CHUNK, (tz + 0.5) * CHUNK).reverse());
    featIn = c => inR(...toLL((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2).reverse()); // 경계 청크에 북한, 일본 건물이 끼지 않게
    const [w, s, e, n] = cfg.region.bbox, [x0, z1] = toXZ(s, w), [x1, z0] = toXZ(n, e);
    tileKeys = allTiles.filter(k => { const [gx, gz] = k.split('_').map(Number), T = CHUNK * 32; return (gx + 1) * T > x0 && gx * T < x1 && (gz + 1) * T > z0 && gz * T < z1; });
  } else {
    // 예전 상자 방식: 청크 네 모서리가 모두 상자(합집합) 안
    const xzBoxes = cfg.boxes.map(({ bbox: [w, s, e, n] }) => { const [x0, z1] = toXZ(s, w), [x1, z0] = toXZ(n, e); return { x0, z0, x1, z1 }; });
    const covered = (x, z) => xzBoxes.some(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1);
    inRange = (tx, tz) => covered(tx * CHUNK, tz * CHUNK) && covered((tx + 1) * CHUNK, tz * CHUNK) && covered(tx * CHUNK, (tz + 1) * CHUNK) && covered((tx + 1) * CHUNK, (tz + 1) * CHUNK);
    const gset = new Set();
    for (const b of xzBoxes) for (let gx = Math.floor(b.x0 / CHUNK / 32); gx <= Math.floor(b.x1 / CHUNK / 32); gx++) for (let gz = Math.floor(b.z0 / CHUNK / 32); gz <= Math.floor(b.z1 / CHUNK / 32); gz++) gset.add(`${gx}_${gz}`);
    tileKeys = allTiles.filter(k => gset.has(k));
  }
  // --min-bldgs=N: 원래 N동 이상인 청크(도시, 읍)만
  const isTarget = (tx, tz, n) => !seoul(tx, tz) && n >= minB && inRange(tx, tz);
  const ov = await openOverture(file);
  const T = { tiles: 0, slots: 0, replaced: 0, added: 0, cappedSlots: 0, maxAfter: 0, before: 0, after: 0, rects: 0, matched: 0, rectish: 0, invalid: 0, feats: 0, bytesBase: 0, bytesOut: 0, bytesWorktree: 0, written: 0 };
  for (const k of tileKeys.sort()) {
    const rel = `public/korea/m_${k}.bin`, fp = path.join(ROOT, rel);
    const comp = base === 'worktree' ? fs.readFileSync(fp) : gitShow(ROOT, base, rel);
    if (!comp) continue;
    const [gx, gz] = k.split('_').map(Number), T0 = CHUNK * 32, M = 250;
    const [la1, lo0] = toLL(gx * T0 - M, gz * T0 - M), [la0, lo1] = toLL((gx + 1) * T0 + M, (gz + 1) * T0 + M);
    const byChunk = new Map();
    for (const f of await ov.read(lo0, la0, lo1, la1)) {
      const c = prepareFeature(f); if (!c || !featIn(c)) continue;
      const tx = Math.floor(c.cx / CHUNK), tz = Math.floor(c.cz / CHUNK);
      if (tx >> 5 !== gx || tz >> 5 !== gz) continue;
      const ck = `${tx},${tz}`;
      (byChunk.get(ck) || byChunk.set(ck, []).get(ck)).push(c); T.feats++;
    }
    const { out, tot } = patchTile(comp, gx, gz, isTarget, (tx, tz) => byChunk.get(`${tx},${tz}`) || [], opts);
    for (const q of ['slots', 'replaced', 'added', 'cappedSlots', 'before', 'after', 'rects', 'matched', 'rectish', 'invalid']) T[q] += tot[q];
    T.maxAfter = Math.max(T.maxAfter, tot.maxAfter);
    const res = out || comp, cur = fs.existsSync(fp) ? fs.readFileSync(fp) : null;
    T.bytesBase += comp.length; T.bytesOut += res.length; T.bytesWorktree += cur ? cur.length : 0;
    if (out) { T.tiles++; console.log(`  m_${k}: slots ${tot.slots}, capped ${tot.cappedSlots}, +${tot.added} added, ${tot.replaced} polygons, ${comp.length} -> ${out.length} B`); }
    if (!dry && (!cur || Buffer.compare(cur, res))) { fs.writeFileSync(fp, res); T.written++; }
  }
  ov.close();
  if (statsFile) fs.writeFileSync(statsFile, JSON.stringify(stats));
  console.log(JSON.stringify({ base, minB, ...T, growthVsBase: T.bytesOut - T.bytesBase, growthVsWorktree: T.bytesOut - T.bytesWorktree, sec: +((Date.now() - t0) / 1000).toFixed(1) }));
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main().catch(e => { console.error(e); process.exit(1); });
