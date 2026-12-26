#!/usr/bin/env node
/**
 * trim-cheonggyecheon-paths.mjs, cut footway polylines (class >= 5, not bridges) where they run inside the 청계천 channel band.
 * The channel walkways are drawn by src/cheonggyecheon.js at the channel floor; the OSM footways there were draped at street
 * level by the chunk worker and floated over the water. Pieces outside the band are kept, the cut lands on the wall line.
 * Car roads and footbridges that cross at an angle are kept (they cross at street level). Car bridges (class <= 4, bridge flag, 10 to 90 m,
 *   within 10 m of their chord) over the channel are made straight between their two end points (OSM wiggles drew an S over the water). Idempotent: a second run finds nothing inside the band.
 * Run after scripts/build-cheonggyecheon.mjs, then node scripts/regen-bldg-derived.mjs (bakes read roads).
 * Usage: node scripts/trim-cheonggyecheon-paths.mjs [--check]
 */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { FOOTBRIDGES } from './lib/cheonggye-decks.mjs';
import { decodeChunk, encodeChunk, RFLAG_BRIDGE, RFLAG_EXPLICIT } from '../src/chunk-format.js';
import { setCheonggyeData, inCgcBand, cgcBBox, cgcDirAt, cgcSideAt } from '../src/cheonggyecheon.js';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), CHECK = process.argv.includes('--check');
setCheonggyeData(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/cheonggyecheon.json'), 'utf8')));
const [bx0, bz0, bx1, bz1] = cgcBBox(), PAD = -0.3, MIN_PIECE = 3, STRAIGHT_MAX = 90, STRAIGHT_DEV = 10;
const inside = (x, z) => inCgcBand(x, z, PAD);
const edge = (ax, az, bx, bz) => { let lo = 0, hi = 1; const ia = inside(ax, az); for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if (inside(ax + (bx - ax) * m, az + (bz - az) * m) === ia) lo = m; else hi = m; } const m = (lo + hi) / 2; return [ax + (bx - ax) * m, az + (bz - az) * m]; };

