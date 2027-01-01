#!/usr/bin/env node
// [BLDG-A] V32 큰 관광지 대형버스 주차장의 관광버스(낮에만, 런타임 src/traffic/index.js refreshParked가 uNight로 거름, 차종 11 coach:
//   traffic-coach 메시, 일반 투톤 도색 traffic-meta busLivery.coach). 불국사, 해운대, 전주 한옥마을, 안동 하회마을.
//   자리: 관광지마다 고른 OpenStreetMap 주차장 면(아래 TOUR, ODbL) 안에 외곽 변과 나란히 칸 3.8 m로 나란히 4~8대(차 길이 방향은 변에 직각).
//   차체(12.4 x 2.5 m, 길이 방향 5점 x 양옆 + 가운데)가 외곽 0.5 m 안쪽이고 건물, 차도(반폭 + 2 m), 이미 있는 차(골목,갓길 주차, rest-veh)와 겹치지 않게.
//   V32 첫판은 근사 좌표 옆 길가 빈터였는데 네 곳 모두 OSM 주차장 밖이었다(gpu-a 확인: 불국사가 기준점 남동 200 m).
//   길,건물 판정과 길 걷기는 scripts/bake-rest-vehicles.mjs와 같은 코드(복사).
// 출력: public/data/tour-veh/p_{X}_{Z}.bin, 6km 타일, 주차 차와 같은 형식(좌표 0.15 m), 차종 11. 목록은 public/data/parked-tiles.json('tour-veh').
// 사용: node scripts/bake-tour-coaches.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { xz, hash, inPoly, segD, near, cellOf } from './lib/korea-cells.mjs';
import { writeParkedTiles } from './lib/parked-tiles.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/data/tour-veh'), CHECK = process.argv.includes('--check'), st = {};
const inc = k => { st[k] = (st[k] || 0) + 1; };
// 이미 있는 주차 차(골목 2 km 0.05 m, 갓길 6 km 0.15 m)
const parkedAt = new Map();
for (const [D, T] of [['parking', 2000], ['parking-kr', 6000], ['rest-veh', 6000]]) for (const f of fs.readdirSync(path.join(ROOT, 'public/data', D))) {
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
const TOUR = [
  // [이름, OSM way id, 대수, 주차장 외곽 [위도, 경도]...]: OpenStreetMap amenity=parking 면(© OpenStreetMap contributors, ODbL, Overpass 2026-12-12,
  //   좌표 소수 6자리만). OSM에 버스 전용 표시가 없어 관광지 이름이 붙은 가장 큰 주차장(이름 없으면 관광지 가까운 큰 노면 주차장)을 고름(추정).
  ['불국사', 374030155, 8, [[35.78737, 129.328132], [35.787034, 129.327687], [35.786351, 129.328579], [35.786383, 129.328712], [35.786316, 129.328801], [35.786217, 129.328735], [35.785493, 129.32965], [35.78594, 129.329832], [35.786139, 129.329736]]],
  ['해운대', 471691019, 6, [[35.158393, 129.155213], [35.158286, 129.15497], [35.158034, 129.154598], [35.157777, 129.154047], [35.157596, 129.153659], [35.157363, 129.153965], [35.157473, 129.154189], [35.157771, 129.15478], [35.158095, 129.155812], [35.158259, 129.156017], [35.158174, 129.156305], [35.158204, 129.156628], [35.158282, 129.156626], [35.158416, 129.156786], [35.158375, 129.15652], [35.158417, 129.155794], [35.158435, 129.155251]]],
  ['전주 한옥마을', 408468176, 8, [[35.818369, 127.15431], [35.819287, 127.153967], [35.819487, 127.153838], [35.81944, 127.153645], [35.819496, 127.153629], [35.819413, 127.153297], [35.818474, 127.153592], [35.818489, 127.153682], [35.818224, 127.153785]]],
  ['안동 하회마을', 1368603707, 6, [[36.541342, 128.518536], [36.541045, 128.518579], [36.541097, 128.520875], [36.54117, 128.520902], [36.541286, 128.520848], [36.541387, 128.520792], [36.541409, 128.51977], [36.541374, 128.518718]]],
];
st.tourLots = 0; st.tourCoaches = 0; st.tourNoRoom = 0;
const coachBody = (x, z, fx, fz) => { const p = [[x, z]]; for (const a of [6.2, 3.1, 0, -3.1, -6.2]) for (const s of [1.25, -1.25]) p.push([x + fx * a + fz * s, z + fz * a - fx * s]); return p; };
const inLot = (x, z, L) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i][1] > z) !== (L[j][1] > z) && x < (L[j][0] - L[i][0]) * (z - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c; };
const edgeD = (x, z, L) => { let d = Infinity; for (let i = 0, j = L.length - 1; i < L.length; j = i++) d = Math.min(d, segD(x, z, L[j][0], L[j][1], L[i][0], L[i][1])); return d; };
for (const [name, , want, poly] of TOUR) {
  // 주차장 안: 외곽 변마다 그 변과 나란히 칸 3.8 m 줄(차 길이 방향은 변에 직각), 줄 시작점을 2 m 격자로 옮겨 보며 차체 11점이 모두 외곽 0.5 m 안쪽,
  //   건물 밖, 차도(반폭 + 2 m) 밖, 이미 있는 차 7 m 밖인 칸이 이어지는 가장 긴 줄(want개까지, 같으면 먼저 찾은 것)
  const L = poly.map(([la, lo]) => xz(lo, la)); let best = null;
  const x0 = Math.min(...L.map(p => p[0])), x1 = Math.max(...L.map(p => p[0])), z0 = Math.min(...L.map(p => p[1])), z1 = Math.max(...L.map(p => p[1]));
  for (let e = 0; e < L.length && !(best?.length >= want); e++) {
    const A = L[e], B = L[(e + 1) % L.length], el = Math.hypot(B[0] - A[0], B[1] - A[1]); if (el < 12) continue;
    const ux = (B[0] - A[0]) / el, uz = (B[1] - A[1]) / el, y = qy(Math.atan2(-uz, ux)), fx = Math.sin(y * Math.PI / 128), fz = Math.cos(y * Math.PI / 128);
    for (let gx = x0; gx <= x1 && !(best?.length >= want); gx += 2) for (let gz = z0; gz <= z1 && !(best?.length >= want); gz += 2) {
      const got = [];
      for (let b = 0; b < want; b++) {
        const x = q15(gx + ux * 3.8 * b), z = q15(gz + uz * 3.8 * b), body = coachBody(x, z, fx, fz);
        if (!body.every(([px, pz]) => inLot(px, pz, L) && edgeD(px, pz, L) >= 0.5) || bad(body, null, false) || nearParked(x, z, 7) || rows.some(r => Math.hypot(r[0] - x, r[1] - z) < 3.7)) break;
        got.push([x, z, y, 11]);
      }
      if (got.length >= Math.min(4, want) && got.length > (best?.length || 0)) best = got;
    }
  }
  if (best) { rows.push(...best); st.tourLots++; st.tourCoaches += best.length; } else { st.tourNoRoom++; console.log('no room', name); }
}
// 쓰기
const tiles = new Map();
for (const [x, z, y, m] of rows) { const X = Math.floor(x / 6000), Z = Math.floor(z / 6000), k = X + ',' + Z; (tiles.get(k) || tiles.set(k, []).get(k)).push([Math.min(65535, Math.round((x - X * 6000) / 0.15)), Math.min(65535, Math.round((z - Z * 6000) / 0.15)), y, m]); }
const bufs = [...tiles].sort().map(([k, t]) => { const b = Buffer.alloc(8 + t.length * 6); b.writeUInt32LE(0x4b504c41, 0); b.writeUInt32LE(t.length, 4); t.forEach(([x, z, y, m], i) => { const o = 8 + i * 6; b.writeUInt16LE(x, o); b.writeUInt16LE(z, o + 2); b.writeUInt8(y, o + 4); b.writeUInt8(m, o + 5); }); const [X, Z] = k.split(','); return [`p_${X}_${Z}.bin`, b]; });
if (CHECK) { const have = fs.existsSync(OUT) ? fs.readdirSync(OUT).sort() : [], diff = have.length !== bufs.length || bufs.some(([f, b]) => !have.includes(f) || !fs.readFileSync(path.join(OUT, f)).equals(b)); console.log(`[tour-veh] --check: ${rows.length} vehicles, ${bufs.length} tiles, ${diff ? 'MISMATCH' : 'same'}`); process.exit(diff ? 1 : 0); }
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const [f, b] of bufs) fs.writeFileSync(path.join(OUT, f), b);
writeParkedTiles();
console.log(`[tour-veh] ${rows.length} vehicles in ${bufs.length} tiles`, JSON.stringify(st));
