#!/usr/bin/env node
// Painted safety zones outside Seoul: public/data/safety-zones/*.bin.
// In: survey-3d of the data-hdmap branch (NGII HD road map, KOGL Type 1), public/korea/r_*.bin, public/data/regional-roundabouts.bin.
// Use: git fetch --no-tags --depth=1 origin refs/heads/data-hdmap:refs/remotes/origin/data-hdmap
//      node --max-old-space-size=6000 scripts/build-safety-zones.mjs [--root=survey-3d] [--check] [--list]
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { surveyReader } from './lib/regional-decks/survey-links.mjs';
import { readPacks } from './lib/regional-packs.mjs';
import { roadsNear } from './lib/roundabouts/network.mjs';
import { zoneLines, surroundings } from './lib/safety-zones/survey.mjs';
import { closeZones } from './lib/safety-zones/rings.mjs';
import { surveyReason, roadFit } from './lib/safety-zones/clearance.mjs';
import { hatch } from './lib/safety-zones/hatch.mjs';
import { encodeZones, tileOf, chunkOf } from '../public/structs/safety-zones/codec.js';
import { triangles } from '../public/structs/safety-zones/mesh.js';
import { decodeRounds } from '../public/structs/roundabouts/codec.js';
import { putRounds } from '../public/structs/roundabouts/cut.js';
import { roundIndex } from '../public/structs/roundabouts/index.js';

const root = new URL('../', import.meta.url), OUT = new URL('public/data/safety-zones/', root), arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3), has = k => process.argv.includes('--' + k);
const file = f => readFileSync(new URL(f, root)), json = f => JSON.parse(file(f));
const reader = surveyReader({ root: arg('root') }), count = {}, drop = why => { count[why] = (count[why] || 0) + 1; }, lines = zoneLines(reader);
const seoul = json('public/chunks/manifest.json').chunks, home = z => chunkOf(z.x) + ',' + chunkOf(z.z), closed = closeZones(lines, count), zones = closed.filter(z => !seoul[home(z)] || drop('seoul'));

// The roads as the game has them, with the surveyed roundabouts in place.
const rounds = roundIndex(decodeRounds(file('public/data/regional-roundabouts.bin'))), packs = readPacks(new URL('public/korea', root).pathname, json('public/data/korea-atlas.json').rTiles);
for (const t of packs.values()) t.roads = putRounds(t.roads.map(r => ({ ...r, w: r.w10 / 10, flags: r.fl })), rounds.near(t.tx, t.tz), rounds.own(t.tx, t.tz)).map(r => ({ c: r.c, fl: r.flags, w10: r.w * 10, pts: r.pts }));
const roads = roadsNear(packs), survey = surroundings(reader, zones), kept = [];
for (const z of zones) {
  if (!packs.has(home(z))) { drop('no road tile'); continue; }
  // The outline of a central island: the roundabout draws it.
  if (rounds.near(chunkOf(z.x), chunkOf(z.z)).some(r => Math.hypot(r.x - z.x, r.z - z.z) < r.outer)) { drop('roundabout'); continue; }
  const fit = surveyReason(z, survey) || roadFit(z, new Set(roads.near(z.x, z.z)), survey.links), why = fit.why ?? (typeof fit === 'string' ? fit : null) ?? (triangles(z.P) ? null : 'crossed');
  if (why) { drop(why); continue; }
  const h = hatch(z, survey.links), c = Math.cos(h.axis), s = Math.sin(h.axis);
  kept.push({ P: z.P, home: [z.x, z.z], x: h.x - s * h.off, z: h.z + c * h.off, axis: h.axis, chevron: h.chevron, yellow: z.yellow, area: z.area, cover: fit.cover });
}
const tiles = new Map(), out = new Map(); for (const z of kept) { const k = tileOf(z.home[0]) + '_' + tileOf(z.home[1]); (tiles.get(k) || tiles.set(k, []).get(k)).push(z); }
const index = {};
for (const [k, list] of [...tiles].sort((a, b) => a[0] < b[0] ? -1 : 1)) { list.sort((a, b) => a.home[0] - b.home[0] || a.home[1] - b.home[1]); const b = Buffer.from(encodeZones(list)); out.set(k + '.bin', b); index[k] = createHash('sha256').update(b).digest('hex').slice(0, 8); }
out.set('index.json', Buffer.from(JSON.stringify({ source: 'NGII HD road map (KOGL Type 1), survey-3d 2026-12-13', tiles: index }) + '\n'));
if (has('list')) for (const z of kept) console.log('+', Math.round(z.home[0]), Math.round(z.home[1]), z.yellow ? 'yellow' : 'white', z.chevron ? 'chevron' : 'slanted', z.area.toFixed(0), 'm2 cover', z.cover.toFixed(2));
console.log(JSON.stringify({ lines: lines.length, closed: closed.length, ...count, kept: kept.length, yellow: kept.filter(z => z.yellow).length, chevron: kept.filter(z => z.chevron).length, m2: Math.round(kept.reduce((s, z) => s + z.area, 0)), corners: kept.reduce((s, z) => s + z.P.length, 0), tiles: tiles.size, bytes: [...out.values()].reduce((s, b) => s + b.length, 0) }));
if (has('check')) {
  const bad = [...out].filter(([f, b]) => !existsSync(new URL(f, OUT)) || Buffer.compare(b, readFileSync(new URL(f, OUT)))).map(([f]) => f);
  if (bad.length) { console.error('Out of date: ' + bad.slice(0, 5)); process.exit(1); }
} else { mkdirSync(OUT, { recursive: true }); for (const f of readdirSync(OUT)) if (!out.has(f)) rmSync(new URL(f, OUT)); for (const [f, b] of out) writeFileSync(new URL(f, OUT), b); }
