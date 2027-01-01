// The hall beside Odongdo Lighthouse carries the 27.5 m of the tower in the
// building register and stood as a glass block taller than the lighthouse.
// The tower has its own footprint (27 m). Give the hall two storeys, 7.5 m like
// the house next to it, and the flag for an estimated height (header bit 12).
import fs from 'node:fs';
import zlib from 'node:zlib';

const file = new URL('../../public/korea/m_4_19.bin', import.meta.url), TX = 139, TZ = 626;
const u8 = zlib.inflateRawSync(fs.readFileSync(file)), slot = ((TZ & 31) << 5) | (TX & 31);
let o = u8.readUInt32LE(4 + slot * 4) + 2;
for (let i = 0; i < 4; i++) { const n = u8.readUInt16LE(o) & 15; o += 4 + (n ? n * 4 : 6); }
if ((u8.readUInt16LE(o) & 15) !== 11) throw new Error('Another building stands in this place of the tile');
if (u8[o + 2] === 15) console.log('already two storeys');
else if (u8[o + 2] !== 55) throw new Error('Unexpected height ' + u8[o + 2] / 2);
else {
  u8[o + 2] = 15;
  u8.writeUInt16LE(u8.readUInt16LE(o) | 1 << 12, o);
  fs.writeFileSync(file, zlib.deflateRawSync(u8, { level: 9 }));
  console.log('Odongdo hall 27.5 m -> 7.5 m');
}
