#!/usr/bin/env node
// Bake the real domestic flight timetable the airport gates and departure boards follow.
//   in:  data/transit/domestic-flights.json (scripts/fetch-airport-schedules.mjs, MOLIT TAGO through iseohyun/transit, KOGL Type 1)
//        data/transit/international-flights.json (the same file, Incheon and Korea Airports Corporations)
//   out: public/data/airports/domestic-flights.json and international-flights.json, read by public/airports/timetable.js when the player comes to an airport
// Times and routes are as published for the two sampled days. Which days of the week a flight runs is estimated from them.
// Usage: node scripts/bake-airport-schedules.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { SOURCE, ROWS, BAKED, INTL_ROWS, INTL_BAKED } from './airport-schedules/source.mjs';
import { pack, problems } from './airport-schedules/pack.mjs';
import { packInternational, internationalProblems } from './airport-schedules/international.mjs';
import { sites } from '../public/airports/sites.js';

const ROOT = path.resolve(import.meta.dirname, '..');

const read = file => {
  const rows = JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
  if (!rows.source.includes(SOURCE.commit)) throw Error(`${file} is not from the pinned commit: run scripts/fetch-airport-schedules.mjs`);
  return rows;
};
const checked = (table, bad) => {
  if (bad.length) throw Error('invalid timetable: ' + bad.slice(0, 5).join(', '));
  return JSON.stringify(table) + '\n';
};

export function bake() {
  const table = pack(read(ROWS), SOURCE.commit);
  return checked(table, problems(table, sites.map(s => s[0])));
}

export function bakeInternational() {
  const table = packInternational(read(INTL_ROWS), SOURCE.commit);
  return checked(table, internationalProblems(table));
}

if (process.argv[1] === import.meta.filename) for (const [text, out] of [[bake(), BAKED], [bakeInternational(), INTL_BAKED]]) {
  const file = path.join(ROOT, out);
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) { console.error(`[bake-airport-schedules] ${out} is stale`); process.exit(1); }
    console.log(`[bake-airport-schedules] ${out} is current`);
  } else {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    console.log(`[bake-airport-schedules] ${out} ${text.length} bytes`);
  }
}
