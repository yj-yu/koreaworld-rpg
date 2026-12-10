// 광장 생성기용 차도 표본: stdin JSON [x0, z0, x1, z1, maxC = 5] (게임 월드 m) → stdout JSON [{c, w, pts: [[x, z], ...]}] (c <= 5 차도만)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../../src/chunk-decode.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [x0, z0, x1, z1, maxC = 5] = JSON.parse(fs.readFileSync(0, "utf8"));
const out = [];
for (let tx = Math.floor(x0 / 500); tx <= Math.floor(x1 / 500); tx++) for (let tz = Math.floor(z0 / 500); tz <= Math.floor(z1 / 500); tz++) {
  const f = path.join(ROOT, 'public/chunks', `c_${tx}_${tz}.bin`);
  if (!fs.existsSync(f)) continue;
  const b = fs.readFileSync(f);
  for (const r of decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).roads) {
    if (r.c > maxC) continue;
    const pts = [];
    for (let k = 0; k < r.pts.length; k += 2) pts.push([r.pts[k], r.pts[k + 1]]);
    if (pts.some(([x, z]) => x > x0 - 60 && x < x1 + 60 && z > z0 - 60 && z < z1 + 60)) out.push({ c: r.c, w: r.w, pts });
  }
}
process.stdout.write(JSON.stringify(out));
