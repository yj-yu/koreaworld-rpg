#!/usr/bin/env node
// Water works, sewage works, ready mixed concrete plants and rice mills outside Seoul -> public/data/country/works.json, read by public/countryside/works
//   Which there are and roughly where: names of the bus stops in public/korea/bs_*.json (national bus stops of the Korea Transportation Safety Authority, and
//   OpenStreetMap via Overture Maps where they have none, ODbL). Which stops are one site and what its sign says: scripts/rural-works/names.mjs.
//   ESTIMATED: which building or yard beside the stop is the works, by the rule at the top of scripts/rural-works/choose.mjs, from the building, road and railway
//   tiles of the game and ESA WorldCover 2021 (CC BY 4.0) and the Sentinel-2 ground classes of the game. A stop with nothing plausible beside it gets no site.
//   Mixers parked at the concrete plants -> public/data/works-veh/p_*.bin, in the form of the other parked vehicles (scripts/bake-site-vehicles.mjs). ESTIMATED: number
//   and places; no source says how many stand there.
//   Round settling tanks among the buildings of the map whose height is an unmeasured default are lowered in public/korea/m_*.bin.
// Usage: node scripts/bake-rural-works.mjs [--check] [--list]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOME } from '../public/countryside/index.js';
import { mixerSpots } from '../public/countryside/works/plan.js';
import { xz } from './lib/korea-cells.mjs';
import { parkedTilesIndex, writeParkedTiles } from './lib/parked-tiles.mjs';
import { LOW, millHouse, plot, rounds } from './rural-works/choose.mjs';
import { millYard } from './rural-works/mill-yard.mjs';
import { cluster, kindOf, signOf } from './rural-works/names.mjs';
import { Tiles } from './small-stations/tiles.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/data/country/works.json');
const PARKED = path.join(ROOT, 'public/data/works-veh');
const NEIGHBOURS = 1500; // metres: stops that can tell the name of a village
const cm = v => Math.round(v * 100) / 100;
const turn = a => Math.round(((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) * 1e3) / 1e3;

export function readStops() {
  const dir = path.join(ROOT, 'public/korea');
  return fs.readdirSync(dir).filter(f => /^bs_.*\.json$/.test(f)).sort()
    .flatMap(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).map(r => ({ x: r[0] / 10, z: r[1] / 10, name: r[4] })));
}

/** Ground that models of single places stand on: [x, z, r] */
function landmarks() {
  const { heroLandmarks } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
  return heroLandmarks.filter(l => l.kr).map(l => [...xz(l.lon, l.lat), (l.exclusionRadius || 52) + 5]);
}

/** { works, missed, tanks }: the sites, the names without one, and the round tanks used */
export function bake(stops = readStops()) {
  const taken = landmarks();
  const works = [];
  const missed = [];
  const tanks = [];
  const sites = cluster(stops.filter(s => kindOf(s.name) && Math.hypot(s.x, s.z) > HOME));
  for (const { kind, stops: own } of sites) {
    const others = stops.filter(s => Math.abs(s.x - own[0].x) < NEIGHBOURS && Math.abs(s.z - own[0].z) < NEIGHBOURS).map(s => s.name);
    const sign = signOf(kind, own[0].name, others);
    const miss = () => missed.push(`${kind} ${own[0].name}`);
    if (kind === 'mill' || kind === 'rpc') {
      const house = millHouse(kind, own);
      if (!house || taken.some(([x, z, r]) => Math.hypot(x - house.box.x, z - house.box.z) < r)) { miss(); continue; }
      const { f, front, things } = millYard(kind, house, taken);
      const yard = things.map(q => ({ shape: q.shape, side: q.side, u: cm(q.u), v: cm(q.v), w: q.w, d: q.d }));
      works.push({ kind, sign, x: cm(f.x), z: cm(f.z), yaw: turn(f.yaw), w: cm(f.w), d: cm(f.d), h: house.h, front, yard });
      taken.push([f.x, f.z, Math.hypot(f.w, f.d) / 2 + 2]);
      for (const q of things) taken.push([...f.at(q.u, q.v), Math.hypot(q.w, q.d) / 2]);
      continue;
    }
    const round = kind === 'sewage' ? rounds(own) : [];
    if (round.length > 1) {
      const x = round.reduce((s, t) => s + t.x, 0) / round.length;
      const z = round.reduce((s, t) => s + t.z, 0) / round.length;
      works.push({ kind, sign, x: cm(x), z: cm(z), yaw: 0, tanks: round.map(t => [cm(t.x - x), cm(t.z - z), cm(t.r)]) });
      tanks.push(...round);
      continue;
    }
    const p = plot(kind, own, taken);
    if (!p) { miss(); continue; }
    works.push({ kind, sign, x: cm(p.x), z: cm(p.z), yaw: turn(p.yaw), w: p.w, d: p.d });
    taken.push([p.x, p.z, Math.hypot(p.w, p.d) / 2 + 4]);
  }
  return { works, missed, tanks };
}

