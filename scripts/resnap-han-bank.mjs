#!/usr/bin/env node
/**
 * resnap-han-bank.mjs, set baked props (public/chunks/bake.json rows [slot, x, y, z, ...]) down on the Han River banks as the game draws them.
 *
 * The bakes take the ground from the terrain tiles. When a tile loads, dryHanBank (src/streamer.js) lowers the banks to a smooth
 * waterline, by up to several metres. Railings, pergolas, benches and kiosks baked before that were left hanging in the air.
 * This step moves rows that stand on the stored ground (within ON m) and hang more than ON m off the drawn ground by the difference.
 * Pavement furniture (STREET) more than GONE m up is taken out instead: it was sown along Olympic-daero and Gangbyeonbuk-ro on
 * the bank slope, where no pavement is drawn, and planters or hydrants strewn down that slope would be just as wrong.
 * Chevrons and delineators belong to the road, not the bank, and stay. Rows on decks and roofs stay, and so do rows whose drawn ground is under water.
 * A second run changes nothing. Writes bake.json, the bake_{tx}_{tz}.json tiles it touched.
 * Usage: node scripts/resnap-han-bank.mjs [--check]   (rerun after bake-park-props or a change to dryHanBank)
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { setHanRiverData } from '../src/hanriver.js';
import { bridgeSurfaceAt } from '../src/han-geo.js';
import { dryHanBank } from '../src/streamer.js';

const ROOT = path.resolve(import.meta.dirname, '..'), D = path.join(ROOT, 'public/chunks'), CHECK = process.argv.includes('--check');
const ON = .3, MIN = .15, WET = 3.7, GONE = 1; // the water stands at 3.55 m
const ROAD = /^(curve-chevron|road-delineator)$/, STREET = /^(seoul-(bollard-fence|tree-grate|hydrant|postbox)|sedge-planter|parcel-locker|bike-rack)$/;
const rd = f => JSON.parse(fs.readFileSync(f, 'utf8'));
setHanRiverData(rd(path.join(ROOT, 'public/data/han-river.json')));

const tiles = new Map();
function pair(k) {
  if (!tiles.has(k)) {
    const f = path.join(D, `height_${k}.bin`); let v = null;
    if (fs.existsSync(f)) {
      const b = fs.readFileSync(f), read = () => decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), 1);
      const stored = read(), drawn = dryHanBank(read());
      v = stored.heights.some((h, i) => Math.abs(h - drawn.heights[i]) > MIN) ? [stored, drawn] : null;
    }
    tiles.set(k, v);
  }
  return tiles.get(k);
}
// the two triangles of a terrain cell, split as the game draws them
function height(t, x, z) {
  const u = (x - t.x0) / t.cell, v = (z - t.z0) / t.cell, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * t.n + i, h = t.heights;
  return a + b <= 1 ? h[q] + (h[q + 1] - h[q]) * a + (h[q + t.n] - h[q]) * b : h[q + t.n + 1] + (h[q + t.n] - h[q + t.n + 1]) * (1 - a) + (h[q + 1] - h[q + t.n + 1]) * (1 - b);
}

const bake = rd(path.join(D, 'bake.json')), names = rd(path.join(D, 'bake-meta.json')).names, touched = new Set(), out = new Set();
let moved = 0, max = 0;
for (const r of bake) {
  const [, x, y, z] = r, k = Math.floor(x / 1e3) + '_' + Math.floor(z / 1e3), p = pair(k);
  if (!p) continue;
  const was = height(p[0], x, z), now = height(p[1], x, z), d = now - was;
  if (Math.abs(y - was) > ON || Math.abs(y - now) <= ON + .06 || now < WET || ROAD.test(names[r[0]]) || bridgeSurfaceAt(x, z, 2) != null) continue;
  if (y - now > GONE && STREET.test(names[r[0]])) { out.add(r); touched.add(k); continue; }
  r[2] = Math.round((y + d) * 10) / 10; if (r[2] === y) continue;
  moved++; max = Math.max(max, Math.abs(d)); touched.add(k);
}
console.log(`[resnap-han-bank] ${bake.length} rows, ${moved} set on the drawn bank (max ${max.toFixed(1)} m), ${out.size} street pieces taken off the slope, in ${touched.size} tiles`);
if (CHECK) process.exit(moved + out.size ? 1 : 0);
if (moved + out.size) {
  const kept = bake.filter(r => !out.has(r));
  const put = (f, v) => { fs.writeFileSync(f + '.tmp', JSON.stringify(v)); fs.renameSync(f + '.tmp', f); };
  const bare = r => typeof r[r.length - 1] == 'string' ? r.slice(0, -1) : r, T = new Map([...touched].map(k => [k, []]));
  for (const r of kept) T.get(Math.floor(r[1] / 1e3) + '_' + Math.floor(r[3] / 1e3))?.push(bare(r));
  put(path.join(D, 'bake.json'), kept);
  for (const [k, rows] of T) put(path.join(D, `bake_${k}.json`), rows);
}
