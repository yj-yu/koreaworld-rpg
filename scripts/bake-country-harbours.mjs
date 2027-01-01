#!/usr/bin/env node
// Places at the water side of small fishing villages -> public/data/country/harbours.json
//   Which villages: those of public/data/country whose rim lies within NEAR metres of the sea, and the fishing harbours of public/data/port-boats.bin
//   (stops named after harbours and fish markets, OpenStreetMap via Overture Maps, ODbL). Sea: the 40 m land cover with its sea bit (public/korea/lc_*.bin,
//   ESA WorldCover 2021, CC BY 4.0). Free of the roads and buildings that the game draws.
//   Additional shores: Ministry of Oceans and Fisheries surveys (data/sea/fishing-shores.md), only outside the original set.
//   ESTIMATED: every single place. The game looks for the drawn water line there and leaves out what does not fit (public/countryside/harbour/footing.js).
// Usage: node scripts/bake-country-harbours.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JEJU_HARBOUR } from '../public/props/jeju-harbour-data.js';
import { decodeVillages } from '../public/countryside/village-format.js';
import { MOLE, OPEN, PORT, encodeSpots } from '../public/countryside/harbour/spots.js';
import { landAt } from './bake-salt-pans.mjs';
import { clear } from './lib/country/ground.mjs';
import { fishingShores } from './lib/country/fishing-shores.mjs';
import { createTowns } from './lib/country/towns.mjs';
import { onBeach } from './lib/bathing-beaches.mjs';
import { O, korea, segD } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA = path.join(ROOT, 'public/data');
const OUT = path.join(DATA, 'country/harbours.json');
const CELL = 40;
const NEAR = 150;      // metres from the rim of a village to the sea
const APART = 46;      // metres between two places
const MOST = 8;        // places of a village
const MOLES = 2;       // places on the breakwaters of a harbour
const BOATS = 180;     // metres to a moored fishing boat at a harbour quay
const FETCH = 3000;    // metres of open water before a shore that takes the waves
const SAND = 25;       // metres round a bathing beach kept free
const BARE = 5;        // metres of free ground round a place
const COAST = 40;      // metres from a cell of the shore to the sea before it
const NO_GROUND = new Set([1, 10, 13, 255]); // woods, wetland, water, unknown
const HOME = 13000;    // the area of Seoul, public/countryside/index.js

const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const isSea = (x, z) => landAt(x, z)?.sea === true;

/** Buckets of points for the question what is near */
function buckets(size) {
  const map = new Map();
  const key = (x, z) => Math.floor(x / size) + ',' + Math.floor(z / size);
  return {
    add(p) { map.get(key(p.x, p.z))?.push(p) || map.set(key(p.x, p.z), [p]); },
    near(x, z, r) {
      for (let a = -1; a <= 1; a++) {
        for (let b = -1; b <= 1; b++) for (const p of map.get(key(x + a * size, z + b * size)) || []) if (Math.hypot(p.x - x, p.z - z) < r) return true;
      }
      return false;
    },
  };
}

/** Moored fishing boats: [{ x, z }] */
function boats() {
  const b = fs.readFileSync(path.join(DATA, 'port-boats.bin'));
  const out = [];
  for (let i = 0, o = 12; i < b.readUInt32LE(8); i++, o += 10) if (b[o + 9] === 0) out.push({ x: b.readInt32LE(o) / 10, z: b.readInt32LE(o + 4) / 10 });
  return out;
}

/** Fishing harbours as places like villages: boats less than 400 m from each other */
export function harboursOf(list) {
  const left = new Set(list);
  const out = [];
  for (const first of list) {
    if (!left.delete(first)) continue;
    const group = [first];
    for (const p of group) for (const q of left) if (Math.hypot(p.x - q.x, p.z - q.z) < 400) { left.delete(q); group.push(q); }
    const x = group.reduce((s, p) => s + p.x, 0) / group.length;
    const z = group.reduce((s, p) => s + p.z, 0) / group.length;
    out.push({ x, z, r: Math.max(...group.map(p => Math.hypot(p.x - x, p.z - z))), houses: 60, harbour: true });
  }
  return out;
}

function villages() {
  const out = [];
  for (const t of json('public/data/country/index.json').tiles) {
    const [gx, gz] = t.split('_').map(Number);
    out.push(...decodeVillages(gx, gz, fs.readFileSync(path.join(DATA, `country/v_${t}.bin`))));
  }
  return out;
}

/** Ground that others furnish: beach walks, container quays, the car ferry berths of Jeju */
function taken() {
  const lines = [];
  for (const [f, list] of [['promenades', 'beaches'], ['seafronts', 'fronts']]) {
    for (const { paths } of json(`public/props/${f}.json`)[list]) for (const P of paths) for (let i = 0; i + 3 < P.length; i += 2) lines.push([P.slice(i, i + 4), 40]);
  }
  for (const q of json('public/props/ports.json').quays) lines.push([q.p, q.yard + 100]);
  for (const [x, z] of JEJU_HARBOUR.berths) lines.push([[x, z, x, z], 300]);
  return (x, z) => lines.some(([p, r]) => Math.abs(p[0] - x) < 2500 && Math.abs(p[1] - z) < 2500 && segD(x, z, ...p) < r);
}

