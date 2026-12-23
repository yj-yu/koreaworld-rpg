#!/usr/bin/env node
/**
 * stream-banks.mjs, the drawn waterline of the side streams of Seoul in short stretches, with spots for outfalls, steps, posts and gates.
 *
 * Source: the terrain and water meshes the game itself builds from public/chunks/height_*.bin (buildTerrainTileMesh), so the line is
 *   exactly where the drawn water meets the drawn ground, the roads and buildings of the chunks (c_*.bin), and the river lines of
 *   data/social/overture-waterways.json (Overture Maps, OpenStreetMap contributors, ODbL). The names are given by a rough course of
 *   each stream typed in below and only used to tell the streams apart.
 * Estimates, not a survey: every outfall, stair, warning post, barrier and board. They stand where the ground shape and the paths allow one.
 * Output: public/data/nature/stream-banks.json { names, runs (base64), spots }, read by public/nature/stream-banks.js.
 *   runs, little endian: i16 x, i16 z (half metres), i16 water level (cm), u8 stream, u8 sites, then per site of 4 chords of 9.6 m:
 *   u8 (bits 0..2 clear width behind the line in metres, 3 under a bridge, 4..7 rise of the ground at 3 m in 0.1 m) and 4 x (u8 heading / 256 of a turn
 *   from +x to +z, i8 change of the water level in 0.04 m). Land is on the left hand side (tz, -tx) of the direction of travel.
 *   spots: per kind o outfall, s steps, w warning post, n name board, m level mark, g gate, k distance post, x corner a flat list of x, z (half metres), yaw (0.01), stream and
 *   one size: o distance to the water, s length up the slope, g width of the path in 0.1 m, below 0 when the path is on the other side,
 *   k distance post: 0.1 km to the mouth, x corner beside the path: 0 exercise machines, 1 pergola.
 * Usage: node scripts/nature/stream-banks.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, RFLAG_BRIDGE } from '../../src/chunk-format.js';
import { setHanRiverData } from '../../src/hanriver.js';
import { obstacles } from '../build-han-bank.mjs';
import { buildTerrainTileMesh, decodeSurfaceTile } from '../../src/streamer.js';

const ROOT = path.resolve(import.meta.dirname, '../..'), CH = path.join(ROOT, 'public/chunks'), OUT = path.join(ROOT, 'public/data/nature/stream-banks.json');
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const { hypot, round, floor, min, max, abs } = Math, O = J('public/chunks/manifest.json').origin;
const X = lo => (lo - O.lon) * O.kx, Z = la => -(la - O.lat) * O.kz;
const COURSE = {
  중랑천: [[37.692, 127.049], [37.68, 127.05], [37.664, 127.049], [37.656, 127.052], [37.64, 127.057], [37.624, 127.068], [37.616, 127.071], [37.6, 127.071], [37.592, 127.069], [37.576, 127.078], [37.568, 127.077], [37.56, 127.071], [37.553, 127.062], [37.55, 127.047], [37.547, 127.036]],
  안양천: [[37.548, 126.881], [37.536, 126.887], [37.528, 126.884], [37.52, 126.88], [37.512, 126.877], [37.504, 126.87], [37.488, 126.871], [37.48, 126.8745], [37.472, 126.88], [37.464, 126.887], [37.456, 126.892], [37.446, 126.896]],
  홍제천: [[37.566, 126.907], [37.568, 126.916], [37.576, 126.928], [37.584, 126.935], [37.592, 126.945], [37.6, 126.957], [37.608, 126.956]],
  불광천: [[37.567, 126.901], [37.576, 126.903], [37.584, 126.91], [37.592, 126.913], [37.602, 126.917]],
  양재천: [[37.496, 127.069], [37.488, 127.055], [37.48, 127.046], [37.472, 127.033], [37.464, 127.028], [37.458, 127.02]],
  탄천: [[37.516, 127.068], [37.504, 127.07], [37.497, 127.074], [37.494, 127.095], [37.488, 127.108], [37.48, 127.114], [37.472, 127.12], [37.462, 127.1205]],
  '': [[37.569, 127.02], [37.571, 127.036], [37.56, 127.0505], [37.554, 127.0475]], // lower Cheonggyecheon, left out
};
// the river each one flows into, and true where the course above is typed from the mouth up
const INTO = { 중랑천: ['한강'], 안양천: ['한강', 1], 홍제천: ['한강', 1], 불광천: ['홍제천', 1], 양재천: ['탄천', 1], 탄천: ['한강', 1] };
const names = Object.keys(COURSE), segs = [], segD = (x, z, a, b, c, d) => { const dx = c - a, dz = d - b, t = max(0, min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return hypot(x - a - dx * t, z - b - dz * t); };
names.forEach((n, k) => COURSE[n].slice(1).forEach((p, i) => { const q = COURSE[n][i]; segs.push([k, X(q[1]), Z(q[0]), X(p[1]), Z(p[0])]); }));
const nameAt = (x, z) => { let b = 900, k = -1; for (const s of segs) { const d = segD(x, z, ...s.slice(1)); if (d < b) { b = d; k = s[0]; } } return k; };
const river = J('data/social/overture-waterways.json').rows.filter(r => r[2] === 'r').map(([la, lo]) => [X(lo), Z(la)]).filter(([x, z]) => segs.some(s => segD(x, z, ...s.slice(1)) < 900));
// kilometres to the mouth along the rough course
const toMouth = (k, x, z) => { let P = COURSE[names[k]].map(([a, b]) => [X(b), Z(a)]); if (INTO[names[k]][1]) P = P.reverse(); let l = 0, bd = 1e9, bl = 0, t = 0; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], q = segD(x, z, a, b, c, d), n = hypot(c - a, d - b); if (q < bd) { bd = q; bl = l + max(0, min(n, ((x - a) * (c - a) + (z - b) * (d - b)) / n)); } l += n; } return (l - bl) / 1000; };
setHanRiverData(J('public/data/han-river.json'));

// contour of (water surface - ground) = 0 over the triangles of the two meshes, which share their grid
const next = new Map(), at = new Map(), tiles = new Set(), T = new Map();
for (const [x, z] of river) for (const a of [-120, 120]) for (const b of [-120, 120]) tiles.add(floor((x + a) / 1000) + '_' + floor((z + b) / 1000));
for (const k of tiles) {
  const f = path.join(CH, `height_${k}.bin`); if (!fs.existsSync(f)) continue;
  const b = buf(f), raw = decodeSurfaceTile(b), m = await buildTerrainTileMesh(b, true, true, null, raw); T.set(k, { raw, m, x0: +k.split('_')[0] * 1000, z0: +k.split('_')[1] * 1000 });
}
const N = 101; // vertices per side of a 1 km tile
const ground = (x, z) => { const t = T.get(floor(x / 1000) + '_' + floor(z / 1000)); if (!t) return NaN; const u = (x - t.x0) / 10, v = (z - t.z0) / 10, i = min(99, floor(u)), j = min(99, floor(v)), q = j * N + i, a = u - i, b = v - j, y = o => t.m.pos[(q + o) * 3 + 1];
  const o = (j * 100 + i) * 6, ix = t.m.idx, tri = [...ix.slice(o, o + 3)], flip = tri.includes(q) && tri.includes(q + N + 1); // which diagonal
  return flip ? (a > b ? y(0) + (y(1) - y(0)) * a + (y(N + 1) - y(1)) * b : y(0) + (y(N) - y(0)) * b + (y(N + 1) - y(N)) * a) : a + b < 1 ? y(0) + (y(1) - y(0)) * a + (y(N) - y(0)) * b : y(N + 1) + (y(N) - y(N + 1)) * (1 - a) + (y(1) - y(N + 1)) * (1 - b); };
for (const { m } of T.values()) {
  const w = m.lake; if (!w) continue; const P = w.pos, I = w.idx, id = v => round(P[v * 3] * 4) + ',' + round(P[v * 3 + 2] * 4);
  const dif = v => P[v * 3 + 1] - ground(min(P[v * 3], m.tx * 1000 + 999.99), min(P[v * 3 + 2], m.tz * 1000 + 999.99));
  for (let t = 0; t < I.length; t += 3) {
    let v = [I[t], I[t + 1], I[t + 2]]; const area = (P[v[1] * 3] - P[v[0] * 3]) * (P[v[2] * 3 + 2] - P[v[0] * 3 + 2]) - (P[v[1] * 3 + 2] - P[v[0] * 3 + 2]) * (P[v[2] * 3] - P[v[0] * 3]); if (Math.abs(area) < .01) continue; if (area < 0) v = [v[0], v[2], v[1]];
    const d = v.map(dif); let a, b;
    for (let k = 0; k < 3; k++) { const p = v[k], q = v[(k + 1) % 3], dp = d[k], dq = d[(k + 1) % 3]; if (dp > 0 === dq > 0) continue; const s = dp / (dp - dq), e = [id(p), id(q)].sort().join('|'); at.set(e, [0, 2, 1].map(c => P[p * 3 + c] + (P[q * 3 + c] - P[p * 3 + c]) * s)); if (dp > 0) a = e; else b = e; }
    if (a && b) next.set(b, a);
  }
}
const ends = new Set(next.values()), used = new Set(), lines = [], walk = s => { const r = []; let k = s; while (k !== undefined && !used.has(k)) { used.add(k); r.push(at.get(k)); k = next.get(k); } return k === s ? [...r, r[0]] : r; };
const keys = [...next.keys()].sort(); for (const k of keys) if (!ends.has(k)) lines.push(walk(k)); for (const k of keys) if (!used.has(k)) lines.push(walk(k));
const len = r => r.slice(1).reduce((s, p, i) => s + hypot(p[0] - r[i][0], p[1] - r[i][1]), 0);
console.log(T.size, 'tiles', lines.length, 'lines', (lines.reduce((s, r) => s + len(r), 0) / 1000).toFixed(1), 'km', lines.map(len).sort((a, b) => b - a).slice(0, 8).map(round).join());

// cut to the named streams, eased a little so the corners of the 10 m grid do not show
const near = (x, z) => river.some(([a, b]) => Math.abs(a - x) < 130 && hypot(a - x, b - z) < 130), HAN = J('public/data/han-river.json').spine.map(([a, b, w]) => [X(b), Z(a), w / 2]);
const inHan = (x, z) => HAN.slice(1).some((p, i) => segD(x, z, HAN[i][0], HAN[i][1], p[0], p[1]) < max(p[2], HAN[i][2]) + 60);
const pieces = [];
for (const r of lines) {
  const L = [0]; for (let i = 1; i < r.length; i++) L.push(L[i - 1] + hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1])); if (L.at(-1) < 100) continue;
  let p = [], k = 1; const n = floor(L.at(-1) / 2.4);
  for (let i = 0; i <= n; i++) { const s = L.at(-1) * i / n; while (k < L.length - 1 && L[k] < s) k++; const t = (s - L[k - 1]) / (L[k] - L[k - 1] || 1); p.push(r[k].map((v, c) => r[k - 1][c] + (v - r[k - 1][c]) * t)); }
  for (let q = 0; q < 5; q++) p = p.map((a, i) => i && i < p.length - 1 ? a.map((v, c) => (p[i - 1][c] + 2 * v + p[i + 1][c]) / 4) : a);
  let cur = null;
  for (const a of p) { const s = nameAt(a[0], a[1]), ok = s >= 0 && names[s] && near(a[0], a[1]) && !inHan(a[0], a[1]); if (!ok || cur && cur.s !== s) cur = null; if (ok) { if (!cur) pieces.push(cur = { s, p: [] }); cur.p.push(a); } }
}
const runs = pieces.filter(r => r.p.length > 32), clear = obstacles(runs.map(r => r.p.filter((_, i) => i % 4 === 0).map(a => [a[0], a[1]])));
const bridges = [], cars = [], paths = [], seen = new Set();
for (const r of runs) for (const [x, z] of r.p) for (const a of [-150, 150]) for (const b of [-150, 150]) seen.add(floor((x + a) / 500) + '_' + floor((z + b) / 500));
for (const k of seen) { const f = path.join(CH, `c_${k}.bin`); if (fs.existsSync(f)) for (const r of decodeChunk(buf(f)).roads) { if (r.flags & RFLAG_BRIDGE) for (let i = 2; i < r.pts.length; i += 2) bridges.push([r.pts[i - 2], r.pts[i - 1], r.pts[i], r.pts[i + 1], r.w / 2]); else if (r.c >= 5 && r.w < 6) paths.push(r); else if (r.c < 5) for (let i = 2; i < r.pts.length; i += 2) cars.push([r.pts[i - 2], r.pts[i - 1], r.pts[i], r.pts[i + 1], r.w / 2]); } }
const G = new Map(); for (const b of bridges) for (let i = floor((min(b[0], b[2]) - 30) / 60); i <= floor((max(b[0], b[2]) + 30) / 60); i++) for (let j = floor((min(b[1], b[3]) - 30) / 60); j <= floor((max(b[1], b[3]) + 30) / 60); j++) { const k = i + ',' + j; (G.get(k) || G.set(k, []).get(k)).push(b); }
const deck = (x, z) => (G.get(floor(x / 60) + ',' + floor(z / 60)) || []).reduce((m, b) => min(m, segD(x, z, ...b) - b[4]), 99);
const street = (x, z) => cars.reduce((m, b) => min(m, abs(b[0] - x) > 400 ? 99 : segD(x, z, ...b) - b[4]), 99); // the nearest street with cars
const props = J('public/data/seoul-streams.json').flatMap(s => [...s.s, ...s.l]).map(([la, lo]) => [X(lo), Z(la)]), prop = (x, z) => props.reduce((m, p) => min(m, hypot(p[0] - x, p[1] - z)), 99);

// sites of four chords (each chord starts at the decoded end of the one before, so nothing adds up), and the spots behind them
const S = 4, D = 9.6, spots = [], out = [], stat = {}, err = [], far = (k, x, z, d) => !spots.some(s => (k ? s[0] === k : true) && hypot(s[2] - x, s[3] - z) < d);
const yawTo = (nx, nz) => +Math.atan2(nx, nz).toFixed(2);
for (const r of runs) {
  const P = [...r.p].reverse(); let i = 0, c = null; // land on the left
  for (let more = 1; more;) {
    const p0 = P[i]; let cx = round(p0[0] * 2) / 2, cz = round(p0[1] * 2) / 2, cy = round(p0[2] * 100) / 100; const head = [cx, cz, cy], sites = []; let nS = 0;
    while (nS < 250) {
      const i0 = i, q = [[cx, cz, cy]], code = [];
      for (let k = 0; k < S; k++) {
        let j = i; while (j < P.length && hypot(P[j][0] - cx, P[j][1] - cz) < D) j++; if (j >= P.length) { more = 0; break; }
        const a = round(Math.atan2(P[j][1] - cz, P[j][0] - cx) / 2 / Math.PI * 256) & 255, dy = max(-127, min(127, round((P[j][2] - cy) / .04)));
        cx += Math.cos(a / 128 * Math.PI) * D; cz += Math.sin(a / 128 * Math.PI) * D; cy += dy * .04; code.push(a, dy); q.push([cx, cz, cy]); i = j;
      }
      if (!more) break;
      let w = 7.5, under = 0, skip = 0; const mid = P[i0 + ((i - i0) >> 1)], tx = q[S][0] - q[0][0], tz = q[S][1] - q[0][1], l = hypot(tx, tz) || 1, nx = tz / l, nz = -tx / l, rise = [];
      for (let k = i0; k <= i; k++) { const [x, z, y] = P[k]; for (let d = -1; d <= w; d += .5) if (clear(x + nx * d, z + nz * d) < .4) { w = max(0, d - .5); break; } if (deck(x, z) < 1) under = 1; if (prop(x, z) < 7) skip = 1; rise.push(ground(x + nx * 3, z + nz * 3) - y); }
      if (skip || l < 27) w = 0; rise.sort((a, b) => a - b); const h3 = rise[rise.length >> 1] || 0; err.push(h3);
      sites.push(floor(w) | under << 3 | max(0, min(15, round(h3 * 10))) << 4, ...code); nS++; stat[names[r.s]] = (stat[names[r.s]] || 0) + 1;
      if (skip || under) continue;
      const [x, z, y] = mid, g = d => ground(x + nx * d, z + nz * d) - y, at = d => [x + nx * d, z + nz * d], ok = (d, r) => clear(...at(d)) > r && deck(...at(d)) > r + 1 && prop(...at(d)) > 6;
      const put = (k, d, e, face) => { const [px, pz] = at(d); if (!far('', px, pz, 13)) return false; spots.push([k, r.s, px, pz, face ?? yawTo(-nx, -nz), ...e === undefined ? [] : [e]]); return true; };
      // storm water outfall: where the slope starts within 4 to 22 m of the water
      if (far('o', x, z, 320)) for (let d = 4; d < 22; d++) if (g(d + 3) - g(d) > 1 && g(d) < 3 && [0, 2, 4].every(q => ok(d + q, 2.6))) { put('o', d + 1.2, d); break; }
      // wooden steps: a slope of 2.4 m or more that no path crosses
      if (far('s', x, z, 420)) for (let d = 4; d < 30; d++) if (g(d + 2) - g(d) > .6) { let e = d + 2; while (e < 34 && (g(e + 1) - g(e)) > .22 && (g(e + 1) - g(e)) < .9 && ok(e, 1.4)) e++; const h = g(e) - g(d); if (h > 2.4 && ok(d, 1.4) && h / (e - d) > .3) put('s', d, e - d); break; }
      // warning post, name board: open ground beside a riverside path, turned to the path
      for (const [k, gap] of [['w', 480], ['n', 900]]) if (far(k, x, z, gap)) for (let d = 3; d < 28; d++) { const c = clear(...at(d)); if (c > 1.2 && c < 2.3 && deck(...at(d)) > 6 && street(...at(d)) > 6 && prop(...at(d)) > 6) { const p = at(d), c = (a, b) => clear(p[0] + a, p[1] + b); put(k, d, 0, yawTo(c(-1, 0) - c(1, 0), c(0, -1) - c(0, 1))); break; } }
      if (far('m', x, z, 700) && w > 3) put('m', -.35);
    }
    if (nS) out.push([head, r.s, nS, sites]);
  }
}
// barrier gates where a path leaves the levee for the riverside: it falls by 2.5 m within 40 m and ends up under the crest
for (const r of paths) {
  const Q = []; for (let i = 0; i + 3 < r.pts.length; i += 2) { const L = hypot(r.pts[i + 2] - r.pts[i], r.pts[i + 3] - r.pts[i + 1]), m = max(1, round(L / 4)); for (let k = 0; k < m; k++) Q.push([r.pts[i] + (r.pts[i + 2] - r.pts[i]) * k / m, r.pts[i + 1] + (r.pts[i + 3] - r.pts[i + 1]) * k / m]); }
  for (const V of [Q, [...Q].reverse()]) for (let i = 1; i + 10 < V.length; i++) {
    const [x, z] = V[i], h = ground(x, z), h2 = ground(...V[i + 10]); if (!(h - h2 > 2.5) || !(h - ground(...V[i + 4]) > .7)) continue;
    let bd = 60, bs = -1, by = 0; for (const q of runs) for (let j = 0; j < q.p.length; j += 3) { const d = hypot(q.p[j][0] - x, q.p[j][1] - z); if (d < bd) { bd = d; bs = q.s; by = q.p[j][2]; } }
    if (bs < 0 || h - by < 3 || h - by > 12 || deck(x, z) < 4 || street(x, z) < 7 || !far('g', x, z, 260) || !far('', x, z, 10)) break;
    const dx = V[i + 1][0] - x, dz = V[i + 1][1] - z, l = hypot(dx, dz); if (l < .5) break; const e = r.w / 2 + .55, s = [1, -1].find(s => clear(x + dz / l * e * s, z - dx / l * e * s) > .3); if (!s) break;
    spots.push(['g', bs, +(x + dz / l * e * s).toFixed(1), +(z - dx / l * e * s).toFixed(1), yawTo(-dx / l, -dz / l), round(r.w * 10) * s]); break;
  }
}
// distance posts and small corners (exercise machines, pergolas) beside the paths, after everything else so nothing above moves
const FALLS = [X(126.93771), Z(37.58112)]; for (let i = spots.length; i--;) if (hypot(spots[i][2] - FALLS[0], spots[i][3] - FALLS[1]) < 42 && spots[i][2] > FALLS[0] - 14) spots.splice(i, 1); // the waterfall of stream-stones.js
let turn = 0;
for (const r of runs) { const P = [...r.p].reverse(); for (let i = 6; i + 6 < P.length; i += 4) {
  const [x, z, y] = P[i], tx = P[i + 4][0] - P[i - 4][0], tz = P[i + 4][1] - P[i - 4][1], l = hypot(tx, tz) || 1, nx = tz / l, nz = -tx / l, at = d => [x + nx * d, z + nz * d], away = (a, b, R) => deck(a, b) > R && street(a, b) > R + 1 && prop(a, b) > R + 3 && hypot(a - FALLS[0], b - FALLS[1]) > 60;
  const face = (px, pz, R) => { let b = 9, f = null; for (let k = 0; k < 32; k++) { const a = k / 16 * Math.PI; for (let q = .5; q < R; q += .5) if (q < b && clear(px + Math.sin(a) * q, pz + Math.cos(a) * q) < 0) { b = q; f = a; } } return f; };
  if (far('k', x, z, 500)) for (let d = 3; d < 30; d += .5) { const [a, b] = at(d), c = clear(a, b); if (c > .45 && c < .9 && away(a, b, 3) && far('', a, b, 9)) { spots.push(['k', r.s, a, b, +(face(a, b, 4) + Math.PI / 2).toFixed(2), round(toMouth(r.s, a, b) * 10)]); break; } }
  if (far('x', x, z, 620)) for (let d = 5; d < 34; d += .5) { const [a, b] = at(d), c = clear(a, b); if (c < 3.9 || c > 5.4 || !away(a, b, 5) || street(a, b) < 11 || !far('', a, b, 14)) continue; const g = [[0, 0], [3.3, 0], [-3.3, 0], [0, 3.3], [0, -3.3]].map(([u, v]) => ground(a + u, b + v)); if (max(...g) - min(...g) > .2 || min(...g) < y + .25) continue; const f = face(a, b, 7); if (f === null) continue; spots.push(['x', r.s, a, b, +f.toFixed(2), turn++ % 3 === 2 ? 1 : 0]); break; }
} }
const B = Buffer.alloc(out.reduce((s, o) => s + 8 + o[3].length, 0)); let o = 0;
for (const [[x, z, y], s, n, d] of out) { B.writeInt16LE(x * 2, o); B.writeInt16LE(z * 2, o + 2); B.writeInt16LE(round(y * 100), o + 4); B[o + 6] = s; B[o + 7] = n; o += 8; for (const v of d) B[o++] = v & 255; }
const flat = {}; for (const [k, s, x, z, a, e] of spots) (flat[k] ||= []).push(round(x * 2), round(z * 2), round(a * 100), s, e ?? 0);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, `{"source":"terrain and roads of public/chunks, stream lines from Overture Maps / OpenStreetMap contributors (ODbL). Spots are estimates.","names":${JSON.stringify(names.filter(Boolean))},"into":${JSON.stringify(names.filter(Boolean).map(n => INTO[n][0]))},\n"runs":"${B.toString('base64')}",\n"spots":${JSON.stringify(flat)}}\n`);
const cnt = {}; for (const s of spots) cnt[s[0] + ' ' + names[s[1]]] = (cnt[s[0] + ' ' + names[s[1]]] || 0) + 1; err.sort((a, b) => a - b);
console.log(runs.length, 'runs', stat, cnt, fs.statSync(OUT).size, 'bytes, rise at 3 m', [.02, .1, .5, .9, .98].map(q => err[floor(q * err.length)].toFixed(2)).join());
