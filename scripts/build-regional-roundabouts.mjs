#!/usr/bin/env node
// Surveyed roundabouts outside Seoul: public/data/regional-roundabouts.bin.
// In: survey-3d of the data-hdmap branch (NGII HD road map, KOGL Type 1), public/korea/r_*.bin.
// Use: git fetch --no-tags --depth=1 origin refs/heads/data-hdmap:refs/remotes/origin/data-hdmap
//      node scripts/build-regional-roundabouts.mjs [--root=survey-3d] [--check] [--list]
import { readFileSync, writeFileSync } from 'node:fs';
import { surveyReader } from './lib/regional-decks/survey-links.mjs';
import { readPacks } from './lib/regional-packs.mjs';
import { circleLinks, edgeSegments } from './lib/roundabouts/survey.mjs';
import { findCircles, kerbRadii, LARGE } from './lib/roundabouts/circles.mjs';
import { roadsNear, fitRound } from './lib/roundabouts/network.mjs';
import { encodeRounds } from '../public/structs/roundabouts/codec.js';
import { middle } from '../public/structs/roundabouts/ring.js';

const root = new URL('../', import.meta.url), OUT = new URL('public/data/regional-roundabouts.bin', root), arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3), has = k => process.argv.includes('--' + k);
const json = f => JSON.parse(readFileSync(new URL(f, root)));
const reader = surveyReader({ root: arg('root') }), circles = findCircles(circleLinks(reader)), segments = edgeSegments(reader, circles, LARGE + 15);
circles.forEach((c, i) => Object.assign(c, kerbRadii(c, segments[i])));

const seoul = json('public/chunks/manifest.json').chunks, packs = readPacks(new URL('public/korea', root).pathname, json('public/data/korea-atlas.json').rTiles), roads = roadsNear(packs);
const count = { surveyed: circles.length, seoul: 0 }, kept = [];
for (const c of circles) {
  const home = Math.floor(c.x / 500) + ',' + Math.floor(c.z / 500), drop = why => { count[why] = (count[why] || 0) + 1; if (has('list')) console.log('-', why, Math.round(c.x), Math.round(c.z), middle(c).toFixed(1)); };
  if (seoul[home]) { drop('seoul'); continue; }
  // The road rules of the chunk worker take a ring of 7 to 55 m for a roundabout.
  if (middle(c) < 7.2 || middle(c) > 54) { drop('size'); continue; }
  const fit = fitRound(c, roads.near(c.x, c.z), packs.has(home));
  if (fit.why) { drop(fit.why); continue; }
  kept.push({ ...c, lanes: c.lanes.length, start: fit.start, c: fit.c, arms: fit.arms });
}
kept.sort((a, b) => a.x - b.x || a.z - b.z);
if (has('list')) for (const r of kept) console.log('+', Math.round(r.x), Math.round(r.z), 'inner', r.inner.toFixed(1), 'outer', r.outer.toFixed(1), 'lanes', r.lanes, 'arms', r.arms, 'class', r.c, 'sure', r.sure);
const bytes = Buffer.from(encodeRounds(kept));
console.log(JSON.stringify({ ...count, kept: kept.length, innerSurveyed: kept.filter(r => r.sure & 1).length, outerSurveyed: kept.filter(r => r.sure & 2).length, twoLanes: kept.filter(r => r.lanes > 1).length, bytes: bytes.length }));
if (has('check')) { if (!bytes.equals(readFileSync(OUT))) { console.error('Out of date: public/data/regional-roundabouts.bin'); process.exit(1); } } else writeFileSync(OUT, bytes);
