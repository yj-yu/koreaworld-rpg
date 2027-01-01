// Public service points outside Seoul (public/data/civic-kr, scripts/bake-civic-kr.mjs): pure helpers, no DOM, no three.
// Overture places, supplemented by KOIES schools outside existing school clusters.
// Only the service kind and metre coordinates are kept. No school level is inferred.
export const TILE = 16000;
export const KINDS = ['school', 'hospital', 'dong_office', 'library', 'health_center', 'police', 'fire', 'police_hq', 'gu_office'];

export const tileKey = (x, z) => Math.floor(x / TILE) + '_' + Math.floor(z / TILE);

// keys of the tiles a circle touches
export function tilesAround(x, z, r) {
  const out = [];
  const right = Math.floor((x + r) / TILE), bottom = Math.floor((z + r) / TILE);
  for (let gx = Math.floor((x - r) / TILE); gx <= right; gx++) {
    const dx = Math.max(0, gx * TILE - x, x - (gx + 1) * TILE);
    for (let gz = Math.floor((z - r) / TILE); gz <= bottom; gz++) {
      // Only diagonal neighbours can lie entirely outside the circle.
      // Keep exact corner ties, including on the negative side of the map.
      if (dx) {
        const dz = Math.max(0, gz * TILE - z, z - (gz + 1) * TILE);
        if (dz && Math.hypot(dx, dz) > r) continue;
      }
      out.push(gx + '_' + gz);
    }
  }
  return out;
}

// tile JSON { kind: [dx, dz, ...] } -> { kind: Int32Array [x, z, ...] } in world metres
export function decodeTile(key, json) {
  const [gx, gz] = key.split('_').map(Number), out = {};
  for (const k of KINDS) {
    const a = json?.[k];
    if (!Array.isArray(a) || a.length % 2) continue;
    const w = new Int32Array(a.length);
    let n = 0;
    for (let i = 0; i < a.length; i += 2) {
      // Validate before arithmetic or Int32 coercion can turn null into a tile-edge pin.
      const dx = a[i], dz = a[i + 1];
      if (!Number.isInteger(dx) || dx < 0 || dx >= TILE ||
          !Number.isInteger(dz) || dz < 0 || dz >= TILE) continue;
      w[n++] = gx * TILE + dx;
      w[n++] = gz * TILE + dz;
    }
    if (n) out[k] = n === w.length ? w : w.slice(0, n);
  }
  return out;
}

// nearest point of one kind within max metres over decoded tiles: { x, z, d } or null
export function nearest(decoded, kind, x, z, max = Infinity) {
  let hit, at, bd = max;
  for (const t of decoded) {
    const a = t?.[kind];
    if (!a) continue;
    for (let i = 0; i < a.length; i += 2) {
      // Reject distant rows cheaply. Preserve inclusive boundaries, the
      // original hypot distance and the last point on a same-kind tie.
      const dx = a[i] - x;
      if (Math.abs(dx) > bd) continue;
      const dz = a[i + 1] - z;
      if (Math.abs(dz) > bd) continue;
      const d = Math.hypot(dx, dz);
      if (d <= bd) { bd = d; hit = a; at = i; }
    }
  }
  return hit ? { x: hit[at], z: hit[at + 1], d: bd } : null;
}

// nearest point of any of several kinds: { x, z, d, kind } or null (at the same distance the kind named first wins)
export function nearestAny(decoded, kinds, x, z, max = Infinity) {
  let best = null;
  for (const kind of kinds) { const p = nearest(decoded, kind, x, z, best ? best.d : max); if (p && (!best || p.d < best.d)) best = { ...p, kind }; }
  return best;
}

// Forecourt candidates for public/props/civic-sites.js: [x, z, office 1|0, word index of its WORDS] for one 500 m chunk.
// The word on the stone sign is an estimate, because the source has no name: 행정복지센터 (7), the name eup, myeon and dong offices
// were given in the renaming that began in 2016 (some still say 주민센터), and 병원 (11), the general word. Kinds whose word cannot be told from the kind alone
// (시청, 군청 or 구청; 보건소, 보건지소 or 보건진료소) are left out.
export const SITE_WORD = { dong_office: [1, 7], hospital: [0, 11] };
export function siteRows(decoded, tx, tz) {
  const out = [];
  for (const [kind, [office, word]] of Object.entries(SITE_WORD)) {
    const a = decoded?.[kind];
    if (!a) continue;
    for (let i = 0; i < a.length; i += 2) if (Math.floor(a[i] / 500) === tx && Math.floor(a[i + 1] / 500) === tz) out.push([a[i], a[i + 1], office, word]);
  }
  return out;
}

// Per tile, sixteen 4 km squares per service group. Columns are
// contiguous so repeated coordinates and sparse masks compress well.
export const GROUPS = [
  ['dong_office', 'hospital'], ['dong_office', 'gu_office'],
  ['school', 'library', 'health_center']
];
const CELL = TILE / 4;

export function coverage(data) {
  // Text catalogs are also accepted for offline tools and old asset hosts.
  if (data.tiles) return data;
  const bytes = new Uint8Array(data);
  const n = bytes[2] | bytes[3] << 8;
  if (bytes[0] !== 67 || bytes[1] !== 1 || !n || bytes.length !== 4 + n * (2 + GROUPS.length * 2)) {
    throw Error('Invalid civic coverage');
  }
  return { columns: bytes.subarray(4), n };
}

export const groupOf = kinds => GROUPS.findIndex(group => kinds.every(kind => group.includes(kind)));

export function mayContain(index, key, group, x, z, radius) {
  if (index.tiles) return !!index.tiles[key];
  const { columns, n } = index;
  const split = key.indexOf('_'), gx = Number(key.slice(0, split)), gz = Number(key.slice(split + 1));
  if (gx < -128 || gx > 127 || gz < -128 || gz > 127) return false;
  const code = (gx + 128) * 256 + gz + 128;
  let lo = 0, hi = n;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (columns[mid] * 256 + columns[n + mid] < code) lo = mid + 1;
    else hi = mid;
  }
  if (lo === n || columns[lo] * 256 + columns[n + lo] !== code) return false;
  if (group < 0) return true;
  const pos = lo + (2 + group * 2) * n;
  const bits = columns[pos] | columns[pos + n] << 8;
  const dx = x - gx * TILE, dz = z - gz * TILE;
  for (let i = 0; i < 16; i++) {
    if (!(bits & (1 << i))) continue;
    const col = i % 4, row = i >> 2;
    const u = Math.max(col * CELL - dx, 0, dx - (col + 1) * CELL);
    const v = Math.max(row * CELL - dz, 0, dz - (row + 1) * CELL);
    if (u * u + v * v <= radius * radius) return true;
  }
  return false;
}
