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
 *   lane: [left, right] outer edge of the cycle track every sample, dm from the centre line, 0 where there is none (no tree is planted up to there),
 *   rows, stairs: stepping stones and stairs (lib/cheonggye-places.mjs),
 *   depth, walk: channel depth below yTop and walkway width.
 * Output public/data/cheonggye-track.json: the cycle tracks and railings of the street above (lib/cheonggye-street.mjs).
 * Usage: node scripts/build-cheonggyecheon.mjs [--check]
 */
import fs from 'node:fs';
import { underMojeon } from './lib/mojeongyo.mjs';
import { places } from './lib/cheonggye-places.mjs';
import { centreLine, normalAt, surveyedTrack, surveyedBank, STEP } from './lib/cheonggye-line.mjs';
import { streetside } from './lib/cheonggye-street.mjs';
import path from 'node:path';
import { decodeChunk, decodeTerrainTile, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), OUT = path.join(ROOT, 'public/data/cheonggyecheon.json');
const CHECK = process.argv.includes('--check');
const DEPTH = 5, WALK = 3.5, MIN_HW = 6, DATUM = 33, PAVE = 3.05, WALKER = 1.1, REACHES = 5190 / STEP;
const TRACK = path.join(ROOT, 'public/data/cheonggye-track.json');
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')), O = man.origin;
// target wall-to-wall width (m) by distance east of 청계광장: downtown 22, past 동대문(x 2700) 28, lower reach toward 중랑천(x 4600) 36
const targetW = x => x < 2700 ? 22 : x < 4600 ? 28 : 36;
const { S, source } = centreLine();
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
const hwL = new Float32Array(N), hwR = new Float32Array(N), kerbL = Array(N).fill(99), kerbR = Array(N).fill(99);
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
      if (side > 0) kerbL[i] = Math.min(kerbL[i], edge + 1); else kerbR[i] = Math.min(kerbR[i], edge + 1);
      if (side > 0) hwL[i] = Math.min(hwL[i], Math.max(MIN_HW, edge)); else hwR[i] = Math.min(hwR[i], Math.max(MIN_HW, edge));
    }
  }
}
// smooth the offsets (min over 7 samples then average over 9) so walls stay straight
const smoothMin = a => { const m = a.map((_, i) => Math.min(...a.slice(Math.max(0, i - 3), i + 4))); return m.map((_, i) => { const w = m.slice(Math.max(0, i - 4), i + 5); return w.reduce((s, v) => s + v, 0) / w.length; }); };
const L2 = smoothMin([...hwL]), R2 = smoothMin([...hwR]);
// Down to Gosanja Bridge the survey says where the banks are: the edge of the pavement beside the cycle track, where the railing stands,
// or WALKER m from the track where it has no pavement. The channel lies between the two, at most as wide as the target where only the
// tracks are known. The mapped line runs up to 7 m off that middle, so the samples move across; their distances along the stream stay.
const surveyed = surveyedTrack(), banks = surveyedBank(), across = Array(N).fill(0);
// Mojeongyo spans 19.5 m from wall to wall (sisul.or.kr). Its walls run parallel here, in the survey they open by 3 m.
const MOJEON = { from: 45 / STEP, to: 80 / STEP, half: 9.9 };
{
  const mean9 = (a, r) => a.map((_, i) => { const w = a.slice(Math.max(0, i - r), i + r + 1); return w.reduce((s, v) => s + v, 0) / w.length; });
  const known = a => { const o = Array.from({ length: N }, (_, i) => a[i]); let p = -1; for (let i = 0; i <= N; i++) if (i === N || o[i] != null) { for (let k = p + 1; k < i; k++) o[k] = p < 0 ? o[i] : i === N ? o[p] : o[p] + (o[i] - o[p]) * (k - p) / (i - p); p = i; } return o; };
  const least = a => mean9(a.map((_, i) => Math.min(...a.slice(Math.max(0, i - 1), i + 2))), 2);
  const lim = (track, bank, kerb) => least(known(Array.from({ length: N }, (_, i) => bank[i] != null ? bank[i] - .2 : track[i] ? track[i][0] - WALKER : null)).map((v, i) => i * STEP < 80 ? v : Math.min(v, kerb[i] - PAVE)));
  const south = lim(surveyed.south, banks.south, kerbL), north = lim(surveyed.north, banks.north, kerbR), W = [], M = [];
  for (let i = 0; i < N; i++) { const both = banks.south[i] != null && banks.north[i] != null || i * STEP < 80; W.push(Math.max(11, Math.min(both ? 28 : targetW(S[i][0]), south[i] + north[i]))); M.push((south[i] - north[i]) / 2); }
  const w = mean9(W, 4), m = mean9(M, 4), l0 = [...L2], r0 = [...R2];
  for (let i = MOJEON.from; i <= MOJEON.to; i++) w[i] = 2 * MOJEON.half; for (let k = 1; k < 5; k++) for (const [i, e] of [[MOJEON.from - k, MOJEON.from], [MOJEON.to + k, MOJEON.to]]) w[i] = w[e] + (w[i] - w[e]) * k / 5;
  for (let i = 0; i < N; i++) {
    const f = Math.max(0, Math.min(1, (REACHES - i) / 20)); if (!f) continue;
    const so = l0[i] + (m[i] + w[i] / 2 - l0[i]) * f, no = r0[i] + (w[i] / 2 - m[i] - r0[i]) * f;
    across[i] = (so - no) / 2 * f; L2[i] = so - across[i]; R2[i] = no + across[i];
  }
  const at = S.map(([x, z], i) => { const [nx, nz] = normalAt(S, i); return [x + nx * across[i], z + nz * across[i]]; });
  at.forEach((q, i) => { S[i] = q; });
}

