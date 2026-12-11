#!/usr/bin/env node
// [BLDG-A] V32 큰 관광지 대형버스 주차장의 관광버스(낮에만, 런타임 src/traffic/index.js refreshParked가 uNight로 거름, 차종 11 coach:
//   traffic-coach 메시, 일반 투톤 도색 traffic-meta busLivery.coach). 불국사, 해운대, 전주 한옥마을, 안동 하회마을.
//   자리: 공개 지도로 본 대형버스 주차장 근처 근사 좌표(추정, 실측 아님) 300 m 안 지방 c2~c5 길 옆 빈터에 길에 직각으로 나란히(칸 3.8 m, 앞이 길 쪽,
//   차도 끝에서 2 m 떨어져) 4~8대, 가장 많이 들어가는 줄(같으면 먼저 찾은 것). 차체(12.4 x 2.5 m, 길이 방향 5점 x 양옆)가 건물, 다른 차도(반폭 + 2 m),
//   자기 차도(반폭 + 0.3 m), 이미 있는 차(골목,갓길 주차, rest-veh)와 겹치면 뺀다.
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
  // [이름, 위도, 경도, 대수]: 대형버스 주차장 근처 근사 좌표(추정)
  ['불국사', 35.7868, 129.3310, 8], ['해운대', 35.1625, 129.1590, 6], ['전주 한옥마을', 35.8125, 127.1545, 8], ['안동 하회마을', 36.5353, 128.5205, 6],
];
st.tourLots = 0; st.tourCoaches = 0; st.tourNoRoom = 0;
const coachBody = (x, z, fx, fz) => { const p = [[x, z]]; for (const a of [6.2, 3.1, 0, -3.1, -6.2]) for (const s of [1.25, -1.25]) p.push([x + fx * a + fz * s, z + fz * a - fx * s]); return p; };
for (const [name, la, lo, want] of TOUR) {
  const [cx, cz] = xz(lo, la); let best = null;
  for (const [d0, R, i, t] of roadsNear(cx, cz, 300, (R, seoul) => !seoul && R[2] >= 2 && R[2] <= 5)) {
    if (best?.length >= want) break;
    const [hw, P] = R;
    for (const dir of [1, -1]) for (const side of [1, -1]) {
      if (best?.length >= want) break;
      // 길 따라 4 m마다 줄 시작점을 옮겨 보며(150 m까지) 칸 want개(적어도 4개)가 들어가는 줄
      let k = 0;
      for (const [px, pz, ux, uz] of walk(P, i, t, dir, 4, 0)) {
        if (++k > 38 || best?.length >= want) break;
        const nx = -uz * side, nz = ux * side, off = hw + 2 + 6.25, a = Math.atan2(-nx, -nz), y = qy(a), fx = Math.sin(y * Math.PI / 128), fz = Math.cos(y * Math.PI / 128), got = [];
        for (let b = 0; b < want; b++) {
          const x = q15(px + ux * 3.8 * b + nx * off), z = q15(pz + uz * 3.8 * b + nz * off);
          if (bad(coachBody(x, z, fx, fz), P, true) || nearParked(x, z, 7) || rows.some(r => Math.hypot(r[0] - x, r[1] - z) < 7)) break;
          got.push([x, z, y, 11]);
        }
        if (got.length >= Math.min(4, want) && got.length > (best?.length || 0)) best = got;
      }
    }
  }
  if (best) { rows.push(...best); st.tourLots++; st.tourCoaches += best.length; } else { st.tourNoRoom++; if (process.env.RV_DEBUG) console.log('no room', name); }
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
