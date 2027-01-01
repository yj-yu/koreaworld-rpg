#!/usr/bin/env node
// Surveyed heights for the viaducts, bridges and ramps outside Seoul: public/data/regional-decks/*.bin.
// In: survey-3d of the data-hdmap branch (NGII HD road map, KOGL Type 1), public/korea/r_*.bin.
// A structure is taken only whole: with one deck unsurveyed, its neighbours would meet it at another height.
// Use: git fetch --no-tags --depth=1 origin refs/heads/data-hdmap:refs/remotes/origin/data-hdmap
//      node --max-old-space-size=11000 scripts/build-regional-decks.mjs [--root=survey-3d] [--check]
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { surveyReader, laneLinks } from './lib/regional-decks/survey-links.mjs';
import { roadNet, walk, cellMap } from './lib/regional-decks/road-net.mjs';
import { laneSamples, deckHeights } from './lib/regional-decks/lane-heights.mjs';
import { groundAnchors, REACH } from './lib/regional-decks/ground-anchors.mjs';
import { simplify, smooth, joinEnds } from './lib/regional-decks/simplify.mjs';
import { encodeDecks, tileOf, TILE, shiftAt } from '../public/structs/deck-survey/index.js';

const root = new URL('../', import.meta.url), OUT = new URL('public/data/regional-decks/', root), arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const { rTiles } = JSON.parse(readFileSync(new URL('public/data/korea-atlas.json', root)));
const net = roadNet(new URL('public/korea', root).pathname, rTiles), near = cellMap(REACH);
for (const d of net.decks) for (const [x, z] of walk(d.p, 200)) near.add(x, z, 1);
const lanes = cellMap(20);
for (const { type, P } of laneLinks(surveyReader({ root: arg('root') }))) for (const s of laneSamples(P, type)) if (near.has(s[0], s[1])) lanes.add(s[0], s[1], s);

const count = { structures: net.groups.length, whole: 0, noGround: 0, steep: 0, apart: 0 }, decks = [];
for (const g of net.groups) {
  let up = false, whole = true;
  for (const d of g) { d.P = walk(d.p, 8); const h = d.P.length > 1 && deckHeights(lanes, d.P, d.w); if (!h) { whole = false; break; } d.Y = smooth(h.Y); up ||= h.raised > .3; }
  if (!whole || !up) continue;
  // Over one in five no road is built: two levels were mixed up.
  if (g.some(d => d.P.some((p, i) => i && p[4] - d.P[i - 1][4] > 2 && Math.abs(d.Y[i] - d.Y[i - 1]) > .2 * (p[4] - d.P[i - 1][4])))) { count.steep++; continue; }
  count.whole++; decks.push(g);
}
const joined = decks.filter(g => { const ok = joinEnds(g); if (!ok) count.apart++; return ok; });
const anchors = groundAnchors(net, joined.flat(), lanes), ground = cellMap(REACH);
for (const a of anchors) ground.add(a[0], a[1], a);
const kept = joined.filter(g => { const ok = g.every(d => d.P.every((p, i) => i % 4 && i < d.P.length - 1 || shiftAt([...ground.near(p[0], p[1])].map(a => [...a, 0]), p[0], p[1]))); if (!ok) count.noGround++; return ok; }).flat();

const tiles = new Map(), tile = k => tiles.get(k) || tiles.set(k, { decks: [], anchors: [] }).get(k), used = cellMap(REACH), rel = [];
for (const d of kept) {
  for (const p of d.P) used.add(p[0], p[1], p);
  const s = simplify(d.P, d.Y); tile(tileOf(...s.P[0])).decks.push({ ...s, land: d.land });
  for (const p of d.P) { const [, b] = shiftAt([...ground.near(p[0], p[1])].map(a => [...a, 0]), p[0], p[1]) || []; if (b !== undefined) rel.push(d.Y[d.P.indexOf(p)] - b); }
}
const mine = anchors.filter(a => { for (const p of used.near(a[0], a[1])) if (Math.hypot(p[0] - a[0], p[1] - a[1]) < REACH) return true; return false; });
for (const a of mine) tile(tileOf(a[0], a[1])).anchors.push(a);
const byPlace = (a, b) => a[0] - b[0] || a[1] - b[1], out = new Map();
for (const [k, t] of [...tiles].sort()) { t.decks.sort((a, b) => byPlace(a.P[0], b.P[0]) || a.P.length - b.P.length); t.anchors.sort(byPlace); out.set(k + '.bin', Buffer.from(encodeDecks(t))); }
out.set('index.json', Buffer.from(JSON.stringify({ size: TILE, source: 'NGII HD road map (KOGL Type 1), survey-3d 2026-12-13', tiles: [...tiles.keys()].sort() }) + '\n'));
rel.sort((a, b) => a - b); const q = p => +rel[Math.floor(p * (rel.length - 1))].toFixed(1);
console.log(JSON.stringify({ ...count, decks: kept.length, km: +(kept.reduce((s, d) => s + d.L, 0) / 1000).toFixed(0), anchors: mine.length, tiles: tiles.size, bytes: [...out.values()].reduce((s, b) => s + b.length, 0), heightOverGround: [.02, .1, .25, .5, .75, .9, .98].map(q) }));
if (process.argv.includes('--check')) {
  const bad = [...out].filter(([f, b]) => !existsSync(new URL(f, OUT)) || Buffer.compare(b, readFileSync(new URL(f, OUT)))).map(([f]) => f);
  if (bad.length) { console.error('Out of date: ' + bad.slice(0, 5)); process.exit(1); }
} else { mkdirSync(OUT, { recursive: true }); for (const f of readdirSync(OUT)) if (!out.has(f)) rmSync(new URL(f, OUT)); for (const [f, b] of out) writeFileSync(new URL(f, OUT), b); }