// Ground beside each wall, on the diagonals the game draws: at the wall, then EDGE metres further out. The pavement strip and the
// top of the wall follow it, so the channel can neither stand above the street nor bury the road beside it.
const nrm = i => { const [tx, tz] = tan(i); return [-tz, tx]; };
const EDGE = [.6, 4, 9, 15];
const gAt = (x, z) => { const t = tileOf(x, z); return t ? sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover) : NaN; };
const mean = (a, r) => a.map((_, i) => { const w = a.slice(Math.max(0, i - r), i + r + 1); return w.reduce((s, v) => s + v, 0) / w.length; });
const side = sg => EDGE.map((d, k) => { const a = S.map(([x, z], i) => { const [nx, nz] = nrm(i), o = sg * ((sg > 0 ? L2 : R2)[i] + d); return gAt(x + nx * o, z + nz * o); }); return k ? a : mean(a, 2); });
const GL = side(1), GR = side(-1), ground0 = [[...GL[0]], [...GR[0]]];
// The stream only ever runs downhill: a falling level fitted to the lower street (pool adjacent violators), eased so no step shows.
const low = mean(S.map((_, i) => Math.min(ground0[0][i], ground0[1][i])), 6), pool = [];
for (const v of low) { pool.push([v, 1]); while (pool.length > 1 && pool.at(-1)[0] > pool.at(-2)[0]) { const [b, n] = pool.pop(), [a, m] = pool.pop(); pool.push([(a * m + b * n) / (m + n), m + n]); } }
const fit = mean(mean(pool.flatMap(([v, n]) => Array(n).fill(v)), 20), 20);
// The plaza falls and Mojeongyo were modelled on these levels: keep them, then ease into the fitted ones.
const kept = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')).s.slice(0, DATUM).map(r => r[4]) : [];
// Seongbukcheon joins at 4436 m. The streets round the mouth stand at 18.9 m in the survey, 3 to 4 m under the terrain of the game, and the
// tributary comes in under them: the bed goes down to meet it and rises nowhere further on.
const LOW = [[3400, 99], [3400.1, 22.5], [4000, 20.2], [4435, 18.8], [4900, 18.2], [5200, 16.9], [5201, 99], [1e9, 99]], lowAt = s => { const i = LOW.findIndex(a => a[0] >= s), [p, u] = LOW[Math.max(0, i - 1)], [q, v] = LOW[i]; return i < 1 ? 99 : u + (v - u) * (s - p) / (q - p); };
const yTop = mean(fit.map((v, i) => Math.min(v, lowAt(i * STEP))), 6).map((v, i) => i * STEP < 3300 || i * STEP > 5300 ? fit[i] : v).map((v, i) => i < kept.length ? kept[i] : kept.length && i < DATUM + 40 ? kept.at(-1) + (v - kept.at(-1)) * (i - DATUM + 1) / 41 : v);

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
const rows = S.map(([x, z], i) => [r1(x), r1(z), r1(L2[i]), r1(R2[i]), r1(yTop[i]), r1(GL[3][i]), r1(GR[3][i])]);
// What the street does beside the walls, read off the road surface the game draws: pavement at the coping, bridges, cycle track.
const street = await streetside({ rows, base: centreLine().S, across, surveyed, kerbs: [kerbL, kerbR], depth: DEPTH, cross: merged });
for (let i = MOJEON.to + 1; i < N; i++) { GL[0][i] = Math.max(GL[0][i], street.pave[0][i]); GR[0][i] = Math.max(GR[0][i], street.pave[1][i]); }
const out = {
  v: 1, source, flags: 'estimated width and depth', step: STEP, depth: DEPTH, walk: WALK,
  s: rows,
  edge: S.map(([,], i) => [...GL, ...GR].map(a => Math.round((a[i] - r1(yTop[i])) * 100))),
  lane: street.lane,
  cross: merged.map(([a, b]) => [r1(a), r1(b)]),
};
// the wall opens where Seongbukcheon runs in: [from, to, side], side -1 for the north (scripts/build-seongbukcheon.mjs, run this again after it)
{ const f = path.join(ROOT, 'public/data/seongbukcheon.json'); if (fs.existsSync(f)) { const w = JSON.parse(fs.readFileSync(f, 'utf8')).join.map(([x, z]) => { let m = [1e9, 0]; for (let i = 0; i + 1 < N; i++) { const [p, q] = S[i], u = S[i + 1][0] - p, v = S[i + 1][1] - q, t = Math.max(0, Math.min(1, ((x - p) * u + (z - q) * v) / (u * u + v * v))), d = Math.hypot(x - p - u * t, z - q - v * t); if (d < m[0]) m = [d, (i + t) * STEP]; } return m[1]; }).sort((p, q) => p - q); out.mouth = [[r1(w[0]), r1(w[1]), -1]]; } }
const level = underMojeon(out); Object.assign(level, places({ ...level, cross: [...level.cross, ...street.feet].sort((a, b) => a[0] - b[0]) })); // no stair or stepping stones under a footbridge
const txt = JSON.stringify(level);
const lenKm = (N - 1) * STEP / 1000, narrowed = out.s.filter(r => r[2] + r[3] < targetW(r[0]) - 1).length;
console.log(`[cheonggyecheon] ${N} samples (${lenKm.toFixed(2)} km), ${level.cross.length} street masks, ${narrowed} samples narrowed by roads, ${txt.length} B`);
const txt2 = JSON.stringify(street.file);
if (CHECK) {
  if ((fs.existsSync(TRACK) ? fs.readFileSync(TRACK, 'utf8') : '') !== txt2) { console.error('[cheonggyecheon] --check: stale cycle track, run node scripts/build-cheonggyecheon.mjs'); process.exit(1); }
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (cur !== txt) { console.error('[cheonggyecheon] --check: stale, run node scripts/build-cheonggyecheon.mjs'); process.exit(1); }
  console.log('[cheonggyecheon] --check: clean');
} else { fs.writeFileSync(OUT, txt); fs.writeFileSync(TRACK, txt2); }
