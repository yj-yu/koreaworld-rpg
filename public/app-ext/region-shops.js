// Which buildings outside Seoul open onto the street with a shop front: those with a registered shop. The list the worker reads for Seoul comes
// from scripts/bake-real-shops.mjs; here the tiles are put together in the page, so the same kind of list is made from the shops of the tile.
//   A shop point counts for the building it stands in, or for the nearest wall within NEAR metres: many points stand on the pavement.
//   Kinds of building and trades follow bake-real-shops.mjs, but shops of all trades count in houses (2): the source is a map of places one can
//   visit, not a register of addresses. Trade 6 is the name of a building.
//   The wall next to the point opens as well, also without a road before it, if the ground there is free: that the door is on this side is an estimate.
const NEAR = 2, KINDS = { 1: [0, 2, 4], 2: [0, 1, 2, 3, 4, 5], 3: [0, 1, 2, 3, 4, 5], 4: [0, 4], 6: [0, 1] };

// Nearest wall of the outline p: [distance, wall, outward x, outward z, middle x, middle z, length].
export function wallNear(x, z, p) {
  let best = [Infinity], area = 0;
  const n = p.length;
  for (let i = 0; i < n; i += 2) area += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1];
  const s = area < 0 ? -1 : 1;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n, dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], L = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (L * L)));
    const d = Math.hypot(x - p[i] - t * dx, z - p[i + 1] - t * dz);
    if (d < best[0]) best = [d, i / 2, s * dz / L, -s * dx / L, p[i] + dx / 2, p[i + 1] + dz / 2, L];
  }
  return best;
}

// blds in the order of the encoded tile, signs: [x, z, yaw, trade, name]. Returns building numbers, and number + (wall + 1) / 1000 for a named wall,
// written as the worker compares them.
export function openShops(blds, signs, pip) {
  const out = new Set(), inside = (x, z, not) => blds.some(b => b !== not && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pip(x, z, b.pts));
  for (const [x, z, , trade] of signs) {
    if (trade > 5) continue;
    let at = -1, wall = null;
    for (let i = 0; i < blds.length; i++) {
      const b = blds[i];
      if (x < b.x0 - NEAR || x > b.x1 + NEAR || z < b.z0 - NEAR || z > b.z1 + NEAR) continue;
      const w = wallNear(x, z, b.pts);
      if (pip(x, z, b.pts)) { at = i; wall = w; break; }
      if (w[0] < NEAR && !(wall?.[0] < w[0])) { at = i; wall = w; }
    }
    if (at < 0 || !KINDS[blds[at].k]?.includes(trade)) continue;
    out.add(at);
    const [, i, nx, nz, mx, mz, L] = wall;
    if (L >= 4 && blds[at].k !== 1 && [1, 2.5, 4, 5.5].every(d => !inside(mx + nx * d, mz + nz * d, blds[at]))) out.add(at - ~i / 1e3);
  }
  return [...out];
}
