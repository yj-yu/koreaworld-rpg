#!/usr/bin/env node
// Ttukseom Hangang Park: the outdoor pool yard and the climbing wall (public/nature/ttukseom.js stands on this ground).
//   The terrain source reads the empty pool basins as river water and digs them to 3.2 m, ten metres below the yard. build-hangang-pools.mjs does not
//   repair it, because its pool list has no outlines for Ttukseom. The outlines here are OpenStreetMap ways 174866925 (yard) and 174866926 (wall), ODbL.
//   1. Yard level: DECK inside the outline and 8 m round it, eased into the old ground over the next 22 m. River vertices outside stay river. DECK is an
//      ESTIMATE between the paths north (13.2) and south (10 to 11) of the yard. Halo copies are kept equal, cover becomes 6 (paved).
//   2. Estimated boxes (hEst) whose middle lies in the yard or on the wall are hidden in place (lib/hide-buildings.mjs): they are tents, showers, kiosks and
//      the wall itself, drawn as brick houses. The nature module draws showers and kiosks on their OSM outlines.
//   3. Apron of the climbing wall: the terrain source has a hump of 17 m and a gully in front of the face. APRON inside the outline and 13 m round it,
//      eased over 17 m (ESTIMATE, the median of the ground at the foot of the wall).
//   4. The bank under Cheongdam Bridge beside the J-Bug: land there was read as low as 2.8 m, below the river surface of the game (3.55), so that water
//      stood round a bridge pier. Land in that box is lifted to BANK, river stays river.
//   5. Music Fountain and riverside steps (OSM 174866928, 940882258, 1218550062..66, ODbL). The old DEM goes down to 4.2 m in
//      the fountain and runs uphill towards the river. The plaza level and grade are ESTIMATES between the path to the north
//      and the lawns downstream of the last step. Keep the approach outside the plaza, water and all tile seams unchanged.
//      With the 1 m bank, retain the centre height and grade the deck and its approach on that layer alone.
//   The same input gives the same files; a second run changes nothing.
// Usage: node scripts/fit-ttukseom.mjs [--check] [--root DIR]   (--root: a copy of the repository tree to write to)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { decodeChunk } from '../src/chunk-decode.js';
import { setHanRiverData } from '../src/hanriver.js';
import { coarse, editBank } from './lib/han-meter.mjs';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';

export const DECK = 11, FLAT = 8, EASE = 22, APRON = 15, BANK = 4.4, PIT = [7690, 4040, 7790, 4136];
export const YARD = [[7822.3, 4004.4], [7780.4, 4114.4], [7951.6, 4179.2], [7990.2, 4077.6], [7977.5, 4073], [7981.4, 4063.7], [7863.7, 4020.1]];
export const WALL = [[7443.1, 3799.2], [7464.7, 3806.1], [7463.7, 3810.3], [7453.9, 3807.3], [7450.6, 3813.9], [7440.6, 3810.7], [7439.8, 3807.4]];
export const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); };
export const away = (x, z, P) => inside(x, z, P) ? 0 : Math.min(...P.map((p, i) => seg(x, z, p, P[(i + 1) % P.length])));

// Grade the flush deck from the surveyed centre. Retain every dry / wet bit.
// The apron eases into the slope over 4 m. The outer 14 cm of adjustment
// blends into untouched bank posts to avoid a crease in the grass.
function levelFountain(tile) {
  const { min, max, round, hypot, abs, sign } = Math;
  const centre = 1292; // 12.92 m at the jet ring, centimetres
  let outside = false;
  const updates = [];
  for (const [key, patch] of tile.fine) {
    const i = round(key / 2048), x0 = i * 50, z0 = (key - i * 2048) * 50;
    for (let k = 0; k < 2601; k++) {
      const x = x0 + k % 51, z = z0 + Math.floor(k / 51);
      const r = hypot(x - 8093.72, z - 4086.65);
      if (r >= 80) continue;
      const d = max(0, r - 19);
      const gap = patch[k] - centre;
      const allowed = 8 * (d < 4 ? d * d / 8 : d - 2);
      const over = abs(gap) - allowed;
      const blend = min(14, allowed);
      if (over <= -blend || !gap) continue;
      const delta = over >= blend ? over : (over + blend) ** 2 / (4 * blend);
      const fixed = patch[k] - sign(gap) * round(delta);
      if (fixed === patch[k]) continue;
      if (r > 78 || min(fixed, patch[k]) < 400) throw Error('Fountain approach exceeds the terrace');
      if (over > .5) outside = true;
      updates.push([patch, k, fixed]);
    }
  }
  // Like the pool apron, blend once from the survey. Once the deck is flat and
  // the approaches stay within the rise limit, the next run is read-only.
  if (!outside) return 0;
  for (const [patch, k, y] of updates) patch[k] = y;
  return updates.length;
}

