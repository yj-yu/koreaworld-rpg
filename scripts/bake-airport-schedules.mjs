#!/usr/bin/env node
// Bake the real domestic flight timetable the airport gates and departure boards follow.
//   in:  data/transit/domestic-flights.json (scripts/fetch-airport-schedules.mjs, MOLIT TAGO through iseohyun/transit, KOGL Type 1)
//   out: public/data/airports/domestic-flights.json, read by public/airports/timetable.js when the player comes to an airport
// Times and routes are as published for the two sampled days. Which days of the week a flight runs is estimated from them.
// Usage: node scripts/bake-airport-schedules.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { SOURCE, ROWS, BAKED } from './airport-schedules/source.mjs';
import { pack, problems } from './airport-schedules/pack.mjs';
import { sites } from '../public/airports/sites.js';

const ROOT = path.resolve(import.meta.dirname, '..');

export function bake() {
  const rows = JSON.parse(fs.readFileSync(path.join(ROOT, ROWS), 'utf8'));
  if (!rows.source.includes(SOURCE.commit)) throw Error(`${ROWS} is not from the pinned commit: run scripts/fetch-airport-schedules.mjs`);
  const table = pack(rows, SOURCE.commit), bad = problems(table, sites.map(s => s[0]));
  if (bad.length) throw Error('invalid timetable: ' + bad.slice(0, 5).join(', '));
  return JSON.stringify(table) + '\n';
}

if (process.argv[1] === import.meta.filename) {
  const text = bake(), file = path.join(ROOT, BAKED);
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) { console.error(`[bake-airport-schedules] ${BAKED} is stale`); process.exit(1); }
    console.log(`[bake-airport-schedules] ${BAKED} is current`);
  } else {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    console.log(`[bake-airport-schedules] ${BAKED} ${text.length} bytes`);
  }
}
