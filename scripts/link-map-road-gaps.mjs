// 끊긴 지도 도로선을 교통 그래프에서 잇는다: public/data/road-links.json ({ roads: mapRoads와 같은 [등급, 폭, x0, z0, ...] 줄, ow: 줄마다 일방 표시 })
// src/lazy-entry.js가 교통 관리자를 만들 때 manifest.mapRoads 뒤에 붙인다 (터널 차로 scripts/add-tunnel-map-roads.mjs와 같은 방식. manifest는 고치지 않는다).
// manifest.mapRoads(간선 c0~c2)는 그려진 청크 차도보다 군데군데 비어 있어, 교통 그래프의 28%(간선 5,300개, 220 km)가 다른 길과 이어지지 않는 조각이었다.
// 그 조각에 놓인 차는 수십 m를 달리고 길 끝에서 제자리 유턴을 되풀이했다. 여기서는 길 끝에서 같은 등급의 청크 차도(c <= 2)를 따라
// 바깥으로 걸어 다른 지도 도로선의 꼭짓점을 만나면 그 사이를 잇는 선을 만든다. 선의 모양은 그려진 청크 도로 중심선 그대로다(추정 아님).
// Usage: node scripts/link-map-road-gaps.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-decode.js';
import { RFLAG_ONEWAY } from '../src/chunk-format.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public/data/road-links.json');
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const roads = man.mapRoads;
// 교통 그래프(src/traffic buildRoadGraph nodeAt)는 7 m 안의 꼭짓점을 한 교차점으로 묶는다.
const JOIN = 7, MAX_WALK = 450, CG = 25, key = (i, j) => i * 100003 + j;
const cell = v => Math.floor(v / CG);
const push = (m, k, v) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };

// 지도 도로선 꼭짓점 격자
const vgrid = new Map();
roads.forEach((r, ri) => { if (r[0] <= 4) for (let i = 2; i + 1 < r.length; i += 2) push(vgrid, key(cell(r[i]), cell(r[i + 1])), [r[i], r[i + 1], ri, i]); });
const nearVertex = (x, z, maxD, skip) => {
  let hit = null, hd = maxD;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const v of vgrid.get(key(cell(x) + i, cell(z) + j)) || []) {
    if (skip(v)) continue;
    const d = Math.hypot(v[0] - x, v[1] - z);
    if (d < hd) { hd = d; hit = v; }
  }
  return hit;
};

// 지도 도로선 선분 격자: 걷다가 꼭짓점 없는 자리에서 다른 지도 도로선 위에 올라서면(그 선과 겹쳐 달리게 됨) 잇지 않는다.
const sgrid = new Map();
roads.forEach((r, ri) => { if (r[0] <= 4) for (let i = 2; i + 3 < r.length; i += 2) {
  for (let gi = cell(Math.min(r[i], r[i + 2])); gi <= cell(Math.max(r[i], r[i + 2])); gi++)
    for (let gj = cell(Math.min(r[i + 1], r[i + 3])); gj <= cell(Math.max(r[i + 1], r[i + 3])); gj++) push(sgrid, key(gi, gj), [r[i], r[i + 1], r[i + 2], r[i + 3], ri]);
} });
const alongRoad = (x, z, ux, uz, ri) => { for (const s of sgrid.get(key(cell(x), cell(z))) || []) { const dx = s[2] - s[0], dz = s[3] - s[1]; if (s[4] !== ri && Math.abs(dx * ux + dz * uz) > 0.9 * Math.hypot(dx, dz) && segD(x, z, s) < 3) return true; } return false; };
const onOtherRoad = (x, z, ri) => { for (const s of sgrid.get(key(cell(x), cell(z))) || []) if (s[4] >= 0 && s[4] !== ri && segD(x, z, s) < 3) return true; return false; };

