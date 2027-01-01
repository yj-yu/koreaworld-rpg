#!/usr/bin/env node
// Wintering and stopover sites of data/country-birds/sites.json -> public/data/country/birds.json
//   Counts are the sources' own; how many are drawn follows drawnOf() of public/countryside/birds/species.js.
//   ESTIMATED: where in a lake or among the fields each flock keeps. The bake searches the circles of sites.json on the 40 m land cover
//   (public/korea/lc_*.bin, ESA WorldCover 2021, CC BY 4.0) for open water, bare shore, tidal flat or farmland that is large enough for the flock.
// Usage: node scripts/bake-country-birds.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { landAt, toXZ } from './bake-salt-pans.mjs';
import { COMPANY, KINDS, drawnOf } from '../public/countryside/birds/species.js';
import { SEASONS, draw } from '../public/countryside/birds/calendar.js';
import { spread } from '../public/countryside/birds/layout.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/data/country/birds.json');
const [BUILT, FARM, SOIL, WATER] = [0, 11, 12, 13];
const STEP = 60;
export const MOST_FLOCKS = 24; // rows of the texture in shader.js

const open = l => l?.cover === FARM || l?.cover === SOIL;
/** Share of the points of a disc whose land passes a test */
function share(x, z, r, test) {
  let n = 1;
  let ok = +test(landAt(x, z));
  for (const part of [.4, .75, 1]) {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12 + part) * 2 * Math.PI;
      ok += test(landAt(x + r * part * Math.cos(a), z + r * part * Math.sin(a)));
      n++;
    }
  }
  return ok / n;
}
const wet = l => l?.cover === WATER;
/** Whether a flock of radius r can keep at a point, by the word `on` of sites.json */
export const FITS = {
  water: (x, z, r) => wet(landAt(x, z)) && share(x, z, r + 20, wet) >= .97,
  // cranes sleep standing in shallow water, a few steps from the bank
  shore: (x, z) => wet(landAt(x, z)) && share(x, z, 20, wet) > .9 && share(x, z, 90, l => !wet(l)) >= .15,
  farm: (x, z, r) => landAt(x, z)?.cover === FARM && share(x, z, r + 20, open) >= .97 && share(x, z, 130, l => l?.cover === BUILT) < .03,
  // mud that falls dry: sea with land not far off
  flat: (x, z) => landAt(x, z)?.sea && share(x, z, 60, l => l?.sea) >= .9 && share(x, z, 320, l => l && !l.sea) >= .08,
  beach: (x, z) => open(landAt(x, z)) && share(x, z, 30, open) >= .9 && share(x, z, 140, l => l?.sea) >= .15,
};
export const isWet = on => on === 'water' || on === 'shore' || on === 'flat';

/** Places in a search circle, in a steady drawn order, that keep clear of those taken */
function* places(area, r, taken, seed) {
  const [cx, cz] = toXZ(area.lat, area.lon).map(v => Math.round(v / STEP) * STEP);
  const reach = area.km * 1000;
  const list = [];
  for (let x = cx - reach; x <= cx + reach; x += STEP) {
    for (let z = cz - reach; z <= cz + reach; z += STEP) {
      if (Math.hypot(x - cx, z - cz) <= reach) list.push([draw(x / STEP, z / STEP + seed), x, z]);
    }
  }
  list.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  for (const [, x, z] of list) {
    if (taken.every(t => Math.hypot(t[0] - x, t[1] - z) > t[2] + r + 15) && FITS[area.on](x, z, r)) yield [Math.round(x), Math.round(z)];
  }
}

function pick(area, r, taken, seed, test = () => true) {
  for (const p of places(area, r, taken, seed)) if (test(p)) return p;
  return null;
}

/** The flocks of one line of sites.json: [birds, roost x, z, field x, z] */
function flocks(b, taken, seed, name) {
  const kind = KINDS[b.kind];
  const drawn = drawnOf(b.count);
  const n = Math.max(1, Math.round(drawn / COMPANY[b.kind]));
  return Array.from({ length: n }, (_, i) => {
    const birds = Math.floor(drawn * (i + 1) / n) - Math.floor(drawn * i / n);
    const r = spread(kind, birds);
    const a = pick(b.roost, r, taken, seed + i);
    const c = a && pick(b.field, r, [...taken, [...a, r]], seed + i + 50, p => { const d = Math.hypot(p[0] - a[0], p[1] - a[1]); return d > 350 && d < 4000; });
    if (!c) throw new Error(`${name}: no ${a ? b.field.on : b.roost.on} for flock ${i + 1} of ${b.kind}`);
    taken.push([...a, r], [...c, r]);
    return [birds, ...a, ...c];
  });
}

export function bake({ sites }) {
  return {
    sites: sites.map((s, k) => {
      const taken = [];
      const birds = s.birds.map((b, i) => ({
        kind: b.kind, count: b.count, when: b.when, season: SEASONS[b.season || b.kind], wet: [isWet(b.roost.on), isWet(b.field.on)],
        flocks: flocks(b, taken, k * 200 + i * 20, s.name),
      }));
      const all = birds.flatMap(b => b.flocks).flatMap(([, ax, az, bx, bz]) => [[ax, az], [bx, bz]]);
      const mid = j => Math.round((Math.min(...all.map(p => p[j])) + Math.max(...all.map(p => p[j]))) / 2);
      const [x, z] = [mid(0), mid(1)];
      const r = Math.ceil(Math.max(...all.map(p => Math.hypot(p[0] - x, p[1] - z))));
      return { name: s.name, ko: s.ko, lat: s.lat, lon: s.lon, x, z, r, birds };
    }),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const data = bake(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/country-birds/sites.json'), 'utf8')));
  const text = `{"sites":[\n${data.sites.map(s => JSON.stringify(s)).join(',\n')}\n]}\n`;
  if (!process.argv.includes('--check')) {
    fs.writeFileSync(OUT, text);
    for (const s of data.sites) console.log(`${s.name}: r ${s.r} m, ` + s.birds.map(b => `${b.kind} ${b.count} -> ${b.flocks.reduce((n, f) => n + f[0], 0)} in ${b.flocks.length}`).join(', '));
  } else if (fs.readFileSync(OUT, 'utf8') !== text) {
    throw Error('run node scripts/bake-country-birds.mjs');
  } else {
    console.log('[OK] birds.json');
  }
}
