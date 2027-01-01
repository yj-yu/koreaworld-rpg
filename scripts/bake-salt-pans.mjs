#!/usr/bin/env node
// Blocks of salt pans -> public/data/nature/salt-pans.json
//   How many: hectares by township and county in data/sea/salterns.json. Where: ESTIMATED. Blocks of the farmland grid (public/nature/farmland-plan.js) that are open,
//   flat enough to be drawn as fields and close to the sea on the 40 m land cover (public/korea/lc_*.bin, ESA WorldCover 2021, CC BY 4.0), in groups, nearest the sea
//   first, until the hectares of the place are met. Then maximise agreement with OpenStreetMap salt pond outlines
//   at the same block and open-ground budgets. Survey source and ODbL attribution in scripts/salt-source/extract.py.
// Usage: node scripts/bake-salt-pans.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { CELL } from '../public/nature/farmland-plan.js';
import { hash } from '../public/nature/kit.js';
import { fit, survey } from './salt-source/fit.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/data/nature/salt-pans.json');
const LC = 16000;
const SIDE = 400;
const WATER = 13;
const FARM = 11;
const SOIL = 12;
export const HECTARES = CELL * CELL / 1e4;
export const toXZ = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];

export const ponds = survey(CELL, toXZ);
const files = new Map();
/** { cover, sea } of the 40 m cell at a point; null without a file */
export function landAt(x, z) {
  const gx = Math.floor(x / LC);
  const gz = Math.floor(z / LC);
  const tile = gx * 1e4 + gz; // asked for by the million: no path is put together for a tile that is known
  let bytes = files.get(tile);
  if (bytes === undefined) {
    const file = path.join(ROOT, `public/korea/lc_${gx}_${gz}.bin`);
    bytes = fs.existsSync(file) ? zlib.inflateRawSync(fs.readFileSync(file)) : null;
    files.set(tile, bytes);
  }
  if (!bytes) return null;
  const k = Math.floor((z - gz * LC) / 40) * SIDE + Math.floor((x - gx * LC) / 40);
  const bits = 8 + SIDE * SIDE;
  const cover = bytes[8 + k];
  return { cover, sea: (cover === WATER || cover === 255) && bytes.length > bits && (bytes[bits + (k >> 3)] & (1 << (k & 7))) !== 0 };
}
/** Metres from a point to the sea, up to 1,600 */
function toSea(x, z) {
  for (let r = 80; r <= 1600; r += 80) {
    const n = Math.max(8, Math.round(r / 40));
    for (let k = 0; k < n; k++) if (landAt(x + r * Math.cos(k / n * 2 * Math.PI), z + r * Math.sin(k / n * 2 * Math.PI))?.sea) return r;
  }
  return 1e4;
}
/** Share of open ground on a block: fields and bare soil. 0 where more than a tenth of it or its middle is sea */
export function openGround(i, j) {
  if (landAt((i + .5) * CELL, (j + .5) * CELL)?.sea) return 0;
  let open = 0;
  let sea = 0;
  for (let a = 0; a < 6; a++) {
    for (let b = 0; b < 6; b++) {
      const land = landAt((i + (a + .5) / 6) * CELL, (j + (b + .5) / 6) * CELL);
      if ([FARM, SOIL].includes(land?.cover)) open++;
      if (land?.sea) sea++;
    }
  }
  return sea > 3 ? 0 : open / 36;
}
/** Blocks of one place, best first until its hectares are met */
export function choose(place, taken) {
  const [x, z] = toXZ(place.lat, place.lon);
  const r = place.km * 1000;
  const list = [];
  for (let i = Math.floor((x - r) / CELL); i * CELL < x + r; i++) {
    for (let j = Math.floor((z - r) / CELL); j * CELL < z + r; j++) {
      const cx = (i + .5) * CELL;
      const cz = (j + .5) * CELL;
      if (Math.hypot(cx - x, cz - z) > r || taken.has(i + ',' + j)) continue;
      const open = openGround(i, j);
      if (open < .5) continue;
      const sea = toSea(cx, cz);
      if (sea > 1600) continue;
      // pans lie in groups of some forty hectares behind one dike
      list.push({ i, j, open, rank: sea / 1600 + .9 * hash(Math.floor(i / 3), Math.floor(j / 3), 71) - .8 * open });
    }
  }
  list.sort((a, b) => a.rank - b.rank || a.i - b.i || a.j - b.j);
  const out = [];
  let ha = 0;
  for (const b of list) {
    if (ha + HECTARES * b.open / 2 > place.ha) break;
    ha += HECTARES * b.open;
    out.push(b);
  }
  return { blocks: fit(list, out, ponds), ha, baseline: out };
}
export function bake(places, log = () => {}) {
  const taken = new Set();
  const pairs = [];
  for (const place of places) {
    const { blocks, ha } = choose(place, taken);
    for (const { i, j } of blocks) {
      taken.add(i + ',' + j);
      pairs.push([i, j]);
    }
    log(`${place.name}: ${blocks.length} blocks, ${ha.toFixed(0)} of ${place.ha} ha`);
  }
  // The renderer reads a set. Adjacent grid columns compress well together.
  pairs.sort(([i, j], [x, y]) => i - x || j - y);
  return { at: pairs.flat() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const { places } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/sea/salterns.json'), 'utf8'));
  const text = JSON.stringify(bake(places, check ? undefined : console.log)) + '\n';
  if (!check) fs.writeFileSync(OUT, text);
  else if (fs.readFileSync(OUT, 'utf8') !== text) throw Error('run node scripts/bake-salt-pans.mjs');
  else console.log('[OK] salt-pans.json');
}
