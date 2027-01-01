#!/usr/bin/env node
// 지방 고속도로 휴게소 자리(추정, estimated): public/props/rest-areas.js(주차장, 낮은 건물 차양, 세운 승용차,버스)가 쓰는 자리와 방향
//   자리: public/korea m_ 타일 간판(가게) 점 이름과 bs_ 정류장 이름(OSM via Overture, ODbL)에 '휴게소'가 든 점을 250 m 안끼리 묶고,
//     묶음 가운데가 등급 0 도로(motorway|trunk, public/korea r_ 타일) 중심선에서 220 m 안인 것만(시내 가게 이름 '…휴게소' 뺌). 서울 청크 안은 뺀다.
//   방향: 가장 가까운 등급 0 도로 조각 방향 u, 묶음 쪽 수직 n(도로에서 휴게소 쪽), 도로 반폭 hw, 묶음까지 거리 d. 이름은 쓰지 않음(상호 표시 없음)
// 출력: public/props/rest-areas.json { estimated, source, sites: [{ id, o: [x, z](도로 중심선 위 가장 가까운 점), u: [ux, uz], n: [nx, nz], hw, d }] }
// 사용: node scripts/bake-regional-rest-areas.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { cellOf, seoulChunk } from './lib/korea-cells.mjs';
import { decodeRests } from '../public/props/rest-survey/codec.js';
import { localOf, middleOf, worldOf } from '../public/props/rest-survey/frame.js';

