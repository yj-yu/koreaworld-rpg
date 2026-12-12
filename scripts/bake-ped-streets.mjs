#!/usr/bin/env node
// 지방 도심 보행 거리 자리(public/props/ped-streets.js 자료 public/props/ped-streets-data.js): 대구 동성로, 부산 광복로, 광주 충장로, 대전 은행동 으능정이 거리
// 입력: raw/osm/ped-streets-korea.json(scripts/fetch-osm-ped-streets.mjs, OSM ODbL: 거리 이름 길 선), 전국 길,건물 타일(scripts/lib/korea-cells.mjs cellOf)
// 거리 선: OSM 거리 길(보행 pedestrian, 생활 living_street, 보도 footway, 길 path, 차도 secondary,tertiary; 면 area는 뺌)
//   타일 도로 토막(등급 3 ~ 6, 다리 아님; 등급 ≤ 2 큰 길은 거리 아님) 가운데가 OSM 선 5 m 안이고 방향 차이 25° 안이면 거리 토막(그 도로 반폭, 등급 = 워커가 그린 바닥 그대로 덮음)
//   OSM 선 중 거리 토막 6 m 밖인 곳(타일 도로 없음)은 OSM 선, 반폭 = min(양옆 건물 사이 거리 / 2 − 0.6, 4) (2 m 미만이면 없음), 등급 7(땅 위)
// 바닥 조각: 토막을 4 m 이하로 나눔. 생략: 가운데가 건물 안, 이미 놓인 조각 위(같은 방향), 다른 차도(거리 아님, 등급 ≤ 5) 중심선에서 그 반폭 + 0.5 m 안(교차로 아스팔트 그대로)
// 끝: 조각 끝에서 1.2 m 앞이 다른 거리 조각 위가 아니고, 12 m 안에 다른 차도(등급 ≤ 5)가 있는 곳(보행 거리 어귀)
// 출력 PED_STREETS = { p: [[x, z, yaw, len, hw, c, s(거리 번호), k(조각 순번)]], e: [[x, z, yaw(밖으로), hw, c, s]] }, yaw = atan2(ux, uz) (u = 진행 방향)
// 사용: node scripts/bake-ped-streets.mjs [--check]   (raw가 없으면 건너뜀)
import fs from 'node:fs';
import path from 'node:path';
import { xz, segD, cellOf, inPoly } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/ped-streets-korea.json'), OUT = path.join(ROOT, 'public/props/ped-streets-data.js'), CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) { console.log('[ped-streets] raw/osm/ped-streets-korea.json 없음 (건너뜀)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const KEEP = new Set(['pedestrian', 'living_street', 'footway', 'path', 'secondary', 'tertiary']);
const r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;
const P = [], E = [], st = {};
for (const [si, id] of J.ids.entries()) {
  const ways = J.streets[id].filter(w => KEEP.has(w.hw) && !w.area).map(w => w.g.map(p => xz(...p)));
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const W of ways) for (const [x, z] of W) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  // 도로 토막 [ax, az, bx, bz, hw, c], 건물
  const R = [], B = [];
  for (let tx = Math.floor((x0 - 60) / 500); tx <= Math.floor((x1 + 60) / 500); tx++) for (let tz = Math.floor((z0 - 60) / 500); tz <= Math.floor((z1 + 60) / 500); tz++) {
    const c = cellOf(tx, tz);
    for (const b of c.b) B.push(b);
    for (const [hw, Q, rc, br] of c.r) if (!br && rc <= 6) for (let i = 0; i + 3 < Q.length; i += 2) R.push([Q[i], Q[i + 1], Q[i + 2], Q[i + 3], hw, rc]);
  }
  const inB = (x, z) => B.some(b => inPoly(x, z, b));
  const osmD = (x, z, ux, uz) => { let best = Infinity; for (const W of ways) for (let i = 1; i < W.length; i++) { const [ax, az] = W[i - 1], [bx, bz] = W[i], l = Math.hypot(bx - ax, bz - az) || 1; if (Math.abs(ux * (bx - ax) / l + uz * (bz - az) / l) < Math.cos(25 * Math.PI / 180)) continue; best = Math.min(best, segD(x, z, ax, az, bx, bz)); } return best; };
  // 거리 토막
  const S = [], other = [];
  for (const r of R) {
    const [ax, az, bx, bz, hw, c] = r, l = Math.hypot(bx - ax, bz - az); if (l < 0.5) continue;
    const ux = (bx - ax) / l, uz = (bz - az) / l;
    if (c >= 3 && osmD((ax + bx) / 2, (az + bz) / 2, ux, uz) <= 5) S.push([ax, az, bx, bz, hw, c]); else if (c <= 5) other.push(r);
  }
  const onS = (x, z, pad) => S.some(([ax, az, bx, bz, hw]) => segD(x, z, ax, az, bx, bz) <= hw + pad);
  // OSM 선 중 타일 도로가 없는 곳
  for (const W of ways) for (let i = 1; i < W.length; i++) {
    const [ax, az] = W[i - 1], [bx, bz] = W[i], l = Math.hypot(bx - ax, bz - az); if (l < 0.5) continue;
    const ux = (bx - ax) / l, uz = (bz - az) / l, nx = -uz, nz = ux;
    let run = null;
    const flush = () => { if (run && run.l >= 3) S.push([run.ax, run.az, run.bx, run.bz, run.hw, 7]); run = null; };
    for (let s = 0; s <= l + 1e-6; s += 2) {
      const x = ax + ux * Math.min(s, l), z = az + uz * Math.min(s, l);
      if (onS(x, z, 6)) { flush(); continue; }
      const side = sd => { for (let d = 0.5; d <= 10; d += 0.25) if (inB(x + nx * d * sd, z + nz * d * sd)) return d; return 10; };
      const gap = side(1) + side(-1), hw = Math.min(gap / 2 - 0.6, 4);
      if (hw < 2) { flush(); continue; }
      if (!run) run = { ax: x, az: z, l: 0, hw };
      run.bx = x; run.bz = z; run.l = Math.hypot(x - run.ax, z - run.az); run.hw = Math.min(run.hw, hw);
    }
    flush();
  }
  // 조각
  const placed = [], cross = (x, z) => other.some(([ax, az, bx, bz, hw]) => segD(x, z, ax, az, bx, bz) <= hw + 0.5);
  const covered = (x, z, ux, uz, self) => placed.some(q => { if (q === self) return false; const dx = x - q.x, dz = z - q.z, a = dx * q.ux + dz * q.uz, b = -dx * q.uz + dz * q.ux; return Math.abs(a) <= q.len / 2 + 0.05 && Math.abs(b) <= q.hw && (ux === undefined || Math.abs(ux * q.ux + uz * q.uz) > 0.9); });
  S.sort((a, b) => Math.hypot(b[2] - b[0], b[3] - b[1]) - Math.hypot(a[2] - a[0], a[3] - a[1]));
  let k = 0;
  for (const [ax, az, bx, bz, hw, c] of S) {
    const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 4), ux = (bx - ax) / l, uz = (bz - az) / l;
    for (let i = 0; i < n; i++) {
      const x = ax + ux * l * (i + 0.5) / n, z = az + uz * l * (i + 0.5) / n;
      if (cross(x, z) || covered(x, z, ux, uz) || inB(x, z)) continue;
      placed.push({ x, z, ux, uz, len: l / n, hw, c, k: k++ });
    }
  }
  // 끝
  const ends = [];
  for (const q of placed) for (const sd of [1, -1]) {
    const ex = q.x + q.ux * sd * q.len / 2, ez = q.z + q.uz * sd * q.len / 2, fx = ex + q.ux * sd * 1.2, fz = ez + q.uz * sd * 1.2;
    if (covered(fx, fz, undefined, undefined, q)) continue;
    if (!other.some(([ax, az, bx, bz, hw]) => segD(fx, fz, ax, az, bx, bz) <= hw + 12)) continue;
    if (ends.some(e => Math.hypot(e[0] - ex, e[1] - ez) < 6)) continue;
    ends.push([r1(ex), r1(ez), r3(Math.atan2(q.ux * sd, q.uz * sd)), r1(q.hw), q.c, si]);
  }
  for (const q of placed) P.push([r1(q.x), r1(q.z), r3(Math.atan2(q.ux, q.uz)), r1(q.len), r1(q.hw), q.c, si, q.k]);
  E.push(...ends);
  st[id] = { pieces: placed.length, m: Math.round(placed.reduce((a, q) => a + q.len, 0)), ends: ends.length, ground: placed.filter(q => q.c === 7).length };
}
const body = `// scripts/bake-ped-streets.mjs 출력(손으로 고치지 않음). OSM(ODbL) 거리 선 + 전국 길,건물 타일, 자리만(이름 글 없음)\n// p: [x, z, yaw, len, hw, c, 거리 번호, 조각 순번], e(끝): [x, z, yaw(밖으로), hw, c, 거리 번호]\nexport const PED_STREETS = ${JSON.stringify({ p: P, e: E })};\n`;
if (CHECK) { const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''; if (cur !== body) { console.error('[ped-streets] --check: public/props/ped-streets-data.js differs from the bake'); process.exit(1); } console.log('[ped-streets] --check ok'); }
else fs.writeFileSync(OUT, body);
console.log(`[ped-streets] ${JSON.stringify(st)} -> ${P.length} pieces, ${E.length} ends (${(body.length / 1024).toFixed(1)} KB)`);
