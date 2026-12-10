#!/usr/bin/env node
// 거리 히어로(gen_streets.py) meta의 reclass 면 안 도로 리본 등급 바꾸기 (바이트 단위, 멱등)
//   명동: 명동길, 명동8길 계열 골목(c4, c5 차도) → c6 보행 거리 (차 없는 쇼핑 거리, 밝은 포장색, 차량 경로에서 빠짐). 큰길(c <= 3)은 면에서 이미 뺐다.
//   여의도 한강공원 입구: 공원 보행로(c7 흙색 footway) → c6 포장 산책로.
// 도로 길이의 60% 이상이 면 안인 레코드만 바꾼다. 뒤처리: node scripts/palaces/sync-arch-after-removal.mjs && node scripts/build-playgrounds.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chunkOrigin, CHUNK_MAGIC } from '../../src/chunk-decode.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const B = path.join(ROOT, 'build/gwanghwamun');
const pip = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[i], [bx, bz] = p[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
let total = 0;
for (const f of fs.readdirSync(B).filter(f => f.endsWith('-street.meta.json'))) {
  const m = JSON.parse(fs.readFileSync(path.join(B, f), 'utf8'));
  if (!m.reclass) continue;
  const { polys, from, to } = m.reclass, inside = (x, z) => polys.some(p => pip(x, z, p));
  const xs = polys.flat().map(p => p[0]), zs = polys.flat().map(p => p[1]);
  let n = 0;
  for (let tx = Math.floor(Math.min(...xs) / 500); tx <= Math.floor(Math.max(...xs) / 500); tx++) for (let tz = Math.floor(Math.min(...zs) / 500); tz <= Math.floor(Math.max(...zs) / 500); tz++) {
    const file = path.join(ROOT, 'public/chunks', `c_${tx}_${tz}.bin`);
    if (!fs.existsSync(file)) continue;
    const buf = fs.readFileSync(file), dv = new DataView(buf.buffer, buf.byteOffset, buf.length);
    if (dv.getUint32(0, true) !== CHUNK_MAGIC) continue;
    const bCount = dv.getUint16(10, true), rCount = dv.getUint16(12, true), [ox, oz] = chunkOrigin(tx, tz);
    let o = 20, dirty = 0;
    for (let i = 0; i < bCount; i++) o += 6 + dv.getUint16(o + 4, true) * 4;
    for (let i = 0; i < rCount; i++) {
      const c = dv.getUint8(o), k = dv.getUint16(o + 4, true);
      if (from.includes(c)) {
        let tot = 0, inn = 0, px, pz;
        for (let q = 0; q < k; q++) {
          const x = ox + dv.getInt16(o + 6 + q * 4, true) / 10, z = oz + dv.getInt16(o + 8 + q * 4, true) / 10;
          if (q) { const Lg = Math.hypot(x - px, z - pz), s = Math.max(1, Math.ceil(Lg / 2)); for (let t = 0; t < s; t++) { tot += Lg / s; if (inside(px + (x - px) * (t + .5) / s, pz + (z - pz) * (t + .5) / s)) inn += Lg / s; } }
          px = x; pz = z;
        }
        if (tot > 0 && inn / tot >= .6) { buf.writeUInt8(to, o); dirty++; }
      }
      o += 6 + k * 4;
    }
    if (dirty) { fs.writeFileSync(file, buf); n += dirty; console.log(`[reclass-streets] ${f} c_${tx}_${tz}: ${dirty}`); }
  }
  total += n;
}
console.log(`[reclass-streets] 합계 ${total}`);
