// Tiles of the solar farms (public/data/energy/e_{gx}_{gz}.bin, scripts/bake-energy.mjs) and the ground under them. Pure functions and one
//   small cache: public/nature/energy.js draws the farms, app-ext/korea-stream.js calls clearGround() for every regional terrain tile.
// Format, little endian: u32 'KOEN', u16 farms, then each farm: i32 x, i32 z (its middle, half metres), u8 flags (1 floats on water,
//   2 outline from OpenStreetMap), u8 building year after 2000, u8 rings, u8 blocks, rings of u16 n and n times i16 x, i16 z (half
//   metres from the middle; the first ring is the outline, the others are holes), blocks of i16 x, i16 z, u16 r (buildings inside)
import { TILES, TURBINES } from './energy-index.js';

export const MACRO = 16000, MAGIC = 0x4e454f4b;
const { floor, ceil, min, max } = Math, LISTED = new Set(TILES.map(t => t.join('_')));

export function encode(farms) {
  let size = 6;
  for (const f of farms) size += 12 + f.rings.reduce((s, r) => s + 2 + r.length * 2, 0) + f.blocks.length * 6;
  const u8 = new Uint8Array(size), dv = new DataView(u8.buffer);
  dv.setUint32(0, MAGIC, true); dv.setUint16(4, farms.length, true);
  let o = 6;
  const i16 = v => { v = Math.round(v * 2); if (v < -32768 || v > 32767) throw RangeError('farm too large'); dv.setInt16(o, v, true); o += 2; };
  for (const f of farms) {
    dv.setInt32(o, f.x * 2, true); dv.setInt32(o + 4, f.z * 2, true);
    u8[o + 8] = (f.water ? 1 : 0) | (f.osm ? 2 : 0); u8[o + 9] = max(0, f.year - 2000); u8[o + 10] = f.rings.length; u8[o + 11] = f.blocks.length; o += 12;
    if (f.rings.length > 255 || f.blocks.length > 255) throw RangeError('too many parts');
    for (const r of f.rings) { dv.setUint16(o, r.length / 2, true); o += 2; for (const v of r) i16(v); }
    for (const [x, z, r] of f.blocks) { i16(x); i16(z); dv.setUint16(o, r * 2, true); o += 2; }
  }
  return u8;
}

export function decode(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), farms = [];
  if (dv.getUint32(0, true) !== MAGIC) throw Error('Invalid energy tile');
  let o = 6;
  for (let n = dv.getUint16(4, true); n--;) {
    const f = { x: dv.getInt32(o, true) / 2, z: dv.getInt32(o + 4, true) / 2, water: !!(u8[o + 8] & 1), osm: !!(u8[o + 8] & 2), year: 2000 + u8[o + 9], rings: [], blocks: [] };
    let rings = u8[o + 10], blocks = u8[o + 11]; o += 12;
    while (rings--) { const r = new Float32Array(dv.getUint16(o, true) * 2); o += 2; for (let i = 0; i < r.length; i++, o += 2) r[i] = dv.getInt16(o, true) / 2; f.rings.push(r); }
    while (blocks--) { f.blocks.push([dv.getInt16(o, true) / 2, dv.getInt16(o + 2, true) / 2, dv.getUint16(o + 4, true) / 2]); o += 6; }
    const P = f.rings[0]; f.x0 = f.z0 = 1e9; f.x1 = f.z1 = -1e9;
    for (let i = 0; i < P.length; i += 2) { f.x0 = min(f.x0, P[i]); f.x1 = max(f.x1, P[i]); f.z0 = min(f.z0, P[i + 1]); f.z1 = max(f.z1, P[i + 1]); }
    farms.push(f);
  }
  if (o !== u8.length) throw Error('Invalid energy tile size');
  return farms;
}

/** x where the outline and its holes cross the line at z, sorted: inside between the 1st and 2nd, 3rd and 4th, ... */
export function crossings(z, rings) {
  const X = [];
  for (const P of rings) for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2)
    if ((P[i + 1] > z) !== (P[j + 1] > z)) X.push(P[i] + (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]));
  return X.sort((a, b) => a - b);
}
export function inside(x, z, rings) { let c = false; for (const v of crossings(z, rings)) if (v > x) c = !c; return c; }

