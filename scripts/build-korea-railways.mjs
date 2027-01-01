#!/usr/bin/env node
/**
 * build-korea-railways.mjs, 서울 밖 전국 지상 철도 선로,전주,승강장을 16 km 타일 public/korea/rw_{gx}_{gz}.json으로 만든다.
 *   서울(청크가 있는 곳)은 build-railways.mjs가 맡고, 여기서는 뺀다. 타일 목록은 public/data/railways.json의 k(--write-index).
 *   입력: raw/overture/railways-korea.json (python3 scripts/fetch-overture-railways.py --korea, OSM via Overture, ODbL).
 *   뺌: 터널, 덮개, 지하 층, 폐선,버려진 선,공사 중, 모노레일,강삭,노면전차, 한국 밖(일본 규슈, 북한, 대략 경계선),
 *       지상 덩어리인데 점 30 % 넘게가 전국 도로 타일(public/korea/r_*.bin) 차도 안인 것(터널 표시 빠진 지하선으로 봄).
 *   높이: 서울 밖 지형은 브라우저가 만들므로 높이를 저장하지 않는다. 점마다 상태와 고가 여유 높이 c만:
 *         c = 지상과 이어지는 곳에서 3.5 % 기울기, 최대 7 m(추정). 런타임은 고가 = max(양 끝 교대 높이 직선, 땅 + c).
 *   조각: 지상 점에서만 자른다(고가 덩어리가 한 조각 안에 다 들어가게), 200 m 넘으면 다음 지상 점에서, 3 km 넘으면 그냥 자름.
 *   전주: OSM catenary_mast를 6 m 안 선로에(est 0), 실제가 30 m 안에 없으면 50 m마다 추정(est 1, 전철화 여부 모름, 추정).
 *   승강장: OSM railway=platform 다각형, 테두리 40 % 넘게 선로 4.5 m 안. 런타임 높이 = 가까운 선로 + 1.6 m.
 *   출력 타일: { t: [[cls, [x, z, s, dx, dz, ds, ...]]], m: [[x, z, yaw, est, 고가]], p: [[[x, z, ...], 삼각형, 선로 쪽 변, 지붕]] }
 *         x,z 0.1 m 정수 차이값, s = c(0.1 m) * 4 + 상태(0 지상, 1 고가, 2 차도 안 건널목).
 * 사용: node scripts/build-korea-railways.mjs [--check], 그다음 node scripts/bake-regional-platforms.mjs(승강장 자료가 없는 역의 추정 승강장을 다시 넣는다)
 */
import { restoreGates } from './rail-gates/replay.mjs';
import { proposedRail } from './lib/rail-proposal.mjs';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import earcut from '../src/earcut.js';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/overture/railways-korea.json'), DIR = path.join(ROOT, 'public/korea'), IDX = path.join(ROOT, 'public/data/railways.json');
if (!fs.existsSync(RAW)) { console.log('[korea-railways] raw/overture/railways-korea.json 없음, python3 scripts/fetch-overture-railways.py --korea 먼저 (건너뜀)'); process.exit(0); }
const CHECK = process.argv.includes('--check');
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const xz = (lo, la) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const st = {}, inc = (k, n = 1) => { st[k] = (st[k] || 0) + n; };
// 한국 밖: 규슈(경도 129.6 넘고 위도 34.9 아래), 북한(군사분계선 대략 꺾은선 북쪽)
const MDL = [[124, 37.62], [126.1, 37.72], [126.68, 37.95], [127.0, 38.0], [127.2, 38.28], [127.6, 38.32], [128.1, 38.33], [128.32, 38.62], [132, 38.62]];
const korea = (lo, la) => {
  if (lo > 129.6 && la < 34.9) return false;
  for (let i = 0; i + 1 < MDL.length; i++) if (lo >= MDL[i][0] && lo <= MDL[i + 1][0]) return la < MDL[i][1] + (MDL[i + 1][1] - MDL[i][1]) * (lo - MDL[i][0]) / (MDL[i + 1][0] - MDL[i][0]);
  return true;
};
const seoulChunk = new Set(fs.readdirSync(path.join(ROOT, 'public/chunks')).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).map(f => f.slice(2, -4)));
const inSeoul = (x, z) => seoulChunk.has(Math.floor(x / 500) + '_' + Math.floor(z / 500));

