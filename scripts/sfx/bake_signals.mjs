// Seoul's official list of acoustic pedestrian signals (Seoul Open Data Plaza OA-15543, shapefile A073_P) to public/sfx/street/signals.bin.
// usage: node scripts/sfx/bake_signals.mjs path/to/A073_P.dbf   (only the .dbf of the download is needed)
// Layout, little endian: 'SIG1', u16 cells, then per cell i8 cx, i8 cz, u16 n (cells of 1024 m in game metres), then all points as u8 x, u8 z in steps of 4 m
import { readFileSync, writeFileSync } from 'node:fs';
import { tmToLatLon } from '../lib/tm5186.mjs';

const b = readFileSync(process.argv[2]), n = b.readUInt32LE(4), head = b.readUInt16LE(8), row = b.readUInt16LE(10), at = {};
for (let o = 32, p = 1; b[o] !== 13; o += 32) { at[b.toString('latin1', o, o + 11).split('\0')[0]] = [p, b[o + 16]]; p += b[o + 16]; }
const num = (i, k) => Number(b.toString('latin1', head + i * row + at[k][0], head + i * row + at[k][0] + at[k][1]));
const cells = new Map(); let used = 0;
for (let i = 0; i < n; i++) {
  const X = num(i, 'XCE'), Y = num(i, 'YCE');
  if (b[head + i * row] === 0x2a || !(X > 1e5 && Y > 4e5)) continue; // deleted, or no position in the list
  const [lat, lon] = tmToLatLon(X, Y), x = (lon - 126.978) * 88237.38064104556, z = -(lat - 37.5665) * 110950, cx = Math.floor(x / 1024), cz = Math.floor(z / 1024), key = `${cx},${cz}`;
  if (!cells.has(key)) cells.set(key, new Set());
  cells.get(key).add(Math.floor((x - cx * 1024) / 4) << 8 | Math.floor((z - cz * 1024) / 4)); used++;
}
const list = [...cells].map(([k, s]) => [...k.split(',').map(Number), [...s].sort((p, q) => p - q)]).sort((p, q) => p[1] - q[1] || p[0] - q[0]);
const total = list.reduce((s, c) => s + c[2].length, 0), out = Buffer.alloc(6 + list.length * 4 + total * 2);
out.write('SIG1', 0, 'latin1'); out.writeUInt16LE(list.length, 4);
let o = 6; for (const [cx, cz, p] of list) { out.writeInt8(cx, o); out.writeInt8(cz, o + 1); out.writeUInt16LE(p.length, o + 2); o += 4; }
for (const [, , p] of list) for (const v of p) { out[o++] = v >> 8; out[o++] = v & 255; }
writeFileSync(new URL('../../public/sfx/street/signals.bin', import.meta.url), out);
console.log(`${n} rows, ${used} with a position, ${total} after merging devices within 4 m, ${list.length} cells, ${out.length} bytes`);
