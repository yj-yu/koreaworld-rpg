// The ground of the Han River banks as the game draws it: terrain tiles after dryHanBank (src/streamer.js), split into the same triangles.
// hanGround(root) -> { ground(x, z) height in metres, wet(x, z) water cover, dry(x, z, r) the whole foot of radius r stands above the water (3.55 m) }
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, fineHeight, quadFlip, quadH } from '../../src/chunk-format.js';
import { setHanRiverData } from '../../src/hanriver.js';
import { dryHanBank } from '../../src/streamer.js';

export const DRY = 3.8;
// plane: only the 10 m heights, without the 1 m patches laid over them
export function hanGround(root, plane) {
  const { floor, round } = Math, tiles = new Map(); setHanRiverData(JSON.parse(fs.readFileSync(path.join(root, 'public/data/han-river.json'), 'utf8')));
  const tileAt = (x, z) => {
    const k = floor(x / 1000) + '_' + floor(z / 1000);
    if (!tiles.has(k)) { const f = path.join(root, `public/chunks/height_${k}.bin`); let t = null; if (fs.existsSync(f)) { const b = fs.readFileSync(f); t = dryHanBank(decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), 1)); } tiles.set(k, t); }
    return tiles.get(k);
  };
  const ground = (x, z) => { const t = tileAt(x, z); if (!t) return NaN; const near = plane ? undefined : fineHeight(t, x, z); if (near !== undefined) return near; const u = (x - t.x0) / t.cell, v = (z - t.z0) / t.cell, i = floor(u), j = floor(v), q = j * t.n + i, h = t.heights; return quadH(h[q], h[q + 1], h[q + t.n], h[q + t.n + 1], u - i, v - j, quadFlip(h, t.cover, q, t.n)); };
  const wet = (x, z) => { const t = tileAt(x, z); return !t || t.cover[round((z - t.z0) / t.cell) * t.n + round((x - t.x0) / t.cell)] === 3; };
  const dry = (x, z, r) => !wet(x, z) && [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => ground(x + a, z + b) > DRY);
  return { ground, wet, dry, tileAt };
}