// 전국 도로 타일(16 km, 500 m 칸 32 x 32), korea-stream readRoadSlot과 같은 읽기
const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8')), rSet = new Set();
for (let i = 0; i < atlas.rTiles.length; i += 2) rSet.add(atlas.rTiles[i] + '_' + atlas.rTiles[i + 1]);
const rMac = new Map(), rGrid = new Map(), G = 20, gk = (x, z) => Math.floor(x / G) + ',' + Math.floor(z / G), slotDone = new Set();
const loadRoads = (tx, tz) => {
  const sk = tx + '_' + tz; if (slotDone.has(sk)) return; slotDone.add(sk);
  const mk = (tx >> 5) + '_' + (tz >> 5); if (!rSet.has(mk)) return;
  if (!rMac.has(mk)) { const f = path.join(DIR, `r_${mk}.bin`); rMac.set(mk, fs.existsSync(f) ? new Uint8Array(zlib.inflateRawSync(fs.readFileSync(f))) : null); }
  const u8 = rMac.get(mk); if (!u8) return;
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), sl = ((tz & 31) << 5) | (tx & 31), o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
  if (o1 <= o0 + 2) return;
  let o = o0; const ox = tx * 500 + 250, oz = tz * 500 + 250, nr = dv.getUint16(o, true); o += 2;
  for (let k = 0; k < nr; k++) {
    const c = u8[o++], flags = u8[o++], w = dv.getUint16(o, true) * .1, np = dv.getUint16(o + 2, true); o += 4;
    const P = []; for (let i = 0; i < np; i++, o += 4) P.push(ox + dv.getInt16(o, true) * .1, oz + dv.getInt16(o + 2, true) * .1);
    if (c > 5 || (flags & 1)) continue;
    for (let i = 0; i + 3 < P.length; i += 2) {
      const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3], e = [ax, az, bx, bz, w / 2];
      for (let gx = Math.floor((Math.min(ax, bx) - w) / G); gx <= Math.floor((Math.max(ax, bx) + w) / G); gx++)
        for (let gz = Math.floor((Math.min(az, bz) - w) / G); gz <= Math.floor((Math.max(az, bz) + w) / G); gz++) { const kk = gx + ',' + gz; (rGrid.get(kk) || rGrid.set(kk, []).get(kk)).push(e); }
    }
  }
};
const inRoad = (x, z) => { for (const e of rGrid.get(gk(x, z)) || []) if (segD(x, z, e[0], e[1], e[2], e[3]) < e[4]) return true; return false; };

