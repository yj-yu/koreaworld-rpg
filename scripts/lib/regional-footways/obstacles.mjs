// What a widened footway may not run into: buildings, other carriageways, railway tracks and water, all as the game has them.
import { existsSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { join } from 'node:path';
import { cellMap } from '../regional-decks/road-net.mjs';

const { cos, sin, PI, hypot, max, min, ceil } = Math;
export const RAIL_CLEAR = 2.6; // metres from the track's middle: half a train and the ballast shoulder (estimate)

// Building outlines of one 16 km pack (SKRB, public/korea/m_*.bin), as flat rings.
export function* buildingRings(dir, gx, gz) {
  const file = join(dir, `m_${gx}_${gz}.bin`);
  if (!existsSync(file)) return;
  const b = inflateRawSync(readFileSync(file));
  for (let k = 0; k < 1024; k++) {
    let o = b.readUInt32LE(4 + k * 4);
    if (b.readUInt32LE(8 + k * 4) <= o + 2) continue;
    const ox = (gx * 32 + (k & 31)) * 500 - 250, oz = (gz * 32 + (k >> 5)) * 500 - 250, n = b.readUInt16LE(o);
    o += 2;
    for (let i = 0; i < n; i++) {
      const nv = b[o] & 15, a = b[o + 3] * PI / 256, P = [];
      o += 4;
      if (nv) for (let v = 0; v < nv; v++, o += 4) P.push(ox + b.readUInt16LE(o) / 64, oz + b.readUInt16LE(o + 2) / 64);
      else {
        const x = ox + b.readUInt16LE(o) / 64, z = oz + b.readUInt16LE(o + 2) / 64, w = b[o + 4] / 4, d = b[o + 5] / 4;
        for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(x + p * w * cos(a) - q * d * sin(a), z + p * w * sin(a) + q * d * cos(a));
        o += 6;
      }
      yield P;
    }
  }
}

export function railLines(dir, gx, gz) {
  const file = join(dir, `rw_${gx}_${gz}.json`), out = [];
  if (!existsSync(file)) return out;
  for (const [, q] of JSON.parse(readFileSync(file)).t || []) {
    let x = 0, z = 0; const P = [];
    for (let i = 0; i < q.length; i += 3) { x += q[i]; z += q[i + 1]; if ((q[i + 2] & 3) !== 1) P.push([x / 10, z / 10]); } // state 1: on a viaduct
    out.push(P);
  }
  return out;
}

const within = (P, x, z) => { let odd = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) odd = !odd; return odd; };

export function obstacles(roads) {
  const homes = cellMap(24), rails = cellMap(8);
  return {
    addBuildings(rings) { for (const P of rings) {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let i = 0; i < P.length; i += 2) { x0 = min(x0, P[i]); x1 = max(x1, P[i]); z0 = min(z0, P[i + 1]); z1 = max(z1, P[i + 1]); }
      for (let x = Math.floor(x0 / 24); x <= Math.floor(x1 / 24); x++) for (let z = Math.floor(z0 / 24); z <= Math.floor(z1 / 24); z++) homes.add(x * 24 + 1, z * 24 + 1, P);
    } },
    addRails(lines) { for (const P of lines) for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], l = hypot(b[0] - a[0], b[1] - a[1]); if (l > 40) continue; const n = max(1, ceil(l)); for (let k = 0; k < n; k++) rails.add(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } },
    // What stands at this point: 'road', 'building', 'rail' or null.
    at(x, z, self) {
      if (roads.over(x, z, .35, self)) return 'road';
      for (const P of homes.near(x, z, 0)) if (within(P, x, z)) return 'building';
      for (const [a, b] of rails.near(x, z, RAIL_CLEAR)) if (hypot(a - x, b - z) < RAIL_CLEAR) return 'rail';
      return null;
    },
  };
}

// The widest band of at most w metres from the kerb with nothing in it, and what stopped it.
export function clamped(blocks, { x, z, nx, nz, half }, w, self) {
  for (let d = .5; ; d = min(w, d + .5)) {
    const hit = blocks.at(x + nx * (half + d), z + nz * (half + d), self);
    if (hit) return [max(0, d - .5), hit];
    if (d >= w) return [w, null];
  }
}
