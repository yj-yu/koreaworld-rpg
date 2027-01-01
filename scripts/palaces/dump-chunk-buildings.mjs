// 궁궐 준비용: 게임 월드 bbox(x0 z0 x1 z1, m) 안 청크 건물 footprint를 JSON으로 (public/chunks/c_*.bin)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { decodeChunk } from '../../src/chunk-decode.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [x0, z0, x1, z1] = process.argv.slice(2).map(Number);
const out = [];
for (let tx = Math.floor(x0 / 500); tx <= Math.floor(x1 / 500); tx++) for (let tz = Math.floor(z0 / 500); tz <= Math.floor(z1 / 500); tz++) {
  const f = path.join(ROOT, 'public/chunks', `c_${tx}_${tz}.bin`);
  // CHUNK_REF=<git ref>: 그 커밋의 청크로 덤프 (궁역 정리로 지워지기 전 건물을 다시 읽을 때)
  const REF = process.env.CHUNK_REF;
  let b;
  if (REF) { try { b = execFileSync('git', ['show', `${REF}:public/chunks/c_${tx}_${tz}.bin`], { cwd: ROOT, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { continue; } }
  else { if (!fs.existsSync(f)) continue; b = fs.readFileSync(f); }
  decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).buildings.forEach((B, i) => {
    const P = Array.from(B.pts, v => Math.round(v * 100) / 100);
    let cx = 0, cz = 0;
    for (let k = 0; k < P.length; k += 2) { cx += P[k]; cz += P[k + 1]; }
    cx /= P.length / 2; cz /= P.length / 2;
    if (cx >= x0 && cx <= x1 && cz >= z0 && cz <= z1) out.push({ c: `${tx},${tz}`, i, h: Math.round(B.h * 10) / 10, k: B.k, pts: P });
  });
}
process.stdout.write(JSON.stringify(out));