const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const CLS = { standard_gauge: 0, subway: 1, light_rail: 2, unknown: 3, narrow_gauge: 0 };
const BAD = new Set(['is_tunnel', 'is_covered', 'is_disused', 'is_abandoned', 'is_under_construction', 'is_proposed']);
const inR = (f, bw) => !bw || (f >= bw[0] && f <= bw[1]);
const segs = [];
for (const r of J.rails) {
  if (proposedRail(r)) { inc('proposed'); continue; }
  const cls = CLS[r.cls]; if (cls === undefined) { inc('cls ' + r.cls); continue; }
  const P = r.pts.map(([lo, la]) => [...xz(lo, la), korea(lo, la)]);
  const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = cum[cum.length - 1]; if (L < 1) continue;
  const S = [];
  for (let i = 0; i < P.length; i++) {
    if (i) { const n = Math.ceil((cum[i] - cum[i - 1]) / 10); for (let k = 1; k < n; k++) { const f = k / n; S.push({ x: P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, z: P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f, d: cum[i - 1] + (cum[i] - cum[i - 1]) * f, kr: P[i - 1][2] && P[i][2] }); } }
    S.push({ x: P[i][0], z: P[i][1], d: cum[i], kr: P[i][2] });
  }
  for (const s of S) {
    const f = s.d / L; let bad = false, br = false;
    for (const [vals, bw] of r.fl) if (inR(f, bw)) { if (vals.some(v => BAD.has(v))) bad = true; if (vals.includes('is_bridge')) br = true; }
    for (const [v, bw] of r.lv) if (v < 0 && inR(f, bw)) bad = true;
    s.st = bad ? -1 : br ? 1 : 0;
    if (s.st < 0) { inc('flag'); continue; }
    if (!s.kr) { s.st = -1; inc('outsideKorea'); continue; }
    if (inSeoul(s.x, s.z)) { s.st = -1; inc('seoul'); continue; }
    const tx = Math.floor(s.x / 500), tz = Math.floor(s.z / 500);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) loadRoads(tx + a, tz + b);
  }
  segs.push({ cls, S });
}
const runs = S => { const o = []; let cur = null; for (let i = 0; i < S.length; i++) { if (S[i].st >= 0) { if (!cur) o.push(cur = [i, i]); cur[1] = i; } else cur = null; } return o; };
for (const sg of segs) for (const [a, b] of runs(sg.S)) {
  let n = 0, rd = 0; for (let i = a; i <= b; i++) if (sg.S[i].st === 0) { n++; if (inRoad(sg.S[i].x, sg.S[i].z)) { rd++; sg.S[i].road = 1; } }
  if (n >= 4 && rd > n * .3) { for (let i = a; i <= b; i++) sg.S[i].st = -1; inc('roadRun'); inc('roadRunPts', b - a + 1); }
}
// 고가 여유 높이 c: 지상 점에서 그물망 거리 * 3.5 %, 최대 7 m
const nodes = [], key = new Map();
for (const sg of segs) sg.S.forEach((s, i) => { if (s.st < 0) return; s.id = nodes.length; nodes.push(s); s.adj = []; if (i && sg.S[i - 1].st >= 0) { const p = sg.S[i - 1], d = Math.hypot(s.x - p.x, s.z - p.z); s.adj.push([p.id, d]); p.adj.push([s.id, d]); } });
for (const sg of segs) for (const s of [sg.S[0], sg.S[sg.S.length - 1]]) {
  if (s.st < 0) continue;
  const k = Math.round(s.x * 2) + ',' + Math.round(s.z * 2), o = key.get(k);
  if (o !== undefined && o !== s.id) { s.adj.push([o, 0]); nodes[o].adj.push([s.id, 0]); } else key.set(k, s.id);
}
const f = new Float64Array(nodes.length).fill(Infinity), heap = [];
const push = (v, i) => { heap.push([v, i]); let c = heap.length - 1; while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let c = 0; for (;;) { const a = c * 2 + 1, b = a + 1; let m = c; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m == c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return t; };
nodes.forEach((s, i) => { if (s.st === 0) { f[i] = 0; push(0, i); } });
while (heap.length) { const [v, i] = pop(); if (v > f[i]) continue; for (const [j, d] of nodes[i].adj) { const w = v + d * .035; if (w < f[j]) { f[j] = w; push(w, j); } } }
for (const s of nodes) s.c = s.st === 1 ? Math.min(7, f[s.id]) : 0;
// 조각: 지상 점에서 자름
const T = new Map(), tracks = [], tile = (x, z) => Math.floor(x / 16000) + '_' + Math.floor(z / 16000);
const ent = k => T.get(k) || T.set(k, { t: [], m: [], p: [] }).get(k);
const q = v => Math.round(v * 10);
for (const sg of segs) for (const [a, b] of runs(sg.S)) {
  if (sg.S[b].d - sg.S[a].d < 12) { inc('short'); continue; }
  for (let i = a; i < b;) {
    let j = i + 1;
    while (j < b && (sg.S[j].d - sg.S[i].d < 200 || sg.S[j].st === 1) && sg.S[j].d - sg.S[i].d < 3000) j++;
    const arr = [], pts = [];
    let px = 0, pz = 0, ps = 0;
    for (let k = i; k <= j; k++) {
      const s = sg.S[k], x = q(s.x), z = q(s.z), sv = Math.round(s.c * 10) * 4 + (s.st === 1 ? 1 : s.road ? 2 : 0);
      arr.push(x - px, z - pz, sv - ps); px = x; pz = z; ps = sv; pts.push(s);
    }
    ent(tile(sg.S[i].x, sg.S[i].z)).t.push([sg.cls, arr]); tracks.push(pts);
    i = j;
  }
}
// 전주
const tGrid = new Map(), tk = (x, z) => Math.floor(x / 10) + ',' + Math.floor(z / 10);
tracks.forEach((pts, ti) => { for (let k = 0; k + 1 < pts.length; k++) for (const s of [pts[k], pts[k + 1]]) { const kk = tk(s.x, s.z); (tGrid.get(kk) || tGrid.set(kk, []).get(kk)).push([ti, k]); } });
const nearTrack = (x, z, r, skip) => {
  let best = null, bd = r;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [ti, k] of tGrid.get((Math.floor(x / 10) + i) + ',' + (Math.floor(z / 10) + j)) || []) {
    if (ti === skip) continue;
    const a = tracks[ti][k], b = tracks[ti][k + 1], d = segD(x, z, a.x, a.z, b.x, b.z); if (d < bd) { bd = d; best = [ti, k, d]; }
  }
  return best;
};
const real = [];
const addMast = (x, z, yaw, est, br) => ent(tile(x, z)).m.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, Math.round(yaw * 1000) / 1000, est, br ? 1 : 0]);
for (const [lo, la] of J.masts) {
  const [x, z] = xz(lo, la), n = nearTrack(x, z, 6); if (!n) { inc('mastFar'); continue; }
  const [ti, k] = n, a = tracks[ti][k], b = tracks[ti][k + 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (L * L)));
  const cx = a.x + dx * t, cz = a.z + dz * t, ox = x - cx, oz = z - cz, od = Math.hypot(ox, oz);
  let mx = x, mz = z;
  if (od < 2.4) { const nx = od > .05 ? ox / od : dz / L, nz = od > .05 ? oz / od : -dx / L; mx = cx + nx * 2.6; mz = cz + nz * 2.6; }
  addMast(mx, mz, Math.atan2(cx - mx, cz - mz), 0, a.st === 1 || b.st === 1); real.push([mx, mz]); inc('mastReal');
}
const rG = new Map(); for (const [x, z] of real) { const kk = Math.floor(x / 30) + ',' + Math.floor(z / 30); (rG.get(kk) || rG.set(kk, []).get(kk)).push([x, z]); }
const nearReal = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b] of rG.get((Math.floor(x / 30) + i) + ',' + (Math.floor(z / 30) + j)) || []) if ((a - x) ** 2 + (b - z) ** 2 < 900) return true; return false; };
tracks.forEach((pts, ti) => {
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k], b = pts[k + 1], d0 = a.d - pts[0].d, d1 = b.d - pts[0].d;
    for (let m = Math.ceil((d0 - 25) / 50) * 50 + 25; m < d1; m += 50) {
      if (m < d0 || a.road || b.road) continue;
      const t = (m - d0) / (d1 - d0 || 1), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      if (nearReal(x, z)) { inc('mastSkipReal'); continue; }
      const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L;
      let side = 0;
      for (const sd of [1, -1]) if (!nearTrack(x + nx * sd * 3.6, z + nz * sd * 3.6, 3.4, ti)) { side = sd; break; }
      if (!side) { inc('mastSkipBoth'); continue; }
      const mx = x + nx * side * 2.6, mz = z + nz * side * 2.6, br = a.st === 1 || b.st === 1;
      if (!br && inRoad(mx, mz)) { inc('mastSkipRoad'); continue; }
      addMast(mx, mz, Math.atan2(x - mx, z - mz), 1, br); inc('mastEst');
    }
  }
});
// 승강장
for (const pl of J.platforms || []) {
  if (!pl.pts.every(([lo, la]) => korea(lo, la))) continue;
  const P = pl.pts.map(([lo, la]) => xz(lo, la)); if (P.length > 2 && P[0][0] == P[P.length - 1][0] && P[0][1] == P[P.length - 1][1]) P.pop();
  if (P.length < 3 || inSeoul(P[0][0], P[0][1])) continue;
  let A = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) A += P[j][0] * P[i][1] - P[i][0] * P[j][1];
  if (A < 0) P.reverse();
  if (Math.abs(A) / 2 < 20) { inc('platSmall'); continue; }
  let tot = 0, near = 0, elev = 0, cnt = 0; const edges = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = nearTrack((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 4.5);
    tot += L; if (n) { near += L; cnt++; const t = tracks[n[0]]; if (t[n[1]].st === 1 || t[n[1] + 1].st === 1) elev++; }
    edges.push(n && n[2] < 3.2 ? 1 : 0);
  }
  if (near < tot * .4) { inc('platNoTrack'); continue; }
  if (elev * 2 > cnt) { inc('platElev'); continue; }
  const tri = earcut(P.flat()); if (!tri.length) continue;
  let cx = 0, cz = 0; for (const p of P) { cx += p[0]; cz += p[1]; }
  ent(tile(cx / P.length, cz / P.length)).p.push([P.flat().map(v => Math.round(v * 10)), tri, edges.join(''), pl.covered ? 1 : 0]);
  inc('platform');
}
// Replay only reviewed matches after all original geometry has been generated.
restoreGates(T);
// 쓰기
const keys = [...T.keys()].sort(), want = new Map(keys.map(k => [`rw_${k}.json`, JSON.stringify(T.get(k))]));
let diff = 0, bytes = 0;
const old = fs.readdirSync(DIR).filter(f => /^rw_-?\d+_-?\d+\.json$/.test(f));
for (const f of old) if (!want.has(f)) { diff++; if (!CHECK) fs.unlinkSync(path.join(DIR, f)); }
for (const [f, s] of want) { bytes += s.length; const p = path.join(DIR, f); if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== s) { diff++; if (!CHECK) fs.writeFileSync(p, s); } }
const idx = JSON.parse(fs.readFileSync(IDX, 'utf8')), kArr = keys.flatMap(k => k.split('_').map(Number));
if (JSON.stringify(idx.k) !== JSON.stringify(kArr)) { diff++; if (!CHECK) { idx.k = kArr; fs.writeFileSync(IDX, JSON.stringify(idx)); } }
let len = 0; for (const p of tracks) len += p[p.length - 1].d - p[0].d;
console.log('[korea-railways]', JSON.stringify(st), `타일 ${keys.length}, 조각 ${tracks.length}, 길이 ${(len / 1000).toFixed(0)} km, ${(bytes / 1e6).toFixed(1)} MB`);
if (CHECK) { if (diff) { console.log(`[korea-railways] --check: 다른 파일 ${diff}`); process.exit(1); } console.log('[korea-railways] --check 같음'); }