/** Names of the tiles with farms that touch a box in world metres */
export function tilesIn(x0, z0, x1, z1) {
  const out = [];
  for (let gx = floor(x0 / MACRO); gx <= floor(x1 / MACRO); gx++) for (let gz = floor(z0 / MACRO); gz <= floor(z1 / MACRO); gz++) if (LISTED.has(gx + '_' + gz)) out.push(gx + '_' + gz);
  return out;
}

// A handful of tiles stay, a few kilobytes each. A failed file is asked for again after a while
const KEEP = 12, cache = new Map();
export function tile(name) {
  const old = cache.get(name);
  if (old && (old.farms || old.wait || performance.now() < old.next)) { cache.delete(name); cache.set(name, old); return old.wait || Promise.resolve(old.farms); }
  const e = { farms: null, next: 0 };
  const url = `data/energy/e_${name}.bin`;
  e.wait = Promise.resolve().then(() => fetch(globalThis.document?.baseURI ? new URL(url, document.baseURI) : url)).then(async r => {
    if (!r.ok) throw Error('Missing energy tile');
    e.farms = decode(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()));
    return e.farms;
  }).catch(() => { e.next = performance.now() + 20000; return null; }).finally(() => { e.wait = null; });
  cache.set(name, e); if (cache.size > KEEP) cache.delete(cache.keys().next().value);
  return e.wait;
}

/** Ask for the tiles of a box early */
export const warm = (x0, z0, x1, z1) => { for (const n of tilesIn(x0, z0, x1, z1)) tile(n); };

const WATER = 3, LAWN = 32, DRY = 1.5; // 32: grass without trees; metres a drawn water bed is lifted to stand clear of its surface
/**
 * Terrain samples in a farm on land become mown grass, so no forest, crop or stall markings stand between the panels. Where the map still
 * has water under it, the ground was reclaimed after the map was made (Saemangeum): the panels seen there stand on land, a low flat one.
 * Farms that float are left alone.
 */
export function paint(farms, x0, z0, n, cell, cover, heights) {
  let changed = 0;
  for (const f of farms) {
    if (f.water) continue;
    const j0 = max(0, ceil((f.z + f.z0 - z0) / cell)), j1 = min(n - 1, floor((f.z + f.z1 - z0) / cell));
    for (let j = j0; j <= j1; j++) {
      const X = crossings(z0 + j * cell - f.z, f.rings);
      for (let k = 0; k + 1 < X.length; k += 2) for (let i = max(0, ceil((f.x + X[k] - x0) / cell)); i <= min(n - 1, floor((f.x + X[k + 1] - x0) / cell)); i++) {
        const q = j * n + i; if (cover[q] === LAWN) continue;
        if (cover[q] === WATER) heights[q] += DRY;
        cover[q] = LAWN; changed++;
      }
    }
  }
  return changed;
}
/** The crane pad round a turbine: the wood is felled there (radius estimated) */
export const PAD = 32;
export function pads(x0, z0, n, cell, cover) {
  const s = (n - 1) * cell;
  for (const [x, z] of TURBINES) {
    if (x < x0 - PAD || x > x0 + s + PAD || z < z0 - PAD || z > z0 + s + PAD) continue;
    for (let j = max(0, ceil((z - PAD - z0) / cell)); j <= min(n - 1, floor((z + PAD - z0) / cell)); j++) for (let i = max(0, ceil((x - PAD - x0) / cell)); i <= min(n - 1, floor((x + PAD - x0) / cell)); i++)
      if (cover[j * n + i] === 1 && (x0 + i * cell - x) ** 2 + (z0 + j * cell - z) ** 2 < PAD * PAD) cover[j * n + i] = LAWN;
  }
}
export async function clearGround(x0, z0, n, cell, heights, cover) {
  const s = (n - 1) * cell;
  pads(x0, z0, n, cell, cover);
  for (const farms of await Promise.all(tilesIn(x0, z0, x0 + s, z0 + s).map(tile))) if (farms) paint(farms, x0, z0, n, cell, cover, heights);
}
