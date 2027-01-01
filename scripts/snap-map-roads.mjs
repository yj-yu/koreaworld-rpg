#!/usr/bin/env node
// manifest.mapRoads(간선 c0~c2, 교통 그래프,미니맵,청크 경계 보도 절단의 근거)를 실제 청크 도로선에 맞춘다.
// mapRoads는 빌드 때 40m마다 한 점만 남겨 굽은 길에서 현(弦)으로 질러가 그려진 차도에서 10m 넘게 벗어난 곳이 있었다
// (여의도 등, 차가 보도,공원 위를 달림). 청크 파일(public/chunks/c_*.bin)의 원래 도로선은 정밀하므로
// 5m마다 표본을 잡아 같은 방향의 가장 가까운 청크 간선(c<=3) 위로 옮기고, Douglas-Peucker(0.8m)로 다시 줄인다.
// 교차로 꼭짓점(다른 간선과 4m 칸을 공유)과 양 끝점은 그대로 두어 교통 그래프 연결이 바뀌지 않는다.
// Usage: node scripts/snap-map-roads.mjs [--check | --ow-only]   (--check: 감사만, 파일 안 씀. --ow-only: 선은 두고 mapOW만 씀)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-decode.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAN = path.join(ROOT, 'public/chunks/manifest.json');
const CHK = path.join(ROOT, 'public/chunks');
const CHECK = process.argv.includes('--check'), REPAIR = process.argv.includes('--repair-terminal');
const OW_ONLY = process.argv.includes('--ow-only') || REPAIR;
const RFLAG_BRIDGE = 1, RFLAG_ONEWAY = 2;

const man = JSON.parse(fs.readFileSync(MAN, 'utf8'));
const CELL = 25, grid = new Map(), segs = [];
const key = (gx, gz) => gx * 100003 + gz;
for (const f of fs.readdirSync(CHK)) {
  if (!/^c_-?\d+_-?\d+\.bin$/.test(f)) continue;
  const raw = fs.readFileSync(path.join(CHK, f));
  const dec = decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  for (const r of dec.roads) {
    if (r.c > 3) continue;
    const P = r.pts;
    for (let i = 0; i + 3 < P.length; i += 2) {
      const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.05) continue;
      const k = segs.push([ax, az, bx, bz, (bx - ax) / L, (bz - az) / L, r.c, r.flags & RFLAG_BRIDGE, r.flags & RFLAG_ONEWAY, r.w]) - 1;
      for (let gx = Math.floor(Math.min(ax, bx) / CELL); gx <= Math.floor(Math.max(ax, bx) / CELL); gx++)
        for (let gz = Math.floor(Math.min(az, bz) / CELL); gz <= Math.floor(Math.max(az, bz) / CELL); gz++) {
          let a = grid.get(key(gx, gz)); if (!a) grid.set(key(gx, gz), a = []); a.push(k);
        }
    }
  }
}

// (x,z)에서 방향 (dx,dz)와 나란한(|cos|>=0.9) 가장 가까운 청크 간선 위 점, maxD 안에 없으면 null
function snap(x, z, dx, dz, cls, maxD) {
  let best = null, bd = maxD;
  const g0x = Math.floor((x - maxD) / CELL), g1x = Math.floor((x + maxD) / CELL), g0z = Math.floor((z - maxD) / CELL), g1z = Math.floor((z + maxD) / CELL);
  const seen = new Set();
  for (let gx = g0x; gx <= g1x; gx++) for (let gz = g0z; gz <= g1z; gz++) {
    const a = grid.get(key(gx, gz));
    if (a) for (const k of a) {
      if (seen.has(k)) continue; seen.add(k);
      const [ax, az, bx, bz, ux, uz, c] = segs[k];
      if (Math.abs(c - cls) > 1 || Math.abs(ux * dx + uz * dz) < 0.9) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
      const px = ax + (bx - ax) * t, pz = az + (bz - az) * t, d = Math.hypot(px - x, pz - z);
      if (d < bd) { bd = d; best = [px, pz, d]; }
    }
  }
  return best;
}

