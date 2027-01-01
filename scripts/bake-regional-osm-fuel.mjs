#!/usr/bin/env node
// 지방 주유소(OSM amenity=fuel) 더 + 전기차 충전소(amenity=charging_station) 자리(추정 배치, estimated), 상표,이름 없음
//   입력: raw/osm/fuel-charging-korea.json (node scripts/fetch-osm-fuel-charging.mjs, OSM via Overpass, ODbL). 없으면 건너뜀(--check도 0으로 끝남)
//   지금: public/data/fuel-stations.bin(scripts/bake-fuel-stations.mjs)은 간판 이름 '주유소'로만 3,191곳, OSM 지방 주유소 6,126곳 중 80 m 안에 그 자리가 있는 곳은 1,146곳뿐,
//     전기차 충전소는 간판에서 뺐음(지방 OSM 1,031곳). 이 굽기는 그 빈 곳만 채움(같은 런타임 public/traffic-ext/fuel-stations.js가 두 번째 묶음으로 그림)
//   주유소: fuel-stations.bin 자리와 80 m 안이면 뺌(이미 있음), 서로 80 m 안 하나. 앞마당 자리,크기,차는 scripts/bake-fuel-stations.mjs와 같은 규칙(Copy-First):
//     50 m 안 가장 가까운 차도(c <= 5, 다리 아님) 옆, 점 쪽, 앞 가장자리가 차도 끝에서 2 m, 크기 20/16 x 14/12/10 m, 건물,다른 차도,주차 차,철도(public/korea/rw_*.json 선로 가운데선이 앞마당 끝 3.5 m 안)와 겹치면 길 따라 옮김
//   충전소: 건물 안(indoor, covered, level, 지하) 태그나 건물 윤곽 안 점은 뺌(주차 건물 안), 40 m 안 차도(c <= 5) 옆 길가 충전 칸:
//     자리 수(capacity) ≥ 4면 4칸 + 지붕(길 방향 11 x 깊이 7.5 m), 아니면 2칸(6 x 7 m), 모르면 해시 30 % 4칸. 앞 가장자리가 차도 끝에서 2 m(주유소와 같음: 앞마당 1 m 테두리가 자기 차도 반폭 + 1 m에 안 걸리게).
//     어느 주유소(있던 것 + 새것) 60 m 안이면 뺌(주유소 앞마당이 그 자리), 충전소끼리 40 m 안 하나. 충전 중인 차 0~2대(칸 중 고름, 낮)
// 출력: public/data/fuel-osm.bin, 'FUEL' 형식 그대로(11 B씩): 크기 바이트 비트 3 = 충전소(비트 0 = 4칸 지붕형), 주유소면 기존과 같은 뜻.
//   차 바이트: 주유소는 기존과 같음, 충전소는 비트 0~1 대수, 2~3 첫 칸, 4~5 둘째 칸, 6~7 색 갈래
// 사용: node scripts/bake-regional-osm-fuel.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { hash, inPoly, segD, near, nearRail, seoulChunk, korea, O, xz, cellOf } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/fuel-charging-korea.json'), OUT = path.join(ROOT, 'public/data/fuel-osm.bin'), CHECK = process.argv.includes('--check');
// --standard-ev rebuilds only the public charging supplement without an OSM download.
const surveyOnly = process.argv.includes('--standard-ev');
if (!surveyOnly && !process.argv.includes('--refit') && !process.argv.includes('--prune') && !fs.existsSync(RAW)) {
  console.log('[osm-fuel] No source extract. Use --refit to check existing estimates.');
  process.exit(0);
}
const st = { osmFuel: 0, osmCharging: 0, seoul: 0, outside: 0, haveFuel: 0, dupFuel: 0, indoor: 0, inBldg: 0, nearFuel: 0, dupEv: 0, noRoad: 0, noRoom: 0, fuel: 0, ev: 0, ev4: 0, evArterial: 0, cars: 0 };
// 있던 주유소(fuel-stations.bin)
const old = [];
{ const b = fs.readFileSync(path.join(ROOT, 'public/data/fuel-stations.bin')); for (let k = 0, n = b.readUInt32LE(8); k < n; k++) { const o = 12 + k * 11; old.push([b.readInt32LE(o) / 10, b.readInt32LE(o + 4) / 10]); } }
const mkGrid = c => { const g = new Map(); return { add(x, z) { const k = Math.floor(x / c) + ',' + Math.floor(z / c); (g.get(k) || g.set(k, []).get(k)).push([x, z]); }, near(x, z, r) { const i0 = Math.floor(x / c), j0 = Math.floor(z / c), n = Math.ceil(r / c); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (const [px, pz] of g.get((i0 + a) + ',' + (j0 + b)) || []) if (Math.hypot(px - x, pz - z) < r) return true; return false; } }; };
const oldG = mkGrid(100); for (const [x, z] of old) oldG.add(x, z);
// 이미 있는 주차 차(bake-fuel-stations.mjs와 같음)
const parkedAt = new Map();
for (const [D, T] of [['parking', 2000], ['parking-kr', 6000], ['rest-veh', 6000]]) {
  const dir = path.join(ROOT, 'public/data', D); if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) {
    const m = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/); if (!m) continue; const b = fs.readFileSync(path.join(dir, f)), q = T / 4e4;
    for (let i = 0, n = b.readUInt32LE(4); i < n; i++) { const o = 8 + i * 6, x = +m[1] * T + b.readUInt16LE(o) * q, z = +m[2] * T + b.readUInt16LE(o + 2) * q, k = Math.floor(x / 50) + ',' + Math.floor(z / 50); (parkedAt.get(k) || parkedAt.set(k, []).get(k)).push(x, z); }
  }
}
const padPts = (cx, cz, ux, uz, hl, hd) => { const p = []; for (let a = -hl - 1; a <= hl + 1.01; a += (2 * hl + 2) / Math.ceil((2 * hl + 2) / 3)) for (let s = -hd - 1; s <= hd + 1.01; s += (2 * hd + 2) / Math.ceil((2 * hd + 2) / 3)) p.push([cx + ux * a - uz * s, cz + uz * a + ux * s]); return p; };
const inPad = (x, z, cx, cz, ux, uz, hl, hd) => { const dx = x - cx, dz = z - cz; return Math.abs(dx * ux + dz * uz) <= hl + 1 && Math.abs(-dx * uz + dz * ux) <= hd + 1; };
const blocked = (cx, cz, ux, uz, hl, hd) => {
  const P = padPts(cx, cz, ux, uz, hl, hd);
  if (P.some(([x, z]) => seoulChunk(Math.floor(x / 500), Math.floor(z / 500)))) return true;
  // 철도(지상,고가,건널목 모두): 앞마당 + 1 m 테두리 점(3 m 이하 간격)이 선로 가운데선 2.5 m 안이면 막힘 = 선로 가운데가 앞마당 끝에서 3.5 m 밖(대구 도심 35.87614,128.59461 지붕 밑 선로, gpu-a shots-1212-n 3)
  if (nearRail(P, 2.5)) return true;
  if (near(cx, cz, c => c.b.some(B => { for (let i = 0; i < B.length; i += 2) if (inPad(B[i], B[i + 1], cx, cz, ux, uz, hl, hd)) return true; return P.some(([x, z]) => inPoly(x, z, B)); }) ||
    c.r.some(([hw, R, rc]) => { if (rc > 6) return false; for (let i = 0; i + 3 < R.length; i += 2) if (P.some(([x, z]) => segD(x, z, R[i], R[i + 1], R[i + 2], R[i + 3]) < hw + 1)) return true; return false; }))) return true;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const Q = parkedAt.get((Math.floor(cx / 50) + a) + ',' + (Math.floor(cz / 50) + b)); if (Q) for (let i = 0; i < Q.length; i += 2) if (inPad(Q[i], Q[i + 1], cx, cz, ux, uz, hl, hd)) return true; }
  return false;
};
// 가장 가까운 차도(c <= 5, 다리 아님) maxD 안: [거리, 반폭, 선, 선분 i, 등급]
const nearestRoad = (sx, sz, maxD) => { let best = null; near(sx, sz, c => { for (const [hw, P, rc, br] of c.r) { if (rc > 5 || br) continue; for (let i = 0; i + 3 < P.length; i += 2) { const d = segD(sx, sz, P[i], P[i + 1], P[i + 2], P[i + 3]) - hw; if (d < maxD && (!best || d < best[0])) best = [d, hw, P, i, rc]; } } return false; }); return best; };
const taken = [];
// 길가 사각형 자리: sizes [[hl, hd, 값]], gap = 차도 끝에서 앞 가장자리까지, shifts = 길 따라 옮김
function site(sx, sz, best, sizes, gap, shifts, minSep) {
  const [, hw, P, i] = best, dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const t = Math.max(0, Math.min(1, ((sx - P[i]) * dx + (sz - P[i + 1]) * dz) / (L * L))), fx0 = P[i] + dx * t, fz0 = P[i + 1] + dz * t;
  let nx = -uz, nz = ux; if ((sx - fx0) * nx + (sz - fz0) * nz < 0) { nx = -nx; nz = -nz; }
  for (const [hl, hd, v] of sizes) for (const sh of shifts) {
    const cx = fx0 + ux * sh + nx * (hw + gap + hd), cz = fz0 + uz * sh + nz * (hw + gap + hd);
    if (taken.some(([a, b]) => Math.hypot(a - cx, b - cz) < minSep)) continue;
    // 앞 가장자리 (gap + 0.5) m 바깥(가운데와 양 끝)이 자기 차도 반폭 + 1 m 안(굽은 길에서 떨어지지 않게)
    const fr = [0, hl - 1, 1 - hl].every(a => { const qx = cx + ux * a - nx * (hd + gap + 0.5), qz = cz + uz * a - nz * (hd + gap + 0.5); for (let k = 0; k + 3 < P.length; k += 2) if (segD(qx, qz, P[k], P[k + 1], P[k + 2], P[k + 3]) < hw + 1) return true; return false; });
    if (fr && !blocked(cx, cz, ux, uz, hl, hd)) return { cx, cz, v, yaw: Math.round(Math.atan2(nz, -nx) / (2 * Math.PI) * 256) & 255 };
  }
  return null;
}
// --prune: raw 없이 도는 뒷정리. 간판 주유소(fuel-stations.bin)나 지방 도로를 다시 구워 자리가 달라지면, 이미 구운 자리 가운데 이제 맞지 않는 곳만 뺀다:
// 간판 주유소 30 m 안(아래 굽기의 fuelG.near와 같은 기준), 앞마당이 차도(c <= 6)에 걸침, 앞 가장자리 2.5 m 밖에 차도(c <= 5)가 없음, 건물에 걸침
// (tests/regional-osm-fuel-ev.mjs 2번과 같은 잣대). 나머지 자리와 순서는 그대로 둔다. 옮겨 앉히는 전체 다시 굽기는 raw/osm이 있는 곳에서 한다.
const refit = process.argv.includes('--refit');
if (refit || process.argv.includes('--prune')) {
  const { EV_HALF } = await import('../public/traffic-ext/fuel-stations.js');
  const b = fs.readFileSync(OUT), n = b.readUInt32LE(8), keep = [], why = { signed: 0, road: 0, noRoad: 0, building: 0 };
  const signed = old, retry = [];
  const source = refit ? Buffer.from(b) : b;
  for (let k = 0; k < n; k++) {
    const o = 12 + k * 11, x = b.readInt32LE(o) / 10, z = b.readInt32LE(o + 4) / 10, yaw = b[o + 8] * Math.PI / 128, kd = b[o + 10];
    const [hl, hd] = kd & 8 ? EV_HALF[kd & 1 ? 3 : 2] : [kd & 1 ? 8 : 10, 7 - (kd >> 1 & 3)], fx = Math.sin(yaw), fz = Math.cos(yaw), W = (a, c) => [x + fz * a + fx * c, z - fx * a + fz * c];
    const inPad = (px, pz) => { const dx = px - x, dz = pz - z; return Math.abs(dx * fz - dz * fx) <= hd && Math.abs(dx * fx + dz * fz) <= hl; };
    const P = []; for (let a = -hd; a <= hd + 1e-6; a += hd / 3) for (let c = -hl; c <= hl + 1e-6; c += hl / 4) P.push(W(a, c));
    let bl = false, rd = false, nr = false;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const c = cellOf(Math.floor(x / 500) + i, Math.floor(z / 500) + j);
      for (const B of c.b) { for (let q = 0; q < B.length; q += 2) if (inPad(B[q], B[q + 1])) bl = true; if (P.some(([px, pz]) => inPoly(px, pz, B))) bl = true; }
      for (const [hw, R, rc] of c.r) { if (rc > 6) continue; for (let q = 0; q + 3 < R.length; q += 2) { if (P.some(([px, pz]) => segD(px, pz, R[q], R[q + 1], R[q + 2], R[q + 3]) < hw + 0.5)) rd = true; if (rc <= 5 && [0, hl - 1, 1 - hl].some(cc => { const [px, pz] = W(hd + 2.5, cc); return segD(px, pz, R[q], R[q + 1], R[q + 2], R[q + 3]) < hw + 1; })) nr = true; } }
    }
    const r = signed.some(s => Math.hypot(s[0] - x, s[1] - z) < 30) ? 'signed' : rd ? 'road' : !nr ? 'noRoad' : bl ? 'building' : '';
    if (r) {
      why[r]++;
      if (refit && r !== 'signed') retry.push({ o, x, z, hl, hd, kd });
    } else {
      keep.push(source.subarray(o, o + 11));
      taken.push([x, z]);
    }
  }
  // --refit preserves estimates where possible after a road update.
  if (refit) {
    const { refitForecourts } = await import('./lib/refit-forecourts.mjs');
    const restored = refitForecourts(source, retry, { nearestRoad, site, taken, signed });
    keep.push(...restored);
    keep.sort((a, b) => a.byteOffset - b.byteOffset);
    console.log('[osm-fuel] recovered', restored.length, 'of', retry.length);
  }
  const out = Buffer.concat([b.subarray(0, 12), ...keep]); out.writeUInt32LE(keep.length, 8);
  if (CHECK) process.exitCode = out.equals(b) ? 0 : 1;
  else if (!out.equals(b)) fs.writeFileSync(OUT, out);
  console.log(`[osm-fuel] ${refit ? "--refit" : "--prune"}: ${n} sites, ${n - keep.length} removed ${JSON.stringify(why)}`);
  process.exit(process.exitCode || 0);
}
const { addSurvey, preservedRows } = await import('./lib/standard-ev.mjs');
const raw = surveyOnly ? [] : JSON.parse(fs.readFileSync(RAW, 'utf8')).elements;
const pts = raw.map(([k, la, lo, cap, h2, inside]) => ({ k, la, lo, cap, inside, x: xz(lo, la)[0], z: xz(lo, la)[1] })).sort((a, b) => a.x - b.x || a.z - b.z);
const rows = surveyOnly ? preservedRows(fs.readFileSync(OUT)) : [], fuelG = mkGrid(100), evG = mkGrid(100);
for (const [x, z] of old) fuelG.add(x, z);
// 1) 주유소
for (const p of pts) {
  if (p.k !== 'f') continue;
  st.osmFuel++;
  if (!korea(p.lo, p.la)) { st.outside++; continue; }
  if (seoulChunk(Math.floor(p.x / 500), Math.floor(p.z / 500))) { st.seoul++; continue; }
  if (oldG.near(p.x, p.z, 80)) { st.haveFuel++; continue; }
  if (fuelG.near(p.x, p.z, 80)) { st.dupFuel++; continue; }
  const best = nearestRoad(p.x, p.z, 50);
  if (!best) { st.noRoad++; continue; }
  const s = site(p.x, p.z, best, [[10, 7, 0], [10, 6, 2], [8, 6, 3], [10, 5, 4], [8, 5, 5]], 2, [0, 6, -6, 12, -12, 18, -18], 30);
  if (!s) { st.noRoom++; continue; }
  // 이미 있는 주유소와 30 m(겹침)
  if (oldG.near(s.cx, s.cz, 30)) { st.haveFuel++; continue; }
  const h = hash(Math.round(s.cx), Math.round(s.cz)), nCar = h < 0.3 ? 0 : h < 0.75 ? 1 : 2;
  const s1 = Math.floor(hash(Math.round(s.cz), Math.round(s.cx)) * 4), s2 = (s1 + 1 + Math.floor(hash(Math.round(s.cx) + 7, 3) * 3)) % 4, cv = Math.floor(hash(11, Math.round(s.cx + s.cz)) * 4);
  rows.push([Math.round(s.cx * 10), Math.round(s.cz * 10), s.yaw, nCar | s1 << 2 | s2 << 4 | cv << 6, s.v]);
  taken.push([s.cx, s.cz]); fuelG.add(p.x, p.z); fuelG.add(s.cx, s.cz); st.fuel++; st.cars += nCar;
}
// 2) 충전소
for (const p of pts) {
  if (p.k !== 'c') continue;
  st.osmCharging++;
  if (!korea(p.lo, p.la)) { st.outside++; continue; }
  if (seoulChunk(Math.floor(p.x / 500), Math.floor(p.z / 500))) { st.seoul++; continue; }
  if (p.inside) { st.indoor++; continue; }
  if (cellOf(Math.floor(p.x / 500), Math.floor(p.z / 500)).b.some(B => inPoly(p.x, p.z, B))) { st.inBldg++; continue; }
  if (fuelG.near(p.x, p.z, 60)) { st.nearFuel++; continue; }
  if (evG.near(p.x, p.z, 40)) { st.dupEv++; continue; }
  const best = nearestRoad(p.x, p.z, 40);
  if (!best) { st.noRoad++; continue; }
  const big = p.cap >= 4 || (!p.cap && hash(Math.round(p.x) + 3, Math.round(p.z)) < 0.3);
  const s = site(p.x, p.z, best, big ? [[5.5, 3.75, 9], [3, 3.5, 8]] : [[3, 3.5, 8]], 2, [0, 4, -4, 8, -8, 12, -12], 14);
  if (!s) { st.noRoom++; continue; }
  if (fuelG.near(s.cx, s.cz, 30)) { st.nearFuel++; continue; }
  const nb = s.v & 1 ? 4 : 2, h = hash(Math.round(s.cx) + 5, Math.round(s.cz)), nCar = h < 0.35 ? 0 : h < 0.8 ? 1 : 2;
  const b1 = Math.floor(hash(Math.round(s.cz), Math.round(s.cx) + 9) * nb), b2 = (b1 + 1 + Math.floor(hash(Math.round(s.cx) + 2, 5) * (nb - 1))) % nb, cv = Math.floor(hash(13, Math.round(s.cx + s.cz)) * 4);
  rows.push([Math.round(s.cx * 10), Math.round(s.cz * 10), s.yaw, nCar | b1 << 2 | b2 << 4 | cv << 6, s.v]);
  taken.push([s.cx, s.cz]); evG.add(p.x, p.z); evG.add(s.cx, s.cz); st.ev++; st.ev4 += s.v & 1; st.cars += nCar; if (best[4] <= 2) st.evArterial++;
}
const { withEvSurface } = await import('./lib/ev-surface.mjs');
const survey = await withEvSurface(fits => addSurvey(rows, { old, nearestRoad, site, mkGrid, fits }));
console.log('[standard-ev]', JSON.stringify(survey));
const n = rows.length, buf = Buffer.alloc(12 + n * 11);
buf.writeUInt32LE(0x4c455546, 0); buf.writeUInt16LE(1, 4); buf[6] = 1; buf.writeUInt32LE(n, 8);
rows.forEach((r, k) => { const o = 12 + k * 11; buf.writeInt32LE(r[0], o); buf.writeInt32LE(r[1], o + 4); buf[o + 8] = r[2]; buf[o + 9] = r[3]; buf[o + 10] = r[4]; });
if (CHECK) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT).equals(buf); console.log(`[osm-fuel] --check: ${n} sites, ${same ? 'same' : 'MISMATCH'}`); process.exit(same ? 0 : 1); }
fs.writeFileSync(OUT, buf);
console.log(`[osm-fuel] ${rows.length - survey.total} base + ${survey.total} survey EV (${survey.large} survey with canopy) = ${n} sites, ${buf.length} B`, JSON.stringify(st));
