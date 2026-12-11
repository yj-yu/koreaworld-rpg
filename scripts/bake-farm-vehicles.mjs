#!/usr/bin/env node
// 농촌 농기계(추정 배치, estimated): 농가 옆에 세운 소형 트랙터와 1톤 트럭, 낮에 c4 길 갓길을 천천히 오가는 트랙터.
//   농가: 서울 밖 남한(아래 inKorea) m_ 타일 건물 중 bldg-d 강판 박공지붕 규칙의 모양 조건(public/props/roof-life.js metalRoof: 주택 kd 2, 높이 3~7.5 m,
//     사각형, 짧은 변 3.5~12 m, 긴 변 26 m 이하, 마주 변 차 0.8 m 미만, 직각에 가까움)에 맞고, 둘레 200 m WorldCover 농경지(lc 11)
//     비율 30 % 이상인 집. 런타임 해시(지붕 색,생략)는 따라 하지 않으므로 지붕 판정과 집 단위로 같지는 않다.
//   농가 22 %에 한 대: 트럭 55 %, 트랙터 45 %. 긴 변 옆(벽에서 1.6 m), 안 되면 반대쪽, 짧은 변 쪽. 차체가 건물 밖, 모든 길(c 0~5) 반폭
//     + 1 m 밖, 갓길 주차(parking-kr) 차와 5 m, 서로 5 m 떨어짐.
//   움직이는 트랙터: 트랙터 농가 12 %(서로 800 m 떨어짐)가 200 m 안 c4 길(다리 아님) 갓길(반폭 + 0.45 + 0.95 m, 지역 AI 차로 밖)을
//     가까운 점에서 양쪽 250 m까지, 8 m마다 검사해 막히면 자름, 120 m 넘는 길만.
// 출력(번들 밖 public/traffic-ext/farm-vehicles.js가 그림, 6km 주차 타일로 내면 파일 3천 개가 늘어 Pages 2만 개 한도를 넘음):
//   public/data/farm/f_{gx}_{gz}.bin 16km 칸('FRMT' u32, u16 세운 수, u16 길 수, 세운 차 u16 x*4, u16 z*4, u8 방향, u8 종류(0 트랙터,
//     1 트럭, 칸 원점 기준), 길마다 u16 점 수, i32 원점 x*4, z*4, 점 u16 x*4, u16 z*4(길 원점 기준)), public/data/farm/index.bin(u16 칸 수, i16 gx, gz 쌍)
// 사용: node scripts/bake-farm-vehicles.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { O, cellOf, hash, inPoly, segD, seoulChunk } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), CHECK = process.argv.includes('--check'), st = { farmhouses: 0, trucks: 0, tractors: 0, routes: 0, routeM: 0, noRoom: 0 };
// 남한 범위: data/overture-korea-cores.json region(bbox, keep 백령,연평 상자, drop 대마도,규슈 상자, mdl 군사분계선): m_ 타일엔 규슈 건물도 있다
const REG = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/overture-korea-cores.json'), 'utf8')).region;
const inBox = (lo, la, b) => lo >= b[0] && la >= b[1] && lo <= b[2] && la <= b[3];
const inKorea = (x, z) => {
  const lo = x / O.kx + O.lon, la = O.lat - z / O.kz;
  if (!inBox(lo, la, REG.bbox)) return false; if (REG.keep.some(b => inBox(lo, la, b))) return true; if (REG.drop.some(b => inBox(lo, la, b))) return false;
  for (let i = 0; i + 1 < REG.mdl.length; i++) { const [a, b] = [REG.mdl[i], REG.mdl[i + 1]]; if (lo >= a[0] && lo <= b[0]) return la < a[1] + (b[1] - a[1]) * (lo - a[0]) / ((b[0] - a[0]) || 1); }
  return true;
};
const LC = new Map();
const lcAt = (gi, gj) => { const gx = Math.floor(gi / 400), gz = Math.floor(gj / 400), k = gx + '_' + gz; if (!LC.has(k)) { if (LC.size > 40) LC.delete(LC.keys().next().value); const f = path.join(ROOT, `public/korea/lc_${k}.bin`); let u = null; if (fs.existsSync(f)) { u = zlib.inflateRawSync(fs.readFileSync(f)); if (u.readUInt32LE(0) !== 0x434c4b53) u = null; } LC.set(k, u); } const u = LC.get(k); return u ? u[8 + (gj - gz * 400) * 400 + gi - gx * 400] : 255; };
const farmShare = (x, z) => { const gi = Math.floor(x / 40), gj = Math.floor(z / 40); let f = 0, n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const c = lcAt(gi + a, gj + b); if (c === 255) continue; n++; f += c === 11; } return n ? f / n : 0; };
// 이미 있는 갓길 주차 차
const parkedAt = new Map();
for (const f of fs.readdirSync(path.join(ROOT, 'public/data/parking-kr'))) {
  const m = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/); if (!m) continue; const b = fs.readFileSync(path.join(ROOT, 'public/data/parking-kr', f));
  for (let i = 0, n = b.readUInt32LE(4); i < n; i++) { const o = 8 + i * 6, x = +m[1] * 6000 + b.readUInt16LE(o) * 0.15, z = +m[2] * 6000 + b.readUInt16LE(o + 2) * 0.15, k = Math.floor(x / 50) + ',' + Math.floor(z / 50); (parkedAt.get(k) || parkedAt.set(k, []).get(k)).push(x, z); }
}
const near5 = (M, x, z, r) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const P = M.get((Math.floor(x / 50) + a) + ',' + (Math.floor(z / 50) + b)); if (P) for (let i = 0; i < P.length; i += 2) if (Math.hypot(P[i] - x, P[i + 1] - z) < r) return true; } return false; };
const placed = new Map(), addPlaced = (x, z) => { const k = Math.floor(x / 50) + ',' + Math.floor(z / 50); (placed.get(k) || placed.set(k, []).get(k)).push(x, z); };
const body = (x, z, fx, fz, hl, hw) => { const p = [[x, z]]; for (const a of [hl, 0, -hl]) for (const s of [hw, -hw]) p.push([x + fx * a + fz * s, z + fz * a - fx * s]); return p; };
// 건물 안이거나 길(own 말고 c 0~5) 반폭 + g 안, own 길이면 반폭 + 0.3 안
// 몸체 사각형(body 점 1~6이 앞뒤 끝,가운데 양옆) 안에 건물 꼭짓점이 드는가
const inRect = (B, pts) => { const [cx, cz] = pts[0], ax = pts[1][0] - pts[5][0], az = pts[1][1] - pts[5][1], bx = pts[1][0] - pts[2][0], bz = pts[1][1] - pts[2][1], LA = Math.hypot(ax, az), LB = Math.hypot(bx, bz); if (!LA || !LB) return false; for (let i = 0; i < B.length; i += 2) { const dx = B[i] - cx, dz = B[i + 1] - cz; if (Math.abs((dx * ax + dz * az) / LA) < LA / 2 && Math.abs((dx * bx + dz * bz) / LB) < LB / 2) return true; } return false; };
const blockedAt = (pts, g, own) => { const tx = Math.floor(pts[0][0] / 500), tz = Math.floor(pts[0][1] / 500); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = cellOf(tx + a, tz + b); if (c.b.some(B => pts.some(([x, z]) => inPoly(x, z, B)) || pts.length === 7 && inRect(B, pts))) return true; for (const [hw, P, rc] of c.r) { if (rc > 5) continue; const gg = P === own ? 0.3 : g; for (let i = 0; i + 3 < P.length; i += 2) if (pts.some(([x, z]) => segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]) < hw + gg)) return true; } } return false; };
function* walk(P, i, t, dir, pitch) {
  let x = P[i] + (P[i + 2] - P[i]) * t, z = P[i + 1] + (P[i + 3] - P[i + 1]) * t, need = 0;
  for (let k = dir > 0 ? i + 2 : i; k >= 0 && k < P.length; k += dir * 2) {
    for (;;) { const dx = P[k] - x, dz = P[k + 1] - z, L = Math.hypot(dx, dz); if (L < 1e-6) break; const ux = dx / L, uz = dz / L; if (need > L) { need -= L; x = P[k]; z = P[k + 1]; break; } x += ux * need; z += uz * need; need = pitch; yield [x, z, ux * dir, uz * dir]; }
  }
}
const qy = a => Math.round(((a / (2 * Math.PI)) % 1 + 1) % 1 * 256) & 255;
const tiles16 = new Map(), movers = [];
const t16 = (x, z) => { const gx = Math.floor(x / 16000), gz = Math.floor(z / 16000), k = gx + ',' + gz; return tiles16.get(k) || tiles16.set(k, { gx, gz, p: [], r: [] }).get(k); };
const mTiles = fs.readdirSync(path.join(ROOT, 'public/korea')).map(f => f.match(/^m_(-?\d+)_(-?\d+)\.bin$/)).filter(Boolean).map(m => [+m[1], +m[2]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
for (const [GX, GZ] of mTiles) for (let sl = 0; sl < 1024; sl++) {
  const tx = GX * 32 + (sl & 31), tz = GZ * 32 + (sl >> 5); if (seoulChunk(tx, tz)) continue;
  const c = cellOf(tx, tz); if (!c.b.length || c.seoul) continue;
  for (let bi = 0; bi < c.b.length; bi++) {
    const P = c.b[bi], [kd, h] = c.bm[bi] || [];
    if (kd !== 2 || h < 3 || h > 7.5 || P.length !== 8) continue;
    const E = [0, 1, 2, 3].map(i => { const ax = P[i * 2], az = P[i * 2 + 1], bx = P[(i * 2 + 2) % 8], bz = P[(i * 2 + 3) % 8]; return [bx - ax, bz - az, Math.hypot(bx - ax, bz - az)]; });
    const lo = Math.min(E[0][2], E[1][2]), hi = Math.max(E[0][2], E[1][2]);
    if (lo < 3.5 || lo > 12 || hi > 26 || Math.abs(E[0][2] - E[2][2]) >= 0.8 || Math.abs(E[1][2] - E[3][2]) >= 0.8 || !E.every((e, i) => { const f = E[(i + 1) % 4]; return Math.abs(e[0] * f[0] + e[1] * f[1]) <= 0.17 * e[2] * f[2]; })) continue;
    const mx = (P[0] + P[2] + P[4] + P[6]) / 4, mz = (P[1] + P[3] + P[5] + P[7]) / 4;
    if (farmShare(mx, mz) < 0.3 || !inKorea(mx, mz)) continue;
    st.farmhouses++;
    const r0 = hash(Math.round(mx * 7), Math.round(mz * 7)); if (r0 >= 0.22) continue;
    const tractor = hash(Math.round(mz * 3), Math.round(mx * 3)) < 0.45, e = E[0][2] >= E[1][2] ? E[0] : E[1], ux = e[0] / e[2], uz = e[1] / e[2], nx = -uz, nz = ux;
    const [hl, hw] = tractor ? [1.7, 0.85] : [2.55, 0.95];
    let ok = null;
    // 긴 변 양쪽(벽에서 1.6 m, 차는 벽과 나란히), 그다음 짧은 변 양쪽(차는 벽에 직각)
    for (const [ox, oz, fx, fz] of [[nx * (lo / 2 + 1.6 + hw), nz * (lo / 2 + 1.6 + hw), ux, uz], [-nx * (lo / 2 + 1.6 + hw), -nz * (lo / 2 + 1.6 + hw), ux, uz], [ux * (hi / 2 + 1.6 + hl), uz * (hi / 2 + 1.6 + hl), ux, uz], [-ux * (hi / 2 + 1.6 + hl), -uz * (hi / 2 + 1.6 + hl), ux, uz]]) {
      const x = Math.round((mx + ox) * 4) / 4, z = Math.round((mz + oz) * 4) / 4, y = qy(Math.atan2(fx, fz) + (hash(Math.round(x), Math.round(z)) < 0.5 ? Math.PI : 0)), sx = Math.sin(y * Math.PI / 128), sz = Math.cos(y * Math.PI / 128);
      if (near5(parkedAt, x, z, 5) || near5(placed, x, z, 5) || blockedAt(body(x, z, sx, sz, hl + 0.2, hw + 0.15), 1, null)) continue;
      ok = [x, z, y]; break;
    }
    if (!ok) { st.noRoom++; continue; }
    addPlaced(ok[0], ok[1]);
    t16(ok[0], ok[1]).p.push([...ok, tractor ? 0 : 1]);
    if (!tractor) { st.trucks++; continue; }
    st.tractors++;
    // 움직이는 트랙터
    if (hash(Math.round(mx), Math.round(mz * 5)) >= 0.12 || movers.some(([a, b]) => Math.hypot(a - mx, b - mz) < 800)) continue;
    let best = null;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const R of cellOf(tx + a, tz + b).r) {
      if (R[2] !== 4 || R[3]) continue; const Q = R[1];
      for (let i = 0; i + 3 < Q.length; i += 2) { const dx = Q[i + 2] - Q[i], dz = Q[i + 3] - Q[i + 1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((mx - Q[i]) * dx + (mz - Q[i + 1]) * dz) / L2)), d = Math.hypot(Q[i] + dx * t - mx, Q[i + 1] + dz * t - mz); if (d < 200 && (!best || d < best[0])) best = [d, R, i, t]; }
    }
    if (!best) continue;
    const [, R, i, t] = best, Q = R[1], side = hash(Math.round(mx), 7) < 0.5 ? 1 : -1, off = R[0] + 0.45 + 0.95, halves = [];
    for (const dir of [1, -1]) {
      const pts = []; let L = 0, last = null;
      for (const [px, pz, wx, wz] of walk(Q, i, t, dir, 8)) {
        const ox = -wz * side * dir, oz = wx * side * dir, x = px + ox * off, z = pz + oz * off;
        if (blockedAt(body(x, z, wx, wz, 1.9, 0.9), 1, Q)) break;
        if (last) L += Math.hypot(x - last[0], z - last[1]); if (L > 250) break; pts.push([x, z]); last = [x, z];
      }
      halves.push(pts);
    }
    const route = [...halves[1].slice(1).reverse(), ...halves[0]];
    let L = 0; for (let k = 1; k < route.length; k++) L += Math.hypot(route[k][0] - route[k - 1][0], route[k][1] - route[k - 1][1]);
    if (L < 120 || route.length > 200) continue;
    movers.push([mx, mz]); t16(route[0][0], route[0][1]).r.push(route); st.routes++; st.routeM += Math.round(L);
  }
}
// 쓰기: 16km 칸
const out = new Map();
const T16 = [...tiles16.values()].sort((a, b) => a.gx - b.gx || a.gz - b.gz), ix = Buffer.alloc(2 + T16.length * 4); ix.writeUInt16LE(T16.length, 0);
T16.forEach((T, j) => {
  ix.writeInt16LE(T.gx, 2 + j * 4); ix.writeInt16LE(T.gz, 4 + j * 4);
  const q = v => Math.max(0, Math.min(65535, Math.round(v * 4))), X0 = T.gx * 16000, Z0 = T.gz * 16000;
  const parts = [Buffer.alloc(8)]; parts[0].writeUInt32LE(0x544d5246, 0); parts[0].writeUInt16LE(T.p.length, 4); parts[0].writeUInt16LE(T.r.length, 6);
  if (T.p.length > 65535 || T.r.length > 65535) throw new Error('tile count');
  const pb = Buffer.alloc(T.p.length * 6); T.p.forEach(([x, z, y, m], i) => { pb.writeUInt16LE(q(x - X0), i * 6); pb.writeUInt16LE(q(z - Z0), i * 6 + 2); pb[i * 6 + 4] = y; pb[i * 6 + 5] = m; }); parts.push(pb);
  // 길은 칸 경계를 넘을 수 있어 길마다 자기 원점(가장 작은 x, z, 0.25 m 단위 i32)을 둔다
  for (const r of T.r) { const ox = Math.floor(Math.min(...r.map(p => p[0])) * 4), oz = Math.floor(Math.min(...r.map(p => p[1])) * 4), rb = Buffer.alloc(10 + r.length * 4); rb.writeUInt16LE(r.length, 0); rb.writeInt32LE(ox, 2); rb.writeInt32LE(oz, 6); r.forEach(([x, z], i) => { const u = Math.round(x * 4) - ox, v = Math.round(z * 4) - oz; if (u < 0 || v < 0 || u > 65535 || v > 65535) throw new Error('route span'); rb.writeUInt16LE(u, 10 + i * 4); rb.writeUInt16LE(v, 12 + i * 4); }); parts.push(rb); }
  out.set(`farm/f_${T.gx}_${T.gz}.bin`, Buffer.concat(parts));
});
out.set('farm/index.bin', ix);
const D = path.join(ROOT, 'public/data');
if (CHECK) {
  const have = ['farm'].flatMap(d => fs.existsSync(path.join(D, d)) ? fs.readdirSync(path.join(D, d)).map(f => d + '/' + f) : []).sort();
  const diff = have.length !== out.size || [...out].some(([f, b]) => !fs.existsSync(path.join(D, f)) || !fs.readFileSync(path.join(D, f)).equals(b));
  console.log(`[farm-veh] --check: ${st.trucks} trucks, ${st.tractors} tractors, ${st.routes} routes, ${diff ? 'MISMATCH' : 'same'}`); process.exit(diff ? 1 : 0);
}
for (const d of ['farm']) { fs.rmSync(path.join(D, d), { recursive: true, force: true }); fs.mkdirSync(path.join(D, d), { recursive: true }); }
for (const [f, b] of out) fs.writeFileSync(path.join(D, f), b);
const size = [...out.values()].reduce((s, b) => s + b.length, 0);
console.log(`[farm-veh] ${out.size} files, ${size} B`, JSON.stringify(st));