const DECKS = FOOTBRIDGES, br0 = r => r.flags & RFLAG_BRIDGE;
const near = ({ line }, x, z) => { let m = 1e9; for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1], u = line[i][0] - a, v = line[i][1] - b, l = u * u + v * v || 1, t = ((x - a) * u + (z - b) * v) / l, e = Math.max(i > 1 ? 0 : -9, Math.min(i < line.length - 1 ? 1 : 9, t)); m = Math.min(m, Math.hypot(x - a - u * e, z - b - v * e)); } return m; };
// metres a path covers across the stream, and whether it crosses there rather than follows the water
const off = (x, z) => { const d = cgcDirAt(x, z); return d ? [-d[1], d[0]] : null; };
const reach = pts => { let m = 0; for (let k = 1; k < pts.length; k++) { const n = off(pts[k][0], pts[k][1]); if (n) m += Math.abs((pts[k][0] - pts[k - 1][0]) * n[0] + (pts[k][1] - pts[k - 1][1]) * n[1]); } return m; };
let nStraight = 0, nChunks = 0, nRoads = 0, cutM = 0, synced = 0, mapDirty = false, manDirty = false;
const ARCH_MAP = path.join(ROOT, 'public/data/arch-map/index.json'), MAN = path.join(DIR, 'manifest.json');
const archTxt = fs.readFileSync(ARCH_MAP, 'utf8'), PRETTY = archTxt.startsWith('{\n'), archMap = JSON.parse(archTxt), man = JSON.parse(fs.readFileSync(MAN, 'utf8'));
for (let cx = Math.floor(bx0 / 500); cx <= Math.floor(bx1 / 500); cx++) for (let cz = Math.floor(bz0 / 500); cz <= Math.floor(bz1 / 500); cz++) {
  const f = path.join(DIR, `c_${cx}_${cz}.bin`); if (!fs.existsSync(f)) continue;
  const b = fs.readFileSync(f), ch = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  const roads = [], rest = []; let changed = false;
  for (const r of ch.roads) {
    if (r.c < 5) {
      // car bridges over the channel: OSM traces them with small wiggles that render as an S over the water; real ones are straight
      const p = r.pts, n = p.length / 2;
      if (r.flags & RFLAG_BRIDGE && !(r.flags & RFLAG_EXPLICIT) && n > 2) { // the profile of Mojeongyo is fitted to its own points
        const ax = p[0], az = p[1], ex = p[p.length - 2], ez = p[p.length - 1], L = Math.hypot(ex - ax, ez - az);
        let dev = 0, over = false;
        for (let k = 2; k < p.length - 2; k += 2) dev = Math.max(dev, Math.abs((p[k] - ax) * (ez - az) - (p[k + 1] - az) * (ex - ax)) / (L || 1));
        for (let k = 0; k < p.length; k += 2) if (inCgcBand(p[k], p[k + 1], 0)) over = true;
        if (over && L > 10 && L < STRAIGHT_MAX && dev < STRAIGHT_DEV) { roads.push({ ...r, pts: Float32Array.from([ax, az, ex, ez]) }); changed = true; nStraight++; continue; }
      }
      roads.push(r); continue;
    }
    const p = r.pts, pieces = []; let cur = [], hit = false;
    // densify to 2 m so a segment that dips into the band is caught
    const pts = [];
    for (let k = 0; k + 3 < p.length; k += 2) { const L = Math.hypot(p[k + 2] - p[k], p[k + 3] - p[k + 1]), n = Math.max(1, Math.ceil(L / 2)); for (let s = 0; s < n; s++) pts.push([p[k] + (p[k + 2] - p[k]) * s / n, p[k + 1] + (p[k + 3] - p[k + 1]) * s / n, s === 0]); }
    pts.push([p[p.length - 2], p[p.length - 1], true]);
    let prev = null;
    // a footbridge from one bank to the other stays whole, however slanted it runs over the water
    const ends = [pts[0], pts.at(-1)].map(([x, z]) => cgcSideAt(x, z)), spans = r.flags & RFLAG_BRIDGE && ends[0] * ends[1] < 0;
    // the footbridges with a deck of their own (lower-cheonggye-footbridges.mjs) lose the flat strip over the water
    const decked = br0(r) && pts.filter(([x, z]) => inside(x, z)).every(([x, z]) => DECKS.some(d => near(d, x, z) < (d.name === '두물다리' ? 13 : 4)));
    if (spans && !decked && reach(pts) > 14) { roads.push(r); continue; }
    // footbridges (bridge flag, crossing the channel at an angle) stay; bridge-tagged footways running along it are cut too
    const br = r.flags & RFLAG_BRIDGE, perp = (x, z, k) => { const d = cgcDirAt(x, z), q = pts[Math.min(pts.length - 1, k + 1)], o = pts[Math.max(0, k - 1)], L = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1; return d && Math.abs(d[0] * (q[0] - o[0]) / L + d[1] * (q[1] - o[1]) / L) < 0.6; };
    for (const [k, [x, z, orig]] of pts.entries()) {
      const ins = inside(x, z) && (decked || !(br && perp(x, z, k)));
      if (ins && inCgcBand(x, z, PAD - 0.3)) hit = true;
      if (prev && prev.ins !== ins) { const e = edge(prev.x, prev.z, x, z); if (ins) { cur.push(e); pieces.push(cur); cur = []; } else cur = [e]; }
      if (!ins && orig) cur.push([x, z]);
      prev = { x, z, ins };
    }
    if (cur.length) pieces.push(cur);
    if (!hit) { roads.push(r); continue; }
    const out = [];
    let kept = 0;
    for (const pc of pieces) {
      let L = 0; for (let k = 1; k < pc.length; k++) L += Math.hypot(pc[k][0] - pc[k - 1][0], pc[k][1] - pc[k - 1][1]);
      if (pc.length < 2 || L < MIN_PIECE) continue;
      kept += L; out.push({ ...r, pts: Float32Array.from(pc.flat()) });
    }
    let L0 = 0; for (let k = 2; k < p.length; k += 2) L0 += Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]);
    if (L0 - kept < 1) { roads.push(r); continue; } // only grazes the wall line
    // paint tables name roads by their number, so no road behind this one may move up: a hole is closed from the end of the list
    roads.push(out[0] || null); rest.push(...out.slice(1)); changed = true; nRoads++; cutM += L0 - kept;
  }
  roads.push(...rest); for (let i = roads.indexOf(null); i >= 0; i = roads.indexOf(null)) { const last = roads.pop(); if (i < roads.length) roads[i] = last; }
  const out = changed ? Buffer.from(encodeChunk(ch.tx, ch.tz, ch.buildings, roads)) : b;
  if (changed) { nChunks++; if (!CHECK) fs.writeFileSync(f, out); }
  // keep the chunk hash pins in sync (arch-inst header bytes 16..48, arch-map index, manifest road count and size)
  const dg = createHash('sha256').update(out).digest(), hex = dg.toString('hex'), name = `c_${cx}_${cz}.bin`, inst = path.join(ROOT, `public/data/arch-inst/${cx}_${cz}.bin`);
  if (fs.existsSync(inst)) { const ib = fs.readFileSync(inst); if (!dg.equals(ib.subarray(16, 48))) { synced++; if (!CHECK) { dg.copy(ib, 16, 0, 32); fs.writeFileSync(inst, ib); } } }
  if (archMap.chunks[name] && archMap.chunks[name].chunkSha256 !== hex) { synced++; archMap.chunks[name].chunkSha256 = hex; mapDirty = true; }
  const mc = man.chunks[`${cx},${cz}`];
  if (mc && (mc.r !== roads.length || mc.bytes !== out.length)) { synced++; mc.r = roads.length; mc.bytes = out.length; manDirty = true; }
}
if (!CHECK && mapDirty) fs.writeFileSync(ARCH_MAP, PRETTY ? JSON.stringify(archMap, null, 2) + '\n' : JSON.stringify(archMap)); // keep the file's current layout
if (!CHECK && manDirty) fs.writeFileSync(MAN, JSON.stringify(man));
console.log(`[trim-cheonggyecheon-paths] ${nStraight} car bridges straightened, ${nRoads} footways cut in ${nChunks} chunks, ${Math.round(cutM)} m removed inside the channel, ${synced} hash/manifest pins synced`);
if (CHECK && (nRoads || nStraight || synced)) { console.error('[trim-cheonggyecheon-paths] --check: run node scripts/trim-cheonggyecheon-paths.mjs'); process.exit(1); }
