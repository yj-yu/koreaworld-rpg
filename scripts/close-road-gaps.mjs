#!/usr/bin/env node
/**
 * close-road-gaps.mjs, join carriageway ends that stop just short of another carriageway (data step on chunk roads).
 *
 * Problem: OSM ways, chunk clipping and older road clean-ups left ground carriageway ends (class <= 4) a few metres away from
 *   the road they lead into: a side street stops on the main road's sidewalk, one carriageway of a divided road ends beside
 *   the other. In the game this reads as a road that is not connected (user report 2026-12-12).
 * Rule, per ground (not bridge) carriageway end that touches no other road ribbon (centre distance > other half width + 0.3):
 *   1. Target: another ground carriageway (class <= 4) whose ribbon edge is at most MAXG m away.
 *   2. Join point: the closest point on the target centreline (sampled every 0.5 m, within REACH m) that lies ahead of the end,
 *      within MAXANG of the end's direction (so a divided road merges at an angle instead of a right-angle stub).
 *   3. The new piece must stay BLD_PAD m clear of every chunk building, off hero landmark exclusions and campus zones,
 *      and must not cross water (cover 3) or a step in the ground (over .3 m within half a metre).
 *   4. The join point is appended to (or put before) the road's points in every chunk that holds that end.
 * Writes: chunk files, arch-inst SHA headers, arch-map chunkSha256, manifest bytes. Idempotent (a joined end touches the target).
 * Afterwards: node scripts/build-playgrounds.mjs, node scripts/grade-road-terrain.mjs, node scripts/audit-conflicts.mjs.
 * Ends where the real map shows a junction (data/roads/road-end-links.json) are joined first. The classes 0 to 5 count, a pavement
 *   at the end does not count as a road, and a slanted street may meet the target at any angle ahead. The join point is the one
 *   nearest to the real junction, or the point straight ahead when that way is free. Real dead ends and alleys that open only
 *   on a pavement are not in the file and stay as they are.
 *   Renew the file: node scripts/close-road-gaps.mjs --ends=/tmp/ends.json, then python3 scripts/fetch-overture-road-end-links.py /tmp/ends.json
 * Usage: node scripts/close-road-gaps.mjs [--check] [--dry-run] [--list] [--ends=FILE]
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import './lib/world-static.mjs';
import { encodeChunk, decodeChunk, decodeTerrainTile, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { SEOUL_HERO_LANDMARKS, inHeroLandmarkExclusion } from '../src/districts.js';
import { heroConflictExclusions } from './lib/conflict-geometry.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const CH = path.join(ROOT, 'public/chunks'), MAN = path.join(CH, 'manifest.json');
const INST_DIR = path.join(ROOT, 'public/data/arch-inst'), ARCH_MAP = path.join(ROOT, 'public/data/arch-map/index.json');
const CHECK = process.argv.includes('--check'), DRY = CHECK || process.argv.includes('--dry-run');
const MAXG = 12, REACH = 25, MAXANG = 40, BLD_PAD = .8, OFF = 8;
// Streets another script has laid by hand: Mangwon market floor, Donhwamun-ro 11-gil, Seoul station approach. [x, z] of the end, 3 m around.
const LAID = [[-6363.3, 1062.6], [928.3, -670.8], [-516.5, 1334]];
const manifest = JSON.parse(fs.readFileSync(MAN, 'utf8')), O = manifest.origin;
const toLL = (x, z) => [+(O.lat - z / O.kz).toFixed(6), +(O.lon + x / O.kx).toFixed(6)];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);

const chunks = new Map(), roads = [], blds = [];
for (const ck of Object.keys(manifest.chunks)) {
  const f = `c_${ck.replace(',', '_')}.bin`, p = path.join(CH, f);
  if (!fs.existsSync(p)) continue;
  const dec = decodeChunk(ab(fs.readFileSync(p)));
  chunks.set(ck, { f, dec, dirty: false });
  dec.roads.forEach((r, ri) => { if (r.pts.length >= 4) roads.push({ ck, ri, r, c: r.c, w: r.w, br: !!(r.flags & RFLAG_BRIDGE), P: r.pts, sig: r.c + ':' + r.w + ':' + Array.from(r.pts, v => Math.round(v * 2)).join(',') }); });
  for (const b of dec.buildings) if (b.pts.length >= 6) blds.push(b.pts);
}
const grid = (pad, items, bb) => {
  const G = new Map();
  items.forEach((it, k) => { const [x0, z0, x1, z1] = bb(it); for (let i = Math.floor((x0 - pad) / 25); i <= Math.floor((x1 + pad) / 25); i++) for (let j = Math.floor((z0 - pad) / 25); j <= Math.floor((z1 + pad) / 25); j++) { const q = i * 100003 + j; (G.get(q) || G.set(q, []).get(q)).push(k); } });
  return (x, z) => G.get(Math.floor(x / 25) * 100003 + Math.floor(z / 25)) || [];
};
const bbP = P => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } return [x0, z0, x1, z1]; };
// road segments indexed per 25 m cell
const segs = [];
roads.forEach((r, k) => { for (let i = 2; i < r.P.length; i += 2) segs.push([k, i]); });
const segAt = grid(MAXG + REACH, segs, ([k, i]) => { const P = roads[k].P, h = roads[k].w / 2; return [Math.min(P[i - 2], P[i]) - h, Math.min(P[i - 1], P[i + 1]) - h, Math.max(P[i - 2], P[i]) + h, Math.max(P[i - 1], P[i + 1]) + h]; });
const bldAt = grid(BLD_PAD, blds, bbP);
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const nearBld = (x, z, pad) => bldAt(x, z).some(k => { const P = blds[k]; if (pip(x, z, P)) return true; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (segD(x, z, P[j], P[j + 1], P[i], P[i + 1]) < pad) return true; return false; });
const heroEx = heroConflictExclusions(O, SEOUL_HERO_LANDMARKS), zonePolys = (manifest.zones || []).filter(z => z.poly?.length >= 6).map(z => z.poly);
const blocked = (x, z) => heroEx.some(e => inHeroLandmarkExclusion(e, x, z, 4)) || zonePolys.some(P => pip(x, z, P));
const tiles = new Map(), water = (x, z) => {
  const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), k = tx + ',' + tz;
  if (!tiles.has(k)) { const p = path.join(CH, `height_${tx}_${tz}.bin`); tiles.set(k, fs.existsSync(p) ? decodeTerrainTile(ab(fs.readFileSync(p))) : null); }
  const t = tiles.get(k); if (!t) return false;
  const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell);
  return t.cover[j * t.n + i] === 3;
};

// ground height between the four points around a place
const groundAt = (x, z) => {
  water(x, z);
  const t = tiles.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); if (!t) return 0;
  const u = (x - t.x0) / t.cell, v = (z - t.z0) / t.cell, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = (i, j) => t.heights[j * t.n + i];
  return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
};
// real junctions for loose ends: [end x, end z, junction x, junction z] in world metres
const LINKS = path.join(ROOT, 'data/roads/road-end-links.json'), links = new Map(), endsOut = process.argv.find(a => a.startsWith('--ends='))?.slice(7), loose = [];
if (!endsOut && fs.existsSync(LINKS)) for (const [x, z, jx, jz] of JSON.parse(fs.readFileSync(LINKS, 'utf8')).links) links.set(Math.round(x * 10) + ',' + Math.round(z * 10), [jx, jz]);
const joins = new Map(), stat = { real: 0, realLeft: 0, ends: 0, gaps: 0, joined: 0, angle: 0, bld: 0, zone: 0, water: 0, steep: 0 };
const ekey = (x, z) => Math.round(x * 10) + ',' + Math.round(z * 10);
const wayBlocked = (ex, ez, p, pad) => {
  let last = groundAt(ex, ez);
  for (let s = .5; s < p.d; s += .5) {
    const x = ex + (p.x - ex) * s / p.d, z = ez + (p.z - ez) * s / p.d;
    if (nearBld(x, z, pad)) return 'bld';
    if (blocked(x, z)) return 'zone';
    if (water(x, z)) return 'water';
    const h = groundAt(x, z); if (Math.abs(h - last) > .3) return 'steep'; last = h;
  }
  return null;
};
// An end no other carriageway touches: distance to the nearest carriageway edge, or -1. Pavements do not count.
const looseGap = (r, k, ex, ez) => {
  let best = Infinity;
  for (const s of segAt(ex, ez)) {
    const [j, i] = segs[s], o = roads[j];
    if (j === k || o.c > 5 || o.sig === r.sig) continue;
    const d = segD(ex, ez, o.P[i - 2], o.P[i - 1], o.P[i], o.P[i + 1]) - o.w / 2;
    if (d <= .05) return -1;
    if (!o.br) best = Math.min(best, d);
  }
  return best <= MAXG ? best : -1;
};
// The place on a carriageway where a real junction belongs.
const realJoin = (r, k, ex, ez, tx, tz, [jx, jz]) => {
  const found = [];
  for (const s of segAt(ex, ez)) {
    const [j, i] = segs[s], o = roads[j];
    if (j === k || o.br || o.c > (r.c <= 3 ? 3 : 5) || o.w < r.w * .5 && r.c <= 3 || o.sig === r.sig) continue; // a main road never opens on a lane
    const ax = o.P[i - 2], az = o.P[i - 1], bx = o.P[i], bz = o.P[i + 1], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / .5));
    for (let q = 0; q <= m; q++) {
      const x = ax + (bx - ax) * q / m, z = az + (bz - az) * q / m, d = Math.hypot(x - ex, z - ez), f = ((x - ex) * tx + (z - ez) * tz) / d;
      const off = Math.hypot(x - jx, z - jz);
      if (d < .5 || d > REACH || f < .5 || off > OFF) continue;
      // near the real junction, and as straight on as possible
      found.push({ x, z, d, o, v: off + d * .3 + (1 - f) * 12 });
    }
  }
  found.sort((a, b) => a.v - b.v);
  let bad = 'angle';
  for (let i = 0; i < found.length; i += 4) { const why = wayBlocked(ex, ez, found[i], r.w / 2 + .1); if (!why) return { pick: found[i] }; if (!i) bad = why; }
  return { bad };
};
roads.forEach((r, k) => {
  if (r.br || r.c > 5) return;
  for (const e of [0, 1]) {
    const n = r.P.length, ex = r.P[e ? n - 2 : 0], ez = r.P[e ? n - 1 : 1], qx = r.P[e ? n - 4 : 2], qz = r.P[e ? n - 3 : 3];
    const key = ekey(ex, ez) + ':' + r.c + ':' + r.w;
    if (joins.has(key)) continue;
    if (LAID.some(([x, z]) => Math.hypot(x - ex, z - ez) < 3)) continue;
    if (endsOut || links.has(ekey(ex, ez))) {
      const gap = looseGap(r, k, ex, ez), l = Math.hypot(ex - qx, ez - qz) || 1;
      if (gap >= 0 && endsOut) loose.push([ex, ez, (ex - qx) / l, (ez - qz) / l, gap, r.c, r.w].map(v => +v.toFixed(3)));
      if (gap >= 0 && !endsOut) {
        const { pick, bad } = realJoin(r, k, ex, ez, (ex - qx) / l, (ez - qz) / l, links.get(ekey(ex, ez)));
        if (pick) { stat.real++; joins.set(key, { e, ex, ez, x: Math.round(pick.x * 10) / 10, z: Math.round(pick.z * 10) / 10, c: r.c, w: r.w, d: pick.d, ll: toLL(ex, ez), real: true }); }
        else { stat.realLeft++; if (process.argv.includes('--list')) console.log('left', bad, toLL(ex, ez).join(',')); }
        continue;
      }
    }
    if (r.c > 4) continue;
    stat.ends++;
    let best = Infinity, touch = false;
    for (const s of segAt(ex, ez)) {
      const [j, i] = segs[s], o = roads[j];
      if (o.sig === r.sig) continue; // the same piece of road in a neighbour chunk
      if (j === k || o.br) { if (j === k || segD(ex, ez, o.P[i - 2], o.P[i - 1], o.P[i], o.P[i + 1]) > o.w / 2 + .3) continue; }
      const d = segD(ex, ez, o.P[i - 2], o.P[i - 1], o.P[i], o.P[i + 1]) - o.w / 2;
      if (d <= .3) { touch = true; break; }
      if (o.c <= 4 && !o.br) best = Math.min(best, d);
    }
    if (touch || best > MAXG || best <= r.w / 2 - .2) continue;
    stat.gaps++;
    const L = Math.hypot(ex - qx, ez - qz) || 1, tx = (ex - qx) / L, tz = (ez - qz) / L, cosMax = Math.cos(MAXANG * Math.PI / 180);
    let pick = null;
    for (const s of segAt(ex, ez)) {
      const [j, i] = segs[s], o = roads[j];
      if (j === k || o.br || o.c > 4 || o.sig === r.sig) continue;
      const ax = o.P[i - 2], az = o.P[i - 1], bx = o.P[i], bz = o.P[i + 1], sl = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(sl / .5));
      for (let q = 0; q <= m; q++) {
        const px = ax + (bx - ax) * q / m, pz = az + (bz - az) * q / m, d = Math.hypot(px - ex, pz - ez);
        if (d < .5 || d > REACH || ((px - ex) * tx + (pz - ez) * tz) / d < cosMax) continue;
        if (!pick || d < pick.d) pick = { x: px, z: pz, d, o };
      }
    }
    if (!pick) { stat.angle++; continue; }
    const bad = wayBlocked(ex, ez, pick, r.w / 2 + BLD_PAD);
    if (bad) { stat[bad]++; continue; }
    joins.set(key, { e, ex, ez, x: Math.round(pick.x * 10) / 10, z: Math.round(pick.z * 10) / 10, c: r.c, w: r.w, d: pick.d, ll: toLL(ex, ez) });
  }
});
if (endsOut) { fs.writeFileSync(endsOut, JSON.stringify({ origin: O, ends: loose })); console.log(`[close-road-gaps] ${loose.length} loose ends written`); process.exit(0); }
// apply to every chunk copy of the road that ends there
for (const r of roads) {
  if (r.br || r.c > 5) continue;
  for (const e of [0, 1]) {
    const n = r.P.length, ex = r.P[e ? n - 2 : 0], ez = r.P[e ? n - 1 : 1], J = joins.get(ekey(ex, ez) + ':' + r.c + ':' + r.w);
    if (!J) continue;
    const P = Array.from(r.r.pts);
    r.r.pts = e ? [...P, J.x, J.z] : [J.x, J.z, ...P];
    chunks.get(r.ck).dirty = true; stat.joined++;
  }
}
const dirty = [...chunks.values()].filter(c => c.dirty);
console.log(`[close-road-gaps] ${stat.ends} carriageway ends, ${stat.gaps} stop short, ${joins.size} joined, ${stat.real} of them at a junction of the real map (${stat.joined} chunk copies, ${dirty.length} chunks); left: ${stat.angle} no target ahead, ${stat.bld} buildings, ${stat.zone} hero/campus, ${stat.water} water, ${stat.steep} steps in the ground, ${stat.realLeft} real junctions`);
if (process.argv.includes('--list')) for (const J of [...joins.values()]) console.log(JSON.stringify(J));
if (CHECK) { if (joins.size) { console.error('[close-road-gaps] --check: gaps left, run node scripts/close-road-gaps.mjs'); process.exit(1); } console.log('[close-road-gaps] --check: clean'); process.exit(0); }
if (DRY || !dirty.length) process.exit(0);
const archMap = JSON.parse(fs.readFileSync(ARCH_MAP, 'utf8'));
for (const ch of dirty) {
  const raw = Buffer.from(encodeChunk(ch.dec.tx, ch.dec.tz, ch.dec.buildings, ch.dec.roads));
  fs.writeFileSync(path.join(CH, ch.f), raw);
  const dg = createHash('sha256').update(raw).digest();
  const inst = path.join(INST_DIR, `${ch.dec.tx}_${ch.dec.tz}.bin`);
  if (fs.existsSync(inst)) { const ib = fs.readFileSync(inst); dg.copy(ib, 16, 0, 32); fs.writeFileSync(inst, ib); }
  if (archMap.chunks[ch.f]) archMap.chunks[ch.f].chunkSha256 = dg.toString('hex');
  const ck = ch.dec.tx + ',' + ch.dec.tz;
  manifest.chunks[ck] = { ...manifest.chunks[ck], bytes: raw.byteLength };
}
fs.writeFileSync(ARCH_MAP, JSON.stringify(archMap));
fs.writeFileSync(MAN, JSON.stringify(manifest));