/** Lowers tanks with a guessed height. Answers how many it changed */
export function lower(tiles, tanks) {
  let n = 0;
  for (const t of tanks) {
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) {
        for (const q of tiles.buildings(Math.floor(t.x / 500) + a, Math.floor(t.z / 500) + b)) {
          if (!q.est || q.h <= LOW || q.P.length !== t.P.length || q.P.some((v, i) => Math.abs(v - t.P[i]) > .01)) continue;
          tiles.setHeight(q.ref, LOW);
          n++;
        }
      }
    }
  }
  return n;
}

export const encode = works => `{"src":"Names: national bus stops (Korea Transportation Safety Authority) and OpenStreetMap contributors via Overture Maps (ODbL). Which building or yard it is: ESTIMATED, scripts/bake-rural-works.mjs","works":[\n${works.map(w => JSON.stringify(w)).join(',\n')}\n]}\n`;

const [TILE, UNIT, MIXER, MAGIC] = [6000, .15, 12, 0x4b504c41];
/** Files of parked mixers: Map of name to bytes */
export function mixers(works) {
  const tiles = new Map();
  for (const w of works.filter(q => q.kind === 'concrete')) {
    const [s, c] = [Math.sin(w.yaw), Math.cos(w.yaw)];
    for (const { u, v } of mixerSpots(w)) {
      const [x, z] = [w.x + c * u + s * v, w.z - s * u + c * v];
      const [i, j] = [Math.floor(x / TILE), Math.floor(z / TILE)];
      const k = `p_${i}_${j}.bin`;
      if (!tiles.has(k)) tiles.set(k, []);
      tiles.get(k).push([Math.round((x - i * TILE) / UNIT), Math.round((z - j * TILE) / UNIT), Math.round(w.yaw / Math.PI * 128) & 255, MIXER]);
    }
  }
  return new Map([...tiles].sort().map(([k, list]) => {
    const b = Buffer.alloc(8 + list.length * 6);
    b.writeUInt32LE(MAGIC, 0);
    b.writeUInt32LE(list.length, 4);
    list.forEach(([x, z, yaw, kind], n) => {
      b.writeUInt16LE(x, 8 + n * 6);
      b.writeUInt16LE(z, 10 + n * 6);
      b.writeUInt8(yaw, 12 + n * 6);
      b.writeUInt8(kind, 13 + n * 6);
    });
    return [k, b];
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { works, missed, tanks } = bake();
  const tiles = new Tiles(path.join(ROOT, 'public/korea'));
  const lowered = lower(tiles, tanks);
  const text = encode(works);
  const parked = mixers(works);
  const count = {};
  for (const w of works) count[w.kind] = (count[w.kind] || 0) + 1;
  console.log(`[rural-works] ${works.length} sites ${JSON.stringify(count)}, ${missed.length} names without a plausible place, ${lowered} tanks to lower, ${(text.length / 1024).toFixed(0)} KB`);
  if (process.argv.includes('--list')) console.log(missed.join('\n'));
  const old = fs.existsSync(PARKED) ? fs.readdirSync(PARKED) : [];
  if (process.argv.includes('--check')) {
    const same = !lowered && fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text && old.length === parked.size
      && [...parked].every(([k, b]) => old.includes(k) && fs.readFileSync(path.join(PARKED, k)).equals(b))
      && fs.readFileSync(path.join(ROOT, 'public/data/parked-tiles.json'), 'utf8') === parkedTilesIndex(path.join(ROOT, 'public/data'));
    process.exit(same ? 0 : 1);
  }
  fs.mkdirSync(PARKED, { recursive: true });
  for (const k of old) if (!parked.has(k)) fs.rmSync(path.join(PARKED, k));
  for (const [k, b] of parked) fs.writeFileSync(path.join(PARKED, k), b);
  writeParkedTiles(path.join(ROOT, 'public/data'));
  fs.writeFileSync(OUT, text);
  tiles.save();
}
