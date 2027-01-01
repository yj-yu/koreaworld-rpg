// Planting along the paths of Seoul's large city parks (Seoul Forest, Olympic Park, Boramae, Children's Grand Park, Dream Forest) and
//   along the edges of the 2,577 small ones, which were bare lawn with a few trees.
//   What: clipped evergreen hedges (boxwood, Japanese spindle and yew, 0.5 to 0.9 m), azalea beds with low granite kerbs, clipped
//   boxwood balls, silvergrass, pink muhly and liriope drifts, rope and wooden fences round lawns, benches with bins and lamps, notice
//   boards, tree rows and groves (shared street tree pools), and straw wraps (잠복소) on some pine trunks from November to early March.
//   Where: beside the c6 (footway) and c7 (path) ways of the loaded chunks inside seoul-park-boundaries.json, and just inside the outlines of
//   seoul-small-parks.json. No survey of single plants exists, so kinds, spots and sizes are ESTIMATES drawn from a hash of the place: the
//   same spot always gets the same planting. Nothing stands on a way, water, building, solid prop or steep ground.
//   The Han River parks (han-parks.json, outlines and open places from OpenStreetMap) are planted the same way, but as the wide lawns they
//   are: no clipped hedges, more silvergrass and muhly by the paths, groves and single trees on the grass, pitches, pools and car parks kept
//   clear, nothing within 12 m of the waterline. Their trees come from han-park-trees.bin (scripts/build-han-park-trees.mjs) and stand out to
//   1.4 km, because the river leaves the far bank in full view.
//   Apartment estates (seoul-estate-green.bin, scripts/build-estate-green.py): the greenest 10 m points of each estate, as many as the
//   satellite measures for it. Beds and tree rows lie along the slabs. Kinds and single places are estimates here too.
//   The new estates of Imun and Hwigyeong have a plan of their own (public/nature/imun-ground.js, scene.userData.yardPlan): their beds follow the edges of its
//   walks and lawns, their trees its list.
//   Season (plantSeason, dates as in src/season.js): azalea blooms mid to late April, green in summer, bronze in winter; hedges stay green; grasses
//   are green in summer, plumed and pink in October and straw coloured in winter.
//   Drawing: near shrubs are one InstancedMesh, grasses and far shrubs another (half the triangles), with one procedural atlas; only the nearest cast;
//   a type attribute picks hedge, dome or tuft from three positions per vertex, and near plants are drawn as up to four turned copies, so
//   leaves are dense up close and cheap far away. Lamps are one more draw call. Benches, fences, kerbs and boards use the shared box pool.
//   Planning runs 3 ms a frame. Lamps draw their pool of light on the path in the same call (added light, no real light source). Out of the main bundle (sign-extras.js).
import { hash, pip } from './alley-life.js';
import { onPlaza } from './red-road-line.js';
import { steady } from '../props/hill-view.js';
import { boxPool } from './box-pool.js';
import { edgeD, edgeWalk, area, isSmallPark } from './small-parks-seoul.js';
import { bench, bins, board } from './park-furniture.js';
import { onPlot } from '../lib/imun-range.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

export const BIG = ['seoul-forest', 'olympic', 'boramae', 'childrens-grand', 'dream-forest'];
export const T = { hedge: 0, yew: 1, azalea: 2, ball: 3, silver: 4, muhly: 5, liriope: 6 };
const lin = c => c.map(v => v ** 2.2), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const GRANITE = lin([.55, .54, .52]), SOIL = lin([.27, .23, .19]), LOG = lin([.42, .35, .28]), ROPE = lin([.70, .62, .46]);
const STRAW = [lin([.62, .53, .35]), lin([.57, .47, .30]), lin([.66, .57, .39])], CORD = lin([.42, .32, .18]);

// ---- season -------------------------------------------------------------------------------------------------------------------------
//            hedge            yew              azalea           ball             silver           muhly            liriope
const TONE = {
  summer: [[.38, .49, .21], [.28, .42, .21], [.32, .46, .19], [.33, .46, .18], [.46, .58, .28], [.44, .54, .28], [.31, .44, .22]],
  spring: [[.42, .53, .20], [.31, .45, .22], [.40, .52, .21], [.40, .52, .20], [.50, .57, .30], [.50, .54, .30], [.33, .45, .23]],
  autumn: [[.38, .47, .21], [.28, .41, .21], [.44, .31, .16], [.35, .44, .18], [.72, .62, .38], [.84, .52, .62], [.32, .43, .22]],
  bare: [[.40, .45, .26], [.31, .40, .25], [.43, .33, .24], [.40, .44, .24], [.60, .51, .37], [.60, .51, .40], [.36, .44, .26]],
};
const LT = Object.fromEntries(Object.entries(TONE).map(([k, v]) => [k, v.map(lin)]));
const ramp = (d, a, b, c, e) => d <= a || d >= e ? 0 : d < b ? (d - a) / (b - a) : d <= c ? 1 : (e - d) / (e - c);
// { k, bloom: share of azalea in flower 0..1, plume: 0..1 plumes on the silvergrass, straw: trunks wrapped, tones: 7 linear colours }
export function plantSeason(now = Date.now(), q = typeof location < 'u' ? new URLSearchParams(location.search).get('season') : null) {
  const kst = new Date(now + 9 * 36e5), d = Math.floor((kst - Date.UTC(kst.getUTCFullYear(), 0, 1)) / 864e5) + 1;
  if (q === 'blossom') return { k: 'spring', bloom: .1, plume: 0, straw: false, tones: LT.spring };
  if (LT[q]) return { k: q, bloom: q === 'spring' ? 1 : 0, plume: q === 'autumn' ? 1 : q === 'bare' ? .7 : 0, straw: q === 'bare', tones: LT[q] };
  const k = d >= 335 || d < 95 ? 'bare' : d < 125 ? 'spring' : d < 288 ? 'summer' : 'autumn', a = Math.min(1, (d - 288) / 21);
  return {
    k, bloom: ramp(d, 101, 108, 118, 127), plume: d < 85 ? .7 : ramp(d, 255, 275, 340, 460) || 0, straw: d >= 305 || d < 70,
    tones: k === 'autumn' ? LT.summer.map((c, i) => mix(c, LT.autumn[i], a)) : LT[k],
  };
}

