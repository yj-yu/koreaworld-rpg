// Buildings and shop signs of the regional tiles (public/korea/m_{gx}_{gz}.bin) by 500 m chunk, read only.
import fs from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { CHUNK, SKRB_MAGIC, HEST_BIT, decodeSlotRecords, pip } from '../../patch-korea-buildings-overture.mjs';
import { heightOf } from '../../apartment-heights.mjs';
import { tileOf, cellOf } from '../../../public/props-ext/building-names/codec.js';

const text = new TextDecoder();
const KEEP = 40; // inflated tiles held at once

/** [{ x, z, name }] after the buildings of a slot: x, z (u16, 1/64 m), two bytes of look, length, name. */
function signRows(tail, tx, tz) {
  const out = [];
  for (let k = 0, o = 1; k < (tail[0] || 0); k++) {
    const u = i => tail[o + i] | tail[o + i + 1] << 8, len = tail[o + 5];
    out.push({ x: tx * CHUNK - 250 + u(0) / 64, z: tz * CHUNK - 250 + u(2) / 64, name: text.decode(tail.subarray(o + 6, o + 6 + len)) });
    o += 6 + len;
  }
  return out;
}

/** chunk(tx, tz) -> { blds: [{ pts, h, est, k, tx, tz, x0, x1, z0, z1 }], signs } from the tile files in dir.
 * seoul: chunks of public/chunks/manifest.json, which the game draws from other files: the tiles count as empty there. */
export function regionalBlocks(dir, seoul) {
  const files = new Map(), cells = new Map(), none = { blds: [], signs: [] };
  const file = id => {
    if (!files.has(id)) {
      const f = new URL(`m_${id}.bin`, dir), u8 = fs.existsSync(f) ? inflateRawSync(fs.readFileSync(f)) : null;
      if (u8 && u8.readUInt32LE(0) !== SKRB_MAGIC) throw new Error('Not a building tile: ' + id);
      files.set(id, u8);
      if (files.size > KEEP) files.delete(files.keys().next().value);
    }
    return files.get(id);
  };
  const chunk = (tx, tz) => {
    const key = tx + ',' + tz;
    if (seoul[key]) return none;
    if (cells.has(key)) return cells.get(key);
    const u8 = file(tileOf(tx, tz)), sl = cellOf(tx, tz);
    const o0 = u8?.readUInt32LE(4 + sl * 4), o1 = u8?.readUInt32LE(8 + sl * 4);
    let out = none;
    if (u8 && o1 > o0 + 2) {
      const { recs, tail } = decodeSlotRecords(u8, o0, o1, tx, tz);
      out = { blds: recs.map(({ pts, h8, hdr, x0, x1, z0, z1 }) => ({ pts, h: heightOf(h8), est: !!(hdr & HEST_BIT), k: hdr >> 4 & 7, tx, tz, x0, x1, z0, z1 })), signs: signRows(tail, tx, tz) };
    }
    cells.set(key, out);
    return out;
  };
  /** Every building whose outline holds the point. A building near an edge can belong to the next chunk. */
  const at = (x, z) => {
    const tx = Math.floor(x / CHUNK), tz = Math.floor(z / CHUNK), out = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of chunk(tx + i, tz + j).blds) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pip(x, z, b.pts)) out.push(b);
    return out;
  };
  return { chunk, at };
}