function dp(pts, tol) {
  const n = pts.length / 2;
  if (n <= 2) return pts.slice();
  const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
  const st = [[0, n - 1]];
  while (st.length) {
    const [a, b] = st.pop();
    const ax = pts[a * 2], az = pts[a * 2 + 1], bx = pts[b * 2], bz = pts[b * 2 + 1], L = Math.hypot(bx - ax, bz - az) || 1;
    let md = -1, mi = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((pts[i * 2] - ax) * (bz - az) - (pts[i * 2 + 1] - az) * (bx - ax)) / L;
      if (d > md) { md = d; mi = i; }
    }
    if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[i * 2], pts[i * 2 + 1]);
  return out;
}

// 교차로 꼭짓점: 4m 칸을 두 간선 이상이 지나는 꼭짓점(교통 그래프 buildRoadGraph의 cellTouch와 같은 기준)
const k4 = (x, z) => key(Math.round(x / 4), Math.round(z / 4));
const touch = new Map();
for (const r of man.mapRoads) {
  if (r[0] > 4 || r.length < 6) continue;
  const s = new Set();
  for (let i = 2; i + 1 < r.length; i += 2) s.add(k4(r[i], r[i + 1]));
  for (const k of s) touch.set(k, (touch.get(k) || 0) + 1);
}

