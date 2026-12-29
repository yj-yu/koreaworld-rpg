import { REGIONS } from './plan.js';
export { REGIONS };
const TILE = 8000;
export const WALK = 1200;
export const MAX_FILES = 4;

// Each occupied 8 km tile has a 6 by 4 mask. Empty tiles need just
// one bit in the regional presence map. Read old 3 by 4 masks too.
export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const DZ = TILE / 4;
const R = WALK + 1;
function reaches(bits, x, z, columns) {
  const DX = TILE / columns;
  for (; bits; bits &= bits - 1) {
    const n = 31 - Math.clz32(bits & -bits);
    const i = n % columns, j = Math.floor(n / columns);
    const dx = Math.max(0, i * DX - x, x - (i + 1) * DX);
    const dz = Math.max(0, j * DZ - z, z - (j + 1) * DZ);
    if (dx * dx + dz * dz <= R * R) return true;
  }
  return false;
}

const population = Uint8Array.from({ length: 64 }, (_, n) => {
  let count = 0;
  for (; n; n &= n - 1) count++;
  return count;
});

export function tileMask(region, cell) {
  const presence = region[3], dense = region[4];
  let data = presence, width = 2, offset = cell * 2;
  if (dense !== undefined) {
    const group = Math.floor(cell / 6);
    if (group >= presence.length) return 0;
    const bit = 1 << (cell % 6), mask = ALPHABET.indexOf(presence[group]);
    if (mask < 0) throw Error('Invalid stop mask');
    if (!(mask & bit)) return 0;
    let rank = population[mask & (bit - 1)];
    for (let i = 0; i < group; i++) rank += population[ALPHABET.indexOf(presence[i])];
    data = dense;
    width = 4;
    offset = rank * width;
  } else if (offset >= data.length) return 0;
  if (!Number.isInteger(offset) || offset + width > data.length) throw Error('Invalid stop mask');
  let bits = 0;
  for (let i = width - 1; i >= 0; i--) {
    const value = ALPHABET.indexOf(data[offset + i]);
    if (value < 0) throw Error('Invalid stop mask');
    bits = bits << 6 | value;
  }
  if (dense !== undefined && !bits) throw Error('Empty occupied tile');
  return bits;
}

function cells(grid, [, , , x, z]) {
  const near = [];
  if (!Number.isSafeInteger(Math.floor(x)) || !Number.isSafeInteger(Math.floor(z))) throw Error('Invalid point');
  for (let u = Math.floor((x - R) / TILE); u <= Math.floor((x + R) / TILE); u++) {
    for (let v = Math.floor((z - R) / TILE); v <= Math.floor((z + R) / TILE); v++) {
      let mask = 0, occupied = 0, coarse = 0;
      for (let bit = 0; bit < grid.length; bit++) {
        const [left, top, width] = grid[bit];
        if (u < left || u >= left + width || v < top) continue;
        const bits = tileMask(grid[bit], (v - top) * width + u - left);
        if (!bits) continue;
        occupied |= 1 << bit;
        const px = x - u * TILE, pz = z - v * TILE;
        const packed = grid[bit].length === 5;
        if (reaches(bits, px, pz, packed ? 6 : 3)) {
          mask |= 1 << bit;
          coarse |= 1 << bit;
        } else if (packed) {
          // Keep the old pair ordering before releasing unreachable files.
          let old = 0;
          for (let n = 0; n < 12; n++) if (bits & (3 << (2 * n))) old |= 1 << n;
          if (reaches(old, px, pz, 3)) coarse |= 1 << bit;
        }
      }
      if (!occupied) continue;
      const gap = Math.hypot(Math.max(0, u * TILE - x, x - (u + 1) * TILE),
        Math.max(0, v * TILE - z, z - (v + 1) * TILE));
      if (gap <= R) near.push({ key: u + '_' + v, mask, occupied, coarse, gap });
    }
  }
  return near;
}

