#!/usr/bin/env node
/**
 * build-cheonggyecheon.mjs, 청계천 sunken channel data (runtime: src/cheonggyecheon.js).
 *
 * Input: data/cheonggyecheon-line.json (Overture base/water centerline, ODbL; refresh with scripts/fetch-cheonggyecheon-line.py),
 *   public/chunks height tiles and chunk roads.
 * Real shape (청계천 복원 구간, 청계광장 to 중랑천): a channel about 4.5 to 5.5 m below the street, stone retaining walls, a paved
 *   walkway at the bottom of each wall and the stream between them; about 22 m wall to wall downtown, wider past 동대문 and
 *   toward 중랑천. Widths here are approximations (flag: estimated), narrowed so the walls never cut the roads beside the stream.
 * Output public/data/cheonggyecheon.json:
 *   s: samples every STEP m along the smoothed centerline [x, z, hwL, hwR, yTop, hOutL, hOutR] (m, 0.1 m),
 *      hw = wall offset left/right of the direction of travel, yTop = level the channel is measured from (falls all the way), hOut = ground 15 m outside the wall,
 *   cross: [s0, s1] intervals where a road or footbridge crosses (runtime keeps street height there),
 *   edge: ground beside the walls [left at 0.6, 4, 9, 15 m, right the same], cm above yTop,
 *   rows, stairs: stepping stones and stairs (lib/cheonggye-places.mjs),
 *   depth, walk: channel depth below yTop and walkway width.
 * Usage: node scripts/build-cheonggyecheon.mjs [--check]
 */
import fs from 'node:fs';
import { underMojeon } from './lib/mojeongyo.mjs';
import { places } from './lib/cheonggye-places.mjs';
import path from 'node:path';
import { decodeChunk, decodeTerrainTile, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), OUT = path.join(ROOT, 'public/data/cheonggyecheon.json');
const CHECK = process.argv.includes('--check');
const STEP = 5, DEPTH = 5, WALK = 3.5, MIN_HW = 6, PINNED = 33;
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')), O = man.origin;
const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/cheonggyecheon-line.json'), 'utf8'));
let P = src.line.map(([lo, la]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz]);
// target wall-to-wall width (m) by distance east of 청계광장: downtown 22, past 동대문(x 2700) 28, lower reach toward 중랑천(x 4600) 36
const targetW = x => x < 2700 ? 22 : x < 4600 ? 28 : 36;

// Chaikin smoothing x2, then resample every STEP m
for (let it = 0; it < 2; it++) {
  const Q = [P[0]];
  for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]]; Q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }
  Q.push(P[P.length - 1]); P = Q;
}
const S = [[...P[0]]];
{ let acc = 0; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = STEP - acc; while (t <= L) { S.push([a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]); t += STEP; } acc = L - (t - STEP); } }
const N = S.length;
const tan = i => { const a = S[Math.max(0, i - 1)], b = S[Math.min(N - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
let bx0 = Infinity, bz0 = Infinity, bx1 = -Infinity, bz1 = -Infinity;
for (const [x, z] of S) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); }

// terrain
const tiles = new Map();
const tileOf = (x, z) => {
  const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), k = tx + ',' + tz;
  if (!tiles.has(k)) { const f = path.join(DIR, `height_${tx}_${tz}.bin`); const b = fs.existsSync(f) ? fs.readFileSync(f) : null; tiles.set(k, b && decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), 1)); }
  return tiles.get(k);
};

// roads near the channel
const roads = [];
for (let cx = Math.floor((bx0 - 100) / 500); cx <= Math.floor((bx1 + 100) / 500); cx++) for (let cz = Math.floor((bz0 - 100) / 500); cz <= Math.floor((bz1 + 100) / 500); cz++) {
  const f = path.join(DIR, `c_${cx}_${cz}.bin`); if (!fs.existsSync(f)) continue;
  const b = fs.readFileSync(f);
  for (const r of decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).roads) roads.push(r);
}

// wall offsets limited by parallel car roads beside the stream
const hwL = new Float32Array(N), hwR = new Float32Array(N);
for (let i = 0; i < N; i++) { const t = targetW(S[i][0]) / 2; hwL[i] = t; hwR[i] = t; }
for (const r of roads) {
  if (r.c > 4 || r.flags & RFLAG_BRIDGE) continue;
  const p = r.pts;
  for (let k = 0; k + 3 < p.length; k += 2) {
    const ax = p[k], az = p[k + 1], bx = p[k + 2], bz = p[k + 3], L = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / L, dz = (bz - az) / L;
    if (Math.max(ax, bx) < bx0 - 80 || Math.min(ax, bx) > bx1 + 80 || Math.max(az, bz) < bz0 - 80 || Math.min(az, bz) > bz1 + 80) continue;
    for (let i = 0; i < N; i++) {
      const [x, z] = S[i]; if (Math.abs(x - (ax + bx) / 2) > L / 2 + 60 || Math.abs(z - (az + bz) / 2) > L / 2 + 60) continue;
      const [tx, tz] = tan(i); if (Math.abs(tx * dx + tz * dz) < 0.8) continue; // crossing roads are handled as bridges
      const t = Math.max(0, Math.min(L, (x - ax) * dx + (z - az) * dz)), px = ax + dx * t, pz = az + dz * t;
      const along = (px - x) * tx + (pz - z) * tz; if (Math.abs(along) > 8) continue;
      const side = (px - x) * -tz + (pz - z) * tx, edge = Math.abs(side) - r.w / 2 - 1; // + = left of travel
      if (edge > 40) continue;
      if (side > 0) hwL[i] = Math.min(hwL[i], Math.max(MIN_HW, edge)); else hwR[i] = Math.min(hwR[i], Math.max(MIN_HW, edge));
    }
  }
}
// smooth the offsets (min over 7 samples then average over 9) so walls stay straight
const smoothMin = a => { const m = a.map((_, i) => Math.min(...a.slice(Math.max(0, i - 3), i + 4))); return m.map((_, i) => { const w = m.slice(Math.max(0, i - 4), i + 5); return w.reduce((s, v) => s + v, 0) / w.length; }); };
const L2 = smoothMin([...hwL]), R2 = smoothMin([...hwR]);

