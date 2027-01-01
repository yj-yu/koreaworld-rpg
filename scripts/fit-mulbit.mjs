#!/usr/bin/env node
// Mulbit Square (물빛광장) and the floating stage at Yeouido Hangang Park: ground for public/nature/mulbit.js.
//   The terrain source has humps and pits of 3 to 5 m where the real square lies level from the cycle path to the river stairs.
//   1. The square is levelled at BASE (ESTIMATE, the height of the lawns round it), falls to the river half a metre below the stairs and rises to the levee behind the
//      wide steps, and is eased into the old ground within EASE metres. River vertices stay as they are, halo copies are kept equal.
//   2. The generic 12 m block on the hull of the floating stage is hidden in place (lib/hide-buildings.mjs); the module draws the dome.
//   3. The ground of the basins, the deck and the stairs becomes stone paving (class 6), on which the game plants no trees, and the props standing in them are taken
//      out of the placement lists (the generic round fountain at the mapped point of this very fountain, four estimated spots of nature/han-park.json).
//   Outlines: public/data/nature/mulbit.json (OpenStreetMap, ODbL). A second run changes nothing.
// Usage: node scripts/fit-mulbit.mjs [--check] [--root DIR]   (--root: a copy of the repository tree to write to)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { editBank } from './lib/han-meter.mjs';
import { setHanRiverData } from '../src/hanriver.js';
import { decodeChunk } from '../src/chunk-decode.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';

