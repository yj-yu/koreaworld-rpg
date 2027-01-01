#!/usr/bin/env node
/**
 * realign-roads-to-hd.mjs: move drawn carriageways (chunk roads, class 0 to 3, ground) onto the surveyed lanes of the
 * NGII HD road map (public/data/hd, KOGL Type 1, survey grade).
 *
 * Problem (2026-12-18): 14.6% of surveyed lane links near 8 city spots have their centre outside the drawn carriageway
 *   (scripts/audit-hd-offset.mjs). No constant per-chunk shift, so not a datum error: single OSM lines drawn 1 to 5 m
 *   off (Seoul National Univ. Stn edge 14772 about 5 m, Yeouido 22330 about 3 m). Traffic then had to choose between the
 *   drawn road and the survey, and cars sat on lane lines.
 * Rule:
 *   1. Every surveyed lane link (A2, both directions) is claimed by the nearest parallel ground chunk road (|cos| > .94,
 *      lateral distance to its ribbon < 6 m). One-way roads claim only links running in point order.
 *   2. Every 5 m along a road, the claimed links within 6 m along give the surveyed carriageway [min - 1.6, max + 1.6].
 *      Shift = the smallest move that puts it inside the drawn width (centre it if wider). Needs 2 links in the window.
 *   3. Shift is smoothed (median of 5, then mean of 3), kept only where |shift| >= .6 m and at most 4 m, faded to 0 over
 *      30 m where survey cover ends, slope at most .12 m per m. Long segments are split every 10 m.
 *   4. A vertex shared by several roads (junction, chunk cut) moves by the mean of the defined moves there, so pieces
 *      stay joined; a road without survey cover that shares the point moves its end with it.
 *   5. A road is kept only if its moved ribbon has no more building samples inside it than before, and it stays off
 *      hero landmark exclusions and campus zones.
 * Writes chunk files, arch-inst SHA headers, arch-map chunkSha256, manifest bytes.
 * Afterwards (same order as realign-alley-centerlines): setback-road-buildings passes, close-road-gaps, grade and levee
 *   steps, build-playgrounds, build-deck-ends, build-pier-veto, bake-alley-parking, snap-map-roads (+ --ow-only),
 *   build-speed-limits, build-bus-lane-roads, build-side-roads, build-turn-links, build-road-paint, audits.
 * Usage: node scripts/realign-roads-to-hd.mjs [--dry-run] [--near=lat,lon,r] [--list]
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import './lib/world-static.mjs';
import { encodeChunk, decodeChunk, RFLAG_BRIDGE, RFLAG_ONEWAY } from '../src/chunk-format.js';
import { SEOUL_HERO_LANDMARKS, inHeroLandmarkExclusion } from '../src/districts.js';
import { heroConflictExclusions } from './lib/conflict-geometry.mjs';
import { pinTest } from './lib/road-pins.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const CH = path.join(ROOT, 'public/chunks'), MAN = path.join(CH, 'manifest.json'), HD = path.join(ROOT, 'public/data/hd');
const INST_DIR = path.join(ROOT, 'public/data/arch-inst'), ARCH_MAP = path.join(ROOT, 'public/data/arch-map/index.json');
const argv = process.argv.slice(2), DRY = argv.includes('--dry-run');
const NEAR = argv.find(a => a.startsWith('--near='))?.slice(7).split(',').map(Number);
const STEP = 5, WIN = 6, REACH = 6, HALF = 1.6, MINS = .6, MAXS = 4, FADE = 30, SLOPE = .12, SEG = 10;
const manifest = JSON.parse(fs.readFileSync(MAN, 'utf8')), O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const H = Math.hypot, G = 20, gk = (i, j) => i * 100003 + j;
const put = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(v); };
let near = null;
if (NEAR) near = [(NEAR[1] - O.lon) * O.kx, -(NEAR[0] - O.lat) * O.kz, NEAR[2] || 500];
const inNear = (x, z, pad = 0) => !near || Math.abs(x - near[0]) < near[2] + pad && Math.abs(z - near[1]) < near[2] + pad;

// chunks
const chunks = [];
for (const ck of Object.keys(manifest.chunks)) {
  const f = `c_${ck.replace(',', '_')}.bin`, p = path.join(CH, f);
  if (fs.existsSync(p)) chunks.push({ ck, f, dec: decodeChunk(ab(fs.readFileSync(p))) });
}
// roads: ground class 0..3 roads are candidates, every road shares points
const roads = [];
for (const c of chunks) for (const r of c.dec.roads) {
  const P = Array.from(r.pts), V = [];
  for (let i = 0; i < P.length; i += 2) V.push([P[i], P[i + 1]]);
  roads.push({ c, r, V, cand: r.c <= 3 && !(r.flags & RFLAG_BRIDGE) && r.w >= 5 && V.length >= 2, ow: !!(r.flags & RFLAG_ONEWAY) });
}
const segs = new Map();
roads.forEach((o, ri) => {
  if (!o.cand) return;
  for (let i = 0; i + 1 < o.V.length; i++) {
    const [ax, az] = o.V[i], [bx, bz] = o.V[i + 1], L = H(bx - ax, bz - az); if (L < .2) continue;
    const s = { ri, ax, az, bx, bz, L, ux: (bx - ax) / L, uz: (bz - az) / L, hw: o.r.w / 2 }, p = s.hw + REACH;
    for (let x = Math.floor((Math.min(ax, bx) - p) / G); x <= Math.floor((Math.max(ax, bx) + p) / G); x++)
      for (let z = Math.floor((Math.min(az, bz) - p) / G); z <= Math.floor((Math.max(az, bz) + p) / G); z++) put(segs, gk(x, z), s);
  }
});
// HD lane links (layer 4 of HDR1 tiles)
const idx = JSON.parse(fs.readFileSync(path.join(HD, 'index.json'), 'utf8'));
const widths = [4, 3, 5, 5, 6, 6];
const claims = new Map(); // ri -> [s along road chain unknown] : store [x, z, ux, uz]
let nLinks = 0, nClaimed = 0;
for (const id of Object.keys(idx)) {
  const [tx, tz] = id.split('_').map(Number), ox = tx * 2000, oz = tz * 2000;
  if (near && (ox > near[0] + near[2] + 50 || ox + 2000 < near[0] - near[2] - 50 || oz > near[1] + near[2] + 50 || oz + 2000 < near[1] - near[2] - 50)) continue;
  const f = path.join(HD, id + '.bin'); if (!fs.existsSync(f)) continue;
  const b = fs.readFileSync(f), dv = new DataView(ab(b));
  if (dv.getUint32(0) !== 0x48445231) continue;
  let o = 28;
  const counts = widths.map((w, i) => dv.getUint32(4 + 4 * i, true));
  for (let k = 0; k < 4; k++) o += 2 * widths[k] * counts[k];
  for (let i = 0; i < counts[4]; i++, o += 12) {
    const x = ox + dv.getInt16(o, true) / 10, z = oz + dv.getInt16(o + 2, true) / 10, X = ox + dv.getInt16(o + 4, true) / 10, Z = oz + dv.getInt16(o + 6, true) / 10;
    const L = H(X - x, Z - z); if (L < 2) continue;
    const ux = (X - x) / L, uz = (Z - z) / L;
    // sample long links every 8 m
    const n = Math.max(1, Math.round(L / 8));
    for (let q = 0; q < n; q++) {
      const t = (q + .5) / n, px = x + (X - x) * t, pz = z + (Z - z) * t;
      if (!inNear(px, pz, 30)) continue;
      nLinks++;
      let best = null, bd = REACH;
      for (const s of segs.get(gk(Math.floor(px / G), Math.floor(pz / G))) || []) {
        const dot = s.ux * ux + s.uz * uz;
        if (Math.abs(dot) < .94 || roads[s.ri].ow && dot < 0) continue;
        const u = (px - s.ax) * s.ux + (pz - s.az) * s.uz; if (u < -1 || u > s.L + 1) continue;
        const lat = (px - s.ax) * -s.uz + (pz - s.az) * s.ux, d = Math.max(0, Math.abs(lat) - s.hw);
        if (d < bd || d === 0 && best && Math.abs(lat) < best.al) { bd = d; best = { s, al: Math.abs(lat) }; }
      }
      if (!best) continue;
      nClaimed++;
      put(claims, best.s.ri, [px, pz]);
    }
  }
}
// grid of claimed points per road
const claimGrid = new Map();
for (const [ri, pts] of claims) { const g = new Map(); for (const p of pts) put(g, gk(Math.floor(p[0] / G), Math.floor(p[1] / G)), p); claimGrid.set(ri, g); }

// heroes, campus
const heroEx = heroConflictExclusions(O, SEOUL_HERO_LANDMARKS), zonePolys = (manifest.zones || []).filter(z => z.poly?.length >= 6).map(z => z.poly);
const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const zi = P[i + 1], zj = P[j + 1]; if (zi > z !== zj > z && x < (P[j] - P[i]) * (z - zi) / (zj - zi) + P[i]) c = !c; } return c; };
const blocked = (x, z) => heroEx.some(e => inHeroLandmarkExclusion(e, x, z, 4)) || zonePolys.some(P => pip(x, z, P));
const nearLanding = pinTest(ROOT);
// water cover (height tiles, class 3): a move must not put more of a ground road over a stream or the river
const cover = new Map();
for (const f of fs.readdirSync(CH).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f))) {
  const b = fs.readFileSync(path.join(CH, f)), tx = b.readInt16LE(6), tz = b.readInt16LE(8), cell = b.readUInt16LE(10), n = b.readUInt16LE(12), h = b.readUInt16LE(14);
  cover.set(tx + ',' + tz, { b, n, h, cell, co: 16 + n * n * 2, x0: tx * 1000, z0: tz * 1000 });
}
const isWater = (x, z) => {
  const t = cover.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); if (!t) return false;
  const i = Math.round((x - t.x0) / t.cell) + t.h, j = Math.round((z - t.z0) / t.cell) + t.h;
  return t.b[t.co + j * t.n + i] === 3;
};
const waterHits = V => { let n = 0; for (let i = 0; i + 1 < V.length; i++) { const [ax, az] = V[i], [bx, bz] = V[i + 1], L = H(bx - ax, bz - az); for (let t = 0; t < L; t += 2) if (isWater(ax + (bx - ax) * t / L, az + (bz - az) * t / L)) n++; } return n; };
// points of bridges, decks and every road near a Han bridge landing never move: a ground road meeting one keeps that shared
// point and fades its move to it
const pinned = new Set();
for (const o of roads) if (o.r.flags & (RFLAG_BRIDGE | 128 | 0x60) || o.V.some(([x, z]) => nearLanding(x, z))) for (const [x, z] of o.V) pinned.add(Math.round(x * 10) * 16777216 + Math.round(z * 10));
// buildings
const bgrid = new Map();
for (const c of chunks) for (const b of c.dec.buildings) {
  const P = b.pts; if (P.length < 6 || P.every((v, i) => v === P[i & 1])) continue;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
  const e = { P, x0, z0, x1, z1 };
  for (let x = Math.floor(x0 / G); x <= Math.floor(x1 / G); x++) for (let z = Math.floor(z0 / G); z <= Math.floor(z1 / G); z++) put(bgrid, gk(x, z), e);
}
const inBld = (x, z) => (bgrid.get(gk(Math.floor(x / G), Math.floor(z / G))) || []).some(e => x >= e.x0 && x <= e.x1 && z >= e.z0 && z <= e.z1 && pip(x, z, e.P));
const ribbonHits = (V, hw) => {
  let n = 0;
  for (let i = 0; i + 1 < V.length; i++) {
    const [ax, az] = V[i], [bx, bz] = V[i + 1], L = H(bx - ax, bz - az); if (L < .01) continue;
    const nx = -(bz - az) / L, nz = (bx - ax) / L;
    for (let t = 0; t < L; t += 2) { const x = ax + (bx - ax) * t / L, z = az + (bz - az) * t / L; for (const o of [-hw, -hw / 2, 0, hw / 2, hw]) if (inBld(x + nx * o, z + nz * o)) n++; }
  }
  return n;
};
const med = a => { const b = a.filter(v => v != null).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };

// per road: split, sample shift
const stat = { cand: 0, covered: 0, moved: 0, bld: 0, hero: 0, land: 0, water: 0, maxS: 0, sumS: 0, verts: 0 };
const want = new Map(); // point key -> [sum dx, sum dz, n]
const pk = (x, z) => Math.round(x * 10) * 16777216 + Math.round(z * 10);
const plans = [];
roads.forEach((o, ri) => {
  if (!o.cand || !claimGrid.has(ri)) return;
  if (!o.V.some(([x, z]) => inNear(x, z))) return;
  stat.cand++;
  if (o.V.some(([x, z]) => nearLanding(x, z))) { stat.land++; return; }
  // split long segments
  const V = [o.V[0]];
  for (let i = 1; i < o.V.length; i++) { const [ax, az] = o.V[i - 1], [bx, bz] = o.V[i], n = Math.ceil(H(bx - ax, bz - az) / SEG); for (let q = 1; q <= n; q++) V.push(q === n ? [bx, bz] : [ax + (bx - ax) * q / n, az + (bz - az) * q / n]); }
  // chainage, normals per vertex
  const S = [0]; for (let i = 1; i < V.length; i++) S.push(S[i - 1] + H(V[i][0] - V[i - 1][0], V[i][1] - V[i - 1][1]));
  const N = V.map((_, i) => { const a = V[Math.max(0, i - 1)], b = V[Math.min(V.length - 1, i + 1)], L = H(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; });
  const hw = o.r.w / 2, g = claimGrid.get(ri), tot = S[S.length - 1];
  // shift at sample stations
  const st = [];
  for (let s = 0; s <= tot + .01; s += STEP) {
    let i = 1; while (i < S.length - 1 && S[i] < s) i++;
    const t = (s - S[i - 1]) / ((S[i] - S[i - 1]) || 1), x = V[i - 1][0] + (V[i][0] - V[i - 1][0]) * t, z = V[i - 1][1] + (V[i][1] - V[i - 1][1]) * t;
    const L = H(V[i][0] - V[i - 1][0], V[i][1] - V[i - 1][1]) || 1, ux = (V[i][0] - V[i - 1][0]) / L, uz = (V[i][1] - V[i - 1][1]) / L;
    const lats = [];
    for (let gx = Math.floor((x - WIN - hw - REACH) / G); gx <= Math.floor((x + WIN + hw + REACH) / G); gx++) for (let gz = Math.floor((z - WIN - hw - REACH) / G); gz <= Math.floor((z + WIN + hw + REACH) / G); gz++)
      for (const p of g.get(gk(gx, gz)) || []) { const u = (p[0] - x) * ux + (p[1] - z) * uz; if (Math.abs(u) > WIN) continue; lats.push((p[0] - x) * -uz + (p[1] - z) * ux); }
    if (lats.length < 2) { st.push(null); continue; }
    const lo = Math.min(...lats) - HALF, hi = Math.max(...lats) + HALF;
    let sh;
    if (hi - lo <= 2 * hw) sh = lo >= -hw && hi <= hw ? 0 : hi > hw ? hi - hw : lo + hw; // smallest move that fits
    else sh = (lo + hi) / 2;
    st.push(Math.abs(sh) > MAXS + 2 ? null : Math.max(-MAXS, Math.min(MAXS, sh)));
  }
  const def = st.filter(v => v != null).length;
  if (def < Math.max(3, st.length * .4)) return;
  stat.covered++;
  const m5 = st.map((_, k) => st[k] == null ? null : med(st.slice(Math.max(0, k - 2), k + 3)));
  const sm = m5.map((v, k) => { if (v == null) return null; const a = m5.slice(Math.max(0, k - 1), k + 2).filter(q => q != null); return a.reduce((p, q) => p + q, 0) / a.length; });
  // hysteresis: small shifts are noise
  const big = sm.map(v => v != null && Math.abs(v) >= MINS);
  if (!big.some(Boolean)) return;
  // per vertex: interpolate stations, fade where cover ends, slope limit
  let off = V.map((_, i) => { const f = S[i] / STEP, k = Math.floor(f), t = f - k; const a = sm[k], b = sm[Math.min(sm.length - 1, k + 1)]; return a == null && b == null ? null : a == null ? b : b == null ? a : a + (b - a) * t; });
  off = off.map(v => v != null && Math.abs(v) >= MINS * .5 ? v : v == null ? null : 0);
  // fade over FADE m beyond the defined part
  const val = off.map(v => v ?? 0), has = off.map(v => v != null);
  for (let i = 0; i < V.length; i++) if (!has[i]) {
    let best = 0;
    for (let j = 0; j < V.length; j++) if (has[j]) { const d = Math.abs(S[j] - S[i]); if (d < FADE) { const v = val[j] * (1 - d / FADE); if (Math.abs(v) > Math.abs(best)) best = v; } }
    val[i] = best;
  }
  const pin = V.map(([x, z]) => pinned.has(pk(x, z)));
  pin.forEach((q, i) => { if (q) val[i] = 0; });
  const lim2 = (i, j, d) => { const lim = SLOPE * d; if (!pin[i] && val[i] - val[j] > lim) val[i] = val[j] + lim; if (!pin[i] && val[j] - val[i] > lim) val[i] = val[j] - lim; };
  for (let pass = 0; pass < 6; pass++) { for (let i = 1; i < V.length; i++) { lim2(i, i - 1, S[i] - S[i - 1]); lim2(i - 1, i, S[i] - S[i - 1]); } for (let i = V.length - 2; i >= 0; i--) { lim2(i, i + 1, S[i + 1] - S[i]); lim2(i + 1, i, S[i + 1] - S[i]); } }
  const NV = V.map(([x, z], i) => [x + N[i][0] * val[i], z + N[i][1] * val[i]]);
  if (NV.some(([x, z], i) => val[i] && blocked(x, z))) { stat.hero++; return; }
  if (ribbonHits(NV, hw - .3) > ribbonHits(V, hw - .3)) { stat.bld++; return; }
  if (waterHits(NV) > waterHits(V)) { stat.water++; return; }
  plans.push({ ri, V, NV, val });
});
// junctions and chunk cuts: shared points move by the mean of planned moves
for (const p of plans) for (let i = 0; i < p.V.length; i++) { const k = pk(p.V[i][0], p.V[i][1]); let w = want.get(k); if (!w) want.set(k, w = [0, 0, 0]); w[0] += p.NV[i][0] - p.V[i][0]; w[1] += p.NV[i][1] - p.V[i][1]; w[2]++; }
const dirty = new Set(), planOf = new Map(plans.map(p => [p.ri, p]));
roads.forEach((o, ri) => {
  const p = planOf.get(ri);
  const V = p ? p.V : o.V;
  let moved = false;
  const out = V.map(([x, z]) => { const w = want.get(pk(x, z)); if (!w || pinned.has(pk(x, z))) return [x, z]; moved = true; return [x + w[0] / w[2], z + w[1] / w[2]]; });
  if (!moved && !p) return;
  if (p) { stat.moved++; for (const v of p.val) { stat.maxS = Math.max(stat.maxS, Math.abs(v)); stat.sumS += Math.abs(v); stat.verts++; } }
  o.NV = out; dirty.add(o.c);
});
// manifest.mapRoads (traffic graph, minimap) follow the moved carriageways. snap-map-roads keeps junction vertices and line
// ends fixed, so without this the graph junctions stay up to 4 m off the moved roads. A junction vertex takes the move of
// the nearest moved chunk vertex within 4 m (any direction, so every line sharing it gets the same point); other vertices
// take the move along the nearest moved segment running the same way within 6 m. Integer metres like the rest of mapRoads.
const dgrid = new Map();
for (const p of plans) {
  const o = roads[p.ri];
  for (let i = 0; i < p.V.length; i++) {
    const a = p.V[Math.max(0, i - 1)], b = p.V[Math.min(p.V.length - 1, i + 1)], L = H(b[0] - a[0], b[1] - a[1]) || 1;
    put(dgrid, gk(Math.floor(p.V[i][0] / G), Math.floor(p.V[i][1] / G)), [p.V[i][0], p.V[i][1], o.NV[i][0] - p.V[i][0], o.NV[i][1] - p.V[i][1], (b[0] - a[0]) / L, (b[1] - a[1]) / L]);
  }
}
const nearMove = (x, z, r, ux, uz) => {
  let best = null, bd = r;
  for (let gx = Math.floor((x - r) / G); gx <= Math.floor((x + r) / G); gx++) for (let gz = Math.floor((z - r) / G); gz <= Math.floor((z + r) / G); gz++)
    for (const q of dgrid.get(gk(gx, gz)) || []) { if (ux != null && Math.abs(q[4] * ux + q[5] * uz) < .8) continue; const d = H(q[0] - x, q[1] - z); if (d < bd) { bd = d; best = q; } }
  return best;
};
let mapMoved = 0;
{
  const cnt = new Map(), vk = (x, z) => x * 1048576 + z;
  for (const r of manifest.mapRoads) for (let k = 2; k + 1 < r.length; k += 2) cnt.set(vk(r[k], r[k + 1]), (cnt.get(vk(r[k], r[k + 1])) || 0) + 1);
  const out = manifest.mapRoads.map(r => {
    const n = r.slice();
    for (let k = 2; k + 1 < r.length; k += 2) {
      const x = r[k], z = r[k + 1];
      if (!inNear(x, z)) continue;
      const end = k === 2 || k + 2 >= r.length, j = end || cnt.get(vk(x, z)) > 1;
      let q;
      if (j) q = nearMove(x, z, 4);
      else { const a = Math.max(2, k - 2), b = Math.min(r.length - 2, k + 2), L = H(r[b] - r[a], r[b + 1] - r[a + 1]) || 1; q = nearMove(x, z, 6, (r[b] - r[a]) / L, (r[b + 1] - r[a + 1]) / L); }
      if (!q || H(q[2], q[3]) < .5) continue;
      n[k] = Math.round(x + q[2]); n[k + 1] = Math.round(z + q[3]);
      if (n[k] !== x || n[k + 1] !== z) mapMoved++;
    }
    return n;
  });
  if (!DRY) manifest.mapRoads = out;
}
console.log(`[realign-roads-to-hd] map road (traffic graph) vertices moved with the chunk roads: ${mapMoved}`);
// audit before/after: claimed points outside the ribbon of their road
let outB = 0, outA = 0, tot = 0;
const outside = (V, hw, x, z) => { let d = Infinity; for (let i = 0; i + 1 < V.length; i++) { const [ax, az] = V[i], [bx, bz] = V[i + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0; d = Math.min(d, H(ax + dx * t - x, az + dz * t - z)); } return d > hw - .5; };
for (const [ri, pts] of claims) { const o = roads[ri]; for (const [x, z] of pts) { if (!inNear(x, z)) continue; tot++; if (outside(o.V, o.r.w / 2, x, z)) outB++; if (outside(o.NV || o.V, o.r.w / 2, x, z)) outA++; } }
console.log(`[realign-roads-to-hd] links sampled ${nLinks}, claimed ${nClaimed}; roads with survey ${stat.covered} of ${stat.cand}; moved ${stat.moved} (mean ${(stat.sumS / Math.max(1, stat.verts)).toFixed(2)} m, max ${stat.maxS.toFixed(1)} m); refused: buildings ${stat.bld}, landmark/campus ${stat.hero}, Han bridge landing ${stat.land}, water ${stat.water}; chunks ${dirty.size}`);
console.log(`[realign-roads-to-hd] surveyed lane points outside their drawn carriageway: ${(100 * outB / Math.max(1, tot)).toFixed(1)}% -> ${(100 * outA / Math.max(1, tot)).toFixed(1)}% (${tot})`);
// independent check: is the moved road more centred between the buildings on both sides (street canyon)?
{
  const ray = (x, z, nx, nz) => { for (let d = 1; d <= 30; d += .5) if (inBld(x + nx * d, z + nz * d)) return d; return null; };
  let n = 0, aB = 0, aA = 0, better = 0, dx = 0, dz = 0;
  for (const p of plans) for (let i = 0; i + 1 < p.V.length; i++) {
    if (Math.abs(p.val[i]) < MINS) continue;
    const [ax, az] = p.V[i], [bx, bz] = p.V[i + 1], L = H(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L;
    const l0 = ray(ax, az, -nx, -nz), r0 = ray(ax, az, nx, nz), [cx, cz] = p.NV[i], l1 = ray(cx, cz, -nx, -nz), r1 = ray(cx, cz, nx, nz);
    dx += cx - ax; dz += cz - az;
    if (l0 == null || r0 == null || l1 == null || r1 == null) continue;
    n++; aB += Math.abs(l0 - r0); aA += Math.abs(l1 - r1); if (Math.abs(l1 - r1) < Math.abs(l0 - r0)) better++;
  }
  console.log(`[realign-roads-to-hd] canyon check (${n} samples with buildings both sides): mean |left - right| ${(aB / Math.max(1, n)).toFixed(2)} -> ${(aA / Math.max(1, n)).toFixed(2)} m, better at ${(100 * better / Math.max(1, n)).toFixed(0)}%; mean move vector ${(dx / Math.max(1, plans.reduce((a, p) => a + p.V.length, 0))).toFixed(2)}, ${(dz / Math.max(1, plans.reduce((a, p) => a + p.V.length, 0))).toFixed(2)}`);
}
if (argv.includes('--list')) for (const p of plans.slice(0, 20)) { const [x, z] = p.V[0]; console.log(JSON.stringify({ lat: +(O.lat - z / O.kz).toFixed(5), lon: +(O.lon + x / O.kx).toFixed(5), c: roads[p.ri].r.c, w: roads[p.ri].r.w, max: +Math.max(...p.val.map(Math.abs)).toFixed(1) })); }
if (DRY || !dirty.size) process.exit(0);
for (const o of roads) if (o.NV) o.r.pts = o.NV.flat();
const archMap = JSON.parse(fs.readFileSync(ARCH_MAP, 'utf8'));
for (const ch of dirty) {
  const raw = Buffer.from(encodeChunk(ch.dec.tx, ch.dec.tz, ch.dec.buildings, ch.dec.roads));
  fs.writeFileSync(path.join(CH, ch.f), raw);
  const dg = createHash('sha256').update(raw).digest();
  const inst = path.join(INST_DIR, `${ch.dec.tx}_${ch.dec.tz}.bin`);
  if (fs.existsSync(inst)) { const ib = fs.readFileSync(inst); dg.copy(ib, 16, 0, 32); fs.writeFileSync(inst, ib); }
  if (archMap.chunks[ch.f]) archMap.chunks[ch.f].chunkSha256 = dg.toString('hex');
  manifest.chunks[ch.ck] = { ...manifest.chunks[ch.ck], bytes: raw.byteLength };
}
fs.writeFileSync(ARCH_MAP, JSON.stringify(archMap));
fs.writeFileSync(MAN, JSON.stringify(manifest));

// Baked street props (public/chunks/bake.json rows [slot, x, y, z, ...]) on the sidewalk of a moved road move with it,
// so street trees, hydrants and poles stay on the sidewalk rather than ending up in a lane or a metre off the kerb.
// Rows inside buildings and rows farther than w/2 + 7 m from the road stay.
{
  const D = CH, msegs = new Map();
  for (const p of plans) {
    const o = roads[p.ri], out = o.NV, hw = o.r.w / 2;
    for (let i = 0; i + 1 < p.V.length; i++) {
      const [ax, az] = p.V[i], [bx, bz] = p.V[i + 1], L = H(bx - ax, bz - az); if (L < .2) continue;
      const sg = { ax, az, bx, bz, L, hw, m0: [out[i][0] - ax, out[i][1] - az], m1: [out[i + 1][0] - bx, out[i + 1][1] - bz] };
      if (!sg.m0[0] && !sg.m0[1] && !sg.m1[0] && !sg.m1[1]) continue;
      const pad = hw + 7;
      for (let x = Math.floor((Math.min(ax, bx) - pad) / G); x <= Math.floor((Math.max(ax, bx) + pad) / G); x++)
        for (let z = Math.floor((Math.min(az, bz) - pad) / G); z <= Math.floor((Math.max(az, bz) + pad) / G); z++) put(msegs, gk(x, z), sg);
    }
  }
  const bake = JSON.parse(fs.readFileSync(path.join(D, 'bake.json'), 'utf8'));
  let mv = 0;
  const r1 = v => Math.round(v * 10) / 10;
  for (const r of bake) {
    const x = r[1], z = r[3];
    let best = null, bd = Infinity;
    for (const sg of msegs.get(gk(Math.floor(x / G), Math.floor(z / G))) || []) {
      const dx = sg.bx - sg.ax, dz = sg.bz - sg.az, t = ((x - sg.ax) * dx + (z - sg.az) * dz) / (sg.L * sg.L);
      if (t < 0 || t > 1) continue;
      const d = Math.abs((x - sg.ax) * -dz / sg.L + (z - sg.az) * dx / sg.L);
      if (d < sg.hw + 7 && d < bd) { bd = d; best = [sg, t]; }
    }
    if (!best || inBld(x, z)) continue;
    const [sg, t] = best, mx = sg.m0[0] + (sg.m1[0] - sg.m0[0]) * t, mz = sg.m0[1] + (sg.m1[1] - sg.m0[1]) * t;
    if (H(mx, mz) < .05) continue;
    r[1] = r1(x + mx); r[3] = r1(z + mz); mv++;
  }
  const size = manifest.chunkSize || 500, key = r => [Math.floor(r[1] / size), Math.floor(r[3] / size)];
  bake.sort((a, b) => { const [ax, az] = key(a), [bx, bz] = key(b); return ax - bx || az - bz || a[0] - b[0] || a[1] - b[1] || a[3] - b[3] || a[2] - b[2] || a[4] - b[4]; });
  const put2 = (f, v) => { fs.writeFileSync(f + '.tmp', JSON.stringify(v)); fs.renameSync(f + '.tmp', f); };
  const bare = r => typeof r[r.length - 1] == 'string' ? r.slice(0, -1) : r, T = new Map();
  for (const r of bake) { const k = Math.floor(r[1] / 1e3) + '_' + Math.floor(r[3] / 1e3); (T.get(k) || T.set(k, []).get(k)).push(bare(r)); }
  put2(path.join(D, 'bake.json'), bake);
  for (const f of fs.readdirSync(D).filter(f => /^bake_-?\d+_-?\d+\.json$/.test(f) && !T.has(f.slice(5, -5)))) fs.unlinkSync(path.join(D, f));
  for (const [k, rows] of T) put2(path.join(D, `bake_${k}.json`), rows);
  put2(path.join(D, 'bake-tiles.json'), [...T.keys()].sort());
  console.log(`[realign-roads-to-hd] baked props moved with their road: ${mv} of ${bake.length}`);
}
