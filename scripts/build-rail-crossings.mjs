#!/usr/bin/env node
// Where the regional tracks on the ground meet a road, for the banks of public/structs/rail-bank.
// In: public/korea/rw_*.json (tracks) and r_*.bin (roads), both OpenStreetMap via Overture, ODbL. Out: public/data/rail-crossings.bin
// Use: node --max-old-space-size=9000 scripts/build-rail-crossings.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { readPacks } from './lib/regional-packs.mjs';
import { readTracks } from './lib/rail-tunnels/tracks.mjs';
import { crossings, joinNear } from './lib/rail-bank/crossings.mjs';
import { decodeCrossings, encodeCrossings } from '../public/structs/rail-bank/codec.js';

const root = new URL('../', import.meta.url), at = p => new URL(p, root), OUT = at('public/data/rail-crossings.bin');
const { rTiles } = JSON.parse(readFileSync(at('public/data/korea-atlas.json'))), roads = [];
for (const pack of readPacks(at('public/korea').pathname, rTiles).values()) for (const r of pack.roads) if (r.c <= 5) roads.push(r);
const found = crossings(readTracks(at('public/korea').pathname), roads), list = joinNear(found), bytes = encodeCrossings(list);
if (decodeCrossings(bytes).length !== list.length) throw Error('Rail crossings do not read back');
console.log(JSON.stringify({ meetings: found.length, under: found.filter(c => c.deck).length, kept: list.length, bytes: bytes.length }));
if (process.argv.includes('--check')) { if (!Buffer.from(bytes).equals(readFileSync(OUT))) throw Error('public/data/rail-crossings.bin is out of date: run node scripts/build-rail-crossings.mjs'); }
else writeFileSync(OUT, bytes);
