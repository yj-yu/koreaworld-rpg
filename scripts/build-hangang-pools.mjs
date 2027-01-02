#!/usr/bin/env node
/**
 * build-hangang-pools.mjs, 한강공원 야외수영장(잠원, 여의도, 망원, 난지, 광나루, 잠실 등)을 강물 높이의 웅덩이가 아니라 공원 바닥 높이의 수영장으로 바꾼다.
 *   입력: data/hangang/overture-pools.json (scripts/fetch-hangang-pools.py, Overture base/water class swimming_pool, OSM ODbL).
 *   대상: 넓은 강물(뭍에서 40 m 넘는 물)에서 600 m 안이고, 바깥 고리(10~25 m) 땅 높이 중앙값이 20 m 이하인 면적 100 m2 이상 수영장.
 *     (지형 원본이 수영장 면을 물(cover 3)로 강물 높이까지 파 두어 10 m 깊이 구덩이로 보였다.)
 *   지형: 수영장 면에서 10 m 안 꼭짓점 중 물이거나 데크보다 0.3 m 넘게 낮은 것을 데크 높이(바깥 고리 중앙값)로 올리고 cover 6(포장)으로 칠한다.
 *     같은 규칙이라 다시 돌려도 결과가 같다(바깥 고리는 건드리지 않음). 할로 복사본도 같이 고친다.
 *   출력: public/data/hangang-pools.json [{ n, id, y: 데크 높이, p: [[x, z], ...] }] → public/hanriver/han-water.js 가 물면과 테두리를 그린다.
 *   수심,테두리 폭,물 색은 추정(estimated). 수영장 모양과 위치는 OSM 그대로.
 * 사용: node scripts/build-hangang-pools.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { createHash } from 'node:crypto';
import { decodeChunk, chunkOrigin, QUANT } from '../src/chunk-decode.js';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), OUT = path.join(ROOT, 'public/data/hangang-pools.json');
const CHECK = process.argv.includes('--check');
const CELL = 10, WIDE = 4, NEAR_WIDE = 60, MAX_DECK = 20, MIN_AREA = 100, EDIT_R = 10, RING0 = 10, RING1 = 25;
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')), O = man.origin;
const wx = lon => (lon - O.lon) * O.kx, wz = lat => (O.lat - lat) * O.kz;
const buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const tiles = fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f)).sort().map(f => ({ f, d: decodeTerrainTile(buf(path.join(DIR, f))), ch: 0 }));
let gx0 = Infinity, gz0 = Infinity, gx1 = -Infinity, gz1 = -Infinity;
for (const { d } of tiles) { gx0 = Math.min(gx0, d.x0); gz0 = Math.min(gz0, d.z0); gx1 = Math.max(gx1, d.x0 + (d.n - 1) * CELL); gz1 = Math.max(gz1, d.z0 + (d.n - 1) * CELL); }
const nx = Math.round((gx1 - gx0) / CELL) + 1, nz = Math.round((gz1 - gz0) / CELL) + 1, N = nx * nz;
const C = new Uint8Array(N).fill(255), H = new Float32Array(N);
for (const { d } of tiles) {
  const oi = Math.round((d.x0 - gx0) / CELL), oj = Math.round((d.z0 - gz0) / CELL);
  for (let j = 0; j < d.n; j++) for (let i = 0; i < d.n; i++) { const g = (oj + j) * nx + oi + i; if (C[g] === 255) { C[g] = d.cover[j * d.n + i]; H[g] = d.heights[j * d.n + i]; } }
}
function chamfer(seed) {
  const D = new Float32Array(N).fill(1e9);
  for (let g = 0; g < N; g++) if (seed(g)) D[g] = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const g = j * nx + i; let d = D[g];
    if (i > 0) d = Math.min(d, D[g - 1] + 1);
    if (j > 0) { d = Math.min(d, D[g - nx] + 1); if (i > 0) d = Math.min(d, D[g - nx - 1] + 4 / 3); if (i < nx - 1) d = Math.min(d, D[g - nx + 1] + 4 / 3); }
    D[g] = d;
  }
  for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
    const g = j * nx + i; let d = D[g];
    if (i < nx - 1) d = Math.min(d, D[g + 1] + 1);
    if (j < nz - 1) { d = Math.min(d, D[g + nx] + 1); if (i < nx - 1) d = Math.min(d, D[g + nx + 1] + 4 / 3); if (i > 0) d = Math.min(d, D[g + nx - 1] + 4 / 3); }
    D[g] = d;
  }
  return D;
}
const toLand = chamfer(g => C[g] !== 3 && C[g] !== 255);
const toWide = chamfer(g => C[g] === 3 && toLand[g] >= WIDE);

const pip = (x, z, p) => { let c = false; for (let i = 0, n = p.length, j = n - 1; i < n; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segD = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const dist = (x, z, p) => { if (pip(x, z, p)) return 0; let d = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) d = Math.min(d, segD(x, z, p[j], p[i])); return d; };
const area = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return Math.abs(a) / 2; };

const cent = p => [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length];
const chunks = new Map(), bldgs = (x, z) => {
  const out = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const k = (Math.floor(x / 500) + a) + '_' + (Math.floor(z / 500) + b);
    if (!chunks.has(k)) {
      const f = path.join(DIR, `c_${k}.bin`);
      chunks.set(k, fs.existsSync(f) ? decodeChunk(new Uint8Array(fs.readFileSync(f)).buffer).buildings.map((q, i) => {
        const r = []; for (let t = 0; t < q.pts.length; t += 2) r.push([q.pts[t], q.pts[t + 1]]);
        return Object.assign(r, { key: k, i, est: q.hEst, area: area(r) });
      }) : []);
    }
    out.push(...chunks.get(k));
  }
  return out;
};
// 수영장 면을 건물로 잘못 잡은 높이 추정 상자(Overture 건물 외곽 추정, hEst): 넓이 150 m2 이상이고 절반 넘게 수영장 안
const poolFrac = (b, polys) => {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, n = 0, k = 0;
  for (const [x, z] of b) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  for (let x = x0 + 1; x < x1; x += 2) for (let z = z0 + 1; z < z1; z += 2) if (pip(x, z, b)) { n++; if (polys.some(p => pip(x, z, p))) k++; }
  return n ? k / n : 0;
};
const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hangang/overture-pools.json'), 'utf8')).rows;
const pools = [], cands = [], edit = new Map(), ring10 = new Set(), st = {};
const inc = k => { st[k] = (st[k] || 0) + 1; };
for (const r of src) {
  const p = r.p.slice(0, -1).map(([lo, la]) => [+wx(lo).toFixed(2), +wz(la).toFixed(2)]);
  if (area(p) < MIN_AREA) { inc('small'); continue; }
  if (/실내/.test(r.n || '')) { inc('indoor'); continue; }
  if (src.some(o => o !== r && o.p.length > 2 && area(o.p.slice(0, -1).map(([lo, la]) => [wx(lo), wz(la)])) > area(p) && pip(...cent(p), o.p.slice(0, -1).map(([lo, la]) => [wx(lo), wz(la)])))) { inc('nested'); continue; }
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [x, z] of p) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  const i0 = Math.floor((x0 - RING1 - gx0) / CELL), i1 = Math.ceil((x1 + RING1 - gx0) / CELL), j0 = Math.floor((z0 - RING1 - gz0) / CELL), j1 = Math.ceil((z1 + RING1 - gz0) / CELL);
  if (i0 < 0 || j0 < 0 || i1 >= nx || j1 >= nz) { inc('outside'); continue; }
  const ring = [], near = [];
  let wide = 1e9;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const g = j * nx + i, x = gx0 + i * CELL, z = gz0 + j * CELL, d = dist(x, z, p);
    if (C[g] === 255) continue;
    wide = Math.min(wide, toWide[g]);
    if (d <= EDIT_R) near.push([g, d]);
    else if (d >= RING0 && d <= RING1 && C[g] !== 3) ring.push(H[g]);
  }
  if (wide * CELL > NEAR_WIDE * CELL) { inc('farFromHan'); continue; }
  if (ring.length < 6) { inc('noRing'); continue; }
  ring.sort((a, b) => a - b);
  const deck = Math.round(ring[Math.floor(ring.length * .3)] * 10) / 10; // 30 %: 둑,도로보다 공원 바닥 쪽
  if (deck > MAX_DECK) { inc('high'); continue; }
  cands.push({ r, p, deck, near, ring });
}
// 한 수영장 단지(서로 60 m 안)는 데크 하나: 고리 높이를 합쳐 30 % 값
const grp = cands.map((_, i) => i), root = i => grp[i] === i ? i : (grp[i] = root(grp[i]));
const gap = (a, b) => Math.min(...a.p.map(([x, z]) => dist(x, z, b.p)), ...b.p.map(([x, z]) => dist(x, z, a.p)));
for (let i = 0; i < cands.length; i++) for (let j = i + 1; j < cands.length; j++) if (gap(cands[i], cands[j]) < 60) grp[root(i)] = root(j);
for (let i = 0; i < cands.length; i++) {
  const all = cands.filter((_, j) => root(j) === root(i)).flatMap(c => c.ring).sort((a, b) => a - b);
  cands[i].deck = Math.round(all[Math.floor(all.length * .3)] * 10) / 10;
}
// 유령 상자를 뺀 건물 안에 중심이 있으면 실내 수영장으로 보고 뺀다
const allPolys = cands.map(c => c.p), ghosts = new Map(), pinKeys = new Set(), bs0 = (x, z) => bldgs(x, z);
for (const c of cands) {
  const [cx, cz] = cent(c.p), bs = bldgs(cx, cz).filter(b => b.area > 1);
  const gh = bs.filter(b => b.est && b.area >= 150 && b.some(([x, z]) => Math.abs(x - cx) < 200 && Math.abs(z - cz) < 200) && poolFrac(b, allPolys) >= .5);
  if (bs.some(b => !gh.includes(b) && pip(cx, cz, b))) { inc('indoor'); continue; }
  for (const b of gh) ghosts.set(b.key + ':' + b.i, b);
  for (const b of bs0(cx, cz)) if (b.area <= 1 && b.length && pip(b[0][0], b[0][1], c.p)) pinKeys.add(b.key); // 이미 숨긴 상자: 청크 SHA 고정값만 확인
  for (const [g, d] of c.near) if (d === 0 || C[g] === 3 || H[g] < c.deck - .3) { edit.set(g, c.deck); if (d > 0) ring10.add(g); } // 수영장 안은 데크 높이로, 둘레 10 m는 구덩이만 메움
  pools.push({ n: c.r.n || null, id: c.r.id, y: c.deck, p: c.p });
  inc('ok');
}
pools.sort((a, b) => a.id < b.id ? -1 : 1);
const surveyed = tiles.some(t => t.d.detailBytes);
// Detailed terrain overrides the 10 m DEM. Re-running the earlier
// coarse pass here used to discard HBM1, YDM1 and their shared rims.
if (surveyed) {
  const { fitPoolDecks } = await import('./lib/pool-decks.mjs');
  fitPoolDecks(tiles, pools, dist, name => fs.readFileSync(path.join(DIR, name)));
  edit.clear(); ring10.clear();
}
// 둘레 꼭짓점이 메우지 않는 물(실개천)과 맞닿으면 그대로 둔다: 그 둑은 smooth-stream-banks 몫(서로 덮어쓰지 않게)
for (const g of ring10) for (const o of [1, -1, nx, -nx, nx + 1, nx - 1, -nx + 1, -nx - 1]) if (C[g + o] === 3 && !edit.has(g + o)) { edit.delete(g); break; }
for (const [g, y] of edit) { H[g] = y; C[g] = 6; }
for (const t of tiles) {
  const { d } = t, oi = Math.round((d.x0 - gx0) / CELL), oj = Math.round((d.z0 - gz0) / CELL);
  for (let j = 0; j < d.n; j++) for (let i = 0; i < d.n; i++) {
    const g = (oj + j) * nx + oi + i, y = edit.get(g); if (y === undefined) continue;
    const q = j * d.n + i;
    if (d.cover[q] !== 6 || Math.abs(d.heights[q] - y) > .05) { d.cover[q] = 6; d.heights[q] = y; t.ch++; }
  }
}
const changed = tiles.filter(t => t.ch);
const json = JSON.stringify({ source: 'Overture Maps Foundation base/water swimming_pool, OpenStreetMap contributors (ODbL); estimated deck height, edge profile and water appearance', pools });
const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === json;
console.log(`[hangang-pools] ${JSON.stringify(st)}, surface ${surveyed ? "survey" : "DEM"}, tiles changed ${changed.length}, json ${same ? 'same' : 'changed'}`);
for (const p of pools) console.log(`[hangang-pools]   ${p.n || '(이름 없음)'} y ${p.y} 꼭짓점 ${p.p.length} at ${p.p[0].map(Math.round)}`);
// 유령 상자 숨기기: 꼭짓점을 중심 한 점으로 모은다(건물 순번,개수,청크 바이트 수 그대로, 워커는 넓이 0이라 그리지 않음; build-station-exits 와 같은 방식).
//   청크가 바뀌면 arch-inst 머리와 arch-map 색인의 청크 SHA를 맞춘다.
const INST = path.join(ROOT, 'public/data/arch-inst'), ARCH = path.join(ROOT, 'public/data/arch-map/index.json');
const archTxt = fs.existsSync(ARCH) ? fs.readFileSync(ARCH, 'utf8') : '', archMap = archTxt ? JSON.parse(archTxt) : null, byK = new Map();
for (const b of ghosts.values()) (byK.get(b.key) || byK.set(b.key, []).get(b.key)).push(b);
const dirtyChunks = [];
for (const [k, list] of [...byK].sort()) {
  const f = path.join(DIR, `c_${k}.bin`), cb = fs.readFileSync(f), dv = new DataView(cb.buffer, cb.byteOffset, cb.length), tx = dv.getInt16(6, true), tz = dv.getInt16(8, true), [ox, oz] = chunkOrigin(tx, tz);
  const want = new Map(list.map(b => [b.i, b])); let q = 20, ch = false;
  for (let i = 0, bC = dv.getUint16(10, true); i < bC; i++) {
    const n = dv.getUint16(q + 4, true), b = want.get(i);
    if (b) {
      const [cx, cz] = cent(b), qx = Math.round((cx - ox) * QUANT), qz = Math.round((cz - oz) * QUANT);
      for (let j = 0; j < n; j++) { const o = q + 6 + j * 4; if (dv.getInt16(o, true) !== qx || dv.getInt16(o + 2, true) !== qz) { dv.setInt16(o, qx, true); dv.setInt16(o + 2, qz, true); ch = true; } }
    }
    q += 6 + n * 4;
  }
  if (ch) dirtyChunks.push({ k, f, cb, tx, tz });
}
console.log(`[hangang-pools] fake boxes over pools hidden ${ghosts.size} (${[...ghosts.keys()].join(' ')}), chunks changed ${dirtyChunks.length}`);
// 고정값 확인: 숨긴 상자가 있는 청크의 SHA가 arch-inst 머리, arch-map 색인과 같은지(병합 뒤 어긋나면 맞춤)
let pinFix = 0;
for (const k of [...pinKeys].sort()) {
  if (dirtyChunks.some(d => d.k === k)) continue;
  const f = path.join(DIR, `c_${k}.bin`), cb = fs.readFileSync(f), dg = createHash('sha256').update(cb).digest(), dv = new DataView(cb.buffer, cb.byteOffset, cb.length);
  const inst = path.join(INST, `${dv.getInt16(6, true)}_${dv.getInt16(8, true)}.bin`), ib = fs.existsSync(inst) ? fs.readFileSync(inst) : null, am = archMap?.chunks[`c_${k}.bin`];
  if ((ib && !dg.equals(ib.subarray(16, 48))) || (am && am.chunkSha256 !== dg.toString('hex'))) { pinFix++; if (!CHECK) { if (ib) { dg.copy(ib, 16, 0, 32); fs.writeFileSync(inst, ib); } if (am) am.chunkSha256 = dg.toString('hex'); } }
}
if (pinFix) console.log(`[hangang-pools] chunk hash pins synced ${pinFix}`);
if (CHECK) process.exit(changed.length || !same || dirtyChunks.length || pinFix ? 1 : 0);
for (const { k, f, cb, tx, tz } of dirtyChunks) {
  fs.writeFileSync(f, cb);
  const dg = createHash('sha256').update(cb).digest(), inst = path.join(INST, `${tx}_${tz}.bin`);
  if (fs.existsSync(inst)) { const ib = fs.readFileSync(inst); dg.copy(ib, 16, 0, 32); fs.writeFileSync(inst, ib); }
  if (archMap?.chunks[`c_${k}.bin`]) archMap.chunks[`c_${k}.bin`].chunkSha256 = dg.toString('hex');
}
if (archMap && (dirtyChunks.length || pinFix)) fs.writeFileSync(ARCH, JSON.stringify(archMap, null, archTxt.startsWith('{\n') ? 2 : 0) + (archTxt.endsWith('\n') ? '\n' : ''));
for (const t of changed) fs.writeFileSync(path.join(DIR, t.f), t.fitted ?? Buffer.from(encodeTerrainTile(t.d)));
if (!same) fs.writeFileSync(OUT, json);
