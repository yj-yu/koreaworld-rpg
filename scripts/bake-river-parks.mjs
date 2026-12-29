#!/usr/bin/env node
// 지방 강변 공원 길(public/props/river-parks.js 자료 public/props/river-parks.json): 울산 태화강, 대구 금호강, 광주 영산강, 대전 갑천
// 입력: raw/osm/river-parks-korea.json (scripts/fetch-osm-river-parks.mjs, OSM ODbL), public/korea/lc_*.bin(ESA WorldCover 2021, CC BY 4.0, 물 칸 13, 읽기만),
//       public/traffic-ext/bike-paths.json(bldg-b 둑 자전거길 = public/props/promenades.js 강 선, 읽기만)
// 길:
//   OSM: 자전거,보행 길 선분 중 가운데가 그 강 도시 상자 안, 강 중심선에서 10 ~ 220 m, 강과 나란함(방향 내적 ≥ 0.7), 양끝,가운데가 물 칸 아님,
//     둑 자전거길(산책로 소품 선) 6 m 밖인 선분이 이어진 40 m 이상 토막. 폭 = OSM width, 없으면 자전거 3 / 보행 2 m(추정). e = 0
//   추정(e = 1): 강 중심선 20 m마다 양쪽으로 물 칸이 끝나는 곳 + 20 m(땅), 도시 상자 안, OSM 길(남긴 것) 80 m 밖, 둑 자전거길 40 m 밖,
//     물가 + 8, 13, 20, 27 m가 모두 둔치 덮개(아래 BANK, 각 점 + 동서남북 20 m는 BANK 또는 물), 건물 12 m 밖인 점이 이어진
//     100 m 이상 토막(세 점 평균 두 번), 보행,자전거 같이 쓰는 길(k 2), 폭 3 m. 실측 아님
//   water = 강이 진행 방향 왼쪽이면 +1, 오른쪽이면 −1(선분마다 가까운 중심선 점 쪽 다수결)
// 운동 기구 자리,의자: OSM leisure=fitness_station, amenity=bench 점(도시 상자 안, 땅), 방향 = 가까운 길(없으면 강 중심선) 접선
// 출력: { version, estimated, source, rivers: [{ id, paths: [{ k(0 자전거 1 보행 2 같이), w, p(포장 1|0), e(추정 1|0), water, pts: [x, z, ...] }], fitness: [[x, z, yaw]], benches: [[x, z, yaw]] }] }
// 사용: node scripts/bake-river-parks.mjs [--check]   (raw가 없으면 건너뜀)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { xz, segD, cellOf } from './lib/korea-cells.mjs';
import { places } from './paint-pitch-ground.mjs';
import { inside } from './lib/grounds/shapes.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/river-parks-korea.json'), OUT = path.join(ROOT, 'public/props/river-parks.json');
const BIKE = path.join(ROOT, 'public/traffic-ext/bike-paths.json'), CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) { console.log('[river-parks] raw/osm/river-parks-korea.json 없음 (건너뜀)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
// 도시 상자(남, 서, 북, 동), scripts/fetch-osm-river-parks.mjs와 같음
const BOX = { taehwa: [35.45, 129.15, 35.62, 129.42], geumho: [35.8, 128.45, 35.97, 128.75], yeongsan: [35.05, 126.7, 35.26, 126.95], gapcheon: [36.28, 127.3, 36.45, 127.45] };
const inBox = (id, x, z) => { const [s, w, n, e] = BOX[id], [x0, z1] = xz(w, s), [x1, z0] = xz(e, n); return x > x0 && x < x1 && z > z0 && z < z1; };
// WorldCover 칸(scripts/bake-regional-promenades.mjs와 같은 읽기)
const tiles = new Map();
const tile = (gx, gz) => {
  const k = gx + '_' + gz;
  if (!tiles.has(k)) { const f = path.join(ROOT, `public/korea/lc_${k}.bin`); let t = null; if (fs.existsSync(f)) { const u8 = zlib.inflateRawSync(fs.readFileSync(f)); if (u8.readUInt32LE(0) === 0x434c4b53) t = { n: u8[4] | u8[5] << 8, cell: u8[6] | u8[7] << 8, u8 }; } tiles.set(k, t); }
  return tiles.get(k);
};
const T0 = (() => { for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).sort()) if (f.startsWith('lc_')) { const [gx, gz] = f.slice(3, -4).split('_').map(Number); const t = tile(gx, gz); if (t) return t; } })();
const SPAN = T0.n * T0.cell;
const cls = (x, z) => { const gx = Math.floor(x / SPAN), gz = Math.floor(z / SPAN), t = tile(gx, gz); if (!t) return 255; return t.u8[8 + Math.floor((z - gz * SPAN) / t.cell) * t.n + Math.floor((x - gx * SPAN) / t.cell)]; };
const WATER = 13, isW = (x, z) => cls(x, z) === WATER;
// Sentinel-2 운동장 흙바닥은 게임 지형에서 둔치보다 우선한다 (korea-stream.js의 SG_COV).
// 추정 경로만 검사한다. OSM에 기록된 길과 편의 시설은 그대로 둔다.
const grounds = new Map();
// 지도에 있는 운동장, 놀이터 윤곽도 지나지 않는다 (금호강 35.8917, 128.5127 야구장 외야를 가로지르던 추정 길)
const pitches = places().map(({ ring }) => ({ ring, x0: Math.min(...ring.map(p => p[0])), x1: Math.max(...ring.map(p => p[0])), z0: Math.min(...ring.map(p => p[1])), z1: Math.max(...ring.map(p => p[1])) }));
const onPitch = (x, z) => pitches.some(p => x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1 && inside(x, z, p.ring));
function crossesField(pts) {
  for (let i = 2; i < pts.length; i += 2) {
    const x = pts[i - 2], z = pts[i - 1], dx = pts[i] - x, dz = pts[i + 1] - z;
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 5));
    for (let j = 0; j <= n; j++) {
      if (onPitch(x + dx * j / n, z + dz * j / n)) return true;
      const u = Math.round((x + dx * j / n) / 10), v = Math.round((z + dz * j / n) / 10);
      const gx = Math.floor(u / 1600), gz = Math.floor(v / 1600), key = gx + '_' + gz;
      if (!grounds.has(key)) {
        const f = path.join(ROOT, `public/korea/sg_${key}.bin`);
        const tile = fs.existsSync(f) ? zlib.inflateRawSync(fs.readFileSync(f)) : null;
        if (tile && (tile.readUInt32LE(0) !== 0x47534b53 || tile.readUInt16LE(4) !== 1600)) throw Error('Invalid school ground tile ' + key);
        grounds.set(key, tile);
      }
      const tile = grounds.get(key);
      if (tile && tile[8 + (v - gz * 1600) * 1600 + u - gx * 1600] === 1) return true;
    }
  }
  return false;
}
// 둔치 덮개(WorldCover 칸 = 지형 cover 번호): 숲 1, 잔디 2, 캠퍼스 녹지 5, 7, 모래 8, 습지 10, 농경지 11(둔치 풀밭이 흔히 이 칸), 맨땅,자갈 12.
//   도시 지면 0, 운동장 4, 석재 6, 갯벌 9, 물 13은 아님(shots-1212-w 1: 태화강 하구 추정 길 192조각이 항만 쪽 cover 0 포장 위)
const BANK = new Set([1, 2, 5, 7, 8, 10, 11, 12]);
// 런타임 지형은 칸 경계를 13 m 흔들고 4 × 4 칸 다수결(src/korea-stream.js lcAt)이라 가운데는 둔치 덮개, 동서남북 20 m는 둔치 덮개 또는 물
const bankAt = (x, z) => BANK.has(cls(x, z)) && [[20, 0], [-20, 0], [0, 20], [0, -20]].every(([a, b]) => { const c = cls(x + a, z + b); return BANK.has(c) || c === WATER; });
// 건물 12 m 안 아님(런타임 지형은 건물 6 m 안 칸을 cover 0으로): 청크별 건물 bbox 캐시
const bbC = new Map();
const nearBldg = (x, z, r) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const tx = Math.floor(x / 500) + a, tz = Math.floor(z / 500) + b, k = tx + ',' + tz; if (!bbC.has(k)) bbC.set(k, cellOf(tx, tz).b.map(P => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } return [x0, z0, x1, z1]; })); for (const [x0, z0, x1, z1] of bbC.get(k)) if (x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r) return true; } return false; };
const r1 = v => Math.round(v * 10) / 10;
const st = {}, inc = (k, v = 1) => { st[k] = (st[k] || 0) + v; };
// 선분 격자(가까운 선 찾기)
const segGrid = (lines, G = 50) => {
  const m = new Map();
  for (const L of lines) for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i]; for (let gx = Math.floor(Math.min(ax, bx) / G); gx <= Math.floor(Math.max(ax, bx) / G); gx++) for (let gz = Math.floor(Math.min(az, bz) / G); gz <= Math.floor(Math.max(az, bz) / G); gz++) { const k = gx + ',' + gz; (m.get(k) || m.set(k, []).get(k)).push([ax, az, bx, bz]); } }
  // 반경 r 안 가장 가까운 선분 [거리, 선분]
  return (x, z, r) => { let best = [Infinity, null]; const g0 = Math.floor((x - r) / G), g1 = Math.floor((x + r) / G), h0 = Math.floor((z - r) / G), h1 = Math.floor((z + r) / G); for (let gx = g0; gx <= g1; gx++) for (let gz = h0; gz <= h1; gz++) for (const s of m.get(gx + ',' + gz) || []) { const d = segD(x, z, ...s); if (d < best[0]) best = [d, s]; } return best; };
};
const bike = JSON.parse(fs.readFileSync(BIKE, 'utf8')), pairs = p => { const o = []; for (let i = 0; i + 1 < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
const bikeNear = segGrid(bike.rivers.flatMap(r => r.paths.map(pairs)));
// 더글러스-포이커
const dp = (P, e) => { if (P.length < 3) return P; let im = 0, dm = 0; for (let i = 1; i < P.length - 1; i++) { const d = segD(P[i][0], P[i][1], P[0][0], P[0][1], P.at(-1)[0], P.at(-1)[1]); if (d > dm) { dm = d; im = i; } } return dm > e ? [...dp(P.slice(0, im + 1), e).slice(0, -1), ...dp(P.slice(im), e)] : [P[0], P.at(-1)]; };
const lenOf = P => { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
// 강이 왼쪽 +1 / 오른쪽 −1
const sideOf = (P, near) => { let w = 0; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], mx = (ax + bx) / 2, mz = (az + bz) / 2, [, s] = near(mx, mz, 400); if (!s) continue; const t = Math.max(0, Math.min(1, ((mx - s[0]) * (s[2] - s[0]) + (mz - s[1]) * (s[3] - s[1])) / ((s[2] - s[0]) ** 2 + (s[3] - s[1]) ** 2 || 1))), qx = s[0] + (s[2] - s[0]) * t - mx, qz = s[1] + (s[3] - s[1]) * t - mz; w += Math.sign((bx - ax) * qz - (bz - az) * qx); } return w >= 0 ? 1 : -1; };
const rivers = [];
for (const id of J.ids) {
  const C = (J.rivers[id] || []).map(l => l.map(p => xz(...p)));
  const cen = segGrid(C);
  const paths = [], kept = [];
  for (const p of J.paths) {
    const P = p.g.map(q => xz(...q));
    let run = [];
    const flush = () => {
      if (run.length > 1 && lenOf(run) >= 40) {
        const S = dp(run, 0.5), w = p.w || (p.kind === 0 ? 3 : 2);
        paths.push({ k: p.kind, w: r1(w), p: p.paved, e: 0, water: sideOf(S, cen), pts: S.flatMap(([x, z]) => [r1(x), r1(z)]) }); kept.push(S); inc(id + 'Osm'); inc(id + 'OsmM', Math.round(lenOf(S)));
      }
      run = [];
    };
    for (let i = 1; i < P.length; i++) {
      const [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      let ok = l > 0.2 && inBox(id, mx, mz);
      if (ok) {
        const [d, s] = cen(mx, mz, 230);
        ok = !!s && d >= 10 && d <= 220;
        if (ok) { const sl = Math.hypot(s[2] - s[0], s[3] - s[1]) || 1; ok = Math.abs(((bx - ax) * (s[2] - s[0]) + (bz - az) * (s[3] - s[1])) / (l * sl)) >= 0.7; }
        ok = ok && !isW(ax, az) && !isW(bx, bz) && !isW(mx, mz) && bikeNear(mx, mz, 6)[0] > 6;
      }
      if (ok) { if (!run.length) run.push(P[i - 1]); run.push(P[i]); } else flush();
    }
    flush();
  }
  // 추정 길: 중심선 20 m마다 양쪽, 물 칸 끝 + EO m(런타임 지형은 강을 칸 하나쯤 넓혀 그려 15 m면 몇 조각이 물 위였음)
  const EO = 20;
  const keptNear = segGrid(kept);
  for (const L of C) for (const sd of [1, -1]) {
    let run = [];
    const flush = () => {
      if (run.length > 2 && lenOf(run) >= 100) {
        let S = run;
        for (let pass = 0; pass < 2; pass++) S = S.map((q, i) => i === 0 || i === S.length - 1 ? q : [(S[i - 1][0] + q[0] + S[i + 1][0]) / 3, (S[i - 1][1] + q[1] + S[i + 1][1]) / 3]);
        S = dp(S, 0.5);
        const pts = S.flatMap(([x, z]) => [r1(x), r1(z)]);
        if (!crossesField(pts)) {
          paths.push({ k: 2, w: 3, p: 1, e: 1, water: sideOf(S, cen), pts });
          inc(id + 'Est'); inc(id + 'EstM', Math.round(lenOf(S)));
        }
      }
      run = [];
    };
    const cum = [0]; for (let i = 1; i < L.length; i++) cum.push(cum[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    for (let s = 0, j = 1; s <= cum.at(-1); s += 20) {
      while (j < L.length - 1 && cum[j] < s) j++;
      const a = L[j - 1], b = L[j], l = cum[j] - cum[j - 1] || 1, t = (s - cum[j - 1]) / l, cx = a[0] + (b[0] - a[0]) * t, cz = a[1] + (b[1] - a[1]) * t, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, nx = -uz * sd, nz = ux * sd;
      let e = -1;
      for (let d = 0; d <= 500; d += 5) if (!isW(cx + nx * d, cz + nz * d)) { e = d; break; }
      const q = e < 0 ? null : [cx + nx * (e + EO), cz + nz * (e + EO)];
      // 물가 쪽 의자 자리부터 길,가로등,운동 기구 마당(땅 쪽 끝 e + 27 m)까지 모두 둔치 덮개, 건물 12 m 밖
      const ok = q && inBox(id, ...q) && !isW(...q) && !isW(cx + nx * (e + EO + 10), cz + nz * (e + EO + 10)) && keptNear(...q, 80)[0] > 80 && bikeNear(...q, 40)[0] > 40
        && [EO - 12, EO - 7, EO, EO + 7].every(t => bankAt(cx + nx * (e + t), cz + nz * (e + t))) && !nearBldg(...q, 12);
      if (ok) { if (run.length && Math.hypot(q[0] - run.at(-1)[0], q[1] - run.at(-1)[1]) > 45) flush(); run.push(q); } else flush();
    }
    flush();
  }
  const pathNear = segGrid(paths.map(p => pairs(p.pts)));
  const yawAt = (x, z) => { let [, s] = pathNear(x, z, 60); if (!s) [, s] = cen(x, z, 400); return s ? Math.round(Math.atan2(-(s[3] - s[1]), s[2] - s[0]) * 1000) / 1000 : 0; };
  const pts = list => list.map(p => xz(...p)).filter(([x, z]) => inBox(id, x, z) && !isW(x, z)).map(([x, z]) => [r1(x), r1(z), yawAt(x, z)]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const fitness = pts(J.fitness), benches = pts(J.benches);
  inc(id + 'Fit', fitness.length); inc(id + 'Bench', benches.length);
  rivers.push({ id, paths, fitness, benches });
}
const out = JSON.stringify({ version: 1, estimated: true, source: 'scripts/bake-river-parks.mjs: riverside cycle and foot paths from OpenStreetMap (ODbL) where mapped, otherwise estimated 20 m past the ESA WorldCover 2021 water edge (CC BY 4.0) where the bank is green or bare (not urban ground) and no building is within 12 m; benches, lamp posts and exercise areas along them are procedural estimates except the few OSM benches and fitness stations', rivers });
if (CHECK) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === out; console.log(`[river-parks] --check ${same ? 'same' : 'DIFFERENT'}`); process.exit(same ? 0 : 1); }
fs.writeFileSync(OUT, out);
console.log(`[river-parks] ${out.length} B ${JSON.stringify(st)}`);