// ---- where things stand (pure, tested in tests/park-planting.mjs) ----------------------------------------------------------------------
export function sampler(pts) {
  const S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = S.at(-1);
  return { len, at(s) { let i = 1; while (i < S.length - 1 && S[i] < s) i++; const a = pts[i - 1], b = pts[i], L = S[i] - S[i - 1] || 1, t = (s - S[i - 1]) / L; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / L, (b[1] - a[1]) / L]; } };
}
// what a stretch of path side gets
const MIX = [['hedge', .24], ['azalea', .20], ['yew', .10], ['fence', .13], ['silver', .06], ['muhly', .04], ['liriope', .08], ['balls', .05], ['lawn', .10]];
// what replaces the clipped beds of a city park beside a riverside path
export const TILE = 250;
const ECO = 5150; // west of this line, across Gosanja-ro, Seoul Forest is the ecological wood: paths without clipped beds
export function readTrees(buf) {
  const v = new DataView(buf), out = new Map(); let o = 6;
  for (let t = v.getUint16(4, true); t--;) {
    const i = v.getInt16(o, true), j = v.getInt16(o + 2, true), L = []; let n = v.getUint16(o + 4, true); o += 6;
    for (; n--; o += 8) { const x = i * TILE + v.getUint16(o, true) / 100, z = j * TILE + v.getUint16(o + 2, true) / 100; L.push([x, v.getInt16(o + 4, true) / 100, z, v.getUint8(o + 7) === 1 ? 1 : 0 /* zelkova for every broad crown: one more species is one more draw */, v.getUint8(o + 6) / 10, hash(Math.round(x * 10), Math.round(z * 10)) * 20]); }
    out.set('t' + i + ',' + j, L);
  }
  return out;
}
export const RIVER = { hedge: 'lawn', fence: 'lawn', yew: 'silver', balls: 'lawn', azalea: 'muhly' };
// Apartment estates: clipped beds between the slabs, no fences or tall grass. Rows 11 m apart, every other tree stands.
export const ESTATE = { fence: 'azalea', silver: 'yew', muhly: 'balls' };
const ROW = 11, PACE = 6.5, SHARE = .5;
export function readGreen(buf) {
  const v = new DataView(buf), out = new Map();
  for (let t = v.getUint16(0, true), o = 2; t--; o += 84) out.set('e' + v.getInt16(o, true) + ',' + v.getInt16(o + 2, true), { yaw: v.getUint8(o + 4) / 255 * Math.PI / 2, bits: new Uint8Array(buf, o + 5, 79) });
  return out;
}
// is the 10 m point nearest to x, z of a tile planted? x and z from the tile's north west corner. Points past the edge belong to the next tile
export const greenAt = ({ bits }, x, z) => { const i = Math.min(24, Math.round(x / 10)), j = Math.min(24, Math.round(z / 10)), k = j * 25 + i; return (bits[k >> 3] >> (k & 7) & 1) === 1; };
export const treatOf = h => { for (const [k, w] of MIX) if ((h -= w) < 0) return k; return 'lawn'; };
// stretches of one side: [from, to, treatment, row of trees behind it], 11 to 26 m long with 3 to 5 m openings between (benches stand there)
export function stretches(len, seed) {
  const out = []; let s = 2.5 + 3 * hash(seed, 1), i = 2;
  while (s < len - 5) { const L = 11 + 15 * hash(seed, i), e = Math.min(len - 2.5, s + L); out.push([s, e, treatOf(hash(seed, i + 100)), hash(seed, i + 200) < .5]); s = e + 3 + 2 * hash(seed, i + 300); i++; }
  return out;
}
// distance to the nearest way surface (centre line less half its width) from a grid of segments
export function wayIndex(ways, cell = 16) {
  const G = new Map(), key = (i, j) => i * 65536 + j;
  for (const r of ways) for (let k = 1; k < r.pts.length; k++) {
    const [ax, az] = r.pts[k - 1], [bx, bz] = r.pts[k], h = r.w / 2, g = h + 6, s = [ax, az, bx, bz, h];
    for (let i = Math.floor((Math.min(ax, bx) - g) / cell); i <= Math.floor((Math.max(ax, bx) + g) / cell); i++) for (let j = Math.floor((Math.min(az, bz) - g) / cell); j <= Math.floor((Math.max(az, bz) + g) / cell); j++) { const q = key(i, j); G.has(q) ? G.get(q).push(s) : G.set(q, [s]); }
  }
  return (x, z) => {
    let d = 6;
    for (const [ax, az, bx, bz, h] of G.get(key(Math.floor(x / cell), Math.floor(z / cell))) || []) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z) - h); }
    return d;
  };
}
// smooth noise 0..1 on a 46 m lattice: where the groves are
export function groveAt(x, z) {
  const u = x / 46, v = z / 46, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g);
  return (hash(i, j) * (1 - s) + hash(i + 1, j) * s) * (1 - t) + (hash(i, j + 1) * (1 - s) + hash(i + 1, j + 1) * s) * t;
}
// collects the pieces of one 250 m tile or small park. env: { free(x, z, r) is the ground there usable, H(x, z) ground height, open(x, z) wide lawn or deep wood: lamps and
//   benches by its paths, no hedges, beds or tree rows }
export function planter(env) {
  const out = { fol: [], box: [], lamps: [], trees: [], wraps: [], coll: [] }, occ = new Map(), trunks = new Map();
  const cellOf = (x, z) => Math.floor(x / 4) * 65536 + Math.floor(z / 4);
  const taken = (x, z, r) => { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const o of occ.get(cellOf(x + i * 4, z + j * 4)) || []) if ((o[0] - x) ** 2 + (o[1] - z) ** 2 < (o[2] + r) ** 2) return true; return false; };
  const take = (x, z, r) => { const k = cellOf(x, z); occ.has(k) ? occ.get(k).push([x, z, r]) : occ.set(k, [[x, z, r]]); };
  const trunkNear = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of trunks.get(cellOf(x + i * 4, z + j * 4)) || []) if ((o[0] - x) ** 2 + (o[1] - z) ** 2 < .3) return true; return false; };
  const { free, H } = env, h2 = (x, z, k) => hash(Math.round(x * 10) + k * 7919, Math.round(z * 10));
  const slope = (x, z, tx, tz, d) => Math.atan2(H(x + tx * d, z + tz * d) - H(x - tx * d, z - tz * d), 2 * d);
  const plant = (type, x, z, yaw, sx, sy, sz, sink = .04) => out.fol.push([type, x, H(x, z) - sink, z, yaw, sx, sy, sz, .84 + .32 * h2(x, z, 3)]);
  const frame = (x, z, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw), y = H(x, z); return (lx, ly, lz, sz, col, p) => out.box.push([x + c * lx + s * lz, y + ly, z - s * lx + c * lz, yaw, p || 0, ...sz, col]); };
  const solid = (x, z, yaw, hx, hz, top) => { const c = Math.cos(yaw), s = Math.sin(yaw), P = []; for (const [a, b] of [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]]) P.push(x + c * a + s * b, z - s * a + c * b); const X = [P[0], P[2], P[4], P[6]], Z = [P[1], P[3], P[5], P[7]]; out.coll.push({ pts: new Float32Array(P), x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), top: H(x, z) + top, spark: 0 }); };
  function tree(x, z, pine) {
    if (env.trees) return false; // they are given
    if (env.open?.(x, z) || !free(x, z, 1.1) || taken(x, z, .7)) return false;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of trunks.get(cellOf(x + i * 4, z + j * 4)) || []) if ((o[0] - x) ** 2 + (o[1] - z) ** 2 < 12) return false;
    const r = h2(x, z, 5), h = pine ? 6.5 + r * 5 : 7 + r * 5; take(x, z, .35); const k = cellOf(x, z); trunks.has(k) ? trunks.get(k).push([x, z]) : trunks.set(k, [[x, z]]);
    out.trees.push([x, H(x, z) - .1, z, pine ? 1 : h2(Math.round(x / 60) * 60, Math.round(z / 60) * 60, 9) < .22 ? 2 : 0, h, r * 20]);
    if (pine && h2(x, z, 6) < .55) out.wraps.push([x, H(x, z), z, h, r * 20]);
    return true;
  }
  // one run of planting: line(s) gives [x, z, tx, tz, nx, nz] on the path edge (n points away from the path), s from a to b
  function* run(kind, line, a, b, seed) {
    const at = (s, d) => { const p = line(s); return [p[0] + p[4] * d, p[1] + p[5] * d, Math.atan2(-p[3], p[2]), p]; };
    if (kind === 'hedge' || kind === 'yew') {
      const h = .52 + .36 * hash(seed, 7), w = .5 + .22 * hash(seed, 8);
      let L = []; const end = () => { if (L.length > (env.yard ? 7 : 3)) for (const [x, z, yaw, sl] of L) { plant(T[kind], x, z, yaw, 1.06, h + sl * .3, w, .05 + sl * .3); take(x, z, .3); } L = []; }; // no stubs under 4 m, 8 m in a yard
      for (let s = a + .5; s <= b - .4; s++) { yield; const [x, z, yaw, p] = at(s, .32 + w / 2), sl = Math.abs(slope(x, z, p[2], p[3], .6)); if (!env.open?.(x, z) && free(x, z, w / 2) && !taken(x, z, .3) && sl <= .3) L.push([x, z, yaw, sl]); else end(); }
      end();
    } else if (kind === 'azalea' || kind === 'balls' || kind === 'liriope') {
      const rows = kind === 'azalea' ? 2 + (hash(seed, 9) < .5) : kind === 'balls' ? 1 : 3, step = kind === 'azalea' ? .78 : kind === 'balls' ? 1.35 : .42, deep = kind === 'azalea' ? .72 : .4, D = kind === 'balls' ? 1.2 : rows * deep + .25;
      // the bed lies in 1 m pieces that follow the ground: a piece needs free, fairly even ground over its whole depth, a bed 4 pieces in a row
      const n = Math.floor(b - a), good = []; for (let i = 0; i < n; i++) {
        yield; const [x, z, , p] = at(a + i + .5, .26), [mx, mz] = at(a + i + .5, .26 + D / 2), [ex, ez] = at(a + i + .5, .1 + D), y = H(x, z);
        good.push(!env.open?.(x, z) && free(x, z, .1) && free(mx, mz, .3) && free(ex, ez, .1) && !taken(mx, mz, .3) && Math.abs(H(ex, ez) - y) < .34 * D && Math.abs(slope(x, z, p[2], p[3], .5)) < .24);
      }
      // A yard bed has no kerb, so a short rest of one between paths looks like a dark patch on the paving: 8 pieces there.
      for (let i = 0; i < n;) { let j = i; while (good[j]) j++; if (j - i < (env.yard ? 8 : 4)) good.fill(false, i, j); i = Math.max(i + 1, j); }
      const inBed = s => good[Math.floor(s - a)];
      // granite kerb on the path side and across both ends, dark soil behind it
      for (let i = 0; i < n; i++) {
        if (!good[i]) continue; yield; const s = a + i + .5, [x, z, yaw, p] = at(s, .26), [mx, mz] = at(s, .26 + D / 2);
        if (env.yard) { take(mx, mz, .5); continue; } // in the lawn of an estate, no kerb: from the air it would outlast its plants
        const pit = slope(x, z, p[2], p[3], .5), col = mix(GRANITE, lin([.44, .44, .43]), hash(seed, i + 40));
        out.box.push([x, H(x, z) + .02, z, yaw, 0, 1.0, .18, .12, col, pit]);
        const cross = Math.atan2(H(mx + p[4] * D / 2, mz + p[5] * D / 2) - H(mx - p[4] * D / 2, mz - p[5] * D / 2), D) * (Math.sin(yaw) * p[4] + Math.cos(yaw) * p[5] > 0 ? 1 : -1);
        out.box.push([mx, H(mx, mz) - .01, mz, yaw, 0, 1.03, .07, D, SOIL, pit, cross]);
        for (const e of [-1, 1]) if (!good[i + e]) { const [qx, qz] = at(s + e * .5, .26 + D / 2); out.box.push([qx, H(qx, qz) + .02, qz, yaw, 0, .12, .18, D, col, pit, cross]); }
        take(mx, mz, .5);
      }
      for (let r = 0; r < rows; r++) for (let s = a + .5 + (r % 2) * step / 2; s <= b - .5; s += step) {
        yield; const j = h2(a + s, r, 11 + seed % 97), [x, z, yaw] = at(s + (j - .5) * .2, .26 + (kind === 'balls' ? .6 : .42 + r * deep));
        if (!inBed(s) || trunkNear(x, z)) continue;
        if (kind === 'azalea') plant(T.azalea, x, z, yaw + j * 9, .92 + j * .38, .5 + .22 * h2(x, z, 4) + r * .07, .92 + j * .3);
        else if (kind === 'balls') { const d = .85 + j * .3; plant(T.ball, x, z, j * 9, d, d * .8, d); }
        else plant(T.liriope, x, z, j * 9, .62 + j * .2, .3 + .14 * j, .62 + j * .2);
      }
    } else if (kind === 'silver' || kind === 'muhly') {
      const big = kind === 'silver', step = big ? 1.05 : .72;
      for (let r = 0; r < (big ? 2 : 3); r++) for (let s = a + .6 + (r % 2) * step / 2; s <= b - .6; s += step) {
        yield; const j = h2(s * 3 + a, r, 12 + seed % 89); if (j < .1) continue;
        const [x, z] = at(s + (j - .5) * .4, .75 + r * (big ? 1 : .62) + (j - .5) * .3); if (env.open?.(x, z) || !free(x, z, .4) || taken(x, z, .2)) continue;
        const h = big ? 1.45 + j * .55 : .72 + j * .25; plant(T[kind], x, z, j * 40, big ? 1.15 + j * .3 : .95 + j * .2, h, big ? 1.15 + j * .3 : .95 + j * .2);
      }
    } else if (kind === 'fence') {
      const rope = hash(seed, 13) < .6, n = Math.max(1, Math.round((b - a) / 2)), st = (b - a) / n, hh = rope ? .62 : .72; let last = null;
      for (let i = 0; i <= n; i++) {
        yield; const [x, z, yaw] = at(a + i * st, .4); if (env.open?.(x, z) || !free(x, z, .1) || taken(x, z, .1)) { last = null; continue; }
        const y = H(x, z), f = frame(x, z, yaw);
        f(0, hh / 2 - .05, 0, [.1, hh + .1, .1], LOG); f(0, hh + .012, 0, [.075, .03, .075], LOG);
        if (last) {
          const dx = x - last[0], dz = z - last[1], L = Math.hypot(dx, dz), ya = Math.atan2(-dz, dx);
          for (const k of rope ? [hh - .08, hh - .32] : [hh - .1, hh - .4]) {
            if (rope) for (const q of [.25, .75]) out.box.push([last[0] + dx * q, last[2] + (y - last[2]) * q + k - .04, last[1] + dz * q, ya, 0, L / 2 + .01, .026, .026, ROPE, Math.atan2(y - last[2], L) + (q < .5 ? -.08 : .08)]);
            else out.box.push([last[0] + dx / 2, (y + last[2]) / 2 + k, last[1] + dz / 2, ya, 0, L, .085, .045, LOG, Math.atan2(y - last[2], L)]);
          }
        }
        last = [x, z, y];
      }
    }
  }
  // bench facing the path with a bin and a lamp beside it; only on nearly level ground
  function seat(line, s, seed, wide = true) {
    const p = line(s), f = (d, u) => [p[0] + p[4] * d + p[2] * u, p[1] + p[5] * d + p[3] * u], [x, z] = f(.75, 0), yaw = Math.atan2(-p[4], -p[5]);
    if (!free(x, z, .4) || !free(...f(.75, .9), .3) || !free(...f(.75, -.9), .3) || taken(x, z, .9)) return false;
    let lo = Infinity, hi = -Infinity; for (const u of [-.9, 0, .9]) { const y = H(...f(.75, u)); lo = Math.min(lo, y); hi = Math.max(hi, y); } if (hi - lo > .14) return false;
    bench(frame(x, z, yaw)); take(x, z, .95); solid(x, z, yaw, .85, .3, .8);
    if (wide && hash(seed, 21) < .4) { const [bx, bz] = f(.7, 1.55); if (free(bx, bz, .3) && !taken(bx, bz, .4)) { bins(frame(bx, bz, yaw)); take(bx, bz, .5); solid(bx, bz, yaw, .47, .22, .9); } }
    return true;
  }
  function lamp(line, s) { const p = line(s), x = p[0] + p[4] * .5, z = p[1] + p[5] * .5; if (!free(x, z, .15) || taken(x, z, .2)) return false; out.lamps.push([x, H(x, z), z, Math.atan2(-p[4], -p[5])]); take(x, z, .25); solid(x, z, 0, .07, .07, 4); return true; }
  function sign(line, s) { const p = line(s), x = p[0] + p[4] * .8, z = p[1] + p[5] * .8; if (!free(x, z, .5) || taken(x, z, .8)) return false; const yaw = Math.atan2(-p[4], -p[5]); board(frame(x, z, yaw)); take(x, z, .9); solid(x, z, yaw, .75, .08, 2); return true; }
  // both sides of one park way
  function* way(pts, w) {
    const S = sampler(pts); if (S.len < 9) return;
    const seed = Math.round(pts[0][0] * 10) ^ Math.round(pts[0][1] * 10) * 31 ^ Math.round(S.len * 10);
    for (const sd of [1, -1]) {
      const line = s => { const [x, z, tx, tz] = S.at(s), nx = -tz * sd, nz = tx * sd; return [x + nx * w / 2, z + nz * w / 2, tx, tz, nx, nz]; };
      const R = stretches(S.len, seed + sd * 53);
      // furniture first, in the openings: a bench in most, lamps every 25 m or so on one side, a board at the start of long ways
      if (sd === 1 && S.len > 40) sign(line, 1.6);
      for (let i = 1; i < R.length; i++) { yield; const m = (R[i - 1][1] + R[i][0]) / 2; if (hash(seed + sd, i + 400) < .62) seat(line, m, seed + i); }
      if (sd === 1) for (let s = 6; s < S.len - 2; s += 24) { yield; const p = line(s); if (env.river && (env.lit?.(p[0], p[1]) || out.lamps.some(l => (l[0] - p[0]) ** 2 + (l[2] - p[1]) ** 2 < 256))) continue; /* walk and cycle ways run side by side there */ lamp(line, s) || lamp(line, s + 1.5); }
      for (let i = 0; i < R.length; i++) {
        const [a, b, k0, row] = R[i], kind = env.river ? RIVER[k0] || k0 : k0;
        if (row) for (let s = a + 2, pine = !env.river /* broad crowns by the water */ && hash(seed + sd, i + 500) < .3; s < b; s += 8.5) { yield; const p = line(s + 1.2 * h2(s, i, 17)), d = 3.1 + .7 * h2(s, i, 18); tree(p[0] + p[4] * d, p[1] + p[5] * d, pine); }
        if (!env.only) yield* run(kind, line, a, b, seed + sd * 7 + i * 13);
      }
    }
  }
  // edge of a small park: pieces between openings; P flat outline
  function* edge(P) {
    const seed = Math.round(P[0]) * 31 ^ Math.round(P[1]), W = edgeWalk(P, 1, .1); let i = 0, n = 0, seg = [];
    const parts = []; for (const q of W) { const l = seg.at(-1); if (l && (Math.abs(q[2] - l[2]) > 1e-6 || Math.hypot(q[0] - l[0], q[1] - l[1]) > 1.3)) { parts.push(seg); seg = []; } seg.push(q); } if (seg.length) parts.push(seg);
    for (const L of parts) {
      if (L.length < 5) continue;
      const yaw = L[0][2], nx = Math.sin(yaw), nz = Math.cos(yaw), tx = (L.at(-1)[0] - L[0][0]) / (L.length - 1), tz = (L.at(-1)[1] - L[0][1]) / (L.length - 1), len = L.length - 1;
      const line = s => [L[0][0] + tx * s, L[0][1] + tz * s, tx, tz, nx, nz];
      for (const [a, b, k] of stretches(len + 3, seed + ++i * 71)) { const kind = k === 'silver' || k === 'muhly' ? 'hedge' : k === 'lawn' ? 'azalea' : k; yield* run(kind, line, Math.max(0, a - 1.5), Math.min(len, b - 1.5), seed + ++n * 13); }
    }
    let nl = Math.min(5, 1 + Math.floor(area(P) / 1200)); const st = Math.max(8, Math.floor(W.length / nl)); // a lamp per 1,200 m2
    for (let k = Math.floor(st / 2); k < W.length && nl; k += st) { yield; const [x, z, yaw] = W[k]; if (lamp(() => [x + Math.sin(yaw) * 1.2, z + Math.cos(yaw) * 1.2, 0, 0, Math.sin(yaw), Math.cos(yaw)], 0)) nl--; }
  }
  // groves on the open ground of a rectangle
  function* groves(x0, z0, x1, z1) {
    for (let i = Math.ceil(x0 / 6.5); i * 6.5 < x1; i++) for (let j = Math.ceil(z0 / 6.5); j * 6.5 < z1; j++) {
      const x = i * 6.5 + (hash(i, j) - .5) * 4.4, z = j * 6.5 + (hash(j, i) - .5) * 4.4, g = groveAt(x, z); if (g < .59 || hash(i + 31, j) < .42) continue;
      yield; tree(x, z, !env.river && hash(Math.floor(x / 46) + 5, Math.floor(z / 46)) < .42 !== hash(i, j + 77) < .12);
    }
  }
  // the yards of apartment estates in one tile: beds and tree rows along the slabs. green(x, z): planted ground
  function* estate(x0, z0, yaw, green) {
    const c = Math.cos(yaw), s = Math.sin(yaw), mx = x0 + TILE / 2, mz = z0 + TILE / 2, R = TILE * .71;
    for (let i = Math.ceil(-R / ROW); i * ROW < R; i++) {
      const v = i * ROW, line = u => [mx + c * (u - R) - s * v, mz + s * (u - R) + c * v, c, s, -s, c], seed = Math.round(mx + mz * 31 + i * 97);
      let from = -1;
      for (let u = 0; u <= 2 * R; u += 2) {
        yield; const [x, z] = line(u), on = u + 2 <= 2 * R && x >= x0 && x < x0 + TILE && z >= z0 && z < z0 + TILE && green(x, z);
        if (on && from < 0) from = u;
        if (on || from < 0) continue;
        const a = from, len = u - a; from = -1;
        for (let t = a + 2, n = 0; t < u; t += PACE, n++) if (h2(a + n, v, 21) < SHARE) { const p = line(t + 2.4 * h2(t, v, 22)), d = 2.4 + 3 * h2(t, v, 23); tree(p[0] + p[4] * d, p[1] + p[5] * d, h2(a, v, 24) < .22); }
        if (len < 6) continue;
        for (const [b, e, k] of stretches(len + 5, seed + a)) yield* run(ESTATE[k] || k, line, a + b - 2.5, Math.min(u, a + e - 2.5), seed + a + Math.round(b) * 13);
      }
    }
  }
  // beds just inside the edges [x, z, x, z, ...] of the planted ground of a plan
  function* beds(edges, open) {
    for (const E of edges) {
      const P = []; for (let i = 0; i < E.length; i += 2) P.push([E[i], E[i + 1]]);
      const S = sampler(P), m = S.at(S.len / 2), sd = open(m[0] + m[3] * .8, m[1] - m[2] * .8) ? 1 : -1, seed = Math.round(E[0] * 10) ^ Math.round(E[1] * 10) * 31;
      const line = s => { const [x, z, tx, tz] = S.at(s); return [x, z, tx, tz, tz * sd, -tx * sd]; };
      if (S.len < 9) continue;
      for (const [a, b, k] of stretches(S.len, seed)) yield* run(ESTATE[k] || k, line, a, b, seed + Math.round(a) * 13);
      // a second row behind the first where the ground is deep enough
      const back = s => { const p = line(s); p[0] += p[4] * 2.7; p[1] += p[5] * 2.7; return p; };
      for (const [a, b, k] of stretches(S.len, seed + 5)) if (k !== 'hedge') yield* run(ESTATE[k] || k, back, a, b, seed + Math.round(a) * 17);
    }
    let n = 0; for (const p of out.fol) if (open(p[1], p[3])) out.fol[n++] = p; out.fol.length = n; // none hangs over a walk
  }
  // low shrubs in a group round half of the given trees, one kind to a group
  function* clumps(list) {
    for (const [x, , z] of list) {
      yield; const v = h2(x, z, 31); if (v > .55) continue;
      const kind = ['ball', 'liriope', 'ball', 'azalea'][Math.floor(v / .55 * 4)], n = kind === 'liriope' ? 16 : 9, turn = v * 90;
      for (let i = 0; i < n; i++) {
        const a = turn + i * 2.4, d = .75 + 1.5 * Math.sqrt(i / n), u = x + Math.cos(a) * d, w = z + Math.sin(a) * d, j = h2(u, w, 32), big = kind === 'liriope' ? .6 + j * .25 : .85 + j * .4;
        if (!free(u, w, .4) || taken(u, w, .1)) continue;
        plant(T[kind], u, w, a, big, kind === 'liriope' ? .32 + .14 * j : big * .62, big);
      }
    }
  }
  // trees with known places: keep the ones that stand free of what is here
  for (const t of env.trees || env.also || []) { // also: in a yard, beside the rows made here
    const [x, , z, kind, h, rot] = t; if (!free(x, z, env.trees ? 1.1 : .2)) continue;
    take(x, z, .35); const k = cellOf(x, z); trunks.has(k) ? trunks.get(k).push([x, z]) : trunks.set(k, [[x, z]]);
    out.trees.push(t); if (kind === 1 && h2(x, z, 6) < .55) out.wraps.push([x, H(x, z), z, h, rot]);
  }
  return { out, way, edge, groves, estate, beds, clumps, tree, take, taken, run };
}

