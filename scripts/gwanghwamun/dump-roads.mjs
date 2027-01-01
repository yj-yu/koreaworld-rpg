// 광장 생성기용 차도 표본: stdin JSON [x0, z0, x1, z1, maxC = 5] (게임 월드 m) → stdout JSON [{c, w, pts: [[x, z], ...]}] (c <= 5 차도만)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { decodeChunk } from '../../src/chunk-decode.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [x0, z0, x1, z1, maxC = 5] = JSON.parse(fs.readFileSync(0, "utf8"));
const out = [];
for (let tx = Math.floor(x0 / 500); tx <= Math.floor(x1 / 500); tx++) for (let tz = Math.floor(z0 / 500); tz <= Math.floor(z1 / 500); tz++) {
  const f = path.join(ROOT, 'public/chunks', `c_${tx}_${tz}.bin`);
  if (!fs.existsSync(f)) { koreaRoads(tx, tz); continue; }
  const b = fs.readFileSync(f);
  for (const r of decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).roads) {
    if (r.c > maxC) continue;
    const pts = [];
    for (let k = 0; k < r.pts.length; k += 2) pts.push([r.pts[k], r.pts[k + 1]]);
    if (pts.some(([x, z]) => x > x0 - 60 && x < x1 + 60 && z > z0 - 60 && z < z1 + 60)) out.push({ c: r.c, w: r.w, pts });
  }
}
process.stdout.write(JSON.stringify(out));

// 서울 밖: 전국 스트리밍 도로 매크로 타일 public/korea/r_{gx}_{gz}.bin (src/korea-stream.js readRoadSlot과 같은 형식)
function koreaRoads(tx, tz) {
  const f = path.join(ROOT, 'public/korea', `r_${tx >> 5}_${tz >> 5}.bin`);
  if (!fs.existsSync(f)) return;
  const u8 = zlib.inflateRawSync(fs.readFileSync(f)), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (dv.getUint32(0, true) !== 0x52524b53) return;
  const sl = ((tz & 31) << 5) | (tx & 31), o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
  if (o1 <= o0 + 2) return;
  let o = o0; const ox = tx * 500 + 250, oz = tz * 500 + 250, nr = dv.getUint16(o, true); o += 2;
  for (let k = 0; k < nr; k++) {
    const c = u8[o++]; o++; const w = dv.getUint16(o, true) * .1, np = dv.getUint16(o + 2, true); o += 4;
    const pts = [];
    for (let i = 0; i < np; i++, o += 4) pts.push([ox + dv.getInt16(o, true) * .1, oz + dv.getInt16(o + 2, true) * .1]);
    if (c <= maxC && pts.some(([x, z]) => x > x0 - 60 && x < x1 + 60 && z > z0 - 60 && z < z1 + 60)) out.push({ c, w, pts });
  }
}
