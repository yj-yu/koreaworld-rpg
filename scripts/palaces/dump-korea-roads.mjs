// 서울 밖 성곽 준비용: 게임 월드 bbox(x0 z0 x1 z1, m)에 걸친 전국 매크로 도로 (public/korea/r_*.bin, korea-stream readRoadSlot과 같은 해석)
// 출력 형식은 dump-chunk-roads.mjs와 같다 ({c, w, flags, pts})
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [x0, z0, x1, z1] = process.argv.slice(2).map(Number);
const CS = 500, out = [], macro = new Map();
const getMacro = (gx, gz) => {
  const k = gx + '_' + gz;
  if (!macro.has(k)) {
    const f = path.join(ROOT, 'public/korea', `r_${k}.bin`);
    const u8 = fs.existsSync(f) ? zlib.inflateRawSync(fs.readFileSync(f)) : null;
    macro.set(k, u8 && u8.readUInt32LE(0) === 0x52524b53 ? u8 : null);
  }
  return macro.get(k);
};
for (let tx = Math.floor(x0 / CS); tx <= Math.floor(x1 / CS); tx++) for (let tz = Math.floor(z0 / CS); tz <= Math.floor(z1 / CS); tz++) {
  const u8 = getMacro(tx >> 5, tz >> 5); if (!u8) continue;
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), sl = ((tz & 31) << 5) | (tx & 31);
  const o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
  if (o1 <= o0 + 2) continue;
  let o = o0;
  const ox = tx * CS + 250, oz = tz * CS + 250, nr = dv.getUint16(o, true); o += 2;
  for (let k = 0; k < nr; k++) {
    const c = u8[o++], flags = u8[o++], w = dv.getUint16(o, true) * .1, np = dv.getUint16(o + 2, true), pts = []; o += 4;
    for (let i = 0; i < np; i++, o += 4) pts.push(Math.round((ox + dv.getInt16(o, true) * .1) * 100) / 100, Math.round((oz + dv.getInt16(o + 2, true) * .1) * 100) / 100);
    out.push({ c, w: Math.round(w * 10) / 10, flags, pts });
  }
}
process.stdout.write(JSON.stringify(out));