// 청크 차도 선분 격자 (c <= 2: 지도 도로선과 같은 등급)
const cg = new Map();
for (const f of fs.readdirSync(path.join(ROOT, 'public/chunks')).sort()) {
  if (!/^c_-?\d+_-?\d+\.bin$/.test(f)) continue;
  const raw = fs.readFileSync(path.join(ROOT, 'public/chunks', f));
  for (const r of decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)).roads) {
    if (r.c > 2) continue;
    const ow = r.flags & RFLAG_ONEWAY ? 1 : 0;
    for (let i = 2; i + 1 < r.pts.length; i += 2) {
      const sg = [r.pts[i - 2], r.pts[i - 1], r.pts[i], r.pts[i + 1], ow, r.c, r.w];
      if (Math.hypot(sg[2] - sg[0], sg[3] - sg[1]) < 0.05) continue;
      for (let gi = cell(Math.min(sg[0], sg[2])); gi <= cell(Math.max(sg[0], sg[2])); gi++)
        for (let gj = cell(Math.min(sg[1], sg[3])); gj <= cell(Math.max(sg[1], sg[3])); gj++) push(cg, key(gi, gj), sg);
    }
  }
}
const segD = (x, z, s) => { const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2)); return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); };

// 길 끝 p에서 바깥 방향(q에서 p 쪽)으로 청크 차도를 따라 걷는다. 다른 지도 도로선의 꼭짓점(JOIN 안)을 만나면 그 사이 경로를 돌려준다.
function walk(p, q, ri) {
  let ud = [p[0] - q[0], p[1] - q[1]]; const l0 = Math.hypot(...ud) || 1; ud = [ud[0] / l0, ud[1] / l0];
  const pts = [], ws = []; let tip = p, L = 0, fwd = 0, rev = 0, two = 0;
  for (let k = 0; k < 160 && L < MAX_WALK; k++) {
    let best = null, bs = 0.5, bow = 0, bw = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const sg of cg.get(key(cell(tip[0]) + i, cell(tip[1]) + j)) || []) {
      if (segD(tip[0], tip[1], sg) > (k ? 2.5 : 6)) continue;
      for (const dir of [1, -1]) {
        const a = dir > 0 ? [sg[0], sg[1]] : [sg[2], sg[3]], b = dir > 0 ? [sg[2], sg[3]] : [sg[0], sg[1]];
        const vx = b[0] - a[0], vz = b[1] - a[1], vl = Math.hypot(vx, vz), ahead = (b[0] - tip[0]) * ud[0] + (b[1] - tip[1]) * ud[1];
        if ((vx * ud[0] + vz * ud[1]) / vl > 0.8 && ahead > bs) { bs = ahead; best = b; bow = sg[4] * dir; bw = sg[6]; }
      }
    }
    if (!best) return null;
    const d = Math.hypot(best[0] - tip[0], best[1] - tip[1]);
    ud = [(best[0] - tip[0]) / d, (best[1] - tip[1]) / d]; tip = best; L += d;
    if (bow > 0) fwd += d; else if (bow < 0) rev += d; else two += d;
    pts.push([tip[0], tip[1]]); ws.push(bw);
    const hit = nearVertex(tip[0], tip[1], JOIN + 1, v => v[2] === ri);
    if (hit) return { hit, pts, L, w: ws.sort((a, b) => a - b)[ws.length >> 1], ow: fwd >= L * 0.75 ? 1 : rev >= L * 0.75 ? 2 : 0 };
    if (onOtherRoad(tip[0], tip[1], ri)) { merged++; return null; }
  }
  return null;
}

