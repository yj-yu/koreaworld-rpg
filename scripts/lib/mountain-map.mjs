// Footprints of the regional building map (public/korea/m_*.bin, SKRB) near a point, for tests and for finding a shelter on its ridge.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { regionPack } from '../../src/region-pack.js';
const DIR = new URL('../../public/korea/', import.meta.url), packs = new Map(), { floor, hypot, max, min } = Math;
function pack(gx, gz) {
  const k = `${gx}_${gz}`; if (!packs.has(k)) { const f = new URL(`m_${k}.bin`, DIR); let p = null; if (fs.existsSync(f)) { const u = zlib.inflateRawSync(fs.readFileSync(f)); p = regionPack(u.buffer.slice(u.byteOffset, u.byteOffset + u.length), true); } packs.set(k, p); }
  return packs.get(k);
}
function* cell(tx, tz) {
  const m = pack(tx >> 5, tz >> 5); if (!m) return;
  const { dv, u8 } = m, slot = (tz & 31) << 5 | tx & 31, end = dv.getUint32(8 + slot * 4, true), at = (q, o) => o - 250 + q / 64; let o = dv.getUint32(4 + slot * 4, true); if (end <= o + 2) return;
  const n = dv.getUint16(o, true); o += 2;
  for (let i = 0; i < n; i++) {
    const corners = u8[o] & 15, h = u8[o + 2] * .5; o += 4;
    if (!corners) { yield { x: at(dv.getUint16(o, true), tx * 500), z: at(dv.getUint16(o + 2, true), tz * 500), w: u8[o + 4] / 2, d: u8[o + 5] / 2, h }; o += 6; continue; }
    const X = [], Z = []; for (let j = 0; j < corners; j++, o += 4) { X.push(at(dv.getUint16(o, true), tx * 500)); Z.push(at(dv.getUint16(o + 2, true), tz * 500)); }
    yield { x: X.reduce((a, b) => a + b) / corners, z: Z.reduce((a, b) => a + b) / corners, w: max(...X) - min(...X), d: max(...Z) - min(...Z), h };
  }
}
export const readRegion = {
  /** Buildings whose middle lies within r of (x, z), nearest first: [{ x, z, w, d, h, off }] */
  buildings(x, z, r) { const out = []; for (let i = floor((x - r) / 500); i <= floor((x + r) / 500); i++) for (let j = floor((z - r) / 500); j <= floor((z + r) / 500); j++) for (const b of cell(i, j)) { const off = hypot(b.x - x, b.z - z); if (off < r) out.push({ ...b, off }); } return out.sort((a, b) => a.off - b.off); },
};
