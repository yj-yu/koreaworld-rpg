#!/usr/bin/env node
// Apartment blocks of unknown height stand as tall as the measured blocks around them (public/korea/m_*.bin).
// When V-World and Overture give neither a height nor a floor count, resolveHeight (scripts/build-korea-buildings.mjs and
// scripts/patch-korea-buildings-overture.mjs) makes one up from a hash: 35 to 69.8 m for a slab, 12.5 to 18.5 m for any other
// footprint. The tower blocks of estates built since about 2010 are not slabs, so a new town without heights in the sources
// (Dongtan 2 in Hwaseong: half of its blocks) stood as four to six storey stubs among a few towers.
// scripts/fill-korea-heights.py marks those heights (hdr bit 12) and replaces one only where five measured buildings of the
// same size stand within about 120 m. scripts/estimate-korea-heights.py then takes a height or floor count from a newer
// Overture release where there is one, and otherwise only lowers: it never raises a building, so the stubs without data stay.
// This step takes the apartment blocks (kind 1, footprint of AREA_MIN or more) that still hold a made-up height:
//   marked ones (bit 12) whose height is still one of the two that the hash gives at their centre (ownHeights, the test of
//     both scripts above: a height that either of them has set is left alone, also when it equals another made-up value), and
//   unmarked ones with one of the MADE_UP values in an estate where every height is made up (within ESTATE: no measured
//     block, PEERS_MIN made-up ones).
//     The fill script finds a made-up height by hashing the stored centre again, which misses a rectangle whose outline
//     patchSlot replaced with the Overture polygon (the header and height stay, the centre moves). They get bit 12 here.
// Each takes the median height of the measured blocks in the first of RADII that holds PEERS_MIN of them, under the same
// two limits as the fill script. A measured block is unmarked and holds no MADE_UP value (one in ten truly measured blocks
// does, and is left out). Bit 12 stays or is set: the result is an estimate, not a measurement.
// Checked on the measured blocks of Hwaseong (1,601), each estimated without the blocks within 300 m of it, as for an
// estate with no measured block: mean error 15.5 m, median 10 m, against a mean of 25.9 m for the made-up rule.
// Real floor counts (the building register, or the road name address map that the fill script reads) would replace both.
//   node scripts/apartment-heights.mjs [--check] [--all | gx_gz ...]
// Without a tile it does TILES. Run it after fill-korea-heights.py and estimate-korea-heights.py whenever the tiles are
// baked again, then node scripts/bake-korea-capacity.mjs. Running it again changes nothing.
import fs from 'node:fs';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { SKRB_MAGIC, HEST_BIT, CHUNK, toLL, makeInRegion, decodeSlotRecords, encodeH8 } from './patch-korea-buildings-overture.mjs';
import { ESTATES, isNew } from './lib/regional-estates.mjs';
import { minAreaRect } from '../src/footprint-metrics.js';
import { rnd } from '../src/chunk-decode.js';

// The 16 km tiles that hold Hwaseong (Dongtan, Byeongjeom, Bongdam, Namyang, Hyangnam, Saesol). The rest of the country
// still has the made-up heights: --all does every tile.
export const TILES = ['-2_2', '-1_1', '-1_2', '-1_3', '0_2'];
export const AREA_MIN = 300, RADII = [150, 300, 500, 1000, 2000, 4000], PEERS_MIN = 5, ESTATE = 150;
// every value resolveHeight can make up for kind 1
export const MADE_UP = new Set([12.5, 15.5, 18.5, ...Array.from({ length: 13 }, (_, i) => 35 + i * 2.9)].map(encodeH8));
export const heightOf = h8 => h8 <= 180 ? Math.max(3.5, h8 * .5) : 90 + (h8 - 180) * 5;
/** The two heights (h8) the hash can give an apartment block with this centre: proc_heights of fill-korea-heights.py. */
export const ownHeights = r => { const hs = rnd(Math.round(r.cx * 3), Math.round(r.cz * 3)); return [35 + Math.floor(hs * 13) * 2.9, 12.5 + Math.floor(hs * 3) * 3].map(encodeH8); };

/** Height for a block { area, pts } from near(R), the heights of the measured blocks within R metres, or null. */
export function estimate(b, near) {
  for (const R of RADII) {
    const v = near(R);
    if (v.length < PEERS_MIN) continue;
    v.sort((a, c) => a - c);
    let h = v.length & 1 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
    // fill-korea-heights.py: a piece of a bigger building gets no tower floors, and a thin wall stays low
    const side = Math.sqrt(Math.max(b.area, 1));
    if (h >= 25 && h / side > 4) h = 4 * side;
    if (h >= 10) { const w = Math.max(.1, minAreaRect(b.pts).minWidth); if (h / w > 12) h = 11 * w; }
    return { h: Math.max(3.5, Math.min(465, h)), R, n: v.length };
  }
  return null;
}

const KD = new URL('../public/korea/', import.meta.url);
const file = key => new URL(`m_${key}.bin`, KD);

