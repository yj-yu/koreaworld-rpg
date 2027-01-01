#!/usr/bin/env node
// 터널이 땅 위로 드러나지 않게: road-structures.bin의 산악 터널(type 2) 노면 높이를
// 지형 아래로 내린다. 원래 높이는 두 입구 사이를 곧게 이은 값이라, 긴 터널(신림 강남순환로 4.3 km 등)이
// 낮은 골짜기 밑을 지날 때 터널 바깥 덮개(콘크리트 상자, road-structs.js tube)가 건물과 도로 위로 솟아
// 흰 판과 입구 벽처럼 보였다(2026-12-12 제보, 신림동).
// 규칙: 경로를 4 m마다 보고, 덮개 꼭대기(노면 + 천장 + 0.6 m)가 덮개 폭 안 가장 낮은 땅보다 MARGIN m 아래가
// 되도록 노면 상한을 둔다. 상한은 기울기 G로 퍼뜨려(콘) 노면이 급하게 꺾이지 않게 하고, 입구에서는 원래 높이에서
// 기울기 G로만 내려간다(입구 쪽 상한이 더 낮으면 입구 상자는 그대로 둔다). 원래보다 올리지는 않는다.
// 바뀐 꼭짓점만 원래 경로 위에 끼워 넣고(0.25 m 허용 단순화), 항목 순서와 이름 부록은 그대로 둔다.
// 평지 입구: 입구에서 덮개가 땅에 묻히는 곳까지 OPEN_MIN m 넘게 드러나면(신림 강남순환로, 신월여의 등) 그 구간을
// 열린 진입로(type 3: 지형 구멍, 노면, 옹벽, 땅 위 1 m 방호벽)로 덧붙인다. 진입로 땅쪽 끝은 터널 끝점과 같은 자리라
// road-structs.js와 tunnels.js가 그 끝의 입구벽을 진입로 안쪽 끝으로 옮긴다. 땅 위에 콘크리트 상자와 입구벽이 서서
// 차로를 막던 것이 없어진다. 원칙적으로 터널 양 끝은 보존한다. 예외인 우면산 북단은
// 아래 정밀 링크 끝점을 쓰며, tunnel-roads.json의 기존 차량 통행 터널에는 포함되지 않는다.
//   node scripts/fix-tunnel-cover.mjs [--check]   (--check: 바꿀 것이 있으면 실패)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { decodeChunk, RFLAG_BRIDGE } from '../src/chunk-format.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CH = path.join(ROOT, 'public/chunks'), F = path.join(ROOT, 'public/data/road-structures.bin');
const CHECK = process.argv.includes('--check');
const G = .07, MARGIN = .8, STEP = 4, TOL = .25, OPEN_MIN = 20, BURY = .3;
// 지하차도(type 4)는 역사 밑 등 짧고 입구 깊이가 정해진 것이라(add-station-underpasses) 건드리지 않는다
const CEIL = { 2: 6.1 + .6 }, WID = { 2: 1.2 + 1 };
const tiles = new Map();
const tileOf = (tx, tz) => {
  const k = tx + ',' + tz;
  if (!tiles.has(k)) {
    const f = path.join(CH, `height_${tx}_${tz}.bin`);
    if (!fs.existsSync(f)) tiles.set(k, null);
    else { const b = fs.readFileSync(f), cell = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14); tiles.set(k, { b, cell, n, x0: tx * 1000 - halo * cell, z0: tz * 1000 - halo * cell }); }
  }
  return tiles.get(k);
};
const H = (x, z) => {
  const t = tileOf(Math.floor(x / 1000), Math.floor(z / 1000));
  if (!t) return NaN;
  const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), a = fx - i, c = fz - j;
  const g = (i, j) => t.b.readInt16LE(16 + (j * t.n + i) * 2) / 10;
  return g(i, j) * (1 - a) * (1 - c) + g(i + 1, j) * a * (1 - c) + g(i, j + 1) * (1 - a) * c + g(i + 1, j + 1) * a * c;
};
// 땅 위 차도(c <= 4, 다리 아님): 열린 진입로가 가로지르는 길을 끊지 않게 그 길 앞에서 진입로를 멈춘다
const croads = new Map();
const roadsOf = (tx, tz) => {
  const k = tx + ',' + tz;
  if (!croads.has(k)) { const f = path.join(CH, `c_${tx}_${tz}.bin`); let r = []; if (fs.existsSync(f)) { const b = fs.readFileSync(f); r = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).roads.filter(q => q.c <= 4 && !(q.flags & RFLAG_BRIDGE)); } croads.set(k, r); }
  return croads.get(k);
};
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const crosses = (x, z, ux, uz) => {
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const r of roadsOf(Math.floor(x / 500) + a, Math.floor(z / 500) + b)) {
    const p = r.pts;
    for (let k = 2; k < p.length; k += 2) {
      if (segD(x, z, p[k - 2], p[k - 1], p[k], p[k + 1]) > r.w / 2 + 1) continue;
      const vx = p[k] - p[k - 2], vz = p[k + 1] - p[k - 1], vl = Math.hypot(vx, vz) || 1;
      if (Math.abs((vx * ux + vz * uz) / vl) < .7) return true;
    }
  }
  return false;
};
const buf = fs.readFileSync(F), dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
const items = [];
let o = 8;
for (let k = 0, n = dv.getUint32(4, true); k < n; k++) {
  const t = dv.getUint8(o), wb = dv.getUint8(o + 1), m = dv.getUint16(o + 2, true), P = [];
  o += 4;
  for (let i = 0; i < m; i++, o += 10) P.push([dv.getInt32(o, true), dv.getInt32(o + 4, true), dv.getInt16(o + 8, true)]);
  items.push({ t, wb, P });
}
// 전에 덧붙인 진입로(땅쪽 끝이 터널 끝점과 같은 type 3)는 빼고 다시 만든다. 이름 부록 번호는 옮겨 적는다
let tail = buf.subarray(o), rampAt = -1;
{
  const ends = new Set(items.filter(it => it.t == 2).flatMap(it => [it.P[0], it.P.at(-1)].map(p => p[0] + ',' + p[1])));
  const drop = items.map(it => it.t == 3 && ends.has(it.P.at(-1)[0] + ',' + it.P.at(-1)[1])), map = [];
  let j = 0; for (let k = 0; k < items.length; k++) { if (drop[k] && rampAt < 0) rampAt = j; map.push(drop[k] ? -1 : j++); }
  if (drop.some(Boolean)) {
    const nt = Buffer.from(tail);
    for (let q = 0, nn = nt.readUInt16LE(0), p = 2; q < nn; q++) { const i = nt.readUInt16LE(p); if (map[i] < 0) throw new Error('name on a dropped ramp'); nt.writeUInt16LE(map[i], p); p += 3 + nt[p + 2]; }
    tail = nt; for (let k = items.length - 1; k >= 0; k--) if (drop[k]) items.splice(k, 1);
  }
}
// 우면산터널 북단. VWorld 정밀도로지도 링크의 남행과 북행 각 두 차로가
// 끊기는 지점의 평균을 개방부 시작으로 삼는다. 지상 양쪽은 계속 이어진다.
// U턴 링크(91)와 보행선(c7), 정밀 횡단보도 두 줄은 그 위에 있어야 한다.
// 양쪽 개방부의 폭, 덮개 시작과 종단은 도로와 지형에서 추정한 값이다.
// 모든 좌표는 RSTR과 같은 데시미터. 재생성 때는 공통 종단 계산부터 반복한다.
const umyeon = [
  {east:false, original:[30719,94688,533], start:[30112,93089,434], portal:[30682,94582,463],
   next:[30701,94632,464], join:[30832,95144,471], oldY:500},
  {east:true, original:[30778,94666,532], start:[30192,93059,434], portal:[30762,94552,462],
   next:[30781,94602,463], join:[30958,95232,470], oldY:490},
];
const same = (a,b) => a?.[0]===b[0] && a[1]===b[1];
for (const {east,original,start,join,oldY} of umyeon) {
  const tube = items.find(it => it.t===2 && same(it.P.at(east?-1:0),start));
  if (!tube) continue;
  const route = east ? tube.P.reverse() : tube.P;
  if (!same(route[3],join)) throw Error('우면산터널 연결점 확인 필요');
  route.splice(0,3,original);
  route[1][2]=oldY;
  if (east) route.reverse();
}
const ramps = [];
let skipped = 0, cut = 0;
let changed = 0, lowered = 0, maxDrop = 0;
for (const it of items) {
  if (!(it.t in CEIL) || it.P.length < 2) continue;
  const P = it.P.map(([x, z, y]) => [x / 10, z / 10, y / 10]), hw = it.wb / 20 + WID[it.t] / 2;
  // 4 m 표본: 원래 선분 번호, 비율, 거리, 원래 높이, 상한
  const S = [];
  let L = 0;
  for (let i = 1; i < P.length; i++) {
    const [ax, az, ay] = P[i - 1], [bx, bz, by] = P[i], d = Math.hypot(bx - ax, bz - az), c = Math.max(1, Math.ceil(d / STEP)), ux = (bx - ax) / (d || 1), uz = (bz - az) / (d || 1);
    for (let q = i == 1 ? 0 : 1; q <= c; q++) {
      const f = q / c, x = ax + (bx - ax) * f, z = az + (bz - az) * f;
      let g = H(x, z);
      for (const s of [-1, -.5, .5, 1]) g = Math.min(g, H(x - uz * hw * s, z + ux * hw * s));
      S.push({ i, f, s: L + d * f, y: ay + (by - ay) * f, cap: g - CEIL[it.t] - MARGIN });
    }
    L += d;
  }
  if (S.some(p => !Number.isFinite(p.cap))) continue;
  const y0 = S[0].y, y1 = S.at(-1).y;
  // 상한 콘(기울기 G), 원래 높이 이하, 입구에서 G로만 내려감
  const n = S.length, env = S.map(p => p.cap);
  for (let a = 1; a < n; a++) env[a] = Math.min(env[a], env[a - 1] + G * (S[a].s - S[a - 1].s));
  for (let a = n - 2; a >= 0; a--) env[a] = Math.min(env[a], env[a + 1] + G * (S[a + 1].s - S[a].s));
  const Y = S.map((p, a) => Math.max(Math.min(p.y, env[a]), y0 - G * p.s, y1 - G * (L - p.s)));
  Y[0] = y0; Y[n - 1] = y1;
  const drop = Math.max(...S.map((p, a) => p.y - Y[a]));
  const Yf = drop < .5 ? S.map(p => p.y) : Y;
  // 열린 진입로: 입구에서 덮개가 처음 묻히는 표본까지
  const buried = a => Yf[a] <= S[a].cap + MARGIN - BURY;
  let a0 = 0; while (a0 < n - 1 && !buried(a0)) a0++;
  let a1 = n - 1; while (a1 > 0 && !buried(a1)) a1--;
  if (it.t == 2 && (S[a0].s > OPEN_MIN || L - S[a1].s > OPEN_MIN)) {
    if (a1 - a0 < 2 || S[a1].s - S[a0].s < 30) skipped++;
    else for (let [from, to] of [[a0, 0], [a1, n - 1]]) {
      if (Math.abs(S[from].s - S[to].s) <= OPEN_MIN) continue;
      // 입구에서 안쪽으로 가다 땅보다 1.5 m 넘게 낮은 곳에서 가로지르는 차도를 만나면 그 4 m 앞에서 멈춘다(차도는 땅 위로 그대로, 그 밑은 터널)
      for (let a = to, st = to > from ? -1 : 1; a != from; a += st) {
        const g = S[a].cap + CEIL[it.t] + MARGIN, [ax, az] = P[S[a].i - 1], [bx, bz] = P[S[a].i], d = Math.hypot(bx - ax, bz - az) || 1;
        const x = ax + (bx - ax) * S[a].f, z = az + (bz - az) * S[a].f;
        if (g - Yf[a] > 1.5 && crosses(x, z, (bx - ax) / d, (bz - az) / d)) { from = a - st; cut++; break; }
      }
      if (Math.abs(S[from].s - S[to].s) <= OPEN_MIN) continue;
      // 안쪽 끝(묻힌 곳)에서 입구까지: 원래 꼭짓점과 높이 꺾임만
      const dir = to > from ? 1 : -1, R = [];
      for (let a = from; a != to + dir; a += dir) {
        const last = a == from || a == to, vtx = S[a].f == 1 && a != 0, bend = !last && Math.abs(Yf[a] - (Yf[a - dir] + Yf[a + dir]) / 2) > .05;
        if (last || vtx || bend) { const p = S[a]; const [ax, az] = P[p.i - 1], [bx, bz] = P[p.i]; R.push(a == 0 ? [it.P[0][0], it.P[0][1], Math.round(Yf[a] * 10)] : a == n - 1 ? [it.P.at(-1)[0], it.P.at(-1)[1], Math.round(Yf[a] * 10)] : [Math.round((ax + (bx - ax) * p.f) * 10), Math.round((az + (bz - az) * p.f) * 10), Math.round(Yf[a] * 10)]); }
      }
      ramps.push({ t: 3, wb: it.wb, P: R });
    }
  }
  if (drop < .5) continue;
  // 단순화(Douglas-Peucker, 거리-높이), 원래 꼭짓점은 모두 남긴다
  const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
  S.forEach((p, a) => { if (p.f == 1 || a == 0) keep[a] = 1; });
  const dp = (a, b) => {
    let bi = -1, bd = TOL;
    for (let k = a + 1; k < b; k++) { const yl = Y[a] + (Y[b] - Y[a]) * (S[k].s - S[a].s) / (S[b].s - S[a].s || 1), d = yl - Y[k]; if (Math.abs(d) > bd) bd = Math.abs(d), bi = k; }
    if (bi >= 0) { keep[bi] = 1; dp(a, bi); dp(bi, b); }
  };
  const ks = [...keep.keys()].filter(a => keep[a]);
  for (let k = 1; k < ks.length; k++) dp(ks[k - 1], ks[k]);
  // 단순화 오차만큼 덮개 상한 아래로 (보간 선이 위로 뜨지 않게)
  const out = [];
  for (let a = 0; a < n; a++) if (keep[a]) {
    const p = S[a], [ax, az] = P[p.i - 1] || P[0], [bx, bz] = P[p.i];
    const x = a == 0 ? P[0][0] : ax + (bx - ax) * p.f, z = a == 0 ? P[0][1] : az + (bz - az) * p.f;
    out.push([Math.round(x * 10), Math.round(z * 10), Math.round((a == 0 || a == n - 1 ? Y[a] : Math.min(Y[a], S[a].y)) * 10)]);
  }
  changed++; lowered += S.filter((p, a) => p.y - Y[a] > .05).length * STEP; maxDrop = Math.max(maxDrop, drop);
  it.P = out;
}
// 원본 축의 산측 구간은 위의 일반 계산 결과를 쓴다. 둘 모두 같은 위치에
// 입구, 절개 구간, 지형 마스크를 배치해야 지상 횡단보도와 유턴이 보존된다.
for (const {east,original,start,portal,next,join} of umyeon) {
  const tube = items.find(it => it.t===2 && same(it.P.at(east?-1:0),original));
  if (!tube) continue;
  const ramp = ramps.find(r => same(r.P.at(-1),original));
  const mask = items.find(it => it.t===5 && it.P.some(p=>same(p,original)||same(p,start)));
  const route = east ? tube.P.reverse() : tube.P;
  const i = route.findIndex(p=>same(p,join));
  if (!ramp || !mask || i<1) throw Error('우면산터널 북측 원본 확인 필요');
  route.splice(0,i+1,start,portal,next,join);
  if (east) route.reverse();
  ramp.wb = 78;
  ramp.P = [portal,start];
  mask.wb = 88;
  mask.P = [portal,start].map(([x,z])=>[x,z,0]);
}
// 진입로는 이름 붙은 마지막 항목 바로 뒤에 (이름 번호는 그대로, add-station-underpasses.mjs 항목은 늘 맨 뒤에 남는다)
let lastNamed = -1;
for (let q = 0, nn = tail.readUInt16LE(0), p = 2; q < nn; q++) { lastNamed = Math.max(lastNamed, tail.readUInt16LE(p)); p += 3 + tail[p + 2]; }
// A rerun puts them back where the last run left them: items added later (scripts/fit-mangwon-underpass.mjs appends the
// named Mangwon passage) keep their indices, which tunnels.js and the name appendix rely on.
const at = rampAt >= 0 ? rampAt : lastNamed + 1;
items.splice(at, 0, ...ramps);
// names on items after the ramps move with them
if (at <= lastNamed) { tail = Buffer.from(tail); for (let q = 0, nn = tail.readUInt16LE(0), p = 2; q < nn; q++) { const i = tail.readUInt16LE(p); if (i >= at) tail.writeUInt16LE(i + ramps.length, p); p += 3 + tail[p + 2]; } }
let openM = 0;
for (const {P} of ramps) for (let i = 1; i < P.length; i++)
  openM += Math.hypot(P[i][0]-P[i-1][0], P[i][1]-P[i-1][1]) / 10;
