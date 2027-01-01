#!/usr/bin/env node
// Ends of village bus lines and bus depots outside Seoul -> public/data/country/termini.json, read by public/countryside/termini
//   Which there are and roughly where: names of the bus stops in public/korea/bs_*.json (national bus stops of the Korea Transportation Safety Authority, and
//   OpenStreetMap via Overture Maps where they have none, ODbL). Which names count and what the signs say: scripts/bus-termini/names.mjs.
//   ESTIMATED: which ground beside the stop it is, by the rule at the top of scripts/bus-termini/choose.mjs. A stop with nothing plausible beside it gets no place.
//   Depots that have rows of buses already (public/data/depot-veh, depot-veh-2: lots of OpenStreetMap) get no second yard with bays, only a yard for the workshop.
//   Buses that wait or stand there -> public/data/turn-veh and depot-veh-3, in the form of the other parked vehicles. ESTIMATED: number, bays and hours.
// Usage: node scripts/bake-bus-termini.mjs [--check] [--list]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { busSpots } from '../public/countryside/termini/plan.js';
import { koreaStops } from './lib/country-stops/stops.mjs';
import { clearGround } from './lib/country-stops/clear.mjs';
import { createTaken } from './lib/country-stops/taken.mjs';
import { createTaken as createDrawn } from './lib/grounds/pits/taken.mjs';
import { parkedTilesIndex, writeParkedTiles } from './lib/parked-tiles.mjs';
import { outlines } from '../public/countryside/works/yards.js';
import { decodeWorks } from '../public/countryside/workshops/places.js';
import { plot } from './bus-termini/choose.mjs';
import { depotSign, places, villageOf } from './bus-termini/names.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA = path.join(ROOT, 'public/data');
const OUT = path.join(DATA, 'country/termini.json');
const [TILE, UNIT, BUS, MAGIC] = [6000, .15, 14, 0x4b504c41];
export const DIRS = { terminus: 'turn-veh', depot: 'depot-veh-3' };
const ROWS = 300;        // metres from a depot stop within which rows of buses are its own
const NEIGHBOURS = 1500; // metres: stops that can tell the name of a village
const cm = v => Math.round(v * 100) / 100;
const turn = a => Math.round(((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) * 1e3) / 1e3;

/** Where buses stand at the depots that were known before: [x, z] */
export function knownBuses() {
  return ['depot-veh', 'depot-veh-2'].flatMap(dir => fs.readdirSync(path.join(DATA, dir)).flatMap(f => {
    const [i, j] = /p_(-?\d+)_(-?\d+)/.exec(f).slice(1).map(Number);
    const b = fs.readFileSync(path.join(DATA, dir, f));
    return Array.from({ length: b.readUInt32LE(4) }, (_, n) => [i * TILE + b.readUInt16LE(8 + n * 6) * UNIT, j * TILE + b.readUInt16LE(10 + n * 6) * UNIT]);
  }));
}

/** Circles round the yards of public/countryside/works and workshops: [x, z, r] */
const works = () => [...outlines(JSON.parse(fs.readFileSync(path.join(DATA, 'country/works.json'), 'utf8')).works)
  .map(P => [(P[0] + P[4]) / 2, (P[1] + P[5]) / 2, Math.hypot(P[0] - P[4], P[1] - P[5]) / 2 + 1]),
  ...decodeWorks(JSON.parse(fs.readFileSync(path.join(DATA, 'country/workshops.json'), 'utf8')).works).map(p => [p.x, p.z, p.r + 1])];

/** { list, missed }: the places, and the names without one */
export function bake(stops = koreaStops()) {
  const others = createTaken();
  const drawn = createDrawn();
  const yards = works();
  const buses = knownBuses();
  const own = [];
  const list = [];
  const missed = [];
  for (const place of places(stops)) {
    const [{ x, z, name }] = place.stops;
    const rows = place.kind === 'depot' && place.stops.some(s => buses.some(b => Math.hypot(b[0] - s.x, b[1] - s.z) < ROWS));
    const kind = rows ? 'service' : place.kind;
    const taken = [...others.round(x, z, 700), ...[...yards, ...own].filter(q => Math.hypot(q[0] - x, q[1] - z) < 700)];
    const p = clearGround(q => plot(kind, place.stops, q), taken, drawn);
    if (!p) { missed.push(`${kind} ${name}`); continue; }
    const near = stops.filter(s => Math.abs(s.x - x) < NEIGHBOURS && Math.abs(s.z - z) < NEIGHBOURS).map(s => s.name);
    const sign = kind === 'terminus' ? villageOf(place.stops, near) : depotSign(place.stops);
    list.push({ kind, sign, x: cm(p.x), z: cm(p.z), yaw: turn(p.yaw), w: p.w, d: p.d, way: cm(p.way), ...(kind === 'terminus' && p.paved && { paved: 1 }) });
    own.push([p.x, p.z, Math.hypot(p.w, p.d) / 2 + 3]);
  }
  return { list, missed };
}

export const encode = list => `{"src":"Names: national bus stops (Korea Transportation Safety Authority) and OpenStreetMap contributors via Overture Maps (ODbL). Which ground it is, sizes and layout: ESTIMATED, scripts/bake-bus-termini.mjs","termini":[\n${list.map(p => JSON.stringify(p)).join(',\n')}\n]}\n`;

/** The files of the buses: Map of "folder/name" to bytes */
export function parked(list) {
  const tiles = new Map();
  for (const p of list) {
    const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
    for (const { u, v } of busSpots(p)) {
      const [x, z] = [p.x + c * u + s * v, p.z - s * u + c * v];
      const [i, j] = [Math.floor(x / TILE), Math.floor(z / TILE)];
      const k = `${DIRS[p.kind]}/p_${i}_${j}.bin`;
      if (!tiles.has(k)) tiles.set(k, []);
      tiles.get(k).push([Math.round((x - i * TILE) / UNIT), Math.round((z - j * TILE) / UNIT), Math.round(p.yaw / Math.PI * 128) & 255]);
    }
  }
  return new Map([...tiles].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, spots]) => {
    const b = Buffer.alloc(8 + spots.length * 6);
    b.writeUInt32LE(MAGIC, 0);
    b.writeUInt32LE(spots.length, 4);
    spots.forEach(([x, z, yaw], n) => {
      b.writeUInt16LE(x, 8 + n * 6);
      b.writeUInt16LE(z, 10 + n * 6);
      b.writeUInt8(yaw, 12 + n * 6);
      b.writeUInt8(BUS, 13 + n * 6);
    });
    return [k, b];
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { list, missed } = bake();
  const text = encode(list);
  const files = parked(list);
  const count = {};
  for (const p of list) count[p.kind] = (count[p.kind] || 0) + 1;
  console.log(`[bus-termini] ${list.length} places ${JSON.stringify(count)}, ${missed.length} names without plausible ground, ${(text.length / 1024).toFixed(0)} KB, ${files.size} tiles of buses`);
  if (process.argv.includes('--list')) console.log(missed.join('\n'));
  const old = Object.values(DIRS).flatMap(dir => (fs.existsSync(path.join(DATA, dir)) ? fs.readdirSync(path.join(DATA, dir)).map(f => `${dir}/${f}`) : []));
  if (process.argv.includes('--check')) {
    const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text && old.length === files.size
      && [...files].every(([k, b]) => old.includes(k) && fs.readFileSync(path.join(DATA, k)).equals(b))
      && fs.readFileSync(path.join(DATA, 'parked-tiles.json'), 'utf8') === parkedTilesIndex(DATA);
    process.exit(same ? 0 : 1);
  }
  for (const dir of Object.values(DIRS)) fs.mkdirSync(path.join(DATA, dir), { recursive: true });
  for (const k of old) if (!files.has(k)) fs.rmSync(path.join(DATA, k));
  for (const [k, b] of files) fs.writeFileSync(path.join(DATA, k), b);
  writeParkedTiles(DATA);
  fs.writeFileSync(OUT, text);
}