const STEP = 5, MAXD = 18;
const hist = { s: 0, d2: 0, d5: 0, d10: 0 }, after = { s: 0, d2: 0, d5: 0, d10: 0 };
const dev = (r, h) => {
  for (let i = 2; i + 3 < r.length; i += 2) {
    const ax = r[i], az = r[i + 1], bx = r[i + 2], bz = r[i + 3], L = Math.hypot(bx - ax, bz - az);
    if (L < 1) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let s = STEP / 2; s < L; s += STEP) {
      const m = snap(ax + ux * s, az + uz * s, ux, uz, r[0], 40);
      h.s++;
      const d = m ? m[2] : 40;
      if (d > 2) h.d2++; if (d > 5) h.d5++; if (d > 10) h.d10++;
    }
  }
};
// 꺾은선의 5m 표본이 같은 방향 청크 도로선에서 떨어진 평균 거리(없으면 20m)
const segDev = (P, cls) => {
  let sum = 0, n = 0;
  for (let i = 0; i + 3 < P.length; i += 2) {
    const ax = P[i], az = P[i + 1], L = Math.hypot(P[i + 2] - ax, P[i + 3] - az);
    if (L < 0.5) continue;
    const ux = (P[i + 2] - ax) / L, uz = (P[i + 3] - az) / L;
    for (let t = 2.5; t < L; t += STEP) { const m = snap(ax + ux * t, az + uz * t, ux, uz, cls, 20); sum += m ? m[2] : 20; n++; }
  }
  return n ? sum / n : 0;
};
let changed = 0, ptsBefore = 0, ptsAfter = 0, despiked = 0;
// 고속터미널 북서쪽. 지상 일방통행과 고가 양방향 도로가 같은
// 교차점에서 갈라진다. 최근접점만 찾으면 두 길 사이를 11 m 건너뛴다.
// 청크 경계를 넘어 같은 차급의 지상 일방로만 이어 원래 끝점까지 복구한다.
function groundLink(r) {
  if (r[2]!==2180 || r[3]!==7045 || r.at(-2)!==2085 || r.at(-1)!==6885) return;
  const path = r.slice(0,4);
  for (let i=0;i<40;i++) {
    const x=path.at(-2), z=path.at(-1);
    if (i && Math.hypot(x-r.at(-2), z-r.at(-1)) < 5) { path[path.length-2]=r.at(-2); path[path.length-1]=r.at(-1); return path; }
    const next = segs.filter(seg => {
      const [a, b, , , , , cls, bridge, ow] = seg;
      return cls === r[0] && !bridge && ow && Math.hypot(a-x,b-z) < .8;
    });
    if (next.length!==1) throw Error('ambiguous ground link '+x+','+z);
    const [, ,a,b]=next[0];
    path.push(Math.round(a),Math.round(b));
    // 청크 도로를 정밀도로지도에 맞춰 옮긴 뒤(realign-roads-to-hd)에는 끝 꼭짓점이 몇 m 옆이라 5 m 안이면 원래 끝점으로 닫는다.
    if (Math.hypot(path.at(-2)-r.at(-2), path.at(-1)-r.at(-1)) < 5) { path[path.length-2]=r.at(-2); path[path.length-1]=r.at(-1); return path; }
  }
  throw Error('incomplete ground link');
}
const out = man.mapRoads.map(r => {
  dev(r, hist);
  ptsBefore += (r.length - 2) / 2;
  if (r.length < 6) { ptsAfter += (r.length - 2) / 2; return r; }
  const res = [r[2], r[3]];
  let run = [r[2], r[3]];
  const flush = (ex, ez) => {
    // run: 고정점(앞) .. 고정점(ex,ez) 사이 원래 꼭짓점. 5m 표본을 옮긴 뒤 줄인다.
    run.push(ex, ez);
    const samp = [run[0], run[1]];
    for (let i = 0; i + 3 < run.length; i += 2) {
      const ax = run[i], az = run[i + 1], bx = run[i + 2], bz = run[i + 3], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.5) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L;
      for (let s = STEP; s < L - STEP * 0.5; s += STEP) {
        const x = ax + ux * s, z = az + uz * s, m = snap(x, z, ux, uz, r[0], MAXD);
        samp.push(m ? m[0] : x, m ? m[1] : z);
      }
      if (i + 4 < run.length) { const m = snap(bx, bz, ux, uz, r[0], MAXD); samp.push(m ? m[0] : bx, m ? m[1] : bz); }
    }
    samp.push(ex, ez);
    const d = dp(samp, 0.8);
    for (let i = 2; i < d.length; i += 2) res.push(Math.round(d[i]), Math.round(d[i + 1]));
    run = [ex, ez];
  };
  for (let i = 4; i + 1 < r.length; i += 2) {
    const x = r[i], z = r[i + 1];
    if (i + 2 >= r.length || (touch.get(k4(x, z)) || 0) >= 2) flush(x, z);
    else run.push(x, z);
  }
  // 지그재그 제거: 교차로가 아닌 꼭짓점에서 50도 넘게 꺾이고 한쪽 변이 25m보다 짧으면(옆 골목 선에 붙어 생긴 턱) 그 꼭짓점을 뺀다.
  for (let again = 1; again;) {
    again = 0;
    for (let i = 2; i + 3 < res.length; i += 2) {
      const ax = res[i - 2], az = res[i - 1], bx = res[i], bz = res[i + 1], cx = res[i + 2], cz = res[i + 3];
      if ((touch.get(k4(bx, bz)) || 0) >= 2) continue;
      const l1 = Math.hypot(bx - ax, bz - az), l2 = Math.hypot(cx - bx, cz - bz);
      if (l1 < 0.5 || l2 < 0.5) continue;
      const cos = ((bx - ax) * (cx - bx) + (bz - az) * (cz - bz)) / (l1 * l2);
      if (cos < 0.64 && Math.min(l1, l2) < 25 && segDev([ax, az, bx, bz, cx, cz], r[0]) > segDev([ax, az, cx, cz], r[0]) + 1) { res.splice(i, 2); despiked++; again = 1; break; }
    }
  }
  const nr = groundLink(r) ?? [r[0], r[1], ...res];
  ptsAfter += res.length / 2;
  if (nr.length !== r.length || nr.some((v, i) => v !== r[i])) changed++;
  return nr;
});
for (const r of out) dev(r, after);
// 일방 통행(OSM oneway): 5m 표본의 절반 넘게 3m 안에 나란한 청크 도로선이 있고, 그중 75% 넘게 같은 방향 일방이면 '1'(선 방향),
// 반대 방향 일방이면 '2', 아니면 '0'(양방향). 교통 그래프가 manifest.mapOW로 받아 분리 차로,일방로 방향을 정한다.
const owOf = (r, ri) => {
  if (r[0] > 4 || r.length < 6) return 0;
  let n = 0; const c = [0, 0, 0], ws = [];
  for (let i = 2; i + 3 < r.length; i += 2) {
    const ax = r[i], az = r[i + 1], L = Math.hypot(r[i + 2] - ax, r[i + 3] - az);
    if (L < 1) continue;
    const ux = (r[i + 2] - ax) / L, uz = (r[i + 3] - az) / L;
    for (let s = 2.5; s < L; s += STEP) {
      n++;
      const x = ax + ux * s, z = az + uz * s;
      let bd = 3, v = -1, w = 0;
      for (let gx = Math.floor((x - 3) / CELL); gx <= Math.floor((x + 3) / CELL); gx++) for (let gz = Math.floor((z - 3) / CELL); gz <= Math.floor((z + 3) / CELL); gz++) {
        for (const k of grid.get(key(gx, gz)) || []) {
          const [sx, sz, ex, ez, dx, dz, cl, , ow, cw] = segs[k], cs = dx * ux + dz * uz;
          if (Math.abs(cl - r[0]) > 1 || Math.abs(cs) < 0.9) continue;
          const t = Math.max(0, Math.min(1, ((x - sx) * (ex - sx) + (z - sz) * (ez - sz)) / ((ex - sx) ** 2 + (ez - sz) ** 2))), d = Math.hypot(sx + (ex - sx) * t - x, sz + (ez - sz) * t - z);
          if (d < bd) { bd = d; v = ow ? (cs > 0 ? 1 : 2) : 0; w = cw; }
        }
      }
      if (v >= 0) c[v]++, ws.push(w);
    }
  }
  const h = c[0] + c[1] + c[2], v = h < n * 0.5 ? 0 : c[1] >= h * 0.75 ? 1 : c[2] >= h * 0.75 ? 2 : 0;
  // 일방 선의 지도 폭이 맞춘 청크 도로 폭(중간값)의 1.4배를 넘으면(고가 램프 등) 청크 폭을 따로 적는다(manifest.mapW, 선 번호: 폭).
  ws.sort((p, q) => p - q);
  const mw = ws[ws.length >> 1];
  if (v && mw && r[1] > mw * 1.4) mapW[ri] = Math.round(mw * 10) / 10;
  return v;
};
// Repair the crossing alone without resampling the rest of the city.
if (REPAIR) man.mapRoads = man.mapRoads.map(r => groundLink(r) ?? r);
const mapW = {};
const mapOW = (OW_ONLY || CHECK ? man.mapRoads : out).map(owOf).join('');
console.log(`[snap-map-roads] oneway lines: ${mapOW.split('').filter(v => v !== '0').length} of ${out.length}, ${Object.keys(mapW).length} narrower than the map width`);
if (CHECK && man.mapOW !== mapOW) console.log('[snap-map-roads] mapOW differs from manifest');
const pct = (h, k) => (100 * h[k] / h.s).toFixed(2);
console.log(`[snap-map-roads] ${segs.length} chunk segments; mapRoads ${man.mapRoads.length} lines, ${changed} changed, points ${ptsBefore} -> ${ptsAfter}, ${despiked} zigzag vertices removed`);
console.log(`[snap-map-roads] 5 m samples off the drawn centreline: before >2m ${pct(hist, 'd2')}%, >5m ${pct(hist, 'd5')}%, >10m ${pct(hist, 'd10')}% | after >2m ${pct(after, 'd2')}%, >5m ${pct(after, 'd5')}%, >10m ${pct(after, 'd10')}%`);
if (!CHECK) {
  if (!OW_ONLY) man.mapRoads = out;
  man.mapOW = mapOW; man.mapW = mapW;
  fs.writeFileSync(MAN, JSON.stringify(man));
  console.log('[snap-map-roads] wrote', MAN);
}
