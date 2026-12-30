#!/usr/bin/env node
// Railway tunnels outside Seoul for public/structs/rail-bores.
// In: public/korea/rw_*.json (tracks, OSM via Overture, ODbL), data/ngii/tunnels-n3a-a0110020.geojson.gz (class A0071213, KOGL Type 1)
// Out: public/data/rail-tunnels.bin
//     data/transit/korea-rail-tracks.json (passenger lines, OSM, ODbL)
// The national track tiles stop at every mouth. A surveyed outline settles which two mouths belong together. After that a
// passenger line that goes in at one mouth and comes out at another does. What is left, freight lines and sidings, is
// joined up to CURVE_MAX where two mouths face each other: right for 97 in 100 on the surveyed ones, worse with length.
// Longer ones keep their two mouths, but no line in between.
// Use: node scripts/build-rail-tunnels.mjs [--check]
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { project, thin } from './lib/bore-axis.mjs';
import { readTracks, looseEnds } from './lib/rail-tunnels/tracks.mjs';
import { groupMouths } from './lib/rail-tunnels/mouths.mjs';
import { judge, pairMouths } from './lib/rail-tunnels/pairs.mjs';
import { readRailTunnels, mouthsOf } from './lib/rail-tunnels/survey.mjs';
import { followRoutes, readRoutes, routeIndex } from './lib/rail-tunnels/routes.mjs';
import { settleRoutes } from './lib/rail-tunnels/routed.mjs';
import { crowded, overlaid, surfaceIndex } from './lib/rail-tunnels/yards.mjs';
import { curveLine, matchTracks, measure, smoothRoute, surveyLine } from './lib/rail-tunnels/lines.mjs';
import { CURVED, MOUTH, ROUTED, SURVEYED, decodeBores, encodeBores } from '../public/structs/rail-bores/codec.js';

const root = new URL('../', import.meta.url), at = p => new URL(p, root), OUT = at('public/data/rail-tunnels.bin');
export const CURVE_MAX = 1000;
const MOUTH_MAX = 8000, STUB = 140, SPACING = 4.3;
const { hypot, max, min, round } = Math;

const { origin: O, chunks: seoul } = JSON.parse(readFileSync(at('public/chunks/manifest.json')));
const ground = readTracks(fileURLToPath(at('public/korea'))), mouths = groupMouths(looseEnds(ground)), onGround = surfaceIndex(ground);
const yard = new Set(mouths.filter(m => m.ends.length > 4 || crowded(m, mouths)));
const outlines = readRailTunnels(at('data/ngii/tunnels-n3a-a0110020.geojson.gz'), O).filter(s => s.shape);
const count = { outlines: outlines.length, surveyed: 0, routed: 0, curved: 0, mouths: 0, bent: 0, yard: 0, overlaid: 0, uneven: 0 };

// The survey first. An outline may also know only one of its mouths: the tracks behind the hill are newer or missing.
const settled = new Map(), single = [];
for (const s of outlines.sort((a, b) => a.shape.length - b.shape.length)) {
  const [a, b] = mouthsOf(s.shape, mouths);
  if (a && b && a !== b && judge(a, b, true)) { if (!settled.has(a) && !settled.has(b)) { settled.set(a, { a, b, s }); settled.set(b, null); } }
  else if (a || b) single.push([a || b, s]);
}
const fixed = [...settled.values()].filter(Boolean);
const routes = routeIndex(readRoutes(fileURLToPath(at('data/transit/korea-rail-tracks.json')), O));
const inSeoul = (x, z) => !!seoul[Math.floor(x / 500) + ',' + Math.floor(z / 500)];
const routed = settleRoutes(followRoutes(mouths, routes), routes, { taken: new Set(settled.keys()), yard, onGround, inSeoul });
const pairs = pairMouths(mouths, [...fixed, ...routed].map(({ a, b }) => [a, b]));
const paired = new Set(pairs.flatMap(p => [p.a, p.b]));

