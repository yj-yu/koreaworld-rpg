#!/usr/bin/env node
// [BLDG-A] V48 지방 학원가(저녁 학원 승합차 주차, src/traffic/index.js refreshParked): public/korea m_ 타일 간판(OSM via Overture places, ODbL/CDLA) 중
//   업종 3(specialty_school, education: 학원,교습소, scripts/add-overture-shops.mjs CAT 3) 점을 250 m 칸으로 세어 MIN_EDU개 이상인 칸만 남기고,
//   칸 안 간판 점의 가운데를 학원가 점으로 쓴다. 서울 청크 칸은 뺀다. scripts/bake-meal-hubs.mjs 복사(업종,문턱,출력만 다름), 칸 크기,문턱은 추정.
// 출력: public/data/hagwon-hubs.bin: 'HAGW'(u32 LE 0x57474148), 수 u32, 칸마다 x i32, z i32 (m, 서울 원점 월드 좌표), 교육 간판 수 u8 (x 기준 정렬)
// 사용: node scripts/bake-hagwon-hubs.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { seoulChunk } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/data/hagwon-hubs.bin'), CHECK = process.argv.includes('--check');
const CELL = 250, MIN_EDU = 5;
const C = new Map(), seoulT = new Map(), isSeoul = (tx, tz) => { const k = tx + ',' + tz; let v = seoulT.get(k); if (v === undefined) seoulT.set(k, v = seoulChunk(tx, tz)); return v; };
let signs = 0;
for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^m_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
  const [, GX, GZ] = f.match(/^m_(-?\d+)_(-?\d+)/).map(Number), m = zlib.inflateRawSync(fs.readFileSync(path.join(ROOT, 'public/korea', f)));
  for (let sl = 0; sl < 1024; sl++) {
    const o0 = m.readUInt32LE(4 + sl * 4), o1 = m.readUInt32LE(8 + sl * 4); if (o1 <= o0 + 2) continue;
    const tx = GX * 32 + (sl & 31), tz = GZ * 32 + (sl >> 5); let o = o0; const nb = m.readUInt16LE(o); o += 2;
    for (let k = 0; k < nb; k++) { const nv = m.readUInt16LE(o) & 15; o += 4 + (nv ? nv * 4 : 6); }
    for (let k = 0, ns = o < o1 ? m[o++] : 0; k < ns && o + 6 <= o1; k++) {
      const x = tx * 500 - 250 + m.readUInt16LE(o) / 64, z = tz * 500 - 250 + m.readUInt16LE(o + 2) / 64, ct = m[o + 4]; o += 6 + m[o + 5];
      if (ct !== 3 || isSeoul(tx, tz)) continue;
      signs++; const key = Math.floor(x / CELL) + ',' + Math.floor(z / CELL), c = C.get(key) || C.set(key, [0, 0, 0]).get(key); c[0] += x; c[1] += z; c[2]++;
    }
  }
}
const hubs = [...C.values()].filter(c => c[2] >= MIN_EDU).map(c => [Math.round(c[0] / c[2]), Math.round(c[1] / c[2]), Math.min(255, c[2])]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const buf = Buffer.alloc(8 + hubs.length * 9); buf.writeUInt32LE(0x57474148, 0); buf.writeUInt32LE(hubs.length, 4);
hubs.forEach(([x, z, n], i) => { const o = 8 + i * 9; buf.writeInt32LE(x, o); buf.writeInt32LE(z, o + 4); buf.writeUInt8(n, o + 8); });
if (CHECK) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT).equals(buf); console.log(`[hagwon-hubs] --check: ${hubs.length} hubs, ${same ? 'same' : 'MISMATCH'}`); process.exit(same ? 0 : 1); }
fs.writeFileSync(OUT, buf);
console.log(`[hagwon-hubs] ${signs} education signs outside Seoul, ${C.size} cells, ${hubs.length} hubs (${MIN_EDU}+ per ${CELL} m cell) -> ${path.relative(ROOT, OUT)} ${buf.length} B, gz ${zlib.gzipSync(buf).length} B`);
