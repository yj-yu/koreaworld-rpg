#!/usr/bin/env node
// [BLDG-A] V46 지방 시내버스 차고지의 밤 주차 버스(막차 뒤, 런타임 src/traffic/index.js refreshParked가 밤에만 보임, 차종 14 blueBus 메시 = 시내버스 모양,
//   도색은 런타임이 그 도시의 지방 버스 도색(traffic-meta busLivery)으로 칠함). 추정 배치: 차고지 실제 주차 칸 자료는 없음.
//   차고지: raw/osm/bus-depots-korea.json(node scripts/fetch-osm-bus-depots.mjs, OpenStreetMap ODbL) 가운데 이름에 '차고지'와 '버스'가 있고
//   화물,트럭,물류,택시,건설기계가 없는 면, 넓이 2500 m2 이상, 서울 청크 밖(서울 버스는 따로 다룸). 터미널(amenity=bus_station)은 뺌(밤에 버스가 서는 곳이 아님).
//   자리: 차고지마다 외곽 변과 나란히 칸 3.6 m로 줄 세움(차 길이 방향은 변에 직각, scripts/bake-tour-coaches.mjs와 같은 방식, 그 코드 복사),
//   가장 긴 줄(최대 8대, 4대 이상) 하나와, 첫 줄 버스와 13.5 m 넘게 떨어진 둘째 줄(같은 방식) 하나까지.
//   차체(12.4 x 2.5 m, 11점)가 외곽 0.5 m 안쪽이고 건물, 차도(반폭 + 2 m), 이미 있는 차(주차 자료 전부) 7 m 밖.
// 출력: public/data/depot-veh/p_{X}_{Z}.bin, 6km 타일, 주차 차와 같은 형식(좌표 0.15 m), 차종 14. 목록은 public/data/parked-tiles.json('depot-veh').
// 사용: node scripts/bake-bus-depots.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { xz, hash, inPoly, segD, near, cellOf } from './lib/korea-cells.mjs';
import { writeParkedTiles } from './lib/parked-tiles.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/data/depot-veh'), CHECK = process.argv.includes('--check'), st = {};
const inc = k => { st[k] = (st[k] || 0) + 1; };
// 이미 있는 주차 차(골목 2 km 0.05 m, 갓길 6 km 0.15 m)
const parkedAt = new Map();
for (const [D, T] of [['parking', 2000], ['parking-kr', 6000], ['rest-veh', 6000], ['tour-veh', 6000], ['share-veh', 6000], ['site-veh', 6000], ['site-big', 6000]]) for (const f of fs.readdirSync(path.join(ROOT, 'public/data', D))) {
  const m = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/); if (!m) continue; const b = fs.readFileSync(path.join(ROOT, 'public/data', D, f)), q = T / 4e4;
  for (let i = 0, n = b.readUInt32LE(4); i < n; i++) { const o = 8 + i * 6, x = +m[1] * T + b.readUInt16LE(o) * q, z = +m[2] * T + b.readUInt16LE(o + 2) * q, k = Math.floor(x / 50) + ',' + Math.floor(z / 50); (parkedAt.get(k) || parkedAt.set(k, []).get(k)).push(x, z); }
}
const nearParked = (x, z, r) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const P = parkedAt.get((Math.floor(x / 50) + a) + ',' + (Math.floor(z / 50) + b)); if (P) for (let i = 0; i < P.length; i += 2) if (Math.hypot(P[i] - x, P[i + 1] - z) < r) return true; } return false; };
// 차체 점(가운데 x, z, 앞 방향 f, 반 길이 hl, 반 폭 hw)이 건물 안이거나 자기 길(own) 말고 다른 차도 가까이면 막힘. own 갓길이면 자기 차도 반폭 + 0.3 m 안도 막힘.
const body = (x, z, fx, fz, hl, hw) => { const p = [[x, z]]; for (const a of [hl, 0, -hl]) for (const s of [hw, -hw]) p.push([x + fx * a + fz * s, z + fz * a - fx * s]); return p; };
const bad = (pts, own, shoulder) => near(pts[0][0], pts[0][1], c =>
  c.b.some(B => pts.some(([x, z]) => inPoly(x, z, B))) ||
  c.r.some(R => { const [hw, P, rc] = R; if (rc > 5 || P === own && !shoulder) return false; const g = P === own ? 0.3 : 2; for (let i = 0; i + 3 < P.length; i += 2) if (pts.some(([x, z]) => segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]) < hw + g)) return true; return false; }));
