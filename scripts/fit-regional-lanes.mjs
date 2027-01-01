#!/usr/bin/env node
// Give the ground roads outside Seoul the width and the line of their surveyed lanes (NGII HD road map, public/data/hd,
// KOGL Type 1). The national road tiles come from the address map: one line a street, a width by class or by hand, so the
// surveyed marks, stop lines and arrows did not lie on the asphalt.
//
// It always starts from the tiles of one commit (--from), so a second run gives the same bytes. Steps, scripts/lib/road-fit/:
//   lanes, claim     every surveyed lane goes to the drawn road beside it that runs the same way
//   chains, section  the outer lanes give a width and a middle every 10 m, one steady width a stretch, a smooth line
//   room, held       houses, tracks and unsurveyed streets keep their distance, hand-fitted places stay
//   nodes, apply     shared points move once for all roads that meet there, a change of width is a row of short pieces
//   crossings        mid-block crossings go with their road
// Expressways, ramps, decks and underpasses are not touched: they come from other sources (fit-regional-surfaces.mjs).
//
// Afterwards, in this order, most with a --check: build-regional-roundabouts, build-regional-decks, build-korea-tunnels,
//   build-safety-zones, build-regional-footways, build-toll-gates, build-rest-survey, bake-bus,
//   build-korea-bus-stops, bake-regional-rest-areas, build-citizen-areas, bake-food-discovery, bake-country-cemeteries,
//   bake-country-springs, bake-rural-works, bake-bus-termini, bake-country-relics, bake-freight, bake-regional-atlas, bake-rail-yard-roads, bake-regional-parking, bake-regional-mid,
//   build-road-paint --write.
// Use: node scripts/fit-regional-lanes.mjs [--write | --check] [--from=REV] [--near=x,z,metres] [--out=DIR]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { readPacks, savePacks } from './lib/regional-packs.mjs';
import { fitRoads } from './lib/road-fit/fit.mjs';
import { heldPlaces } from './lib/road-fit/held.mjs';
import { carryCrossings } from './lib/road-fit/crossings.mjs';
import { covered, looseEnds, sideBySide } from './lib/road-fit/check.mjs';
import { standing } from './lib/road-fit/room.mjs';

const BASE = 'ea27a546fecf2cdb66a10b4405cc87f06a239ed0'; // the last tiles before the fit
const arg = (k, d) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const write = process.argv.includes('--write'), check = process.argv.includes('--check'), KOREA = 'public/korea', dest = arg('out', KOREA);
mkdirSync(dest, { recursive: true });
if (write && check) throw Error('Choose either --write or --check');
const json = f => JSON.parse(readFileSync(f)), { origin } = json('public/chunks/manifest.json'), { rTiles } = json('public/data/korea-atlas.json');
const near = arg('near')?.split(',').map(Number);

// The tiles of the base commit in a folder of their own.
const old = mkdtempSync(join(tmpdir(), 'road-fit-')), made = mkdtempSync(join(tmpdir(), 'road-fit-made-'));
try {
  const crossings = readdirSync(KOREA).filter(f => /^xw_.*\.bin$/.test(f)), index = []; // rTiles names the cells of the north too
  for (let i = 0; i < rTiles.length; i += 2) index.push(rTiles[i], rTiles[i + 1]);
  const names = [...crossings]; for (let i = 0; i < index.length; i += 2) names.push(`r_${index[i]}_${index[i + 1]}.bin`);
  for (const f of names) writeFileSync(join(old, f), execFileSync('git', ['show', `${arg('from', BASE)}:${KOREA}/${f}`], { maxBuffer: 1 << 28 }));

  const tiles = readPacks(old, index), before = new Map([...tiles].map(([k, t]) => [k, t.roads]));
  const hdTiles = Object.keys(json('public/data/hd/index.json')).filter(k => { if (!near) return true; const [i, j] = k.split('_').map(v => v * 2000 + 1000); return Math.hypot(i - near[0], j - near[1]) < near[2] + 1500; }).sort();
  const { held, ground } = heldPlaces(origin);
  const fit = fitRoads(tiles, { hd: 'public/data/hd', hdTiles, korea: KOREA, keepOut: ground, held, log: s => console.log('  ' + s) });
  console.log(JSON.stringify(fit.stats));

  // The same ground looked at before and after.
  const was = [], is = [], isGround = r => !(r.fl & 1) && r.fl < 32;
  for (const [k, t] of tiles) if (t.roads !== before.get(k)) { was.push(...before.get(k).filter(isGround)); is.push(...t.roads.filter(isGround)); }
  const stands = standing(KOREA), a = covered(was, stands), b = covered(is, stands), ends = looseEnds(was, is, fit.moves), beside = [sideBySide(was), sideBySide(is)];
  console.log(`  ${was.length} records became ${is.length}. On houses ${a.building || 0} -> ${b.building || 0} places, on tracks ${a.rail || 0} -> ${b.rail || 0}, side by side ${beside.join(' -> ')}, joints ${ends.joints}, loose ends ${ends.loose}`);
  if (ends.loose) console.log(JSON.stringify(ends.places));

  if (near && dest === KOREA) process.exitCode = 0; // a look at one place writes nothing
  else {
    const to = check ? made : dest, save = write || check || dest !== KOREA;
    console.log(JSON.stringify(carryCrossings(old, to, crossings, fit.plans, fit.index, save)), JSON.stringify(savePacks(old, to, index, tiles, save)));
    if (check) for (const f of names) {
      const file = join(made, f), want = readFileSync(existsSync(file) ? file : join(old, f));
      if (!inflateRawSync(readFileSync(join(KOREA, f))).equals(inflateRawSync(want))) throw Error('Stale ' + f);
    }
  }
} finally { for (const d of [old, made]) rmSync(d, { recursive: true, force: true }); }
