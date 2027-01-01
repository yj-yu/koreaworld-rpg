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

// A regional tile spans 500 m. Wrapping the 32 m cells keeps the index
// bounded even when a footprint crosses the tile edge. Two distant cells
// sharing a bucket only add candidates, the exact bounds still decide.
const cell = x => Math.floor(x / 32);
const bucket = (cx, cz) => (cx & 15) + ((cz & 15) << 4);

function shopGrid(blds) {
  // Count first, then store the building indices in contiguous ranges.
  // The scratch space dies with openShops. Clamp unusually wide footprints
  // to one full turn on each axis so a bucket never sees a building twice.
  const offsets = new Uint16Array(257);
  let ids, total = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = blds.length - 1; i >= 0; i--) {
      const b = blds[i];
      const x0 = cell(b.x0 - NEAR), z0 = cell(b.z0 - NEAR);
      const x1 = Math.min(cell(b.x1 + NEAR), x0 + 15);
      const z1 = Math.min(cell(b.z1 + NEAR), z0 + 15);
      if (!Number.isSafeInteger(x0) || !Number.isSafeInteger(z0) ||
          !Number.isSafeInteger(x1) || !Number.isSafeInteger(z1) || x0 > x1 || z0 > z1) return null;
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const k = bucket(x, z);
        if (pass) ids[--offsets[k]] = i;
        else offsets[k]++;
      }
    }
    if (!pass) {
      // Use the linear path for pathological overlaps. With at most 1,000
      // buildings a tile, this caps the temporary arrays at about 32 KiB.
      for (let k = 0; k < offsets.length; k++) {
        total += offsets[k];
        if (total > 16384) return null;
        offsets[k] = total;
      }
      ids = new Uint16Array(total);
    }
  }
  // Reverse filling restores encoded order, including ties at shared walls.
  return { offsets, ids };
}

// blds in the order of the encoded tile, signs: [x, z, yaw, trade, name]. Returns building numbers, and number + (wall + 1) / 1000 for a named wall,
// written as the worker compares them.
export function openShops(blds, signs, pip) {
  const out = new Set();
  const grid = blds.length >= 64 && blds.length <= 16384 && signs.length >= 16 && shopGrid(blds);
  function inside(x, z, not) {
    const k = bucket(cell(x), cell(z));
    const end = grid ? grid.offsets[k + 1] : blds.length;
    for (let j = grid ? grid.offsets[k] : 0; j < end; j++) {
      const b = blds[grid ? grid.ids[j] : j];
      if (b !== not && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pip(x, z, b.pts)) return true;
    }
    return false;
  }
  for (const [x, z, , trade] of signs) {
    if (trade > 5) continue;
    let at = -1, wall = null;
    const k = bucket(cell(x), cell(z));
    const end = grid ? grid.offsets[k + 1] : blds.length;
    for (let j = grid ? grid.offsets[k] : 0; j < end; j++) {
      const i = grid ? grid.ids[j] : j;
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

// scripts/build-regional-shops.mjs writes quarter-metre offsets (0..2000) and six categories.
// Preserve unfamiliar formats as rows so fractional coordinates stay exact.
function packRows(rows) {
  if (!Array.isArray(rows) || !Array.isArray(rows[0])) return rows;
  const pairs = new Array(rows.length * 2);
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!Array.isArray(row)) return rows;
    const x = row[0], z = row[1], trade = row[2];
    if ((x & 2047) !== x || (z & 2047) !== z || (trade & 7) !== trade) return rows;
    pairs[i * 2] = x | z << 11 | trade << 22;
    pairs[i * 2 + 1] = row[3];
  }
  return pairs;
}

// Keep the network path free of packing work. Look up the key only when
// idle so the callback cannot pin an evicted tile or refresh the LRU.
export function deferShopPacking(files, key) {
  const pack = () => {
    const tile = files.peek(key);
    if (tile) for (const slot of Object.keys(tile)) tile[slot] = packRows(tile[slot]);
  };
  if (typeof globalThis.requestIdleCallback === 'function') requestIdleCallback(pack, { timeout: 3000 });
  else setTimeout(pack, 0);
}

// Names in one tile of 500 m: the 80 of the building tile and up to 480 of scripts/build-regional-shops.mjs. A tile in Seoul holds up to 1,220.
export const SHOPS = 600;

// The first chunk may still be reading the original rows. Both paths
// keep source order, the per-cell cap and addSign's duplicate checks.
export function appendShopSigns(rows, tx, tz, add) {
  if (!rows?.length) return;
  const x = tx * 500, z = tz * 500;
  if (Array.isArray(rows[0])) {
    for (const row of rows) add(x + row[0] / 4, z + row[1] / 4, row[2], row[3], SHOPS);
    return;
  }
  for (let i = 0; i < rows.length; i += 2) {
    const p = rows[i];
    add(x + (p & 2047) / 4, z + (p >> 11 & 2047) / 4, p >> 22, rows[i + 1], SHOPS);
  }
}
