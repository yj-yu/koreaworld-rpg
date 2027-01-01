#!/usr/bin/env node
// 지방 주유소,LPG 충전소 앞마당(추정 배치, estimated): 일반형 캐노피, 주유기 섬 2개, 콘크리트 앞마당, 낮에 주유 중인 차 0~2대.
//   자리: public/korea m_ 타일 간판 이름(OSM via Overture, ODbL)이 '주유소'를 품거나 '충전소'로 끝나는 점(전기차 충전소는 뺌), 80 m 안 중복은 하나.
//     남한 안(scripts/lib/korea-cells.mjs korea), 서울 청크 안은 뺀다(서울은 scripts/bake-gas-stations.mjs 캐노피가 따로 있음).
//   앞마당: 간판 점 50 m 안 가장 가까운 차도(c <= 5, 다리 아님) 옆, 간판 쪽에 길과 나란히, 앞 가장자리가 차도 끝에서 2 m.
//     크기 길 방향 20 또는 16 m x 깊이 14, 12, 10 m(간판 61 %가 주유소 사무동 건물 안이라 앞마당은 길과 사무동 사이에 들어가야 함),
//     건물, 다른 차도(반폭 + 1 m), 자기 차도(반폭 + 1 m), 철도(선로 가운데선이 앞마당 끝 3.5 m 안), 이미 있는 주차 차(public/data/parking, parking-kr, rest-veh)와 겹치면
//     큰 것부터, 길 따라 0, ±6, ±12, ±18 m로 옮겨 보고 안 되면 뺀다. 런타임은 20 x 14 m 모델을 이 크기로 늘이고 줄인다. 브랜드 색,로고 없음(흰 지붕, 회색 띠).
//   차: 해시로 0대 30 %, 1대 45 %, 2대 25 %, 주유기 섬 양옆 4자리 중 고른 자리, 우측 통행 진행 방향(앞마당 쪽 법선이 차 오른쪽, V13 택시 규칙).
// 출력: public/data/fuel-stations.bin (형식은 아래 쓰기 부분), 런타임 public/traffic-ext/fuel-stations.js
// 사용: node scripts/bake-fuel-stations.mjs [--check]
import { outsidePad } from './lib/fuel-pad-bounds.mjs';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { hash, inPoly, segD, near, nearRail, seoulChunk, korea, O } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/data/fuel-stations.bin'), CHECK = process.argv.includes('--check');
const st = { signs: 0, sites: 0, seoul: 0, outside: 0, noRoad: 0, noRoom: 0, small: 0, stations: 0, cars: 0 };
// 1) 간판 점
const pts = [];
for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^m_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
  const [, GX, GZ] = f.match(/^m_(-?\d+)_(-?\d+)/).map(Number), m = zlib.inflateRawSync(fs.readFileSync(path.join(ROOT, 'public/korea', f)));
  for (let sl = 0; sl < 1024; sl++) {
    const o0 = m.readUInt32LE(4 + sl * 4), o1 = m.readUInt32LE(8 + sl * 4); if (o1 <= o0 + 2) continue;
    const tx = GX * 32 + (sl & 31), tz = GZ * 32 + (sl >> 5); let o = o0; const nb = m.readUInt16LE(o); o += 2;
    for (let k = 0; k < nb; k++) { const nv = m.readUInt16LE(o) & 15; o += 4 + (nv ? nv * 4 : 6); }
    for (let k = 0, ns = o < o1 ? m[o++] : 0; k < ns && o + 6 <= o1; k++) {
      const x = tx * 500 - 250 + m.readUInt16LE(o) / 64, z = tz * 500 - 250 + m.readUInt16LE(o + 2) / 64, nm = m.subarray(o + 6, o + 6 + m[o + 5]).toString('utf8'); o += 6 + m[o + 5];
      if ((/주유소/.test(nm) || /충전소$/.test(nm)) && !/전기|EV|수소/.test(nm)) { st.signs++; pts.push([x, z]); }
    }
  }
}
// 80 m 안 하나(먼저 나온 것)
const sites = [], grid = new Map();
for (const [x, z] of pts) {
  const gx = Math.floor(x / 80), gz = Math.floor(z / 80); let dup = false;
  for (let a = -1; a <= 1 && !dup; a++) for (let b = -1; b <= 1 && !dup; b++) for (const [px, pz] of grid.get((gx + a) + ',' + (gz + b)) || []) if (Math.hypot(px - x, pz - z) < 80) { dup = true; break; }
  if (dup) continue; (grid.get(gx + ',' + gz) || grid.set(gx + ',' + gz, []).get(gx + ',' + gz)).push([x, z]); sites.push([x, z]);
}
st.sites = sites.length;
// 이미 있는 주차 차(골목 2 km 0.05 m, 갓길,쉼터 6 km 0.15 m)
const parkedAt = new Map();
for (const [D, T] of [['parking', 2000], ['parking-kr', 6000], ['rest-veh', 6000]]) {
  const dir = path.join(ROOT, 'public/data', D); if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) {
    const m = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/); if (!m) continue; const b = fs.readFileSync(path.join(dir, f)), q = T / 4e4;
    for (let i = 0, n = b.readUInt32LE(4); i < n; i++) { const o = 8 + i * 6, x = +m[1] * T + b.readUInt16LE(o) * q, z = +m[2] * T + b.readUInt16LE(o + 2) * q, k = Math.floor(x / 50) + ',' + Math.floor(z / 50); (parkedAt.get(k) || parkedAt.set(k, []).get(k)).push(x, z); }
  }
}
// 앞마당 사각형(가운데 cx, cz, 길 방향 u, 반 길이 hl, 반 깊이 hd)에 3 m 간격 점 + 테두리 1 m 바깥
const padPts = (cx, cz, ux, uz, hl, hd) => { const p = []; for (let a = -hl - 1; a <= hl + 1.01; a += (2 * hl + 2) / Math.ceil((2 * hl + 2) / 3)) for (let s = -hd - 1; s <= hd + 1.01; s += (2 * hd + 2) / Math.ceil((2 * hd + 2) / 3)) p.push([cx + ux * a - uz * s, cz + uz * a + ux * s]); return p; };
const inPad = (x, z, cx, cz, ux, uz, hl, hd) => { const dx = x - cx, dz = z - cz; return Math.abs(dx * ux + dz * uz) <= hl + 1 && Math.abs(-dx * uz + dz * ux) <= hd + 1; };
const blocked = (cx, cz, ux, uz, hl, hd) => {
  const P = padPts(cx, cz, ux, uz, hl, hd);
  if (P.some(([x, z]) => seoulChunk(Math.floor(x / 500), Math.floor(z / 500)))) return true;
  // 철도(지상,고가,건널목, public/korea/rw_*.json): 앞마당 + 1 m 테두리 점이 선로 가운데선 2.5 m 안이면 막힘(bake-regional-osm-fuel.mjs와 같은 규칙)
  if (nearRail(P, 2.5)) return true;
  // Include the 1 m border even on a diagonal. The road clearance
  // below also includes its half-width and the existing 1 m setback.
  const extent = Math.hypot(hl + 1, hd + 1) + 1e-6;
  if (near(cx, cz, c => c.b.some(B => {
    if (outsidePad(B, cx, cz, extent)) return false;
    for (let i = 0; i < B.length; i += 2) {
      if (inPad(B[i], B[i + 1], cx, cz, ux, uz, hl, hd)) return true;
    }
    return P.some(([x, z]) => inPoly(x, z, B));
  }) || c.r.some(([hw, R, rc]) => {
    if (rc > 6 || outsidePad(R, cx, cz, extent + hw + 1)) return false;
    for (let i = 0; i + 3 < R.length; i += 2) {
      if (P.some(([x, z]) => segD(x, z, R[i], R[i + 1], R[i + 2], R[i + 3]) < hw + 1)) return true;
    }
    return false;
  }))) return true;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const Q = parkedAt.get((Math.floor(cx / 50) + a) + ',' + (Math.floor(cz / 50) + b)); if (Q) for (let i = 0; i < Q.length; i += 2) if (inPad(Q[i], Q[i + 1], cx, cz, ux, uz, hl, hd)) return true; }
  return false;
};
// 2) 자리 잡기
const rows = [], taken = [];
for (const [sx, sz] of sites) {
  const lo = sx / O.kx + O.lon, la = O.lat - sz / O.kz;
  if (!korea(lo, la)) { st.outside++; continue; }
  if (seoulChunk(Math.floor(sx / 500), Math.floor(sz / 500))) { st.seoul++; continue; }
  // 가장 가까운 차도
  let best = null;
  near(sx, sz, c => { for (const R of c.r) { const [hw, P, rc, br] = R; if (rc > 5 || br) continue; for (let i = 0; i + 3 < P.length; i += 2) { const d = segD(sx, sz, P[i], P[i + 1], P[i + 2], P[i + 3]) - hw; if (d < 50 && (!best || d < best[0])) best = [d, hw, P, i]; } } return false; });
  if (!best) { st.noRoad++; continue; }
  const [, hw, P, i] = best, dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const t = Math.max(0, Math.min(1, ((sx - P[i]) * dx + (sz - P[i + 1]) * dz) / (L * L))), fx0 = P[i] + dx * t, fz0 = P[i + 1] + dz * t;
  // 간판 쪽 법선 n
  let nx = -uz, nz = ux; if ((sx - fx0) * nx + (sz - fz0) * nz < 0) { nx = -nx; nz = -nz; }
  let got = null;
  for (const [hl, hd] of [[10, 7], [10, 6], [8, 6], [10, 5], [8, 5]]) {
    for (const sh of [0, 6, -6, 12, -12, 18, -18]) {
      const cx = fx0 + ux * sh + nx * (hw + 2 + hd), cz = fz0 + uz * sh + nz * (hw + 2 + hd);
      if (taken.some(([a, b]) => Math.hypot(a - cx, b - cz) < 30)) continue;
      // 굽은 길에서 접선으로 옮기면 길에서 떨어지므로, 앞 가장자리 2.5 m 바깥(가운데와 양 끝)이 자기 차도 반폭 + 1 m 안이어야 한다
      const fr = [0, hl - 1, 1 - hl].every(a => { const qx = cx + ux * a - nx * (hd + 2.5), qz = cz + uz * a - nz * (hd + 2.5); for (let k = 0; k + 3 < P.length; k += 2) if (segD(qx, qz, P[k], P[k + 1], P[k + 2], P[k + 3]) < hw + 1) return true; return false; });
      if (fr && !blocked(cx, cz, ux, uz, hl, hd)) { got = [cx, cz, (hl === 8 ? 1 : 0) | (7 - hd) << 1]; break; }
    }
    if (got) break;
  }
  if (!got) { st.noRoom++; continue; }
  const [cx, cz, small] = got; st.small += small > 0;
  // 차 앞 방향 f = (nz, -nx): 앞마당 쪽 법선 n이 오른쪽(-fz, fx). 모델 앞(+z)이 f
  const yaw = Math.round(Math.atan2(nz, -nx) / (2 * Math.PI) * 256) & 255;
  const h = hash(Math.round(cx), Math.round(cz)), nCar = h < 0.3 ? 0 : h < 0.75 ? 1 : 2;
  // 자리 4개(섬 2개 x 양옆) 중 서로 다른 둘: 비트 0~1 대수, 2~3 첫 자리, 4~5 둘째 자리, 6~7 색 갈래
  const s1 = Math.floor(hash(Math.round(cz), Math.round(cx)) * 4), s2 = (s1 + 1 + Math.floor(hash(Math.round(cx) + 7, 3) * 3)) % 4, cv = Math.floor(hash(11, Math.round(cx + cz)) * 4);
  rows.push(Math.round(cx * 10), Math.round(cz * 10), yaw, nCar | s1 << 2 | s2 << 4 | cv << 6, small);
  taken.push([cx, cz]); st.stations++; st.cars += nCar;
}
// 'FUEL' u32, u16 판 1, u8 플래그(1 = 추정 배치 estimated), u8 0, u32 개수, 주유소마다 i32 x*10, i32 z*10, u8 방향(1/256 바퀴, 모델 +z가 차 앞),
//   u8 차(비트 0~1 대수 0~2, 2~3 첫 자리, 4~5 둘째 자리, 6~7 색 갈래), u8 크기(비트 0: 길이 16 m(아니면 20 m), 비트 1~2: 깊이 14 - 2 x 값 m)
const n = rows.length / 5, buf = Buffer.alloc(12 + n * 11);
buf.writeUInt32LE(0x4c455546, 0); buf.writeUInt16LE(1, 4); buf[6] = 1; buf.writeUInt32LE(n, 8);
for (let k = 0; k < n; k++) { const o = 12 + k * 11; buf.writeInt32LE(rows[k * 5], o); buf.writeInt32LE(rows[k * 5 + 1], o + 4); buf[o + 8] = rows[k * 5 + 2]; buf[o + 9] = rows[k * 5 + 3]; buf[o + 10] = rows[k * 5 + 4]; }
if (CHECK) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT).equals(buf); console.log(`[fuel-stations] --check: ${n} stations, ${same ? 'same' : 'MISMATCH'}`); process.exit(same ? 0 : 1); }
fs.writeFileSync(OUT, buf);
console.log(`[fuel-stations] ${n} stations, ${buf.length} B`, JSON.stringify(st));
