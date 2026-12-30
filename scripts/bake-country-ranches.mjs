#!/usr/bin/env node
// Ranches of data/country-animals/ranches.json -> public/data/country/ranches.json
//   Where a ranch is: the bus stop of its name in public/bus (open data of the regions, see there), or the place given in the table.
//   ESTIMATED: which ground near the stop is its pasture. The bake takes the open ground nearest to the stop on the 40 m land cover (public/korea/lc_*.bin,
//   ESA WorldCover 2021, CC BY 4.0) that has room for the herds, and beside it a level place for the pen where they spend the night and the winter.
// Usage: node scripts/bake-country-ranches.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { landAt, toXZ } from './bake-salt-pans.mjs';
import { roomFor } from '../public/countryside/animals/ground.js';
import { apartOf, drawnOf } from '../public/countryside/animals/ranches.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const TABLE = path.join(ROOT, 'data/country-animals/ranches.json');
const OUT = path.join(ROOT, 'public/data/country/ranches.json');
const STEP = 20;
const [GRASS, FARM, SOIL] = [2, 11, 12];

const pasture = l => l?.cover === GRASS || l?.cover === FARM;
const firm = l => pasture(l) || l?.cover === SOIL;

/** Share of the points of a disc whose land passes a test */
export function share(x, z, r, test) {
  let n = 1;
  let ok = +test(landAt(x, z));
  for (const part of [.35, .7, 1]) {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12 + part) * 2 * Math.PI;
      ok += +test(landAt(x + r * part * Math.cos(a), z + r * part * Math.sin(a)));
      n++;
    }
  }
  return ok / n;
}

/** All places of the bus stop with this name: [[x, z], ...] */
export function stopsOf([region, name]) {
  const dir = path.join(ROOT, 'public/bus', region);
  const out = [];
  for (const file of fs.readdirSync(dir).filter(f => /^t_.*\.json$/.test(f)).sort()) {
    const text = fs.readFileSync(path.join(dir, file), 'utf8');
    if (!text.includes(name)) continue;
    // The fifth field is the stop name, even when a fare area follows it.
    for (const [x, z, , , stop] of JSON.parse(text).s) {
      if (stop === name) out.push([x / 10, z / 10]);
    }
  }
  if (!out.length) throw new Error(`no stop ${name} in ${region}`);
  return out;
}

/** Points round a place, the nearest first */
function* round(cx, cz, from, to) {
  for (let r = from; r <= to; r += STEP) {
    const n = Math.max(8, Math.round(r / 5));
    for (let k = 0; k < n; k++) yield [Math.round(cx + r * Math.cos(k / n * 2 * Math.PI)), Math.round(cz + r * Math.sin(k / n * 2 * Math.PI))];
  }
}

function place(row) {
  const [sx, sz] = row.stop ? stopsOf(row.stop)[0] : toXZ(...row.at);
  // room for the herds side by side, at most a circle of 110 m
  const need = Math.max(...row.herds.map(([breed, count]) => roomFor(drawnOf(count), apartOf(breed))));
  const clear = (x, z, r) => !row.clear || Math.hypot(x - row.clear[0], z - row.clear[1]) > row.clear[2] + r;
  for (const k of [1, .8, .65, .5]) {
    const r = Math.min(110, Math.round(need * k * (row.herds.length > 1 ? 1.9 : 1.15)));
    for (const [x, z] of round(sx, sz, r + 15, row.km * 1000)) {
      if (!clear(x, z, r) || share(x, z, r, pasture) < .92) continue;
      if (row.home === false) return { x, z, r };
      for (const [hx, hz] of round(x, z, r + 20, r + 80)) {
        if (clear(hx, hz, 20) && share(hx, hz, 16, firm) === 1) return { x, z, r, home: [hx, hz] };
      }
    }
  }
  return null;
}

export function bake({ ranches }, log = () => {}) {
  const out = [];
  for (const row of ranches) {
    const at = place(row);
    log(`${row.ko}: ${at ? `${at.x}, ${at.z}, r ${at.r}${at.home ? '' : ', no yard'}` : 'no pasture found'}`);
    if (at) out.push({ name: row.name, ko: row.ko, ...at, herds: row.herds.map(([breed, count]) => ({ breed, count })), est: row.source === 'name' ? 1 : 0 });
  }
  return { ranches: out };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const data = bake(JSON.parse(fs.readFileSync(TABLE, 'utf8')), check ? undefined : console.log);
  const text = `{"ranches":[\n${data.ranches.map(r => JSON.stringify(r)).join(',\n')}\n]}\n`;
  if (!check) fs.writeFileSync(OUT, text);
  else if (fs.readFileSync(OUT, 'utf8') !== text) throw Error('run node scripts/bake-country-ranches.mjs');
  else console.log('[OK] ranches.json');
}
