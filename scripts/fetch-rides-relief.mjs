#!/usr/bin/env node
// Heights of the ground under the amusement parks, water parks, sledge slopes, luge tracks and roller coasters -> data/grounds/rides-relief.json.gz, in the form of
//   relief.json.gz (scripts/fetch-grounds-relief.mjs) and from the same tiles as the running game. A coaster has to know how high its ground is all along its way
// Run: node scripts/fetch-rides-relief.mjs     needs the network
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { SOURCE, gridRow } from './lib/grounds/terrarium.mjs';
import { placesOf } from './lib/grounds/rides/places.mjs';
import { readTracks } from './lib/grounds/rides/tracks.mjs';

const UNIT = .1;
const STEP = 10; // metres, the grid of the game

const rows = {};
for (const { id, points } of [...placesOf('amusement', 'water', 'splash', 'slope', 'ice', 'luge'), ...readTracks()]) rows[id] = await gridRow(points, STEP, UNIT);
const bytes = gzipSync(JSON.stringify({ source: SOURCE, unit: UNIT, rows }), { level: 9, mtime: 0 });
writeFileSync(new URL('../data/grounds/rides-relief.json.gz', import.meta.url), bytes);
console.log(Object.keys(rows).length, 'places,', bytes.length, 'bytes');