/** Apartment blocks of one tile: { r (record of decodeSlotRecords, its bytes are a view of u8), tx, tz }. */
export function blocksOf(u8, key) {
  const [gx, gz] = key.split('_').map(Number), out = [];
  if (u8.readUInt32LE(0) !== SKRB_MAGIC) throw new Error('Not a building tile: ' + key);
  for (let sl = 0; sl < 1024; sl++) {
    const o0 = u8.readUInt32LE(4 + sl * 4), o1 = u8.readUInt32LE(8 + sl * 4);
    if (o1 <= o0 + 2) continue;
    const tx = gx * 32 + (sl & 31), tz = gz * 32 + (sl >> 5);
    for (const r of decodeSlotRecords(u8, o0, o1, tx, tz).recs) if ((r.hdr >> 4 & 7) === 1 && r.area >= AREA_MIN) out.push({ r, tx, tz });
  }
  return out;
}

/** Sets the heights in the tiles named. Returns the counts; writes unless check. */
export function run(keys, check = false) {
  const manifest = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url), 'utf8'));
  const inR = makeInRegion(JSON.parse(fs.readFileSync(new URL('../data/overture-korea-cores.json', import.meta.url), 'utf8')).region);
  // the scope of the fill script: Seoul chunks and chunks outside the South Korea rule keep their bytes (tests/korea-heights-scope.mjs)
  const inScope = (tx, tz) => { if (manifest.chunks?.[`${tx},${tz}`]) return false; const [la, lo] = toLL((tx + .5) * CHUNK, (tz + .5) * CHUNK); return inR(lo, la); };
  const tiles = new Map(), load = key => { if (!tiles.has(key)) { const f = file(key), u8 = fs.existsSync(f) ? inflateRawSync(fs.readFileSync(f)) : null; tiles.set(key, u8 && { u8, blocks: blocksOf(u8, key) }); } return tiles.get(key); };
  // apartment blocks of the tiles and of the tiles around them, in cells of the largest radius
  const C = RADII.at(-1), cell = new Map(), ck = (x, z) => Math.floor(x / C) + ',' + Math.floor(z / C), seen = new Set();
  const madeUp = r => MADE_UP.has(r.h8), marked = r => !!(r.hdr & HEST_BIT), measured = r => !marked(r) && !madeUp(r);
  for (const key of keys) {
    const [gx, gz] = key.split('_').map(Number);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const k = `${gx + dx}_${gz + dz}`; if (seen.has(k)) continue; seen.add(k);
      // what a block is, as the tiles stand before this run: later edits never change who counts as measured
      for (const { r } of load(k)?.blocks || []) { const q = ck(r.cx, r.cz); (cell.get(q) || cell.set(q, []).get(q)).push({ cx: r.cx, cz: r.cz, h: heightOf(r.h8), sure: measured(r), est: marked(r) || madeUp(r) }); }
    }
  }
  const within = (b, R) => {
    const out = [], x0 = Math.floor(b.cx / C), z0 = Math.floor(b.cz / C);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of cell.get(`${x0 + i},${z0 + j}`) || []) if (Math.hypot(q.cx - b.cx, q.cz - b.cz) <= R) out.push(q);
    return out;
  };
  const tot = { tiles: 0, set: 0, up: 0, down: 0, marked: 0, alone: 0, written: 0 };
  for (const key of keys) {
    const t = load(key); if (!t) continue;
    tot.tiles++;
    let changed = false;
    for (const { r, tx, tz } of t.blocks) {
      if (!madeUp(r) || !inScope(tx, tz) || isNew(ESTATES.add[`${tx},${tz}`] || [], r)) continue;
      const lost = !marked(r);
      if (lost) { const v = within(r, ESTATE); if (v.some(q => q.sure) || v.filter(q => q.est).length - 1 < PEERS_MIN) continue; }
      else if (!ownHeights(r).includes(r.h8)) continue; // set by the fill or the estimate script
      const e = estimate(r, R => within(r, R).filter(q => q.sure).map(q => q.h));
      if (!e) { tot.alone++; continue; }
      const h8 = encodeH8(e.h);
      if (h8 === r.h8 && !lost) continue;
      if (h8 !== r.h8) { tot.set++; h8 > r.h8 ? tot.up++ : tot.down++; }
      if (lost) tot.marked++;
      if (!check) { r.bytes[2] = h8; if (lost) r.bytes[1] |= HEST_BIT >> 8; }
      changed = true;
    }
    if (!changed) continue;
    tot.written++;
    if (!check) fs.writeFileSync(file(key), deflateRawSync(t.u8, { level: 9 }));
  }
  return tot;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), check = args.includes('--check');
  const named = args.filter(a => /^-?\d+_-?\d+$/.test(a));
  const keys = args.includes('--all') ? fs.readdirSync(KD).filter(n => /^m_-?\d+_-?\d+\.bin$/.test(n)).map(n => n.slice(2, -4)).sort() : named.length ? named : TILES;
  const t = run(keys, check);
  console.log(`[apartment-heights] ${t.tiles} tiles: ${t.set} apartment blocks ${check ? 'to set' : 'set'} from measured blocks (${t.up} up, ${t.down} down), ${t.marked} of them newly marked as estimates, ${t.alone} keep a made-up height (no ${PEERS_MIN} measured blocks within ${RADII.at(-1)} m), ${t.written} tiles ${check ? 'behind' : 'written'}`);
  if (check && t.written) process.exit(1);
}
