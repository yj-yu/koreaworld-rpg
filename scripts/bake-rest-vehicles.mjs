#!/usr/bin/env node
// 서 있는 차(주차 외): 택시 승강장과 밤 배달 오토바이 무리. 실제 대기 위치 자료는 없어 추정 배치(estimated).
//   택시 승강장: KTX,SRT 역(research/nationsim/data/regional_rail.json, kind ktx 노선의 역, 위치는 근사)과 버스 터미널
//     (public/korea/bs_*.json 정류장 이름에 시외,고속,종합,공용 버스터미널이 든 것을 300 m 안끼리 묶은 중심, OSM via Overture, ODbL).
//     중심 250 m 안 길에(역 위치가 선로 위 근사라 넓게) 한 줄로 역 8대, 터미널 6대(5.6 m 간격, 우측 통행: 길 가운데에서 차 쪽 법선 n이
//     진행 방향의 오른쪽(-fz, fx)이 되게 앞 방향 f = (nz, -nx), src/traffic/index.js 정류장 규칙과 같음): 서울은 service 길(c 5) 차로 안을 먼저, 없으면 c 3,4 길가 차로
//     (서울 교통 AI는 c 0~2만 달림), 서울 밖은 c 2~4 차로 밖 갓길(반폭 + 0.45 m부터, 서울 밖 AI는 c 4까지 달리고 세운 차를 피하지 않음).
//   배달 오토바이(밤에만, 런타임이 uNight로 거름): 도시 맛 지도 장소(public/journey/food-data.js, bldg-c) 100 m 안 길 가장자리에
//     2~3곳, 곳마다 3~4대를 연석에 직각으로(1.1 m 간격, 차도 바깥 반폭 + 0.4 m부터, 보도 가장자리).
//   공통으로 뺌: 건물 안, 자기 길 말고 다른 차도(c 0~5) 반폭 + 2 m 안, 이미 있는 골목,갓길 주차 차(가운데 5 m 안), 다리.
// 출력: public/data/rest-veh/p_{X}_{Z}.bin, 6km 타일, 공사장 차량과 같은 형식(좌표 0.15 m), 차종 번호는 런타임 PK_K: 9 taxi, 10 delivery.
// 사용: node scripts/bake-rest-vehicles.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { xz, hash, inPoly, segD, near, cellOf } from './lib/korea-cells.mjs';
import { writeParkedTiles } from './lib/parked-tiles.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/data/rest-veh'), CHECK = process.argv.includes('--check'), st = {};
const inc = k => { st[k] = (st[k] || 0) + 1; };
// 이미 있는 주차 차(골목 2 km 0.05 m, 갓길 6 km 0.15 m)
const parkedAt = new Map();
for (const [D, T] of [['parking', 2000], ['parking-kr', 6000]]) for (const f of fs.readdirSync(path.join(ROOT, 'public/data', D))) {
  const m = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/); if (!m) continue; const b = fs.readFileSync(path.join(ROOT, 'public/data', D, f)), q = T / 4e4;
  for (let i = 0, n = b.readUInt32LE(4); i < n; i++) { const o = 8 + i * 6, x = +m[1] * T + b.readUInt16LE(o) * q, z = +m[2] * T + b.readUInt16LE(o + 2) * q, k = Math.floor(x / 50) + ',' + Math.floor(z / 50); (parkedAt.get(k) || parkedAt.set(k, []).get(k)).push(x, z); }
}
const nearParked = (x, z, r) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const P = parkedAt.get((Math.floor(x / 50) + a) + ',' + (Math.floor(z / 50) + b)); if (P) for (let i = 0; i < P.length; i += 2) if (Math.hypot(P[i] - x, P[i + 1] - z) < r) return true; } return false; };
// 차체 점(가운데 x, z, 앞 방향 f, 반 길이 hl, 반 폭 hw)이 건물 안이거나 자기 길(own) 말고 다른 차도 가까이면 막힘. own 갓길이면 자기 차도 반폭 + 0.3 m 안도 막힘.
const body = (x, z, fx, fz, hl, hw) => { const p = [[x, z]]; for (const a of [hl, 0, -hl]) for (const s of [hw, -hw]) p.push([x + fx * a + fz * s, z + fz * a - fx * s]); return p; };
const bad = (pts, own, shoulder) => near(pts[0][0], pts[0][1], c =>
  c.b.some(B => pts.some(([x, z]) => inPoly(x, z, B))) ||
  c.r.some(R => { const [hw, P, rc] = R; if (rc > 5 || P === own && !shoulder) return false; const g = P === own ? 0.3 : 2; for (let i = 0; i + 3 < P.length; i += 2) if (pts.some(([x, z]) => segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]) < hw + g)) return true; return false; }));
