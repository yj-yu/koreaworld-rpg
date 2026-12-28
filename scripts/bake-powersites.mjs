#!/usr/bin/env node
// Plans of the power stations: data/power/stations.json (hand-kept, with sources) and the map of the game -> public/data/powersites/<id>.json and the short list public/powersites/places.js
//   { id, name, station: { fuel, units, year, mw, closed, heat }, own: [pieces that stand on a footprint or in the water on purpose], p: [[kind, x, z, heading in degrees, sizes ...], ...] }. Kinds: public/powersites/kinds.js and public/industry/shapes.js.
//   Usage: node scripts/bake-powersites.mjs [--check] [id ...]
import fs from 'node:fs';
import { install } from '../public/powersites/kinds.js';
import { groundOf } from './industry/map.mjs';
import { placer } from './industry/place.mjs';
import { station } from './powersites/plan.mjs';
install();
const OUT = 'public/data/powersites/',
  LIST = 'public/powersites/places.js';
export const { stations: STATIONS } = JSON.parse(fs.readFileSync(new URL('../data/power/stations.json', import.meta.url), 'utf8'));
export const ground = id => groundOf(...STATIONS[id].at);
export function plan(id) {
  const T = placer(ground(id), id);
  T.units = station(T, STATIONS[id]);
  return T;
}
const list = () =>
  '// The power stations outside Seoul: [id, x, z, reach, folder of their data], metres in the game\'s plane. All that is read before a player comes near one.\n' +
  '//   Written by scripts/bake-powersites.mjs from data/power/stations.json.\n' +
  'export const STATIONS = [\n' + Object.entries(STATIONS).map(([id, s]) => `  ['${id}', ${s.at.join(', ')}, 'powersites'],\n`).join('') + '];\n' +
  '/** Whether (x, z) lies on the ground of one: public/props/industry.js leaves out the chimneys it would guess there */\n' +
  'export const onStation = (x, z) => STATIONS.some(([, a, b, r]) => Math.hypot(x - a, z - b) < r * 0.8);\n';
if (import.meta.url === 'file://' + process.argv[1]) {
  const check = process.argv.includes('--check'),
    only = process.argv.slice(2).filter(a => !a.startsWith('--'));
  let bytes = 0,
    all = 0,
    stale = 0;
  fs.mkdirSync(OUT, { recursive: true });
  const put = (f, text) => {
    if (!check) return fs.writeFileSync(f, text);
    if (fs.existsSync(f) && fs.readFileSync(f, 'utf8') === text) return;
    console.error('[STALE] ' + f);
    stale++;
  };
  put(LIST, list());
  for (const [id, s] of Object.entries(STATIONS)) {
    if (only.length && !only.includes(id)) continue;
    const T = plan(id),
      { fuel, year, closed, heat } = s,
      mw = s.total || Math.round(s.mw.reduce((a, b) => a + b, 0)),
      text = JSON.stringify({ id, name: s.name, station: { fuel, units: T.units, mw, year, closed, heat }, own: [...T.own], p: T.rows }) + '\n';
    bytes += text.length;
    all += T.rows.length;
    put(OUT + id + '.json', text);
    if (check) continue;
    const n = {};
    for (const [k] of T.rows) n[k] = (n[k] || 0) + 1;
    console.log(id, JSON.stringify(n), T.lost.length ? 'no room: ' + T.lost.join('; ') : '');
  }
  if (stale) process.exit(1);
  console.log(`${check ? '[OK] ' : ''}${all} pieces, ${bytes} bytes`);
}
