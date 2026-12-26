#!/usr/bin/env node
// Surveyed traffic signals outside Seoul: public/data/regional-signals/*.bin, and the ground where the survey found none.
// 'regional-signals/index.json' lists the tiles there are, so the game asks for no missing one.
// In: survey-3d of the data-hdmap branch (NGII HD road map, KOGL Type 1), public/chunks/manifest.json (the Seoul map, left out).
// Use: git fetch --no-tags --depth=1 origin refs/heads/data-hdmap:refs/remotes/origin/data-hdmap
//      node scripts/build-regional-signals.mjs [--root=survey-3d] [--check]
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { surveyReader } from './lib/regional-decks/survey-links.mjs';
import { packTiles } from './lib/regional-signals/tiles.mjs';
import { surveySignals } from './lib/regional-signals/survey.mjs';
import { TILE } from '../public/traffic-ext/signal-survey/codec.js';

const root = new URL('../', import.meta.url), OUT = new URL('public/data/regional-signals/', root), arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const { chunks } = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root)));
const outside = (x, z) => !chunks[`${Math.floor(x / 500)},${Math.floor(z / 500)}`];

const { junctions, empty, count } = surveySignals(surveyReader({ root: arg('root') }), outside);
const tiles = packTiles(junctions, empty), out = new Map(tiles);
out.set('index.json', Buffer.from(JSON.stringify({ size: TILE, source: 'NGII HD road map (KOGL Type 1), survey-3d 2026-12-13', tiles: [...tiles.keys()].map(f => f.slice(0, -4)) }) + '\n'));
const some = f => junctions.filter(f).length;
console.log(JSON.stringify({
  ...count, signals: some(J => !J.flash), beacons: some(J => J.flash), crossing: some(J => J.cross), leftArrow: some(J => J.arms.some(a => a.arrow)), walk: some(J => J.walk),
  emptyCells: empty.length, tiles: tiles.size, bytes: [...out.values()].reduce((s, b) => s + b.length, 0), largest: Math.max(...[...tiles.values()].map(b => b.length)),
}));
if (process.argv.includes('--check')) {
  const old = existsSync(OUT) ? readdirSync(OUT) : [];
  const bad = [...out].filter(([f, b]) => !old.includes(f) || Buffer.compare(b, readFileSync(new URL(f, OUT)))).map(([f]) => f).concat(old.filter(f => !out.has(f)));
  if (bad.length) { console.error('Out of date: ' + bad.slice(0, 5)); process.exit(1); }
} else {
  mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(OUT)) if (!out.has(f)) rmSync(new URL(f, OUT));
  for (const [f, b] of out) writeFileSync(new URL(f, OUT), b);
}
