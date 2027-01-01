#!/usr/bin/env node
// [BLDG-D] 지방 바닷가 산책로 선(public/props/seafronts.json, public/props/promenades.js가 해변,강변 선과 같이 씀: 물 쪽 난간, 의자, 땅 쪽 가로등, 밤 빛 웅덩이). 추정 선, 실측 아님
// 입력: raw/osm/seafronts-korea.json(scripts/fetch-osm-seafronts.mjs, OSM ODbL 해안선 + 보행 길),
//   전국 길,건물 타일(scripts/lib/korea-cells.mjs cellOf), 해변 선(public/props/promenades.json beaches)
// 선: 영역 안 OSM 보행 길(긴 것부터)을 4 m마다 표본, 해안선에서 1.5 ~ 30 m인 표본만(바닷가 산책로), 물 쪽 = 가장 가까운 해안선 점 쪽(+1 = 진행 왼쪽)
//   생략: 이미 고른 표본 6 m 안(평행 길 중복), 해변 선(promenades.json beaches) 50 m 안, 선 자리나 난간(+2.6 m) 자리가 건물 안이거나 차도(등급 ≤ 5, 다리 제외) 1 m 안,
//     물 쪽이 바뀌는 곳에서 선을 끊음. 의자,가로등 하나하나의 건물,차도 생략은 런타임(promenades.js placeSteps)이 함
//   SEAWALLS(해운대 마린시티, OSM에 산책로 길이 없음): 해안선 + 땅 쪽 3.4 m를 선으로(땅 쪽 = 건물 많은 쪽)
//   이어진 표본 40 m 이상인 선만. 소품 자리,간격은 promenades.js 규칙 그대로
//   node scripts/bake-seafronts.mjs [--check]   (raw 없으면 건너뜀)
import fs from 'node:fs';
import path from 'node:path';
import { xz, cellOf, inPoly, segD } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/seafronts-korea.json'), OUT = path.join(ROOT, 'public/props/seafronts.json'), CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) { console.log('[seafronts] raw/osm/seafronts-korea.json 없음 (건너뜀)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8')), PROM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/props/promenades.json'), 'utf8'));
// 표본 줄의 실제 길이(꺾인 곳은 4 m보다 짧음)
const plen = R => R.slice(1).reduce((a, q, i) => a + Math.hypot(q.x - R[i].x, q.z - R[i].z), 0);
const r1 = v => Math.round(v * 10) / 10;
const STEP = 4, COAST = 30, DUP = 6, BEACH = 50, MINLEN = 40;
// [영역, id, 남, 서, 북, 동] 보행 길이 OSM에 없는 방파제 산책로(추정 상자)
const SEAWALLS = [['haeundae', 'marine-city', 35.1535, 129.1395, 35.1600, 129.1510]];
const beachPts = PROM.beaches.flatMap(b => b.paths.flatMap(p => { const o = []; for (let i = 0; i + 1 < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; }));
// 칸(500 m)별 건물,차도 기억
const cells = new Map(), cellAt = (x, z) => { const tx = Math.floor(x / 500), tz = Math.floor(z / 500), k = tx + ',' + tz; if (!cells.has(k)) cells.set(k, cellOf(tx, tz)); return cells.get(k); };
const blocked = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = cellAt(x + a * 40, z + b * 40); if (c.b.some(P => inPoly(x, z, P))) return true; for (const [hw, Q, rc, br] of c.r) if (rc <= 5 && !br) for (let i = 0; i + 3 < Q.length; i += 2) if (segD(x, z, Q[i], Q[i + 1], Q[i + 2], Q[i + 3]) < hw + 1) return true; } return false; };
const fronts = [], st = {};
for (const [id, s, w, n, e] of J.areas) {
  const inA = ([lo, la]) => lo >= w && lo <= e && la >= s && la <= n;
  // 해안선 조각(영역 안 꼭짓점이 있는 선 전체)
  const csegs = J.coast.filter(c => c.g.some(inA)).flatMap(c => { const P = c.g.map(p => xz(...p)); return P.slice(1).map((b, i) => [...P[i], ...b]); });
  // 가장 가까운 해안선 점 [거리, 그 점 x, z]
  const nearCoast = (x, z) => { let best = [Infinity, 0, 0]; for (const [ax, az, bx, bz] of csegs) { if (Math.max(ax, bx) < x - COAST || Math.min(ax, bx) > x + COAST || Math.max(az, bz) < z - COAST || Math.min(az, bz) > z + COAST) continue; const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), px = ax + t * dx, pz = az + t * dz, d = Math.hypot(x - px, z - pz); if (d < best[0]) best = [d, px, pz]; } return best; };
  // 보행 길, 긴 것부터(평행 길 중복은 먼저 고른 쪽만)
  const walks = J.walks.filter(q => q.g.some(inA)).map(q => q.g.map(p => xz(...p))).map(P => ({ P, len: P.slice(1).reduce((a, b, i) => a + Math.hypot(b[0] - P[i][0], b[1] - P[i][1]), 0) })).sort((a, b) => b.len - a.len || a.P[0][0] - b.P[0][0] || a.P[0][1] - b.P[0][1]);
  const kept = [], keptAt = (x, z) => kept.some(([a, b]) => Math.abs(a - x) < DUP && Math.abs(b - z) < DUP && Math.hypot(a - x, b - z) < DUP);
  const paths = [], water = [], sts = st[id] = { walkKm: 0, keptKm: 0, lines: 0 };
  for (const { P } of walks) {
    // 4 m 표본 [x, z, tx, tz]
    const S = []; let carry = 0;
    for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az); if (l < 0.01) continue; const tx = (bx - ax) / l, tz = (bz - az) / l; let t = carry; for (; t < l; t += STEP) S.push({ x: ax + tx * t, z: az + tz * t, tx, tz }); carry = t - l; }
    sts.walkKm += S.length * STEP / 1000;
    let run = [], side = 0;
    const flush = () => {
      if (plen(run) >= MINLEN) { paths.push(run.flatMap(q => [r1(q.x), r1(q.z)])); water.push(side); sts.keptKm += run.length * STEP / 1000; sts.lines++; for (const q of run) kept.push([q.x, q.z]); }
      run = []; side = 0;
    };
    for (const q of S) {
      const [d, cx, cz] = nearCoast(q.x, q.z);
      // 물 쪽: 해안선 점이 진행 왼쪽(−tz, tx)이면 +1
      const sd = (cx - q.x) * -q.tz + (cz - q.z) * q.tx > 0 ? 1 : -1, nx = -q.tz * sd, nz = q.tx * sd, at = k => [q.x + nx * k, q.z + nz * k];
      const ok = d >= 1.5 && d <= COAST && !keptAt(q.x, q.z) && !beachPts.some(([bx, bz]) => Math.hypot(bx - q.x, bz - q.z) < BEACH) && !blocked(q.x, q.z) && !blocked(...at(2.6));
      // 물 쪽이 바뀌면 끊고 이 표본은 건너뜀(끊긴 선 끝과 4 m 안 겹침 방지)
      if (ok && side && sd !== side) { flush(); continue; }
      if (ok) { run.push(q); side = sd; } else flush();
    }
    flush();
  }
  // 보행 길이 OSM에 없는 방파제 산책로(SEAWALLS 상자, 추정): 해안선 4 m 표본 + 땅 쪽 3.4 m를 선으로(난간이 해안선 안 0.8 m), 땅 쪽 = 60 m 안 건물 꼭짓점이 많은 쪽
  for (const [, sid, ss, sw, sn, se] of SEAWALLS.filter(q => q[0] === id)) {
    const inS = ([lo, la]) => lo >= sw && lo <= se && la >= ss && la <= sn;
    for (const c of J.coast) {
      const runs = []; let cur = [];
      for (const p of c.g) { if (inS(p)) cur.push(xz(...p)); else if (cur.length) { runs.push(cur); cur = []; } }
      if (cur.length) runs.push(cur);
      for (const P of runs) {
        const S = []; let carry = 0;
        for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az); if (l < 0.01) continue; const tx = (bx - ax) / l, tz = (bz - az) / l; let t = carry; for (; t < l; t += STEP) S.push({ x: ax + tx * t, z: az + tz * t, tx, tz }); carry = t - l; }
        if (S.length < 3) continue;
        let bl = 0, br = 0;
        for (const q of S) { const c0 = cellAt(q.x, q.z); for (const B of c0.b) for (let k = 0; k < B.length; k += 2) { const dx = B[k] - q.x, dz = B[k + 1] - q.z; if (dx * dx + dz * dz < 3600) { if (dx * -q.tz + dz * q.tx > 0) bl++; else br++; } } }
        const sd = bl >= br ? 1 : -1;
        let run = [];
        const flush = () => { if (plen(run) >= MINLEN) { paths.push(run.flatMap(q => [r1(q.x - q.tz * sd * 3.4), r1(q.z + q.tx * sd * 3.4)])); water.push(-sd); sts.keptKm += run.length * STEP / 1000; sts.lines++; sts[sid] = (sts[sid] || 0) + run.length * STEP; for (const q of run) kept.push([q.x - q.tz * sd * 3.4, q.z + q.tx * sd * 3.4]); } run = []; };
        for (const q of S) {
          const lx = q.x - q.tz * sd * 3.4, lz = q.z + q.tx * sd * 3.4;
          if (!keptAt(lx, lz) && !blocked(lx, lz) && !blocked(q.x - q.tz * sd * 0.8, q.z + q.tx * sd * 0.8)) run.push(q); else flush();
        }
        flush();
      }
    }
  }
  // id = 'sea-' + 영역(해변 선 id haeundae, gwangalli와 따로 셈)
  if (paths.length) fronts.push({ id: 'sea-' + id, paths, water });
}
const body = JSON.stringify({ version: 1, estimated: true, source: 'OSM walkways within 30 m of natural=coastline (ODbL) via raw/osm/seafronts-korea.json; promenade line = the walkway, water side = side of the nearest coastline; scripts/bake-seafronts.mjs', fronts }) + '\n';
if (CHECK) { if ((fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '') !== body) { console.error('[seafronts] --check: public/props/seafronts.json differs from the bake'); process.exit(1); } console.log('[seafronts] --check ok'); }
else fs.writeFileSync(OUT, body);
console.log(`[seafronts] ${JSON.stringify(st)} -> ${(body.length / 1024).toFixed(1)} KB`);
