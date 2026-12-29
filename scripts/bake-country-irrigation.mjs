#!/usr/bin/env node
// Canals of the paddy plains, pumping and drainage stations and gates in the banks -> public/data/country/irrigation.json, drawn by public/countryside/irrigation
//   Canals: beside the farm roads of the game, on farmland, clear of buildings, railways, shelters, parked cars and villages.
//   Stations with a name: bus stops named after one (Korea Transportation Safety Authority, data.go.kr, no restrictions; OpenStreetMap via Overture Maps, ODbL), at
//   the nearest shore with room. The others: shores between farmland and inland water on ESA WorldCover 2021 (CC BY 4.0).
//   ESTIMATED: every single place, also where exactly a named station stands. It is no register of the works.
// Usage: node scripts/bake-country-irrigation.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { encode } from '../public/countryside/irrigation/format.js';
import { readStops } from './bake-rural-works.mjs';
import { banksIn } from './lib/country/irrigation-banks.mjs';
import { canalsIn } from './lib/country/irrigation-canals.mjs';
import { stationsOf } from './lib/country/irrigation-names.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/data/country/irrigation.json');

const tilesOf = letter => fs.readdirSync(path.join(ROOT, 'public/korea'))
  .map(name => new RegExp(`^${letter}_(-?\\d+)_(-?\\d+)\\.bin$`).exec(name)).filter(Boolean)
  .map(m => [Number(m[1]), Number(m[2])]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);

export function bake() {
  const banks = banksIn(tilesOf('lc'), stationsOf(readStops()));
  const canals = canalsIn(tilesOf('r')).filter(c => banks.every(b => Math.hypot(b.x - c.x, b.z - c.z) > 90));
  return { canals, banks };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const data = bake();
  const text = JSON.stringify({
    v: 1, estimated: true,
    source: 'roads and buildings of the game (V-World KOGL Type 1, Overture Maps and OpenStreetMap ODbL), ESA WorldCover 2021 CC BY 4.0, national bus stops (data.go.kr); scripts/bake-country-irrigation.mjs',
    ...encode(data),
  }) + '\n';
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(OUT, 'utf8') !== text) throw Error('run node scripts/bake-country-irrigation.mjs');
    console.log('[OK] irrigation.json');
  } else {
    fs.writeFileSync(OUT, text);
    const count = kind => data.banks.filter(b => b.kind === kind).length;
    console.log(`${data.canals.length} canals (${data.canals.filter(c => c.raised).length} on legs), ${count('drain')} drainage and ${count('lift')} pumping stations, ${count('sluice')} gates, ${text.length} bytes`);
    console.log(data.banks.filter(b => b.name).map(b => `${b.kind} ${b.name}`).join(', '));
  }
}
