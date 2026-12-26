// The ground roads of public/korea/r_*.bin that can have a pavement, with rows across them, and which road a place belongs to.
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { join } from 'node:path';
import { cellMap, walk } from '../regional-decks/road-net.mjs';
import { slotKey, slotRange, slotRoads } from '../../../public/structs/footways/slot.js';

const { abs, max, min, hypot } = Math;
export const STEP = 4;
// The builder of the roads lays no pavement on expressways, decks, tunnels and routed ramps (src/chunk-worker.js).
export const walkable = ({ c, flags }) => c >= 1 && c <= 4 && !(flags & 1) && !(flags >= 48 && flags < 128);
const ground = ({ c, flags }) => c <= 5 && !(flags & 1) && flags >> 6 !== 1;

// One 16 km pack: [{ tx, tz, key, roads }]
export function roadCells(dir, gx, gz) {
  const raw = inflateRawSync(readFileSync(join(dir, `r_${gx}_${gz}.bin`))), u8 = new Uint8Array(raw), dv = new DataView(u8.buffer), out = [];
  for (let k = 0; k < 1024; k++) {
    const tx = gx * 32 + (k & 31), tz = gz * 32 + (k >> 5), [a, b] = slotRange(dv, tx, tz);
    if (b > a + 2) out.push({ tx, tz, key: slotKey(u8, a, b), roads: slotRoads(dv, a, b, tx, tz) });
  }
  return out;
}

export const rowsOf = P => walk(P.flat(), STEP).map(([x, z, ux, uz, s]) => ({ x, z, ux, uz, s }));

// Carriageways by place: over(x, z, pad, self) is the first other road whose asphalt (and pad) covers the point.
export function carriageways(cells) {
  const at = cellMap(32);
  for (const { roads } of cells) for (const r of roads) if (ground(r)) for (let i = 1; i < r.P.length; i++) {
    const [ax, az] = r.P[i - 1], [bx, bz] = r.P[i], l = hypot(bx - ax, bz - az), n = max(1, Math.ceil(l / 16)), e = [r, ax, az, bx - ax, bz - az, l];
    let last;
    if (l < .05) continue;
    for (let k = 0; k <= n; k++) { const x = ax + e[3] * k / n, z = az + e[4] * k / n, c = Math.floor(x / 32) + ',' + Math.floor(z / 32); if (c !== last) at.add(x, z, e); last = c; }
  }
  const dist = ([, ax, az, dx, dz, l], x, z) => { const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))); return hypot(x - ax - dx * t, z - az - dz * t); };
  return {
    over(x, z, pad, self) { for (const e of at.near(x, z, 16)) if (e[0] !== self && !joins(e[0], self) && dist(e, x, z) < e[0].w / 2 + pad) return e[0]; return null; },
    // Whether a road running the same way is closer to the point than self, whose edge is d metres away.
    nearer(x, z, ux, uz, d, self) {
      for (const e of at.near(x, z, 16)) if (e[0] !== self && e[0].c <= 4 && abs(e[3] * ux + e[4] * uz) > .85 * e[5] && !joins(e[0], self) && dist(e, x, z) - e[0].w / 2 < d - .2) return true;
      return false;
    },
  };
}
// The same street goes on in the next record.
const same = (a, b) => abs(a[0] - b[0]) + abs(a[1] - b[1]) < .5;
const joins = (a, b) => abs(a.w - b.w) < .3 && [a.P[0], a.P.at(-1)].some(p => same(p, b.P[0]) || same(p, b.P.at(-1)));
