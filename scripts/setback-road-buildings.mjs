#!/usr/bin/env node
/**
 * setback-road-buildings.mjs, 길가 건물 벽이 차로와 보도를 넘지 않게 꼭짓점을 조금 뒤로 민다 (데이터 단계, 실행 JS 0 B).
 *
 * 근거: 사용자 화면(2026-12-12) "길가 건물이 도로 위에 있는 경우가 많더라, 살짝 조절해서 도보 넘지 않게".
 *   OSM 도로 폭은 차로 수로 짐작한 값이라 건물 외곽(실측)과 어긋나 벽이 차로나 보도 위로 나온다 (전 서울 약 5만 7천 동이 차로 위).
 * 규칙 (결정적, 멱등, 0.1 m 양자화 그대로):
 *   - 대상 도로: 땅 위 차도(c <= 4, 교량 아님). 비켜 둘 거리 K = 반폭 + 보도 1.9 m (c <= 3), 반폭 + 0.3 m 연석 (c 4 골목: 실제로 보도 없이 벽이 붙는 길이 많다).
 *   - 건물 꼭짓점이 K 안이면 가장 가까운 도로 점에서 멀어지는 쪽으로 K 까지 민다 (여러 도로면 세 번 되풀이). 한 꼭짓점은 최대 MAXM(3 m)까지만.
 *   - 3 m 넘게 밀어야 하는 꼭짓점은 그대로 둔다 (도로 폭 추정이 크게 어긋난 곳, 그리고 다시 돌려도 바뀌지 않게).
 *   - audit-conflicts 와 같은 검사를 민 모양에 해서 하나라도 나빠지면 그 건물은 그대로: 차도 중심선 관통, 다른 건물 중심과 겹침, 슬리버, 차로 위 비율.
 *   - 건너뜀: 숨긴 건물, 중심이 K 안(도로가 건물을 꿰뚫음: 자료 어긋남, 조금 밀어선 안 풀림),  *     (3D 모형 건물은 모양 대신 건물째 옮기고 arch-inst 자리도 같이 옮긴다), 민 뒤 넓이가 60% 아래로 줄거나 방향이 뒤집히거나 변끼리 엇갈리는 건물.
 *   - 붙은 간판(가장 가까운 벽이 민 건물, 12.5 m 안: 고아 간판 감사 반경)은 같은 변의 같은 비율 자리로 옮긴다.
 *   - 청크 바이트 수와 건물 순번은 그대로, 바뀐 청크의 SHA를 arch-inst 머리와 arch-map 색인에 맞춘다. 고층 건물의 자동 원경도 새 필지에 맞춘다.
 *   - --curb: 보도선까지는 3 m 넘게 밀어야 해서 남은 건물을 차로 끝 + 0.3 m 연석선까지만 민다 (차로 침범만이라도 없앤다).
 * 사용: node scripts/setback-road-buildings.mjs [--curb] [--check]   (순서: 기본, --curb, 다시 기본 --check)   (청크를 다시 만들거나 hide-carriageway-buildings 뒤에 다시 돌린다)
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { decodeChunk, chunkOrigin, QUANT } from '../src/chunk-decode.js';
import { moveSkyline } from './lib/skyline-lots.mjs';
import { decodeHLOD, encodeHLOD, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { SEOUL_HERO_LANDMARKS, inHeroLandmarkExclusion } from '../src/districts.js';
import { heroConflictExclusions } from './lib/conflict-geometry.mjs';
import './lib/world-static.mjs';
import { sliverReason } from '../src/footprint-metrics.js';
import { carriageIndex, carriageFraction, isOnCarriageway } from './lib/carriageway-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
const INST = path.join(ROOT, 'public/data/arch-inst'), ARCH = path.join(ROOT, 'public/data/arch-map/index.json');
const CHECK = process.argv.includes('--check');
const CURB = 0.3, SIDE = process.argv.includes('--curb') ? CURB : 1.9, MAXM = 3, EPS = 0.15, pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / ((P[j + 1] - P[i + 1]) || 1e-9) + P[i]) c = !c; return c; };
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));

const chunks = new Map();
for (const [ck, meta] of Object.entries(man.chunks)) {
  const buf = fs.readFileSync(path.join(DIR, meta.file));
  chunks.set(ck, { ck, meta, buf, dec: decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)) });
}
const G = 30, gk = (i, j) => i * 100003 + j, grid = new Map();
const put = (g, x0, z0, x1, z1, v) => { for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) (g.get(gk(i, j)) || g.set(gk(i, j), []).get(gk(i, j))).push(v); };
for (const c of chunks.values()) for (const r of c.dec.roads) {
  if (r.c > 4 || r.flags & RFLAG_BRIDGE) continue;
  const P = r.pts, K = r.w / 2 + (r.c <= 3 ? SIDE : CURB);
  for (let k = 0; k + 3 < P.length; k += 2) {
    const s = { ax: P[k], az: P[k + 1], bx: P[k + 2], bz: P[k + 3], K };
    put(grid, Math.min(s.ax, s.bx) - K, Math.min(s.az, s.bz) - K, Math.max(s.ax, s.bx) + K, Math.max(s.az, s.bz) + K, s);
  }
}
const near = (x, z, s) => {
  const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L));
  const px = s.ax + dx * t, pz = s.az + dz * t; return [Math.hypot(x - px, z - pz), px, pz, dx, dz];
};
const hidden = P => P.every((v, i) => v === P[i & 1]);
const area = P => { let a = 0; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) a += P[j * 2] * P[i * 2 + 1] - P[i * 2] * P[j * 2 + 1]; return a / 2; };
const cross = (ax, az, bx, bz, cx, cz, dx, dz) => {
  const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(d) < 1e-12) return false;
  const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d;
  return t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6;
};
const simple = P => {
  const n = P.length / 2; if (n > 80) return true;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const a = i, b = (i + 1) % n, c = j, d = (j + 1) % n;
    if (cross(P[a * 2], P[a * 2 + 1], P[b * 2], P[b * 2 + 1], P[c * 2], P[c * 2 + 1], P[d * 2], P[d * 2 + 1])) return false;
  }
  return true;
};
// 아키타입 GLB 인스턴스가 붙은 건물
const archB = new Set();
for (const c of chunks.values()) {
  const ip = path.join(INST, `${c.dec.tx}_${c.dec.tz}.bin`); if (!fs.existsSync(ip)) continue;
  const ib = fs.readFileSync(ip), n = ib.readUInt16LE(12);
  for (let k = 0; k < n; k++) archB.add(c.ck + '#' + ib.readUInt16LE(48 + k * 28 + 26));
}

const cwGrid = carriageIndex([...chunks.values()].map(c => c.dec.roads)), cGrid = new Map();
for (const c of chunks.values()) c.dec.buildings.forEach((b, bi) => {
  const P = b.pts; if (hidden(P)) return; let cx = 0, cz = 0; for (let k = 0; k < P.length; k += 2) { cx += P[k]; cz += P[k + 1]; }
  cx /= P.length / 2; cz /= P.length / 2; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let k = 0; k < P.length; k += 2) { x0 = Math.min(x0, P[k]); x1 = Math.max(x1, P[k]); z0 = Math.min(z0, P[k + 1]); z1 = Math.max(z1, P[k + 1]); }
  put(cGrid, x0, z0, x1, z1, { key: c.ck + '#' + bi, cx, cz, P });
});
const moved = [], skip = { straddle: 0, arch: 0, shape: 0 };
let maxCapped = 0;
for (const c of chunks.values()) c.dec.buildings.forEach((b, bi) => {
  const P = b.pts; if (hidden(P)) return;
  const segs = new Set(); for (let k = 0; k < P.length; k += 2) for (const s of grid.get(gk(Math.floor(P[k] / G), Math.floor(P[k + 1] / G))) || []) segs.add(s);
  if (!segs.size) return;
  const Q = P.slice(); let any = false;
  for (let k = 0; k < Q.length; k += 2) {
    let x = Q[k], z = Q[k + 1];
    for (let it = 0; it < 3; it++) {
      let hit = false;
      for (const s of segs) {
        const [d, px, pz, dx, dz] = near(x, z, s); if (d >= s.K - EPS) continue;
        let ux, uz; if (d > 1e-3) { ux = (x - px) / d; uz = (z - pz) / d; } else { const L = Math.hypot(dx, dz) || 1; ux = -dz / L; uz = dx / L; }
        x = px + ux * s.K; z = pz + uz * s.K; hit = true;
      }
      if (!hit) break;
    }
    x = Math.round(x * 10) / 10; z = Math.round(z * 10) / 10;
    if ([...segs].some(s => near(x, z, s)[0] < s.K - EPS)) { maxCapped++; continue; } // 모퉁이에서 세 번에 못 맞추면 그대로
    const m = Math.hypot(x - P[k], z - P[k + 1]);
    if (m > MAXM) { maxCapped++; continue; }
    if (m > EPS) { Q[k] = x; Q[k + 1] = z; any = true; }
  }
  if (!any) return;
  let cx = 0, cz = 0; for (let k = 0; k < P.length; k += 2) { cx += P[k]; cz += P[k + 1]; } cx /= P.length / 2; cz /= P.length / 2;
  if ([...segs].some(s => near(cx, cz, s)[0] < s.K)) { skip.straddle++; return; }
  let T = null;
  if (archB.has(c.ck + '#' + bi)) {
    // 3D 모형(아키타입 GLB) 건물은 모양을 바꾸지 않고 통째로 옮긴다: 가장 많이 밀린 꼭짓점만큼, 모자라면 한 번 더, 합쳐 3 m 까지
    let tx = 0, tz = 0, best = 0;
    for (let k = 0; k < Q.length; k += 2) { const m = Math.hypot(Q[k] - P[k], Q[k + 1] - P[k + 1]); if (m > best) { best = m; tx = Q[k] - P[k]; tz = Q[k + 1] - P[k + 1]; } }
    for (let it = 0; it < 2; it++) {
      let rx = 0, rz = 0, rm = 0;
      for (let k = 0; k < P.length; k += 2) for (const sg of segs) { const x = P[k] + tx, z = P[k + 1] + tz, [d, px, pz] = near(x, z, sg); if (d < sg.K - EPS && d > 1e-3 && sg.K - d > rm) { rm = sg.K - d; rx = (x - px) / d * rm; rz = (z - pz) / d * rm; } }
      if (!rm) break; tx += rx; tz += rz;
    }
    tx = Math.round(tx * 10) / 10; tz = Math.round(tz * 10) / 10;
    if (Math.hypot(tx, tz) > MAXM || (!tx && !tz)) { skip.arch++; return; }
    for (let k = 0; k < P.length; k += 2) { Q[k] = P[k] + tx; Q[k + 1] = P[k + 1] + tz; }
    if (P.some((v, k) => !(k & 1) && [...segs].some(sg => near(Q[k], Q[k + 1], sg)[0] < sg.K - EPS))) { skip.arch++; return; }
    T = [tx, tz];
  }
  const a0 = area(P), a1 = area(Q);
  if (!T && (Math.sign(a0) !== Math.sign(a1) || Math.abs(a1) < Math.abs(a0) * 0.6 || !simple(Q))) { skip.shape++; return; }
  if (!T && sliverReason(Q, b.h) && !sliverReason(P, b.h)) { skip.shape++; return; }
  // 차도 중심선(1.5 m 표본)이 새 모양을 꿰뚫으면 그대로
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let k = 0; k < Q.length; k += 2) { x0 = Math.min(x0, Q[k]); x1 = Math.max(x1, Q[k]); z0 = Math.min(z0, Q[k + 1]); z1 = Math.max(z1, Q[k + 1]); }
  const cl = new Set(); for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) for (const s of grid.get(gk(i, j)) || []) cl.add(s);
  for (const s of cl) { const L = Math.hypot(s.bx - s.ax, s.bz - s.az), n = Math.max(1, Math.ceil(L / 1.5)); for (let t = 0; t <= n; t++) if (pip(s.ax + (s.bx - s.ax) * t / n, s.az + (s.bz - s.az) * t / n, Q)) { skip.road = (skip.road || 0) + 1; return; } }
  const f = carriageFraction(cwGrid, Q); if (f && isOnCarriageway(f, b.h)) { skip.road = (skip.road || 0) + 1; return; }
  let qx = 0, qz = 0; for (let k = 0; k < Q.length; k += 2) { qx += Q[k]; qz += Q[k + 1]; } qx /= Q.length / 2; qz /= Q.length / 2;
  for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) for (const o of cGrid.get(gk(i, j)) || []) {
    if (o.key === c.ck + '#' + bi) continue;
    if (pip(o.cx, o.cz, Q) || pip(qx, qz, o.P)) { skip.overlap = (skip.overlap || 0) + 1; return; }
  }
  moved.push({ c, bi, P, Q, T });
});
// 둘 다 민 이웃끼리 겹치면(각자 원래 모양으로만 검사했으므로) 뒤의 것을 되돌린다
for (let again = true; again;) {
  again = false; const fin = new Map(moved.map(m => [m.c.ck + '#' + m.bi, m]));
  for (let i = moved.length - 1; i >= 0; i--) {
    const m = moved[i], Q = m.Q, key = m.c.ck + '#' + m.bi; let qx = 0, qz = 0, x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let k = 0; k < Q.length; k += 2) { qx += Q[k]; qz += Q[k + 1]; x0 = Math.min(x0, Q[k]); x1 = Math.max(x1, Q[k]); z0 = Math.min(z0, Q[k + 1]); z1 = Math.max(z1, Q[k + 1]); }
    qx /= Q.length / 2; qz /= Q.length / 2; let bad = false;
    for (let a = Math.floor(x0 / G); a <= Math.floor(x1 / G) && !bad; a++) for (let b = Math.floor(z0 / G); b <= Math.floor(z1 / G) && !bad; b++) for (const o of cGrid.get(gk(a, b)) || []) {
      const om = fin.get(o.key); if (!om || o.key === key) continue;
      let ox = 0, oz = 0; for (let k = 0; k < om.Q.length; k += 2) { ox += om.Q[k]; oz += om.Q[k + 1]; } ox /= om.Q.length / 2; oz /= om.Q.length / 2;
      if (pip(ox, oz, Q) || pip(qx, qz, om.Q)) { bad = true; break; }
    }
    if (bad) { moved.splice(i, 1); fin.delete(key); skip.overlap = (skip.overlap || 0) + 1; again = true; }
  }
}
console.log(`[setback] buildings moved back from roads: ${moved.length} (skipped: ${JSON.stringify(skip)}, vertices left (needed > ${MAXM} m): ${maxCapped})`);
if (CHECK) process.exit(moved.length ? 1 : 0);
if (!moved.length) process.exit(0);

// Keep the raised lots at their new centre before the next skyline pass.
const far = path.join(DIR, 'hlod.bin');
if (fs.existsSync(far)) {
  const raw = fs.readFileSync(far), blocks = decodeHLOD(Uint8Array.from(raw).buffer);
  const changes = moved.filter(({ c, bi }) => !man.hlod?.centres?.[c.ck + '#' + bi])
    .map(({ c, bi, Q }) => ({ from: c.dec.buildings[bi], to: Q }));
  if (moveSkyline(blocks, changes)) fs.writeFileSync(far, Buffer.from(encodeHLOD(blocks)));
}

// 1. 청크 꼭짓점 쓰기
const byCk = new Map(); for (const m of moved) (byCk.get(m.c.ck) || byCk.set(m.c.ck, []).get(m.c.ck)).push(m);
let archMoved = 0;
const archTxt = fs.existsSync(ARCH) ? fs.readFileSync(ARCH, 'utf8') : '', archMap = archTxt ? JSON.parse(archTxt) : null;
for (const [, list] of byCk) {
  const c = list[0].c, buf = c.buf, dv = new DataView(buf.buffer, buf.byteOffset, buf.length);
  const [ox, oz] = chunkOrigin(dv.getInt16(6, true), dv.getInt16(8, true)), want = new Map(list.map(m => [m.bi, m]));
  for (let i = 0, q = 20, bC = dv.getUint16(10, true); i < bC; i++) {
    const n = dv.getUint16(q + 4, true), m = want.get(i);
    if (m) for (let j = 0; j < n; j++) { const o = q + 6 + j * 4; dv.setInt16(o, Math.round((m.Q[j * 2] - ox) * QUANT), true); dv.setInt16(o + 2, Math.round((m.Q[j * 2 + 1] - oz) * QUANT), true); }
    q += 6 + n * 4;
  }
  fs.writeFileSync(path.join(DIR, c.meta.file), buf);
  const dg = createHash('sha256').update(buf).digest(), ip = path.join(INST, `${c.dec.tx}_${c.dec.tz}.bin`);
  if (fs.existsSync(ip)) {
    const ib = fs.readFileSync(ip); dg.copy(ib, 16, 0, 32);
    for (let k = 0, n = ib.readUInt16LE(12); k < n; k++) { const o = 48 + k * 28, m = want.get(ib.readUInt16LE(o + 26)); if (m?.T) { ib.writeFloatLE(ib.readFloatLE(o) + m.T[0], o); ib.writeFloatLE(ib.readFloatLE(o + 4) + m.T[1], o + 4); archMoved++; } }
    fs.writeFileSync(ip, ib);
  }
  if (archMap?.chunks[c.meta.file]) archMap.chunks[c.meta.file].chunkSha256 = dg.toString('hex');
}
if (archMap) fs.writeFileSync(ARCH, JSON.stringify(archMap, null, archTxt.startsWith('{\n') ? 2 : 0) + (archTxt.endsWith('\n') ? '\n' : ''));

// 2. 붙은 간판을 같은 변 같은 비율 자리로
const edgeAt = (x, z, P) => {
  let best = [Infinity];
  for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) {
    const ax = P[j * 2], az = P[j * 2 + 1], dx = P[i * 2] - ax, dz = P[i * 2 + 1] - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best[0]) best = [d, j, i, t];
  }
  return best;
};
const bGrid = new Map();
for (const c of chunks.values()) c.dec.buildings.forEach((b, bi) => {
  if (hidden(b.pts)) return; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let k = 0; k < b.pts.length; k += 2) { x0 = Math.min(x0, b.pts[k]); x1 = Math.max(x1, b.pts[k]); z0 = Math.min(z0, b.pts[k + 1]); z1 = Math.max(z1, b.pts[k + 1]); }
  put(bGrid, x0 - 13, z0 - 13, x1 + 13, z1 + 13, { P: b.pts, m: null, key: c.ck + '#' + bi });
});
// 간판이 캠퍼스나 랜드마크 배제 구역으로 들어가면 옮기지 않는다 (audit-conflicts 고아 간판 규칙)
const O = man.origin, lmEx = heroConflictExclusions(O, SEOUL_HERO_LANDMARKS), camp = [];
for (const z of man.zones || []) {
  let poly = z.poly;
  if ((!poly || poly.length < 6) && fs.existsSync(path.join(ROOT, 'public/zones', `${z.id}.json`))) {
    const doc = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/zones', `${z.id}.json`), 'utf8'));
    if (doc.origin && doc.poly?.length >= 6) {
      const [lon0, lat0] = doc.origin, sx = 111320 * Math.cos(lat0 * Math.PI / 180) / O.kx, sz = 111327.28 / O.kz, ox = (lon0 - O.lon) * O.kx, oz = -(lat0 - O.lat) * O.kz;
      poly = []; for (let i = 0; i < doc.poly.length; i += 2) poly.push(ox + doc.poly[i] * sx, oz + doc.poly[i + 1] * sz);
    }
  }
  if (poly?.length >= 6) camp.push(poly);
}
const keepOut = (x, z) => camp.some(P => pip(x, z, P)) || lmEx.some(l => inHeroLandmarkExclusion(l, x, z));
const mk = new Map(moved.map(m => [m.c.ck + '#' + m.bi, m]));
for (const cell of bGrid.values()) for (const r of cell) r.m = mk.get(r.key) || null;
let signsMoved = 0;
for (const c of chunks.values()) {
  if (!c.meta.sFile) continue;
  const sp = path.join(DIR, c.meta.sFile); if (!fs.existsSync(sp)) continue;
  const arr = JSON.parse(fs.readFileSync(sp, 'utf8')); let ch = false;
  for (const s of arr) {
    let best = [Infinity], br = null;
    for (const r of bGrid.get(gk(Math.floor(s[0] / G), Math.floor(s[1] / G))) || []) { const e = edgeAt(s[0], s[1], r.P); if (e[0] < best[0]) { best = e; br = r; } }
    if (!br?.m || best[0] > 12.5) continue;
    const [, j, i, t] = best, P = br.P, Q = br.m.Q;
    const ox = P[j * 2] + (P[i * 2] - P[j * 2]) * t, oz = P[j * 2 + 1] + (P[i * 2 + 1] - P[j * 2 + 1]) * t;
    const nx = Q[j * 2] + (Q[i * 2] - Q[j * 2]) * t, nz = Q[j * 2 + 1] + (Q[i * 2 + 1] - Q[j * 2 + 1]) * t;
    if (Math.hypot(nx - ox, nz - oz) < 0.05 || keepOut(s[0] + nx - ox, s[1] + nz - oz)) continue;
    s[0] = Math.round((s[0] + nx - ox) * 100) / 100; s[1] = Math.round((s[1] + nz - oz) * 100) / 100; ch = true; signsMoved++;
  }
  if (ch) fs.writeFileSync(sp, JSON.stringify(arr));
}
console.log(`[setback] 3D model buildings moved whole ${archMoved},`); console.log(`[setback] chunks changed ${byCk.size}, signs moved with their wall ${signsMoved}`);
