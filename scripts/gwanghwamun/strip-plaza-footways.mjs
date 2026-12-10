#!/usr/bin/env node
// 광장 판석 GLB(기본 gwanghwamun-square, 인자로 seoul-plaza, cheonggye-plaza)가 덮는 면 안의 OSM 보행로(c6 pedestrian, c7 footway, 계단) 리본을 청크에서 뺀다.
// 이유: 보행로 리본은 꼭짓점 사이를 직선으로 이어 지형보다 최대 1 m 떠 광장 판석 위로 아스팔트, 흙색 띠가 뚫고 나온다.
// 광장 자체가 보행 면(landmarks plat d)이라 걷기, 길찾기 손실은 없다. 차도(c<=5)는 건드리지 않는다.
// 바이트 단위 수술: 건물 구역과 남는 도로 레코드는 원본 바이트 그대로 복사, 헤더 rCount만 고친다.
// 뒤처리: node scripts/palaces/sync-arch-after-removal.mjs && node scripts/build-playgrounds.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chunkOrigin, CHUNK_MAGIC } from '../../src/chunk-decode.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const hero = ws.heroLandmarks.find(h => h.id === (process.argv[2] || 'gwanghwamun-square'));
const poly = hero.exclusionPoly.map(([la, lo]) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz]);
const inside = (x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, az] = poly[i], [bx, bz] = poly[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]);
let removed = 0;
for (let tx = Math.floor(Math.min(...xs) / 500); tx <= Math.floor(Math.max(...xs) / 500); tx++) for (let tz = Math.floor(Math.min(...zs) / 500); tz <= Math.floor(Math.max(...zs) / 500); tz++) {
  const f = path.join(ROOT, 'public/chunks', `c_${tx}_${tz}.bin`);
  if (!fs.existsSync(f)) continue;
  const buf = fs.readFileSync(f), dv = new DataView(buf.buffer, buf.byteOffset, buf.length);
  if (dv.getUint32(0, true) !== CHUNK_MAGIC) continue;
  const bCount = dv.getUint16(10, true), rCount = dv.getUint16(12, true), [ox, oz] = chunkOrigin(tx, tz);
  let o = 20;
  for (let i = 0; i < bCount; i++) o += 6 + dv.getUint16(o + 4, true) * 4;
  const bEnd = o, keep = []; let drop = 0;
  for (let i = 0; i < rCount; i++) {
    const c = dv.getUint8(o), n = dv.getUint16(o + 4, true), len = 6 + n * 4;
    let tot = 0, inn = 0, px, pz;
    for (let k = 0; k < n; k++) {
      const x = ox + dv.getInt16(o + 6 + k * 4, true) / 10, z = oz + dv.getInt16(o + 8 + k * 4, true) / 10;
      if (k) { const L = Math.hypot(x - px, z - pz), m = Math.max(1, Math.ceil(L / 2)); for (let s = 0; s < m; s++) { tot += L / m; if (inside(px + (x - px) * (s + .5) / m, pz + (z - pz) * (s + .5) / m)) inn += L / m; } }
      px = x; pz = z;
    }
    if (c >= 6 && tot > 0 && inn / tot >= .6) drop++;
    else keep.push(buf.subarray(o, o + len));
    o += len;
  }
  if (!drop) continue;
  const out = Buffer.concat([Buffer.from(buf.subarray(0, bEnd)), ...keep, buf.subarray(o)]);
  out.writeUInt16LE(rCount - drop, 12);
  fs.writeFileSync(f, out);
  removed += drop;
  console.log(`[strip-plaza-footways] c_${tx}_${tz}: -${drop} 보행로`);
}
console.log(`[strip-plaza-footways] 합계 -${removed}`);