// Read the same surface as a walker. Pits from the old empty basins
// survive in both the metre grid and its adjoining 10 m triangles even
// where the underlying DEM already carries the level pool apron.
function gradePool(banks) {
  const patches = new Set(), edits = [];
  let fitted = true;
  const grade = (x, z, h, edge) => {
    const d = away(x, z, YARD);
    if (d >= 26 || (d > 0 && h <= 355)) return h;
    const f = Math.max(0, d - edge) / (26 - edge);
    const y = Math.round(DECK * 100 + (h - DECK * 100) * f * f * (3 - 2 * f));
    if (!d && y !== h) fitted = false;
    return y;
  };
  for (const { tile } of banks) {
    for (const [key, h] of tile.fine) {
      patches.add(key);
      const i = Math.round(key / 2048), x0 = i * 50, z0 = (key - i * 2048) * 50;
      if (x0 < 7700 || x0 > 8020 || z0 < 3920 || z0 > 4210) continue;
      for (let k = 0; k < 2601; k++) {
        const y = grade(x0 + k % 51, z0 + Math.floor(k / 51), h[k], FLAT);
        if (y !== h[k]) edits.push([h, k, y]);
      }
    }
    // The furthest corner of a cell crossing the outline is 10 sqrt(2) m away.
    for (let i = 0; i < tile.heights.length; i++) {
      const x = tile.x0 + i % tile.n * tile.cell, z = tile.z0 + Math.floor(i / tile.n) * tile.cell;
      if (x < 7750 || x > 8020 || z < 3970 || z > 4210) continue;
      const h = Math.round(tile.heights[i] * 100), y = grade(x, z, h, 14.2);
      if (y === h) continue;
      if (tile.cover[i] === 3) throw Error('Ttukseom shoreline at ' + [x, z]);
      edits.push([tile.heights, i, y / 100]);
    }
  }
  if (fitted) return;
  for (const [grid, i, y] of edits) grid[i] = y;
  // Keep exterior edges on the neighbouring triangles after the blend.
  for (const { tile } of banks) for (const [key, h] of tile.fine) {
    const i = Math.round(key / 2048), x0 = i * 50, z0 = (key - i * 2048) * 50;
    if (x0 < 7650 || x0 > 8050 || z0 < 3900 || z0 > 4250) continue;
    for (const [other, start, step] of [[key - 2048, 0, 51], [key + 2048, 50, 51], [key - 1, 0, 1], [key + 1, 2550, 1]]) {
      if (patches.has(other)) continue;
      for (let j = 0; j <= 50; j++) {
        const k = start + j * step, x = x0 + k % 51, z = z0 + Math.floor(k / 51);
        if (away(x, z, YARD) <= 37) h[k] = Math.round(coarse(tile, x, z) * 100);
      }
    }
  }
}

