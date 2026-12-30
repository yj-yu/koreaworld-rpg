#!/usr/bin/env node
// Bring the roads south of Guri Amsa Bridge (24) and Gangdong Bridge (25) onto the lanes of the decks: middle and width of each roadway.
// Offsets are read from the yellow and white lines (B2 501, 503, 505) of the NGII HD map, given here as [station, offset] in the frame of the
// deck, metres. Widths add half a metre of shoulder on each side. Where a ramp lane joins beside the deck, the third lane of Guri Amsa
// starts some 100 m early (estimate). A second run changes nothing.
// 구리암사대교와 강동대교 남단 진입 도로를 상판의 실측 차선에 맞춘다.
// Usage: node scripts/fit-gangdong-approaches.mjs [--check]   (then sync-chunk-index.mjs --write and build-deck-profiles.mjs --write)
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { decodeChunk } from '../src/chunk-decode.js';
import { encodeChunk } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..'), CHECK = process.argv.includes('--check'), { hypot, round } = Math;
const FRAME = { 24: [13930.9, 218.6, -.56867, -.82257], 25: [16585.6, -644, -.54746, -.83683] };
const dm = v => round(v * 10) / 10;
const at = (b, [s, l]) => { const [x, z, ux, uz] = FRAME[b]; return [dm(x + ux * s - uz * l), dm(z + uz * s + ux * l)]; };
// bridge, chunk, class, old ends, new width, new points (null keeps the old line)
const ROADS = [
  [24, '27_0', 1, [148, -1.8], [-95, 8.1], 11, [[148, -3.8], [50, -3.9], [0, -2.9], [-50, -.2], [-95, 3.6]]],
  [24, '28_0', 1, [-95, 8.1], [-178, 17.8], 11, [[-95, 3.6], [-178, 17.8]]],
  [24, '27_0', 1, [-123, 19.6], [145, 8.5], 11, [[-123, 19.6], [-70, 13.2], [0, 9.1], [51, 8.2], [145, 8.5]]],
  [24, '27_0', 1, [219, .2], [148, -1.8], 11, [[219, -3.6], [148, -3.8]]],
  [24, '27_-1', 1, [418, -5.5], [219, .2], 11, [[418, -5.5], [374, -3.4], [219, -3.6]]],
  [25, '33_-2', 0, [125, -21.9], [-14, -18], 15.5, [[125, -21.9], [71, -20.4], [-14, -18]]],
  [25, '33_-1', 0, [-14, -18], [-405, 3.5], 15.5, null],
  [25, '32_-2', 0, [283, -23.5], [125, -21.9], 15.5, [[283, -22.8], [200, -22.9], [125, -21.9]]],
  [25, '32_-2', 0, [440, -22], [288, -23.4], 15.5, [[440, -22], [288, -22.8]]],
  [25, '32_-3', 0, [515, -21.3], [440, -22], 15.5, null],
  [25, '32_-3', 0, [949, -18.3], [520, -21.3], 15.5, null],
  [25, '33_-2', 0, [-161, 12.5], [66, 7.5], 8.3, [[-161, 12.5], [-100, 11.2], [-50, 9.2], [0, 8.3], [66, 7.8]]],
  [25, '33_-2', 0, [71, 7.5], [167, 7.1], 7.9, null],
  [25, '32_-2', 0, [167, 7.1], [421, 6.4], 7.9, null],
  [25, '32_-3', 0, [421, 6.4], [934, 4.8], 7.9, null],
  [25, '33_-1', 0, [-240, 21], [-142, 22.6], 15.5, null],
  [25, '33_-2', 0, [-142, 22.6], [26, 23], 15.5, null],
  [25, '33_-2', 0, [26, 23], [310, 23.4], 15, null],
  [25, '32_-2', 0, [315, 23.3], [411, 22.6], 15, null],
  [25, '32_-3', 0, [411, 22.6], [925, 19], 11.3, null],
];
const chunks = new Map(), file = k => path.join(ROOT, 'public/chunks/c_' + k + '.bin');
const open = k => { if (!chunks.has(k)) { const b = fs.readFileSync(file(k)); chunks.set(k, { was: b, data: decodeChunk(Uint8Array.from(b).buffer) }); } return chunks.get(k).data; };
let moved = 0;
for (const [b, k, c, from, to, w, line] of ROADS) {
  const near = (r, a, z, tol) => { const [x, y] = at(b, a), [u, v] = at(b, z), P = r.pts; return r.c === c && hypot(P[0] - x, P[1] - y) < tol && hypot(P.at(-2) - u, P.at(-1) - v) < tol; };
  const done = line ? [line[0], line.at(-1)] : [from, to];
  const list = open(k).roads.filter(r => near(r, from, to, .9) || near(r, ...done, .9));
  if (list.length !== 1) throw new Error(`${list.length} roads for bridge ${b}, ${k}, ${from}`);
  const r = list[0];
  // Ends that keep their place keep their exact point, so that neighbours stay attached.
  const pts = line ? line.flatMap((p, i) => { const q = at(b, p), old = i ? i === line.length - 1 ? [r.pts.at(-2), r.pts.at(-1)] : q : [r.pts[0], r.pts[1]]; return hypot(q[0] - old[0], q[1] - old[1]) < .6 ? [dm(old[0]), dm(old[1])] : q; }) : [...r.pts].map(dm);
  if (pts.length !== r.pts.length || pts.some((v, i) => Math.abs(v - r.pts[i]) > .02) || Math.abs(r.w - w) > .06) { r.pts = pts; r.w = w; moved++; }
}
// Ramps that end on a moved joint go with it: [chunk, old joint, new joint].
for (const [k, a, z] of [['27_0', at(24, [148, -1.8]), at(24, [148, -3.8])], ['32_-2', at(25, [283, -23.5]), at(25, [283, -22.8])]]) for (const r of open(k).roads) if (r.c === 0 && r.w < 8) for (const e of [0, r.pts.length - 2])
  if (hypot(r.pts[e] - a[0], r.pts[e + 1] - a[1]) < .5) { r.pts[e] = z[0]; r.pts[e + 1] = z[1]; moved++; }