// ---- drawing --------------------------------------------------------------------------------------------------------------------------
const rngOf = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// atlas, 4 x 2 tiles of 256: 0 small oval leaves, 1 azalea leaves, 2 azalea flowers, 3 dense foliage, 4 grass, 5 grass with plumes, 6 muhly, 7 liriope
export function drawAtlas(cv) { const steps = atlasSteps(cv, false); let r; do r = steps.next(); while (!r.done); return r.value; }
// The same picture a tile per step. The canvas draws only when read, so a one pixel read after each tile spreads the
// 30 to 40 ms that the whole atlas took on a phone over eight frames (frame-work.js).
export function* atlasSteps(cv, flush = true) {
  cv.width = 1024; cv.height = 512; const g = cv.getContext('2d', { willReadFrequently: true }); if (!g) return null;
  const r = rngOf(7), grey = (v, a = 1) => `rgba(${v * 255 | 0},${v * 255 | 0},${v * 238 | 0},${a})`;
  const leaf = (x, y, a, l, w, v) => { g.save(); g.translate(x, y); g.rotate(a); for (const s of [1, -1]) { g.fillStyle = grey(Math.min(1, v * (s > 0 ? 1 : .8))); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .45, s * w, l, 0); g.closePath(); g.fill(); } g.strokeStyle = grey(Math.min(1, v * 1.2), .7); g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .9, 0); g.stroke(); g.restore(); };
  const tile = (i, f) => { g.save(); g.translate(i % 4 * 256, i >> 2 << 8); g.beginPath(); g.rect(3, 3, 250, 250); g.clip(); f(); g.restore(); if (flush) g.getImageData(i % 4 * 256, i >> 2 << 8, 1, 1); };
  // the finished tile of the top row again at half size, two by two: clipped evergreens have small leaves. The room of tile 4, drawn later, is the scratch paper
  const half = i => { g.drawImage(cv, i * 256 + 4, 4, 248, 248, 0, 256, 128, 128); g.clearRect(i * 256, 0, 256, 256); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g.drawImage(cv, 0, 256, 128, 128, i * 256 + x * 128, y * 128, 128, 128); g.clearRect(0, 256, 128, 128); };
  // sprig cards: twigs from the middle outwards, leaves in pairs (small and oval) or in whorls at the tips (azalea)
  const sprig = (l, w, n, step) => { for (let k = 0; k < n; k++) { const a = k / n * 6.283 + r() * .5, L = l < 20 ? 78 + r() * 30 : 66 + r() * 46; g.strokeStyle = grey(l < 20 ? .58 : .35); g.lineWidth = 2.5; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * L, 128 + Math.sin(a) * L); g.stroke(); for (let t = .18; t <= 1; t += step) for (const s of [1, -1]) leaf(128 + Math.cos(a) * L * t, 128 + Math.sin(a) * L * t, a + s * (.55 + r() * .5), l * (.8 + r() * .4), w, l < 20 ? .42 + .56 * r() : .5 + .42 * t * r() + .18 * t); leaf(128 + Math.cos(a) * L, 128 + Math.sin(a) * L, a, l, w, l < 20 ? .8 : .95); } };
  tile(0, () => sprig(18, 9.5, 19, .085)); half(0); yield;
  tile(1, () => { sprig(38, 12, 6, .13); for (let k = 0; k < 9; k++) { const x = 40 + r() * 176, y = 40 + r() * 176; for (let j = 0; j < 6; j++) leaf(x, y, j * 1.05 + r() * .3, 34, 11, .62 + r() * .36); } }); yield;
  tile(2, () => { for (let k = 0; k < 30; k++) { const x = 32 + r() * 192, y = 32 + r() * 192, a0 = r() * 6, R = 21 + r() * 7; if ((x - 128) ** 2 + (y - 128) ** 2 > 104 ** 2) continue; const v = .72 + r() * .28; for (let j = 0; j < 5; j++) { const a = a0 + j * 1.2566; g.fillStyle = grey(v * (.9 + .1 * (j % 2))); g.beginPath(); g.ellipse(x + Math.cos(a) * R * .5, y + Math.sin(a) * R * .5, R * .58, R * .36, a, 0, 6.3); g.fill(); } g.fillStyle = grey(.45); g.beginPath(); g.arc(x, y, 3.4, 0, 6.3); g.fill(); } }); yield;
  // the 900 leaves in three steps, in the same order (the heaviest tile, 27 ms at once on a slow computer)
  for (let k0 = 0; k0 < 900; k0 += 300) { tile(3, () => { if (!k0) { g.fillStyle = grey(.34); g.fillRect(0, 0, 256, 256); } for (let k = k0; k < k0 + 300; k++) leaf(r() * 256, r() * 256, r() * 6.3, 20 + r() * 10, 9, .46 + .5 * (k / 900) * r()); }); if (k0 === 600) half(3); yield; }
  const blades = (n, wide, spread, lo, hi, tip) => { for (let k = 0; k < n; k++) { const x0 = 128 + (r() - .5) * 60, dx = (r() - .5) * spread, h = lo + r() * (hi - lo), x1 = Math.max(12, Math.min(244, x0 + dx)), v = .55 + r() * .45, droop = Math.abs(dx) * .35; const gr = g.createLinearGradient(0, 252, 0, 252 - h); gr.addColorStop(0, grey(v * .6)); gr.addColorStop(1, grey(v)); g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - wide, 253); g.quadraticCurveTo(x0 + dx * .1 - wide, 252 - h * .8, x1, 252 - h + droop); g.quadraticCurveTo(x0 + dx * .1 + wide, 252 - h * .74, x0 + wide, 253); g.fill(); tip?.(x1, 252 - h + droop, dx, r); } };
  const plume = (x, y, dx) => { const a = -1.57 + dx * .004; for (let k = 0; k < 26; k++) { const t = k / 26, L = 46 * (1 - t), px = x + Math.cos(a) * L, py = y + 26 + Math.sin(a) * L; g.strokeStyle = grey(.86 + r() * .14, .95); g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (r() - .5) * 24 + (dx > 0 ? 5 : -5), py - 10 - r() * 12); g.stroke(); } };
  tile(4, () => blades(46, 2.6, 190, 90, 236)); yield;
  tile(5, () => { blades(36, 2.6, 190, 80, 180); blades(9, 1.6, 150, 190, 238, plume); }); yield;
  tile(6, () => { blades(44, 1.6, 170, 60, 140); for (let k = 0; k < 300; k++) { const x = 128 + (r() - .5) * 190, y = 20 + r() * 120; g.strokeStyle = grey(.8 + r() * .2, .95); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 10, y + 14 + r() * 14); g.stroke(); } }); yield;
  tile(7, () => blades(54, 4.2, 220, 110, 236)); yield;
  // clear pixels take a mid grey so mipmaps do not pull a dark rim into the leaves
  // Read back in four bands, one a step: the whole sheet at once was 30 ms in one frame on a slow computer.
  const img = { width: 1024, height: 512, data: new Uint8ClampedArray(1024 * 512 * 4) };
  for (let b = 0; b < 4; b++) {
    if (b) yield;
    const d = g.getImageData(0, b * 128, 1024, 128).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) d[i] = d[i + 1] = d[i + 2] = 150;
    img.data.set(d, b * 128 * 4096);
  }
  return img;
}
const CARDS = 32;
// one plant: a core and CARDS leaf cards, with the hedge (position), dome (aP1) and tuft (aP2) place of every vertex
// light: the 13 cards that a grass or reed shows, every fourth of the rest and a plain core. For all grasses, and for shrubs beyond the rings that cast
export const isTuft = type => type % 8 > 3.5;
export function plantGeometry(THREE, light = false) {
  const g = new THREE.BufferGeometry(), r = rngOf(11), A = { position: [], normal: [], uv: [], aP1: [], aP2: [], aUv2: [], aCard: [] }, ix = [];
  const core = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), cp = core.attributes.position, cn = core.attributes.normal, cu = core.attributes.uv;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i), y = cp.getY(i) + .5, z = cp.getZ(i), L = Math.hypot(x, y * .8, z) || 1;
    A.position.push(x * 1.0, y * .93, z * .86); A.normal.push(cn.getX(i), cn.getY(i), cn.getZ(i)); A.uv.push(cu.getX(i), cu.getY(i));
    A.aP1.push(x / L * .44, y * .8 / L * .86, z / L * .44); A.aP2.push(0, 0, 0); A.aUv2.push(0, 0); A.aCard.push(.5, 0);
  }
  for (let i = 0; i < core.index.count; i += 3) { const t = [0, 1, 2].map(k => core.index.getX(i + k)); if (t.every(k => cp.getY(k) < -.49)) continue; ix.push(...t); }
  core.dispose();
  const V = (x, y, z) => new THREE.Vector3(x, y, z), faces = []; // hedge faces: 11 on top, 9 on each long side, the rest on the ends
  for (let i = 0; i < CARDS; i++) faces.push(i < 11 ? [0, 1, 0] : i < 20 ? [0, 0, 1] : i < 29 ? [0, 0, -1] : i % 2 ? [1, 0, 0] : [-1, 0, 0]);
  const quad = (c, n, size, tilt, dim, out, roll) => {
    const nn = V(...n).add(V(r() - .5, r() - .3, r() - .5).multiplyScalar(tilt)).normalize(), u = V(Math.cos(roll), Math.sin(roll), .3).cross(nn).normalize(), v = nn.clone().cross(u);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.push(c[0] + (u.x * a + v.x * b) * size / 2 / dim[0], c[1] + (u.y * a + v.y * b) * size / 2 / dim[1], c[2] + (u.z * a + v.z * b) * size / 2 / dim[2]);
  };
  for (let i = 0; i < CARDS; i++) {
    const n = faces[i], base = A.position.length / 3, a = (i % 11 + r()) / 11 - .5, b = r(), roll = r() * 6.3;
    const c = n[1] ? [a, .955, (b - .5) * .86] : n[2] ? [((i - 11) % 9 + r()) / 9 - .5, .1 + .82 * b, n[2] * .46] : [n[0] * .5, .15 + .75 * b, (r() - .5) * .8];
    quad(c, n, .3, 1.1, [1, .7, .6], A.position, roll);
    // dome: spread evenly over the half sphere
    const y = Math.min(.98, (i + .5) / CARDS), q = Math.sqrt(1 - y * y), f = i * 2.39996, dn = [Math.cos(f) * q, y, Math.sin(f) * q];
    quad([dn[0] * .46, .06 + dn[1] * .84, dn[2] * .46], dn, .36, 1.2, [1.05, .62, 1.05], A.aP1, roll);
    // tuft: tall cards fanned round the root; the last ones fold away
    const e = i * 2.39996, cx = Math.cos(e), cz = Math.sin(e), lean = .05 + .42 * r(), W = .34, top = 1.06 - lean * .62 + (r() - .5) * .22, k = i < 13 ? 1 : 0;
    A.aP2.push(...[[-1, 0], [1, 0], [1, 1], [-1, 1]].flatMap(([s, t]) => [k * (cx * (.05 + lean * t) - cz * s * W * (.55 + .75 * t)), k * t * top, k * (cz * (.05 + lean * t) + cx * s * W * (.55 + .75 * t))]));
    const rn = r();
    for (const [s, t] of [[.02, .02], [.98, .02], [.98, .98], [.02, .98]]) { A.normal.push(...n); A.uv.push(s, t); A.aUv2.push(s, t); A.aCard.push(rn, 1); }
    ix.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  for (const [k, v] of Object.entries(A)) g.setAttribute(k, new THREE.Float32BufferAttribute(v, k === 'uv' || k === 'aUv2' || k === 'aCard' ? 2 : 3));
  const first = ix.length - CARDS * 6, corner = (x, y, z) => { for (let i = 0; i < 54; i++) if (cp.getX(i) === x / 2 && cp.getY(i) === y / 2 && cp.getZ(i) === z / 2) return i; };
  // core of the light plant: a frustum of the eight corners without its floor
  const [a, b, c, d, e, f, h, k] = [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]].map(p => corner(...p));
  g.setIndex(!light ? ix : [e, k, h, e, h, f, d, c, h, d, h, k, b, a, e, b, e, f, c, b, f, c, f, h, a, d, k, a, k, e, ...ix.slice(first).filter((_, i) => { const n = Math.floor(i / 6); return n < 13 || n % 4 === 1; })]); return g;
}
const VERT = `attribute float aType;attribute vec3 aP1,aP2;attribute vec2 aUv2,aCard;uniform float uBloom,uPlume,uTime;uniform vec3 uTone[7];varying vec3 vTint;
float pkT(){return mod(aType,8.);}float pkS(){float t=pkT();return t<1.5?0.:t<3.5?1.:2.;}`;
const POS = `float pt=pkT(),ps=pkS();vec3 transformed=ps<.5?position:ps<1.5?aP1:aP2;
if(aType>7.5&&aCard.y<.5)transformed=vec3(0.);
if(ps>1.5)transformed.x+=sin(uTime*1.5+instanceMatrix[3].x*.6+instanceMatrix[3].z*.4)*.045*transformed.y*transformed.y;`;
const UV = `#ifdef USE_MAP
{float t=pkT(),s=pkS(),k;vec2 q=s>1.5?aUv2:uv;float w=fract(aCard.x*7.31+instanceMatrix[3].x*.37);
if(aCard.y<.5)k=3.;else if(s>1.5)k=t>5.5?7.:t>4.5?6.:w<uPlume?5.:4.;else k=t>1.5&&t<2.5?(w<uBloom*.86?2.:1.):0.;
vMapUv=vec2((mod(k,4.)+.012+q.x*.976)*.25,1.-(floor(k/4.)+1.-(.012+q.y*.976))*.5);
#ifndef PK_DEPTH
int i=int(t+.5);vec3 c=uTone[i];float y=s<.5?position.y:s<1.5?aP1.y:aP2.y;
float fl=fract(sin(floor(instanceMatrix[3].x*.11)*12.9898+floor(instanceMatrix[3].z*.11)*78.233)*43758.5453);
vec3 pet=fl<.45?vec3(.80,.09,.32):fl<.72?vec3(.86,.26,.47):fl<.88?vec3(.84,.13,.10):vec3(.92,.84,.84);
if(k==2.)c=pet;else if(aCard.y<.5&&t>1.5&&t<2.5)c=mix(c,pet*.7,uBloom*.7);
if(k==5.&&q.y>.7)c=mix(c,vec3(.47,.41,.32),.75);if(t>4.5&&t<5.5&&q.y<.4)c=mix(c,uTone[4],.6);
vTint=c*(s>1.5?mix(.34,1.12,smoothstep(0.,.75,y)):mix(.6,1.12,smoothstep(0.,.95,y)))*(aCard.y<.5?.95:.9+.25*aCard.x);
#endif
}
#endif`;
const patch = (mat, u, depth) => {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = (depth ? '#define PK_DEPTH 1\n' : '') + VERT + s.vertexShader.replace('#include <begin_vertex>', POS).replace('#include <uv_vertex>', '#include <uv_vertex>\n' + UV)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal;{float s=pkS();objectNormal=s<.5?normalize(normal+vec3(position.x*.3,.5,position.z*.5)):s<1.5?normalize(aP1*vec3(1.,.8,1.)+vec3(0.,.08,0.)):normalize(vec3(aP2.x*.6,1.,aP2.z*.6));}');
    const lod = 'vec2 pd=fwidth(vMapUv*vec2(1024.,512.));diffuseColor.a*=1.+.3*max(0.,.5*log2(max(dot(pd,pd),1.)));\n#include <alphatest_fragment>';
    s.fragmentShader = (depth ? s.fragmentShader : 'varying vec3 vTint;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=vTint;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')).replace('#include <alphatest_fragment>', lod);
  };
  mat.customProgramCacheKey = () => 'park-planting-1' + (depth ? 'd' : '');
  return mat;
};
function lampGeometry(THREE) {
  const parts = [[new THREE.CylinderGeometry(.11, .13, .32, 8), .16, [.16, .17, .17], 0], [new THREE.CylinderGeometry(.045, .07, 3.5, 8), 1.95, [.16, .17, .17], 0], [new THREE.CylinderGeometry(.13, .06, .1, 12), 3.72, [.16, .17, .17], 0],
    [new THREE.CylinderGeometry(.2, .15, .26, 12), 3.9, [.86, .85, .8], 1], [new THREE.CylinderGeometry(.06, .3, .1, 14), 4.08, [.16, .17, .17], 0], [new THREE.CylinderGeometry(6.5, 6.5, .001, 20, 1), .28, [0, 0, 0], 2]]; // the last one is the pool of light on the ground
  const P = [], N = [], C = [], K = [], I = [];
  for (const [g, y, c, k] of parts) { const b = P.length / 3; g.translate(0, y, 0); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) { C.push(...lin(c)); K.push(k); } for (const i of g.index.array) I.push(i + b); g.dispose(); }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['aLit', K, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(I); return g;
}

