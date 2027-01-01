// Where the ground of the Yeouido survey (YDM1 patches, 2,601 numbers each, scripts/yeouido_ngii.py) or the interchange fitted to it is drawn.
// The 10 m plane below keeps the heights that survey was joined to, so the steps that grade the river banks leave it alone.
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile } from '../../src/chunk-decode.js';
const HARYU = [-6260, -5880, 3550, 3990], { floor } = Math;
export function yeouidoGround(root) {
  const set = new Set(), dir = path.join(root, 'public/chunks');
  for (let i = -8; i <= -2; i++) for (let j = 2; j <= 7; j++) { const f = path.join(dir, `height_${i}_${j}.bin`); if (!fs.existsSync(f)) continue; for (const [k, h] of decodeTerrainTile(fs.readFileSync(f)).fine || []) if (h.length === 2601) set.add(k); }
  const under = (x, z) => set.has(floor(x / 50) * 2048 + floor(z / 50));
  return (x, z) => x >= HARYU[0] && x <= HARYU[1] && z >= HARYU[2] && z <= HARYU[3] || under(x, z) || under(x - 1, z) || under(x, z - 1) || under(x - 1, z - 1);
}
