#!/usr/bin/env node
/**
 * audit-roads-narrower-than-hd.mjs: drawn carriageways (chunk roads c0..c3) that are narrower than the lanes the
 * NGII HD road map surveyed under them (public/data/hd, KOGL Type 1), the opposite of narrow-roads-to-hd.mjs.
 *
 * Found 2026-12-19 at street height on 이태원로: OSM gives no width, so the road took the class 2 default 9.1 m and is
 *   drawn and painted as two lanes, while the survey has four lanes (five by the station) over 13 to 15 m, and near
 *   the station the surveyed carriageway centre sits about 4 m off the drawn line.
 * Rule: every 10 m along a road, surveyed lane links running along it (|cos| > .9; one-way roads only in point order, so the other carriageway of a pair is left out) within 2 m along and w/2 + 8 m
 *   across; the lane group is grown from the lane nearest the drawn line outward while neighbours are at most 4.5 m
 *   apart. Needed width = outer lane centres span + 3.5 m (one lane) + 1 m (gutters). A road counts when the needed
 *   width is at least 4 m more than the drawn width on 70 % of its samples (3 or more samples).
 * Prints totals by class and the worst roads. Read only.
 * Usage: node scripts/audit-roads-narrower-than-hd.mjs [--top=30] [--json]
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, RFLAG_BRIDGE, RFLAG_ONEWAY } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const CH = path.join(ROOT, 'public/chunks'), HD = path.join(ROOT, 'public/data/hd');
const argv = process.argv.slice(2), TOP = +(argv.find(a => a.startsWith('--top='))?.slice(6) || 30);
const manifest = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const G = 20, gk = (i, j) => i * 100003 + j;
const put = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(v); };

// surveyed lane links (layer 4) as segments in a 20 m grid
const W = [4, 3, 5, 5, 6, 6], links = new Map();
const idx = JSON.parse(fs.readFileSync(path.join(HD, 'index.json'), 'utf8'));
for (const id of Object.keys(idx)) {
  const [tx, tz] = id.split('_').map(Number), ox = tx * 2000, oz = tz * 2000, f = path.join(HD, id + '.bin');
  if (!fs.existsSync(f)) continue;
  const dv = new DataView(ab(fs.readFileSync(f)));
  if (dv.getUint32(0) !== 0x48445231) continue;
  const cnt = W.map((w, i) => dv.getUint32(4 + 4 * i, true));
  let o = 28; for (let k = 0; k < 4; k++) o += 2 * W[k] * cnt[k];
  for (let i = 0; i < cnt[4]; i++, o += 12) {
    const x = ox + dv.getInt16(o, true) / 10, z = oz + dv.getInt16(o + 2, true) / 10, X = ox + dv.getInt16(o + 4, true) / 10, Z = oz + dv.getInt16(o + 6, true) / 10;
    const l = Math.hypot(X - x, Z - z); if (l < 1) continue;
    const s = [x, z, X, Z, (X - x) / l, (Z - z) / l];
    const seen = new Set();
    for (let q = 0; q <= Math.ceil(l / 10); q++) { const t = Math.min(1, q * 10 / l), k = gk(Math.floor((x + (X - x) * t) / G), Math.floor((z + (Z - z) * t) / G)); if (!seen.has(k)) { seen.add(k); put(links, k, s); } }
  }
}
// lane group around the drawn line: [lo, hi] outer lane centre offsets, or null
function group(lat) {
  if (!lat.length) return null;
  lat.sort((a, b) => a - b);
  let k = 0; for (let i = 1; i < lat.length; i++) if (Math.abs(lat[i]) < Math.abs(lat[k])) k = i;
  if (Math.abs(lat[k]) > 4) return null;
  let lo = k, hi = k;
  while (lo > 0 && lat[lo] - lat[lo - 1] <= 4.5) lo--;
  while (hi < lat.length - 1 && lat[hi + 1] - lat[hi] <= 4.5) hi++;
  return [lat[lo], lat[hi]];
}
const out = [], seenRoad = new Set(), tot = [0, 0, 0, 0].map(() => ({ n: 0, km: 0, short: 0 }));
for (const ck of Object.keys(manifest.chunks)) {
  const f = path.join(CH, `c_${ck.replace(',', '_')}.bin`); if (!fs.existsSync(f)) continue;
  const dec = decodeChunk(ab(fs.readFileSync(f)));
  dec.roads.forEach((r, ri) => {
    if (r.c > 3 || r.flags & (RFLAG_BRIDGE | 128 | 0x60) || r.pts.length < 4) return;
    const key = r.pts.slice(0, 4).map(v => v.toFixed(1)).join(); if (seenRoad.has(key)) return; seenRoad.add(key);
    const P = r.pts, hw = r.w / 2, need = [], ow = !!(r.flags & RFLAG_ONEWAY); let len = 0;
    for (let k = 0; k + 3 < P.length; k += 2) {
      const ax = P[k], az = P[k + 1], bx = P[k + 2], bz = P[k + 3], l = Math.hypot(bx - ax, bz - az); if (l < .3) continue;
      len += l;
      const ux = (bx - ax) / l, uz = (bz - az) / l;
      for (let t = Math.min(l / 2, 5); t < l; t += 10) {
        const px = ax + ux * t, pz = az + uz * t, lat = [];
        for (const q of links.get(gk(Math.floor(px / G), Math.floor(pz / G))) || []) {
          const dot = q[4] * ux + q[5] * uz; if (ow ? dot < .9 : Math.abs(dot) < .9) continue;
          const a0 = (q[0] - px) * ux + (q[1] - pz) * uz, a1 = (q[2] - px) * ux + (q[3] - pz) * uz;
          if (Math.min(a0, a1) > 2 || Math.max(a0, a1) < -2) continue;
          const s = Math.max(0, Math.min(1, a0 / (a0 - a1 || 1))), lx = q[0] + (q[2] - q[0]) * s, lz = q[1] + (q[3] - q[1]) * s;
          const lt = (lz - pz) * ux - (lx - px) * uz; if (Math.abs(lt) <= hw + 8) lat.push(lt);
        }
        const g = group(lat); need.push(g ? g[1] - g[0] + 4.5 : -1);
      }
    }
    if (need.length < 3) return;
    const T = tot[r.c]; T.n++; T.km += len / 1000;
    const short = need.filter(v => v >= r.w + 4).length;
    if (short < .7 * need.length) return;
    T.short += len / 1000;
    const S = need.filter(v => v > 0).sort((a, b) => a - b), med = S[S.length >> 1];
    const O = manifest.origin;
    out.push({ ck, ri, c: r.c, w: r.w, need: +med.toFixed(1), km: +(len / 1000).toFixed(2), lat: +(O.lat - P[1] / O.kz).toFixed(5), lon: +(O.lon + P[0] / O.kx).toFixed(5) });
  });
}
out.sort((a, b) => (b.need - b.w) * b.km - (a.need - a.w) * a.km);
if (argv.includes('--json')) console.log(JSON.stringify(out));
else {
  tot.forEach((T, c) => console.log(`[narrower-than-hd] class ${c}: ${T.short.toFixed(1)} of ${T.km.toFixed(0)} km drawn at least 4 m narrower than the surveyed lanes`));
  for (const o of out.slice(0, TOP)) console.log(JSON.stringify(o));
}
