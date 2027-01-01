#!/usr/bin/env node
// 서 있는 차(주차 외): 택시 승강장과 밤 배달 오토바이 무리. 실제 대기 위치 자료는 없어 추정 배치(estimated).
//   택시 승강장: KTX,SRT 역(research/nationsim/data/regional_rail.json, kind ktx 노선의 역, 위치는 근사)과 버스 터미널
//     (data/bus/official/osm-stops.tsv.gz 정류장 이름에 시외,고속,종합,공용 버스터미널이 든 것을 300 m 안끼리 묶은 중심, OSM via Overture, ODbL).
//     중심 250 m 안 길에(역 위치가 선로 위 근사라 넓게) 한 줄로 역 8대, 터미널 6대(5.6 m 간격, 우측 통행: 길 가운데에서 차 쪽 법선 n이
//     진행 방향의 오른쪽(-fz, fx)이 되게 앞 방향 f = (nz, -nx), src/traffic/index.js 정류장 규칙과 같음): 서울은 service 길(c 5) 차로 안을 먼저, 없으면 c 3,4 길가 차로
//     (서울 교통 AI는 c 0~2만 달림), 서울 밖은 c 2~4 차로 밖 갓길(반폭 + 0.45 m부터, 서울 밖 AI는 c 4까지 달리고 세운 차를 피하지 않음).
//   배달 오토바이(밤에만, 런타임이 uNight로 거름): 도시 맛 지도 장소(public/journey/food-data.js, bldg-c) 100 m 안 길 가장자리에
//     2~3곳, 곳마다 3~4대를 연석에 직각으로(1.1 m 간격, 차도 바깥 반폭 + 0.4 m부터, 보도 가장자리).
//   공통으로 뺌: 건물 안, 자기 길 말고 다른 차도(c 0~5) 반폭 + 2 m 안, 이미 있는 골목,갓길 주차 차(가운데 5 m 안), 다리.
// 출력: public/data/rest-veh/p_{X}_{Z}.bin (V70: 터미널 목록에서 세운 승강장 택시는 public/data/term-veh/ 같은 형식), 6km 타일, 공사장 차량과 같은 형식(좌표 0.15 m), 차종 번호는 런타임 PK_K: 9 taxi, 10 delivery.
// 사용: node scripts/bake-rest-vehicles.mjs [--check | --bikes | --settle]
import fs from 'node:fs';
import path from 'node:path';
import { xz, hash, inPoly, segD, near, cellOf } from './lib/korea-cells.mjs';
import { writeParkedTiles } from './lib/parked-tiles.mjs';
import { TERMINALS } from '../public/traffic-ext/terminals.js';
import { osmStops } from './lib/osm-stops.mjs';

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
// 택시 승강장 한 줄(rows > 1: 큰 역,터미널은 한 줄이 막히면 다른 길,반대쪽에 줄을 더 세워 want대까지, 줄마다 3대 이상, 줄 rows개까지)
function rank(name, cx, cz, want, rows0 = 1, rad = 250) {
  let total = 0, nRows = 0;
  const cands = [...roadsNear(cx, cz, rad, (R, seoul) => seoul ? R[2] >= 3 && R[2] <= 5 && R[0] * 2 >= 4 : R[2] >= 2 && R[2] <= 4)].sort((p, q) => (p[4] && p[1][2] !== 5) - (q[4] && q[1][2] !== 5) || p[0] - q[0]);
  for (const [d0, R, i, t, seoul] of cands) {
    const [hw, P, rc] = R, shoulder = !seoul, side = hash(Math.round(cx), Math.round(cz)) < 0.5 ? 1 : -1, off = shoulder ? hw + 0.45 + 0.95 : Math.max(0, hw - 0.95 - 0.12);
    for (const dir of [1, -1]) {
      const got = [];
      for (const [px, pz, ux, uz] of walk(P, i, t, dir, 5.6, 0)) {
        if (got.length >= want || Math.hypot(px - cx, pz - cz) > Math.max(270, d0 + 60)) break;
        const nx = -uz * side * dir, nz = ux * side * dir, x = q15(px + nx * off), z = q15(pz + nz * off), y = qy(Math.atan2(nz, -nx)), fx = Math.sin(y * Math.PI / 128), fz = Math.cos(y * Math.PI / 128);
        // 막힌 자리를 만나면 3대 넘게 모였으면 끝, 아니면 그 뒤에서 다시 줄을 시작
        if (bad(body(x, z, fx, fz, 2.55, 1.1), P, shoulder) || nearParked(x, z, 5)) { if (got.length >= 3) break; got.length = 0; continue; }
        // [BLDG-A] on a tight curve the 5.6 m walk pitch gave a 4.7 m chord (two rank taxis touching): such a spot ends the row
        if (got.some(g => Math.hypot(g[0] - x, g[1] - z) < 5.2)) { if (got.length >= 3) break; got.length = 0; continue; }
        got.push([x, z, y, 9]);
      }
      if (got.length >= 3) {
        // 다음 줄은 이미 놓은 택시와 7.5 m(런타임 RANK_GAP) 넘게 떨어져야 한 줄로 이어지지 않는다
        if (nRows && got.some(([x, z]) => rows.some(r => r[3] === 9 && Math.hypot(r[0] - x, r[1] - z) < 8))) continue;
        rows.push(...got); total += got.length; nRows++;
        if (nRows === 1) inc(seoul ? 'rankSeoul' : 'rankRegional'); st.taxis = (st.taxis || 0) + got.length;
        if (nRows >= rows0 || total >= want) return total;
        break;
      }
    }
  }
  if (total) { inc('rankMulti' + nRows); return total; }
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
// [BLDG-A] V30 지방 광역시 큰 역(MAJOR: 동대구, 부산, 광주송정, 대전, 울산): 역 위치(src approx, 선로 위 근사) 700 m 안에 역 이름으로 시작하는
//   버스 정류장(예: 부산역, 대전역동광장, 광주송정역(동), 동대구역지하도1; OSM via Overture)이 있으면 가장 가까운 것과 그 150 m 안 같은 이름 정류장의
//   가운데(역 앞 광장, 택시가 서는 곳)를 중심으로 쓰고, 줄을 3개까지 세워 12대까지(찾는 반경 350 m). 없으면(울산) 선로 근사 위치. 같은 도시 터미널(역 22 km 안)도 줄 2개, 10대까지.
//   추정 배치(실제 승강장 위치 자료 없음).
const BS = [];
for (const s of osmStops()) BS.push(s);
const MAJOR = new Set(['동대구역', '부산역', '광주송정역', '대전역', '울산']), majorXZ = [];
st.forecourt = 0;
const stXZ = [];
for (const s of [...ktx].sort((a, b) => a - b)) {
  const S = RR.stations[s]; let [x, z] = xz(S.lon, S.lat);
  if (MAJOR.has(S.name)) {
    const base = S.name.replace(/역$/, '') + '역', m = BS.filter(b => b[2].startsWith(base) && Math.hypot(b[0] - x, b[1] - z) < 700).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z));
    if (m.length) { const g = m.filter(b => Math.hypot(b[0] - m[0][0], b[1] - m[0][1]) < 150); x = g.reduce((a, b) => a + b[0], 0) / g.length; z = g.reduce((a, b) => a + b[1], 0) / g.length; st.forecourt++; }
    majorXZ.push([x, z]); stXZ.push([x, z]); rank(S.name, x, z, 12, 3, 350);
  } else { stXZ.push([x, z]); rank(S.name, x, z, 8); }
}
// 2) 버스 터미널: 정류장 이름으로 찾고 300 m 안끼리 묶음. [BLDG-A] V30: 복합터미널(대전), 시외,고속버스 승차장, 노포동역(부산종합버스터미널이 붙은 역, 추정)도
const T = [];
for (const [x, z, n] of BS) if ((/(시외|고속|종합|공용|버스|복합)\s*터미널|(시외|고속)버스\s*승차장|^노포동역$/.test(n)) && !/화물|여객|사거리|공항|구터미널/.test(n)) T.push([x, z]);
const groups = [];
// [BLDG-A] V70 the intercity terminals of traffic-ext/terminals.js (approximate public places) seed a group where no named stop lies
//   within 400 m and no station rank within 600 m (Busan Seobu/Sasang: the stop data there has no terminal name, so it had no rank;
//   Dongdaegu: the terminal stands by the station, whose rank serves both). Their taxis go to public/data/term-veh (termRows), not
//   rest-veh, so the rest-veh tiles stay as they were (tests/regional-tour-coaches.mjs counts them); a seed is 400 m from every named
//   stop, so it makes a group of its own, ranked after the named groups as before
for (const t of TERMINALS) { const [x, z] = xz(t.lon, t.lat); if (!T.some(([a, b]) => Math.hypot(a - x, b - z) < 400) && !stXZ.some(([a, b]) => Math.hypot(a - x, b - z) < 600)) T.push([x, z, 1]); }
for (const [x, z, seed] of T) { const g = groups.find(g => !g[3] === !seed && Math.hypot(g[0] / g[2] - x, g[1] / g[2] - z) < 300); if (g) { g[0] += x; g[1] += z; g[2]++; } else groups.push([x, z, 1, seed]); }
const termRows = [];
for (const g of groups) {
  const x = g[0] / g[2], z = g[1] / g[2], big = majorXZ.some(([a, b]) => Math.hypot(a - x, b - z) < 22000), n0 = rows.length;
  rank('terminal', x, z, big ? 10 : 6, big ? 2 : 1, big ? 350 : 250);
  if (g[3]) { termRows.push(...rows.slice(n0)); rows.length = n0; st.termSeeded = (st.termSeeded || 0) + 1; }
}
st.terminals = groups.length;
// [BLDG-B] OSM amenity=taxi stands in front of KTX stations whose rank above stands out of sight of the forecourt: Mokpo's rank is on
//   a class 2 road 240 m north of the station front (gpu-a shots-1214-y ms0 34.7910,126.3860, 2026-12-13: no rank in view). Up to 6
//   taxis in one row at the kerb of the nearest class 2..4 road within 40 m of the stand, inside the carriageway on the stand's side
//   (a taxi bay, as the Seoul ranks; the regional rank above uses the shoulder, which the forecourt's own lanes block), grown both ways
//   from the stand's foot; at least 3 or none. OpenStreetMap ODbL: Mokpo node 12373147857, fetched 2026-12-13. Iksan's stand (node
//   12912088670) is left out: no road of the regional map within 50 m of it. The taxis go to term-veh like the terminal seeds, so the
//   rest-veh tiles stay as they were (tests/regional-tour-coaches.mjs counts them).
export const KTX_TAXI_STANDS = [['목포', 34.79081, 126.38598]];
for (const [name, la, lo] of KTX_TAXI_STANDS) {
  const [sx, sz] = xz(lo, la), c = [...roadsNear(sx, sz, 40, R => R[2] >= 2 && R[2] <= 4)].sort((p, q) => p[0] - q[0])[0];
  if (!c) { inc('ktxStandNoRoad'); continue; }
  const [, R, i, t] = c, [hw, P] = R, off = Math.max(0, hw - 0.95 - 0.12), fx0 = P[i] + (P[i + 2] - P[i]) * t, fz0 = P[i + 1] + (P[i + 3] - P[i + 1]) * t;
  const ux0 = P[i + 2] - P[i], uz0 = P[i + 3] - P[i + 1], side = (ux0 * (sz - fz0) - uz0 * (sx - fx0)) > 0 ? 1 : -1, half = [[], []];
  for (const [k, dir] of [[0, 1], [1, -1]]) for (const [px, pz, ux, uz] of walk(P, i, t, dir, 5.6, k ? 5.6 : 0)) {
    if (half[0].length + half[1].length >= 6 || Math.hypot(px - fx0, pz - fz0) > 20) break;
    const nx = -uz * side, nz = ux * side, x = q15(px + nx * off), z = q15(pz + nz * off), y = qy(Math.atan2(nz, -nx)), fx = Math.sin(y * Math.PI / 128), fz = Math.cos(y * Math.PI / 128);
    if (bad(body(x, z, fx, fz, 2.55, 1.1), P, false) || nearParked(x, z, 5) || rows.some(r => Math.hypot(r[0] - x, r[1] - z) < 5.2)) break;
    half[k].push([x, z, y, 9]);
  }
  const got = [...half[1].reverse(), ...half[0]];
  if (got.length < 3) { inc('ktxStandNoRoom'); continue; }
  termRows.push(...got); st.ktxStands = (st.ktxStands || 0) + 1; st.taxis = (st.taxis || 0) + got.length;
}
// 3) 맛 지도 장소
const FD = (await import(path.join(ROOT, 'public/journey/food-data.js'))).FOOD_DATA;
for (const c of FD.cities) for (const [name, , la, lo] of c.spots) { const [x, z] = xz(lo, la); bikes(name, x, z); }
// --bikes: the food places moved (food-data.js). The baked taxis stay as they are, only the bikes are set out anew.
const BIKES = process.argv.includes('--bikes');
if (BIKES) {
  const fresh = rows.filter(r => r[3] === 10); rows.length = 0;
  for (const f of fs.readdirSync(OUT)) {
    const [X, Z] = f.match(/-?\d+/g).map(Number), b = fs.readFileSync(path.join(OUT, f));
    for (let o = 8; o < b.length; o += 6) if (b[o + 5] === 9) rows.push([X * 6000 + b.readUInt16LE(o) * .15, Z * 6000 + b.readUInt16LE(o + 2) * .15, b[o + 4], 9]);
  }
  rows.push(...fresh.filter(r => !rows.some(t => Math.hypot(t[0] - r[0], t[1] - r[1]) < 3)));
}
// --settle: the roads changed (scripts/fit-regional-lanes.mjs). A row with a vehicle that now stands on a carriageway is set out anew,
// from the row made above within 300 m of it, or goes. Every other row stays as it was, also where stops or buildings have changed.
const SETTLE = process.argv.includes('--settle');
if (SETTLE) {
  const fresh = rows.splice(0), had = [], left = [], out = [];
  for (const f of fs.readdirSync(OUT)) {
    const [X, Z] = f.match(/-?\d+/g).map(Number), b = fs.readFileSync(path.join(OUT, f));
    for (let o = 8; o < b.length; o += 6) had.push([X * 6000 + b.readUInt16LE(o) * .15, Z * 6000 + b.readUInt16LE(o + 2) * .15, b[o + 4], b[o + 5]]);
  }
  const onRoad = ([x, z, y, m]) => { const a = y * Math.PI / 128, P = body(x, z, Math.sin(a), Math.cos(a), m === 9 ? 2.3 : .9, m === 9 ? .9 : .3), c0 = cellOf(Math.floor(x / 500), Math.floor(z / 500)); return !c0.seoul && near(x, z, c => c.r.some(([hw, R, rc]) => { if (rc > 4) return false; for (let i = 0; i + 3 < R.length; i += 2) if (P.some(([u, v]) => segD(u, v, R[i], R[i + 1], R[i + 2], R[i + 3]) < hw)) return true; return false; })); };
  while (had.length) {  // one row: the same kind, one behind the other
    const row = [had.pop()]; for (let i = 0; i < row.length; i++) for (let k = had.length - 1; k >= 0; k--) if (had[k][3] === row[0][3] && Math.hypot(had[k][0] - row[i][0], had[k][1] - row[i][1]) < 8) row.push(...had.splice(k, 1));
    (row.some(onRoad) ? out : left).push(row);
  }
  rows.push(...left.flat());
  const free = r => !rows.some(t => Math.hypot(t[0] - r[0], t[1] - r[1]) < (r[3] === 9 ? 8 : 3));
  for (const row of out) { const [x, z, , m] = row[0], add = fresh.filter(r => r[3] === m && Math.hypot(r[0] - x, r[1] - z) < 300 && free(r)); rows.push(...add); }
  st.settled = out.length;
}
// 쓰기 ([BLDG-A] V70: rest-veh and term-veh, same format)
const TERM_OUT = path.join(ROOT, 'public/data/term-veh');
const tileBufs = R => {
  const tiles = new Map();
  for (const [x, z, y, m] of R) { const X = Math.floor(x / 6000), Z = Math.floor(z / 6000), k = X + ',' + Z; (tiles.get(k) || tiles.set(k, []).get(k)).push([Math.min(65535, Math.round((x - X * 6000) / 0.15)), Math.min(65535, Math.round((z - Z * 6000) / 0.15)), y, m]); }
  return [...tiles].sort().map(([k, t]) => { const b = Buffer.alloc(8 + t.length * 6); b.writeUInt32LE(0x4b504c41, 0); b.writeUInt32LE(t.length, 4); t.forEach(([x, z, y, m], i) => { const o = 8 + i * 6; b.writeUInt16LE(x, o); b.writeUInt16LE(z, o + 2); b.writeUInt8(y, o + 4); b.writeUInt8(m, o + 5); }); const [X, Z] = k.split(','); return [`p_${X}_${Z}.bin`, b]; });
};
const bufs = tileBufs(rows), tBufs = tileBufs(termRows);
const differs = (dir, B) => { const have = fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []; return have.length !== B.length || B.some(([f, b]) => !have.includes(f) || !fs.readFileSync(path.join(dir, f)).equals(b)); };
if (CHECK) { const d1 = differs(OUT, bufs), d2 = differs(TERM_OUT, tBufs); console.log(`[rest-veh] --check: ${rows.length} vehicles, ${bufs.length} tiles, ${d1 ? 'MISMATCH' : 'same'}; term-veh ${termRows.length} taxis, ${tBufs.length} tiles, ${d2 ? 'MISMATCH' : 'same'}`); process.exit(d1 || d2 ? 1 : 0); }
for (const [dir, B] of BIKES || SETTLE ? [[OUT, bufs]] : [[OUT, bufs], [TERM_OUT, tBufs]]) { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); for (const [f, b] of B) fs.writeFileSync(path.join(dir, f), b); }
writeParkedTiles();
console.log(`[rest-veh] ${rows.length} vehicles in ${bufs.length} tiles; term-veh ${termRows.length} taxis in ${tBufs.length} tiles`, JSON.stringify(st));
