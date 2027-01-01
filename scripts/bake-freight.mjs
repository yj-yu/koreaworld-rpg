#!/usr/bin/env node
// Logistics halls, stores, cold stores, auction halls, cattle markets, scrap yards and lorry parks outside Seoul -> public/data/country/freight.json,
// read by public/countryside/freight
//   Which there are and roughly where: names of the bus stops in public/korea/bs_*.json (national bus stops of the Korea Transportation Safety Authority, and
//   OpenStreetMap via Overture Maps where they have none, ODbL). What a name means and what may stand on the sign: scripts/freight/names.mjs.
//   ESTIMATED: which building and which of its walls (scripts/freight/wall.mjs), or which yard (plot() of scripts/rural-works/choose.mjs), from the building, road and
//   railway tiles of the game, ESA WorldCover 2021 (CC BY 4.0) and its Sentinel-2 ground classes. A stop with nothing plausible beside it gets no place.
//   ESTIMATED: the days of a cattle market are those of the nearest five-day market (public/data/country/fivedays.json); no list of their own is at hand.
//   A stop beside which public/countryside/workshops already has a sorting centre gets nothing here, and its saw mills are not repeated.
// Usage: node scripts/bake-freight.mjs [--check] [--list]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { outlines } from '../public/countryside/freight/yards.js';
import { outlines as outlinesOfWorks } from '../public/countryside/works/yards.js';
import { decodeWorks } from '../public/countryside/workshops/places.js';
import { koreaStops } from './lib/country-stops/stops.mjs';
import { createTaken } from './lib/country-stops/taken.mjs';
import { createFenced, createTaken as createDrawn } from './lib/grounds/pits/taken.mjs';
import { goodsOf, placesOf, signOf } from './freight/names.mjs';
import { HALLS, loadingSide, room } from './freight/wall.mjs';
import { millHouse, plot } from './rural-works/choose.mjs';
import { millYard } from './rural-works/mill-yard.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const COUNTRY = path.join(ROOT, 'public/data/country');
const OUT = path.join(COUNTRY, 'freight.json');
const read = f => JSON.parse(fs.readFileSync(path.join(COUNTRY, f), 'utf8'));
const cm = v => Math.round(v * 100) / 100;
const turn = a => Math.round(((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) * 1e3) / 1e3;

/** Yards without a hall of their own: sizes, the largest first, and metres from the stop */
export const YARDS = {
  cattle: { sizes: [[66, 50], [54, 42], [44, 34], [36, 28]], reach: 200 },
  scrap: { sizes: [[60, 46], [48, 38], [38, 30]], reach: 160 },
  lorries: { sizes: [[84, 60], [64, 46], [46, 36]], reach: 240 },
};
/** What a hall has beside its loading yard, the most telling first: [shape, width, depth, how many] */
const BESIDE = {
  logistics: [['stack', 13, 5.6, 2], ['trailer', 2.6, 13, 3], ['pallets', 6, 3, 2]],
  meat: [['condensers', 7.2, 2.6, 1], ['pallets', 6, 3, 1]],
  cold: [['condensers', 7.2, 2.6, 2], ['pallets', 6, 3, 1]],
  auction: [['boxes', 5, 3.8, 3], ['pallets', 6, 3, 1]],
};
/** What stands along the walls of a store, in the form of millYard() */
const STORE = [['lorry', 7.6, 3, true], ['sacks', 4.4, 2, true], ['pallets', 6, 3, false], ['drums', 3, 2, false]];
/** Kinds of public/countryside/workshops that show the same work */
const SHOWN = { auction: 'fruit' };
const SHOWN_NEAR = 330; // metres, as far as those lie from their stop
const MARKET_NEAR = 15000;
const TRIES = 12;

/** { places, missed, shown }: the places, the names without a plausible one, and those that are shown already */
export function bake(stops = koreaStops()) {
  const works = read('works.json').works;
  const yards = decodeWorks(read('workshops.json').works);
  const markets = read('fivedays.json').markets;
  const taken = createTaken();
  const [drawn, fenced] = [createDrawn(), createFenced()];
  for (const P of outlinesOfWorks(works)) {
    const [x, z] = [(P[0] + P[4]) / 2, (P[1] + P[5]) / 2];
    taken.add(x, z, Math.hypot(P[0] - x, P[1] - z));
  }
  for (const p of yards) taken.add(p.x, p.z, p.r);
  const places = [];
  const missed = [];
  const shown = [];
  for (const { kind, name, stops: own } of placesOf(stops)) {
    const near = (p, r) => own.some(s => Math.hypot(p.x - s.x, p.z - s.z) < r);
    if (SHOWN[kind] && yards.some(p => p.kind === SHOWN[kind] && near(p, SHOWN_NEAR))) { shown.push(`${kind} ${name}`); continue; }
    const round = taken.round(own[0].x, own[0].z, 700);
    let place = null;
    let as = kind;
    // what pitches, building sites, solar parks or fences of the map stand on is found out by looking at the chosen ground, and the search goes on without it
    for (let k = 0; k < TRIES; k++) {
      // a store that is no small shed is a bonded or port warehouse with a loading side
      const small = kind === 'store' && store(own, round);
      as = kind === 'store' && !small ? 'logistics' : kind;
      place = small || (HALLS[as] ? hall(as, own, round) : yard(as, own, round));
      const hits = place ? outlines([place]).flatMap(P => points(P).filter(([x, z]) => drawn(x, z) || fenced(x, z, 1))) : [];
      if (!hits.length) break;
      round.push(...hits.map(([x, z]) => [x, z, 3]));
      place = null;
    }
    if (!place) { missed.push(`${kind} ${name}`); continue; }
    const { ground, ...found } = place;
    const more = {};
    if (kind === 'auction') more.goods = goodsOf(name);
    if (kind === 'cattle') {
      const [market] = markets.map(m => ({ days: m[2], d: Math.hypot(m[3] - found.x, m[4] - found.z) })).sort((a, b) => a.d - b.d);
      if (market.d < MARKET_NEAR) more.days = market.days;
    }
    places.push({ kind: as, sign: signOf(kind, name), ...found, ...more });
    for (const g of ground) taken.add(...g);
  }
  return { places, missed, shown };
}

/** Places in a rectangle [x, z, ...] of four corners, at most 3 m apart */
export function points([ax, az, bx, bz, , , dx, dz]) {
  const [n, m] = [Math.hypot(bx - ax, bz - az), Math.hypot(dx - ax, dz - az)].map(l => Math.max(1, Math.ceil(l / 3)));
  return Array.from({ length: (n + 1) * (m + 1) }, (_, k) => {
    const [s, t] = [k % (n + 1) / n, Math.floor(k / (n + 1)) / m];
    return [ax + (bx - ax) * s + (dx - ax) * t, az + (bz - az) * s + (dz - az) * t];
  });
}
const circle = (at, q) => [...at(q.u, q.v), Math.hypot(q.w, q.d) / 2];
/** Circles that cover a rectangle, not much more than it */
function* cover(at, { u, v, w, d }) {
  const n = Math.max(1, Math.round(w / d));
  for (let k = 0; k < n; k++) yield circle(at, { u: u + ((k + .5) / n - .5) * w, v, w: w / n, d });
}

function hall(kind, stops, taken) {
  const side = loadingSide(kind, stops, taken);
  if (!side) return null;
  const { f, w, d, h } = side;
  const apron = { u: 0, v: d / 2, w, d };
  const things = [];
  for (const [shape, a, b, most] of BESIDE[kind]) {
    for (let k = 0; k < most; k++) {
      const spot = room(side, a, b, [apron, ...things]);
      if (spot) things.push({ shape, ...spot, w: a, d: b });
    }
  }
  return { x: cm(f.x), z: cm(f.z), yaw: turn(f.yaw), w: cm(w), d, h, things, ground: [...cover(f.at, apron), ...things.map(q => circle(f.at, q))] };
}

function store(stops, taken) {
  const house = millHouse('mill', stops, taken);
  if (!house) return null;
  const { f, front, things } = millYard('mill', house, taken, STORE);
  const yard = things.map(q => ({ shape: q.shape, side: q.side, u: cm(q.u), v: cm(q.v), w: q.w, d: q.d }));
  return { x: cm(f.x), z: cm(f.z), yaw: turn(f.yaw), w: cm(f.w), d: cm(f.d), h: house.h, front, yard, ground: [circle(f.at, { u: 0, v: 0, w: f.w, d: f.d }), ...things.map(q => circle(f.at, q))] };
}

function yard(kind, stops, taken) {
  const p = plot(kind, stops, taken, YARDS[kind].sizes, YARDS[kind].reach);
  return p && { x: cm(p.x), z: cm(p.z), yaw: turn(p.yaw), w: p.w, d: p.d, ground: [[p.x, p.z, Math.hypot(p.w, p.d) / 2 + 3]] };
}

export const encode = places => `{"src":"Names: national bus stops (Korea Transportation Safety Authority) and OpenStreetMap contributors via Overture Maps (ODbL). Which building, wall or yard it is, what stands there and the days of the cattle markets: ESTIMATED, scripts/bake-freight.mjs","places":[\n${places.map(p => JSON.stringify(p)).join(',\n')}\n]}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { places, missed, shown } = bake();
  const text = encode(places);
  const count = {};
  for (const p of places) count[p.kind] = (count[p.kind] || 0) + 1;
  console.log(`[freight] ${places.length} places ${JSON.stringify(count)}, ${missed.length} names without a plausible place, ${shown.length} shown by the workshops, ${(text.length / 1024).toFixed(0)} KB`);
  if (process.argv.includes('--list')) console.log(['missed:', ...missed, 'shown:', ...shown].join('\n'));
  if (process.argv.includes('--check')) process.exit(fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text ? 0 : 1);
  fs.writeFileSync(OUT, text);
}