// 중심 r m 안 길 후보(가까운 순): [거리, 길, 가까운 선분 i, 그 선분 위 t]
const roadsNear = (cx, cz, r, ok) => {
  const out = [], seen = new Set(); const tx = Math.floor(cx / 500), tz = Math.floor(cz / 500);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const R of cellOf(tx + a, tz + b).r) {
    if (seen.has(R[1]) || R[3] || !ok(R, cellOf(tx + a, tz + b).seoul)) continue; seen.add(R[1]);
    const P = R[1]; let best = [1e9];
    for (let i = 0; i + 3 < P.length; i += 2) { const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((cx - P[i]) * dx + (cz - P[i + 1]) * dz) / L2)), d = Math.hypot(P[i] + dx * t - cx, P[i + 1] + dz * t - cz); if (d < best[0]) best = [d, R, i, t, cellOf(tx + a, tz + b).seoul]; }
    if (best[0] < r) out.push(best);
  }
  return out.sort((p, q) => p[0] - q[0]);
};
// 길 R의 선분 i, t에서 시작해 dir(+1/-1) 쪽으로 간격 pitch마다 [x, z, ux, uz](길 방향) 자리를 낸다
function* walk(P, i, t, dir, pitch, first) {
  let x = P[i] + (P[i + 2] - P[i]) * t, z = P[i + 1] + (P[i + 3] - P[i + 1]) * t, need = first;
  for (let k = dir > 0 ? i + 2 : i; k >= 0 && k < P.length; k += dir * 2) {
    for (;;) { const dx = P[k] - x, dz = P[k + 1] - z, L = Math.hypot(dx, dz); if (L < 1e-6) break; const ux = dx / L, uz = dz / L; if (need > L) { need -= L; x = P[k]; z = P[k + 1]; break; } x += ux * need; z += uz * need; need = pitch; yield [x, z, ux * dir, uz * dir]; }
  }
}
const rows = [];
const q15 = v => Math.round(v / 0.15) * 0.15, qy = a => Math.round(((a / (2 * Math.PI)) % 1 + 1) % 1 * 256) & 255;
// 택시 승강장 한 줄
function rank(name, cx, cz, want) {
  const cands = [...roadsNear(cx, cz, 250, (R, seoul) => seoul ? R[2] >= 3 && R[2] <= 5 && R[0] * 2 >= 4 : R[2] >= 2 && R[2] <= 4)].sort((p, q) => (p[4] && p[1][2] !== 5) - (q[4] && q[1][2] !== 5) || p[0] - q[0]);
  for (const [, R, i, t, seoul] of cands) {
    const [hw, P, rc] = R, shoulder = !seoul, side = hash(Math.round(cx), Math.round(cz)) < 0.5 ? 1 : -1, off = shoulder ? hw + 0.45 + 0.95 : Math.max(0, hw - 0.95 - 0.12);
    for (const dir of [1, -1]) {
      const got = [];
      for (const [px, pz, ux, uz] of walk(P, i, t, dir, 5.6, 0)) {
        if (got.length >= want || Math.hypot(px - cx, pz - cz) > 270) break;
        const nx = -uz * side * dir, nz = ux * side * dir, x = q15(px + nx * off), z = q15(pz + nz * off), y = qy(Math.atan2(nz, -nx)), fx = Math.sin(y * Math.PI / 128), fz = Math.cos(y * Math.PI / 128);
        // 막힌 자리를 만나면 3대 넘게 모였으면 끝, 아니면 그 뒤에서 다시 줄을 시작
        if (bad(body(x, z, fx, fz, 2.55, 1.1), P, shoulder) || nearParked(x, z, 5)) { if (got.length >= 3) break; got.length = 0; continue; }
        got.push([x, z, y, 9]);
      }
      if (got.length >= 3) { rows.push(...got); inc(seoul ? 'rankSeoul' : 'rankRegional'); st.taxis = (st.taxis || 0) + got.length; return got.length; }
    }
  }
  inc('rankNoRoom'); if (process.env.RV_DEBUG) console.log('no room', name, cands.length, Math.round(cx), Math.round(cz)); return 0;
}
// 배달 오토바이 무리(연석에 직각)
function bikes(name, cx, cz) {
  let n = 0, groups = 0;
  for (const [, R, i, t, seoul] of roadsNear(cx, cz, 100, R => R[2] >= 2 && R[2] <= 5)) {
    if (groups >= 3) break;
    const [hw, P] = R, side = hash(Math.round(cx * 3), groups) < 0.5 ? 1 : -1, off = hw + 0.4 + 1.0, want = 3 + (hash(n, Math.round(cz)) < 0.5);
    for (const dir of [1, -1]) {
      const got = [];
      for (const [px, pz, ux, uz] of walk(P, i, t, dir, 1.1, 2)) {
        if (got.length >= want || Math.hypot(px - cx, pz - cz) > 110) break;
        const nx = -uz * side * dir, nz = ux * side * dir, x = q15(px + nx * off), z = q15(pz + nz * off), y = qy(Math.atan2(nx, nz)), fx = Math.sin(y * Math.PI / 128), fz = Math.cos(y * Math.PI / 128);
        if (bad(body(x, z, fx, fz, 1.0, 0.4), P, true) || nearParked(x, z, 3)) { if (got.length >= 3) break; got.length = 0; continue; }
        got.push([x, z, y, 10]);
      }
      if (got.length >= 3) { rows.push(...got); n += got.length; groups++; break; }
    }
  }
  inc(groups ? 'foodSpots' : 'foodNoRoom'); st.bikes = (st.bikes || 0) + n;
}
// 1) KTX,SRT 역
const RR = JSON.parse(fs.readFileSync(path.join(ROOT, 'research/nationsim/data/regional_rail.json'), 'utf8')), ktx = new Set();
for (const l of RR.lines) if (l.kind === 'ktx') for (const s of l.stations) ktx.add(s);
for (const s of [...ktx].sort((a, b) => a - b)) { const S = RR.stations[s], [x, z] = xz(S.lon, S.lat); rank(S.name, x, z, 8); }
// 2) 버스 터미널: 정류장 이름으로 찾고 300 m 안끼리 묶음
const T = [];
for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f)).sort())
  for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/korea', f), 'utf8'))) if (/(시외|고속|종합|공용|버스)\s*터미널/.test(s[4]) && !/화물|여객|사거리|공항|구터미널/.test(s[4])) T.push([s[0] / 10, s[1] / 10]);
