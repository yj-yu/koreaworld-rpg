// Areas whose drawn roads stay as they are when a data step reshapes chunk roads (realign-roads-to-hd,
// narrow-roads-to-hd). Shared so both steps leave the same places alone.
import fs from 'node:fs';
import path from 'node:path';
import { MEDIANS } from '../../public/structs/road-paint.js';
import { setHanBridgePacked, HAN_BRIDGE_PROFILES } from '../../src/han-geo.js';

// chunks whose road paint is hand-fitted to a signature of every road in the chunk (public/structs/road-paint.js:
// Mojeongyo 0,-1, ASEM Tower 14,12, the MEDIANS forks and 0,19) keep all their roads
export const PAINT_FIT = new Set(['0,-1', '14,12', '0,19', ...Object.entries(MEDIANS).flatMap(([x, o]) => Object.keys(o).map(z => x + ',' + z))]);
// chunks that hand-fitted site tests and fit scripts read (2026-12-18, found by logging which chunk and height tiles each
// failing test opened after a full move): footways, station entrances, building bases and plazas fitted to the old roads
// (Seoul Station, Seoullo, Hoehyeon, Namdaemun, Myeongdong, Jongno zebras, Hapjeong, SNU campus and Gwanak-ro, Seocho SAC,
// Yeongdong-daero works, Taereung, the Grand Central frontage). Moving them needs a per-site refit, so they stay for now.
export const SITE_PINS = '-1,-1 -1,-2 -1,0 -1,1 -1,2 -1,3 -11,2 -11,3 -11,4 -11,5 -12,2 -12,3 -12,4 -12,5 -13,2 -13,3 -13,4 -13,5 -14,2 -14,3 -14,4 -14,5 -2,-1 -2,-2 -2,0 -2,1 -2,2 -2,3 -3,0 -3,1 -3,18 -3,19 -3,2 -3,20 -3,21 -3,22 -3,23 -3,24 -3,25 -3,3 -4,0 -4,1 -4,11 -4,17 -4,18 -4,19 -4,2 -4,20 -4,21 -4,22 -4,23 -4,24 -4,25 -4,3 -5,17 -5,18 -5,19 -5,20 -5,21 -5,22 -5,23 -5,24 -5,25 -5,26 -5,27 -6,17 -6,18 -6,19 -6,20 -6,21 -6,22 -6,23 -6,24 -6,25 -6,26 -6,27 -9,9 0,-1 0,-2 0,0 0,1 0,2 0,3 1,-1 1,-2 1,0 1,1 1,2 1,3 13,10 14,10 14,11 14,12 14,13 15,10 15,11 15,12 15,13 17,-12 2,-1 2,-2 2,0 2,1 2,2 2,3 3,-1 3,-2 3,0 3,1 3,2 3,3 6,18 6,19 7,18 7,19'.split(' ');

// Han bridge landings: ramps, decks and the ground under them are tuned together (build-han-bridges, levee, grade), so a
// road within LAND m of a deck end stays where it is (moving one there sank the Hangang-daegyo landing 2.7 m).
export const LAND = 200;
export function hanLandings(root) {
  const out = [];
  const hr = JSON.parse(fs.readFileSync(path.join(root, 'public/data/han-river.json'), 'utf8'));
  setHanBridgePacked(hr.packed);
  for (const b of HAN_BRIDGE_PROFILES) for (const d of b.decks) for (const s of [d.sA, d.sB]) out.push([b.x1 + b.ux * s, b.z1 + b.uz * s]);
  // Mojeongyo over Cheonggyecheon: crossings hand-fitted on these exact ribbons (scripts/fit-mojeongyo-crossings.mjs)
  out.push([30, -330]);
  return out;
}

// true where a road point must keep its drawn geometry
export function pinTest(root, { sitePins = true } = {}) {
  const fit = new Set(PAINT_FIT);
  if (sitePins) for (const k of SITE_PINS) fit.add(k);
  const landings = hanLandings(root);
  return (x, z) => fit.has(Math.floor(x / 500) + ',' + Math.floor(z / 500)) || landings.some(([a, b]) => Math.hypot(a - x, b - z) < LAND);
}