function valid(region, v) {
  if (!Array.isArray(region) || region.length !== (v === 2 ? 4 : 5)) return false;
  const [left, top, width, data, masks] = region;
  if (![left, top, width].every(Number.isSafeInteger) || width < 1 ||
      typeof data !== 'string' || !data.length) return false;
  if (v === 2) return data.length % (2 * width) === 0;
  if (typeof masks !== 'string' || /[^A-Za-z0-9_-]/.test(masks)) return false;
  let count = 0;
  for (let i = 0; i < data.length; i++) count += population[ALPHABET.indexOf(data[i])];
  return count * 4 === masks.length;
}

function validate({ v, grid }) {
  if (v !== 2 && v !== 3) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Invalid bus grid');
  }
  if (!Array.isArray(grid) || grid.length !== REGIONS.length || !grid.every(row => valid(row, v))) throw Error('Invalid bus grid');
}

export function planTiles(data, a, b) {
  validate(data);
  return pairTiles(cells(data.grid, a), cells(data.grid, b));
}

// One comparison shares the destination cells across all arrivals.
export function arrivalPlanner(data, end) {
  validate(data);
  const right = cells(data.grid, end);
  return start => pairTiles(cells(data.grid, start), right);
}

// A transfer search owns the directory it fetched. Cache only its two
// endpoint neighbourhoods, never a route table or a previous search.
export function transferPlanner(data, start, end) {
  validate(data);
  const left = cells(data.grid, start), right = cells(data.grid, end);
  return via => {
    const middle = cells(data.grid, via);
    // Fully independent plans: consuming shared files mutates next.files.
    return { first: pairTiles(left, middle), next: pairTiles(middle, right) };
  };
}

// Only a common operating region can give a through ride. Reserve both
// files of a useful pair before trying the next pair at a boundary.
function pairTiles(left, right) {
  const pairs = [];
  for (const x of left) for (const y of right) {
    const shared = x.occupied & y.occupied;
    REGIONS.forEach((region, bit) => {
      if (shared & (1 << bit)) pairs.push({
        region, a: x.key, b: y.key, score: x.gap + y.gap,
        coarse: !!(x.coarse & y.coarse & (1 << bit)),
        reachable: !!(x.mask & y.mask & (1 << bit))
      });
    });
  }
  pairs.sort((x, y) => x.score - y.score);
  // Preserve useful pairs from the nearest four files. Dropping a
  // remote stop can otherwise let a different operator take both slots
  // before a previously visible pair (e.g. Sinan county hall) is seen.
  function refine(previous, field) {
    const useful = pairs.filter(p => p[field]);
    if (previous.partial) {
      const kept = new Set(previous.files.map(f => f.region + '/' + f.key));
      const existing = p => kept.has(p.region + '/' + p.a) && kept.has(p.region + '/' + p.b);
      useful.sort((a, b) => existing(b) - existing(a));
    }
    return reserve(useful);
  }
  const nearest = reserve(pairs);
  if (pairs.every(p => p.reachable)) return nearest;
  const coarse = refine(nearest, 'coarse');
  return pairs.some(p => p.coarse && !p.reachable) ? refine(coarse, 'reachable') : coarse;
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

// An occupied cell covers several square kilometres. A direct ride needs both
// endpoints within one operator. Combine confirmed calls in loaded
// files with possible stops in remaining ones. Use the whole tile here:
// even stops rounded onto an adjacent tile's boundary must remain eligible.
export function canStillRide(files, first, a, b, starts = 0, ends = 0, required = -1) {
  for (let i = first; i < files.length; i++) {
    const { key, region } = files[i];
    const bit = 1 << REGIONS.indexOf(region);
    if (!(required & bit)) continue;
    const split = key.indexOf('_');
    const x = Number(key.slice(0, split)) * TILE;
    const z = Number(key.slice(split + 1)) * TILE;
    if (inRange(a, x, z)) starts |= bit;
    if (inRange(b, x, z)) ends |= bit;
    if (starts & ends & required) return true;
  }
  return false;
}

function inRange(pin, x, z) {
  const dx = Math.max(0, x - pin[3], pin[3] - x - TILE);
  const dz = Math.max(0, z - pin[4], pin[4] - z - TILE);
  return dx * dx + dz * dz <= R * R;
}
