// Lane centres of the NGII HD road map as the game stores them (public/data/hd, HDR1): ground level driving lanes, each a
// short directed piece. Junction paths are in there too, so a piece counts for a road only where both run the same way.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const TILE = 2000, WIDTHS = [4, 3, 5, 5, 6, 6], LINKS = 4, STEP = 10;

// Points every 10 m along the lanes of one 2 km tile: { x, z, ux, uz, l } with l the metres it stands for.
export function* lanePoints(dir, i, j) {
  const file = join(dir, `${i}_${j}.bin`);
  if (!existsSync(file)) return;
  const b = readFileSync(file);
  if (b.readUInt32BE(0) !== 0x48445231) throw Error('Invalid HDR1 tile ' + file);
  const n = WIDTHS.map((_, k) => b.readUInt32LE(4 + 4 * k));
  let o = 28;
  for (let k = 0; k < LINKS; k++) o += 2 * WIDTHS[k] * n[k];
  for (let k = 0; k < n[LINKS]; k++, o += 12) {
    const x = i * TILE + b.readInt16LE(o) / 10, z = j * TILE + b.readInt16LE(o + 2) / 10;
    const dx = i * TILE + b.readInt16LE(o + 4) / 10 - x, dz = j * TILE + b.readInt16LE(o + 6) / 10 - z, len = Math.hypot(dx, dz);
    if (len < 1) continue;
    const m = Math.max(1, Math.round(len / STEP));
    for (let q = 0; q < m; q++) { const t = (q + .5) / m; yield { x: x + dx * t, z: z + dz * t, ux: dx / len, uz: dz / len, l: len / m }; }
  }
}
