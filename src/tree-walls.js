// Trees next to buildings. The tree lists know nothing of the walls, so some trunks stand against a facade or inside it, and crowns
// pass through the glass. A trunk inside a building goes, one closer than GAP steps back from the wall, and a crown that would reach
// the wall is pruned narrow, as Korean street trees are. How far each one is pruned is an estimate.
const GAP = 1.6, REACH = 6, CELL = 16;
const CROWN = .47; // crown radius as a share of the tree's width scale

// Width factor of a crown of radius r whose trunk stands d metres from the wall.
export const crownFit = (d, r) => d >= r ? 1 : Math.max(.5, d / r);

// Nearest point of the outline P to (x, z), and whether (x, z) lies inside: [distance, nx, nz], negative distance inside.
export function wallAt(x, z, P) {
  let best = Infinity, nx = 0, nz = 0, inside = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const ax = P[j], az = P[j + 1], bx = P[i], bz = P[i + 1], dx = bx - ax, dz = bz - az;
    if ((bz > z) !== (az > z) && x < (ax - bx) * (z - bz) / (az - bz) + bx) inside = !inside;
    const l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
    const ox = x - ax - t * dx, oz = z - az - t * dz, d = Math.hypot(ox, oz);
    if (d < best) { best = d; nx = ox / (d || 1); nz = oz / (d || 1); }
  }
  return [inside ? -best : best, nx, nz];
}

// Fits the instance matrices of one tile (16 numbers each, compacted in place) to the buildings of that tile. A generator, so a dense
// tile can be spread over frames. Returns the array, shorter when trees were dropped.
export function* fitTreesToWalls(a, buildings) {
  if (!a?.length || !buildings?.length) return a;
  // Dense city blocks can have hundreds of buildings and just one tree.
  // For a handful of trunks, keep only nearby walls in their original order.
  // Include a full step away from a wall for the second lookup in a narrow gap.
  const few = a.length <= 8 * 16 ? [] : null;
  const cells = few ? null : new Map(), key = (i, j) => i * 65536 + j;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  if (few) {
    for (let i = 12; i < a.length; i += 16) {
      x0 = Math.min(x0, a[i]); x1 = Math.max(x1, a[i]);
      z0 = Math.min(z0, a[i + 2]); z1 = Math.max(z1, a[i + 2]);
    }
    x0 -= REACH + GAP; x1 += REACH + GAP;
    z0 -= REACH + GAP; z1 += REACH + GAP;
  }
  let work = 0, out = 0;
  for (const b of buildings) {
    if (!b.pts || b.pts.length < 6 || b.tank || b.ledge || b.bx !== undefined) continue;
    if (few) {
      if (b.x1 >= x0 && b.x0 <= x1 && b.z1 >= z0 && b.z0 <= z1) few.push(b);
    } else {
      for (let i = Math.floor((b.x0 - REACH) / CELL); i <= Math.floor((b.x1 + REACH) / CELL); i++)
        for (let j = Math.floor((b.z0 - REACH) / CELL); j <= Math.floor((b.z1 + REACH) / CELL); j++) {
          const k = key(i, j), c = cells.get(k);
          if (c) c.push(b); else cells.set(k, [b]);
        }
    }
    if (!(++work & 63)) yield;
  }
  const nearest = (x, z) => {
    let w = null;
    for (const b of few || cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []) {
      if (x < b.x0 - REACH || x > b.x1 + REACH || z < b.z0 - REACH || z > b.z1 + REACH) continue;
      const q = wallAt(x, z, b.pts);
      if (!w || q[0] < w[0]) w = q;
    }
    return w;
  };
  for (let i = 0; i < a.length; i += 16) {
    if (!(++work & 63)) yield;
    let x = a[i + 12], z = a[i + 14], w = nearest(x, z);
    if (w && w[0] < GAP) {
      if (w[0] < 0) continue;
      x += w[1] * (GAP - w[0]); z += w[2] * (GAP - w[0]);
      w = nearest(x, z);
      if (w && w[0] < GAP - .3) continue; // a gap between two buildings: no room for a tree
    }
    const fit = w ? crownFit(w[0], CROWN * Math.hypot(a[i], a[i + 2])) : 1;
    if (out !== i) a.copyWithin(out, i, i + 16);
    a[out + 12] = x; a[out + 14] = z;
    for (const k of [0, 2, 8, 10]) a[out + k] *= fit;
    out += 16;
  }
  return out === a.length ? a : a.subarray(0, out);
}

// No street tree within 10 m of a signal mast: its crown would hide the lights and the street name plates from the drivers coming
// up to it. Real districts leave or cut such a gap too; the distance here is an estimate.
export const clearOfSignals = (trees, poles) => poles.length ? trees.filter(t => !poles.some(p => (p.x - t.x) ** 2 + (p.z - t.z) ** 2 < 100)) : trees;