/** Where the sea is from a cell of the shore: unit vector over the 24 cells round it, or null in a cove that looks every way */
export function seaward(x, z, sea = isSea) {
  let dx = 0;
  let dz = 0;
  for (let a = -2; a <= 2; a++) {
    for (let b = -2; b <= 2; b++) {
      if ((!a && !b) || !sea(x + a * CELL, z + b * CELL)) continue;
      const l = Math.hypot(a, b);
      dx += a / l / l;
      dz += b / l / l;
    }
  }
  const l = Math.hypot(dx, dz);
  return l > .8 ? [dx / l, dz / l] : null;
}

/** The place on one cell of the shore, or null */
function placeAt(cx, cz) {
  const land = landAt(cx, cz);
  if (!land || land.sea || NO_GROUND.has(land.cover)) return null;
  if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => isSea(cx + a * CELL, cz + b * CELL))) return null;
  const to = seaward(cx, cz);
  if (!to) return null;
  const at = d => [cx + to[0] * d, cz + to[1] * d];
  let edge = 0;
  while (edge <= COAST && !isSea(...at(edge))) edge += 2;
  if (edge > COAST) return null;
  let mole = false;
  for (let d = CELL; d <= 3 * CELL; d += CELL / 2) mole ||= isSea(...at(edge - d));
  let open = true;
  for (let d = 60; d <= FETCH; d += 140) open &&= isSea(...at(edge + d));
  for (let back = 10; back <= 34; back += 4) {
    const [x, z] = at(edge - back);
    if (!isSea(x, z) && clear(x, z, BARE)) return { x, z, yaw: Math.atan2(to[0], to[1]), flags: (open ? OPEN : 0) | (mole ? MOLE : 0) };
  }
  return null;
}

export function bake(places, moored, { busy = () => false } = {}) {
  const fleet = buckets(BOATS);
  moored.forEach(fleet.add);
  const used = buckets(APART);
  const out = [];
  for (const place of places) {
    const reach = place.r + NEAR + (place.harbour ? 100 : 0);
    const found = [];
    for (let i = Math.floor((place.x - reach) / CELL); i * CELL < place.x + reach; i++) {
      for (let j = Math.floor((place.z - reach) / CELL); j * CELL < place.z + reach; j++) {
        const cx = (i + .5) * CELL;
        const cz = (j + .5) * CELL;
        const d = Math.hypot(cx - place.x, cz - place.z);
        const spot = d < reach && Math.hypot(cx, cz) > HOME ? placeAt(cx, cz) : null;
        if (!spot || busy(spot.x, spot.z)) continue;
        // encodeSpots stores whole metres. Test both the shore candidate
        // and the position the client will actually decode at the margin.
        if (onBeach(spot.x, spot.z, SAND) ||
            onBeach(Math.round(spot.x), Math.round(spot.z), SAND)) continue;
        if (fleet.near(spot.x, spot.z, BOATS)) spot.flags |= PORT;
        found.push({ ...spot, rank: d - (spot.flags & PORT ? 80 : 0) });
      }
    }
    found.sort((a, b) => a.rank - b.rank || a.x - b.x || a.z - b.z);
    let shore = Math.min(MOST, 2 + Math.floor(place.houses / 10));
    let moles = MOLES;
    for (const spot of found) {
      const mole = (spot.flags & MOLE) !== 0;
      if ((mole ? moles : shore) < 1 || used.near(spot.x, spot.z, APART)) continue;
      if (mole) moles--; else shore--;
      used.add(spot);
      out.push(spot);
    }
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const moored = boats();
  const south = p => korea(O.lon + p.x / O.kx, O.lat - p.z / O.kz);
  const towns = createTowns();
  const busy = taken();
  const spots = bake([...harboursOf(moored), ...villages()].filter(south), moored, { busy }).filter(s => {
    s.county = towns.at(s.x, s.z)?.split('|').slice(0, 2).join(' ');
    return s.county;
  });
  const occupied = buckets(190), fleet = buckets(250);
  for (const p of spots) occupied.add({ x: Math.round(p.x), z: Math.round(p.z) });
  moored.forEach(fleet.add);
  const additions = fishingShores({
    occupied, fleet, chosen: buckets(300), towns,
    candidates: anchor => bake([anchor], moored, { busy }),
    free: (x, z) => !busy(x, z) && landAt(x, z)?.sea === false && clear(x, z, BARE),
  });
  for (const { spot } of additions) spots.push(spot);
  const text = JSON.stringify({
    v: 1, estimated: true,
    source: 'Shore beside villages and fishing harbours of the game and MOF 15147449, 15148635 on ESA WorldCover 2021 (CC BY 4.0), OpenStreetMap and Overture Maps (ODbL); counties by SGIS and public/data/kr-dong-points.json; scripts/bake-country-harbours.mjs',
    ...encodeSpots(spots),
  }) + '\n';
  if (!process.argv.includes('--check')) {
    fs.writeFileSync(OUT, text);
    const share = f => spots.filter(s => s.flags & f).length;
    console.log(`${spots.length} places, ${share(PORT)} at harbours, ${share(OPEN)} open, ${share(MOLE)} on breakwaters, ${text.length} bytes`);
  } else if (fs.readFileSync(OUT, 'utf8') !== text) throw Error('run node scripts/bake-country-harbours.mjs');
  else console.log('[OK] harbours.json');
}
