#!/usr/bin/env node
// Surveyed lane arrows and lines on the roads outside Seoul: public/data/road-marks/*.bin.
// In: survey-3d of the data-hdmap branch (NGII HD road map, KOGL Type 1): B3 arrows, B2 kinds 504, 506, 515, 5011 and the yellow
// ones of 505, and the A2 links that give an arrow its direction. Marks on elevated roads, in tunnels and underpasses are left out.
// Use: git fetch --no-tags --depth=1 origin refs/heads/data-hdmap:refs/remotes/origin/data-hdmap
//      node --max-old-space-size=6000 scripts/build-regional-marks.mjs [--root=survey-3d] [--check] [--tiles=-2_66,51_56 --out=folder]
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { LINES, isKerb, lineCode } from '../public/traffic-ext/road-marks/format.js';
import { decodePath, scan, surveyReader } from './lib/regional-marks/features.mjs';
import { KINDS, layArrow, readArrow, withoutRepeats } from './lib/regional-marks/arrows.mjs';
import { linkMatcher } from './lib/regional-marks/link-match.mjs';
import { chain, lengthOf, thin, tolerance } from './lib/regional-marks/lines.mjs';
import { coverage, drawnLanes } from './lib/regional-marks/overlap.mjs';
import { cityArrows, seoulChunks } from './lib/regional-marks/seoul.mjs';
import { packer } from './lib/regional-marks/packs.mjs';

const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const check = process.argv.includes('--check'), tiles = arg('tiles')?.split(',');
const OUT = arg('out') ? pathToFileURL(arg('out').replace(/\/?$/, '/')) : new URL('../public/data/road-marks/', import.meta.url);
if (tiles && !arg('out')) throw Error('A part of the country needs its own --out folder');
const reader = surveyReader({ root: arg('root') }), match = linkMatcher();
const count = { arrows: 0, lines: 0, faulty: 0, noLane: 0, offGround: 0, askew: 0, repeated: 0, painted: 0 };

// First every marking with points to look for its lane at, then all lanes once.
const arrows = [], lines = [];
count.faulty += scan(reader, {
  B3(get, shape) {
    const kind = KINDS.get(get('kind'));
    if (kind === undefined || get('type') !== '1') return;
    for (const [ring] of shape) {
      const P = ring && decodePath(ring), a = P?.length > 3 && readArrow(kind, P);
      if (!a) { count.faulty++; continue; }
      count.arrows++;
      arrows.push({ ...a, date: +get('updatedate') || 0, at: match.probe(a.x, a.z, a.h, 3, [get('linkid')]) });
    }
  },
  B2(get, shape) {
    const code = lineCode(+get('kind'), +get('type'));
    if (code === undefined) return;
    for (const path of shape) {
      const P = decodePath(path);
      if (!(P?.length > 1) || !(lengthOf(P) > .5)) { count.faulty++; continue; }
      count.lines++;
      // A lane lies up to half its width from a line on the road, and a shoulder further from the kerb.
      const names = [get('l_linkid'), get('r_linkid')], reach = isKerb(code) ? 9 : 4;
      const at = [.2, .5, .8].map(f => match.probe(...P[Math.round(f * (P.length - 1))], reach, names));
      lines.push({ code, date: +get('updatedate') || 0, P: thin(P, tolerance(code)), at });
    }
  },
}, { tiles, wanted: { B2: /^\["B2",[^{]*?"(?:504|505|506|515|5011)"/, B3: /"(?:53[789]\d|543\d)"/ } });
const known = new Set(tiles);
const beside = tiles && Object.keys(reader.index.tiles).filter(id => { const [i, j] = id.split('_').map(Number); return [-1, 0, 1].some(a => [-1, 0, 1].some(b => known.has((i + a) + '_' + (j + b)))); });
count.faulty += scan(reader, { A2(get, shape) {
  for (const path of shape) { const P = decodePath(path); if (P?.length > 1) match.add(P, get('id'), +get('roadtype')); }
} }, { tiles: beside });

// Ordinary roads and bridges on the ground. The game paints no survey on its decks, and roads over a tunnel are not the surveyed one.
const onGround = link => link.type === 1 || link.type === 3;
const seoul = seoulChunks(), pack = packer(seoul), laid = [], byKind = {}, metres = {};
for (const a of arrows) {
  if (!a.at.link) { count.noLane++; continue; }
  if (!onGround(a.at.link)) { count.offGround++; continue; }
  const marks = layArrow(a, a.at.link);
  if (!marks.length) count.askew++;
  laid.push(...marks.map(m => ({ ...m, date: a.date })));
}
laid.sort((a, b) => b.date - a.date || a.x - b.x || a.z - b.z || a.kind - b.kind);
const single = withoutRepeats(laid, cityArrows());
count.repeated = laid.length - single.length;
for (const a of single) if (pack.arrow(a)) { count.painted++; byKind[a.kind] = (byKind[a.kind] || 0) + 1; }

const kept = [];
for (const { code, date, P, at } of lines) {
  const found = at.filter(p => p.link);
  if (!found.length) count.noLane++;
  else if (found.filter(p => onGround(p.link)).length * 2 <= found.length) count.offGround++;
  else kept.push({ code, date, P });
}
// Newest first, so that where a street was surveyed twice the older lines give way.
const byPlace = (a, b) => b.date - a.date || a.code - b.code || a.P[0][0] - b.P[0][0] || a.P[0][1] - b.P[0][1] || a.P.length - b.P.length || a.P.at(-1)[0] - b.P.at(-1)[0];
const joined = chain(kept.sort(byPlace)).sort(byPlace), kerbs = coverage(1), paint = coverage(.45);
count.gameLanes = drawnLanes(paint, joined.filter(l => !isKerb(l.code)));
let before = 0, after = 0;
for (const { code, P } of joined) {
  const name = LINES[code].join('/');
  before += lengthOf(P);
  for (const part of (isKerb(code) ? kerbs : paint).fresh(P)) {
    after += lengthOf(part);
    metres[name] = (metres[name] || 0) + pack.line(code, thin(part, tolerance(code)));
  }
}
count.repeatedKm = Math.round((before - after) / 1000);
const files = pack.files('NGII HD road map (KOGL Type 1), survey-3d 2026-12-13');
const sizes = [...files].filter(([f]) => f.endsWith('.bin')).map(([, b]) => b.length).sort((a, b) => a - b);
console.log(JSON.stringify({ ...count, packs: sizes.length, bytes: sizes.reduce((a, b) => a + b, 0), median: sizes[sizes.length >> 1], largest: sizes.at(-1),
  byKind, km: Object.fromEntries(Object.entries(metres).map(([k, m]) => [k, +(m / 1000).toFixed(1)])) }));

if (check) {
  const have = existsSync(OUT) ? readdirSync(OUT) : [];
  const stale = [...new Set([...have, ...files.keys()])].filter(f => !files.has(f) || !have.includes(f) || !files.get(f).equals(readFileSync(new URL(f, OUT))));
  if (stale.length) { console.error('Out of date: ' + stale.slice(0, 5)); process.exit(1); }
} else {
  mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(OUT)) if (!files.has(f)) rmSync(new URL(f, OUT));
  for (const [f, b] of files) writeFileSync(new URL(f, OUT), b);
}
