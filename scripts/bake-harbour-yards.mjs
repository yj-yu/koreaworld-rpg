#!/usr/bin/env node
// [BLDG-A] V33 컨테이너 부두 야드 안 길(부산 신항, 광양항): 런타임 public/traffic-ext/harbour-yards.js가 낮에 스트래들 캐리어, 야드 트럭(컨테이너 실은
//   트랙터), 대형 지게차를 이 길에서 오가게 하고 길 사이에 컨테이너 더미를 쌓는다(모양 일반형, 추정).
//   야드 칸: 항만 추정 원(공개 지도로 본 컨테이너 부두 근처 근사 중심과 반경, 실측 아님) 안 ESA WorldCover 40 m 칸(public/korea lc_*.bin, CC BY 4.0,
//   게임 분류 0 = 시가지,포장 땅) 중 건물(외곽 + 8 m) 밖, 차도(c 0~5, 반폭 + 6 m) 밖, 물 칸(13)에서 600 m 안(부두 뒤 야드).
//   야드: 8방향으로 이어진 야드 칸 묶음이 40칸(6.4 ha) 이상. 야드 칸 가운데의 주축(가장 긴 방향, 공분산)을 따라 30 m 간격 평행선을 긋고,
//   선 위 8 m 점이 모두 야드 칸인 구간 중 60 m 이상만 야드 길로 남긴다(길마다 최대 400 m, 넘으면 나눔).
//   컨테이너 더미 띠: 이웃한 두 야드 길 사이 가운데 선, 두 길 구간이 겹치는 곳(양끝 10 m 안쪽, 30 m 이상).
// 출력: public/data/harbour-yards.bin: 'HYRD'(u32 LE 0x44525948), 길 수 u32, 띠 수 u32, 길들 뒤에 띠들, 하나마다 ax, az, bx, bz (f32, 월드 m), 야드 번호 u16, 항만 번호 u8, 0 u8
// 사용: node scripts/bake-harbour-yards.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { cellOf, inPoly, segD, O } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/data/harbour-yards.bin'), CHECK = process.argv.includes('--check');
const PORTS = [
  // [이름, 위도, 경도, 반경 m]: 컨테이너 부두 근처 근사(추정)
  ['Busan New Port', 35.080, 128.800, 4000], ['Gwangyang port', 34.902, 127.680, 2600],
  // 광양은 동쪽(127.71 동쪽, 34.92 북쪽) 제철소 부지를 빼려고 원을 작게(제철소도 건물 적은 포장 땅이라 야드로 잡혔음)
];
const xz = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const LC = new Map(), lcTile = (gx, gz) => { const k = gx + '_' + gz; if (!LC.has(k)) { const f = path.join(ROOT, `public/korea/lc_${k}.bin`); let t = null; if (fs.existsSync(f)) { const u = zlib.inflateRawSync(fs.readFileSync(f)); if (u.readUInt32LE(0) === 0x434c4b53) t = { n: u[4] | u[5] << 8, u }; } LC.set(k, t); } return LC.get(k); };
const lcAt = (gi, gj) => { const t = lcTile(Math.floor(gi / 400), Math.floor(gj / 400)); if (!t) return 255; return t.u[8 + (gj - Math.floor(gj / 400) * 400) * t.n + (gi - Math.floor(gi / 400) * 400)]; };
const C = 40, st = { cells: 0, yards: 0, lanes: 0, km: 0 };
const blockedAt = (x, z) => {
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const c = cellOf(Math.floor(x / 500) + a, Math.floor(z / 500) + b);
    for (const B of c.b) { if (inPoly(x, z, B)) return true; for (let i = 0; i < B.length; i += 2) { const j = (i + 2) % B.length; if (segD(x, z, B[i], B[i + 1], B[j], B[j + 1]) < 8 + C * 0.5) return true; } }
    for (const [hw, P, rc] of c.r) if (rc <= 5) for (let i = 0; i + 3 < P.length; i += 2) if (segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]) < hw + 6 + C * 0.5) return true;
  }
  return false;
};
const lanes = [], bands = []; st.bandKm = 0;
PORTS.forEach(([name, la, lo, R], pi) => {
  const [cx, cz] = xz(la, lo), i0 = Math.floor((cx - R) / C), i1 = Math.floor((cx + R) / C), j0 = Math.floor((cz - R) / C), j1 = Math.floor((cz + R) / C);
  const water = new Set(), yard = new Set();
  for (let i = i0 - 15; i <= i1 + 15; i++) for (let j = j0 - 15; j <= j1 + 15; j++) if (lcAt(i, j) === 13) water.add(i + ',' + j);
  const nearWater = (i, j) => { for (let a = -15; a <= 15; a++) for (let b = -15; b <= 15; b++) if (a * a + b * b <= 225 && water.has((i + a) + ',' + (j + b))) return true; return false; };
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const x = (i + 0.5) * C, z = (j + 0.5) * C;
    if ((x - cx) ** 2 + (z - cz) ** 2 > R * R || lcAt(i, j) !== 0 || !nearWater(i, j) || blockedAt(x, z)) continue;
    yard.add(i + ',' + j);
  }
  st.cells += yard.size;
  const seen = new Set();
  for (const k0 of [...yard].sort()) {
    if (seen.has(k0)) continue;
    const comp = [], q = [k0]; seen.add(k0);
    while (q.length) { const k = q.pop(); comp.push(k); const [i, j] = k.split(',').map(Number); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const n = (i + a) + ',' + (j + b); if (yard.has(n) && !seen.has(n)) { seen.add(n); q.push(n); } } }
    if (comp.length < 40) continue;
    const P = comp.map(k => k.split(',').map(v => (+v + 0.5) * C)), mx = P.reduce((s, p) => s + p[0], 0) / P.length, mz = P.reduce((s, p) => s + p[1], 0) / P.length;
    let sxx = 0, szz = 0, sxz = 0; for (const [x, z] of P) { sxx += (x - mx) ** 2; szz += (z - mz) ** 2; sxz += (x - mx) * (z - mz); }
    const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz), ux = Math.cos(ang), uz = Math.sin(ang), vx = -uz, vz = ux, inY = new Set(comp);
    const isY = (x, z) => inY.has(Math.floor(x / C) + ',' + Math.floor(z / C));
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const [x, z] of P) { const a = (x - mx) * ux + (z - mz) * uz, b = (x - mx) * vx + (z - mz) * vz; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const yi = st.yards++, runsBy = [];
    for (let b = b0 + 15; b <= b1 - 15; b += 30) {
      let run = null; const runs = []; runsBy.push([b, runs]);
      const flush = a => { if (run !== null && a - run >= 60) runs.push([run, a]); if (run !== null && a - run >= 60) for (let s = run; s < a - 1; s += 400) { const e = Math.min(a, s + 400); if (e - s >= 60) { lanes.push([mx + ux * s + vx * b, mz + uz * s + vz * b, mx + ux * e + vx * b, mz + uz * e + vz * b, yi, pi]); st.km += (e - s) / 1000; } } run = null; };
      for (let a = a0; a <= a1 + 8; a += 8) { const ok = a <= a1 && isY(mx + ux * a + vx * b, mz + uz * a + vz * b); if (ok && run === null) run = a; if (!ok) flush(a - 8); }
    }
    // 컨테이너 더미 띠: 이웃한 두 길 사이 가운데(b + 15), 두 길 구간이 겹치는 곳에서 양끝 10 m 안쪽, 30 m 이상
    for (let k = 0; k + 1 < runsBy.length; k++) for (const [s1, e1] of runsBy[k][1]) for (const [s2, e2] of runsBy[k + 1][1]) {
      const s0 = Math.max(s1, s2) + 10, e0 = Math.min(e1, e2) - 10, b = runsBy[k][0] + 15;
      if (e0 - s0 >= 30) { bands.push([mx + ux * s0 + vx * b, mz + uz * s0 + vz * b, mx + ux * e0 + vx * b, mz + uz * e0 + vz * b, yi, pi]); st.bandKm += (e0 - s0) / 1000; }
    }
  }
});
st.lanes = lanes.length; st.bands = bands.length; st.km = Math.round(st.km * 10) / 10; st.bandKm = Math.round(st.bandKm * 10) / 10;
const buf = Buffer.alloc(12 + (lanes.length + bands.length) * 20); buf.writeUInt32LE(0x44525948, 0); buf.writeUInt32LE(lanes.length, 4); buf.writeUInt32LE(bands.length, 8);
[...lanes, ...bands].forEach(([ax, az, bx, bz, y, p], i) => { const o = 12 + i * 20; buf.writeFloatLE(ax, o); buf.writeFloatLE(az, o + 4); buf.writeFloatLE(bx, o + 8); buf.writeFloatLE(bz, o + 12); buf.writeUInt16LE(y, o + 16); buf.writeUInt8(p, o + 18); });
if (CHECK) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT).equals(buf); console.log(`[harbour-yards] --check: ${lanes.length} lanes, ${same ? 'same' : 'MISMATCH'}`); process.exit(same ? 0 : 1); }
fs.writeFileSync(OUT, buf);
console.log(`[harbour-yards] ${JSON.stringify(st)} -> ${path.relative(ROOT, OUT)} ${buf.length} B`);
