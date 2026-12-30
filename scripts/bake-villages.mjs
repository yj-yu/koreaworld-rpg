#!/usr/bin/env node
// The villages of the country outside Seoul -> public/data/country/v_{gx}_{gz}.bin and index.json
//   A village is a group of 8 to 220 low houses less than 48 m apart, outside towns. Houses and roads: the tiles the game draws (public/korea/m_*.bin, r_*.bin:
//   V-World KOGL Type 1, Overture Maps and OpenStreetMap ODbL). Towns: kr-dong-points registry with SGIS boundary checks.
//   ESTIMATED: which group is one village, where its entrance is (free ground at the widest road that leads in) and which free ground is the yard of a house.
// Usage: node scripts/bake-villages.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TILE, encodeVillages, decodeVillages } from '../public/countryside/village-format.js';
import { housesOf } from './lib/country/houses.mjs';
import { clusters } from './lib/country/clusters.mjs';
import { gateOf, yardsOf } from './lib/country/places.mjs';
import { createTowns } from './lib/country/towns.mjs';
import { joinTownships } from './lib/country/village-membership.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/data/country');
const SIDE = TILE / 500;
const RIM = 2; // chunks read beyond the tile, so a village on the edge is whole on both sides

/** Villages whose middle lies in a tile, from north west to south east */
export function villagesOf(gx, gz, towns) {
  const houses = [];
  for (let tz = gz * SIDE - RIM; tz < (gz + 1) * SIDE + RIM; tz++) {
    for (let tx = gx * SIDE - RIM; tx < (gx + 1) * SIDE + RIM; tx++) houses.push(...housesOf(tx, tz));
  }
  const out = [];
  for (const c of clusters(houses)) {
    if (Math.floor(c.x / TILE) !== gx || Math.floor(c.z / TILE) !== gz) continue;
    const town = towns.at(c.x, c.z);
    const gate = town && gateOf(c);
    if (gate) out.push({ x: c.x, z: c.z, r: c.r, houses: c.houses.length, town, gate, yards: yardsOf(c) });
  }
  return out.sort((a, b) => a.z - b.z || a.x - b.x);
}

export function bake(log = () => {}) {
  const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json')));
  const towns = createTowns();
  const names = new Map();
  const files = new Map();
  let villages = 0;
  let yards = 0;
  const tiles = [];
  for (let i = 0; i < atlas.mTiles.length; i += 2) tiles.push([atlas.mTiles[i], atlas.mTiles[i + 1]]);
  tiles.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  for (const [gx, gz] of tiles) {
    const list = villagesOf(gx, gz, towns);
    if (!list.length) continue;
    for (const v of list) {
      if (!names.has(v.town)) names.set(v.town, names.size);
      v.town = names.get(v.town);
      yards += v.yards.length;
    }
    villages += list.length;
    files.set(`v_${gx}_${gz}.bin`, encodeVillages(gx, gz, list));
    log(`${gx}_${gz}: ${list.length}`);
  }
  const index = {
    v: 1,
    estimated: true,
    source: 'Groups of houses in the building tiles of the game (V-World KOGL Type 1, Overture Maps and OpenStreetMap ODbL), scripts/bake-villages.mjs',
    villages,
    yards,
    tiles: [...files.keys()].map(f => f.slice(2, -4)),
    towns: [...names.keys()],
  };
  joinTownships(index, files);
  index.overhang = index.tiles.map(key => overhang(files.get('v_' + key + '.bin')));
  files.set('index.json', Buffer.from(JSON.stringify(index) + '\n'));
  return files;
}

// How far a village can extend beyond each tile edge, in whole metres.
// Use the packed centre and radius so rounding agrees with the game.
export function overhang(bytes) {
  const edge = [0, 0, 0, 0];
  for (const { x, z, r } of decodeVillages(0, 0, bytes)) {
    edge[0] = Math.max(edge[0], r - x);
    edge[1] = Math.max(edge[1], r - z);
    edge[2] = Math.max(edge[2], x + r - TILE);
    edge[3] = Math.max(edge[3], z + r - TILE);
  }
  return edge.map(Math.ceil);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = bake(process.argv.includes('--log') ? console.log : undefined);
  if (process.argv.includes('--check')) {
    const old = fs.readdirSync(OUT).filter(f => /^(?:v_.*\.bin|index\.json)$/.test(f));
    const same = old.length === files.size && [...files].every(([f, b]) => fs.existsSync(path.join(OUT, f)) && Buffer.compare(fs.readFileSync(path.join(OUT, f)), Buffer.from(b)) === 0);
    if (!same) {
      console.error('out of date: node scripts/bake-villages.mjs');
      process.exit(1);
    }
  } else {
    fs.mkdirSync(OUT, { recursive: true });
    for (const f of fs.readdirSync(OUT)) if (/^v_.*\.bin$/.test(f)) fs.rmSync(path.join(OUT, f));
    for (const [f, b] of files) fs.writeFileSync(path.join(OUT, f), b);
  }
  const { villages, yards, tiles } = JSON.parse(files.get('index.json'));
  const bytes = [...files.values()].reduce((n, b) => n + b.length, 0);
  console.log(`[OK] ${villages} villages, ${yards} yards, ${tiles.length} tiles, ${(bytes / 1024).toFixed(0)} KB, largest ${(Math.max(...[...files.values()].map(b => b.length)) / 1024).toFixed(0)} KB`);
}
