#!/usr/bin/env node
// Plans of the industrial complexes: data/industry/sites.json (hand-kept, with sources) and the map of the game -> public/data/industry/<id>.json
//   { id, name, p: [[kind, x, z, heading in degrees, sizes ...], ...], own: [numbers of the pieces that stand on the rails of the map], short: [[documented length of a dock, length there is room for]] }. Kinds and sizes: public/industry/shapes.js.
//   The planners (scripts/industry/) only use ground without a building, road, rail or water. Usage: node scripts/bake-industry.mjs [--check] [id ...]
import fs from 'node:fs';
import { PLACES, AREAS } from '../public/industry/places.js';
import { groundOf } from './industry/map.mjs';
import { placer } from './industry/place.mjs';
import { yard } from './industry/yard.mjs';
import { petro } from './industry/petro.mjs';
import { steel } from './industry/steel.mjs';
const OUT = 'public/data/industry/',
  PLAN = { yard, petro, steel };
export const SITES = JSON.parse(fs.readFileSync(new URL('../data/industry/sites.json', import.meta.url), 'utf8')).sites;
/** Ground of a site, with everything outside the drawn outlines closed where the plan has any */
export const ground = id => {
  const [, x, z, r] = PLACES.find(p => p[0] === id);
  return groundOf(x, z, r);
};
export function plan(id) {
  const areas = AREAS[id].map(A => A.flatMap((v, i) => (i % 2 ? [] : [[v, A[i + 1]]]))),
    s = { ...SITES[id], areas },
    M = ground(id);
  if (s.kind !== 'steel') M.close(areas);
  const T = placer(M, id);
  T.main = PLAN[s.kind](T, s);
  return T;
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const check = process.argv.includes('--check'),
    only = process.argv.slice(2).filter(a => !a.startsWith('--'));
  let bytes = 0,
    all = 0,
    stale = 0;
  fs.mkdirSync(OUT, { recursive: true });
  for (const [id] of PLACES) {
    if (only.length && !only.includes(id)) continue;
    const T = plan(id),
      text = JSON.stringify({ id, name: SITES[id].name, own: [...T.own], short: T.short, p: T.rows }) + '\n',
      f = OUT + id + '.json';
    bytes += text.length;
    all += T.rows.length;
    if (check) {
      if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== text) {
        console.error('[STALE] ' + f);
        stale++;
      }
      continue;
    }
    fs.writeFileSync(f, text);
    const n = {};
    for (const [k] of T.rows) n[k] = (n[k] || 0) + 1;
    console.log(
      id,
      T.main,
      JSON.stringify(n),
      T.short.length ? 'shorter ' + JSON.stringify(T.short) : '',
      T.lost.length ? 'no room: ' + T.lost.join('; ') : '',
    );
  }
  if (stale) process.exit(1);
  console.log(`${check ? '[OK] ' : ''}${all} pieces, ${bytes} bytes`);
}
