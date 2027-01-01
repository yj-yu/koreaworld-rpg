// Ground along the Seoul City Wall on Naksan in metre patches (HBM1 sections of the height tiles, src/survey-surface.js).
//   The 10 m elevation data smooths the wall away: for 200 m it even puts the outside higher than the inside. In the road view of July 2026 (Kakao Map,
//   looked at only) the wall holds back the hill: inside, lane and soil path lie level with its walkway, only the parapet stands above them; outside about
//   3.3 m of stone, a strip of ivy, a low retaining wall, and the road 5 m below the lane. That section is laid into the ground here and runs out on both
//   sides into the old ground, which stays untouched. estimated: all heights, no survey was at hand.
//   node scripts/naksan/ground.mjs [--check]     then resnap-baked-ground --from=REV, build-playgrounds, build-twin-validation, wall.py
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { decodeChunk } from '../../src/chunk-format.js';
import { decodeSurfaceTile } from '../../src/streamer.js';
import { coarse } from '../lib/han-meter.mjs';
import { GATES, LENGTH, along, at, clamp, step, where } from './line.mjs';

process.chdir(fileURLToPath(new URL('../..', import.meta.url)));
const TILES = ['2_-2', '2_-1'], TAG = 0x48424d31, old = {}, raw = {};
for (const k of TILES) {
  const b = readFileSync(`public/chunks/height_${k}.bin`), n = b.readUInt8 ? decodeSurfaceTile(new Uint8Array(b)).n : 0, end = 16 + n * n * 3;
  assert.ok(b.length === end || b.readUInt32BE(end) === TAG, 'another survey lies in this tile'); raw[k] = new Uint8Array(b.subarray(0, end)); old[k] = decodeSurfaceTile(raw[k]);
}
const tileOf = (x, z) => Math.floor(x / 1000) + '_' + Math.floor(z / 1000), base = (x, z) => coarse(old[tileOf(x, z)], x, z);

// ---- the way outside: middle and half width of the road (north) or the brick path (south) along the wall
const LANE = 436, roads = ['5_-4', '5_-3', '5_-2'].flatMap(k => { const b = readFileSync(`public/chunks/c_${k}.bin`); return decodeChunk(Uint8Array.from(b).buffer).roads; });
function cross(s, want) {
  const { x, z, ux, uz } = at(s), nx = uz, nz = -ux; let best = Infinity;
  for (const r of roads) { if (!want(r)) continue; const p = r.pts; for (let i = 0; i + 3 < p.length; i += 2) {
    const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], det = dx * nz - nx * dz; if (Math.abs(det) < 1e-6) continue; const ex = p[i] - x, ez = p[i + 1] - z, d = (dx * ez - ex * dz) / det, t = (nx * ez - nz * ex) / det;
    if (t >= 0 && t <= 1 && d > 5 && d < 18) best = Math.min(best, d); } }
  return best;
}
const N = Math.ceil(LENGTH / 2), rows = [];
for (let i = 0; i <= N; i++) { const s = Math.min(LENGTH, i * 2), lane = s < LANE, q = cross(s, lane ? r => r.c === 5 : r => r.c === 7), mean = ds => ds.reduce((a, d) => { const p = at(s, d); return a + base(p.x, p.z); }, 0) / ds.length;
  rows.push({ s, way: q < 1e9 ? q : NaN, inn: mean([-8, -6, -4, -2.5]) }); }
