// How far a carriageway may reach to each side: buildings, railway tracks, landmark grounds and streets the survey does not know.
import { buildingRings, railLines, RAIL_CLEAR } from '../regional-footways/obstacles.mjs';
import { cellMap } from '../regional-decks/road-net.mjs';

const { abs, floor, ceil, max, min, hypot } = Math;
export const VERGE = 1.5; // metres kept between the kerb and what stands there: the narrow pavement of the builder
const PACK = 16000, CELL = 16, STEP = .75;

const within = (P, x, z) => { let odd = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) odd = !odd; return odd; };

// Buildings and tracks by place, one 16 km pack at a time, the last few kept.
export function standing(dir) {
  const packs = new Map(), CELLS = PACK / CELL;
  const load = (gx, gz) => {
    const homes = new Map(), rails = cellMap(8), put = (i, j, P) => { const k = i * CELLS + j, c = homes.get(k); if (c) c.push(P); else homes.set(k, [P]); };
    for (const P of buildingRings(dir, gx, gz)) {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let i = 0; i < P.length; i += 2) { x0 = min(x0, P[i]); x1 = max(x1, P[i]); z0 = min(z0, P[i + 1]); z1 = max(z1, P[i + 1]); }
      const X = gx * PACK, Z = gz * PACK;
      for (let i = floor((x0 - X) / CELL); i <= floor((x1 - X) / CELL); i++) for (let j = floor((z0 - Z) / CELL); j <= floor((z1 - Z) / CELL); j++) put(i, j, P);
    }
    for (const L of railLines(dir, gx, gz)) for (let i = 1; i < L.length; i++) {
      const [a, b] = [L[i - 1], L[i]], l = hypot(b[0] - a[0], b[1] - a[1]); if (l > 40) continue;
      for (let k = 0, n = max(1, ceil(l)); k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; rails.add(x, z, [x, z]); }
    }
    return { homes, rails };
  };
  return (x, z) => {
    const gx = floor(x / PACK), gz = floor(z / PACK), k = gx + '_' + gz;
    let p = packs.get(k);
    if (p) packs.delete(k); else p = load(gx, gz);
    packs.set(k, p); if (packs.size > 6) packs.delete(packs.keys().next().value);
    for (const P of p.homes.get(floor((x - gx * PACK) / CELL) * CELLS + floor((z - gz * PACK) / CELL)) || []) if (within(P, x, z)) return 'building';
    for (const [a, b] of p.rails.near(x, z, RAIL_CLEAR)) if (hypot(a - x, b - z) < RAIL_CLEAR) return 'rail';
    return null;
  };
}

// keepOut(x, z): grounds nobody may take. known(chain): the survey places this one itself, so it gives way by itself.
export function createRoom({ dir, index, keepOut, known }) {
  const stands = standing(dir);
  const street = (x, z, ux, uz, self, strict) => {
    for (const e of index.near(x, z, 16)) {
      if (e.ch === self || !strict && known(e.ch) || abs(e.ux * ux + e.uz * uz) < .85) continue;
      const dx = x - e.ax, dz = z - e.az, t = dx * e.ux + dz * e.uz; if (t < 0 || t > e.l) continue;
      if (abs(dz * e.ux - dx * e.uz) < e.ch.w / 2 + .3) return 'street';
    }
    return null;
  };
  // Metres from the axis to the right (side 1) or left (-1) that are free, looked for up to want. What the drawn road covers
  // already counts as free: a house inside today's kerb is not this fit's to move, but nothing gets closer.
  // strict: streets the survey knows count as well.
  return function free([x, z, ux, uz], half, side, want, self, why, strict = false) {
    const nx = -uz * side, nz = ux * side;
    for (let d = half + STEP; d <= want + VERGE; d += STEP) {
      const X = x + nx * d, Z = z + nz * d, hit = stands(X, Z) || (keepOut(X, Z) ? 'landmark' : null) || street(X, Z, ux, uz, self, strict);
      if (hit) { if (why) why[hit] = (why[hit] || 0) + 1; return max(half, d - STEP - VERGE); }
    }
    return want;
  };
}
