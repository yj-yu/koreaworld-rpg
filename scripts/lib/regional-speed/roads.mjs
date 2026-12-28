// The game's road lines outside Seoul, read from the nationwide tiles public/korea/r_<gx>_<gz>.bin (16 km, 32 x 32 slots of
// 500 m; the layout src/korea-stream.js reads). Read only. Slots that the Seoul map covers are skipped: Seoul has its own roads.
import { existsSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';

// Yields { tx, tz, c (class 0 expressway .. 4 back street), w (width, m), pts: [x, z, ...] } for every driving road, tile by tile.
export function* regionalRoads(root) {
  const json = f => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
  const { rTiles } = json('public/data/korea-atlas.json'), { chunks } = json('public/chunks/manifest.json');
  for (let t = 0; t < rTiles.length; t += 2) {
    const gx = rTiles[t], gz = rTiles[t + 1], file = new URL(`public/korea/r_${gx}_${gz}.bin`, root);
    if (!existsSync(file)) continue;
    const u8 = inflateRawSync(readFileSync(file)), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    for (let sl = 0; sl < 1024; sl++) {
      const tx = gx * 32 + (sl & 31), tz = gz * 32 + (sl >> 5), o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
      if (o1 <= o0 + 2 || chunks[tx + ',' + tz]) continue;
      let o = o0;
      const ox = tx * 500 + 250, oz = tz * 500 + 250, count = dv.getUint16(o, true); o += 2;
      for (let k = 0; k < count; k++) {
        const c = u8[o], w = dv.getUint16(o + 2, true) * .1, n = dv.getUint16(o + 4, true), pts = new Array(n * 2); o += 6;
        for (let i = 0; i < n * 2; i += 2, o += 4) { pts[i] = ox + dv.getInt16(o, true) * .1; pts[i + 1] = oz + dv.getInt16(o + 2, true) * .1; }
        if (c <= 4 && n >= 2) yield { tx, tz, c, w, pts };
      }
    }
  }
}