for (const r of rows) if (!(r.way > 0)) { const a = rows.filter(q => q.way > 0 && q.s < LANE === r.s < LANE).sort((p, q) => Math.abs(p.s - r.s) - Math.abs(q.s - r.s))[0]; r.way = a.way; }
const smooth = (k, w) => { const v = rows.map(r => r[k]); rows.forEach((r, i) => { let a = 0, b = 0; for (let j = -w; j <= w; j++) { const q = v[clamp(i + j, 0, v.length - 1)], e = 1 - Math.abs(j) / (w + 1); a += q * e; b += e; } r[k] = a / b; }); };
smooth('way', 6);
const fall = along([[0, 2.4], [36, 5], [440, 5], [540, 4.6], [900, 4.4], [960, 3.8], [LENGTH, 3.4]]);          // metres from the lane inside down to the way outside
for (const r of rows) { const p = at(r.s, r.way), out = base(p.x, p.z), have = r.inn - out, want = Math.max(fall(r.s), have), up = clamp((want - have) / 2, 0, 3); r.top = r.inn + up; r.low = r.top - Math.min(want, 7.5); }
smooth('top', 8); smooth('low', 8);
/** The section at a metre of the wall: top = lane inside, foot = where the stone meets the grass outside, bed = grass above the retaining wall, low = way outside, edge / end = where that way begins and ends */
export function section(s) {
  const f = clamp(s / 2, 0, N - 1e-6), i = Math.floor(f), t = f - i, v = k => rows[i][k] + ((rows[i + 1] || rows[i])[k] - rows[i][k]) * t, top = v('top'), low = v('low'), way = v('way'), half = s < LANE ? 2.6 : 1.3, wall = Math.min(4.3, (top - low) * .66);
  const foot = top - wall; return { top, low, way, half, foot, bed: Math.max(low + .1, foot - .1 * (top - low)), edge: way - half - .7, end: way + half + (s < LANE ? 3 : 1) };
}
// ---- the square of Naksan Park: a level terrace on the slope (road view of April 2015), held up by granite walls below, with a bank of rocks above
const southPath = { from: [2566, -1505.5], to: [2572, -1494], half: 1.8, landing: 1.65 };
export const SQUARE = { y: 72.4, line: [[2541, -1536], [2546, -1543], [2556, -1547], [2565, -1557], [2583, -1543], [2581, -1530], [2587, -1521], [2574, -1508], [2562, -1503], [2550, -1505], [2542, -1513], [2540, -1525]],
  ways: [{ from: [2541.5, -1531], to: [2528, -1535], half: 2.8, landing: 1.9 }, southPath] };          // stairs from the street, path to the south