const D = JSON.parse(fs.readFileSync(new URL('../public/data/nature/mulbit.json', import.meta.url)));
export const BASE = D.base, SIDE = [-36, 32], EASE = 20;
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/** along (s, metres from the land end of the upper basin, parallel to its slanted end) and across (v, + towards Mapo Bridge) */
export function local(x, z) { const [c, k] = D.dir, dx = x - D.origin[0], dz = z - D.origin[1], u = dx * c + dz * k, v = -dx * k + dz * c; return [u - D.skew * v, v]; }
/** wanted ground and how much of it counts, 0 to 1 */
export function wanted(x, z) {
  const [s, v] = local(x, z), h = s < -12 ? BASE + Math.min(2.4, (-12 - s) * .3) : s < 143 ? BASE : Math.max(3.62, BASE - (s - 143) / 44 * 4.3);
  const side = Math.max(0, SIDE[0] - v, v - SIDE[1]), end = Math.max(0, -20 - s, s - 187); return [h, 1 - smooth(Math.hypot(side, end) / EASE)];
}
/** inside the basins, the deck, the steps or the stairs: no trees, no props (the cycle path and the path between the basins keep theirs) */
export function inSquare(x, z, edge = 0) { const [s, v] = local(x, z); return v > -31 - edge && v < 29 + edge && ((s > -22 - edge && s < -12) || (s > -2.6 - edge && s < 124 + edge) || (s > 128 - edge && s < 186)); }
// Estimated beds under the stone and the thirteen water stairs. Keep
// the cycle path uphill. Let the shoulders meet the other paths at 7%
// and taper out before the approach to the crossing by the river.
function plazaGrade(tile) {
  let done = true;
  const updates = [];
  for (const [key, h] of tile.fine) {
    const i = Math.round(key / 2048), x0 = i * 50, z0 = (key - i * 2048) * 50;
    if (x0 < -4550 || x0 > -4100 || z0 < 3750 || z0 > 4150) continue;
    for (let k = 0; k < 2601; k++) {
      const x = x0 + k % 51, z = z0 + Math.floor(k / 51);
      const [s, v] = local(x, z);
      const left = -4.45, run = 3.45;
      if (s < left || s > 187 || h[k] <= 355) continue;
      const gap = Math.max(0, -31 - v, v - 29);
      // A single plane below the water stairs. Whole centimetres per
      // metre keep straight edges planar after the survey is encoded.
      const cm = Math.min(BASE * 100, Math.max(362, 730 - 5 * (x + 4279) + 9 * (z - 3928)));
      const edge = Math.max(0, 1 - Math.max(0, s) / 38, (s - 130) / 28);
      const keep = smooth(Math.max((left + run - s) / run, (s - 185) / 2, (gap - 14) / 26, (gap - 2) / 7 * edge));
      const fit = Math.min(cm + 7 * gap, Math.max(cm - 7 * gap, h[k]));
      const y = Math.round(fit + (h[k] - fit) * keep);
      if (y === h[k]) continue;
      if (!gap && s >= left + run && s < 185) done = false;
      updates.push([h, k, y]);
    }
  }
  // Do not ease a previously fitted shoulder a second time.
  if (done) return 0;
  for (const [h, k, y] of updates) h[k] = y;
  return updates.length;
}
const STONE = 6;
function main() {
  const at = process.argv.indexOf('--root'), ROOT = at > 0 ? path.resolve(process.argv[at + 1]) : path.resolve(import.meta.dirname, '..'), CHECK = process.argv.includes('--check'), DIR = path.join(ROOT, 'public/chunks');
  const buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  const tiles = [[-5, 3], [-5, 4]].map(([tx, tz]) => ({ tx, tz, f: path.join(DIR, `height_${tx}_${tz}.bin`) })).map(t => ({ ...t, d: decodeTerrainTile(buf(t.f)), n: 0 }));
  const each = f => { for (const t of tiles) for (let j = 0; j < t.d.n; j++) for (let i = 0; i < t.d.n; i++) { const [h, w] = wanted(t.d.x0 + i * t.d.cell, t.d.z0 + j * t.d.cell), q = j * t.d.n + i; if (w > 0 && t.d.cover[q] !== 3) f(t, q, h, w); } };
  // the eased ring depends on the old heights: a square that is level already is left alone, so that a second run changes nothing
  let level = true; each((t, q, h, w) => { if (w === 1 && Math.abs(t.d.heights[q] - h) > .06) level = false; });
  if (!level) each((t, q, h, w) => { const o = t.d.heights[q], y = Math.round((o + (h - o) * w) * 10) / 10; if (Math.abs(y - o) > .04) { t.d.heights[q] = y; t.n++; } });
  const MAN = path.join(DIR, 'manifest.json'), manTxt = fs.readFileSync(MAN, 'utf8'), manifest = JSON.parse(manTxt), chunks = new Map(), targets = [];
  for (const ck of ['-9,7', '-9,6', '-9,8', '-8,7', '-10,7', '-10,8', '-8,8', '-8,6', '-10,6']) { const meta = manifest.chunks[ck]; if (!meta) continue; const b = fs.readFileSync(path.join(DIR, meta.file)); chunks.set(ck, { ck, meta, buf: b, dec: decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) }); }
  for (const c of chunks.values()) c.dec.buildings.forEach((b, bi) => {
    if (isHiddenFootprint(b.pts)) return; const n = b.pts.length / 2; let cx = 0, cz = 0; for (let k = 0; k < n; k++) { cx += b.pts[2 * k] / n; cz += b.pts[2 * k + 1] / n; }
    if (Math.hypot(cx - D.stage.x, cz - D.stage.z) < 4) targets.push({ ck: c.ck, bi, h: b.h, P: b.pts, cx, cz });
  });
  for (const t of tiles) for (let j = 0; j < t.d.n; j++) for (let i = 0; i < t.d.n; i++) { const q = j * t.d.n + i; if (t.d.cover[q] !== 3 && t.d.cover[q] !== STONE && inSquare(t.d.x0 + i * t.d.cell, t.d.z0 + j * t.d.cell, 5)) { t.d.cover[q] = STONE; t.n++; } }
  const props = ['-5_3', '-5_4'].map(k => { const f = path.join(DIR, `bake_${k}.json`), was = JSON.parse(fs.readFileSync(f, 'utf8')); return { f, was, rows: was.filter(r => !inSquare(r[1], r[3])) }; }).filter(o => o.rows.length < o.was.length), names = JSON.parse(fs.readFileSync(path.join(DIR, 'bake-meta.json'), 'utf8')).names;
  console.log(`[fit-mulbit] props to take out: ${props.flatMap(o => o.was.filter(r => inSquare(r[1], r[3]))).map(r => names[r[0]]).join(', ') || 'none'}`);
  const HP = path.join(ROOT, 'public/data/nature/han-park.json'), hpTxt = fs.readFileSync(HP, 'utf8'), hp = JSON.parse(hpTxt), spots = hp.spots.filter(r => !inSquare(r[2] / 10, r[3] / 10)), gone = hp.spots.length - spots.length; console.log(`[fit-mulbit] spots of han-park.json to take out: ${gone}`);
  const refined = tiles.filter(t => t.d.fine?.size);
  if (refined.length) {
    setHanRiverData(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'))));
    for (const t of refined) {
      if (t.n) throw Error('Rebuild the original plaza before the Yeouido riverbank survey');
      const bank = editBank(fs.readFileSync(t.f));
      t.n = plazaGrade(bank.tile);
      if (t.n) t.output = bank.encode();
    }
  }
  const dirty = tiles.filter(t => t.n);
  console.log(`[fit-mulbit] tiles ${dirty.length} (${dirty.map(t => t.tx + ',' + t.tz + ': ' + t.n).join(' ')}), blocks to hide ${targets.length}`);
  if (CHECK) process.exit(dirty.length || targets.length || props.length || gone ? 1 : 0);
  if (gone) fs.writeFileSync(HP, JSON.stringify({ ...hp, spots }) + (hpTxt.endsWith('\n') ? '\n' : ''));
  for (const o of props) fs.writeFileSync(o.f, JSON.stringify(o.rows));
  for (const t of dirty) fs.writeFileSync(t.f, t.output || Buffer.from(encodeTerrainTile({ tx: t.tx, tz: t.tz, cell: t.d.cell, n: t.d.n, halo: t.d.halo, heights: t.d.heights, cover: t.d.cover })));
  if (targets.length) hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'fit-mulbit' });
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
