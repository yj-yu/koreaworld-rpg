// Real parking lot tiles (public/data/parking-std/p_{X}_{Z}.bin, 6 km, scripts/bake-parking-standard.mjs): one file, two parts.
//   1. The parked vehicle layout every parked tile uses (traffic-ext/parked-spots.js): 'ALPK', u32 n, n x [u16 x, u16 z (0.15 m), u8 yaw
//      (1/256 turn), u8 car kind]. These are the stalls of the lots below, lot after lot. Stall positions are ESTIMATED (the source has
//      a point and a bay count per lot, no outline).
//   2. A trailer the older reader skips: 'KLOT', u32 byte length, UTF-8 JSON { v, lots: [[x, z, name, flags, spots, n, hours, rate]] }.
//      x, z: 0.1 m from the tile corner (the source point, real). spots: bays the source states (real). n: stalls laid out in part 1.
//      flags: bit 0 private (else public), bits 1-2 kind (0 off street, 1 on street, 2 attached to a building), bits 3-4 fee (0 free,
//      1 paid, 2 mixed), bit 5 the source gives the same point to several lots (the point is then only roughly right).
//      hours: 0 = open all day every day, else [weekday open, close, Saturday open, close, holiday open, close] in minutes, -1 = not
//      operated on that kind of day. rate: 0 = none stated, else [base min, base won, added min, added won, day ticket won, monthly won]
//      (-1 = the source leaves that field empty).
// No DOM, no three: the bake, the tests and the runtime all read tiles with this file.
export const TILE = 6000, Q = TILE / 4e4, STALL_MAGIC = 0x4b504c41, LOT_MAGIC = 0x544f4c4b, VERSION = 1;
export const KINDS = ['offstreet', 'onstreet', 'attached'], FEES = ['free', 'paid', 'mixed'];
export const flagsOf = ({ div, type, fee, shared }) => (div === 'private' ? 1 : 0) | KINDS.indexOf(type) << 1 | FEES.indexOf(fee) << 3 | (shared ? 32 : 0);

/** bytes of one tile. stalls: [[x, z, yaw byte, kind]] in tile units, lot after lot; lots: trailer rows */
export function encodeTile(stalls, lots) {
  const json = new TextEncoder().encode(JSON.stringify({ v: VERSION, lots })), o = 8 + stalls.length * 6;
  const out = new Uint8Array(o + 8 + json.length), v = new DataView(out.buffer);
  v.setUint32(0, STALL_MAGIC, true); v.setUint32(4, stalls.length, true);
  stalls.forEach(([x, z, yaw, kind], i) => { v.setUint16(8 + i * 6, x, true); v.setUint16(10 + i * 6, z, true); v.setUint8(12 + i * 6, yaw); v.setUint8(13 + i * 6, kind); });
  v.setUint32(o, LOT_MAGIC, true); v.setUint32(o + 4, json.length, true); out.set(json, o + 8);
  return out;
}

/** the lots of a tile as objects in world metres, plus lotOf[stall index] = lot index. X, Z: tile numbers. Null when the trailer is missing */
export function lotTrailer(view) {
  if (!view || view.byteLength < 16 || view.getUint32(0, true) !== STALL_MAGIC) return null;
  const n = view.getUint32(4, true), o = 8 + n * 6;
  if (view.byteLength < o + 8 || view.getUint32(o, true) !== LOT_MAGIC) return null;
  const len = view.getUint32(o + 4, true); if (view.byteLength < o + 8 + len) return null;
  const j = JSON.parse(new TextDecoder().decode(new Uint8Array(view.buffer, view.byteOffset + o + 8, len)));
  return j.v === VERSION && Array.isArray(j.lots) ? j : null;
}

// Only the traffic simulation needs a stall assignment for every bay.
export function decodeLots(view, X, Z) {
  const j = lotTrailer(view);
  if (!j) return null;
  const n = view.getUint32(4, true);
  const lotOf = new Uint16Array(n); let s0 = 0;
  const lots = j.lots.map(([x, z, name, f, spots, k, hours, rate], i) => {
    lotOf.fill(i, s0, s0 + k);
    const L = { x: X * TILE + x / 10, z: Z * TILE + z / 10, name, div: f & 1 ? 'private' : 'public', type: KINDS[f >> 1 & 3], fee: FEES[f >> 3 & 3], shared: !!(f & 32), spots, s0, n: k, hours: hours || null, rate: rate || null };
    s0 += k; return L;
  });
  return { n, lots, lotOf };
}

// Board lookups run on each interaction poll. A board can be 160 m from a
// stall plus 3 m of reach. Roadside estimates cover 170 m around the player
// and can be overridden by an on-street lot another 25 m away.
const REACH = 200, CELL = REACH * 2;
const grids = new WeakMap(), empty = [];
const cell = m => Math.floor(m / CELL);
const key = (i, j) => i + j * 65536; // world width is far below 65536 cells

