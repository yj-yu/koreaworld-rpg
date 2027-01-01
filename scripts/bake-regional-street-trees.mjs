#!/usr/bin/env node
// Surveyed street trees outside Seoul: data/regional-street-trees + the game's roads -> public/data/regional-street-trees/<gx>_<gz>.bin.
// 'regional-street-trees/index.json' lists the tiles there are, so the game asks for no missing one. Seoul keeps its own grid (scripts/build-seoul-street-trees.mjs).
// Use: node scripts/bake-regional-street-trees.mjs [--check]
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { DATA } from './lib/regional-trees/sources.mjs';
import { unpackSquares } from './lib/regional-trees/reduced.mjs';
import { plant } from './lib/regional-trees/plant.mjs';

const OUT = 'public/data/regional-street-trees/';
const sources = JSON.parse(readFileSync(`${DATA}/sources.json`));
const trees = sources.flatMap(s => unpackSquares(readFileSync(`${DATA}/${s.id}.bin`)));

const { tiles: packed, metres } = plant(trees);
const out = new Map([...packed].map(([id, b]) => [id + '.bin', b]));
out.set('index.json', Buffer.from(JSON.stringify({ sources: sources.map(({ name, page, license, release }) => ({ name, page, license, release })), tiles: [...packed.keys()] }) + '\n'));
const sizes = [...packed.values()].map(b => b.length);
console.log(JSON.stringify({ squares: trees.length, tiles: packed.size, bytes: sizes.reduce((a, b) => a + b, 0), largest: Math.max(...sizes), km: metres.map(m => Math.round(m / 1000)) }));

if (process.argv.includes('--check')) {
  const old = existsSync(OUT) ? readdirSync(OUT) : [];
  const bad = [...out].filter(([f, b]) => !old.includes(f) || Buffer.compare(b, readFileSync(OUT + f))).map(([f]) => f).concat(old.filter(f => !out.has(f)));
  if (bad.length) { console.error('Out of date: ' + bad.slice(0, 5)); process.exit(1); }
} else {
  mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(OUT)) if (!out.has(f)) rmSync(OUT + f);
  for (const [f, b] of out) writeFileSync(OUT + f, b);
}
