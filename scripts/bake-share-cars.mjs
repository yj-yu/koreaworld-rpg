#!/usr/bin/env node
// [BLDG-A] V34 지방 KTX,SRT 역 주차장의 나눔차(카셰어링) 칸: 역마다 OSM 주차장 하나에 작은 차 3~6대를 한 줄로 세운다(밤낮 늘, 추정).
//   차는 주차 차와 같은 형식에 차종 바이트 맨 위 비트(0x80)를 켠 것: 0 sedan(sedan_c 준중형) 또는 4 kcar_box(경차)를 번갈아.
//   런타임(src/traffic/index.js refreshParked)이 그 비트를 보고 그 칸에 일반 나눔차 도색(흰 몸, 문 높이 색띠, 상표,글자 없음,
//   traffic-meta shareLivery, scripts/patches/share-car-livery.mjs)을 칠한다.
//   주차장: data/osm-station-lots.json(scripts/extract-osm-station-lots.mjs, OpenStreetMap amenity=parking, ODbL) 중 역 위치(근사) 400 m 안,
//   노면(지하,다층,길가 아님) 1,500 m2 이상에서 점수(넓이, 이름에 역 이름이나 '역'이 있으면 2배)가 가장 큰 것. 나눔차 칸 수 = 넓이/1,500(3~6).
//   줄: 외곽 변(10 m 이상)과 나란히 칸 2.5 m, 차 길이 방향은 변에 직각. 시작점 1 m 격자, 차체(4.7 x 1.85 m, 7점)가 외곽 0.3 m 안쪽,
//   건물 밖, 차도(반폭 + 2 m) 밖, 이미 있는 차(골목,갓길 주차, rest-veh) 3 m 밖. 가장 긴 줄(칸 수까지, 같으면 먼저 찾은 것).
// 출력: public/data/share-veh/p_{X}_{Z}.bin, 6km 타일. 목록은 public/data/parked-tiles.json('share-veh').
// 사용: node scripts/bake-share-cars.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { xz, hash, inPoly, segD, near, cellOf } from './lib/korea-cells.mjs';
import { writeParkedTiles } from './lib/parked-tiles.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/data/share-veh'), CHECK = process.argv.includes('--check'), st = {};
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
const rows = [];
const q15 = v => Math.round(v / 0.15) * 0.15, qy = a => Math.round(((a / (2 * Math.PI)) % 1 + 1) % 1 * 256) & 255;
const SL = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/osm-station-lots.json'), 'utf8'));
const area = L => { let a = 0; for (let i = 0, j = L.length - 1; i < L.length; j = i++) a += L[j][0] * L[i][1] - L[i][0] * L[j][1]; return Math.abs(a / 2); };
const inLot = (x, z, L) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i][1] > z) !== (L[j][1] > z) && x < (L[j][0] - L[i][0]) * (z - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c; };
const edgeD = (x, z, L) => { let d = Infinity; for (let i = 0, j = L.length - 1; i < L.length; j = i++) d = Math.min(d, segD(x, z, L[j][0], L[j][1], L[i][0], L[i][1])); return d; };
st.stations = SL.stations.length; st.lots = 0; st.cars = 0; st.noLot = 0; st.noRoom = 0; st.pick = [];
SL.stations.forEach(([name, sx, sz], si) => {
  const base = name.replace(/역$/, ''), cand = SL.lots.filter(l => l[1] === si && l[3] !== 'street_side' && l[3] !== 'lane').map(l => {
    const L = l[4], A = area(L), cx = L.reduce((a, p) => a + p[0], 0) / L.length, cz = L.reduce((a, p) => a + p[1], 0) / L.length;
    return { id: l[0], nm: l[2], L, A, d: Math.hypot(cx - sx, cz - sz), s: A * (l[2].includes(base) || l[2].includes('역') ? 2 : 1) };
  }).filter(c => c.A >= 1500 && c.d <= 400).sort((a, b) => b.s - a.s || a.id - b.id);
  if (!cand.length) { st.noLot++; return; }
  for (const c of cand.slice(0, 3)) {
    const L = c.L, want = Math.max(3, Math.min(6, Math.round(c.A / 1500))); let best = null;
    const x0 = Math.min(...L.map(p => p[0])), x1 = Math.max(...L.map(p => p[0])), z0 = Math.min(...L.map(p => p[1])), z1 = Math.max(...L.map(p => p[1]));
    for (let e = 0; e < L.length && !(best?.length >= want); e++) {
      const A = L[e], B = L[(e + 1) % L.length], el = Math.hypot(B[0] - A[0], B[1] - A[1]); if (el < 10) continue;
      const ux = (B[0] - A[0]) / el, uz = (B[1] - A[1]) / el, y = qy(Math.atan2(-uz, ux)), fx = Math.sin(y * Math.PI / 128), fz = Math.cos(y * Math.PI / 128);
      for (let gx = x0; gx <= x1 && !(best?.length >= want); gx += 1) for (let gz = z0; gz <= z1 && !(best?.length >= want); gz += 1) {
        const got = [];
        for (let b = 0; b < want; b++) {
          const x = q15(gx + ux * 2.5 * b), z = q15(gz + uz * 2.5 * b), P = body(x, z, fx, fz, 2.35, 0.925);
          if (!P.every(([px, pz]) => inLot(px, pz, L) && edgeD(px, pz, L) >= 0.3) || bad(P, null, false) || nearParked(x, z, 3)) break;
          got.push([x, z, y, 0x80 | ((got.length + si) % 2 ? 4 : 0)]);
        }
        if (got.length >= 3 && got.length > (best?.length || 0)) best = got;
      }
    }
    if (best) { rows.push(...best); st.lots++; st.cars += best.length; st.pick.push(`${name}:${c.id}:${best.length}`); return; }
  }
  st.noRoom++;
});
// 쓰기
const tiles = new Map();
for (const [x, z, y, m] of rows) { const X = Math.floor(x / 6000), Z = Math.floor(z / 6000), k = X + ',' + Z; (tiles.get(k) || tiles.set(k, []).get(k)).push([Math.min(65535, Math.round((x - X * 6000) / 0.15)), Math.min(65535, Math.round((z - Z * 6000) / 0.15)), y, m]); }
const bufs = [...tiles].sort().map(([k, t]) => { const b = Buffer.alloc(8 + t.length * 6); b.writeUInt32LE(0x4b504c41, 0); b.writeUInt32LE(t.length, 4); t.forEach(([x, z, y, m], i) => { const o = 8 + i * 6; b.writeUInt16LE(x, o); b.writeUInt16LE(z, o + 2); b.writeUInt8(y, o + 4); b.writeUInt8(m, o + 5); }); const [X, Z] = k.split(','); return [`p_${X}_${Z}.bin`, b]; });
if (CHECK) { const have = fs.existsSync(OUT) ? fs.readdirSync(OUT).sort() : [], diff = have.length !== bufs.length || bufs.some(([f, b]) => !have.includes(f) || !fs.readFileSync(path.join(OUT, f)).equals(b)); console.log(`[share-veh] --check: ${rows.length} vehicles, ${bufs.length} tiles, ${diff ? 'MISMATCH' : 'same'}`); process.exit(diff ? 1 : 0); }
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const [f, b] of bufs) fs.writeFileSync(path.join(OUT, f), b);
writeParkedTiles();
console.log(`[share-veh] ${rows.length} vehicles in ${bufs.length} tiles`, JSON.stringify(st));
