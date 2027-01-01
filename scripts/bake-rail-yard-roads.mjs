#!/usr/bin/env node
// [BLDG-A] V80 national road pieces that cross a rail yard at grade (gpu-a shots-1214-u ik0/ik1, Iksan station 35.9400,126.9460: a
//   road of the national road tiles runs across twelve station tracks at grade, cars on the tracks; OSM has no road there, the station
//   building spans the tracks at layer 1). A road crossing one or two tracks is a level crossing and stays open. Where a road crosses
//   YARD_N or more ground tracks (public/korea/rw_*.json, states 0 and 2) with no gap over GAP m between crossings along the road, the
//   piece from PAD m before the first crossing to PAD m after the last is written out; public/traffic-ext/car-free.js keeps cars off
//   the graph edges that run along such a piece (no spawn, no turning in; buses keep their routes). Crossings closer than DEDUP m
//   along the road are one (a track cut into two tile pieces). Roads read as in scripts/build-korea-railways.mjs (copied): classes
//   up to 5, no bridges (flag 1).
// Output: public/traffic-ext/rail-yards.json { src, note, w: [[n, x0, z0, x1, z1, ...]] } (n: crossings; 0.1 m). Estimated rule.
// Usage: node scripts/bake-rail-yard-roads.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

export const YARD_N = 3, GAP = 30, PAD = 15, DEDUP = 2;
const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/korea'), OUT = path.join(ROOT, 'public/traffic-ext/rail-yards.json');
const CHECK = process.argv.includes('--check');
const r1 = v => Math.round(v * 10) / 10;

// ground track segments [ax, az, bx, bz] by 500 m slot
const TS = new Map(), sk = (x, z) => Math.floor(x / 500) + '_' + Math.floor(z / 500);
const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/railways.json'), 'utf8')).k;
let nSeg = 0;
for (let i = 0; i < idx.length; i += 2) {
  const f = path.join(DIR, `rw_${idx[i]}_${idx[i + 1]}.json`); if (!fs.existsSync(f)) continue;
  for (const [, a] of JSON.parse(fs.readFileSync(f, 'utf8')).t || []) {
    let px = 0, pz = 0, ps = 0, prev = null;
    for (let k = 0; k < a.length; k += 3) {
      px += a[k]; pz += a[k + 1]; ps += a[k + 2]; const p = [px / 10, pz / 10, ps & 3];
      if (prev && prev[2] !== 1 && p[2] !== 1) {
        const s = [prev[0], prev[1], p[0], p[1]]; nSeg++;
        for (const key of new Set([sk(s[0], s[1]), sk(s[2], s[3])])) (TS.get(key) || TS.set(key, []).get(key)).push(s);
      }
      prev = p;
    }
  }
}
// national road tiles (16 km, 500 m slots 32 x 32), as scripts/build-korea-railways.mjs reads them
const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8')), rSet = new Set();
for (let i = 0; i < atlas.rTiles.length; i += 2) rSet.add(atlas.rTiles[i] + '_' + atlas.rTiles[i + 1]);
const rMac = new Map();
const roadsOf = (tx, tz) => {
  const mk = (tx >> 5) + '_' + (tz >> 5); if (!rSet.has(mk)) return [];
  if (!rMac.has(mk)) { const f = path.join(DIR, `r_${mk}.bin`); rMac.set(mk, fs.existsSync(f) ? new Uint8Array(zlib.inflateRawSync(fs.readFileSync(f))) : null); }
  const u8 = rMac.get(mk); if (!u8) return [];
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), sl = ((tz & 31) << 5) | (tx & 31), o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
  if (o1 <= o0 + 2) return [];
  let o = o0; const ox = tx * 500 + 250, oz = tz * 500 + 250, nr = dv.getUint16(o, true), out = []; o += 2;
  for (let k = 0; k < nr; k++) {
    const c = u8[o++], flags = u8[o++], np = dv.getUint16(o + 2, true); o += 4;
    const P = []; for (let i = 0; i < np; i++, o += 4) P.push(ox + dv.getInt16(o, true) * .1, oz + dv.getInt16(o + 2, true) * .1);
    if (c <= 5 && !(flags & 1) && P.length >= 4) out.push(P);
  }
  return out;
};
const cross = (ax, az, bx, bz, cx, cz, dx, dz) => { const r = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (!r) return -1; const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / r, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / r; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1; };
const rows = []; let nRoads = 0, nCross = 0;
for (const key of [...TS.keys()].sort()) {
  const [tx, tz] = key.split('_').map(Number), segs = TS.get(key);
  for (const P of roadsOf(tx, tz)) {
    nRoads++;
    // crossings: arc length along the road
    const S = []; let s0 = 0;
    for (let i = 0; i + 3 < P.length; i += 2) {
      const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3], l = Math.hypot(bx - ax, bz - az);
      for (const t of segs) { const u = cross(ax, az, bx, bz, ...t); if (u >= 0) S.push(s0 + u * l); }
      s0 += l;
    }
    if (S.length < YARD_N) continue;
    S.sort((a, b) => a - b); const D = []; for (const s of S) if (!D.length || s - D.at(-1) >= DEDUP) D.push(s);
    nCross += D.length;
    // clusters along the road
    for (let i = 0; i < D.length;) {
      let j = i; while (j + 1 < D.length && D[j + 1] - D[j] <= GAP) j++;
      if (j - i + 1 >= YARD_N) {
        const a = Math.max(0, D[i] - PAD), b = Math.min(s0, D[j] + PAD), Q = []; let s = 0;
        for (let k = 0; k + 3 < P.length; k += 2) {
          const ax = P[k], az = P[k + 1], bx = P[k + 2], bz = P[k + 3], l = Math.hypot(bx - ax, bz - az) || 1e-9;
          if (s + l >= a && s <= b) { const ta = Math.max(0, (a - s) / l), tb = Math.min(1, (b - s) / l); if (!Q.length) Q.push(r1(ax + (bx - ax) * ta), r1(az + (bz - az) * ta)); Q.push(r1(ax + (bx - ax) * tb), r1(az + (bz - az) * tb)); }
          s += l;
        }
        if (Q.length >= 4) rows.push([j - i + 1, ...Q]);
      }
      i = j + 1;
    }
  }
}
rows.sort((p, q) => p[1] - q[1] || p[2] - q[2]);
const out = JSON.stringify({ src: 'national road tiles (public/korea/r_*.bin, Overture, ODbL) and rail tiles (public/korea/rw_*.json, OSM via Overture, ODbL); scripts/bake-rail-yard-roads.mjs', note: `road pieces crossing ${YARD_N} or more ground tracks at grade (rail yards); estimated rule`, w: rows }) + '\n';
if (CHECK) { const ok = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === out; console.log(`[rail-yards] --check: ${rows.length} pieces, ${ok ? 'same' : 'differs'}`); process.exit(ok ? 0 : 1); }
fs.writeFileSync(OUT, out);
console.log(`[rail-yards] ${nSeg} ground track segments, ${nRoads} roads near them, ${rows.length} yard pieces (${rows.reduce((a, r) => a + r[0], 0)} crossings, sizes up to ${Math.max(0, ...rows.map(r => r[0]))}) -> ${path.relative(ROOT, OUT)} (${out.length} B)`);