const ROOT = path.resolve(import.meta.dirname, '..'), KR = path.join(ROOT, 'public/korea'), OUT = path.join(ROOT, 'public/props/rest-areas.json'), CHECK = process.argv.includes('--check');
const RE = /휴게소/;
const pts = [];
// m_ 간판 점: src/korea-stream.js readSlot과 같은 형식(건물 다음 u8 개수, 개수 x (u16 x, u16 z, u8 업종, u8 이름 길이, 이름))
for (const f of fs.readdirSync(KR).filter(f => /^m_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
  const [, GX, GZ] = f.match(/^m_(-?\d+)_(-?\d+)/).map(Number), m = zlib.inflateRawSync(fs.readFileSync(path.join(KR, f)));
  for (let sl = 0; sl < 1024; sl++) {
    const o0 = m.readUInt32LE(4 + sl * 4), o1 = m.readUInt32LE(8 + sl * 4); if (o1 <= o0 + 2) continue;
    const tx = GX * 32 + (sl & 31), tz = GZ * 32 + (sl >> 5), dc = (q, b) => b - 250 + q / 64;
    let o = o0; const nb = m.readUInt16LE(o); o += 2;
    for (let k = 0; k < nb; k++) { const nv = m.readUInt16LE(o) & 15; o += 4 + (nv ? nv * 4 : 6); }
    for (let k = 0, ns = o < o1 ? m[o++] : 0; k < ns && o + 6 <= o1; k++) {
      const L = m[o + 5], nm = m.subarray(o + 6, o + 6 + L).toString('utf8');
      if (RE.test(nm)) pts.push([dc(m.readUInt16LE(o), tx * 500), dc(m.readUInt16LE(o + 2), tz * 500)]);
      o += 6 + L;
    }
  }
}
for (const f of fs.readdirSync(KR).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f)).sort()) for (const s of JSON.parse(fs.readFileSync(path.join(KR, f), 'utf8'))) if (RE.test(s[4] || '')) pts.push([s[0] / 10, s[1] / 10]);
// 묶기(250 m)
const cl = [];
for (const [x, z] of pts) { const g = cl.find(g => Math.hypot(g.x / g.n - x, g.z / g.n - z) < 250); if (g) { g.x += x; g.z += z; g.n++; } else cl.push({ x, z, n: 1 }); }
const sites = [];
for (const g of cl) {
  const x = g.x / g.n, z = g.z / g.n, tx = Math.floor(x / 500), tz = Math.floor(z / 500);
  if (seoulChunk(tx, tz)) continue;
  let best = null;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [hw, Q, c, br] of cellOf(tx + a, tz + b).r) {
    if (c !== 0 || br) continue;
    for (let i = 0; i + 3 < Q.length; i += 2) {
      const ax = Q[i], az = Q[i + 1], dx = Q[i + 2] - ax, dz = Q[i + 3] - az, l2 = dx * dx + dz * dz; if (l2 < 1) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
      if (!best || d < best.d) best = { d, px, pz, dx, dz, hw, Q };
    }
  }
  if (!best || best.d > 220) continue;
  const l = Math.hypot(best.dx, best.dz), ux = best.dx / l, uz = best.dz / l;
  let nx = -uz, nz = ux;
  if ((x - best.px) * nx + (z - best.pz) * nz < 0) nx = -nx, nz = -nz;
  // 상하행 차도가 따로 구워진 고속도로: 묶음 점이 두 차도 사이(중앙분리대 쪽)에 찍힌 곳은 n 쪽 45 m 안에 나란한 다른 등급 0 차도가 있다.
  // 휴게소는 두 차도 사이가 아니라 바깥에 있으므로 그때는 반대쪽으로 놓는다(추정, 묶음까지 거리는 0으로).
  let flip = false;
  for (let a = -1; a <= 1 && !flip; a++) for (let b = -1; b <= 1 && !flip; b++) for (const [, Q, c, br] of cellOf(tx + a, tz + b).r) {
    if (c !== 0 || br || Q === best.Q) continue;
    for (let i = 0; i + 3 < Q.length && !flip; i += 2) {
      const ax = Q[i], az = Q[i + 1], dx = Q[i + 2] - ax, dz = Q[i + 3] - az, l2 = dx * dx + dz * dz; if (l2 < 1) continue;
      if (Math.abs(dx * ux + dz * uz) < 0.9 * Math.sqrt(l2)) continue;
      const t = Math.max(0, Math.min(1, ((best.px - ax) * dx + (best.pz - az) * dz) / l2)), ox = ax + dx * t - best.px, oz = az + dz * t - best.pz;
      const lat = ox * nx + oz * nz;
      if (Math.abs(ox * ux + oz * uz) < 5 && lat > best.hw * 0.5 && lat < 45) flip = true;
    }
  }
  if (flip) { nx = -nx; nz = -nz; best.d = 0; }
  const r1 = v => Math.round(v * 10) / 10, r4 = v => Math.round(v * 1e4) / 1e4;
  sites.push({ o: [r1(best.px), r1(best.pz)], u: [r4(ux), r4(uz)], n: [r4(nx), r4(nz)], hw: r1(best.hw), d: r1(Math.max(0, best.d)) });
}
sites.sort((a, b) => a.o[0] - b.o[0] || a.o[1] - b.o[1]);
// 정밀도로지도에만 있는 휴게소(public/props/rest-survey/tiles, scripts/build-rest-survey.mjs)를 뒤에 붙인다. 앞의 id는 그대로다.
//   보통은 rest-survey가 실측대로 그리고, 이 줄은 가로등과 마당 층이 비켜 서는 자리, 충전 안내, 자료를 못 받았을 때의 추정 배치에 쓴다
const TILES = path.join(ROOT, 'public/props/rest-survey/tiles'), v = (n, k) => Math.round(n * k) / k;
const added = (fs.existsSync(TILES) ? fs.readdirSync(TILES) : []).filter(f => f.endsWith('.bin')).flatMap(f => decodeRests(fs.readFileSync(path.join(TILES, f)))).filter(s => s.kind === 1 && s.id < 0).sort((a, b) => a.x - b.x || a.z - b.z);
for (const s of added) { const [x, z] = middleOf(s), [u, n] = localOf(s, x, z), o = worldOf(s, u, 0); sites.push({ o: o.map(q => v(q, 10)), u: [v(s.ux, 1e4), v(s.uz, 1e4)], n: [v(-s.uz, 1e4), v(s.ux, 1e4)], hw: v(s.hw, 10), d: v(Math.min(220, Math.max(0, n)), 10), survey: true }); }
const out = JSON.stringify({ estimated: true, source: 'OSM via Overture place and bus stop names containing 휴게소 (ODbL) near motorway|trunk roads; survey: NGII HD road map (KOGL Type 1); rule in scripts/bake-regional-rest-areas.mjs; names not stored', sites: sites.map((s, id) => ({ id, ...s })) }) + '\n';
if (CHECK) {
  if ((fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '') !== out) { console.error('rest-areas.json is stale: run node scripts/bake-regional-rest-areas.mjs'); process.exit(1); }
  console.log(`bake-regional-rest-areas --check OK (${sites.length} sites)`);
} else { fs.writeFileSync(OUT, out); console.log(`rest-areas.json: ${sites.length} sites from ${pts.length} named points, ${(out.length / 1024).toFixed(1)} KB`); }
