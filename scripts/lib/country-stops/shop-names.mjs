// Names of the shops and firms on the buildings of the regional tiles (public/korea/m_*.bin, the last part of a slot; format: src/korea-stream.js readSlot).
// They tell which building is a bath house. Source: Overture Maps places.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIR = path.resolve(import.meta.dirname, '../../../public/korea');
const files = new Map();

function tile(gx, gz) {
  const k = gx + '_' + gz;
  if (!files.has(k)) {
    const f = path.join(DIR, `m_${k}.bin`);
    files.set(k, fs.existsSync(f) ? zlib.inflateRawSync(fs.readFileSync(f)) : null);
  }
  return files.get(k);
}

/** [{ x, z, name }] of a 500 m chunk */
function namesOf(tx, tz) {
  const m = tile(tx >> 5, tz >> 5);
  if (!m) return [];
  const slot = ((tz & 31) << 5) | (tx & 31);
  let o = m.readUInt32LE(4 + slot * 4);
  const end = m.readUInt32LE(8 + slot * 4);
  if (end <= o + 2) return [];
  const buildings = m.readUInt16LE(o);
  o += 2;
  for (let k = 0; k < buildings; k++) {
    const corners = m.readUInt16LE(o) & 15;
    o += 4 + (corners ? corners * 4 : 6);
  }
  const out = [];
  const count = o < end ? m[o++] : 0;
  for (let k = 0; k < count && o + 6 <= end; k++) {
    const long = m[o + 5];
    out.push({ x: tx * 500 - 250 + m.readUInt16LE(o) / 64, z: tz * 500 - 250 + m.readUInt16LE(o + 2) / 64, name: m.toString('utf8', o + 6, o + 6 + long) });
    o += 6 + long;
  }
  return out;
}

export function shopNames(x, z, r) {
  const out = [];
  for (let tx = Math.floor((x - r) / 500); tx <= Math.floor((x + r) / 500); tx++) {
    for (let tz = Math.floor((z - r) / 500); tz <= Math.floor((z + r) / 500); tz++) out.push(...namesOf(tx, tz).filter(s => Math.hypot(s.x - x, s.z - z) < r));
  }
  return out;
}
