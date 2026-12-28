// Order is part of the mask stored by scripts/regional-bus-guide/cells.mjs.
export const REGIONS = [
  'gangwon', 'gyeonggi-north', 'gyeonggi-south', 'chungcheong',
  'gyeongbuk', 'gyeongnam', 'jeolla', 'jeju'
];
const TILE = 8000;
export const WALK = 1200;
export const MAX_FILES = 4;

// Two characters per 8 km tile. Each bit covers one twelfth of the
// tile. The operator rectangles include empty water and mountain cells,
// which compress well and need no per-tile keys or decoded objects.
export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const DX = TILE / 3, DZ = TILE / 4;
const R = WALK + 1;
function reaches(bits, x, z) {
  for (; bits; bits &= bits - 1) {
    const n = 31 - Math.clz32(bits & -bits);
    const i = n % 3, j = Math.floor(n / 3);
    const dx = Math.max(0, i * DX - x, x - (i + 1) * DX);
    const dz = Math.max(0, j * DZ - z, z - (j + 1) * DZ);
    if (dx * dx + dz * dz <= R * R) return true;
  }
  return false;
}

function cells(grid, [, , , x, z]) {
  const near = [];
  if (!Number.isSafeInteger(Math.floor(x)) || !Number.isSafeInteger(Math.floor(z))) throw Error('Invalid point');
  for (let u = Math.floor((x - R) / TILE); u <= Math.floor((x + R) / TILE); u++) {
    for (let v = Math.floor((z - R) / TILE); v <= Math.floor((z + R) / TILE); v++) {
      let mask = 0, occupied = 0;
      for (let bit = 0; bit < grid.length; bit++) {
        const [left, top, width, data] = grid[bit];
        if (u < left || u >= left + width || v < top) continue;
        const at = 2 * ((v - top) * width + u - left);
        if (at >= data.length) continue;
        const low = ALPHABET.indexOf(data[at]), high = ALPHABET.indexOf(data[at + 1]);
        if (low < 0 || high < 0) throw Error('Invalid stop mask');
        if (low || high) occupied |= 1 << bit;
        if (reaches(low | high << 6, x - u * TILE, z - v * TILE)) mask |= 1 << bit;
      }
      if (!occupied) continue;
      const gap = Math.hypot(Math.max(0, u * TILE - x, x - (u + 1) * TILE),
        Math.max(0, v * TILE - z, z - (v + 1) * TILE));
      if (gap <= R) near.push({ key: u + '_' + v, mask, occupied, gap });
    }
  }
  return near;
}

function valid(region) {
  if (!Array.isArray(region) || region.length !== 4) return false;
  const [left, top, width, data] = region;
  return [left, top, width].every(Number.isSafeInteger) && width > 0 &&
    typeof data === 'string' && data.length && data.length % (2 * width) === 0;
}

// Only a common operating region can give a through ride. Reserve both
// files of a useful pair before trying the next pair at a boundary.
export function planTiles({ v, grid }, a, b) {
  if (v !== 2 || !Array.isArray(grid) || grid.length !== REGIONS.length || !grid.every(valid)) throw Error('Invalid bus grid');
  const left = cells(grid, a), right = cells(grid, b);
  const pairs = [];
  for (const x of left) for (const y of right) {
    const shared = x.occupied & y.occupied;
    REGIONS.forEach((region, bit) => {
      if (shared & (1 << bit)) pairs.push({
        region, a: x.key, b: y.key, score: x.gap + y.gap,
        reachable: !!(x.mask & y.mask & (1 << bit))
      });
    });
  }
  pairs.sort((x, y) => x.score - y.score);
  // Preserve useful pairs from the nearest four files. Dropping a
  // remote stop can otherwise let a different operator take both slots
  // before a previously visible pair (e.g. Sinan county hall) is seen.
  const nearest = reserve(pairs);
  const useful = pairs.filter(p => p.reachable);
  if (useful.length === pairs.length) return nearest;
  if (nearest.partial) {
    const kept = new Set(nearest.files.map(f => f.region + '/' + f.key));
    const existing = p => kept.has(p.region + '/' + p.a) && kept.has(p.region + '/' + p.b);
    useful.sort((a, b) => existing(b) - existing(a));
  }
  return reserve(useful);
}

// At most four files. A short linear scan avoids a map, composite keys
// and two temporary arrays per candidate pair.
function reserve(pairs) {
  const files = [];
  let partial = false;
  for (const { region, a, b } of pairs) {
    let first = true, second = a !== b;
    for (const file of files) {
      if (file.region !== region) continue;
      if (file.key === a) first = false;
      if (file.key === b) second = false;
    }
    if (files.length + first + second > MAX_FILES) {
      partial = true;
      continue;
    }
    if (first) files.push({ region, key: a });
    if (second) files.push({ region, key: b });
  }
  return { files, partial };
}

// An occupied cell covers several square kilometres. Once the loaded
// tiles have yielded no usable calls, a direct ride needs both endpoints
// in the remaining files of a single operator. Use the whole tile here:
// even stops rounded onto an adjacent tile's boundary must remain eligible.
export function canStillRide(files, first, a, b) {
  let starts = 0, ends = 0;
  for (let i = first; i < files.length; i++) {
    const { key, region } = files[i];
    const split = key.indexOf('_');
    const x = Number(key.slice(0, split)) * TILE;
    const z = Number(key.slice(split + 1)) * TILE;
    const bit = 1 << REGIONS.indexOf(region);
    if (inRange(a, x, z)) starts |= bit;
    if (inRange(b, x, z)) ends |= bit;
    if (starts & ends) return true;
  }
  return false;
}

function inRange(pin, x, z) {
  const dx = Math.max(0, x - pin[3], pin[3] - x - TILE);
  const dz = Math.max(0, z - pin[4], pin[4] - z - TILE);
  return dx * dx + dz * dz <= R * R;
}