function main() {
  const at = process.argv.indexOf('--root'), ROOT = at > 0 ? path.resolve(process.argv[at + 1]) : path.resolve(import.meta.dirname, '..'), CHECK = process.argv.includes('--check'), DIR = path.join(ROOT, 'public/chunks');
  const buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  // the eased ring depends on the old heights: a yard that is level already is left alone, so that a second run changes nothing
  const tiles = [[7, 3], [7, 4], [8, 3], [8, 4]].map(([tx, tz]) => ({ tx, tz, f: path.join(DIR, `height_${tx}_${tz}.bin`) })).filter(t => fs.existsSync(t.f)).map(t => ({ ...t, d: decodeTerrainTile(buf(t.f)), n: 0 }));
  let level = true; const each = f => { for (const t of tiles) for (let j = 0; j < t.d.n; j++) for (let i = 0; i < t.d.n; i++) { const x = t.d.x0 + i * t.d.cell, z = t.d.z0 + j * t.d.cell, d = away(x, z, YARD); if (d < FLAT + EASE) f(t, j * t.d.n + i, d); } };
  each((t, q, d) => { if (d <= FLAT && !(d > 0 && t.d.cover[q] === 3 && t.d.heights[q] < 3.5) && Math.abs(t.d.heights[q] - DECK) > .05) level = false; });
  if (!level) each((t, q, d) => {
    if (d > 0 && t.d.cover[q] === 3) return; const u = 1 - Math.max(0, d - FLAT) / EASE, w = d <= FLAT ? 1 : u * u * (3 - 2 * u), h = Math.round((t.d.heights[q] + (DECK - t.d.heights[q]) * w) * 10) / 10;
    if (Math.abs(h - t.d.heights[q]) > .04) { t.d.heights[q] = h; t.n++; } if (d < 2 && t.d.cover[q] !== 6) { t.d.cover[q] = 6; t.n++; }
  });
  const pad = (P, to, flat, ease) => {
    const all = f => { for (const t of tiles) for (let j = 0; j < t.d.n; j++) for (let i = 0; i < t.d.n; i++) { const x = t.d.x0 + i * t.d.cell, z = t.d.z0 + j * t.d.cell, d = away(x, z, P); if (d < flat + ease) f(t, j * t.d.n + i, d); } };
    let done = true; all((t, q, d) => { if (d <= flat && Math.abs(t.d.heights[q] - to) > .05) done = false; }); if (done) return;
    all((t, q, d) => { const u = 1 - Math.max(0, d - flat) / ease, w = d <= flat ? 1 : u * u * (3 - 2 * u), h = Math.round((t.d.heights[q] + (to - t.d.heights[q]) * w) * 10) / 10; if (Math.abs(h - t.d.heights[q]) > .04) { t.d.heights[q] = h; t.n++; } });
  };
  pad(WALL, APRON, 13, 17);
  for (const t of tiles) for (let j = 0; j < t.d.n; j++) for (let i = 0; i < t.d.n; i++) { const x = t.d.x0 + i * t.d.cell, z = t.d.z0 + j * t.d.cell, q = j * t.d.n + i; if (x < PIT[0] || z < PIT[1] || x > PIT[2] || z > PIT[3] || t.d.cover[q] === 3 || t.d.heights[q] >= BANK - .04) continue; t.d.heights[q] = BANK; t.n++; }
  const refined = tiles.filter(t => t.d.fine?.size);
  if (refined.length) {
    setHanRiverData(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'))));
    const banks = refined.map(t => {
      if (t.n) throw Error('Rebuild the original pool yard before the Ttukseom riverbank survey');
      const bytes = fs.readFileSync(t.f);
      return { t, bytes, ...editBank(bytes) };
    });
    gradePool(banks);
    for (const b of banks) {
      if (b.t.tx === 8 && b.t.tz === 4) levelFountain(b.tile);
      const packed = b.encode();
      if (!b.bytes.equals(packed)) {
        b.t.n = packed.reduce((n, v, i) => n + +(v !== b.bytes[i]), 0);
        b.t.output = packed;
      }
    }
  }
  // On a fresh bake the original terrain is still a single grid.
  for (const t of tiles) if (t.tx === 8 && t.tz === 4 && !t.d.fine?.size) {
    const { x0, z0, cell, n, heights, cover } = t.d;
    for (let z = 4050; z <= 4180; z += cell) {
      const q = x => (z - z0) / cell * n + (x - x0) / cell;
      const y = 12.1 - Math.max(0, z - 4110) / 35;
      for (let x = 8030; x <= 8150; x += cell) {
        const i = q(x); if (cover[i] === 3) continue;
        const blend = x < 8050 ? (heights[q(8020)] - y) * (8050 - x) / 30 : x > 8140 ? (heights[q(8160)] - y) * (x - 8140) / 20 : 0;
        const h = Math.round((y + blend) * 10) / 10;
        if (Math.abs(heights[i] - h) > .04) { heights[i] = h; t.n++; }
      }
    }
  }
  const MAN = path.join(DIR, 'manifest.json'), manTxt = fs.readFileSync(MAN, 'utf8'), manifest = JSON.parse(manTxt), chunks = new Map(), targets = [];
  for (const ck of ['14,7', '15,7', '15,8', '16,8', '14,8', '16,7']) { const meta = manifest.chunks[ck]; if (!meta) continue; const b = fs.readFileSync(path.join(DIR, meta.file)); chunks.set(ck, { ck, meta, buf: b, dec: decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) }); }
  for (const c of chunks.values()) c.dec.buildings.forEach((b, bi) => {
    if (!b.hEst || isHiddenFootprint(b.pts)) return; const n = b.pts.length / 2; let cx = 0, cz = 0; for (let k = 0; k < n; k++) { cx += b.pts[2 * k] / n; cz += b.pts[2 * k + 1] / n; }
    if (inside(cx, cz, YARD) || away(cx, cz, WALL) < 3) targets.push({ ck: c.ck, bi, h: b.h, P: b.pts, cx, cz });
  });
  const dirty = tiles.filter(t => t.n);
  console.log(`[fit-ttukseom] tiles ${dirty.length} (${dirty.map(t => t.tx + ',' + t.tz + ': ' + t.n).join(' ')}), boxes to hide ${targets.length}`);
  if (CHECK) process.exit(dirty.length || targets.length ? 1 : 0);
  for (const t of dirty) if (!t.output && t.d.fine?.size) throw Error('Rebuild coarse terrain first: ' + t.f);
  for (const t of dirty) fs.writeFileSync(t.f, t.output || new Uint8Array(encodeTerrainTile(t.d)));
  if (targets.length) hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'fit-ttukseom' });
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
