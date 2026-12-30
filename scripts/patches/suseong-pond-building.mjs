// Suseong pond in Daegu carried one building record standing in open water: a 48.5 m by 61 m box, 13.5 m high,
// centred near 35.82791 N, 128.61582 E. All four corners lie inside the OpenStreetMap lake outline
// (relation 18080662, outer way 481769937), the nearest shore is 44 m away, and the only islet of the pond
// (way 941489821) is about 395 m to the east. Neither OpenStreetMap nor Overture Maps 2026-11-18.0 has a building
// there. The record's own source is not kept in the tile, so it is removed here and nothing is put in its place.
// The record is matched by its exact bytes, so a rebuilt tile with another building in that place stops the script.
import fs from 'node:fs';
import zlib from 'node:zlib';

const file = new URL('../../public/korea/m_9_12.bin', import.meta.url), TX = 289, TZ = 385;
const RECORD = Buffer.from('30041b7fcf4298a17a5f', 'hex'); // rectangle, kind 3, 13.5 m, centre (144517.2, 192896.4) in world metres
const u8 = zlib.inflateRawSync(fs.readFileSync(file)), slot = ((TZ & 31) << 5) | (TX & 31);
if (u8.readUInt32LE(0) !== 0x42524b53) throw new Error('Not a building tile');
const o0 = u8.readUInt32LE(4 + slot * 4), o1 = u8.readUInt32LE(8 + slot * 4), n = u8.readUInt16LE(o0);
let o = o0 + 2, at = -1;
for (let i = 0; i < n; i++) {
  const len = 4 + ((u8.readUInt16LE(o) & 15) * 4 || 6);
  if (len === RECORD.length && u8.subarray(o, o + len).equals(RECORD)) {
    if (at >= 0) throw new Error('The record appears twice');
    at = o;
  }
  o += len;
}
if (o > o1) throw new Error('The building list runs past its slot');
if (at < 0) console.log('already removed');
else {
  const out = Buffer.concat([u8.subarray(0, at), u8.subarray(at + RECORD.length)]);
  out.writeUInt16LE(n - 1, o0);
  // Slots are stored in order, so every later offset moves back by the length of the record.
  for (let i = slot + 1; i <= 1024; i++) {
    const v = u8.readUInt32LE(4 + i * 4);
    if (v < o1) throw new Error('Slots are not stored in order');
    out.writeUInt32LE(v - RECORD.length, 4 + i * 4);
  }
  fs.writeFileSync(file, zlib.deflateRawSync(out, { level: 9 }));
  console.log(`Suseong pond: removed the building in the water (${n} -> ${n - 1} buildings in chunk ${TX}, ${TZ})`);
}