// Inner width: two tracks and the walkways beside them. The attribute of the map is the outer width of the outline.
const inner = (n, wide) => { const need = 5.4 + (n - 1) * SPACING; return round(10 * (wide ? max(need, min(need + 3.6, wide - 1)) : need + (n > 1 ? .8 : 0))) / 10; };
const dm = (P, fine = .12) => thin(P.map(p => p.map(v => round(v * 10) / 10)), fine).filter((p, i, a) => !i || hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > .05);
const list = [];
// One track: the lead at either end is kept point by point, because the drawn piece is matched by its exact end.
const same = (p, q) => hypot(p[0] - q[0], p[1] - q[1]) < .05;
const join = (a, line, b, fine) => {
  const mid = dm(line, fine), A = a.lead.map(p => p.map(v => round(v * 10) / 10)), B = b ? b.lead.map(p => p.map(v => round(v * 10) / 10)).reverse() : [];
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
  const s = p.surveyed && fixed.find(f => f.a === p.a)?.s, way = !s && routed.find(f => f.a === p.a && f.b === p.b);
  if (!s && !way && (yard.has(p.a) || yard.has(p.b))) { count.yard++; continue; }
  if (!s && !way && p.gap > CURVE_MAX) { if (p.gap <= MOUTH_MAX) for (const m of [p.a, p.b]) addMouth(m); continue; }
  const shape = s ? s.shape : way && smoothRoute(routes.R[way.r], way.from, way.to), fine = way ? .4 : .12;
  const { tracks, leads } = split(matchTracks(p.a, p.b).map(([a, b]) => join(a, shape && surveyLine(shape, a, b) || curveLine(a, b), b, fine)));
  if (!s && !way && overlaid(tracks[0], onGround) > .2) { count.overlaid++; continue; }
  // a routed line may well double back in the hill (Solan tunnel climbs in a loop), a guess may not
  if (tracks.some(P => { const m = measure(P); return m.sharpest > .16 || !way && m.length > p.gap * 1.25; })) { count.bent++; for (const m of [p.a, p.b]) addMouth(m, s); continue; }
  if (p.a.ends.length !== p.b.ends.length) count.uneven++; // one track more on one side: a switch inside, or a track the map lacks
  count[s ? 'surveyed' : way ? 'routed' : 'curved']++;
  list.push({ kind: s ? SURVEYED : way ? ROUTED : CURVED, nm: s?.nm || '', w: inner(tracks.length, s?.wide), tracks, leads });
}
const lone = new Set();
for (const [m, s] of single) if (!paired.has(m) && !lone.has(m)) { lone.add(m); addMouth(m, s); }

// A lone mouth right beside a tunnel is the second track of it, which the map ends somewhere else: one portal is enough.
// Further off than the two are wide it is a bore of its own.
const whole = list.filter(t => t.kind !== MOUTH), beside = m => whole.some(t => t.tracks.some(T => {
  const [x, z] = m.tracks[0][0], q = project(T, x, z);
  return q.d < (t.w + m.w) / 2 + 2 && q.s > -90 && q.s < measure(T).length + 90;
}));
const lonely = list.filter(t => t.kind !== MOUTH || !beside(t));
count.doubled = list.length - lonely.length;
list.splice(0, list.length, ...lonely);
const cell = t => t.tracks[0][0].map(v => Math.floor(v / 16000));
list.sort((a, b) => { const p = cell(a), q = cell(b); return p[0] - q[0] || p[1] - q[1] || a.tracks[0][0][0] - b.tracks[0][0][0] || a.tracks[0][0][1] - b.tracks[0][0][1]; });
const bytes = encodeBores(list);
if (decodeBores(bytes).length !== list.length) throw Error('Rail tunnels do not read back');
const km = k => round(list.filter(t => t.kind === k).reduce((s, t) => s + measure(t.tracks[0]).length, 0) / 1000);
console.log(JSON.stringify({ ...count, kmSurveyed: km(SURVEYED), kmRouted: km(ROUTED), kmCurved: km(CURVED), named: list.filter(t => t.nm).length, bytes: bytes.length }));
if (process.argv.includes('--check')) {
  if (!Buffer.from(bytes).equals(readFileSync(OUT))) throw Error('public/data/rail-tunnels.bin is out of date: run node scripts/build-rail-tunnels.mjs');
} else writeFileSync(OUT, bytes);