const groups = [];
for (const [x, z] of T) { const g = groups.find(g => Math.hypot(g[0] / g[2] - x, g[1] / g[2] - z) < 300); if (g) { g[0] += x; g[1] += z; g[2]++; } else groups.push([x, z, 1]); }
for (const g of groups) rank('terminal', g[0] / g[2], g[1] / g[2], 6);
st.terminals = groups.length;
// 3) 맛 지도 장소
const FD = (await import(path.join(ROOT, 'public/journey/food-data.js'))).FOOD_DATA;
for (const c of FD.cities) for (const [name, , la, lo] of c.spots) { const [x, z] = xz(lo, la); bikes(name, x, z); }
// 쓰기
const tiles = new Map();
for (const [x, z, y, m] of rows) { const X = Math.floor(x / 6000), Z = Math.floor(z / 6000), k = X + ',' + Z; (tiles.get(k) || tiles.set(k, []).get(k)).push([Math.min(65535, Math.round((x - X * 6000) / 0.15)), Math.min(65535, Math.round((z - Z * 6000) / 0.15)), y, m]); }
const bufs = [...tiles].sort().map(([k, t]) => { const b = Buffer.alloc(8 + t.length * 6); b.writeUInt32LE(0x4b504c41, 0); b.writeUInt32LE(t.length, 4); t.forEach(([x, z, y, m], i) => { const o = 8 + i * 6; b.writeUInt16LE(x, o); b.writeUInt16LE(z, o + 2); b.writeUInt8(y, o + 4); b.writeUInt8(m, o + 5); }); const [X, Z] = k.split(','); return [`p_${X}_${Z}.bin`, b]; });
if (CHECK) { const have = fs.existsSync(OUT) ? fs.readdirSync(OUT).sort() : [], diff = have.length !== bufs.length || bufs.some(([f, b]) => !have.includes(f) || !fs.readFileSync(path.join(OUT, f)).equals(b)); console.log(`[rest-veh] --check: ${rows.length} vehicles, ${bufs.length} tiles, ${diff ? 'MISMATCH' : 'same'}`); process.exit(diff ? 1 : 0); }
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const [f, b] of bufs) fs.writeFileSync(path.join(OUT, f), b);
writeParkedTiles();
console.log(`[rest-veh] ${rows.length} vehicles in ${bufs.length} tiles`, JSON.stringify(st));
