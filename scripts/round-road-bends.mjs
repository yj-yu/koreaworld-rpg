#!/usr/bin/env node
/**
 * round-road-bends.mjs: redraw the hard corners of class 0 to 3 chunk roads as smooth curves (data step).
 *
 * Problem (2026-12-24): scripts/audit-road-bends.mjs counts 22,814 places in Seoul where a wide road turns in one point,
 *   so kerbs, lane lines and railings fold like a ruler. OSM draws a curve with a point every 20 to 60 m.
 * Rule:
 *   1. Pieces of one road that run on into each other are read as one line. Around every counted corner, up to REACH m
 *      each way, the line is sampled every STEP m and bent as little as possible (least squared curvature) while every
 *      sample stays within TOL of the drawn line, on either side. The curve cuts a little inside the corner and
 *      swells a little outside between corners, which is where the real road runs.
 *   2. It is stored with as few points as keep the turn at each point under about 4 degrees.
 *   3. Points shared with any other road, chunk cuts and road ends keep their place, and the line runs through them. Near a
 *      crossing with another class 0 to 3 road (HOLD m) nothing changes.
 *   4. Left alone: pinned places (scripts/lib/road-pins.mjs), the Seongsu bridge height tiles, Naksan, and ramps that
 *      public/structs/ramp-curves.js already rounds from their exact points, ramps in
 *      scripts/lib/han-approaches.mjs, and roads that hand-fitted paint is tied to (station-paint.js signatures, paint keys).
 *   5. A curve may not put more of the road in a building, over water (ground roads) or on another carriageway than
 *      before. If it does, it is tried with half and a quarter of the room, then the corner is left.
 *      The same holds when it would bring a surveyed lane closer to the kerb.
 *   6. Baked street props (bake.json) beside a moved stretch move with the kerb.
 * Writes chunk files, arch-inst SHA headers, arch-map chunkSha256, manifest bytes, bake.json and its tiles.
 * Run after realign, narrow and widen-roads-to-hd. Afterwards, in this order: build-seoul-bus-lanes, sync-chunk-index --write,
 *   raise-han-levee (until it raises nothing), restore-hills, paint-yards-seoul, build-playgrounds, build-bank-heights --write,
 *   build-deck-ends, build-deck-profiles --write, build-pier-veto, build-hd-elevated, fit-station-crossings --write,
 *   link-map-road-gaps, build-side-roads, build-roundabouts, build-turn-links, build-han-park-trees, resnap-street-props,
 *   build-road-paint --write, build-twin-validation, npm run shaders, then the road and traffic tests.
 *   --ramps also rounds elevated class 0 pieces (their height does not come from the ground) 80 to 200 m from a Han
 *   bridge landing, which road-pins.mjs otherwise keeps; hand-fitted chunks stay kept.
 * Usage: node scripts/round-road-bends.mjs [--ramps] [--dry-run] [--check] [--near=lat,lon,r] [--out=DIR]
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { encodeChunk } from '../src/chunk-format.js';
import { prepareRamp } from '../public/structs/ramp-curves.js';
import { HAN_BRIDGE_PROFILES } from '../src/han-geo.js';
import { STATIONS, SIDE_STREETS } from '../public/structs/station-paint.js';
import { paintKey } from '../public/traffic-ext/paint-key.js';
import { pinTest, hanLandings, PAINT_FIT, SITE_PINS } from './lib/road-pins.mjs';
import { carriageIndex, carriageFraction, isOnCarriageway } from './lib/carriageway-buildings.mjs';
import { loadRoads, chainRoads, chainLine, reader, foldAt, turnAt, pk, H } from './lib/road-bends.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), argv = process.argv.slice(2), arg = n => argv.find(a => a.startsWith('--' + n + '='))?.split('=')[1];
const OUT = arg('out') && path.resolve(arg('out')), DRY = argv.includes('--dry-run'), CHECK = argv.includes('--check');
const REACH = 36, STEP = 2.5, TOL = .8, FAR = 1.1, HOLD = 5, G = 20;
const read = reader(ROOT, OUT), json = f => JSON.parse(read(f)), files = new Map();
const MAN = 'public/chunks/manifest.json', ARCH = 'public/data/arch-map/index.json';
const manifest = json(MAN), O = manifest.origin, pinned = pinTest(ROOT);
const put = (m, k, v) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };
const gk = (i, j) => i * 100003 + j, cell = v => Math.floor(v / G), r1 = v => Math.round(v * 10) / 10;
const near = arg('near')?.split(',').map(Number), NX = near && (near[1] - O.lon) * O.kx, NZ = near && (O.lat - near[0]) * O.kz;
const { chunks, roads } = loadRoads(manifest, read);

// Seongsu bridge height tiles 4_3, 4_4, 5_3 and 5_4, Naksan, the raised crossing tests/road-paint.mjs
// pins to 5 cm, and the Gwanak right turn whose driven line touches the kerb (tests/hd-traffic-near.mjs)
const naksan = [(127.0075 - O.lon) * O.kx, (O.lat - 37.5806) * O.kz];
// distance to a segment and to a drawn line
function segment(x, z, [ax, az], [bx, bz]) { const u = bx - ax, v = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1))); return H(x - ax - u * t, z - az - v * t); }
const off = (x, z, V) => { let d = Infinity; for (let i = 1; i < V.length; i++) d = Math.min(d, segment(x, z, V[i - 1], V[i])); return d; };
const fitted = new Set([...PAINT_FIT, ...SITE_PINS]), RAMPS = argv.includes('--ramps'), landings = hanLandings(ROOT);
const kept = (x, z, ramp) => (ramp ? fitted.has(Math.floor(x / 500) + ',' + Math.floor(z / 500)) || landings.some(([a, b]) => H(a - x, b - z) < 80) : pinned(x, z)) || x >= 4000 && x < 6000 && z >= 3000 && z < 5000 || H(x - naksan[0], z - naksan[1]) < 450 || H(x + 2641, z + 10271) < 60 || H(x + 2078, z - 7873) < 50;
const own = new Set(roads.filter(o => {
  if (o.r.c > 1) return false;
  const P = o.V.map(p => p.slice()), n = JSON.stringify(P);
  prepareRamp(o.r, P, true, HAN_BRIDGE_PROFILES[15] && { ...HAN_BRIDGE_PROFILES[15], ...HAN_BRIDGE_PROFILES[15].decks[0] });
  return JSON.stringify(P) !== n;
}));
// Hand-fitted paint holds only while every road of its chunk is as drawn (the signatures in station-paint.js), and some
// fits name single roads by their paint key. Both keep their line, or the surveyed paint would silently drop out.
const signed = new Set([...Object.keys(STATIONS), ...Object.keys(SIDE_STREETS)]), named = new Set();
for (const d of ['public/structs', 'public/traffic-ext', 'data/roads', 'scripts']) for (const f of fs.readdirSync(path.join(ROOT, d))) if (/\.(m?js|json)$/.test(f))
  for (const [v] of fs.readFileSync(path.join(ROOT, d, f), 'utf8').matchAll(/(?<![\d.])\d{6,10}(?![\d.])/g)) named.add(+v);
// Chunks that scripts/fit-approach-lanes, fit-yeoui-interchange and fit-station-crossings fit point by point
for (const k of '-1,10 -1,13 -1,19 -2,10 -2,12 -2,13 -3,10 -3,12 -3,9 -4,11 -4,12 -4,9 -5,11 -5,7 -5,8 -5,9 -6,10 -6,11 0,19 0,20 1,20 -13,7 -12,7 -3,8'.split(' ')) signed.add(k);
for (const o of roads) if (signed.has(o.c.ck) || named.has(paintKey(o.r.c, o.r.w, o.r.flags, o.r.pts))) own.add(o);
// Ground roads on or beside the Han levee crest: the levee is stamped into the terrain along these exact roads
{
  const crest = new Map();
  for (const l of json('data/hangang/han-levee.json').lines) for (let i = 1; i + 2 < l.length; i += 3) put(crest, gk(cell(l[i]), cell(l[i + 1])), [l[i], l[i + 1]]);
  const by = ([x, z]) => { for (let i = cell(x) - 2; i <= cell(x) + 2; i++) for (let j = cell(z) - 2; j <= cell(z) + 2; j++) if ((crest.get(gk(i, j)) || []).some(p => H(p[0] - x, p[1] - z) < 40)) return true; return false; };
  for (const o of roads) if (!(o.r.flags & 1) && o.V.some((p, i) => by(p) || i && by([(p[0] + o.V[i - 1][0]) / 2, (p[1] + o.V[i - 1][1]) / 2]))) own.add(o);
}
// River ramps whose heights are fitted by hand are looked up by where the worker cuts them, so they keep their line
{
  const near4 = ([x, z], o) => o.V.some((p, i) => i && segment(x, z, o.V[i - 1], p) < 4);
  const ends = [...fs.readFileSync(path.join(ROOT, 'scripts/lib/han-approaches.mjs'), 'utf8').matchAll(/^\s*\['(-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)'/gm)].map(m => m.slice(1).map(Number));
  if (!ends.length) throw Error('No river ramps found in han-approaches.mjs');
  for (const [a, b, c, d] of ends) for (const o of roads) if (o.r.c <= 3 && near4([a, b], o) && near4([c, d], o)) own.add(o);
}

// buildings, water, other carriageways
const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const zi = P[i + 1], zj = P[j + 1]; if (zi > z !== zj > z && x < (P[j] - P[i]) * (z - zi) / (zj - zi) + P[i]) c = !c; } return c; };
const bgrid = new Map();
for (const c of chunks) for (const b of c.dec.buildings) {
  const P = b.pts; if (P.length < 6) continue;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
  for (let x = cell(x0); x <= cell(x1); x++) for (let z = cell(z0); z <= cell(z1); z++) put(bgrid, gk(x, z), P);
}
const inBld = (x, z) => (bgrid.get(gk(cell(x), cell(z))) || []).some(P => pip(x, z, P));
const cover = new Map();
const isWater = (x, z) => {
  const k = Math.floor(x / 1000) + '_' + Math.floor(z / 1000);
  if (!cover.has(k)) cover.set(k, read(`public/chunks/height_${k}.bin`));
  const b = cover.get(k); if (!b) return false;
  const c = b.readUInt16LE(10), n = b.readUInt16LE(12), h = b.readUInt16LE(14);
  const i = Math.round((x - Math.floor(x / 1000) * 1000) / c) + h, j = Math.round((z - Math.floor(z / 1000) * 1000) / c) + h;
  return b[16 + n * n * 2 + j * n + i] === 3;
};
let rgrid;
const level = r => r.flags & 1 ? r.flags & 0x60 | 1 : 0;
const indexRoads = () => { rgrid = new Map(); for (const o of roads) if (o.r.c <= 4) for (let i = 1; i < o.V.length; i++) {
  const [ax, az] = o.V[i - 1], [bx, bz] = o.V[i], hw = o.r.w / 2, s = { o, ax, az, dx: bx - ax, dz: bz - az, hw };
  s.LL = s.dx * s.dx + s.dz * s.dz; if (!s.LL) continue;
  for (let x = cell(Math.min(ax, bx) - hw); x <= cell(Math.max(ax, bx) + hw); x++) for (let z = cell(Math.min(az, bz) - hw); z <= cell(Math.max(az, bz) + hw); z++) put(rgrid, gk(x, z), s);
} };
const onOther = (x, z, own, lv) => (rgrid.get(gk(cell(x), cell(z))) || []).some(s => {
  if (own.has(s.o) || level(s.o.r) !== lv) return false;
  const t = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.LL));
  return H(x - s.ax - s.dx * t, z - s.az - s.dz * t) < s.hw - .2;
});
// How much of the road stands where it should not, per metre of road
function faults(L, hw, mine, lv) {
  const n = [0, 0, 0];
  for (let i = 1; i < L.length; i++) {
    const [ax, az] = L[i - 1], [bx, bz] = L[i], D = H(bx - ax, bz - az), m = Math.max(1, Math.round(D / 2)); if (!D) continue;
    for (let k = 0; k < m; k++) {
      const t = (k + .5) / m, x = ax + (bx - ax) * t, z = az + (bz - az) * t, u = (bx - ax) / D, v = (bz - az) / D, q = D / m;
      for (const o of [-hw, -hw / 2, 0, hw / 2, hw]) {
        const X = x - v * o, Z = z + u * o;
        if (inBld(X, Z)) n[0] += q;
        if (!lv && isWater(X, Z)) n[1] += q;
        if (onOther(X, Z, mine, lv)) n[2] += q;
      }
    }
  }
  return n;
}

// Surveyed lane centres (NGII A2, public/data/hd layer 4), a point every 3 m: traffic follows them, so a curve may not leave
// one closer to the kerb than before. overhang() sums how far lanes with half a car (1.2 m) reach over the drawn edge.
const lanes = new Map();
for (const id of Object.keys(json('public/data/hd/index.json'))) {
  const b = read(`public/data/hd/${id}.bin`); if (!b || b.readUInt32BE(0) !== 0x48445231) continue;
  const W = [4, 3, 5, 5], [ox, oz] = id.split('_').map(v => v * 2000), n = b.readUInt32LE(20);
  let o = 28; for (let k = 0; k < 4; k++) o += 2 * W[k] * b.readUInt32LE(4 + 4 * k);
  for (let i = 0; i < n; i++, o += 12) {
    const [x, z, X, Z] = [0, 2, 4, 6].map((k, j) => b.readInt16LE(o + k) / 10 + (j & 1 ? oz : ox)), l = H(X - x, Z - z), m = Math.max(1, Math.round(l / 3)); if (l < 1) continue;
    for (let q = 0; q < m; q++) { const p = [x + (X - x) * (q + .5) / m, z + (Z - z) * (q + .5) / m, (X - x) / l, (Z - z) / l]; put(lanes, gk(cell(p[0]), cell(p[1])), p); }
  }
}
function lanesOn(L, hw) {
  const R = hw + 1.5, out = new Set();
  for (let i = 1; i < L.length; i++) {
    const [ax, az] = L[i - 1], [bx, bz] = L[i], D = H(bx - ax, bz - az) || 1;
    for (let x = cell(Math.min(ax, bx) - R); x <= cell(Math.max(ax, bx) + R); x++) for (let z = cell(Math.min(az, bz) - R); z <= cell(Math.max(az, bz) + R); z++) for (const p of lanes.get(gk(x, z)) || [])
      if (Math.abs(p[2] * (bx - ax) + p[3] * (bz - az)) > .9 * D && segment(p[0], p[1], L[i - 1], L[i]) < R) out.add(p);
  }
  return [...out];
}
const overhang = (set, L, hw) => set.reduce((n, p) => n + Math.max(0, off(p[0], p[1], L) + 1.2 - hw), 0);

// Least squared curvature with every sample free to move across the line by at most its room.
function relax(S, room) {
  const n = S.length, h = [], N = [], d = new Float64Array(n), P = S.map(p => [p.x, p.z]);
  for (let i = 0; i + 1 < n; i++) h.push(H(S[i + 1].x - S[i].x, S[i + 1].z - S[i].z));
  for (let i = 0; i < n; i++) {
    const a = S[Math.max(0, i - 2)], b = S[Math.min(n - 1, i + 2)], L = H(b.x - a.x, b.z - a.z) || 1;
    N.push([-(b.z - a.z) / L, (b.x - a.x) / L]);
  }
  const R = (k, c) => (P[k + 1][c] - P[k][c]) / h[k] - (P[k][c] - P[k - 1][c]) / h[k - 1];
  for (let it = 0; it < 1500; it++) {
    let most = 0;
    for (let i = 2; i + 2 < n; i++) {
      if (S[i].fixed) continue;
      const [u, v] = N[i], a = 1 / h[i - 1], c = 1 / h[i], w = [a, -a - c, c];
      let g = 0; for (let k = 0; k < 3; k++) g += w[k] * (R(i - 1 + k, 0) * u + R(i - 1 + k, 1) * v);
      const to = Math.max(-room, Math.min(room, d[i] - 1.6 * g / (a * a + (a + c) ** 2 + c * c))), m = to - d[i];
      d[i] = to; P[i][0] += u * m; P[i][1] += v * m; most = Math.max(most, Math.abs(m));
    }
    if (most < 5e-4) break;
  }
  return P;
}
// Few points: extend each chord while it stays within 6 cm of the curve and turns less than `most`.
function thin(P, S, most) {
  const out = [0];
  for (let i = 0; i + 1 < P.length;) {
    let j = i + 1;
    for (let k = i + 2; k < P.length && !S[k - 1].fixed; k++) {
      const x = P[k][0] - P[i][0], z = P[k][1] - P[i][1], L = H(x, z);
      let turn = 0, off = 0;
      for (let q = i + 1; q < k; q++) { turn += turnAt(P[q - 1], P[q], P[q + 1]); off = Math.max(off, Math.abs((P[q][0] - P[i][0]) * z - (P[q][1] - P[i][1]) * x) / L); }
      if (off > .06 || turn > Math.max(most, L > 6 ? 0 : Math.min(.16, .5 / L))) break;
      j = k;
    }
    out.push(i = j);
  }
  return out;
}

const stats = [], shifts = [], dirty = new Set(chunks), drawn = new Map(roads.map(o => [o, o.V]));
let back = 0, passes = 0;
function pass() {
  const stat = { found: 0, done: 0, left: 0, moved: 0, why: { building: 0, water: 0, road: 0, stiff: 0, place: 0, lane: 0 } };
  const { at, chains } = chainRoads(roads);
  indexRoads();
  for (const parts of chains) {
    const w = Math.max(...parts.map(([o]) => o.r.w)), hw = w / 2, lv = level(parts[0][0].r), mine = new Set(parts.map(p => p[0]));
    const P = chainLine(parts, at); if (P.length < 3) continue;
    const ramp = RAMPS && !parts[0][0].r.c && parts.every(([o]) => (o.r.flags & 129) === 129 && (o.r.flags & 0x60) !== 0x60);
    // joins with the road that continues this one at another width are held like ends
    P[0].fixed = P.at(-1).fixed = true;
    let q = 0;
    P.forEach((p, i) => { p.i = i; p.part = q; if (p.cut) q++; p.fixed ||= p.cut || p.shared; p.stop = p.junction || kept(p.x, p.z, ramp) || own.has(parts[p.part][0]) || p.cut && own.has(parts[p.part + 1][0]); });
    const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + H(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z));
    const corner = i => i > 0 && i + 1 < P.length && foldAt(w, [P[i - 1].x, P[i - 1].z], [P[i].x, P[i].z], [P[i + 1].x, P[i + 1].z]);
    const want = [];
    for (let i = 1; i + 1 < P.length; i++) if (corner(i) && !P[i].junction && (!near || H(P[i].x - NX, P[i].z - NZ) < near[2])) {
      stat.found++;
      if (P[i].stop) { stat.left++; stat.why.place++; } else want.push(i);
    }
    if (!want.length) continue;
    // room to work in around each corner, up to the next place that holds still
    const spans = [];
    for (const i of want) {
      let a = Math.max(0, s[i] - REACH), b = Math.min(s.at(-1), s[i] + REACH);
      for (let j = i - 1; j >= 0 && s[j] > a - HOLD; j--) if (P[j].stop) { a = Math.max(a, s[j] + HOLD); break; }
      for (let j = i + 1; j < P.length && s[j] < b + HOLD; j++) if (P[j].stop) { b = Math.min(b, s[j] - HOLD); break; }
      if (a > s[i] - 4 || b < s[i] + 4) { stat.left++; stat.why.stiff++; continue; }
      const last = spans.at(-1);
      if (last && a <= last[1] + 2 && !P.some((p, j) => p.stop && s[j] > last[0] && s[j] < b)) { last[1] = Math.max(last[1], b); last[2].push(i); } else spans.push([a, b, [i]]);
    }
    const edits = [];
    while (spans.length) {
      const span = spans.shift();
      // a span ends on a held point rather than a few centimetres beside it
      for (const k of [0, 1]) { const p = P.find((p, i) => p.fixed && Math.abs(s[i] - span[k]) < 1); if (p) span[k] = s[p.i]; }
      const [a, b, list] = span;
      // samples: every point of the drawn line that lies in the span, and even steps between them
      const S = [], add = (x, z, src) => S.push({ x, z, src, fixed: !!src?.fixed });
      const pt = v => { let j = 1; while (j < P.length - 1 && s[j] < v) j++; const t = (v - s[j - 1]) / (s[j] - s[j - 1] || 1); return [P[j - 1].x + (P[j].x - P[j - 1].x) * t, P[j - 1].z + (P[j].z - P[j - 1].z) * t]; };
      const marks = [a, ...P.filter((p, i) => (p.fixed || list.includes(i)) && s[i] > a + 1e-6 && s[i] < b - 1e-6).map(p => s[p.i]), b];
      const src = v => P.find((p, i) => Math.abs(s[i] - v) < 1e-6);
      marks.forEach((v, k) => {
        if (k) { const u = marks[k - 1], n = Math.max(1, Math.round((v - u) / STEP)); for (let j = 1; j < n; j++) add(...pt(u + (v - u) * j / n)); }
        add(...pt(v), src(v));
      });
      S[0].fixed = S.at(-1).fixed = true;
      if (S.length < 6) { stat.left += list.length; stat.why.stiff += list.length; continue; }
    const line = S.map(p => [p.x, p.z]), base = faults(line, hw, mine, lv), run = lanesOn(line, hw), over = overhang(run, line, hw), most = Math.max(3, Math.min(4.2, 48 / w)) * Math.PI / 180;
      let pick = null, why = 'stiff';
      for (const room of [1, .5, .25]) {
        const C = relax(S, room * Math.min(TOL, w * .12)), keep = thin(C, S, most);
        const N = keep.map(k => ({ x: r1(C[k][0]), z: r1(C[k][1]), src: S[k].src })), bad = faults(C, hw, mine, lv);
        const wrong = bad.findIndex((v, k) => v > base[k] + (k === 2 ? 4 : .5));
        if (wrong >= 0) { why = ['building', 'water', 'road'][wrong]; continue; }
        if (overhang(run, C, hw) > over + .5) { why = 'lane'; continue; }
        // the first and last sample lie on straight stretches of the drawn line, so they need no point of their own
        const T = N.filter((p, k) => p.src?.fixed || k && k < N.length - 1);
        const before = [...P].reverse().find((p, i) => s[p.i] < a - 1e-6), after = P.find((p, i) => s[i] > b + 1e-6);
        const all = [before, ...T, after].filter(Boolean);
        let still = 0; for (let i = 1; i + 1 < all.length; i++) if (foldAt(w, [all[i - 1].x, all[i - 1].z], [all[i].x, all[i].z], [all[i + 1].x, all[i + 1].z])) still++;
        if (still) { why = 'stiff'; if (still >= list.length) continue; }
        pick = { a, b, T, still, S, C };
        break;
      }
      if (list.length > 1 && (!pick || pick.still)) {
        // one tight place should not hold the rest back: part the span at its widest gap between corners and try both
        let g = 1; for (let k = 2; k < list.length; k++) if (s[list[k]] - s[list[k - 1]] > s[list[g]] - s[list[g - 1]]) g = k;
        const mid = (s[list[g - 1]] + s[list[g]]) / 2;
        if (s[list[g]] - s[list[g - 1]] > 10) { spans.unshift([a, mid - 1, list.slice(0, g)], [mid + 1, b, list.slice(g)]); continue; }
      }
      if (!pick) { stat.left += list.length; stat.why[why] += list.length; continue; }
      stat.done += list.length - pick.still; stat.left += pick.still; stat.why.stiff += pick.still;
      edits.push(pick);
    }
    if (!edits.length) continue;
    // rebuild each piece
    const line = [];
    let e = 0;
    for (let i = 0; i < P.length; i++) {
      while (e < edits.length && s[i] >= edits[e].a - 1e-6) { line.push(...edits[e].T); while (i < P.length && s[i] <= edits[e].b + 1e-6) i++; e++; }
      if (i < P.length) line.push({ x: P[i].x, z: P[i].z, src: P[i] });
    }
    const got = parts.map(() => []);
    let k = 0;
    for (const p of line) { const v = p.src?.fixed ? [p.src.x, p.src.z] : [p.x, p.z]; got[k].push(v); if (p.src?.cut) got[++k].push(v); }
    parts.forEach(([o, dir], j) => {
      const V = dir ? got[j] : got[j].reverse();
      if (JSON.stringify(V) === JSON.stringify(o.V)) return;
      if (V.length < 2 || pk(...V[0]) !== pk(...o.V[0]) || pk(...V.at(-1)) !== pk(...o.V.at(-1))) throw Error('Lost an end of a road in ' + o.c.ck);
      stat.moved++;
      o.was ||= o.V; o.V = V; o.r.pts = V.flat();
    });
    for (const { S, C } of edits) S.forEach((p, i) => { const x = C[i][0] - p.x, z = C[i][1] - p.z; if (H(x, z) >= .25) shifts.push([p.x, p.z, x, z, hw, parts[0][0]]); });
  }
  stats.push(stat);
  return stat.moved;
}
// Several passes can add up. A line that ends up more than FAR m from where it was goes back, all pieces.
const drift = (o, was) => Math.max(...o.V.map(p => off(...p, was)), ...was.map(p => off(...p, o.V)));
// A small building can slip between the samples of faults(), so the rule of audit-conflicts.mjs is applied to the result
const standing = () => {
  const g = carriageIndex(chunks.map(c => c.dec.roads)), out = new Set();
  for (const c of chunks) for (const b of c.dec.buildings) if (isOnCarriageway(carriageFraction(g, b.pts), b.h)) out.add(b.pts);
  for (const o of roads) if (o.r.c <= 4 && !(o.r.flags & 1)) for (let i = 1; i < o.V.length; i++) {
    const [ax, az] = o.V[i - 1], [bx, bz] = o.V[i], n = Math.max(1, Math.ceil(H(bx - ax, bz - az) / 1.5));
    for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; for (const P of bgrid.get(gk(cell(x), cell(z))) || []) if (pip(x, z, P)) out.add(P); }
  }
  return out;
};
const stood = standing();
function settle() {
  for (const o of roads) o.was = null;
  // a corner that had no room can get some once its neighbours are round
  do passes++; while (pass() && passes < 40);
  back = 0;
  const hit = [...standing()].filter(P => !stood.has(P)), under = o => !(o.r.flags & 1) && hit.some(P => { for (let i = 0; i < P.length; i += 2) if (off(P[i], P[i + 1], o.V) < o.r.w / 2 + 1) return true; });
  for (const parts of chainRoads(roads).chains) if (parts.some(([o]) => o.was && (drift(o, o.was) > FAR || hit.length && under(o)))) for (const [o] of parts) if (o.was) { back++; o.V = o.was; o.was = null; o.r.pts = o.V.flat(); }
  if (back) shifts.splice(0, shifts.length, ...shifts.filter(q => q[5].V !== drawn.get(q[5])));
  return roads.some(o => o.was);
}
// go on until nothing changes, so a second run has nothing left to do
while (settle() && passes < 40);
let far = 0, added = 0, pieces = 0;
for (const [o, was] of drawn) if (o.V !== was) { pieces++; added += o.V.length - was.length; far = Math.max(far, drift(o, was)); }
const first = stats[0], rest = stats.at(-1);
let raw0 = 0, raw1 = 0;
for (const c of dirty) {
  const rel = 'public/chunks/' + c.f, raw = Buffer.from(encodeChunk(c.dec.tx, c.dec.tz, c.dec.buildings, c.dec.roads));
  if (read(rel).equals(raw)) { dirty.delete(c); continue; }
  raw0 += read(rel).length; raw1 += raw.length; files.set(rel, raw);
}
console.log(`[round-road-bends] hard corners ${first.found} -> ${rest.found} in ${passes} passes; left: pinned or hand-made ${rest.why.place}, no room between fixed points ${rest.why.stiff}, building ${rest.why.building}, water ${rest.why.water}, other road ${rest.why.road}, surveyed lane ${rest.why.lane}`);
console.log(`[round-road-bends] ${pieces} road pieces, ${added >= 0 ? '+' : ''}${added} points, farthest from the drawn line ${far.toFixed(2)} m, ${back} pieces put back; ${dirty.size} chunks, ${raw0} -> ${raw1} bytes`);
if (CHECK) process.exit(dirty.size ? 1 : 0);
if (DRY || !dirty.size) process.exit(0);

const arch = json(ARCH);
for (const c of dirty) {
  const raw = files.get('public/chunks/' + c.f), dg = createHash('sha256').update(raw).digest(), inst = `public/data/arch-inst/${c.dec.tx}_${c.dec.tz}.bin`;
  const ib = read(inst); if (ib) { dg.copy(ib, 16, 0, 32); files.set(inst, ib); }
  if (arch.chunks[c.f]) arch.chunks[c.f].chunkSha256 = dg.toString('hex');
  manifest.chunks[c.ck] = { ...manifest.chunks[c.ck], bytes: raw.length };
}
files.set(ARCH, JSON.stringify(arch));
files.set(MAN, JSON.stringify(manifest));
// street props from the kerb to 7 m behind it follow the nearest moved sample
{
  const grid = new Map();
  for (const q of shifts) put(grid, gk(cell(q[0]), cell(q[1])), q);
  const bake = json('public/chunks/bake.json'), touched = new Set(), tile = r => Math.floor(r[1] / 1e3) + '_' + Math.floor(r[3] / 1e3);
  let moved = 0;
  for (const r of bake) {
    let best = null, bd = Infinity;
    for (let i = cell(r[1]) - 1; i <= cell(r[1]) + 1; i++) for (let j = cell(r[3]) - 1; j <= cell(r[3]) + 1; j++) for (const q of grid.get(gk(i, j)) || []) { const d = H(q[0] - r[1], q[1] - r[3]); if (d < q[4] + 7 && d < bd) { bd = d; best = q; } }
    if (!best || inBld(r[1], r[3]) || inBld(r[1] + best[2], r[3] + best[3])) continue;
    touched.add(tile(r)); r[1] = r1(r[1] + best[2]); r[3] = r1(r[3] + best[3]); touched.add(tile(r)); moved++;
  }
  const size = manifest.chunkSize || 500, key = r => [Math.floor(r[1] / size), Math.floor(r[3] / size)];
  bake.sort((a, b) => { const [ax, az] = key(a), [bx, bz] = key(b); return ax - bx || az - bz || a[0] - b[0] || a[1] - b[1] || a[3] - b[3] || a[2] - b[2] || a[4] - b[4]; });
  const bare = r => typeof r.at(-1) == 'string' ? r.slice(0, -1) : r, T = new Map();
  for (const r of bake) put(T, tile(r), bare(r));
  if ([...touched].some(k => !T.has(k))) throw Error('A prop tile became empty');
  if (moved) {
    files.set('public/chunks/bake.json', JSON.stringify(bake));
    for (const k of touched) files.set(`public/chunks/bake_${k}.json`, JSON.stringify(T.get(k)));
    files.set('public/chunks/bake-tiles.json', JSON.stringify([...T.keys()].sort()));
  }
  console.log(`[round-road-bends] street props moved with the kerb: ${moved} of ${bake.length}`);
}
for (const [rel, body] of files) { const to = path.join(OUT || ROOT, rel); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, body); }