const RAW = path.join(ROOT, 'raw/osm/bus-depots-korea.json');
if (!fs.existsSync(RAW)) { console.log('[depot-veh] raw/osm/bus-depots-korea.json 없음, node scripts/fetch-osm-bus-depots.mjs 먼저 (건너뜀)'); process.exit(0); }
const q15 = v => Math.round(v / 0.15) * 0.15, qy = a => Math.round(((a / (2 * Math.PI)) % 1 + 1) % 1 * 256) & 255;
const busBody = (x, z, fx, fz) => { const p = [[x, z]]; for (const a of [6.2, 3.1, 0, -3.1, -6.2]) for (const s of [1.25, -1.25]) p.push([x + fx * a + fz * s, z + fz * a - fx * s]); return p; };
const inLot = (x, z, L) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i][1] > z) !== (L[j][1] > z) && x < (L[j][0] - L[i][0]) * (z - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c; };
const edgeD = (x, z, L) => { let d = Infinity; for (let i = 0, j = L.length - 1; i < L.length; j = i++) d = Math.min(d, segD(x, z, L[j][0], L[j][1], L[i][0], L[i][1])); return d; };
const area = L => { let s = 0; for (let i = 0, j = L.length - 1; i < L.length; j = i++) s += L[j][0] * L[i][1] - L[i][0] * L[j][1]; return Math.abs(s / 2); };
const J = JSON.parse(fs.readFileSync(RAW, 'utf8')), rows = [];
// 가장 긴 줄(want대까지, 4대 이상): far(x, z)가 참인 자리만
const bestRow = (L, want, far) => {
  let best = null;
  const x0 = Math.min(...L.map(p => p[0])), x1 = Math.max(...L.map(p => p[0])), z0 = Math.min(...L.map(p => p[1])), z1 = Math.max(...L.map(p => p[1]));
  for (let e = 0; e < L.length && !(best?.length >= want); e++) {
    const A = L[e], B = L[(e + 1) % L.length], el = Math.hypot(B[0] - A[0], B[1] - A[1]); if (el < 12) continue;
    const ux = (B[0] - A[0]) / el, uz = (B[1] - A[1]) / el, y = qy(Math.atan2(-uz, ux)), fx = Math.sin(y * Math.PI / 128), fz = Math.cos(y * Math.PI / 128);
    for (let gx = x0; gx <= x1 && !(best?.length >= want); gx += 2) for (let gz = z0; gz <= z1 && !(best?.length >= want); gz += 2) {
      const got = [];
      for (let b = 0; b < want; b++) {
        const x = q15(gx + ux * 3.6 * b), z = q15(gz + uz * 3.6 * b), body = busBody(x, z, fx, fz);
        if (!far(x, z) || !body.every(([px, pz]) => inLot(px, pz, L) && edgeD(px, pz, L) >= 0.5) || nearParked(x, z, 7) || rows.some(r => Math.hypot(r[0] - x, r[1] - z) < 3.5) || bad(body, null, false)) break;
        got.push([x, z, y, 14]);
      }
      if (got.length >= 4 && got.length > (best?.length || 0)) best = got;
    }
  }
  return best;
};
st.depots = 0; st.buses = 0; st.noRoom = 0;
for (const e of J.elements.sort((a, b) => a.id - b.id)) {
  const t = e.tags || {}; if (!t.depotName || !t.nameBus || t.nameOther || !e.geometry?.length) { inc('notDepot'); continue; }
  const L = e.geometry.map(p => xz(p.lon, p.lat)); if (L.length > 1 && L[0][0] === L.at(-1)[0] && L[0][1] === L.at(-1)[1]) L.pop();
  if (area(L) < 2500) { inc('small'); continue; }
  if (fs.existsSync(path.join(ROOT, `public/chunks/c_${Math.floor(L[0][0] / 500)}_${Math.floor(L[0][1] / 500)}.bin`))) { inc('seoul'); continue; }
  const r1 = bestRow(L, 8, () => true); if (!r1) { st.noRoom++; continue; }
  rows.push(...r1);
  const r2 = bestRow(L, 8, (x, z) => r1.every(r => Math.hypot(r[0] - x, r[1] - z) >= 13.5)); if (r2) rows.push(...r2);
  st.depots++; st.buses += r1.length + (r2?.length || 0);
}
// 쓰기
const tiles = new Map();
for (const [x, z, y, m] of rows) { const X = Math.floor(x / 6000), Z = Math.floor(z / 6000), k = X + ',' + Z; (tiles.get(k) || tiles.set(k, []).get(k)).push([Math.min(65535, Math.round((x - X * 6000) / 0.15)), Math.min(65535, Math.round((z - Z * 6000) / 0.15)), y, m]); }
const bufs = [...tiles].sort().map(([k, t]) => { const b = Buffer.alloc(8 + t.length * 6); b.writeUInt32LE(0x4b504c41, 0); b.writeUInt32LE(t.length, 4); t.forEach(([x, z, y, m], i) => { const o = 8 + i * 6; b.writeUInt16LE(x, o); b.writeUInt16LE(z, o + 2); b.writeUInt8(y, o + 4); b.writeUInt8(m, o + 5); }); const [X, Z] = k.split(','); return [`p_${X}_${Z}.bin`, b]; });
if (CHECK) { const have = fs.existsSync(OUT) ? fs.readdirSync(OUT).sort() : [], diff = have.length !== bufs.length || bufs.some(([f, b]) => !have.includes(f) || !fs.readFileSync(path.join(OUT, f)).equals(b)); console.log(`[depot-veh] --check: ${rows.length} buses, ${bufs.length} tiles, ${diff ? 'MISMATCH' : 'same'}`); process.exit(diff ? 1 : 0); }
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const [f, b] of bufs) fs.writeFileSync(path.join(OUT, f), b);
writeParkedTiles();
console.log(`[depot-veh] ${rows.length} buses in ${bufs.length} tiles`, JSON.stringify(st));
