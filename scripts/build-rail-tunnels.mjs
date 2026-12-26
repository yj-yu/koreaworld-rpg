#!/usr/bin/env node
// Railway tunnels outside Seoul for public/structs/rail-bores.
// In: public/korea/rw_*.json (tracks, OSM via Overture, ODbL), data/ngii/tunnels-n3a-a0110020.geojson.gz (class A0071213, KOGL Type 1)
// Out: public/data/rail-tunnels.bin
// The national track tiles stop at every mouth. A surveyed outline settles which two mouths belong together. Elsewhere two
// mouths that face each other are joined up to CURVE_MAX: checked against the survey that guess is right for 97 in 100, and
// it gets worse with length. Longer ones keep their two mouths, but no line in between.
// Use: node scripts/build-rail-tunnels.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { project, thin } from './lib/bore-axis.mjs';
import { readTracks, looseEnds } from './lib/rail-tunnels/tracks.mjs';
import { groupMouths } from './lib/rail-tunnels/mouths.mjs';
import { judge, pairMouths } from './lib/rail-tunnels/pairs.mjs';
import { readRailTunnels, mouthsOf } from './lib/rail-tunnels/survey.mjs';
import { crowded, overlaid, surfaceIndex } from './lib/rail-tunnels/yards.mjs';
import { curveLine, matchTracks, measure, surveyLine } from './lib/rail-tunnels/lines.mjs';
import { CURVED, MOUTH, SURVEYED, decodeBores, encodeBores } from '../public/structs/rail-bores/codec.js';

const root = new URL('../', import.meta.url), at = p => new URL(p, root), OUT = at('public/data/rail-tunnels.bin');
export const CURVE_MAX = 1000;
const MOUTH_MAX = 8000, STUB = 140, SPACING = 4.3;
const { hypot, max, min, round } = Math;

const { origin: O } = JSON.parse(readFileSync(at('public/chunks/manifest.json')));
const ground = readTracks(at('public/korea').pathname), mouths = groupMouths(looseEnds(ground)), onGround = surfaceIndex(ground);
const yard = new Set(mouths.filter(m => m.ends.length > 4 || crowded(m, mouths)));
const outlines = readRailTunnels(at('data/ngii/tunnels-n3a-a0110020.geojson.gz'), O).filter(s => s.shape);
const count = { outlines: outlines.length, surveyed: 0, curved: 0, mouths: 0, bent: 0, yard: 0, overlaid: 0, uneven: 0 };

// The survey first. An outline may also know only one of its mouths: the tracks behind the hill are newer or missing.
const settled = new Map(), single = [];
for (const s of outlines.sort((a, b) => a.shape.length - b.shape.length)) {
  const [a, b] = mouthsOf(s.shape, mouths);
  if (a && b && a !== b && judge(a, b, true)) { if (!settled.has(a) && !settled.has(b)) { settled.set(a, { a, b, s }); settled.set(b, null); } }
  else if (a || b) single.push([a || b, s]);
}
const fixed = [...settled.values()].filter(Boolean), pairs = pairMouths(mouths, fixed.map(({ a, b }) => [a, b]));
const paired = new Set(pairs.flatMap(p => [p.a, p.b]));

