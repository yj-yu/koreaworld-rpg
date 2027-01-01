// The roads the game draws outside Seoul (public/korea/r_{gx}_{gz}.bin, 16 km packs of 500 m slots), as segments in a 50 m grid.
// A pack is read the first time a query touches it. Segment: [ax, az, bx, bz, half width, class, flags].
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const CELL = 50, SLOT = 500;

export function gameRoads(root) {
  const dir = path.join(root, 'public/korea'), atlas = JSON.parse(fs.readFileSync(path.join(root, 'public/data/korea-atlas.json'), 'utf8'));
  const listed = new Set(), packs = new Map(), grid = new Map(), done = new Set();
  for (let i = 0; i < atlas.rTiles.length; i += 2) listed.add(atlas.rTiles[i] + '_' + atlas.rTiles[i + 1]);
  const pack = id => {
    if (!packs.has(id)) packs.set(id, listed.has(id) ? new Uint8Array(zlib.inflateRawSync(fs.readFileSync(path.join(dir, `r_${id}.bin`)))) : null);
    return packs.get(id);
  };
  const slot = (tx, tz) => {
    const key = tx + '_' + tz;
    if (done.has(key)) return;
    done.add(key);
    const u8 = pack((tx >> 5) + '_' + (tz >> 5));
    if (!u8) return;
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), s = ((tz & 31) << 5) | (tx & 31), end = dv.getUint32(8 + s * 4, true);
    let o = dv.getUint32(4 + s * 4, true);
    if (end <= o + 2) return;
    const ox = tx * SLOT + SLOT / 2, oz = tz * SLOT + SLOT / 2, roads = dv.getUint16(o, true);
    o += 2;
    for (let k = 0; k < roads; k++) {
      const c = u8[o], flags = u8[o + 1], hw = dv.getUint16(o + 2, true) * .05, n = dv.getUint16(o + 4, true);
      o += 6;
      let ax, az;
      for (let i = 0; i < n; i++, o += 4) {
        const bx = ox + dv.getInt16(o, true) * .1, bz = oz + dv.getInt16(o + 2, true) * .1;
        if (i && (ax !== bx || az !== bz)) {
          const seg = [ax, az, bx, bz, hw, c, flags];
          for (let gx = Math.floor(Math.min(ax, bx) / CELL); gx <= Math.floor(Math.max(ax, bx) / CELL); gx++)
            for (let gz = Math.floor(Math.min(az, bz) / CELL); gz <= Math.floor(Math.max(az, bz) / CELL); gz++) {
              const id = gx + ',' + gz;
              let cell = grid.get(id);
              if (!cell) grid.set(id, cell = []);
              cell.push(seg);
            }
        }
        ax = bx; az = bz;
      }
    }
  };
  return {
    // every segment with a grid cell inside the square of half side r around (x, z)
    // A segment is filed under the slot of its middle, so the slots around are read too: the answer must not depend on the queries before.
    near(x, z, r) {
      for (let tx = Math.floor((x - r) / SLOT) - 1; tx <= Math.floor((x + r) / SLOT) + 1; tx++) for (let tz = Math.floor((z - r) / SLOT) - 1; tz <= Math.floor((z + r) / SLOT) + 1; tz++) slot(tx, tz);
      const out = new Set();
      for (let gx = Math.floor((x - r) / CELL); gx <= Math.floor((x + r) / CELL); gx++)
        for (let gz = Math.floor((z - r) / CELL); gz <= Math.floor((z + r) / CELL); gz++) for (const s of grid.get(gx + ',' + gz) || []) out.add(s);
      return out;
    },
  };
}