const manFile = path.join(ROOT, 'public/chunks/manifest.json'), text = fs.readFileSync(manFile, 'utf8'), man = JSON.parse(text);
// The same lines for traffic: [bridge, old ends, width, new points].
const ROUTES = [
  [24, [147, -1.3], [-178, 17.9], 11, [[148, -3.8], [50, -3.9], [0, -2.9], [-50, -.2], [-95, 3.6], [-178, 17.8]]],
  [24, [-149, 23.4], [144, 8.7], 11, [[-149, 23.4], [-70, 13.2], [0, 9.1], [51, 8.2], [144, 8.7]]],
  [24, [418, -5.3], [147, -1.3], 11, [[418, -5.3], [374, -3.4], [220, -3.6], [148, -3.8]]],
  [25, [283, -23.5], [125, -21.6], 15.5, [[283, -22.8], [200, -22.9], [125, -21.6]]],
  [25, [125, -21.6], [-405, 3.3], 15.5, null], [25, [25, 23.1], [310, 23.7], 15, null],
];
for (const [b, from, to, w, line] of ROUTES) {
  const near = (r, a, z) => { const [x, y] = at(b, a), [u, v] = at(b, z); return hypot(r[2] - x, r[3] - y) < 1.5 && hypot(r.at(-2) - u, r.at(-1) - v) < 1.5; };
  const done = line ? [line[0], line.at(-1)] : [from, to], ids = man.mapRoads.flatMap((r, i) => r[0] <= 1 && (near(r, from, to) || near(r, ...done)) ? [i] : []);
  if (ids.length !== 1) throw new Error(`${ids.length} routes for bridge ${b}, ${from}`);
  const r = man.mapRoads[ids[0]], fixed = [r.slice(2, 4), r.slice(-2)];
  if (line) {
    const keep = (p, q) => hypot(p[0] - q[0], p[1] - q[1]) < 1.2 ? q : p.map(round);
    man.mapRoads[ids[0]] = [...r.slice(0, 2), ...line.flatMap((p, i) => { const q = at(b, p); return i === 0 ? keep(q, fixed[0]) : i === line.length - 1 ? keep(q, fixed[1]) : q.map(round); })];
  }
  man.mapW[ids[0]] = w;
}
const files = [];
for (const [k, { was, data }] of chunks) { const b = Buffer.from(encodeChunk(data.tx, data.tz, data.buildings, data.roads)); if (!b.equals(was)) files.push([file(k), b]); }
// The archive index and the baked parts carry the hash of their chunk.
const archFile = path.join(ROOT, 'public/data/arch-map/index.json'), archText = fs.readFileSync(archFile, 'utf8'), arch = JSON.parse(archText);
for (const [k, { data }] of chunks) {
  const raw = Buffer.from(encodeChunk(data.tx, data.tz, data.buildings, data.roads)), sha = createHash('sha256').update(raw).digest(), inst = path.join(ROOT, 'public/data/arch-inst/' + k + '.bin');
  arch.chunks['c_' + k + '.bin'].chunkSha256 = sha.toString('hex');
  if (fs.existsSync(inst)) { const buf = fs.readFileSync(inst); if (!buf.subarray(16, 48).equals(sha)) { sha.copy(buf, 16); files.push([inst, buf]); } }
}
const archNext = JSON.stringify(arch, null, archText.startsWith('{\n  ') ? 2 : 0) + (archText.endsWith('\n') ? '\n' : '');
if (archNext !== archText) files.push([archFile, archNext]);
const next = JSON.stringify(man, null, text.startsWith('{\n  ') ? 2 : 0) + (text.endsWith('\n') ? '\n' : '');
if (next !== text) files.push([manFile, next]);
if (!CHECK) for (const [f, b] of files) fs.writeFileSync(f, b);
console.log(`[gangdong-approaches] ${ROADS.length} roads, ${moved} ${CHECK ? 'would change' : 'changed'}, ${files.length} files`);
if (CHECK && files.length) process.exitCode = 1;