const terrace = { west: 2520, east: 2605, north: -1575, south: -1485 };
function square(x, z) {
  if (x < terrace.west || x > terrace.east || z < terrace.north || z > terrace.south) return;
  const P = SQUARE.line, y0 = SQUARE.y, was = base(x, z); let odd = false, e = Infinity;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if (b > z !== d > z && x < a + (c - a) * (z - b) / (d - b)) odd = !odd; const u = c - a, v = d - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1); e = Math.min(e, Math.hypot(x - a - u * t, z - b - v * t)); }
  if (odd) return y0;
  // Leave an 80 cm lip outside the paving so the uphill triangles
  // cannot stick through it. Limit the cut to a 1:1 bank. Below the
  // north corner, ease the soil out under the granite over the width
  // of one flight. Keep the street wall steep south of the stairs.
  const west = SQUARE.ways[0], run = 1 + west.half * step(west.from[1], west.to[1] - west.half, z);
  const y = was > y0 ? y0 + Math.min(Math.max(0, e - .8), (was - y0) * step(0, 8, e))
    : y0 + (was - y0) * Math.min(1, e / run);
  for (const w of SQUARE.ways) {
    const [a, b] = w.from, u = w.to[0] - a, v = w.to[1] - b, L = Math.hypot(u, v);
    const t = ((x - a) * u + (z - b) * v) / L, q = Math.abs((x - a) * v - (z - b) * u) / L;
    // The flat apron at the head of the stairs clears the corner
    // of the plaza. Leave a tread of level ground beyond the descent.
    // The two sides meet soil, so include the corners of triangles
    // across both railings, then taper back to the unaltered slope.
    const outside = Math.max(q - w.half, t - L, -1 - t);
    if (outside >= 4) continue;
    const start = w.landing, end = L - .8;
    const grade = y0 + (base(...w.to) - y0) * clamp((t - start) / (end - start), 0, 1);
    return grade + (y - grade) * step(1.25, 4, outside);
  }
  return Math.abs(y - was) < .004 ? undefined : y;
}
/** New height of the ground, or undefined where the old one stays */
const GATE = where(...GATES[0]).s;
export function height(x, z) {
  const flat = square(x, z); if (flat !== undefined) return flat;
  const { s, d } = where(x, z); if (d < -19 || d > 62) return; const was = base(x, z), q = section(s); let y;
  const p = at(s), over = s <= 0 ? -((x - p.x) * p.ux + (z - p.z) * p.uz) : s >= LENGTH - .01 ? (x - p.x) * p.ux + (z - p.z) * p.uz : 0, k = 1 - step(0, 16, over); if (k <= 0) return;
  if (Math.abs(s - GATE) < 1.4 && d > -5 && d < .5) y = q.top + (q.foot - q.top) * (d + 5) / 5.5;          // stairs down to the gate
  else if (d < -.5) y = q.top + (was - q.top) * step(-9.4, -18.5, d);
  else if (d < .5) y = q.top + (q.foot - q.top) * (d + .5);
  else if (d < q.edge - .4) y = q.foot + (q.bed - q.foot) * (d - .5) / (q.edge - .9);
  else if (d < q.edge + .1) y = q.bed + (q.low - q.bed) * (d - q.edge + .4) / .5;          // steep behind the retaining wall, whose face stands at edge + .74
  else y = Math.min(q.low + (was - q.low) * step(q.end, q.end + 14, d), q.low + .12 * Math.max(0, d - q.end));          // the old data has a ridge out here that no picture shows
  y = was + (y - was) * k; return Math.abs(y - was) < .004 ? undefined : y;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cells = new Set(); for (let s = 0; s <= LENGTH; s += 4) for (let d = -26; d <= 64; d += 4) { const p = at(s, d); cells.add(Math.floor(p.x / 50) + ',' + Math.floor(p.z / 50)); }
  for (const e of [0, LENGTH]) for (let d = -26; d <= 64; d += 4) for (let o = 0; o <= 18; o += 6) { const p = at(e, d), g = e ? 1 : -1; cells.add(Math.floor((p.x + p.ux * o * g) / 50) + ',' + Math.floor((p.z + p.uz * o * g) / 50)); }
  // The south path crosses z = -1500 and descends to z = -1494.
  // Sample both sides of each patch boundary, including exact endpoints.
  // The writer below discards cells with no changes.
  for (let i = Math.ceil(terrace.west / 50) - 1; i <= Math.floor(terrace.east / 50); i++)
    for (let j = Math.ceil(terrace.north / 50) - 1; j <= Math.floor(terrace.south / 50); j++)
      cells.add(i + ',' + j);
  const parts = { '2_-2': [], '2_-1': [] }; let most = 0;
  for (const c of [...cells].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
    const [ix, iz] = c.split(',').map(Number), h = new Int16Array(2601); let touched = 0;
    for (let j = 0; j < 51; j++) for (let i = 0; i < 51; i++) { const x = ix * 50 + i, z = iz * 50 + j, was = base(x - (i === 50 ? 1e-6 : 0), z - (j === 50 ? 1e-6 : 0)), y = height(x, z); if (y !== undefined) { touched++; most = Math.max(most, Math.abs(y - was)); } h[j * 51 + i] = Math.round((y ?? was) * 100); }
    if (touched) parts[tileOf(ix * 50 + 1, iz * 50 + 1)].push([ix, iz, h]);
  }
  let open = 0;
  for (const k of TILES) {
    const list = parts[k], size = 5206 + 652, out = Buffer.alloc(raw[k].length + 6 + list.length * size); out.set(raw[k]); let o = raw[k].length; out.writeUInt32BE(TAG, o); out.writeUInt16LE(list.length, o + 4); o += 6;
    for (const [ix, iz, h] of list) { out.writeInt16LE(ix, o); out.writeInt16LE(iz, o + 2); o += 4; for (let j = 0; j < 2601; j++) { const v = h[j] - (j ? h[j % 51 ? j - 1 : j - 51] : 0); out[o + j] = v; out[o + j + 2601] = v >> 8; } o += 5202 + 652; }
    const back = decodeSurfaceTile(new Uint8Array(out)); assert.equal(back.fine.size, list.length); for (const [ix, iz, h] of list) assert.deepEqual(back.fine.get(ix * 2048 + iz).subarray(0, 2601), h);
    const file = `public/chunks/height_${k}.bin`; if (!readFileSync(file).equals(out)) { open++; if (!process.argv.includes('--check')) writeFileSync(file, out); } console.log(k, list.length, 'patches', out.length, 'bytes');
  }
  console.log('largest step from the old ground', most.toFixed(2), 'm'); if (process.argv.includes('--check')) assert.equal(open, 0, 'run without --check');
}
