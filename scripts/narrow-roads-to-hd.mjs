#!/usr/bin/env node
/**
 * narrow-roads-to-hd.mjs: give over-wide drawn carriageways (chunk roads) the width of their surveyed lanes
 * (NGII HD road map, public/data/hd, KOGL Type 1).
 *
 * Problem (2026-12-18): chunk roads without an OSM width took a class default, so expressway ramps and one-way
 *   slip roads with one surveyed lane were drawn 15 to 22 m wide (Gangnam Station slip road 17.7 m, Yangjae ramps 21 m).
 *   A width audit over Seoul found about 5,400 roads more than 4 m wider than their surveyed lanes.
 * Scope (first step): roads without pavement only, where the freed strip becomes verge as in reality:
 *   class 0 (expressways and their ramps) and one-way class 1 and 2 roads with no building within w/2 + 16 m
 *   (the chunk worker draws no pavement there either). Streets with shops keep their width until the pavement can
 *   widen with them.
 * Rule:
 *   1. Every 5 m along a road, surveyed lane links (A2) running the same way (|cos| > .9; one-way roads only in point
 *      order) within 2 m along and w/2 + 2 m across give the outermost lane centre |offset|.
 *   2. Pieces of one road cut by chunk edges (shared end point, same class and width, straight on) are decided together
 *      so the width never steps at a chunk border. A chain needs survey on 85% of its samples.
 *   3. New half width = 85th percentile of the outermost lane centre + 1.75 m (half a 3.5 m lane) + shoulder
 *      (class 0: 2.0 m, KDS ramp 1 lane 3.5 m + shoulders 2.5 and 1.0 m; class 1 and 2: 1.0 m). Kept only if it narrows
 *      the road by 3 m or more and leaves at least 6 m.
 *   4. Bridges, decks, layered and explicit roads, and every chain touching a pinned area (scripts/lib/road-pins.mjs:
 *      hand-fitted paint and site tests, Han bridge landings) keep their width.
 *   5. Baked street props within the removed strip move in with the kerb so poles keep their distance to the road.
 * Writes chunk files, arch-inst SHA headers, arch-map chunkSha256, manifest bytes, bake.json and its tiles.
 * Afterwards: close-road-gaps, snap-map-roads --ow-only (mapW), sync-chunk-index --write, build-road-paint --write,
 *   build-twin-validation, then the road and traffic tests.
 * Usage: node scripts/narrow-roads-to-hd.mjs [--shops] [--dry-run] [--list] [--audit]; NR_WHY=<chunk x,z>:<road index> prints
 *   why one road was left, NR_LIST=n lists more.
 * Status 2026-12-18: the default step is on main; --shops passes every data check but tips the traffic-drive red-light
 *   count from 5 to 8 of 798 (limit 7) through one extra side street it lets build-side-roads join, so it waits.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import './lib/world-static.mjs';
import { encodeChunk, decodeChunk, RFLAG_BRIDGE, RFLAG_ONEWAY } from '../src/chunk-format.js';
import { pinTest } from './lib/road-pins.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const CH = path.join(ROOT, 'public/chunks'), MAN = path.join(CH, 'manifest.json'), HD = path.join(ROOT, 'public/data/hd');
const INST_DIR = path.join(ROOT, 'public/data/arch-inst'), ARCH_MAP = path.join(ROOT, 'public/data/arch-map/index.json');
const argv = process.argv.slice(2), DRY = argv.includes('--dry-run'), AUDIT = argv.includes('--audit'), SHOPS = argv.includes('--shops');
// --shops: one-way class 1 and 2 slip roads of at most 2 lanes with buildings beside them (the second step). The freed
// strip between the new pavement and the shops is paved with class 6 strips (drawn as paving, walkable, never over a
// carriageway or a building), since the chunk worker draws a fixed pavement width (PROFILE[5]: 4, 4, 3, 3 m).
const SW = [4, 4, 3, 3], SHOP_MAX_W = 10.5;
const STEP = 5, COVER = .85, PCT = .85, HALF_LANE = 1.75, SHOULDER = [2, 1, 1], MIN_CUT = 3, MIN_W = 6;
const manifest = JSON.parse(fs.readFileSync(MAN, 'utf8'));
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const H = Math.hypot, G = 20, gk = (i, j) => i * 100003 + j;
const put = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(v); };
const pinned = pinTest(ROOT);

const chunks = [];
for (const ck of Object.keys(manifest.chunks)) {
  const f = `c_${ck.replace(',', '_')}.bin`, p = path.join(CH, f);
  if (fs.existsSync(p)) chunks.push({ ck, f, dec: decodeChunk(ab(fs.readFileSync(p))) });
}
// buildings (bbox grid, point in polygon)
const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const zi = P[i + 1], zj = P[j + 1]; if (zi > z !== zj > z && x < (P[j] - P[i]) * (z - zi) / (zj - zi) + P[i]) c = !c; } return c; };
const bgrid = new Map();
for (const c of chunks) for (const b of c.dec.buildings) {
  const P = b.pts; if (P.length < 6) continue;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
  const e = { P, x0, z0, x1, z1 };
  for (let x = Math.floor(x0 / G); x <= Math.floor(x1 / G); x++) for (let z = Math.floor(z0 / G); z <= Math.floor(z1 / G); z++) put(bgrid, gk(x, z), e);
}
const inBld = (x, z) => (bgrid.get(gk(Math.floor(x / G), Math.floor(z / G))) || []).some(e => x >= e.x0 && x <= e.x1 && z >= e.z0 && z <= e.z1 && pip(x, z, e.P));

// surveyed lane links (layer 4), sampled every 3 m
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
    const x = ox + dv.getInt16(o, true) / 10, z = oz + dv.getInt16(o + 2, true) / 10, X = ox + dv.getInt16(o + 4, true) / 10, Z = oz + dv.getInt16(o + 6, true) / 10, l = H(X - x, Z - z);
    if (l < 1) continue;
    const ux = (X - x) / l, uz = (Z - z) / l, n = Math.max(1, Math.round(l / 3));
    for (let q = 0; q <= n; q++) { const px = x + (X - x) * q / n, pz = z + (Z - z) * q / n; put(links, gk(Math.floor(px / G), Math.floor(pz / G)), [px, pz, ux, uz]); }
  }
}

// Outermost lane centre |offset| of the carriageway under the drawn line: lanes are taken from the one nearest the
// line outward while neighbours are at most 5 m apart (a wider gap is a gore, median or the next carriageway, whose
// lanes run alongside a ramp near merges). -1 when no lane is near.
function outer(lat) {
  if (!lat.length) return -1;
  lat.sort((a, b) => a - b);
  let k = 0; for (let i = 1; i < lat.length; i++) if (Math.abs(lat[i]) < Math.abs(lat[k])) k = i;
  if (Math.abs(lat[k]) > 4) return -1;
  let lo = k, hi = k;
  while (lo > 0 && lat[lo] - lat[lo - 1] <= 5) lo--;
  while (hi < lat.length - 1 && lat[hi + 1] - lat[hi] <= 5) hi++;
  return Math.max(Math.abs(lat[lo]), Math.abs(lat[hi]));
}
// candidate roads and their samples
const roads = [];
for (const c of chunks) c.dec.roads.forEach((r, i) => {
  if (r.c > 2 || r.flags & (RFLAG_BRIDGE | 128 | 0x60) || r.w < MIN_W + MIN_CUT || r.pts.length < 4) return;
  const ow = !!(r.flags & RFLAG_ONEWAY);
  if (r.c > 0 && !ow || SHOPS && r.c === 0) return;
  const P = r.pts, hw = r.w / 2, S = [];
  let pin = false, bld = false;
  for (let k = 0; k + 3 < P.length; k += 2) {
    const ax = P[k], az = P[k + 1], bx = P[k + 2], bz = P[k + 3], l = H(bx - ax, bz - az); if (l < .3) continue;
    const ux = (bx - ax) / l, uz = (bz - az) / l;
    for (let t = Math.min(l / 2, 2); t < l; t += STEP) {
      const px = ax + ux * t, pz = az + uz * t;
      if (pinned(px, pz)) pin = true;
      if (r.c > 0 && !bld) for (const s of [1, -1]) for (const d of SHOPS ? [8, 16, 24, 32] : [8, 16]) if (inBld(px - uz * s * (hw + d), pz + ux * s * (hw + d))) bld = true;
      const lat = [];
      for (let gx = Math.floor((px - hw - 4) / G); gx <= Math.floor((px + hw + 4) / G); gx++)
        for (let gz = Math.floor((pz - hw - 4) / G); gz <= Math.floor((pz + hw + 4) / G); gz++)
          for (const q of links.get(gk(gx, gz)) || []) {
            const dot = q[2] * ux + q[3] * uz; if (ow ? dot < .9 : Math.abs(dot) < .9) continue;
            const dx = q[0] - px, dz = q[1] - pz; if (Math.abs(dx * ux + dz * uz) > 2) continue;
            const lt = dz * ux - dx * uz; if (Math.abs(lt) > hw + 2) continue;
            lat.push(lt);
          }
      S.push(outer(lat));
    }
  }
  roads.push({ c, r, i, S, pin, bld, a: [P[0], P[1]], b: [P.at(-2), P.at(-1)], da: [P[2] - P[0], P[3] - P[1]], db: [P.at(-2) - P.at(-4), P.at(-1) - P.at(-3)] });
});
// chains: candidate pieces joined straight on end to end (chunk cuts, a ramp changing class or default width on the way)
const ends = new Map(), ek = ([x, z]) => Math.round(x * 5) + ':' + Math.round(z * 5);
roads.forEach((o, j) => { put(ends, ek(o.a), [j, 0]); put(ends, ek(o.b), [j, 1]); });
const nrm = ([x, z]) => { const l = H(x, z) || 1; return [x / l, z / l]; };
const par = roads.map((_, j) => j), find = j => par[j] === j ? j : (par[j] = find(par[j]));
// A chain whose end runs straight on into a road left out of the candidate set (a bridge or deck piece, a layered road,
// another class) with about the same width keeps its width: narrowing it would leave a step at the join.
const others = new Map();
for (const c of chunks) for (const r of c.dec.roads) {
  if (r.pts.length < 4) continue;
  const P = r.pts;
  put(others, ek([P[0], P[1]]), { r, d: nrm([P[2] - P[0], P[3] - P[1]]), e: 0 });
  put(others, ek([P.at(-2), P.at(-1)]), { r, d: nrm([P.at(-2) - P.at(-4), P.at(-1) - P.at(-3)]), e: 1 });
}
// only plain joins: exactly two road ends meet there and nothing else (a junction is not a continuation)
for (const [key, list] of ends) for (const [j, e] of list) for (const [k, f] of list) {
  if (k <= j || (others.get(key) || []).length !== 2) continue;
  const A = roads[j], B = roads[k];
  const u = nrm(e ? A.db : A.da), v = nrm(f ? B.db : B.da);
  // continuing pieces meet head to tail: A's end direction equals B's start direction (or both reversed)
  if ((e !== f ? 1 : -1) * (u[0] * v[0] + u[1] * v[1]) < .9) continue;
  par[find(j)] = find(k);
}
const chains = new Map();
roads.forEach((o, j) => put(chains, find(j), o));
const cand = new Set(roads.map(o => o.r));
const runsOn = o => [[o.a, nrm(o.da), 0], [o.b, nrm(o.db), 1]].some(([p, u, e]) => (others.get(ek(p)) || []).some(q =>
  !cand.has(q.r) && Math.abs(q.r.w - o.r.w) < 3 && (e !== q.e ? 1 : -1) * (u[0] * q.d[0] + u[1] * q.d[1]) > .9));
const stat = { chains: 0, cover: 0, pin: 0, bld: 0, small: 0, join: 0, narrowed: 0, roads: 0, km: 0, cut: 0 };
const plan = [];
const pct = (a, p) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * p))]; };
for (const list of chains.values()) {
  if (process.env.NR_WHY && list.some(o => o.c.ck + ":" + o.i === process.env.NR_WHY)) { const S = list.flatMap(o => o.S), hit = S.filter(v => v >= 0); console.log("why", list.map(o => o.c.ck + ":" + o.i + " c" + o.r.c + " w" + o.r.w + (o.pin ? " pin" : "") + (o.bld ? " bld" : "")).join(", "), "cover", (hit.length / S.length).toFixed(2), "p85", pct(hit, PCT), "runsOn", list.some(runsOn)); }
  stat.chains++;
  const S = list.flatMap(o => o.S), hit = S.filter(v => v >= 0);
  if (S.length < 6 || hit.length < (SHOPS ? .7 : COVER) * S.length) { stat.cover++; continue; }
  if (list.some(o => o.pin)) { stat.pin++; continue; }
  if (SHOPS ? !list.some(o => o.bld) : list.some(o => o.bld)) { stat.bld++; continue; }
  if (list.some(runsOn)) { stat.join++; continue; }
  const c = Math.min(...list.map(o => o.r.c)), w0 = Math.max(...list.map(o => o.r.w)), w = Math.round(2 * (pct(hit, PCT) + HALF_LANE + SHOULDER[c]) * 10) / 10;
  if (w0 - w < MIN_CUT || w < MIN_W || SHOPS && w > SHOP_MAX_W) { stat.small++; continue; }
  stat.narrowed++; stat.roads += list.length; stat.km += S.length * STEP / 1000; stat.cut += (w0 - w) * S.length * STEP;
  plan.push({ list, w0, w });
}
// A narrowed chain must not step down at a plain join (two ends meet) into a road straight on (another chain, or a road
// outside the candidates) that stays more than 1.5 m wider. At a diverge or merge (three or more ends) the width
// changes there in reality too. Dropping one plan can expose another, so repeat until none changes.
{
  const finalW = new Map(); for (const p of plan) for (const o of p.list) finalW.set(o.r, Math.min(o.r.w, p.w));
  const steps = p => p.list.some(o => [[o.a, nrm(o.da), 0], [o.b, nrm(o.db), 1]].some(([pt, u, e]) => (others.get(ek(pt)) || []).some(q =>
    (others.get(ek(pt)) || []).length === 2 && q.r !== o.r && !p.list.some(x => x.r === q.r) && (e !== q.e ? 1 : -1) * (u[0] * q.d[0] + u[1] * q.d[1]) > .9 && (finalW.get(q.r) ?? q.r.w) > p.w + 1.5)));
  for (let changed = true; changed;) {
    changed = false;
    for (let i = plan.length - 1; i >= 0; i--) if (steps(plan[i])) {
      for (const o of plan[i].list) finalW.delete(o.r);
      stat.narrowed--; stat.roads -= plan[i].list.length; stat.step = (stat.step || 0) + 1;
      const n = plan[i].list.reduce((a, o) => a + o.S.length, 0); stat.km -= n * STEP / 1000; stat.cut -= (plan[i].w0 - plan[i].w) * n * STEP;
      plan.splice(i, 1); changed = true;
    }
  }
}
console.log(`[narrow-roads-to-hd] chains ${stat.chains}: thin survey ${stat.cover}, pinned ${stat.pin}, buildings near ${stat.bld}, runs on into a kept road ${stat.join}, small change ${stat.small}, would step down against a wider road ${stat.step || 0}; narrowed ${stat.narrowed} chains (${stat.roads} pieces, ${stat.km.toFixed(1)} km), mean cut ${(stat.cut / Math.max(1, stat.km * 1000)).toFixed(1)} m, carriageway area removed ${(stat.cut / 1e6).toFixed(2)} km2`);
if (argv.includes('--list')) for (const p of plan.sort((a, b) => (b.w0 - b.w) - (a.w0 - a.w)).slice(0, +(process.env.NR_LIST || 30))) {
  const O = manifest.origin, [x, z] = p.list[0].a;
  console.log(JSON.stringify({ lat: +(O.lat - z / O.kz).toFixed(5), lon: +(O.lon + x / O.kx).toFixed(5), ck: p.list[0].c.ck, ri: p.list[0].i, c: p.list[0].r.c, w0: p.w0, w: p.w }));
}
if (AUDIT || DRY || !plan.length) process.exit(0);

// strips removed on each side, for the baked props
const strips = new Map();
for (const p of plan) for (const o of p.list) {
  const w0 = o.r.w, w1 = Math.min(w0, p.w); o.r.w = w1; o.w0 = w0;
  const P = o.r.pts, cut = (w0 - w1) / 2;
  for (let k = 0; k + 3 < P.length; k += 2) {
    const ax = P[k], az = P[k + 1], bx = P[k + 2], bz = P[k + 3], L = H(bx - ax, bz - az); if (L < .3) continue;
    if (cut <= 0) continue;
    const sg = { ax, az, bx, bz, L, h0: w0 / 2, cut }, pad = w0 / 2 + 6;
    for (let x = Math.floor((Math.min(ax, bx) - pad) / G); x <= Math.floor((Math.max(ax, bx) + pad) / G); x++)
      for (let z = Math.floor((Math.min(az, bz) - pad) / G); z <= Math.floor((Math.max(az, bz) + pad) / G); z++) put(strips, gk(x, z), sg);
  }
}
const dirty = new Set(plan.flatMap(p => p.list.map(o => o.c)));
if (SHOPS) {
  // carriageways (class 0 to 4, ground) with their final widths
  const cw = new Map();
  for (const c of chunks) for (const r of c.dec.roads) {
    if (r.c > 4 || r.flags & (RFLAG_BRIDGE | 0x60)) continue;
    const P = r.pts;
    for (let k = 0; k + 3 < P.length; k += 2) {
      const sg = [P[k], P[k + 1], P[k + 2], P[k + 3], r.w / 2, r], pad = r.w / 2 + 2;
      for (let x = Math.floor((Math.min(P[k], P[k + 2]) - pad) / G); x <= Math.floor((Math.max(P[k], P[k + 2]) + pad) / G); x++)
        for (let z = Math.floor((Math.min(P[k + 1], P[k + 3]) - pad) / G); z <= Math.floor((Math.max(P[k + 1], P[k + 3]) + pad) / G); z++) put(cw, gk(x, z), sg);
    }
  }
  const sd = (x, z, a, b, c, d) => { const dx = c - a, dz = d - b, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / L)); return H(a + dx * t - x, b + dz * t - z); };
  const onCw = (x, z, pad) => (cw.get(gk(Math.floor(x / G), Math.floor(z / G))) || []).some(s => sd(x, z, s[0], s[1], s[2], s[3]) < s[4] + pad);
  let strips = 0, len = 0;
  for (const p of plan) for (const o of p.list) {
    const r = o.r, P = r.pts, hw = r.w / 2, hw0 = o.w0 / 2;
    // the chunk worker draws no pavement on a one-way class 1 or 2 road that ends on another road and has no building
    // 8 or 16 m beyond its edge (src/chunk-worker.js noSw); then the paving starts at the kerb
    const ends = [[P[0], P[1]], [P.at(-2), P.at(-1)]].some(([x, z]) => onCw(x, z, 3) && (cw.get(gk(Math.floor(x / G), Math.floor(z / G))) || []).some(s => s[5] !== r && sd(x, z, s[0], s[1], s[2], s[3]) < s[4] + 3));
    const noSw = h => ends && !Array.from({ length: P.length / 2 }, (_, i) => i).some(i => i % 3 == 0 && [1, -1].some(sg => [8, 16].some(d => {
      const k = Math.min(i, P.length / 2 - 2), ux = P[2 * k + 2] - P[2 * k], uz = P[2 * k + 3] - P[2 * k + 1], l = H(ux, uz) || 1;
      return inBld(P[2 * i] - uz / l * sg * (h + d), P[2 * i + 1] + ux / l * sg * (h + d));
    })));
    const sw = SW[r.c], inner = noSw(hw) ? hw + .05 : hw + sw - .3, outer = hw0 + (noSw(hw0) ? 0 : sw);
    if (outer - inner < 1) continue;
    const off = (inner + outer) / 2, wid = Math.round((outer - inner) * 10) / 10;
    for (const side of [1, -1]) {
      let run = [];
      const flush = () => {
        let L = 0; for (let i = 1; i < run.length; i++) L += H(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]);
        if (run.length >= 2 && L >= 6) { o.c.dec.roads.push({ c: 6, w: wid, flags: 0, pts: new Float32Array(run.flat()) }); strips++; len += L; }
        run = [];
      };
      for (let k = 0; k + 3 < P.length; k += 2) {
        const ax = P[k], az = P[k + 1], bx = P[k + 2], bz = P[k + 3], l = H(bx - ax, bz - az); if (l < .3) continue;
        const ux = (bx - ax) / l, uz = (bz - az) / l, nx = -uz * side, nz = ux * side;
        for (let t = 0; t <= l + 1e-6; t += 2) {
          const x = ax + ux * t, z = az + uz * t, at = d => [x + nx * d, z + nz * d];
          const ok = [inner + .3, off, outer - .2].every(d => { const [qx, qz] = at(d); return !onCw(qx, qz, .2) && !inBld(qx, qz); })
            && [4, 8, 12, 16, 20].some(d => inBld(...at(outer + d)));
          if (ok) { const q = at(off); if (!run.length || H(q[0] - run.at(-1)[0], q[1] - run.at(-1)[1]) > .5) run.push(q); } else flush();
        }
        // a vertex where the road bends starts a new strip, so an offset strip never cuts a corner
        flush();
      }
    }
  }
  console.log(`[narrow-roads-to-hd] paved strips behind the pavement: ${strips}, ${(len / 1000).toFixed(1)} km`);
}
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

// Baked props (public/chunks/bake.json rows [slot, x, y, z, ...]) standing from 1 m inside the old kerb to 6 m outside
// it move in by the cut, so lamp posts and signs keep their distance to the new kerb. A road under the new spot
// (another carriageway) or a building there keeps the prop where it was.
{
  const bake = JSON.parse(fs.readFileSync(path.join(CH, 'bake.json'), 'utf8'));
  let mv = 0;
  const r1 = v => Math.round(v * 10) / 10;
  for (const row of bake) {
    const x = row[1], z = row[3];
    let best = null, bd = Infinity;
    for (const sg of strips.get(gk(Math.floor(x / G), Math.floor(z / G))) || []) {
      const dx = (sg.bx - sg.ax) / sg.L, dz = (sg.bz - sg.az) / sg.L, t = (x - sg.ax) * dx + (z - sg.az) * dz;
      if (t < 0 || t > sg.L) continue;
      const lat = (z - sg.az) * dx - (x - sg.ax) * dz, d = Math.abs(lat);
      if (d < sg.h0 - 1 || d > sg.h0 + 6 || d >= bd) continue;
      bd = d; best = { sg, s: Math.sign(lat), nx: -dz, nz: dx };
    }
    if (!best) continue;
    const { sg, s, nx, nz } = best, X = x - nx * s * sg.cut, Z = z - nz * s * sg.cut;
    if (inBld(X, Z)) continue;
    row[1] = r1(X); row[3] = r1(Z); mv++;
  }
  const size = manifest.chunkSize || 500, key = r => [Math.floor(r[1] / size), Math.floor(r[3] / size)];
  bake.sort((a, b) => { const [ax, az] = key(a), [bx, bz] = key(b); return ax - bx || az - bz || a[0] - b[0] || a[1] - b[1] || a[3] - b[3] || a[2] - b[2] || a[4] - b[4]; });
  const put2 = (f, v) => { fs.writeFileSync(f + '.tmp', JSON.stringify(v)); fs.renameSync(f + '.tmp', f); };
  const bare = r => typeof r[r.length - 1] == 'string' ? r.slice(0, -1) : r, T = new Map();
  for (const r of bake) { const k = Math.floor(r[1] / 1e3) + '_' + Math.floor(r[3] / 1e3); (T.get(k) || T.set(k, []).get(k)).push(bare(r)); }
  put2(path.join(CH, 'bake.json'), bake);
  for (const f of fs.readdirSync(CH).filter(f => /^bake_-?\d+_-?\d+\.json$/.test(f) && !T.has(f.slice(5, -5)))) fs.unlinkSync(path.join(CH, f));
  for (const [k, rows] of T) put2(path.join(CH, `bake_${k}.json`), rows);
  put2(path.join(CH, 'bake-tiles.json'), [...T.keys()].sort());
  console.log(`[narrow-roads-to-hd] baked props moved in with the kerb: ${mv} of ${bake.length}; chunks written ${dirty.size}`);
}