// Ground beside each wall, on the diagonals the game draws: at the wall, then EDGE metres further out. The pavement strip and the
// top of the wall follow it, so the channel can neither stand above the street nor bury the road beside it.
const nrm = i => { const [tx, tz] = tan(i); return [-tz, tx]; };
const EDGE = [.6, 4, 9, 15];
const gAt = (x, z) => { const t = tileOf(x, z); return t ? sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover) : NaN; };
const mean = (a, r) => a.map((_, i) => { const w = a.slice(Math.max(0, i - r), i + r + 1); return w.reduce((s, v) => s + v, 0) / w.length; });
const side = sg => EDGE.map((d, k) => { const a = S.map(([x, z], i) => { const [nx, nz] = nrm(i), o = sg * ((sg > 0 ? L2 : R2)[i] + d); return gAt(x + nx * o, z + nz * o); }); return k ? a : mean(a, 2); });
const GL = side(1), GR = side(-1);
// The stream only ever runs downhill: a falling level fitted to the lower street (pool adjacent violators), eased so no step shows.
const low = mean(S.map((_, i) => Math.min(GL[0][i], GR[0][i])), 6), pool = [];
for (const v of low) { pool.push([v, 1]); while (pool.length > 1 && pool.at(-1)[0] > pool.at(-2)[0]) { const [b, n] = pool.pop(), [a, m] = pool.pop(); pool.push([(a * m + b * n) / (m + n), m + n]); } }
const fit = mean(mean(pool.flatMap(([v, n]) => Array(n).fill(v)), 20), 20);
// The plaza falls and Mojeongyo were modelled on the section as it stands: keep its level, then ease into the fitted one.
const kept = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')).s.slice(0, PINNED) : [];
const yTop = fit.map((v, i) => i < kept.length ? kept[i][4] : kept.length && i < PINNED + 40 ? kept.at(-1)[4] + (v - kept.at(-1)[4]) * (i - PINNED + 1) / 41 : v);

// crossings: any road segment that crosses the centerline
const cross = [];
const segX = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-9) return null; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null; };
for (const r of roads) {
  if (r.c > 4 && !(r.flags & RFLAG_BRIDGE)) continue; // footways along the bottom (stepping stones, ramps) stay in the channel
  const p = r.pts;
  for (let k = 0; k + 3 < p.length; k += 2) {
    const a = [p[k], p[k + 1]], b = [p[k + 2], p[k + 3]];
    if (Math.max(a[0], b[0]) < bx0 - 5 || Math.min(a[0], b[0]) > bx1 + 5 || Math.max(a[1], b[1]) < bz0 - 5 || Math.min(a[1], b[1]) > bz1 + 5) continue;
    for (let i = 0; i + 1 < N; i++) {
      const t = segX(S[i], S[i + 1], a, b); if (t === null) continue;
      const [tx, tz] = tan(i), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, sin = Math.max(0.35, Math.abs(tx * (b[1] - a[1]) / L - tz * (b[0] - a[0]) / L));
      if (r.c > 4 && sin < 0.6) continue; // a footway along the channel is not a bridge
      const s = (i + t) * STEP, h = Math.min(30, r.w / 2 / sin + 1.5);
      cross.push([s - h, s + h]);
    }
  }
}
cross.sort((a, b) => a[0] - b[0]);
const merged = [];
for (const c of cross) { const m = merged[merged.length - 1]; if (m && c[0] <= m[1] + 2) m[1] = Math.max(m[1], c[1]); else merged.push([...c]); }

const r1 = v => Math.round(v * 10) / 10;
const out = {
  v: 1, source: src.source, flags: 'estimated width and depth', step: STEP, depth: DEPTH, walk: WALK,
  s: S.map(([x, z], i) => i < kept.length ? kept[i] : [r1(x), r1(z), r1(L2[i]), r1(R2[i]), r1(yTop[i]), r1(GL[3][i]), r1(GR[3][i])]),
  edge: S.map(([,], i) => [...GL, ...GR].map(a => Math.round((a[i] - r1(yTop[i])) * 100))),
  cross: merged.map(([a, b]) => [r1(a), r1(b)]),
};
const level = underMojeon(out); Object.assign(level, places(level));
const txt = JSON.stringify(level);
const lenKm = (N - 1) * STEP / 1000, narrowed = out.s.filter(r => r[2] + r[3] < targetW(r[0]) - 1).length;
console.log(`[cheonggyecheon] ${N} samples (${lenKm.toFixed(2)} km), ${level.cross.length} street masks, ${narrowed} samples narrowed by roads, ${txt.length} B`);
if (CHECK) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (cur !== txt) { console.error('[cheonggyecheon] --check: stale, run node scripts/build-cheonggyecheon.mjs'); process.exit(1); }
  console.log('[cheonggyecheon] --check: clean');
} else fs.writeFileSync(OUT, txt);
