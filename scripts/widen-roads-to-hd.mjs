#!/usr/bin/env node
/**
 * widen-roads-to-hd.mjs: give carriageways (chunk roads c0 to c3) that are drawn too narrow the width and the centre
 * line of their surveyed lanes (NGII HD road map, public/data/hd, KOGL Type 1). The opposite of narrow-roads-to-hd.mjs.
 *
 * Problem (scripts/audit-roads-narrower-than-hd.mjs, 2026-12-24): 422 roads, 39 km. Itaewon-ro has no OSM width, so it
 *   took the class default of 9.1 m (two lanes) where the survey has four lanes over 13 to 15 m, up to 4 m off the line.
 * Rule:
 *   1. Pieces that run straight on through a shared end point (chunk cuts, side streets joining) form one chain, so no
 *      decision is made for one piece alone.
 *   2. Every 2.5 m the surveyed lanes next to each other round the drawn line give a wanted width (outer lane centres
 *      + 4.5 m) and a centre. Lanes that lie on another drawn carriageway belong to that one.
 *   3. A stretch is widened where the survey wants 4 m and 30 % or more extra (--gain) for 60 m or more (or for most of a
 *      short chain), if it holds a road that audit names (--all takes every stretch), and on from there while it wants 2.5 m more.
 *      One width per lane count along the stretch, never metre by metre noise.
 *   4. Room: on each side the new kerb plus the pavement the chunk worker draws (PROFILE[5]: 4, 4, 3, 3 m) stays clear of
 *      buildings, and the kerb stays clear of water, landmark grounds, campus zones and other carriageways. Where the
 *      full pavement does not fit, the worker's narrow one (1.8 m) may stand in on part of a stretch. Where there is less
 *      room still, the road pinches smoothly to what fits.
 *   5. A chunk road has one width, so a change of width is a row of short pieces, at least 4 m long and at most 0.4 m
 *      different, half of that on expressways (0.2 m per kerb; from 0.2 m the worker leaves a hole in the pavement at the join). Ends that run on
 *      into another road come down to that road's width. The centre moves at most 0.08 m per m.
 *   6. Points shared with other roads, and ends of side streets that stop on the old ribbon, move with the line. A point
 *      shared with a bridge, a layered road or a pinned place does not move.
 *   7. Pinned places (scripts/lib/road-pins.mjs) and the places in KEEP stay as they are.
 *      Hand-placed street furniture keeps 1.6 m from the kerb.
 *   8. Baked props move out with the kerb. A prop that finds no free pavement within 6 m is removed.
 * Writes chunk files, arch-inst SHA headers, arch-map chunkSha256, manifest bytes and mapRoads, bake.json and its tiles.
 * Afterwards, in this order (all measured on a copy, 2026-12-24):
 *   hide-carriageway-buildings, close-road-gaps, restore-hills, grade-road-terrain --only=<points of the ledger>,30 (10 min;
 *   without --only it would carry unrelated grading), resnap-baked-ground --from=<rev before>, resign-road-data --from=<rev
 *   before> --max-move=6, link-map-road-gaps, build-side-roads, build-turn-links, build-roundabouts, build-deck-ends,
 *   build-pier-veto, bake-alley-parking, build-playgrounds, bake-real-shops, gen-worker-tables, sync-chunk-index --write,
 *   build-station-paint --write, build-road-paint --write, patches/han-water --write, build-twin-validation. Not snap-map-roads --ow-only: this step renews mapW itself, and the
 *   whole-city pass flips the direction of four lines (two of them on today's main as well), which resign-road-data refuses.
 * A second run changes nothing: the ledger data/roads/widened-hd.json keeps the classes and stretches already done
 * (--again looks at everything else once more).
 * Usage: node scripts/widen-roads-to-hd.mjs [--dry-run | --check] [--out=DIR] [--near=lat,lon,r] [--all] [--gain=4] [--classes=1,2,3] [--again] [--list] [--skipped]
 *   --out=DIR writes changed files below DIR and reads them from there first.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import './lib/world-static.mjs';
import { encodeChunk, decodeChunk, decodeTerrainTile, RFLAG_BRIDGE, RFLAG_ONEWAY } from '../src/chunk-format.js';
import { SEOUL_HERO_LANDMARKS, heroExclusionIndex } from '../src/districts.js';
import { heroConflictExclusions } from './lib/conflict-geometry.mjs';
import { pinTest } from './lib/road-pins.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const argv = process.argv.slice(2), opt = k => argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const CHECK = argv.includes('--check'), DRY = CHECK || argv.includes('--dry-run'), OUT = opt('out') && path.resolve(opt('out'));
const ALL = argv.includes('--all'), CLASSES = (opt('classes') || '1,2,3,0').split(',').map(Number);
const CHD = 'public/chunks/', LEDGER = 'data/roads/widened-hd.json';
const at = rel => { if (OUT) { const p = path.join(OUT, rel); if (fs.existsSync(p)) return p; } return path.join(ROOT, rel); };
const read = rel => fs.readFileSync(at(rel)), json = rel => JSON.parse(read(rel));
const write = (rel, data) => { const p = path.join(OUT || ROOT, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p + '.tmp', data); fs.renameSync(p + '.tmp', p); };

const DS = 2.5, REACH = 8, GUTTER = 4.5, GAIN = +(opt('gain') || 4), GAINX = GAIN * .075, GROW = 2.5, KEEPGAIN = 2.2, MINRUN = 60, SW = [0, 4, 3, 3], SWMIN = 1.8, NARROW_WALK = .35;
// stretches that could not get four fifths of the missing width are left alone below this gain
const TAPERS = [.05, .1, .1, .1], CSLOPE = .08, CELL = 4, STEPW = .2, MAXC = 5;
// places other work owns: Seongsu bridge height tiles (PR 1153), Naksan (PR 1209)
const KEEP = [[4000, 3000, 6000, 5000], [2150, -2000, 2950, -1100],
  // and roads that site tests or hand-made pieces are fitted to point by point: Gangbyeon Techno-Mart (chunk 20,6), a fork at Banpo
  // (chunk 4,14), the Gongdeok junction, the Mapo bridge fork, Sadang
  // Station, Garak crossings, Seoul Nat'l Univ. Station and the turn north of it, the Mangwon ring and underpass, a crossing
  // at Jamsil, the Mokdong tower driveways, the two Noryangjin ramps, Yeongdong-daero at Samseong
  [9750, 2750, 10750, 3750], [2150, 6800, 2850, 7300], [-600, 3350, -150, 3700], [-3500, 2900, -2900, 3550], [-700, 8900, 300, 9400], [12400, 7400, 12800, 7800], [-2900, 7600, -1500, 10000], [-7600, 900, -6800, 1600],
  [10600, 5740, 10900, 6040], [-9450, 3850, -9000, 4300], [-3700, 5350, -2850, 5750], [6950, 5750, 7950, 6750]];
const manifest = json(CHD + 'manifest.json'), O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const H = Math.hypot, G = 20, gk = (i, j) => i * 100003 + j, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const put = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(v); };
const pk = (x, z) => Math.round(x * 10) * 16777216 + Math.round(z * 10);
const LL = (x, z) => [+(O.lat - z / O.kz).toFixed(5), +(O.lon + x / O.kx).toFixed(5)];
const med = a => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
const near = opt('near')?.split(',').map(Number), NX = near && (near[1] - O.lon) * O.kx, NZ = near && (O.lat - near[0]) * O.kz;
const inNear = (x, z, pad = 0) => !near || H(x - NX, z - NZ) < near[2] + pad;
// stretches looked at by an earlier run (points every 20 m, integer metres): left alone from then on
const ledger = fs.existsSync(at(LEDGER)) ? json(LEDGER) : { note: 'Written by scripts/widen-roads-to-hd.mjs. Points [x, z] every 20 m along the roads it widened or had to leave.', done: [], widened: [], left: [] };
const SCOPE = `gain ${GAIN}${ALL ? ' all' : ''}`, again = c => argv.includes('--again') || !ledger.done.includes(`c${c} ${SCOPE}`);
const seenAt = new Map();
for (const row of [...ledger.widened, ...ledger.left]) for (let i = 0; i < row.length; i += 2) put(seenAt, gk(Math.floor(row[i] / G), Math.floor(row[i + 1] / G)), [row[i], row[i + 1]]);
const known = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if ((seenAt.get(gk(Math.floor(x / G) + i, Math.floor(z / G) + j)) || []).some(p => H(p[0] - x, p[1] - z) < 18)) return true; return false; };

// chunks
const chunks = [];
for (const ck of Object.keys(manifest.chunks)) {
  const [i, j] = ck.split(',').map(Number);
  if (near && !(Math.abs(i * 500 + 250 - NX) < near[2] + 1500 && Math.abs(j * 500 + 250 - NZ) < near[2] + 1500)) continue;
  const f = `c_${i}_${j}.bin`;
  if (fs.existsSync(at(CHD + f))) chunks.push({ ck, f, dec: decodeChunk(ab(read(CHD + f))) });
}
// buildings
const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const zi = P[i + 1], zj = P[j + 1]; if (zi > z !== zj > z && x < (P[j] - P[i]) * (z - zi) / (zj - zi) + P[i]) c = !c; } return c; };
const bgrid = new Map();
for (const c of chunks) for (const { pts: P } of c.dec.buildings) {
  if (P.length < 6) continue;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
  if (x0 === x1 && z0 === z1) continue;
  const e = { P, x0, z0, x1, z1 };
  for (let x = Math.floor(x0 / G); x <= Math.floor(x1 / G); x++) for (let z = Math.floor(z0 / G); z <= Math.floor(z1 / G); z++) put(bgrid, gk(x, z), e);
}
const inBld = (x, z) => (bgrid.get(gk(Math.floor(x / G), Math.floor(z / G))) || []).some(e => x >= e.x0 && x <= e.x1 && z >= e.z0 && z <= e.z1 && pip(x, z, e.P));
// landmarks, campuses, pins
const inHero = heroExclusionIndex(heroConflictExclusions(O, SEOUL_HERO_LANDMARKS)), zonePolys = (manifest.zones || []).filter(z => z.poly?.length >= 6).map(({ poly: P }) => ({ P, x0: Math.min(...P.filter((_, i) => !(i & 1))), x1: Math.max(...P.filter((_, i) => !(i & 1))), z0: Math.min(...P.filter((_, i) => i & 1)), z1: Math.max(...P.filter((_, i) => i & 1)) }));
const blockMemo = new Map();
const blocked = (x, z) => { // half metre cells are fine for the edge of a landmark ground
  const k = Math.round(x * 2) * 16777216 + Math.round(z * 2); let v = blockMemo.get(k);
  if (v === undefined) blockMemo.set(k, v = zonePolys.some(e => x >= e.x0 && x <= e.x1 && z >= e.z0 && z <= e.z1 && pip(x, z, e.P)) || inHero(x, z, 1));
  return v;
};
// placed street furniture (hand-placed community props): the kerb stays 1.6 m off, and baked props beside one stay with it
const placed = new Map();
for (const s of json('public/data/seoul-community-props.json')) for (const [k, v] of Object.entries(s)) if (k !== 'c' && Array.isArray(v)) for (const e of v) if (Array.isArray(e) && Number.isFinite(e[0] + e[1])) { const x = (e[1] - O.lon) * O.kx, z = (O.lat - e[0]) * O.kz; put(placed, gk(Math.floor(x / G), Math.floor(z / G)), [x, z]); }
const nearPlaced = (x, z, r) => { for (let i = Math.floor((x - r) / G); i <= Math.floor((x + r) / G); i++) for (let j = Math.floor((z - r) / G); j <= Math.floor((z + r) / G); j++) if ((placed.get(gk(i, j)) || []).some(p => H(p[0] - x, p[1] - z) < r)) return true; return false; };
const isPin = pinTest(ROOT), pinned = (x, z) => isPin(x, z) || KEEP.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
// water (height tiles, cover 3)
const cover = new Map();
const isWater = (x, z) => {
  const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), k = tx + '_' + tz;
  let t = cover.get(k);
  if (t === undefined) {
    const rel = `${CHD}height_${k}.bin`;
    if (!fs.existsSync(at(rel))) t = null;
    else { const b = read(rel), n = b.readUInt16LE(12); t = { b, n, h: b.readUInt16LE(14), cell: b.readUInt16LE(10), co: 16 + n * n * 2 }; }
    cover.set(k, t);
  }
  return !!t && t.b[t.co + (Math.round((z - tz * 1000) / t.cell) + t.h) * t.n + Math.round((x - tx * 1000) / t.cell) + t.h] === 3;
};
// surveyed lane links (layer 4 of the HDR1 tiles)
const HW = [4, 3, 5, 5, 6, 6], links = new Map();
for (const id of Object.keys(json('public/data/hd/index.json'))) {
  const [tx, tz] = id.split('_').map(Number), ox = tx * 2000, oz = tz * 2000, rel = `public/data/hd/${id}.bin`;
  if (near && !(Math.abs(ox + 1000 - NX) < near[2] + 2600 && Math.abs(oz + 1000 - NZ) < near[2] + 2600)) continue;
  if (!fs.existsSync(at(rel))) continue;
  const dv = new DataView(ab(read(rel)));
  if (dv.getUint32(0) !== 0x48445231) continue;
  const cnt = HW.map((w, i) => dv.getUint32(4 + 4 * i, true));
  let o = 28; for (let k = 0; k < 4; k++) o += 2 * HW[k] * cnt[k];
  for (let i = 0; i < cnt[4]; i++, o += 12) {
    const x = ox + dv.getInt16(o, true) / 10, z = oz + dv.getInt16(o + 2, true) / 10, X = ox + dv.getInt16(o + 4, true) / 10, Z = oz + dv.getInt16(o + 6, true) / 10, l = H(X - x, Z - z);
    if (l < 1) continue;
    const s = [x, z, X, Z, (X - x) / l, (Z - z) / l], seen = new Set();
    for (let q = 0; q <= Math.ceil(l / 5); q++) { const t = Math.min(1, q * 5 / l), k = gk(Math.floor((x + (X - x) * t) / G), Math.floor((z + (Z - z) * t) / G)); if (!seen.has(k)) { seen.add(k); put(links, k, s); } }
  }
}
// every road; a road stored twice (in two chunks) is one road here with two places
const roads = [], bySig = new Map();
for (const c of chunks) for (const r of c.dec.roads) {
  if (r.pts.length < 4) continue;
  const sig = r.c + ':' + r.flags + ':' + Array.from(r.pts, v => Math.round(v * 10)).join();
  const twin = bySig.get(sig);
  if (twin) { twin.at.push([c, r]); continue; }
  const V = []; for (let i = 0; i < r.pts.length; i += 2) V.push([r.pts[i], r.pts[i + 1]]);
  const ground = !(r.flags & (RFLAG_BRIDGE | 128 | 0x60));
  const o = { id: roads.length, at: [[c, r]], c: r.c, w: r.w, ow: !!(r.flags & RFLAG_ONEWAY), V, ground, cand: r.c <= 3 && ground && r.w >= 5 && !(r.flags & 0x1c) };
  bySig.set(sig, o); roads.push(o);
}
// carriageway segments (ground c0 to c4), the new ribbons are added as chains are accepted
const segs = new Map();
const addSegs = (o, V, hw) => {
  for (let i = 0; i + 1 < V.length; i++) {
    const [ax, az] = V[i], [bx, bz] = V[i + 1], L = H(bx - ax, bz - az); if (L < .05) continue;
    const s = { o, ax, az, bx, bz, L, ux: (bx - ax) / L, uz: (bz - az) / L, hw }, p = hw + 1;
    for (let x = Math.floor((Math.min(ax, bx) - p) / G); x <= Math.floor((Math.max(ax, bx) + p) / G); x++)
      for (let z = Math.floor((Math.min(az, bz) - p) / G); z <= Math.floor((Math.max(az, bz) + p) / G); z++) put(segs, gk(x, z), s);
  }
};
for (const o of roads) if (o.ground && o.c <= 4) addSegs(o, o.V, o.w / 2);
const segAt = (x, z) => segs.get(gk(Math.floor(x / G), Math.floor(z / G))) || [];
const sd = (x, z, s) => { const t = clamp((x - s.ax) * s.ux + (z - s.az) * s.uz, 0, s.L); return H(s.ax + s.ux * t - x, s.az + s.uz * t - z); };

// nodes and straight continuations
const ends = new Map(), verts = new Map(), nrm = (a, b) => { const l = H(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const away = (o, e) => e ? nrm(o.V.at(-1), o.V.at(-2)) : nrm(o.V[0], o.V[1]); // direction from the end into the road
for (const o of roads) {
  if (o.c > 5) continue;
  put(ends, pk(...o.V[0]), [o, 0]); put(ends, pk(...o.V.at(-1)), [o, 1]);
  for (const p of o.V) put(verts, pk(...p), o);
}
// the road that runs straight on from an end of o, whatever its class
function onward(o, e) {
  const u = away(o, e); let best = null, bd = -.9;
  for (const [q, f] of ends.get(pk(...(e ? o.V.at(-1) : o.V[0]))) || []) {
    if (q === o || q.c > 3) continue;
    const v = away(q, f), d = u[0] * v[0] + u[1] * v[1] - (q.c === o.c ? .05 : 0) - (q.ow === o.ow ? .05 : 0);
    if (d < bd) { bd = d; best = [q, f]; }
  }
  return best;
}
const joined = (o, e) => {
  const n = onward(o, e); if (!n) return null;
  const [q, f] = n, back = onward(q, f);
  return o.cand && q.cand && q.c === o.c && q.ow === o.ow && (!o.ow || e !== f) && back?.[0] === o ? n : null;
};
const chains = [], used = new Set();
for (const o of roads) {
  if (!o.cand || used.has(o)) continue;
  let cur = o, e = 0; const seen = new Set([o]);
  for (let n; (n = joined(cur, e)) && !seen.has(n[0]);) { cur = n[0]; e = 1 - n[1]; seen.add(cur); }
  // cur's end e is the start of the chain
  const list = []; let q = cur, s = e;
  for (;;) { used.add(q); list.push({ o: q, rev: s === 1 }); const n = joined(q, 1 - s); if (!n || used.has(n[0])) break; q = n[0]; s = n[1]; }
  chains.push(list);
}

function lanesAt(px, pz, ux, uz, ow, hw, own) {
  const lat = [], dir = [], seen = new Set();
  for (let gx = Math.floor((px - REACH - hw) / G); gx <= Math.floor((px + REACH + hw) / G); gx++) for (let gz = Math.floor((pz - REACH - hw) / G); gz <= Math.floor((pz + REACH + hw) / G); gz++)
    for (const q of links.get(gk(gx, gz)) || []) {
      if (seen.has(q)) continue; seen.add(q);
      const dot = q[4] * ux + q[5] * uz; if (ow ? dot < .9 : Math.abs(dot) < .9) continue;
      const a0 = (q[0] - px) * ux + (q[1] - pz) * uz, a1 = (q[2] - px) * ux + (q[3] - pz) * uz;
      if (Math.min(a0, a1) > 2 || Math.max(a0, a1) < -2) continue;
      const s = clamp(a0 / (a0 - a1 || 1), 0, 1), lx = q[0] + (q[2] - q[0]) * s, lz = q[1] + (q[3] - q[1]) * s;
      const lt = (lz - pz) * ux - (lx - px) * uz; if (Math.abs(lt) > hw + REACH) continue;
      if (Math.abs(lt) > hw && segAt(lx, lz).some(s => !own.has(s.o) && Math.abs(s.ux * ux + s.uz * uz) > .8 && sd(lx, lz, s) < s.hw)) continue;
      lat.push(lt); dir.push([lt, Math.sign(dot)]);
    }
  if (!lat.length) return null;
  lat.sort((a, b) => a - b);
  let k = 0; for (let i = 1; i < lat.length; i++) if (Math.abs(lat[i]) < Math.abs(lat[k])) k = i;
  if (Math.abs(lat[k]) > 4) return null;
  let lo = k, hi = k;
  while (lo > 0 && lat[lo] - lat[lo - 1] <= 4.5) lo--;
  while (hi < lat.length - 1 && lat[hi + 1] - lat[hi] <= 4.5) hi++;
  const near = lat[hi] - lat[lo];
  // a two-way road holds both directions: over a median of up to 7 m the other half belongs to it as well
  if (!ow) {
    const way = (a, b) => new Set(dir.filter(d => d[0] >= a - .01 && d[0] <= b + .01).map(d => d[1]));
    if (way(lat[lo], lat[hi]).size === 1) {
      const [d0] = way(lat[lo], lat[hi]), grow = (i, t) => { let j = i; while (lat[j + t] != null && Math.abs(lat[j + t] - lat[j]) <= 4.5) j += t; return j; };
      const L = lo > 0 && lat[lo] - lat[lo - 1] <= 7 ? grow(lo - 1, -1) : -1, R = hi < lat.length - 1 && lat[hi + 1] - lat[hi] <= 7 ? grow(hi + 1, 1) : -1;
      if (d0 > 0 ? L >= 0 && !way(lat[L], lat[lo - 1]).has(d0) : L >= 0 && R < 0 && !way(lat[L], lat[lo - 1]).has(d0)) lo = L;
      else if (R >= 0 && !way(lat[hi + 1], lat[R]).has(d0)) hi = R;
      else if (L >= 0 && !way(lat[L], lat[lo - 1]).has(d0)) lo = L;
    }
  }
  return [lat[lo], lat[hi], near];
}

const stat = { chains: chains.length, wanted: 0, done: 0, km: 0, gain: 0, kmWanted: 0 }, skipped = [], moves = new Map(), plans = [];
const addMove = (k, dx, dz, nx, nz) => {
  const m = moves.get(k);
  if (!m) moves.set(k, { dx, dz, nx, nz });
  // two streets crossing at a right angle each bring their own shift; one street seen twice brings it once
  else if (Math.abs(m.nx * nx + m.nz * nz) < .5) { m.dx += dx; m.dz += dz; m.nx = m.nz = 9; }
};
const segLen = V => { const S = [0]; for (let i = 1; i < V.length; i++) S.push(S[i - 1] + H(V[i][0] - V[i - 1][0], V[i][1] - V[i - 1][1])); return S; };

const cost = (line, w) => { let c = 0; for (let i = 0; i + 1 < line.length; i++) { const [ax, az] = line[i], [bx, bz] = line[i + 1], L = H(bx - ax, bz - az); if (L < .1) continue; const nx = -(bz - az) / L, nz = (bx - ax) / L; for (let t = 0; t < L; t += 1) for (let j = -4; j <= 4; j++) { const d = j * (w / 2 - .05) / 4, x = ax + (bx - ax) * t / L + nx * d, z = az + (bz - az) * t / L + nz * d; if (inBld(x, z) || isWater(x, z)) c++; } } return c; };
const wantW = w => w + Math.max(GAIN, GAINX * w);
function planChain(list) {
  // one line through all the pieces
  const V = [], piece = [];
  for (const p of list) {
    const Q = p.rev ? [...p.o.V].reverse() : p.o.V;
    p.v0 = V.length ? V.length - 1 : 0;
    for (const q of V.length ? Q.slice(1) : Q) V.push(q);
    p.v1 = V.length - 1; piece.push(p);
  }
  const S = segLen(V), tot = S.at(-1), own = new Set(list.map(p => p.o)), n = Math.max(2, Math.round(tot / DS)), ds = tot / n;
  if (tot < 25 || !V.some(p => inNear(...p))) return;
  const TAPER = TAPERS[list[0].o.c], c = list[0].o.c, ow = list[0].o.ow, sw = SW[c];
  const N = V.map((_, i) => {
    const a = i ? nrm(V[i - 1], V[i]) : nrm(V[0], V[1]), b = i < V.length - 1 ? nrm(V[i], V[i + 1]) : a;
    let x = a[0] + b[0], z = a[1] + b[1]; const l = H(x, z) || 1; x /= l; z /= l;
    const m = Math.min(1.4, 1 / Math.max(.5, x * a[0] + z * a[1]));
    return [-z * m, x * m];
  });
  const seg = s => { let i = 1; while (i < S.length - 1 && S[i] < s - 1e-6) i++; return i; };
  const pos = (s, i = seg(s)) => { const t = clamp((s - S[i - 1]) / ((S[i] - S[i - 1]) || 1), 0, 1), a = V[i - 1], b = V[i]; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, nx: N[i - 1][0] + (N[i][0] - N[i - 1][0]) * t, nz: N[i - 1][1] + (N[i][1] - N[i - 1][1]) * t, i }; };
  const st = [];
  for (let k = 0, i = 1; k <= n; k++) {
    const s = k * ds; while (i < S.length - 1 && S[i] < s - 1e-6) i++;
    const p = pos(s, i), [ux, uz] = nrm(V[i - 1], V[i]), w0 = piece.find(q => S[q.v1] >= s - 1e-6).o.w;
    st.push({ s, ...p, ux, uz, w0 });
  }
  // a coarse look first: most chains are wide enough
  if (!st.some((q, k) => { if (k % 6 !== 3) return false; const g = lanesAt(q.x, q.z, q.ux, q.uz, ow, q.w0 / 2, own); return g && g[1] - g[0] + GUTTER >= q.w0 + 2; })) return;
  for (const q of st) { const g = lanesAt(q.x, q.z, q.ux, q.uz, ow, q.w0 / 2, own); if (g) { q.need = g[1] - g[0] + GUTTER; q.raw = g[2] + GUTTER; q.mid = (g[0] + g[1]) / 2; } }
  // the roads the audit names: 4 m short on 70 % of their length without counting anything beyond a median
  const named = ALL ? null : piece.map(p => [Math.ceil(S[p.v0] / ds), Math.floor(S[p.v1] / ds)]).filter(([a, b]) => b - a >= 8 && st.slice(a, b + 1).filter(q => q.raw >= q.w0 + 4).length >= .7 * (b - a + 1));
  if (named && !named.length) return;
  // short holes in the survey (junctions) take the values beside them
  const fill = key => { let l = -1; for (let k = 0; k <= n; k++) if (st[k][key] != null) { if (l >= 0 && k - l > 1 && (k - l) * ds <= 40) for (let j = l + 1; j < k; j++) st[j][key] = st[l][key] + (st[k][key] - st[l][key]) * (j - l) / (k - l); l = k; } };
  const have = st.filter(q => q.need != null).length;
  if (have * ds < 20) return;
  fill('need'); fill('mid');
  const win = (key, r, f) => { const m = Math.round(r / ds), v = st.map((_, k) => { const a = []; for (let j = Math.max(0, k - m); j <= Math.min(n, k + m); j++) if (st[j][key] != null) a.push(st[j][key]); return a.length ? f(a) : null; }); st.forEach((q, k) => { if (q[key] != null) q[key] = v[k]; }); };
  const mean = a => a.reduce((p, q) => p + q, 0) / a.length;
  win('need', 20, med); win('mid', 15, med); win('mid', 10, mean);
  for (const q of st) q.pin = q.need >= q.w0 + GROW && (pinned(q.x, q.z) || blocked(q.x, q.z));
  // stretches that want to be wider
  let runs = [], a = -1; const want = st.map(q => q.need != null && q.need >= wantW(q.w0) && !known(q.x, q.z) && inNear(q.x, q.z, 900));
  for (let k = 0, l = -99; k <= n; k++) if (want[k]) { if ((k - l) * ds <= 30 && l >= 0) for (let j = l + 1; j < k; j++) want[j] = !known(st[j].x, st[j].z); l = k; }
  for (let k = 0; k <= n + 1; k++) if (k <= n && want[k]) { if (a < 0) a = k; } else if (a >= 0) { runs.push([a, k - 1]); a = -1; }
  runs = runs.filter(([p, q]) => (q - p) * ds >= MINRUN || (q - p) * ds >= Math.max(40, .8 * tot));
  if (named) runs = runs.filter(([p, q]) => named.some(([a, b]) => Math.min(b, q) - Math.max(a, p) > .5 * (b - a)));
  if (!runs.length) return;
  // and on from there while the road still wants to be somewhat wider, so a street does not change back and forth
  {
    const more = k => k >= 0 && k <= n && !known(st[k].x, st[k].z) && inNear(st[k].x, st[k].z, 900) && [0, 1, 2, 3, 4, 5].some(j => (st[k + j]?.need ?? 0) >= st[k].w0 + GROW) && [0, 1, 2, 3, 4, 5].some(j => (st[k - j]?.need ?? 0) >= st[k].w0 + GROW);
    const on = Array(n + 1).fill(false); for (const [p, q] of runs) for (let k = p; k <= q; k++) on[k] = true;
    for (const [p, q] of runs) { for (let k = p - 1; more(k); k--) on[k] = true; for (let k = q + 1; more(k); k++) on[k] = true; }
    runs = []; let a = -1; for (let k = 0; k <= n + 1; k++) if (on[k]) { if (a < 0) a = k; } else if (a >= 0) { runs.push([a, k - 1]); a = -1; }
  }
  stat.wanted++;
  st.forEach((q, k) => { if (!q.pin && runs.some(([p, t]) => k >= p && k <= t)) q.pin = pinned(q.x, q.z) || blocked(q.x, q.z); });
  const wantKm = runs.reduce((t, [p, q]) => t + (q - p) * ds, 0) / 1000; stat.kmWanted += wantKm;
  const trace = runs.map(([p, q]) => { const o = []; for (let k = p; k <= q; k += 8) o.push(Math.round(st[k].x), Math.round(st[k].z)); o.push(Math.round(st[q].x), Math.round(st[q].z)); return o; });
  const m0 = st[runs[0][0]], skip = why => skipped.push({ trace, why, km: wantKm, c, w: m0.w0, need: +med(runs.flatMap(([p, q]) => st.slice(p, q + 1).map(x => x.need ?? x.w0))).toFixed(1), at: LL(m0.x, m0.z) });
  // one width per lane count
  const T = st.map(q => q.w0);
  for (const [p, q] of runs) {
    const lab = []; for (let k = p; k <= q; k++) lab.push(Math.round(((st[k].need ?? st[k].w0) - 1) / 3.2));
    let parts = []; lab.forEach((v, k) => { if (parts.length && parts.at(-1).v === v) parts.at(-1).b = k; else parts.push({ v, a: k, b: k }); });
    while (parts.length > 1) {
      let m = 0; parts.forEach((x, j) => { if (x.b - x.a < parts[m].b - parts[m].a) m = j; });
      if ((parts[m].b - parts[m].a) * ds >= MINRUN) break;
      const L = parts[m - 1], R = parts[m + 1], to = !L ? R : !R ? L : L.v < R.v ? L : R;
      to.a = Math.min(to.a, parts[m].a); to.b = Math.max(to.b, parts[m].b); parts.splice(m, 1);
      parts = parts.reduce((o, x) => { if (o.length && o.at(-1).v === x.v) o.at(-1).b = x.b; else o.push(x); return o; }, []);
    }
    for (const x of parts) {
      const vals = []; for (let k = x.a; k <= x.b; k++) if (st[p + k].need != null) vals.push(st[p + k].need);
      const w = vals.length ? med(vals) : 0; for (let k = x.a; k <= x.b; k++) T[p + k] = Math.max(st[p + k].w0, w);
    }
  }
  // where the survey shows only half of the road (its median is too wide, or lanes are missing) the centre between the good places counts
  st.forEach((q, k) => { if (T[k] > q.w0 && q.need < T[k] - 2.5) q.mid = null; });
  { let l = -1; for (let k = 0; k <= n; k++) if (st[k].mid != null) { for (let j = l + 1; l >= 0 && j < k; j++) st[j].mid = st[l].mid + (st[k].mid - st[l].mid) * (j - l) / (k - l); l = k; } }
  win('mid', 20, mean); win('mid', 10, mean);
  const inRun = k => runs.some(([p, q]) => k >= p && k <= q);
  // roads that meet this one: no limit to each other where they meet
  const touching = new Map();
  for (const q of st) for (const s of segAt(q.x, q.z)) if (!own.has(s.o) && sd(q.x, q.z, s) < s.hw + q.w0 / 2 + 1) for (const e of [s.o.V[0], s.o.V.at(-1)]) if (H(e[0] - q.x, e[1] - q.z) < q.w0 / 2 + 1.5) put(touching, s.o, q.s);
  const why = { building: 0, road: 0, water: 0, ground: 0, prop: 0 };
  const room = (q, side, walk, count) => {
    const h0 = q.w0 / 2;
    for (let d = h0; d <= h0 + 14; d += .25) {
      const X = t => q.x + q.nx * side * t, Z = t => q.z + q.nz * side * t;
      let hit = null;
      if ([.3, walk / 2, walk + .15].some(t => inBld(X(d + t), Z(d + t)))) hit = 'building';
      else if (d > h0 && blocked(X(d), Z(d))) hit = 'ground';
      else if (d > h0 && placed.size && nearPlaced(X(d), Z(d), 1.6)) hit = 'prop';
      else if (d > h0 && isWater(X(d + 1), Z(d + 1))) hit = 'water';
      else if (d > h0 && segAt(X(d + .5), Z(d + .5)).some(s => !own.has(s.o) && Math.abs(s.ux * q.ux + s.uz * q.uz) > .8 && !touching.get(s.o)?.some(t => Math.abs(t - q.s) < 35) && sd(X(d + .5), Z(d + .5), s) < s.hw)) hit = 'road';
      if (hit) { if (count) why[hit]++; return Math.max(h0, d - .25); }
    }
    return h0 + 14;
  };
  let tight = 0, runN = 0;
  st.forEach((q, k) => {
    q.L = q.R = q.w0 / 2; q.cap = q.w0;
    if (!inRun(k) || q.pin) return;
    runN++;
    q.L = room(q, -1, sw || .5, 1); q.R = room(q, 1, sw || .5, 1);
    if (sw && q.L + q.R < T[k] - .3) { const l = room(q, -1, SWMIN), r = room(q, 1, SWMIN); if (l + r > q.L + q.R + .5) { q.L2 = l; q.R2 = r; tight++; } }
  });
  const walkOk = tight <= NARROW_WALK * runN;
  st.forEach((q, k) => { if (q.L2 != null && walkOk) { q.L = q.L2; q.R = q.R2; } if (inRun(k) && !q.pin) q.cap = Math.max(q.w0, Math.min(T[k], q.L + q.R)); });
  // points that cannot move: shared with a bridge, a layered or a pinned road
  const fixed = new Set();
  V.forEach((p, i) => { if ((verts.get(pk(...p)) || []).some(o => !o.ground) || pinned(...p) || blocked(...p)) fixed.add(Math.round(S[i] / ds)); });
  // an end that runs straight on into another road comes down to its width and keeps its place
  const E = [[list[0], 0], [list.at(-1), n]].map(([p, k]) => { const e = k ? (p.rev ? 0 : 1) : (p.rev ? 1 : 0), q = onward(p.o, e); return { k, q: q?.[0] }; });
  for (const { k, q } of E) if (q) { st[k].cap = Math.min(st[k].cap, Math.max(st[k].w0, q.w)); fixed.add(k); }
  let W, C, bad = 0, parts, over = 0, full, got, wish;
  const value = (A, s) => { const f = clamp(s / ds, 0, n), k = Math.min(n - 1, Math.floor(f)); return A[k] + (A[k + 1] - A[k]) * (f - k); };
  const line = s => { const p = pos(s), v = value(C, s); return [p.x + p.nx * v, p.z + p.nz * v]; };
  for (let attempt = 0; attempt < 10; attempt++) {
  for (let pass = 0; pass < 80; pass++) {
    W = st.map(q => q.cap);
    const lim = (k, j) => { if (W[k] > Math.max(st[k].w0, W[j] + TAPER * ds)) W[k] = Math.max(st[k].w0, W[j] + TAPER * ds); };
    for (let k = 1; k <= n; k++) lim(k, k - 1);
    for (let k = n - 1; k >= 0; k--) lim(k, k + 1);
    C = st.map((q, k) => inRun(k) && !fixed.has(k) && W[k] > q.w0 + .3 ? clamp(clamp(q.mid ?? 0, -MAXC, MAXC), Math.min(0, W[k] / 2 - q.L), Math.max(0, q.R - W[k] / 2)) : 0);
    // the lane line is smoothed, then follows its anchors at a gentle slope
    const zero = C.map((v, k) => fixed.has(k) || !(inRun(k) && W[k] > st[k].w0 + .3));
    for (let r = 0; r < 3; r++) C = C.map((v, k) => zero[k] ? 0 : (C[Math.max(0, k - 1)] + 2 * v + C[Math.min(n, k + 1)]) / 4);
    const sl = CSLOPE * ds;
    for (let r = 0; r < 4; r++) { for (let k = 1; k <= n; k++) if (!zero[k]) C[k] = clamp(C[k], C[k - 1] - sl, C[k - 1] + sl); for (let k = n - 1; k >= 0; k--) if (!zero[k]) C[k] = clamp(C[k], C[k + 1] - sl, C[k + 1] + sl); }
    bad = 0;
    st.forEach((q, k) => { const over = Math.max(W[k] / 2 - C[k] - q.L, W[k] / 2 + C[k] - q.R); if (over > .05 && W[k] > q.w0) { bad++; q.cap = Math.max(q.w0, W[k] - Math.max(pass < 25 ? .1 : .6, over)); } });
    if (!bad) break;
  }
  full = []; for (const [p, q] of runs) for (let k = p; k <= q; k++) full.push([W[k] - st[k].w0, T[k] - st[k].w0]);
  got = full.reduce((t, x) => t + x[0], 0) / full.length; wish = full.reduce((t, x) => t + x[1], 0) / full.length;
  const top = Object.entries(why).sort((p, q) => q[1] - p[1])[0], pins = st.filter((q, k) => inRun(k) && q.pin).length;
  if (pins > .5 * runN + 2 && !(runN * ds > MINRUN)) return skip('pinned place');
  if (got < KEEPGAIN * .8 || got < .45 * wish) return skip(pins > .4 * full.length ? 'pinned place' : top[1] ? { building: 'no room between the buildings and their pavement', road: 'another carriageway beside it', water: 'water beside it', ground: 'landmark or campus ground', prop: 'placed street furniture beside it' }[top[0]] : 'too short for its tapers');
  if (bad) return skip('no smooth line fits');
  // cells of equal width, then new pieces
  parts = [];
  for (const p of piece) {
    const s0 = S[p.v0], s1 = S[p.v1], m = Math.max(1, Math.floor((s1 - s0) / CELL)), cells = [];
    if (!st.some(q => q.s >= s0 - ds && q.s <= s1 + ds && (Math.abs(C[Math.round(q.s / ds)]) > .02 || W[Math.round(q.s / ds)] > q.w0 + .05))) continue;
    for (let k = 0; k < m; k++) {
      const x0 = s0 + (s1 - s0) * k / m, x1 = s0 + (s1 - s0) * (k + 1) / m; let v = Infinity;
      for (const t of [0, .25, .5, .75, 1]) v = Math.min(v, value(W, x0 + (x1 - x0) * t) + (t === .5 ? 0 : TAPER * CELL / 2));
      v = v <= p.o.w + .1 ? p.o.w : Math.max(p.o.w, Math.floor(v / STEPW + 1e-6) * STEPW);
      if (cells.length && Math.abs(cells.at(-1).w - v) < .01) cells.at(-1).x1 = x1; else cells.push({ x0, x1, w: v });
    }
    const sub = cells.map(({ x0, x1, w }) => {
      const ss = [x0, x1];
      for (let i = p.v0; i <= p.v1; i++) if (S[i] > x0 + .3 && S[i] < x1 - .3) ss.push(S[i]);
      for (let k = Math.ceil(x0 / 10); k * 10 < x1; k++) { const s = k * 10; if (s > x0 + 2 && s < x1 - 2 && ss.every(t => Math.abs(t - s) > 3) && Math.abs(value(C, s) - (value(C, Math.max(x0, s - 10)) + value(C, Math.min(x1, s + 10))) / 2) > .03) ss.push(s); }
      ss.sort((x, y) => x - y);
      let Q = ss.map(line); if (p.rev) Q.reverse();
      return { w, Q, x0, x1, len: x1 - x0 };
    });
    if (p.rev) sub.reverse();
    parts.push({ p, sub });
  }
  // the ribbon itself: no metre of it may lie in a building or water that the old one missed. Where it does, the road
  // gives way there and is laid out again
  over = 0;
  for (const { p, sub } of parts) for (const x of sub) {
    if (!cost(x.Q, x.w)) continue;
    const ss = [x.x0]; for (let i = p.v0; i <= p.v1; i++) if (S[i] > x.x0 && S[i] < x.x1) ss.push(S[i]); ss.push(x.x1);
    for (let i = 0; i + 1 < ss.length; i++) for (let a = ss[i], m = Math.max(1, Math.ceil((ss[i + 1] - a) / 5)), k = 0; k < m; k++) {
      const u = a + (ss[i + 1] - a) * k / m, v = a + (ss[i + 1] - a) * (k + 1) / m, was = cost([u, v].map(t => { const q = pos(t); return [q.x, q.z]; }), p.o.w), is = cost([line(u), line(v)], x.w);
      if (is > was) { over++; for (let j = Math.max(0, Math.floor(u / ds) - 1); j <= Math.min(n, Math.ceil(v / ds) + 1); j++) { st[j].cap = Math.max(st[j].w0, Math.min(st[j].cap, W[j]) - .8); if (attempt > 3) { st[j].cap = st[j].w0; fixed.add(j); } } }
    }
  }
  if (!over) break;
  }
  if (over) return skip('would cover a building or water');
  // accept
  stat.done++; const km = full.length * ds / 1000; stat.km += km; stat.gain += got * km;
  V.forEach((p, i) => { const v = value(C, S[i]); if (Math.abs(v) > .02) addMove(pk(...p), N[i][0] * v, N[i][1] * v, N[i][0], N[i][1]); });
  // side streets that stop on the old ribbon without sharing a point
  for (const q of st) { const v = C[Math.round(q.s / ds)]; if (Math.abs(v) < .3) continue; for (const s of segAt(q.x, q.z)) if (!own.has(s.o)) for (const e of [s.o.V[0], s.o.V.at(-1)]) if (Math.abs((e[0] - q.x) * q.ux + (e[1] - q.z) * q.uz) <= ds / 2 && Math.abs((e[0] - q.x) * q.nx + (e[1] - q.z) * q.nz) < q.w0 / 2 + .4) addMove(pk(...e), q.nx * v, q.nz * v, q.nx, q.nz); }
  for (const { p, sub } of parts) { p.o.sub = sub; for (const x of sub) addSegs(p.o, x.Q, x.w / 2); }
  const mk = Math.round((runs[0][0] + runs[0][1]) / 2), mm = st[mk];
  plans.push({ trace, N, V, S, value, list, st, W, C, c, km, got, w: med(full.map((x, i) => x[0])) + mm.w0, w0: mm.w0, at: LL(mm.x, mm.z), h: Math.round((Math.atan2(mm.ux, -mm.uz) * 180 / Math.PI + 360) % 360), shift: Math.max(...C.map(Math.abs)), wish, pieces: parts.reduce((t, x) => t + x.sub.length - 1, 0), walk: tight * ds });
}
const reach = l => l.reduce((t, p) => t + p.o.V.length, 0);
for (const c of CLASSES.filter(again)) for (const l of chains.filter(l => l[0].o.c === c).sort((a, b) => reach(b) - reach(a) || a[0].o.id - b[0].o.id)) planChain(l);

const say = s => console.log('[widen-roads-to-hd] ' + s);
say(`chains ${stat.chains}, wanting more width ${stat.wanted} (${stat.kmWanted.toFixed(1)} km); widened ${stat.done} (${stat.km.toFixed(1)} km, mean +${(stat.gain / Math.max(.001, stat.km)).toFixed(1)} m, longest shift ${Math.max(0, ...plans.map(p => p.shift)).toFixed(1)} m, ${plans.reduce((t, p) => t + p.pieces, 0)} extra pieces)`);
const by = {}; for (const s of skipped) { const b = by[s.why] ||= { n: 0, km: 0 }; b.n++; b.km += s.km; }
for (const [w, b] of Object.entries(by)) say(`skipped ${b.n} (${b.km.toFixed(1)} km): ${w}`);
for (const c of [0, 1, 2, 3]) { const P = plans.filter(p => p.c === c); if (P.length) say(`class ${c}: ${P.length} chains, ${P.reduce((t, p) => t + p.km, 0).toFixed(1)} km, mean +${(P.reduce((t, p) => t + p.got * p.km, 0) / P.reduce((t, p) => t + p.km, 0)).toFixed(1)} m`); }
if (argv.includes('--list')) for (const p of [...plans].sort((a, b) => b.got * b.km - a.got * a.km)) console.log(`c${p.c} ${p.at} h${p.h} ${p.km.toFixed(2)} km ${p.w0.toFixed(1)} -> ${p.w.toFixed(1)} m (survey ${(p.w0 + p.wish).toFixed(1)}), shift ${p.shift.toFixed(1)}, narrow pavement ${p.walk.toFixed(0)} m`);
if (argv.includes('--skipped')) for (const s of skipped.sort((a, b) => b.km * (b.need - b.w) - a.km * (a.need - a.w))) console.log(`skip c${s.c} ${s.at} ${s.km.toFixed(2)} km ${s.w.toFixed(1)} of ${s.need} m: ${s.why}`);
if (argv.includes('--profile')) for (const p of plans) { console.log('chain', p.at, p.w0); p.st.forEach((q, k) => { if (k % 8 === 0) console.log(LL(q.x, q.z).join(), 's' + q.s.toFixed(0), 'w0 ' + q.w0.toFixed(1), 'need ' + q.need?.toFixed(1), 'mid ' + q.mid?.toFixed(1), 'L ' + q.L.toFixed(1), 'R ' + q.R.toFixed(1), 'W ' + p.W[k].toFixed(1), 'C ' + p.C[k].toFixed(1), q.pin ? 'pin' : '', q.L2 ? 'narrow' : ''); }); }
if (CHECK) { if (plans.length) { console.error('[widen-roads-to-hd] not applied'); process.exit(1); } process.exit(0); }
if (DRY || !plans.length) process.exit(0);

// points that must not move, then the shifted points and the new pieces
for (const [k] of moves) if ((verts.get(k) || []).some(o => !o.ground || o.V.some(p => pk(...p) === k && (pinned(...p) || blocked(...p))))) moves.delete(k);
const shift = ([x, z]) => { const m = moves.get(pk(x, z)); return m ? [x + m.dx, z + m.dz] : [x, z]; };
const dirty = new Set(), wide = new Set();
let bent = 0; const swept = [];
for (const o of roads) {
  if (o.sub) {
    // an own vertex takes the shared move of its point, so a crossing street that moved too still meets it
    const keys = new Map(o.V.map(p => [pk(...p), shift(p)]));
    const own = plans.find(p => p.list.some(q => q.o === o));
    const orig = new Map(own.V.map((p, i) => { const v = own.value(own.C, own.S[i]); return [pk(p[0] + own.N[i][0] * v, p[1] + own.N[i][1] * v), pk(...p)]; }));
    for (const x of o.sub) x.Q = x.Q.map(p => { const k = orig.get(pk(...p)); return k != null && keys.has(k) ? keys.get(k) : p; });
    let main = 0; o.sub.forEach((x, i) => { if (x.len > o.sub[main].len) main = i; });
    for (const [c, r] of o.at) {
      dirty.add(c);
      r.w = o.sub[main].w; r.pts = o.sub[main].Q.flat();
      o.sub.forEach((x, i) => { if (i !== main) { const q = { c: r.c, w: x.w, flags: r.flags, pts: x.Q.flat() }; c.dec.roads.push(q); wide.add(q); } });
      wide.add(r);
    }
  } else if (o.V.some(p => moves.has(pk(...p)))) {
    bent++;
    // a side street turning with its moved end must not sweep into a house: then only its last metres bend
    let Q = o.V.map(shift); const was = cost(o.V, o.w);
    if (o.c <= 5 && cost(Q, o.w) > was) {
      for (const d of [20, 12, 7]) {
        const T = [];
        o.V.forEach((p, i) => {
          if (i) { const a = o.V[i - 1], L = H(p[0] - a[0], p[1] - a[1]), ma = moves.has(pk(...a)), mp = moves.has(pk(...p)); if (L > d + 3 && ma !== mp) { const t = ma ? d / L : 1 - d / L; T.push([a[0] + (p[0] - a[0]) * t, a[1] + (p[1] - a[1]) * t]); } }
          T.push(shift(p));
        });
        Q = T; if (cost(Q, o.w) <= was) break;
      }
      if (cost(Q, o.w) > was) swept.push([LL(...o.V[0]).join(), o.w, cost(Q, o.w) - was]);
    }
    for (const [c, r] of o.at) { dirty.add(c); r.pts = Q.flat(); }
  }
}
say(`joining roads whose shared points moved along: ${bent} (${swept.length} of them lie a little further over a building); chunks ${dirty.size}`);
if (argv.includes('--skipped')) for (const s of swept.sort((a, b) => b[2] - a[2]).slice(0, 40)) console.log('swept', ...s);

// the final carriageways
const fin = new Map();
for (const c of chunks) for (const r of c.dec.roads) {
  if (r.c > 4 || r.flags & (RFLAG_BRIDGE | 128 | 0x60)) continue;
  for (let i = 0; i + 3 < r.pts.length; i += 2) {
    const ax = r.pts[i], az = r.pts[i + 1], bx = r.pts[i + 2], bz = r.pts[i + 3], L = H(bx - ax, bz - az), hw = r.w / 2; if (L < .05) continue;
    const s = { ax, az, L, ux: (bx - ax) / L, uz: (bz - az) / L, hw, c: r.c, ow: !!(r.flags & RFLAG_ONEWAY), w: r.w, now: wide.has(r) };
    for (let x = Math.floor((Math.min(ax, bx) - hw - 1) / G); x <= Math.floor((Math.max(ax, bx) + hw + 1) / G); x++) for (let z = Math.floor((Math.min(az, bz) - hw - 1) / G); z <= Math.floor((Math.max(az, bz) + hw + 1) / G); z++) put(fin, gk(x, z), s);
  }
}

// manifest.mapRoads (traffic graph, minimap) follows the drawn line, as in realign-roads-to-hd: a junction takes the move
// of the nearest point within 4 m, other vertices that of the nearest stretch running the same way within 6 m
{
  const dg = new Map();
  for (const p of plans) p.st.forEach((q, k) => { const v = p.C[k]; put(dg, gk(Math.floor(q.x / G), Math.floor(q.z / G)), [q.x, q.z, q.nx * v, q.nz * v, q.ux, q.uz]); });
  const nearMove = (x, z, r, ux, uz) => {
    let best = null, bd = r;
    for (let gx = Math.floor((x - r) / G); gx <= Math.floor((x + r) / G); gx++) for (let gz = Math.floor((z - r) / G); gz <= Math.floor((z + r) / G); gz++)
      for (const q of dg.get(gk(gx, gz)) || []) { if (ux != null && Math.abs(q[4] * ux + q[5] * uz) < .8) continue; const d = H(q[0] - x, q[1] - z); if (d < bd) { bd = d; best = q; } }
    return best;
  };
  const cnt = new Map(), vk = (x, z) => x * 1048576 + z; let mv = 0;
  for (const r of manifest.mapRoads) for (let k = 2; k + 1 < r.length; k += 2) cnt.set(vk(r[k], r[k + 1]), (cnt.get(vk(r[k], r[k + 1])) || 0) + 1);
  const old = manifest.mapRoads;
  manifest.mapRoads = old.map(r => {
    const m = r.slice();
    for (let k = 2; k + 1 < r.length; k += 2) {
      const x = r[k], z = r[k + 1]; if (pinned(x, z)) continue;
      const end = k === 2 || k + 2 >= r.length;
      let q;
      if (end || cnt.get(vk(x, z)) > 1) q = nearMove(x, z, 4);
      else { const a = Math.max(2, k - 2), b = Math.min(r.length - 2, k + 2), L = H(r[b] - r[a], r[b + 1] - r[a + 1]) || 1; q = nearMove(x, z, 6, (r[b] - r[a]) / L, (r[b + 1] - r[a + 1]) / L); }
      if (!q || H(q[2], q[3]) < .5) continue;
      m[k] = Math.round(x + q[2]); m[k + 1] = Math.round(z + q[3]);
      if (m[k] !== x || m[k + 1] !== z) mv++;
    }
    return m;
  });
  // The traffic graph joins lines whose vertices fall in the same 4 m cell and points within 7 m (road-graph.js). A move that
  // joins or parts lines would renumber every edge of the country, so such a vertex goes back, with those it stood with.
  {
    const cell = (x, z) => gk(Math.round(x / 4), Math.round(z / 4)), M = manifest.mapRoads;
    const touch = rows => { const t = new Map(); rows.forEach((r, i) => { if (r[0] <= 4 && r.length >= 6) for (let k = 2; k + 1 < r.length; k += 2) { const c = cell(r[k], r[k + 1]); let s = t.get(c); if (!s) t.set(c, s = new Set()); s.add(i); } }); return t; };
    const T0 = touch(old), node = (r, k, t) => k === 2 || k + 2 >= r.length || t.get(cell(r[k], r[k + 1]))?.size > 1;
    // graph points in 8 m cells, each with the points within 7 m of it
    const mates = (rows, t, i, k, near) => { const r = rows[i], x = r[k], z = r[k + 1], a = []; for (let g = -1; g <= 1; g++) for (let h = -1; h <= 1; h++) for (const [j, l] of near.get(gk(Math.floor(x / 8) + g, Math.floor(z / 8) + h)) || []) if (H(rows[j][l] - x, rows[j][l + 1] - z) < 7) a.push(j * 4096 + l); return a.sort((p, q) => p - q).join(); };
    const nodes = (rows, t) => { const n = new Map(); rows.forEach((r, i) => { if (r[0] <= 4 && r.length >= 6) for (let k = 2; k + 1 < r.length; k += 2) if (node(r, k, t)) put(n, gk(Math.floor(r[k] / 8), Math.floor(r[k + 1] / 8)), [i, k]); }); return n; };
    const N0 = nodes(old, T0); let back = 0;
    for (let pass = 0; pass < 40; pass++) {
      const T1 = touch(M), N1 = nodes(M, T1), moved = [], bad = new Set(), badAt = [];
      M.forEach((r, i) => { for (let k = 2; k + 1 < r.length; k += 2) if (r[k] !== old[i][k] || r[k + 1] !== old[i][k + 1]) moved.push([i, k]); });
      const look = new Set();
      for (const [i, k] of moved) for (const [rows, N] of [[old, N0], [M, N1]]) for (let g = -1; g <= 1; g++) for (let h = -1; h <= 1; h++)
        for (const [j, l] of N.get(gk(Math.floor(rows[i][k] / 8) + g, Math.floor(rows[i][k + 1] / 8) + h)) || []) look.add(j * 4096 + l);
      for (const [i, k] of moved) look.add(i * 4096 + k);
      for (const q of look) {
        const i = Math.floor(q / 4096), k = q % 4096, n0 = node(old[i], k, T0), n1 = node(M[i], k, T1);
        if (n0 !== n1 || n0 && mates(old, T0, i, k, N0) !== mates(M, T1, i, k, N1)) badAt.push([old[i][k], old[i][k + 1]], [M[i][k], M[i][k + 1]]);
      }
      if (!badAt.length) break;
      const bg = new Map(); for (const p of badAt) put(bg, gk(Math.floor(p[0] / 8), Math.floor(p[1] / 8)), p);
      const hit = (x, z) => { for (let g = -1; g <= 1; g++) for (let h = -1; h <= 1; h++) if ((bg.get(gk(Math.floor(x / 8) + g, Math.floor(z / 8) + h)) || []).some(p => H(p[0] - x, p[1] - z) < 7)) return true; return false; };
      for (const [i, k] of moved) if (hit(old[i][k], old[i][k + 1]) || hit(M[i][k], M[i][k + 1])) bad.add(i * 4096 + k);
      for (const q of bad) { const i = Math.floor(q / 4096), k = q % 4096; M[i][k] = old[i][k]; M[i][k + 1] = old[i][k + 1]; back++; }
      if (!bad.size) { say(`map roads: ${badAt.length / 2} graph points still differ`); break; }
    }
    mv -= back; if (back) say(`map road vertices put back to keep the traffic graph: ${back}`);
  }
  // manifest.mapW holds the drawn width of one-way lines that are much narrower than their class (snap-map-roads owOf):
  // lines on a widened road get its new width, or none where the class width fits again. The rest of the table stays.
  let mw = 0;
  for (const i of Object.keys(manifest.mapW || {})) {
    const r = manifest.mapRoads[i], ws = []; let hit = 0;
    for (let k = 2; k + 3 < r.length; k += 2) {
      const L = H(r[k + 2] - r[k], r[k + 3] - r[k + 1]); if (L < 1) continue;
      const ux = (r[k + 2] - r[k]) / L, uz = (r[k + 3] - r[k + 1]) / L;
      for (let s = 2.5; s < L; s += 5) {
        const x = r[k] + ux * s, z = r[k + 1] + uz * s; let b = null, bd = 3;
        for (const q of fin.get(gk(Math.floor(x / G), Math.floor(z / G))) || []) if (q.ow && Math.abs(q.c - r[0]) <= 1 && Math.abs(q.ux * ux + q.uz * uz) > .9) { const d = sd(x, z, q); if (d < bd) { bd = d; b = q; } }
        if (b) { ws.push(b.w); hit += b.now; }
      }
    }
    if (hit < .5 * ws.length || !hit) continue;
    const w = Math.round(med(ws) * 10) / 10; if (Math.abs(w - manifest.mapW[i]) < .3) continue;
    if (r[1] > w * 1.4) manifest.mapW[i] = w; else delete manifest.mapW[i];
    mw++;
  }
  say(`map road (traffic graph) vertices moved: ${mv}, one-way widths renewed: ${mw}`);
}

// baked props
{
  const WALL = new Set([0, 1, 2, 3, 4, 5, 6, 17, 18, 19]); // roof and wall fittings stay with their building
  const pg = new Map();
  for (const p of plans) for (let k = 0; k + 1 < p.st.length; k++) {
    const q = p.st[k]; if (p.W[k] <= q.w0 + .05 && Math.abs(p.C[k]) < .05) continue;
    put(pg, gk(Math.floor(q.x / G), Math.floor(q.z / G)), [p, k]);
  }
  const onRoad = (x, z, pad) => (fin.get(gk(Math.floor(x / G), Math.floor(z / G))) || []).some(s => sd(x, z, s) < s.hw + pad);
  const dem = new Map();
  const ground = (x, z) => {
    const k = Math.floor(x / 1000) + '_' + Math.floor(z / 1000);
    if (!dem.has(k)) { const rel = `${CHD}height_${k}.bin`; dem.set(k, fs.existsSync(at(rel)) ? decodeTerrainTile(ab(read(rel))) : null); }
    const t = dem.get(k); if (!t) return 0;
    const u = (x - t.x0) / t.cell, v = (z - t.z0) / t.cell, i = Math.min(t.n - 2, Math.floor(u)), j = Math.min(t.n - 2, Math.floor(v)), a = u - i, b = v - j, h = (i, j) => t.heights[j * t.n + i];
    return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
  };
  const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
  const bake = json(CHD + 'bake.json'), gone = {}; let mv = 0, rm = 0;
  const out = bake.filter(row => {
    if (WALL.has(row[0])) return true;
    const x = row[1], z = row[3]; let best = null, bd = 30;
    if (nearPlaced(x, z, 1.4)) return true;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [p, k] of pg.get(gk(Math.floor(x / G) + i, Math.floor(z / G) + j)) || []) {
      const q = p.st[k], d = H(q.x - x, q.z - z); if (d < bd) { bd = d; best = [p, k]; }
    }
    if (!best) return true;
    const [p, k] = best, q = p.st[k], u = (x - q.x) * q.ux + (z - q.z) * q.uz; if (Math.abs(u) > 4) return true;
    const lat = (z - q.z) * q.ux - (x - q.x) * q.uz, s = lat < 0 ? -1 : 1, d = Math.abs(lat), h0 = q.w0 / 2, h1 = p.W[k] / 2 + s * p.C[k];
    if (d < h0 - 1.5 && d < h1 - 1.5 && !onRoad(x, z, 0)) return true;
    const kerb = d > h0 - 1.5 && d < h0 + 2.2, swallowed = d < h1 + .35 && d > h0 - 1.5;
    if (!kerb && !swallowed || kerb && Math.abs(h1 - h0) < .1) return true;
    const free = (X, Z) => !inBld(X, Z) && !onRoad(X, Z, .3), off = clamp(d - h0, .5, 6);
    for (const o of [off, .6, 1, 1.5, 2, 2.6, 3.4, 4.5, 6]) for (const a of [0, 2, -2, 4, -4]) {
      const X = q.x + q.ux * (u + a) - q.uz * s * (h1 + o), Z = q.z + q.uz * (u + a) + q.ux * s * (h1 + o);
      if (!free(X, Z)) continue;
      row[1] = r1(X); row[3] = r1(Z); row[2] = r2(row[2] + ground(X, Z) - ground(x, z)); mv++; return true;
    }
    if (!onRoad(x, z, .1)) return true;
    gone[row[0]] = (gone[row[0]] || 0) + 1; rm++; return false;
  });
  const size = manifest.chunkSize || 500, key = r => [Math.floor(r[1] / size), Math.floor(r[3] / size)];
  out.sort((a, b) => { const [ax, az] = key(a), [bx, bz] = key(b); return ax - bx || az - bz || a[0] - b[0] || a[1] - b[1] || a[3] - b[3] || a[2] - b[2] || a[4] - b[4]; });
  const bare = r => typeof r[r.length - 1] == 'string' ? r.slice(0, -1) : r, T = new Map();
  for (const r of out) put(T, Math.floor(r[1] / 1e3) + '_' + Math.floor(r[3] / 1e3), bare(r));
  write(CHD + 'bake.json', JSON.stringify(out));
  for (const [k, rows] of T) { const rel = `${CHD}bake_${k}.json`, txt = JSON.stringify(rows); if (!fs.existsSync(at(rel)) || read(rel).toString() !== txt) write(rel, txt); }
  // no tile loses its last prop in practice; a tile without rows is written empty so --out copies stay complete
  for (const f of fs.readdirSync(path.join(ROOT, CHD))) { const m = /^bake_(-?\d+_-?\d+)\.json$/.exec(f); if (m && !T.has(m[1])) write(CHD + f, '[]'); }
  const tiles = JSON.stringify([...T.keys()].sort()); if (read(CHD + 'bake-tiles.json').toString() !== tiles) write(CHD + 'bake-tiles.json', tiles);
  say(`baked props moved with the kerb ${mv}, removed for want of pavement ${rm} ${JSON.stringify(gone)}, of ${bake.length}`);
}

// chunk files and what is signed with them
const ARCH = 'public/data/arch-map/index.json', arch = json(ARCH);
for (const ch of dirty) {
  const raw = Buffer.from(encodeChunk(ch.dec.tx, ch.dec.tz, ch.dec.buildings, ch.dec.roads));
  write(CHD + ch.f, raw);
  const dg = createHash('sha256').update(raw).digest(), inst = `public/data/arch-inst/${ch.dec.tx}_${ch.dec.tz}.bin`;
  if (fs.existsSync(at(inst))) { const ib = Buffer.from(read(inst)); dg.copy(ib, 16, 0, 32); write(inst, ib); }
  if (arch.chunks[ch.f]) arch.chunks[ch.f].chunkSha256 = dg.toString('hex');
  manifest.chunks[ch.ck] = { ...manifest.chunks[ch.ck], bytes: raw.byteLength };
}
write(ARCH, JSON.stringify(arch));
write(CHD + 'manifest.json', JSON.stringify(manifest));
for (const p of plans) {
  // the new line: the old trace moved with the road
  for (const t of p.trace) for (let i = 0; i < t.length; i += 2) { let b = null, bd = 1e9; p.st.forEach((q, k) => { const d = H(q.x - t[i], q.z - t[i + 1]); if (d < bd) { bd = d; b = k; } }); const q = p.st[b]; t[i] = Math.round(q.x + q.nx * p.C[b]); t[i + 1] = Math.round(q.z + q.nz * p.C[b]); }
  ledger.widened.push(...p.trace);
}
if (!near) for (const c of CLASSES) if (!ledger.done.includes(`c${c} ${SCOPE}`)) ledger.done.push(`c${c} ${SCOPE}`);
ledger.left.push(...skipped.flatMap(s => s.trace));
write(LEDGER, JSON.stringify(ledger).replaceAll('],[', '],\n[') + '\n');
