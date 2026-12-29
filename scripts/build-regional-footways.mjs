#!/usr/bin/env node
// Measured footways and cycle tracks of the roads outside Seoul: public/data/regional-footways/*.bin.
// In: A4 areas of survey-3d on the data-hdmap branch (NGII HD road map, KOGL Type 1), public/korea/r_*.bin, and for the
// clearance m_*.bin (buildings) and rw_*.json (railways). Every road record carries its widths by distance along it, under a
// key over the bytes of its 500 m cell, so a changed road tile switches its old widths off by itself.
// Use: git fetch --no-tags --depth=1 origin refs/heads/data-hdmap:refs/remotes/origin/data-hdmap
//      node scripts/build-regional-footways.mjs [--root=survey-3d] [--only=gx_gz,...] [--stats=file.json] [--check]
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { surveyReader } from './lib/regional-decks/survey-links.mjs';
import { walkAreas, edgeIndex } from './lib/regional-footways/areas.mjs';
import { roadCells, rowsOf, carriageways, walkable } from './lib/regional-footways/roads.mjs';
import { obstacles, buildingRings, railLines } from './lib/regional-footways/obstacles.mjs';
import { surveyRoad } from './lib/regional-footways/survey-road.mjs';
import { createTally } from './lib/regional-footways/tally.mjs';
import { overpassDirectory } from './build-regional-overpasses.mjs';
import { encodeWalks } from '../public/structs/footways/codec.js';

const root = new URL('../', import.meta.url), OUT = new URL('public/data/regional-footways/', root), DIR = new URL('public/korea', root).pathname;
const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3), only = arg('only')?.split(','), PACK = 16000, EDGE = 40;
const { rTiles } = JSON.parse(readFileSync(new URL('public/data/korea-atlas.json', root))), { chunks } = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root)));
const packs = []; for (let i = 0; i < rTiles.length; i += 2) if (!only || only.includes(rTiles[i] + '_' + rTiles[i + 1])) packs.push([rTiles[i], rTiles[i + 1]]);
const known = new Set(packs.map(([a, b]) => a + '_' + b));

// The areas of one pack at a time. The survey is read once and each area waits with the packs it touches.
const waiting = new Map();
for (const a of walkAreas(surveyReader({ root: arg('root') }))) {
  for (let i = Math.floor((a.box[0] - EDGE) / PACK); i <= Math.floor((a.box[2] + EDGE) / PACK); i++) for (let j = Math.floor((a.box[1] - EDGE) / PACK); j <= Math.floor((a.box[3] + EDGE) / PACK); j++) {
    const k = i + '_' + j; if (known.has(k)) (waiting.get(k) || waiting.set(k, []).get(k)).push(a);
  }
}

const tally = createTally(), out = new Map();
for (const [gx, gz] of packs) {
  const name = gx + '_' + gz, areas = waiting.get(name);
  if (!areas) continue;
  waiting.delete(name);
  const all = roadCells(DIR, gx, gz), cells = all.filter(c => !chunks[c.tx + ',' + c.tz]), edges = edgeIndex(areas), roads = carriageways(all), blocks = obstacles(roads), found = [];
  blocks.addBuildings(buildingRings(DIR, gx, gz)); blocks.addRails(railLines(DIR, gx, gz));
  for (const { tx, tz, key, roads: list } of cells) {
    const measured = [];
    for (const road of list) {
      if (!walkable(road)) continue;
      const rows = rowsOf(road.P);
      if (rows.length < 2 || !rows.some(r => edges.has(r.x, r.z, road.w / 2 + 14))) continue;
      const got = surveyRoad(road, rows, { edges, roads, blocks, tally });
      if (got) measured.push({ i: road.i, ...got });
    }
    if (measured.length) found.push({ tx, tz, key, roads: measured });
  }
  if (found.length) out.set(name + '.bin', Buffer.from(encodeWalks(found)));
}
out.set('index.json', Buffer.from(JSON.stringify({ size: PACK, source: 'NGII HD road map (KOGL Type 1), survey-3d 2026-12-13, A4 subtypes 3 and 4', packs: [...out.keys()].map(f => f.slice(0, -4)).sort(), ...overpassDirectory() }) + '\n'));

const total = { packs: out.size - 1, bytes: [...out.values()].reduce((s, b) => s + b.length, 0), largest: Math.max(...[...out.values()].map(b => b.length)), ...tally.summary() };
console.log(JSON.stringify(total, null, 1));
if (arg('stats')) writeFileSync(arg('stats'), JSON.stringify(total, null, 1) + '\n');
if (process.argv.includes('--check')) {
  const bad = [...out].filter(([f, b]) => (!only || f !== 'index.json') && (!existsSync(new URL(f, OUT)) || Buffer.compare(b, readFileSync(new URL(f, OUT))))).map(([f]) => f);
  if (!only) for (const f of existsSync(OUT) ? readdirSync(OUT) : []) if (!out.has(f)) bad.push(f);
  if (bad.length) { console.error('Out of date: ' + bad.slice(0, 5)); process.exit(1); }
} else if (only) console.log('Nothing written: --only is for a look at some packs');
else { mkdirSync(OUT, { recursive: true }); for (const f of readdirSync(OUT)) if (!out.has(f)) rmSync(new URL(f, OUT)); for (const [f, b] of out) writeFileSync(new URL(f, OUT), b); }