console.log(`[fix-tunnel-cover] ${changed} tunnels lowered (${Math.round(lowered)} m of road, max drop ${maxDrop.toFixed(1)} m), ${ramps.length} open approaches at flat portals (${Math.round(openM)} m), ${skipped} tunnels never under ground left as they are, ${cut} approaches stopped before a crossing street`);
let size = 8 + tail.length; for (const it of items) size += 4 + it.P.length * 10;
const nb = Buffer.alloc(size); buf.copy(nb, 0, 0, 8);
let p = 8;
for (const it of items) {
  nb.writeUInt8(it.t, p); nb.writeUInt8(it.wb, p + 1); nb.writeUInt16LE(it.P.length, p + 2); p += 4;
  for (const [x, z, y] of it.P) { nb.writeInt32LE(x, p); nb.writeInt32LE(z, p + 4); nb.writeInt16LE(y, p + 8); p += 10; }
}
tail.copy(nb, p);
nb.writeUInt32LE(items.length, 4);
if (CHECK) { if (!nb.equals(buf)) { console.error('[fix-tunnel-cover] --check: road-structures.bin would change; run node scripts/fix-tunnel-cover.mjs'); process.exit(1); } console.log('[fix-tunnel-cover] --check: same'); process.exit(0); }
if (nb.equals(buf)) process.exit(0);
fs.writeFileSync(F, nb);
console.log(`[fix-tunnel-cover] wrote ${path.relative(ROOT, F)} ${buf.length} -> ${nb.length} B`);
// 0.1 m 반올림 뒤 묻힘 판정이 한 표본 바뀔 수 있어 한 번 더 돌려 고정점으로
if (!process.argv.includes('--again')) execFileSync(process.execPath, [fileURLToPath(import.meta.url), '--again'], { stdio: 'inherit' });