// Inner width: two tracks and the walkways beside them. The attribute of the map is the outer width of the outline.
const inner = (n, wide) => { const need = 5.4 + (n - 1) * SPACING; return round(10 * (wide ? max(need, min(need + 3.6, wide - 1)) : need + (n > 1 ? .8 : 0))) / 10; };
const dm = P => thin(P.map(p => p.map(v => round(v * 10) / 10)), .12).filter((p, i, a) => !i || hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > .05);
const list = [];
// One track: the lead at either end is kept point by point, because the drawn piece is matched by its exact end.
const same = (p, q) => hypot(p[0] - q[0], p[1] - q[1]) < .05;
const join = (a, line, b) => {
  const mid = dm(line), A = a.lead.map(p => p.map(v => round(v * 10) / 10)), B = b ? b.lead.map(p => p.map(v => round(v * 10) / 10)).reverse() : [];
  if (A.length && !same(A.at(-1), mid[0]) || B.length && !same(B[0], mid.at(-1))) throw Error('A lead does not meet its track');
  return { track: [...A.slice(0, -1), ...mid, ...B.slice(1)], lead: [max(0, A.length - 1), max(0, B.length - 1)] };
};
const split = made => ({ tracks: made.map(t => t.track), leads: made.map(t => t.lead) });
const addMouth = (m, s) => {
  if (!s && (yard.has(m) || overlaid([[m.x, m.z], [m.x + m.ux * STUB, m.z + m.uz * STUB]], onGround) > .2)) return void count.yard++;
  count.mouths++;
  list.push({ kind: MOUTH, nm: s?.nm || '', w: inner(m.ends.length, s?.wide), ...split(m.ends.map(e => join(e, [[e.x, e.z], [e.x + e.ux * STUB, e.z + e.uz * STUB]]))) });
};
for (const p of pairs) {
  const s = p.surveyed && fixed.find(f => f.a === p.a)?.s;
  if (!s && (yard.has(p.a) || yard.has(p.b))) { count.yard++; continue; }
  if (!s && p.gap > CURVE_MAX) { if (p.gap <= MOUTH_MAX) for (const m of [p.a, p.b]) addMouth(m); continue; }
  const { tracks, leads } = split(matchTracks(p.a, p.b).map(([a, b]) => join(a, s && surveyLine(s.shape, a, b) || curveLine(a, b), b)));
  if (!s && overlaid(tracks[0], onGround) > .2) { count.overlaid++; continue; }
  if (tracks.some(P => { const m = measure(P); return m.sharpest > .16 || m.length > p.gap * 1.25; })) { count.bent++; for (const m of [p.a, p.b]) addMouth(m, s); continue; }
  if (p.a.ends.length !== p.b.ends.length) count.uneven++; // one track more on one side: a switch inside, or a track the map lacks
  count[s ? 'surveyed' : 'curved']++;
  list.push({ kind: s ? SURVEYED : CURVED, nm: s?.nm || '', w: inner(tracks.length, s?.wide), tracks, leads });
}
const lone = new Set();
for (const [m, s] of single) if (!paired.has(m) && !lone.has(m)) { lone.add(m); addMouth(m, s); }

// A lone mouth right beside a tunnel is the second track of it, which the map ends somewhere else: one portal is enough.
const whole = list.filter(t => t.kind !== MOUTH), beside = m => whole.some(t => t.tracks.some(T => {
  const [x, z] = m.tracks[0][0], q = project(T, x, z);
  return q.d < 16 && q.s > -90 && q.s < measure(T).length + 90;
}));
const lonely = list.filter(t => t.kind !== MOUTH || !beside(t));
count.doubled = list.length - lonely.length;
list.splice(0, list.length, ...lonely);
const cell = t => t.tracks[0][0].map(v => Math.floor(v / 16000));
list.sort((a, b) => { const p = cell(a), q = cell(b); return p[0] - q[0] || p[1] - q[1] || a.tracks[0][0][0] - b.tracks[0][0][0] || a.tracks[0][0][1] - b.tracks[0][0][1]; });
const bytes = encodeBores(list);
if (decodeBores(bytes).length !== list.length) throw Error('Rail tunnels do not read back');
const km = k => round(list.filter(t => t.kind === k).reduce((s, t) => s + measure(t.tracks[0]).length, 0) / 1000);
console.log(JSON.stringify({ ...count, kmSurveyed: km(SURVEYED), kmCurved: km(CURVED), named: list.filter(t => t.nm).length, bytes: bytes.length }));
if (process.argv.includes('--check')) {
  if (!Buffer.from(bytes).equals(readFileSync(OUT))) throw Error('public/data/rail-tunnels.bin is out of date: run node scripts/build-rail-tunnels.mjs');
} else writeFileSync(OUT, bytes);
