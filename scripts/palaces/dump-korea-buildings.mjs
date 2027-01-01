// 서울 밖 문화유산 준비용: 게임 월드 bbox(x0 z0 x1 z1, m) 안 전국 매크로 건물(public/korea/m_*.bin, korea-stream readSlot과 같은 해석)
// 출력 형식은 dump-chunk-buildings.mjs와 같다 ({c: "kr:tx,tz", i, h, k, pts})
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
    const f = path.join(ROOT, 'public/korea', `m_${k}.bin`);
    const u8 = fs.existsSync(f) ? zlib.inflateRawSync(fs.readFileSync(f)) : null;
    macro.set(k, u8 && u8.readUInt32LE(0) === 0x42524b53 ? u8 : null);
  }
  return macro.get(k);
};
for (let tx = Math.floor(x0 / CS); tx <= Math.floor(x1 / CS); tx++) for (let tz = Math.floor(z0 / CS); tz <= Math.floor(z1 / CS); tz++) {
  const u8 = getMacro(tx >> 5, tz >> 5); if (!u8) continue;
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), sl = ((tz & 31) << 5) | (tx & 31);
  const o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
  if (o1 <= o0 + 2) continue;
  let o = o0;
  const cx0 = tx * CS, cz0 = tz * CS, dc = (q, b) => Math.round((b - 250 + q / 64) * 10) * .1;
  const nb = dv.getUint16(o, true); o += 2;
  for (let i = 0; i < nb; i++) {
    const hd = dv.getUint16(o, true), h8 = u8[o + 2], ay = u8[o + 3], nv = hd & 15, kd = hd >>> 4 & 7; o += 4;
    const h = h8 <= 180 ? Math.max(3.5, h8 * .5) : 90 + (h8 - 180) * 5;
    let pts;
    if (!nv) {
      const cx = dc(dv.getUint16(o, true), cx0), cz = dc(dv.getUint16(o + 2, true), cz0);
      const hw = u8[o + 4] * .25, hd2 = u8[o + 5] * .25, a = ay * Math.PI / 256, ux = Math.cos(a) * hw, uz = Math.sin(a) * hw, nx = -Math.sin(a) * hd2, nz = Math.cos(a) * hd2; o += 6;
      pts = [cx - ux - nx, cz - uz - nz, cx + ux - nx, cz + uz - nz, cx + ux + nx, cz + uz + nz, cx - ux + nx, cz - uz + nz];
    } else {
      pts = [];
      for (let k = 0; k < nv; k++, o += 4) pts.push(dc(dv.getUint16(o, true), cx0), dc(dv.getUint16(o + 2, true), cz0));
    }
    const P = pts.map(v => Math.round(v * 100) / 100);
    let cx = 0, cz = 0;
    for (let k = 0; k < P.length; k += 2) { cx += P[k]; cz += P[k + 1]; }
    cx /= P.length / 2; cz /= P.length / 2;
    if (cx >= x0 && cx <= x1 && cz >= z0 && cz <= z1) out.push({ c: `kr:${tx},${tz}`, i, h: Math.round(h * 10) / 10, k: kd, ri: hd >>> 8 & 15, pts: P });
  }
}
process.stdout.write(JSON.stringify(out));