const added = [], ow = [], seen = new Set();
let free = 0, noRoad = 0, merged = 0, lapped = 0;
roads.forEach((r, ri) => {
  if (r[0] > 2 || r.length < 6) return;
  for (const end of [0, 1]) {
    const i = end ? r.length - 2 : 2, j = end ? r.length - 4 : 4;
    const p = [r[i], r[i + 1]], q = [r[j], r[j + 1]];
    if (nearVertex(p[0], p[1], JOIN, v => v[2] === ri)) continue;
    free++;
    const w = walk(p, q, ri);
    if (!w) { noRoad++; continue; }
    const a = `${p[0]},${p[1]}`, b = `${w.hit[0]},${w.hit[1]}`, k = a < b ? a + '|' + b : b + '|' + a;
    if (seen.has(k)) continue;
    seen.add(k);
    // 지도 도로선과 같이 40 m마다 한 점, 정수 좌표. 굽은 곳은 청크 선의 꺾임을 따라 점을 더 남긴다.
    const line = [p[0], p[1]]; let lx = p[0], lz = p[1], hx = 0, hz = 0;
    for (let n = 0; n < w.pts.length - 1; n++) {
      const [x, z] = w.pts[n], [nx, nz] = w.pts[n + 1], d = Math.hypot(x - lx, z - lz);
      const tx = (nx - x) / (Math.hypot(nx - x, nz - z) || 1), tz = (nz - z) / (Math.hypot(nx - x, nz - z) || 1);
      const bend = d > 8 && (hx || hz) && hx * tx + hz * tz < 0.985;
      if (d >= 40 || bend) { line.push(Math.round(x), Math.round(z)); lx = x; lz = z; }
      hx = tx; hz = tz;
    }
    if (Math.hypot(w.hit[0] - line.at(-2), w.hit[1] - line.at(-1)) < 3 && line.length > 2) line.length -= 2;
    line.push(w.hit[0], w.hit[1]);
    if (line.length < 4 || Math.hypot(line.at(-2) - line[0], line.at(-1) - line[1]) < 1) continue;
    // 이미 있는 지도 도로선이나 먼저 이은 선과 20 m 넘게 겹쳐 달리는 선은 버린다(같은 차도에 차가 두 줄로 놓임).
    let lap = 0;
    for (let n = 2; n + 3 < line.length; n += 2) {
      const dx = line[n + 2] - line[n], dz = line[n + 3] - line[n + 1], l = Math.hypot(dx, dz);
      for (let t = 5; t < l - 5; t += 5) if (alongRoad(line[n] + dx * t / l, line[n + 1] + dz * t / l, dx / l, dz / l, ri)) lap += 5;
    }
    if (lap > 20) { lapped++; continue; }
    for (let n = 2; n + 3 < line.length; n += 2)
      for (let gi = cell(Math.min(line[n], line[n + 2])); gi <= cell(Math.max(line[n], line[n + 2])); gi++)
        for (let gj = cell(Math.min(line[n + 1], line[n + 3])); gj <= cell(Math.max(line[n + 1], line[n + 3])); gj++) push(sgrid, key(gi, gj), [line[n], line[n + 1], line[n + 2], line[n + 3], -1 - added.length]);
    const other = roads[w.hit[2]];
    // 폭은 걸어온 청크 차도 폭의 중간값(지도 도로선의 등급 기본 폭 14 m는 좁은 일방 연결로에서 차로를 너무 많이 잡는다).
    // 일방 표시는 걸어온 청크 차도의 일방 표시(길이의 75% 이상)를 따른다.
    added.push([Math.max(r[0], other[0]), Math.round(w.w * 10) / 10, ...line]);
    ow.push(w.ow);
  }
});
const km = added.reduce((s, r) => { for (let i = 4; i < r.length; i += 2) s += Math.hypot(r[i] - r[i - 2], r[i + 1] - r[i - 1]); return s; }, 0) / 1000;
console.log(`[road-links] ${free} loose map road ends, ${added.length} links along drawn carriageways (${km.toFixed(1)} km, ${ow.filter(Boolean).length} one-way), ${noRoad - merged} ends with no drawn road onward, ${merged} running onto another map road between its vertices, ${lapped} dropped for running along an existing line`);
const json = JSON.stringify({ roads: added, ow: ow.join('') });
if (process.argv.includes('--check')) {
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== json) { console.error('[road-links] public/data/road-links.json is stale: run node scripts/link-map-road-gaps.mjs'); process.exit(1); }
} else fs.writeFileSync(OUT, json);
