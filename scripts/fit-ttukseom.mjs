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
//   The same input gives the same files; a second run changes nothing.
// Usage: node scripts/fit-ttukseom.mjs [--check] [--root DIR]   (--root: a copy of the repository tree to write to)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { decodeChunk } from '../src/chunk-decode.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';

export const DECK = 11, FLAT = 8, EASE = 22, APRON = 15, BANK = 4.4, PIT = [7690, 4040, 7790, 4136];
export const YARD = [[7822.3, 4004.4], [7780.4, 4114.4], [7951.6, 4179.2], [7990.2, 4077.6], [7977.5, 4073], [7981.4, 4063.7], [7863.7, 4020.1]];
export const WALL = [[7443.1, 3799.2], [7464.7, 3806.1], [7463.7, 3810.3], [7453.9, 3807.3], [7450.6, 3813.9], [7440.6, 3810.7], [7439.8, 3807.4]];
export const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); };
export const away = (x, z, P) => inside(x, z, P) ? 0 : Math.min(...P.map((p, i) => seg(x, z, p, P[(i + 1) % P.length])));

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
  const MAN = path.join(DIR, 'manifest.json'), manTxt = fs.readFileSync(MAN, 'utf8'), manifest = JSON.parse(manTxt), chunks = new Map(), targets = [];
  for (const ck of ['14,7', '15,7', '15,8', '16,8', '14,8', '16,7']) { const meta = manifest.chunks[ck]; if (!meta) continue; const b = fs.readFileSync(path.join(DIR, meta.file)); chunks.set(ck, { ck, meta, buf: b, dec: decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) }); }
  for (const c of chunks.values()) c.dec.buildings.forEach((b, bi) => {
    if (!b.hEst || isHiddenFootprint(b.pts)) return; const n = b.pts.length / 2; let cx = 0, cz = 0; for (let k = 0; k < n; k++) { cx += b.pts[2 * k] / n; cz += b.pts[2 * k + 1] / n; }
    if (inside(cx, cz, YARD) || away(cx, cz, WALL) < 3) targets.push({ ck: c.ck, bi, h: b.h, P: b.pts, cx, cz });
  });
  const dirty = tiles.filter(t => t.n);
  console.log(`[fit-ttukseom] tiles ${dirty.length} (${dirty.map(t => t.tx + ',' + t.tz + ': ' + t.n).join(' ')}), boxes to hide ${targets.length}`);
  if (CHECK) process.exit(dirty.length || targets.length ? 1 : 0);
  for (const t of dirty) fs.writeFileSync(t.f, Buffer.from(encodeTerrainTile({ tx: t.tx, tz: t.tz, cell: t.d.cell, n: t.d.n, halo: t.d.halo, heights: t.d.heights, cover: t.d.cover })));
  if (targets.length) hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'fit-ttukseom' });
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
