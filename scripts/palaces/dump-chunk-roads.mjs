// 성곽 준비용: 게임 월드 bbox(x0 z0 x1 z1, m)에 걸친 청크 도로 (c, w, flags, pts)를 JSON으로 (public/chunks/c_*.bin)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../../src/chunk-decode.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [x0, z0, x1, z1] = process.argv.slice(2).map(Number);
const out = [];
for (let tx = Math.floor(x0 / 500); tx <= Math.floor(x1 / 500); tx++) for (let tz = Math.floor(z0 / 500); tz <= Math.floor(z1 / 500); tz++) {
  const f = path.join(ROOT, 'public/chunks', `c_${tx}_${tz}.bin`);
  if (!fs.existsSync(f)) continue;
  const b = fs.readFileSync(f);
  decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).roads.forEach(R => {
    out.push({ c: R.c, w: Math.round(R.w * 10) / 10, flags: R.flags, pts: Array.from(R.pts, v => Math.round(v * 100) / 100) });
  });
}
process.stdout.write(JSON.stringify(out));