// Tile lot arrays are immutable after decoding. Index dense tiles lazily,
// duplicating only references into at most four cells per lot. Insertion
// order preserves the source tie break. Dropping the tile releases its grid.
export function lotCandidates(lots, x, z, radius) {
  if (lots.length < 24 || !(radius <= REACH)) return lots;
  let grid = grids.get(lots);
  if (!grid) {
    grid = new Map();
    for (const lot of lots) {
      const left = cell(lot.x - REACH), top = cell(lot.z - REACH);
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
          const k = key(left + i, top + j);
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push(lot);
        }
      }
    }
    grids.set(lots, grid);
  }
  return grid.get(key(cell(x), cell(z))) || empty;
}

/** The recorded point has priority within 12 m. Farther out, let a walker
 * read the tariff beside one of this lot's estimated stalls. Do not extend
 * shared source points or turn the entire estimated footprint into a trigger.
 * layoutLot searches up to 100 m along a road found within 40 m plus the
 * kerb offset. The outer filter is checked against all shipped stalls.
 */
export function boardNear(tiles, x, z) {
  let point = null, bay = null;
  for (const t of tiles) {
    const ox = t.X * TILE, oz = t.Z * TILE;
    if (x < ox - 12 || x > ox + TILE + 12 || z < oz - 12 || z > oz + TILE + 12) continue;
    for (const lot of lotCandidates(t.lots, x, z, 163)) {
      const dx = lot.x - x, dz = lot.z - z;
      if (Math.abs(dx) > 163 || Math.abs(dz) > 163) continue;
      const d2 = dx * dx + dz * dz;
      if (d2 <= 144 && (!point || d2 < point.d2)) point = { lot, x: lot.x, z: lot.z, d2, r: 12 };
      if (point || lot.shared || !lot.n || lot.s0 + lot.n > t.n) continue;
      for (let i = lot.s0; i < lot.s0 + lot.n; i++) {
        const bx = ox + t.view.getUint16(8 + 6 * i, true) * Q;
        if (Math.abs(bx - x) > 3) continue;
        const bz = oz + t.view.getUint16(10 + 6 * i, true) * Q;
        const distance = (bx - x) ** 2 + (bz - z) ** 2;
        if (distance <= 9 && (!bay || distance < bay.d2)) bay = { lot, x: bx, z: bz, d2: distance, r: 3 };
      }
    }
  }
  const hit = point || bay;
  return hit && { lot: hit.lot, x: hit.x, z: hit.z, d: Math.sqrt(hit.d2), r: hit.r };
}

const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
/** every way a tile can break its format, as text; empty when the tile is sound */
export function tileErrors(view) {
  const E = [];
  if (!view || view.byteLength < 16 || view.getUint32(0, true) !== STALL_MAGIC) return ['no stall header'];
  const n = view.getUint32(4, true), o = 8 + n * 6;
  if (view.byteLength < o + 8 || view.getUint32(o, true) !== LOT_MAGIC) return ['no lot trailer'];
  if (view.byteLength !== o + 8 + view.getUint32(o + 4, true)) E.push('length does not match the trailer');
  for (let i = 0; i < n; i++) { const p = 8 + i * 6; if (view.getUint16(p, true) > 4e4 || view.getUint16(p + 2, true) > 4e4) E.push(`stall ${i} outside the tile`); if (view.getUint8(p + 5) > 6) E.push(`stall ${i} kind`); }
  let j; try { j = JSON.parse(new TextDecoder().decode(new Uint8Array(view.buffer, view.byteOffset + o + 8, view.byteLength - o - 8))); } catch { return [...E, 'trailer is not JSON']; }
  if (j.v !== VERSION || !Array.isArray(j.lots) || !j.lots.length || j.lots.length > 65535) return [...E, 'trailer version or lots'];
  let sum = 0;
  j.lots.forEach((r, i) => {
    const bad = m => E.push(`lot ${i} (${r?.[2]}): ${m}`);
    if (!Array.isArray(r) || r.length !== 8) return bad('row shape');
    const [x, z, name, f, spots, k, hours, rate] = r;
    if (!int(x, 0, TILE * 10 - 1) || !int(z, 0, TILE * 10 - 1)) bad('position');
    if (typeof name !== 'string' || !name || name !== name.trim()) bad('name');
    if (!int(f, 0, 63) || (f >> 1 & 3) > 2 || (f >> 3 & 3) > 2) bad('flags');
    if (!int(spots, 1, 20000)) bad('spots');
    if (!int(k, 0, spots)) bad('stalls laid out'); else sum += k;
    if (hours !== 0 && !(Array.isArray(hours) && hours.length === 6 && hours.every(m => int(m, -1, 1439)) && [0, 2, 4].every(d => (hours[d] < 0) === (hours[d + 1] < 0)) && hours.some(m => m >= 0))) bad('hours');
    if (rate !== 0 && !(Array.isArray(rate) && rate.length === 6 && rate.every(m => int(m, -1, 1e6)) && rate.some(m => m >= 0))) bad('rate');
    if (rate !== 0 && (f >> 3 & 3) === 0) bad('free lot with a rate');
  });
  if (sum !== n) E.push(`stalls ${n}, lots claim ${sum}`);
  return E;
}
