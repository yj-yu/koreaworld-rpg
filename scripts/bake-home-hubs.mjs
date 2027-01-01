#!/usr/bin/env node
// [BLDG-A] V53 residential cells of Busan and Daegu for evening home deliveries (public/traffic-ext/freight.js 'meal' bikes and box
//   vans, 18 to 22 h): public/korea m_ tile buildings (scripts/build-korea-buildings.mjs kind 1 apartments, 2 houses; others count as
//   non-residential) in 250 m cells inside the two metropolitan city boxes. A cell is kept when its estimated households (footprint x
//   floors / 85 m2 for apartments, / 100 m2 for houses; floor 2.95 or 3.05 m) are HOME_MIN or more and residential buildings are half or
//   more of the cell's building floor area. The point is the residential footprint centroid. Households, boxes and thresholds are
//   estimated (no household counts per cell).
// Output public/data/home-hubs.bin: 'HOME' (u32 LE 0x454d4f48), count u32, per cell x i32, z i32 (m, Seoul origin world), households / 20 u8
//   (sorted by x, then z)
// Usage: node scripts/bake-home-hubs.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/data/home-hubs.bin'), CHECK = process.argv.includes('--check');
const CELL = 250, HOME_MIN = 400;
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
// metropolitan city boxes [lat0, lon0, lat1, lon1]: Busan, Daegu
const BOX = [[34.88, 128.76, 35.40, 129.31], [35.70, 128.35, 36.05, 128.78]];
const inBox = (x, z) => { const la = O.lat - z / O.kz, lo = O.lon + x / O.kx; return BOX.some(([a, b, c, d]) => la >= a && la <= c && lo >= b && lo <= d); };
const tilesIn = new Set();
for (const [a, b, c, d] of BOX) {
  const x0 = (b - O.lon) * O.kx, x1 = (d - O.lon) * O.kx, z0 = (O.lat - c) * O.kz, z1 = (O.lat - a) * O.kz;
  for (let tx = Math.floor((x0 + 250) / 500); tx <= Math.floor((x1 + 250) / 500); tx++) for (let tz = Math.floor((z0 + 250) / 500); tz <= Math.floor((z1 + 250) / 500); tz++) tilesIn.add((tx >> 5) + ',' + (tz >> 5));
}
const C = new Map();
let blds = 0;
for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^m_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
  const [, GX, GZ] = f.match(/^m_(-?\d+)_(-?\d+)/).map(Number);
  if (!tilesIn.has(GX + ',' + GZ)) continue;
  const m = zlib.inflateRawSync(fs.readFileSync(path.join(ROOT, 'public/korea', f)));
  for (let sl = 0; sl < 1024; sl++) {
    const o0 = m.readUInt32LE(4 + sl * 4), o1 = m.readUInt32LE(8 + sl * 4); if (o1 <= o0 + 2) continue;
    const tx = GX * 32 + (sl & 31), tz = GZ * 32 + (sl >> 5), bx = tx * 500 - 250, bz = tz * 500 - 250; let o = o0; const nb = m.readUInt16LE(o); o += 2;
    for (let k = 0; k < nb; k++) {
      const hd = m.readUInt16LE(o), h8 = m[o + 2], nv = hd & 15, kd = hd >>> 4 & 7; o += 4;
      const h = h8 <= 180 ? Math.max(3.5, h8 * .5) : 90 + (h8 - 180) * 5;
      let cx = 0, cz = 0, a = 0;
      if (!nv) { cx = bx + m.readUInt16LE(o) / 64; cz = bz + m.readUInt16LE(o + 2) / 64; a = m[o + 4] * .5 * m[o + 5] * .5; o += 6; }
      else {
        const P = []; for (let i = 0; i < nv; i++, o += 4) P.push([bx + m.readUInt16LE(o) / 64, bz + m.readUInt16LE(o + 2) / 64]);
        for (let i = 0; i < nv; i++) { const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % nv]; a += x0 * z1 - x1 * z0; cx += x0; cz += z0; }
        a = Math.abs(a / 2); cx /= nv; cz /= nv;
      }
      if (!inBox(cx, cz)) continue;
      const res = kd === 1 || kd === 2, fl = Math.max(1, Math.round(h / (kd === 1 ? 2.95 : 3.05))), floor = a * fl;
      const key = Math.floor(cx / CELL) + ',' + Math.floor(cz / CELL), c = C.get(key) || C.set(key, [0, 0, 0, 0, 0, 0]).get(key);
      // [sum x a, sum z a, residential footprint, households, residential floor area, other floor area]
      if (res) { c[0] += cx * a; c[1] += cz * a; c[2] += a; c[3] += floor / (kd === 1 ? 85 : 100); c[4] += floor; } else c[5] += floor;
      blds++;
    }
  }
}
const hubs = [];
for (const c of C.values()) {
  if (c[3] >= HOME_MIN && c[4] >= c[5]) hubs.push([Math.round(c[0] / c[2]), Math.round(c[1] / c[2]), Math.min(255, Math.round(c[3] / 20))]);
}
hubs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const b = Buffer.alloc(8 + hubs.length * 9);
b.writeUInt32LE(0x454d4f48, 0); b.writeUInt32LE(hubs.length, 4);
hubs.forEach(([x, z, n], i) => { b.writeInt32LE(x, 8 + i * 9); b.writeInt32LE(z, 12 + i * 9); b[16 + i * 9] = n; });
if (CHECK) { const ok = fs.existsSync(OUT) && fs.readFileSync(OUT).equals(b); console.log(`[home-hubs] --check: ${ok ? 'same' : 'differs'}`); process.exit(ok ? 0 : 1); }
fs.writeFileSync(OUT, b);
const city = h => O.lat - h[1] / O.kz > 35.5 ? 1 : 0;
console.log(`[home-hubs] ${blds} buildings in the Busan and Daegu boxes, ${hubs.length} residential cells (Busan ${hubs.filter(h => !city(h)).length}, Daegu ${hubs.filter(city).length}), ${b.length} B -> public/data/home-hubs.bin, estimated`);