const YARD = 45; // metres to which the trees of an estate keep their full model. A yard is a wood of single trees
const LIT = [[37.5270228, 126.9325317, 470]]; // yeouido-park-street: lat, lon, reach
const PATH_LAMP = [3.9, .55]; // height of the light in m, strength against a street lamp (estimate)
const SPARSE = .2; // share of the listed riverside trees that is planted, to stay within the frame budget. Raise it when there is room
// the four side planes and the one the camera looks out of, each of unit length, for a point times (x, y, z, 1)
export function viewPlanes(p, w, V) {
  for (let k = 0; k < 5; k++) {
    const sign = k > 3 ? 0 : k & 1 ? -1 : 1, c = k >> 1 & 1, q = k * 4;
    for (let j = 0; j < 4; j++) { V[q + j] = 0; for (let i = 0; i < 4; i++) V[q + j] += (p[i * 4 + 3] + sign * p[i * 4 + c]) * w[j * 4 + i]; }
    const l = Math.hypot(V[q], V[q + 1], V[q + 2]) || 1; for (let j = 0; j < 4; j++) V[q + j] /= l;
  }
  return V;
}
export function inWide(V, x, y, z, ex, ey, ez) {
  const r = -5 - .12 * Math.hypot(x - ex, y - ey, z - ez);
  for (let k = 0; k < 20; k += 4) if (V[k] * x + V[k + 1] * y + V[k + 2] * z + V[k + 3] < r) return false;
  return true;
}
const WRAP = .019, BOW = [.026, .014]; // sleeve radius, and how far the pine's trunk bows aside at chest height, both by tree height
const F = 18; // floats per stored plant: matrix, tint, type
// Is the plant after i, which is left out further off, the next piece of the same hedge or bed? Then this one is drawn twice as long and stands for
// both. Without that a hedge fell apart into a row of single dark boxes 24 m away.
export const joined = (f, i) => i + F < f.length && f[i + 17] < 2.5 && f[i + 17] === f[i + F + 17] && (f[i + 12] - f[i + F + 12]) ** 2 + (f[i + 14] - f[i + F + 14]) ** 2 < 1.4;
// Another street layer may wrap our render hook before the player leaves.
// Keep one forwarding slot per scene and hook, never the old plants behind it.
const hooks = new WeakMap();
function renderSlot(before) {
  const hook = function () {
    before?.apply(this, arguments);
    hook.current?.apply(this, arguments);
  };
  hook.before = before;
  return hook;
}
function bindRender(scene, name, fn) {
  if (!hooks.has(scene)) hooks.set(scene, {});
  const slots = hooks.get(scene);
  if (!slots[name]) scene[name] = slots[name] = renderSlot(scene[name]);
  const hook = slots[name];
  hook.current = fn;
  return () => {
    if (hook.current !== fn) return;
    hook.current = null;
    if (scene[name] === hook) {
      scene[name] = hook.before;
      delete slots[name];
    }
  };
}
export function createParkPlanting({ THREE }, scene, signal, verges) {
  const G = () => globalThis.__game, done = new Map(), wait = new Map(), jobs = new Map(), far = new Map(), Z = [];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let big = [], han = [], hanRaw = null, stand = null, asked = 0, yards = null, small = [], layers = null, lamps = null, pool = null, tex = null, dead = 0, raf = 0, lx = 1e9, lz = 1e9, bx = 1e9, bz = 1e9, ver = 0, seen = -1, told = null, day = '', sea = plantSeason(), glow = null;
  const low = () => { const g = G(); return !!g?.mobile?.lowSpecActive || g?.env?.quality === 'low'; };
  const MAXF = 9000, MAXL = 160, MAXB = 7000, BM = new Float32Array(MAXB * 16), BC = new Float32Array(MAXB * 3);
  const U = { uBloom: { value: 0 }, uPlume: { value: 0 }, uTime: { value: 0 }, uTone: { value: sea.tones.map(c => new THREE.Vector3(...c)) } }, uGlow = { value: 0 }, uDisc = { value: 1 };
  const stats = scene.userData.parkPlanting = { done, areas: 0, plants: 0, boxes: 0, lamps: 0, trees: 0, drawn: 0, maxMs: 0 };
  const applySeason = () => { sea = plantSeason(); U.uBloom.value = sea.bloom; U.uPlume.value = sea.plume; sea.tones.forEach((c, i) => U.uTone.value[i].set(...c)); };
  applySeason();
  const box2 = P => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let k = 0; k < P.length; k += 2) { x0 = Math.min(x0, P[k]); x1 = Math.max(x1, P[k]); z0 = Math.min(z0, P[k + 1]); z1 = Math.max(z1, P[k + 1]); } return { P, x0, z0, x1, z1 }; };
  const get = f => fetch(new URL('data/' + f, document.baseURI), { signal }).then(r => r.json());
  const get2 = f => fetch(new URL('data/' + f, document.baseURI), { signal }).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status));
  let raw = null;
  if (!verges) {
    get('seoul-park-boundaries.json').then(j => { if (!dead) raw = j.parks; }, () => {});
    fetch(new URL('data/han-parks.json', document.baseURI), { signal }).then(r => r.json()).then(j => { if (!dead) hanRaw = j.parks; }, () => {});
    get('seoul-small-parks.json').then(j => { if (!dead) small = j.p.map(([nm, , P], i) => ({ i, nm, ...box2(P) })).filter(p => isSmallPark(p) && !/한강|서울함/.test(p.nm)); }, () => {});
    get2('seoul-estate-green.bin').then(b => { if (!dead) yards = readGreen(b); }, () => {});
  }

  // The atlas is drawn a tile per frame first. Without the frame allowance (tests) it is drawn at once.
  let atlas = null, staging = null, warmed = false;
  function plantLayers() {
    tex = new THREE.DataTexture(null, 1024, 512, THREE.RGBAFormat); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 4;
    const mat = patch(new THREE.MeshLambertMaterial({ map: tex, alphaTest: .42, side: THREE.DoubleSide }), U, false);
    // fill caps both layers together. Stage their F-float rows from opposite
    // ends so either layer may use the entire budget without a second copy.
    const rows = new Float32Array(MAXF * F);
    return [false, true].map(light => {
      const geo = plantGeometry(THREE, light), mesh = new THREE.InstancedMesh(geo, mat, MAXF);
      const L = { mesh, near: 0, n: 0, ring: 0, seen: 0, sent: 0, rows, start: light ? rows.length - F : 0, stride: light ? -F : F };
      mesh.name = light ? 'park-plants-light' : 'park-plants'; mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
      const IBA = mesh.instanceMatrix.constructor; mesh.instanceColor = new IBA( /* not in the app's THREE namespace */ new Float32Array(MAXF * 3), 3);
      geo.setAttribute('aType', new IBA(new Float32Array(MAXF), 1));
      // only the nearest plants cast. The depth material is a patched copy of the renderer's own, made at the first shadow draw (skipped)
      let all = 0; mesh.onBeforeShadow = (r, o, c, l, g, depth) => { all = mesh.count; mesh.count = mesh.customDepthMaterial ? L.near : 0; if (!mesh.customDepthMaterial && depth?.isMeshDepthMaterial) { const m = depth.clone(); m.map = tex; m.alphaTest = .42; m.side = THREE.DoubleSide; mesh.customDepthMaterial = patch(m, U, true); } }; mesh.onAfterShadow = () => { mesh.count = all; };
      mesh.onBeforeRender = () => { U.uTime.value = performance.now() / 1000 % 1000; };
      return L;
    });
  }
  function build() {
    const work = globalThis.__koopWork;
    if (!atlas) {
      const cv = document.createElement('canvas');
      atlas = work ? { img: undefined } : { img: drawAtlas(cv) };
      if (work) {
        staging ||= plantLayers();
        atlas.steps = atlasSteps(cv);
        work.run(atlas.steps).then(img => { if (!dead) atlas.img = img; }, () => { if (!dead) atlas.img = null; });
      }
    }
    const img = atlas.img; if (img === undefined) return false; atlas = null; if (!img) return false;
    layers = staging || plantLayers(); staging = null;
    tex.image.data = new Uint8Array(img.data.buffer);
    // DataTexture rows start at v = 0: flip them so tile row 0 is on top, as the shader expects
    const w = 4096, d = tex.image.data, t = new Uint8Array(w); for (let a = 0, b = 511; a < b; a++, b--) { t.set(d.subarray(a * w, a * w + w)); d.copyWithin(a * w, b * w, b * w + w); d.set(t, b * w); }
    tex.needsUpdate = true;
    // post and light pool in one draw: colour is added as it is, alpha 1 covers (post), alpha 0 only adds (pool, thrown away by day)
    const lm = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor }); lm.onBeforeCompile = s => { s.uniforms.uGlow = uGlow; s.uniforms.uDisc = uDisc; s.vertexShader = 'attribute float aLit;varying float vLit;varying vec2 vPool;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit=aLit;vPool=position.xz/6.5;'); s.fragmentShader = 'uniform float uGlow,uDisc;varying float vLit;varying vec2 vPool;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'if(vLit>1.5){float r2=dot(vPool,vPool);if(uGlow*uDisc<.02||r2>=1.)discard;outgoingLight=vec3(1.,.82,.6)*uGlow*.3*pow(1.-r2,2.)*(.3+.7/(1.+5.*r2));diffuseColor.a=0.;}\n#include <opaque_fragment>').replace('#include <fog_fragment>', 'if(vLit<1.5){\n#include <fog_fragment>\n}').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=step(.5,vLit)*uGlow*vec3(2.2,1.75,1.2);'); };
    lm.customProgramCacheKey = () => 'park-lamp-3';
    lamps = new THREE.InstancedMesh(lampGeometry(THREE), lm, MAXL); lamps.name = 'park-path-lamps'; lamps.count = 0; lamps.frustumCulled = false;
    pool = boxPool(THREE, scene);
    return true;
  }
  // steps that stand a list of trees in the shared pools, 125 m at a time, and what takes them away again
  function growing(list, share = .34, reach) {
    // phones plant one tree in three (the same ones every time). By the river every device plants one in five for now, see SPARSE
    const free = [], at = [], tiles = new Map(), st = G().streamer, few = share < .3 || low();
    for (const t of list) { if (few && hash(Math.round(t[0]), Math.round(t[2])) > share) continue; at.push(t[0], t[2]); const k = t[3] + ',' + Math.floor(t[0] / 125) + ',' + Math.floor(t[2] / 125); tiles.has(k) ? tiles.get(k).push(t) : tiles.set(k, [t]); }
    const tr = [...tiles.values()].map(L => () => {
      const m = new Float32Array(L.length * 16), b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      L.forEach((t, i) => { M.compose(V.set(t[0], t[1], t[2]), Q.setFromAxisAngle(UP, t[5]), S.set(t[4], t[4], t[4])).toArray(m, i * 16); b[0] = Math.min(b[0], t[0]); b[1] = Math.min(b[1], t[1]); b[2] = Math.min(b[2], t[2]); b[3] = Math.max(b[3], t[0]); b[4] = Math.max(b[4], t[1] + t[4]); b[5] = Math.max(b[5], t[2]); });
      if (st.addTrees) free.push(st.addTrees(['zelk', 'pine', 'gink'][L[0][3]], m, [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2, Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2 + 5], reach));
    });
    return { free, tr, at };
  }
  // turn a finished plan into flat arrays and plant its trees
  function pack(o, x, z, river) {
    const f = new Float32Array(o.fol.length * F), pack1 = (L, st) => { const b = new Float32Array(L.length * st); L.forEach((p, i) => { E.set(p[4], p[3], p[9] || 0); Q.setFromEuler(E); if (p[10]) Q.multiply(new THREE.Quaternion().setFromAxisAngle(V.set(1, 0, 0), -p[10])); M.compose(V.set(p[0], p[1], p[2]), Q, S.set(p[5], p[6], p[7])).toArray(b, i * st); b.set(p[8], i * st + 16); }); return b; };
    o.fol.forEach((p, i) => { M.compose(V.set(p[1], p[2], p[3]), Q.setFromAxisAngle(UP, p[4]), S.set(p[5], p[6], p[7])).toArray(f, i * F); f[i * F + 16] = p[8]; f[i * F + 17] = p[0]; });
    // straw mats: three turned boxes make a twelve sided sleeve, two cords hold it
    const w = []; for (const [ax, ty, az, h, rot] of o.wraps) { const r = h * WRAP, c = Math.cos(rot) * h, d = Math.sin(rot) * h, tx = ax + c * BOW[0] + d * BOW[1], tz = az - d * BOW[0] + c * BOW[1]; for (let k = 0; k < 3; k++) { w.push([tx, ty + 1.35, tz, rot + k * 1.047, 0, r, .46, r * 1.732, STRAW[k]]); for (const y of [1.2, 1.5]) w.push([tx, ty + y, tz, rot + k * 1.047, 0, r + .015, .022, r * 1.732 + .015, CORD]); } }
    const { free, tr, at } = growing(o.trees, river === true ? SPARSE : undefined, river === 'estate' ? YARD : undefined);
    const lm = new Float32Array(o.lamps.length * 4); o.lamps.forEach((p, i) => lm.set(p, i * 4));
    if (o.coll.length) G().streamer.collider.extra.push(...o.coll);
    return { x, z, f, b: pack1(o.box, 19), w: pack1(w, 19), l: lm, free, tr, coll: o.coll, nt: o.trees.length, river, at };
  }
  function drop(k) { const d = done.get(k); if (!d) return; done.delete(k); for (const f of d.free) f(); const ex = G()?.streamer?.collider?.extra; if (ex && d.coll.length) { const s = new Set(d.coll); let n = 0; for (let i = 0; i < ex.length; i++) if (!s.has(ex[i])) ex[n++] = ex[i]; ex.length = n; } ver++; }
  function* work(job) {
    const g = G(), st = g.streamer, coll = st.collider, { x0, z0, x1, z1 } = job, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const near2 = [...st.roadWaysAround(cx, cz, Math.max(x1 - x0, z1 - z0) / 2 + 30)], wayD = wayIndex(near2); yield;
    const plan = job.plan, green = job.yard && ((x, z) => plan?.covers(x, z) ? plan.open(x, z) : !!job.yard.bits && greenAt(job.yard, x - x0, z - z0)), inside = verges?.inside || green || (job.P ? (x, z) => pip(x, z, job.P) : (x, z) => { for (const p of job.parks) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && pip(x, z, p.P) && edgeD(x, z, p.P) > 3) return true; return false; });
    // beside the river: off the waterline, the pitches and pools, and out from under the bridges
    const river = !!job.parks?.some(p => p.holes), holes = river ? job.parks.flatMap(p => p.holes || []) : null, deck = river && g.hanRiver?.deckHeightAt, WET = [[12, 0], [-12, 0], [0, 12], [0, -12]];
    const riverside = (x, z, r) => {
      for (const h of holes) if (x > h.x0 - r && x < h.x1 + r && z > h.z0 - r && z < h.z1 + r && (pip(x, z, h.P) || edgeD(x, z, h.P) < r + .5)) return false;
      for (const [a, b] of WET) if (g.coverAt(x + a, z + b) === 3) return false;
      if (deck) for (const [a, b] of r > 1 ? [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]] : [[0, 0]]) if (deck(x + a, z + b) > -1e3) return false;
      return true;
    };
    // The woods of Seoul Forest are sown from the satellite picture (scripts/fit-seoul-forest.mjs): hedges, lamps and benches here, no groves
    const forest = !!job.parks?.length && job.parks.every(p => p.id === 'seoul-forest');
    const COVER = job.P || green ? null : forest ? { 1: 1, 2: 1, 32: 1 } : { 1: 1, 2: 1, 5: 1 }, at = { x: 0, z: 0 };
    const free = (x, z, r) => {
      if (onPlaza(x, z)) return false; // Hongdae's paved plaza is a park on the map, red-road.js furnishes it
      if (!job.P && (x < x0 || x >= x1 || z < z0 || z >= z1)) return false; // a way crosses tiles: each tile keeps its own part
      // the plan knows its walks better than the map does
      if (plan?.covers(x, z)) { if (!plan.open(x, z) || r > .25 && !(plan.open(x + r, z) && plan.open(x - r, z) && plan.open(x, z + r) && plan.open(x, z - r))) return false; }
      else if (wayD(x, z) < r + (verges ? 1.65 : .12) || !inside(x, z)) return false;
      if (COVER) { if (!COVER[g.coverAt(x, z)]) return false; for (let k = 0; k < 4; k++) if (g.coverAt(x + (k === 0 ? 5 : k === 1 ? -5 : 0), z + (k === 2 ? 5 : k === 3 ? -5 : 0)) === 3) return false; } else if (g.coverAt(x, z) === 3) return false;
      if (river && !riverside(x, z, r)) return false;
      if (coll.kindAt(x, z) || (g.wadeAt?.(x, z, true) ?? null) !== null) return false; // the Cheonggyecheon plants its own banks
      at.x = x; at.z = z; return !coll.hits(at, r + .1);
    };
    // The Yeouido street model brings tall lamps of its own.
    const own = river && LIT.map(([la, lo, r]) => { const { lat, lon, kx, kz } = g.manifest.origin; return [(lo - lon) * kx, (lat - la) * kz, r]; }), lit = (x, z) => own.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2]);
    const pl = planter({ free, open: forest ? (x, z) => x < ECO || g.coverAt(x, z) !== 2 : null, H: (x, z) => g.heightAt(x, z), lit, river, yard: !!green, trees: river ? stand?.get(job.k) || [] : null, also: plan?.trees(x0, z0, x1, z1) });
    if (plan) { yield* pl.beds(plan.edges(x0, z0, x1, z1), plan.open); yield* pl.clumps(plan.trees(x0, z0, x1, z1)); }
    if (verges) yield* verges.plant(pl, near2, x0, z0, TILE);
    else if (job.P) { for (const [x, z, r] of job.taken) if (r !== 8) pl.take(x, z, r === 3 ? .15 : r * .62); yield* pl.edge(job.P); }
    else if (green) { if (job.yard.bits) yield* pl.estate(x0, z0, job.yard.yaw, plan ? (x, z) => !plan.covers(x, z) && green(x, z) : green); }
    else {
      for (const r of near2) if ((r.c === 6 || r.c === 7) && !r.bridge && r.pts.length > 1) yield* pl.way(r.pts, r.w);
      if (!forest) yield* pl.groves(x0, z0, x1, z1);
    }
    return pl.out;
  }

  const pump = () => {
    raf = 0; const t0 = performance.now(); let more = false;
    for (const [k, j] of jobs) {
      let r; do r = j.gen.next(); while (!r.done && performance.now() - t0 < 3);
      if (!r.done) { more = true; break; }
      if (!j.out) { j.out = r.value; j.gen = { next: () => ({ done: true }) }; more = true; break; } // flatten it in the next frame
      jobs.delete(k); done.set(k, pack(j.out, (j.x0 + j.x1) / 2, (j.z0 + j.z1) / 2, j.yard ? 'estate' : !!j.parks?.some(p => p.holes))); ver++; more = true; break;
    }
    // trees go in a tile at a time
    if (!more) for (const d of [...done.values(), ...far.values()]) if (d.tr.length) { d.tr.pop()(); more = true; break; }
    stats.maxMs = Math.max(stats.maxMs, performance.now() - t0);
    if (more && !dead) raf = nextTurn(pump);
  };
  // How far the nearest riverside tree is. street-trees.js draws its costly branches closer in there: a park holds far more trees than a street
  scene.userData.riverTree = (x, z) => {
    let q = Infinity;
    for (const d of [...done.values(), ...far.values()]) if (d.river !== false) for (let i = 0; i < d.at.length; i += 2) q = Math.min(q, (d.at[i] - x) ** 2 + (d.at[i + 1] - z) ** 2);
    return Math.sqrt(q);
  };
  // start planning a place once its ground, roads and props have been there for three seconds
  function want(k, job) { if (done.has(k) || jobs.has(k)) return; const n = (wait.get(k) || 0) + 1; wait.set(k, n); if (n < 4) return; wait.delete(k); job.gen = work(job); jobs.set(k, job); }
  // The trees of the river parks stand from the list alone until the tile is planned. Then the planned ones take over.
  // A stand that is up stays up to 1,550 m also when the picture quality drops, so nothing blinks.
  function standBy(px, pz) {
    const RT = low() ? 700 : 1400, by = (x0, z0, x1, z1, d) => px > x0 - d && px < x1 + d && pz > z0 - d && pz < z1 + d;
    if (!stand) { if (!asked && han.some(p => by(p.x0, p.z0, p.x1, p.z1, RT + TILE))) { asked = 1; fetch(new URL('data/han-park-trees.bin', document.baseURI), { signal }).then(r => r.arrayBuffer()).then(b => { if (!dead) stand = readTrees(b); }, () => { asked = 0; }); } return; }
    for (const [k, L] of stand) {
      const [x0, z0] = k.slice(1).split(',').map(v => v * TILE), d = done.get(k), here = by(x0, z0, x0 + TILE, z0 + TILE, far.has(k) ? 1550 : RT), planned = d && !d.tr.length;
      if (here && !planned && !far.has(k) && !d) far.set(k, growing(L, SPARSE));
      else if (far.has(k) && (planned || !here)) { for (const f of far.get(k).free) f(); far.delete(k); }
    }
    stats.far = far.size;
  }
  function scan(g, px, pz) {
    const st = g.streamer, R = 215, TL = TILE, C = Math.floor;
    if (raw && !big.length && g.manifest?.origin) { const { lat, lon, kx, kz } = g.manifest.origin; big = raw.filter(p => BIG.includes(p.id)).flatMap(p => p.rings.map(r => ({ ...box2(r.flatMap(([la, lo]) => [(lo - lon) * kx, -(la - lat) * kz])), id: p.id }))); }
    if (hanRaw && !han.length && g.manifest?.origin) {
      const { lat, lon, kx, kz } = g.manifest.origin, world = L => { const o = []; for (let i = 0; i < L.length; i += 2) o.push((L[i + 1] - lon) * kx, (lat - L[i]) * kz); return box2(o); };
      han = hanRaw.flatMap(p => { const holes = p.h.map(world); return p.o.map(o => ({ ...world(o), holes })); });
    }
    standBy(px, pz);
    for (let i = C((px - R) / TL); i <= C((px + R) / TL); i++) for (let j = C((pz - R) / TL); j <= C((pz + R) / TL); j++) {
      const k = 't' + i + ',' + j, ek = 'e' + i + ',' + j, plan = !verges && onPlot(i * TL, j * TL, i * TL + TL, j * TL + TL) && scene.userData.yardPlan, yard = plan === undefined || plan && !plan.ready ? null : yards?.get(ek) || plan && yards; if (done.has(k) && (!yard || done.has(ek))) continue;
      const x0 = i * TL, z0 = j * TL, x1 = x0 + TL, z1 = z0 + TL, by = p => p.x1 > x0 && p.x0 < x1 && p.z1 > z0 && p.z0 < z1;
      const parks = [...big, ...han].filter(by), park = verges || parks.length && (stand || !parks.some(p => p.holes)); if (!park && !yard) continue;
      // every chunk within 40 m must be in, so that a tile always sees the same ways
      let ok = true; for (let tx = C((x0 - 40) / 500); tx <= C((x1 + 40) / 500); tx++) for (let tz = C((z0 - 40) / 500); tz <= C((z1 + 40) / 500); tz++) if (st.roadsOfChunk(tx, tz, true) === null) ok = false;
      if (!ok || st.collider.warmAt?.(x0 + TL / 2, z0 + TL / 2, 3) === false) continue;
      if (park) want(k, { k, x0, z0, x1, z1, parks });
      if (yard) want(ek, { k: ek, x0, z0, x1, z1, yard, plan: plan || null });
    }
    const tk = scene.userData.smallParkTaken; if (tk) for (const p of small) { if (Math.max(p.x0 - px, px - p.x1, 0) > 230 || Math.max(p.z0 - pz, pz - p.z1, 0) > 230 || !tk.has(p.i)) continue; want('p' + p.i, { ...p, taken: tk.get(p.i) }); }
    for (const [k, d] of done) if (Math.abs(d.x - px) > 560 || Math.abs(d.z - pz) > 560) drop(k);
  }
  // copy what is near into the mesh, nearest rings first; up to four turned copies of a plant close by
  const RING = [15, 38, 95, 170], RLOW = [9, 24, 40, 58], RYARD = [9, 24, 40, 40], COPY = [3, 2, 1, 1], CLOW = [2, 1, 1, 1], SGN = [[1, 1], [-1, -1], [1, -1], [-1, 1]];
  function fill(px, pz) {
    const lo = low(), rs = lo ? RLOW : RING, cap = lo ? 1500 : MAXF;
    let n = 0; for (const L of layers) L.n = 0;
    for (let k = 0; k < 4; k++) {
      for (const d of done.values()) {
        const thin = lo || d.river, near = d.river === 'estate' ? RYARD : d.river ? RLOW : rs, copies = thin ? CLOW : COPY, a = k ? near[k - 1] ** 2 : -1, b = near[k] ** 2;
        const f = d.f; for (let i = 0; i < f.length && n < cap; i += F) {
          const q = (f[i + 12] - px) ** 2 + (f[i + 14] - pz) ** 2; if (q <= a || q > b) continue;
          if (thin && k > 1 && i / F & 1) continue; // every other plant beyond 24 m
          const w = k > 1 || isTuft(f[i + 17]) ? 1 : 0, L = layers[w], m = L.rows, long = thin && k > 1 && joined(f, i);
          for (let e = 0; e < copies[k] && n < cap; e++, n++, L.n++) {
            const o = L.start + L.n * L.stride, s = SGN[e][0], t = SGN[e][1];
            for (let j = 0; j < 16; j++) m[o + j] = f[i + j] * (j < 4 ? s : j > 7 && j < 12 ? t : 1);
            if (long) for (let j = 0; j < 3; j++) { m[o + j] *= 2; m[o + 12 + j] = (f[i + 12 + j] + f[i + F + 12 + j]) / 2; }
            m[o + 16] = f[i + 16]; m[o + 17] = f[i + 17] + (e ? 8 : 0);
          }
        }
      }
      if (k === (lo ? 0 : 1)) for (const L of layers) L.ring = L.n;
    }
    stats.drawn = n;
    eye = null; // sort them again before the next picture
    for (const { mesh, n } of layers) {
      if (n && !mesh.parent) scene.add(mesh); else if (!n && mesh.parent) mesh.removeFromParent();
    }
    let l = 0; const la = lamps.instanceMatrix.array, lr = lo ? 90 : 220;
    for (const d of done.values()) for (let i = 0; i < d.l.length && l < MAXL; i += 4) { const L = d.l, r = d.river ? Math.min(lr, 110) : lr; /* further off only the lit head shows, from the light map */ if ((L[i] - px) ** 2 + (L[i + 2] - pz) ** 2 > r * r) continue; M.makeRotationY(L[i + 3]).setPosition(L[i], L[i + 1], L[i + 2]).toArray(la, l++ * 16); }
    lamps.count = l; lamps.instanceMatrix.needsUpdate = true; if (l && !lamps.parent) scene.add(lamps); else if (!l && lamps.parent) lamps.removeFromParent();
  }
  // What the camera sees goes to the front of the buffers, the nearest rings (they cast) first. The view is taken wider than it is: by 5 m, for the
  // shadows that fall into it, and by an eighth of the distance, so that the order holds until the camera has turned 3 degrees or gone 2 m.
  let eye = null; const view = new Float64Array(20);
  function toFront(camera) {
    const p = steady(camera), w = camera.matrixWorldInverse.elements, at = camera.matrixWorld.elements;
    if (eye) {
      let turn = 0, zoom = 0; for (let i = 0; i < 11; i++) turn = Math.max(turn, Math.abs(w[i] - eye.w[i])); for (let i = 0; i < 16; i++) zoom = Math.max(zoom, Math.abs(p[i] - eye.p[i]));
      if (turn < .05 && zoom < .01 && Math.hypot(at[12] - eye.x, at[13] - eye.y, at[14] - eye.z) < 2) return;
    }
    eye = { w: w.slice(), p: p.slice(), x: at[12], y: at[13], z: at[14] };
    viewPlanes(p, w, view);
    for (const L of layers) {
      const { mesh, rows: m, n } = L, M1 = mesh.instanceMatrix, C1 = mesh.instanceColor, T1 = mesh.geometry.attributes.aType; let a = 0, b = n;
      for (let i = 0, q = L.start; i < n; i++, q += L.stride) {
        const o = inWide(view, m[q + 12], m[q + 13], m[q + 14], eye.x, eye.y, eye.z) ? a++ : --b;
        for (let j = 0; j < 16; j++) M1.array[o * 16 + j] = m[q + j];
        const tint = m[q + 16]; C1.array[o * 3] = tint; C1.array[o * 3 + 1] = tint; C1.array[o * 3 + 2] = tint; T1.array[o] = m[q + 17];
        if (i === L.ring - 1) L.near = a;
      }
      if (!L.ring) L.near = 0;
      L.seen = a; L.sent = n;
      for (const at of [M1, C1, T1]) { at.clearUpdateRanges(); if (n) { at.addUpdateRange(0, n * at.itemSize); at.needsUpdate = true; } }
    }
  }
  function prepare(renderer, target, camera) {
    // The two beds share a shader. Link it while the atlas is drawn, using the
    // world lights and output, before either mesh is attached to the scene.
    if (staging && !dead && !warmed && camera === G()?.camera && renderer?.isWebGLRenderer && renderer.worldPass) {
      const output = renderer.getRenderTarget();
      if (output && !output.isXRRenderTarget && renderer.extensions.has('KHR_parallel_shader_compile')) {
        warmed = true;
        try { renderer.compile(staging[0].mesh, camera, scene); }
        catch (error) { console.warn('Park plant warmup skipped', error); }
      }
    }
    if (!layers) return;
    // a mirror, or a picture for the phone, looks elsewhere: it gets all of them
    const own = camera === G()?.camera; if (own || !eye) toFront(camera);
    for (const L of layers) L.mesh.count = own ? L.seen : L.n;
  }
  // The WebGPU renderer (it alone has drawsLists) does not ask for the shadow's own count, and draws the shadows before the picture.
  // Between two pictures the lists are therefore whole, and every plant casts.
  function restore(renderer) {
    if (layers && renderer?.drawsLists !== undefined) for (const L of layers) L.mesh.count = L.sent;
  }
  const unprepare = bindRender(scene, 'onBeforeRender', prepare);
  const unrestore = bindRender(scene, 'onAfterRender', restore);
  function fillBoxes(px, pz) {
    const lo = low(), cap = lo ? 1500 : MAXB, rs = lo ? [30, 70] : [55, 150]; let n = 0;
    for (let k = 0; k < 2; k++) { const a = k ? rs[0] ** 2 : -1, b = rs[k] ** 2; for (const d of done.values()) for (const L of sea.straw ? [d.b, d.w] : [d.b]) for (let i = 0; i < L.length && n < cap; i += 19) { const q = (L[i + 12] - px) ** 2 + (L[i + 14] - pz) ** 2; if (q <= a || q > b) continue; for (let j = 0; j < 16; j++) BM[n * 16 + j] = L[i + j]; BC[n * 3] = L[i + 16]; BC[n * 3 + 1] = L[i + 17]; BC[n * 3 + 2] = L[i + 18]; n++; } }
    pool.set('park-planting', BM, BC, n); stats.boxes = n;
  }
  const tick = setInterval(() => {
    if (dead) return; const g = G(), P = g?.st?.pos, st = g?.streamer; if (!P || !st?.collider?.kindAt || !st.roadsOfChunk) return;
    scan(g, P.x, P.z); if (jobs.size || [...done.values(), ...far.values()].some(d => d.tr.length)) raf ||= nextTurn(pump);
    const d = new Date().toDateString(); if (d !== day) { day = d; applySeason(); ver++; }
    glow ||= scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow || null; if (glow) uGlow.value = glow.value;
    // Where the street light map is on, the lamps light the ground, plants and people through it and the painted disc rests.
    uDisc.value = +!g.streetlights?.mapped;
    if (!layers && (!done.size || !build())) return;
    const fresh = ver !== seen; seen = ver;
    if (fresh || Math.hypot(P.x - lx, P.z - lz) > 6) { lx = P.x; lz = P.z; fill(lx, lz); }
    if (fresh || Math.hypot(P.x - bx, P.z - bz) > 18) { bx = P.x; bz = P.z; fillBoxes(bx, bz); }
    if (fresh || told !== g.streetlights) { const lit = []; stats.areas = done.size; stats.plants = stats.trees = stats.lamps = 0; for (const v of done.values()) { for (let i = 0; i < v.l.length; i += 4) lit.push({ hx: v.l[i], y: v.l[i + 1], hz: v.l[i + 2], h: PATH_LAMP[0], dim: PATH_LAMP[1] }); stats.plants += v.f.length / F; stats.trees += v.nt; stats.lamps += v.l.length / 4; } told = g.streetlights; told?.pathLamps?.(lit); }
  }, 700);
  return {
    get count() { return stats.drawn; }, done, stats,
    dispose() {
      dead = 1; clearInterval(tick); told?.pathLamps?.([]); unprepare(); unrestore(); atlas?.steps?.return(); dropTurn(raf); jobs.clear(); for (const k of [...done.keys()]) drop(k); for (const d of far.values()) { d.tr.length = 0; for (const f of d.free) f(); } far.clear();
      const beds = layers || staging;
      for (const m of [beds?.[0].mesh, beds?.[1].mesh, lamps]) if (m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); m.customDepthMaterial?.dispose(); m.dispose(); }
      tex?.dispose(); if (pool) { pool.clear('park-planting'); pool.release(); } delete scene.userData.parkPlanting; delete scene.userData.riverTree;
    },
  };
}
