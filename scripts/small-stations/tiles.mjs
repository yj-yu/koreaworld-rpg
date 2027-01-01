// 전국 건물 타일(public/korea/m_*.bin)에서 한 칸의 건물을 바이트 자리와 함께 읽고, 높이만 바꿔 다시 쓴다.
//   형식은 src/korea-stream.js readSlot과 같다: 건물마다 [u16 머리(점 수, 종류, 추정), u8 높이, u8 방향][좌표]. 높이 칸은 180까지 0.5 m 단위
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
const at = (q, base) => base - 250 + q / 64;
export class Tiles {
  constructor(dir) { this.dir = dir; this.map = new Map(); this.dirty = new Set(); }
  tile(gx, gz) { const k = gx + '_' + gz; if (!this.map.has(k)) { const f = path.join(this.dir, `m_${k}.bin`); this.map.set(k, fs.existsSync(f) ? zlib.inflateRawSync(fs.readFileSync(f)) : null); } return this.map.get(k); }
  /** 500 m 칸의 건물 [{ P, kind, h, est, ref }] */
  buildings(tx, tz) {
    const gx = tx >> 5, gz = tz >> 5, m = this.tile(gx, gz); if (!m) return []; const sl = ((tz & 31) << 5) | (tx & 31); let o = m.readUInt32LE(4 + sl * 4); const end = m.readUInt32LE(8 + sl * 4); if (end <= o + 2) return [];
    const n = m.readUInt16LE(o), cx0 = tx * 500, cz0 = tz * 500, out = []; o += 2;
    for (let k = 0; k < n; k++) {
      const hd = m.readUInt16LE(o), nv = hd & 15, h8 = m[o + 2], ay = m[o + 3], ref = { key: gx + '_' + gz, o: o + 2 }, P = []; o += 4;
      if (nv) for (let i = 0; i < nv; i++, o += 4) P.push(at(m.readUInt16LE(o), cx0), at(m.readUInt16LE(o + 2), cz0));
      else { const cx = at(m.readUInt16LE(o), cx0), cz = at(m.readUInt16LE(o + 2), cz0), hw = m[o + 4] * .25, hh = m[o + 5] * .25, a = ay * Math.PI / 256, ux = Math.cos(a) * hw, uz = Math.sin(a) * hw, nx = -Math.sin(a) * hh, nz = Math.cos(a) * hh; o += 6; P.push(cx - ux - nx, cz - uz - nz, cx + ux - nx, cz + uz - nz, cx + ux + nx, cz + uz + nz, cx - ux + nx, cz - uz + nz); }
      out.push({ P, kind: hd >>> 4 & 7, h: h8 <= 180 ? Math.max(3.5, h8 * .5) : 90 + (h8 - 180) * 5, est: hd >> 12 & 1, ref });
    }
    return out;
  }
  setHeight(ref, h) { this.map.get(ref.key)[ref.o] = Math.round(h * 2); this.dirty.add(ref.key); }
  save() { for (const k of this.dirty) fs.writeFileSync(path.join(this.dir, `m_${k}.bin`), zlib.deflateRawSync(this.map.get(k), { level: 9 })); return this.dirty.size; }
}
