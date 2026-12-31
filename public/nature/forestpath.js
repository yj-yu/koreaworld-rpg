// Gyeongui Line Forest Park (경의선숲길) through Sinsu, Daeheung and Yeomni, built in stretches of 24 m: walks of concrete block, brown earth and stone slabs,
//   planted beds with clipped hedges, rows of trees, the rails left in the ground, benches, pergolas, fences, the domed toilets. Drawn by kit.js, out of the main bundle.
//   What stands where, with sources and estimates: forestpath-plan.js. Trees join the pools of the streets (crown), only the metasequoias are shaped here.
import { sculpt, hash, tint, mix } from './kit.js';
import { AT } from './forestpath-shapes.js';
import { PATHS, FLOORS, BEDS, HEDGES, ROWS, BENCHES, THINGS, FENCES, BOLLARDS, LAMPS, BASIN, STEP, FROM, TO, spot, at, clear } from './forestpath-plan.js';
export const id = 'forestpath', R = 105, FINE = 34;
const { sin, cos, PI, max, min, ceil, abs, round } = Math;
const BLOCK = [.56, .55, .52], EARTH = [.50, .43, .345], SLAB = [.52, .515, .50], KERB = [.60, .595, .58], SOIL = [.39, .315, .245], LITTER = [[.50, .33, .18], [.42, .27, .16], [.58, .43, .24]], IRON = [.13, .135, .14], WOOD = [.42, .30, .20], STEEL = [.60, .62, .63];
const BINS = { block: 0, slab: 1, earth: 4 }, FLOOR = { block: BLOCK, earth: EARTH, slab: SLAB };
const SITES = []; for (let t = FROM; t < TO; t += STEP) { const [x, z] = spot(t + STEP / 2, 1); SITES.push({ k: 's' + t, t, x, z, r: 15 }); }
export const sites = (d, x, z, r) => SITES.filter(s => (x - s.x) ** 2 + (z - s.z) ** 2 < (r + s.r) ** 2);

const month = () => new Date(Date.now() + 324e5).getUTCMonth() + 1;
/** colours of the month: lawn, hedge, needles of the metasequoia (null when bare) */
function year(bare) {
  const m = month(), cold = m === 12 || m < 3, fall = m === 11;
  return { lawn: cold ? [.50, .455, .33] : m === 3 || fall ? [.42, .43, .22] : [.28, .40, .15], hedge: cold ? [.27, .27, .15] : fall ? [.35, .24, .13] : m === 4 ? [.33, .40, .17] : [.21, .30, .13], cold, needles: bare ? null : fall ? [.50, .27, .12] : m === 10 ? [.36, .36, .14] : [.22, .37, .12] };
}
/** pieces [from, to] of a run a..b inside t0..t1, on a grid of its own so that neighbours meet */
function* cut(a, b, t0, t1, step) { const n = max(1, round((b - a) / step)), d = (b - a) / n; for (let i = max(0, ceil((t0 - a) / d - 1e-6)); i < n && a + i * d < t1 - 1e-6; i++) yield [a + i * d, a + (i + 1) * d, i]; }

export function* build(s, env, out) {
  const { far, near, crown, solid, text } = out, t0 = s.t, t1 = min(TO, s.t + STEP), inside = t => t >= t0 && t < t1, C = year(env.bare);
  const P = (t, o, h = 0) => { const [x, z] = spot(t, o); return [x, env.H(x, z) + h, z]; };
  // ground pieces: corners go round counter clockwise seen from above
  const lay = (S, a, b, p, q, h, col, p1 = p, q1 = q, bin = null) => { S.at(0, 0, 0); if (bin != null) { const [ox, oz, w] = spot(a, min(p, p1)), c = cos(w), d = sin(w); S.skin('ground', { bin, of: v => [(v[0] - ox) * c - (v[2] - oz) * d + .2, (v[0] - ox) * d + (v[2] - oz) * c + .2] }); } S.quad(P(a, q, h), P(b, q1, h), P(b, p1, h), P(a, p, h), col); if (bin != null) S.skin(); };
  const edge = (S, a, b, o, o1, h, col) => { S.at(0, 0, 0); const A = P(a, o, h), B = P(b, o1, h), a1 = [A[0], A[1] - h - .15, A[2]], b1 = [B[0], B[1] - h - .15, B[2]]; S.quad(a1, b1, B, A, col); S.quad(b1, a1, A, B, col); };
  const put = (S, t, o, turn = 0, h = 0) => { const [x, z, yaw] = spot(t, o), y = env.H(x, z) + h; S.at(x, y, z, yaw + turn); return [x, y, z, yaw + turn]; };
  const block = (t, o, r, h) => { const p = P(t, o); solid(p[0], p[2], r, p[1] + h); };

  // ---- planted ground
  for (const [i, [a, b, p, q, kind, step = 8]] of BEDS.entries()) {
    const n = max(1, round((q - p) / 4)); for (const [u, v, k] of cut(a, b, t0, t1, min(8, step))) for (let j = 0; j < n; j++) lay(far, u, v, p + (q - p) * j / n, p + (q - p) * (j + 1) / n, .07, kind === 'lawn' ? C.lawn : SOIL, undefined, undefined, kind === 'lawn' ? 2 : 3);
    if (kind === 'soil') for (let k = 0; k < 34; k++) { const t = t0 + hash(k, t0, i + 5) * STEP, o = p + .3 + hash(k, t0, i + 9) * (q - p - .6); if (t < a || t > b) continue; const g = P(t, o, .06), w = .07 + hash(k, i, 2) * .09, y = hash(k, i, 4) * PI, e = cos(y) * w, f = sin(y) * w; near.at(0, 0, 0); near.tri([g[0] - e, g[1], g[2] - f], [g[0] + f, g[1] + .03, g[2] - e], [g[0] + e, g[1] + .01, g[2] + f], LITTER[k % 3]); near.tri([g[0] - e, g[1], g[2] - f], [g[0] + e, g[1] + .01, g[2] + f], [g[0] + f, g[1] + .03, g[2] - e], LITTER[k % 3]); }
    yield;
  }
  // ---- walks and floors, a tone for every few slabs, granite edging
  for (const [i, w] of PATHS.entries()) { const col = FLOOR[w.kind], one = w.kind === 'earth'; for (const [u, v, k] of cut(w.a, w.b, t0, t1, 3)) { const a = at(w.o, u), b = at(w.o, v), e = w.w / 2, n = one ? 1 : 2; for (let j = 0; j < n; j++) lay(far, u, v, a - e + w.w * j / n, a - e + w.w * (j + 1) / n, .13, tint(col, .96 + hash(k, j, i + 40) * .07), b - e + w.w * j / n, b - e + w.w * (j + 1) / n, BINS[w.kind]); } yield;
    for (const [u, v] of cut(w.a, w.b, t0, t1, 3)) for (const e of [-1, 1]) { const a = at(w.o, u) + e * w.w / 2, b = at(w.o, v) + e * w.w / 2, d = e * .12; lay(far, u, v, min(a, a + d), max(a, a + d), .15, KERB, min(b, b + d), max(b, b + d)); edge(near, u, v, a, b, .15, tint(KERB, .8)); } yield; }
  for (const [i, [a, b, p, q, kind]] of FLOORS.entries()) { const n = ceil((q - p) / (kind === 'slab' ? 1.8 : 2.6)); for (const [u, v, k] of cut(a, b, t0, t1, kind === 'slab' ? 2.4 : 3.2)) for (let j = 0; j < n; j++) lay(far, u, v, p + (q - p) * j / n, p + (q - p) * (j + 1) / n, .10, tint(FLOOR[kind], .95 + hash(k, j, i + 60) * .09), undefined, undefined, BINS[kind]); yield; }
  // ---- the basin: water over pebbles inside a granite kerb, a sloped stone bank on the side of the square, flat bridges of one slab
  { const [a, b, o, w] = BASIN, e = w / 2, PALE = [.63, .62, .59]; for (const [u, v, k] of cut(a, b, t0, t1, 4)) {
    lay(far, u, v, o - e, o + e, .13, [.56, .54, .47], undefined, undefined, 6);
    lay(far, u, v, o - e - .25, o - e, .34, PALE); edge(far, u, v, o - e, o - e, .34, tint(PALE, .75)); edge(far, u, v, o - e - .25, o - e - .25, .34, tint(PALE, .85));
    for (let j = 0; j < 5; j++) { const p = u + (v - u) * j / 5, q = u + (v - u) * (j + 1) / 5 - .02, A = P(p, o + e + .5, .30), B = P(q, o + e + .5, .30), D = P(q, o + e - .08, .13), E = P(p, o + e - .08, .13); far.at(0, 0, 0); far.quad(E, A, B, D, tint([.40, .40, .385], .8 + hash(k, j, 21) * .4)); far.quad(D, B, A, E, [.3, .3, .3]); }
    lay(far, u, v, o + e + .5, o + e + .72, .30, PALE); edge(far, u, v, o + e + .72, o + e + .72, .30, tint(PALE, .85));
    for (let j = 0; j < 9; j++) { const p = P(u + hash(k, j, 22) * (v - u), o + (hash(k, j, 23) - .5) * w * .9, .12), r = .05 + hash(k, j, 24) ** 3 * .28; near.at(...p, hash(k, j, 25) * 6); near.rock(0, 0, 0, r * 1.3, r * .75, r, tint([.45, .43, .39], .7 + hash(k, j, 26) * .6), { sides: 7, rows: 2, sunk: .4, smooth: true }); }
    for (const [c, f] of [[a, 0], [b, 1]]) if (abs((f ? v : u) - c) < .01) { const q = c - (f ? .12 : -.12); far.at(0, 0, 0); far.bar(P(q, o - e, .25), P(q, o + e + .6, .25), .12, .12, 4, PALE, 1); }
    if (k === 4 || k === 8) { const p = put(far, u, o); far.box(0, .3, 0, 1.3, .12, w + .9, PALE, { bottom: true }); solid(p[0], p[2], .7, p[1] + .42); }
    for (const c of [-1, 0, 1]) block((u + v) / 2 + c * 1.4, o, .75, .3); yield;
  } }
  // ---- hedges: a rounded bank of leaves, one length of 3 m after the other
  for (const [i, [a, b, o, w, h]] of HEDGES.entries()) for (const [u, v, k] of cut(a, b, t0, t1, 3)) {
    const m = (u + v) / 2; if (hash(k, i, 71) < .07 || !clear(m, o, w / 2 - .35) || BENCHES.some(q => abs(q[0] - m) < 2.6 && abs(q[1] - o) < w / 2 + .5)) continue;
    const [x, , z] = P(m, o); if (!env.free(x, z, w / 2 - .2)) continue;
    const A = P(u, o), B = P(v, o), H = h * (.9 + hash(k, i, 72) * .2), col = tint(C.hedge, .85 + hash(k, i, 73) * .35), y0 = A[1] + H * .45, S = far, prof = [[-.5, 0, -1, .25], [-.47, .62, -.8, .6], [-.24, .97, -.35, .94], [.24, .97, .35, .94], [.47, .62, .8, .6], [.5, 0, 1, .25]], [, , yaw] = spot(m, o), nx = sin(yaw), nz = cos(yaw);
    const body = (g, d, c) => { const e = j => { const z = prof[j], f = (E, t) => { const p = spot(t, o + z[0] * w * d); return [p[0], E[1] - .06 + z[1] * H * d, p[1]]; }; return [f(A, u), f(B, v)]; }; for (let j = 0; j < 5; j++) { const [a0, b0] = e(j), [a1, b1] = e(j + 1); g.quad(a0, a1, b1, b0, c, [nn(j), nn(j + 1), nn(j + 1), nn(j)]); } if (d === 1) for (let j = 1; j < 5; j++) { const r = [e(0), e(j), e(j + 1)], k = c; g.tri(r[0][0], r[1][0], r[2][0], k); g.tri(r[0][1], r[2][1], r[1][1], k); } };
    S.at(0, 0, 0); S.skin('leaf', { at: [x, y0, z] }); const nn = j => [nx * prof[j][2], prof[j][3], nz * prof[j][2]];
    body(S, 1, col); S.skin(); body(S, .93, tint(col, .72)); if (h > .65) { const n = 3; for (let j = 0; j < n; j++) block(u + (v - u) * (j + .5) / n, o, .45, H); } yield;
  }
  // ---- trees
  for (const [i, [kind, a, b, o, step, h, w, r]] of ROWS.entries()) for (const [u, , k] of cut(a, b, t0, t1, step)) {
    const t = u + (hash(k, i, 81) - .5) * min(2.4, step * .3), v = o + (hash(k, i, 82) - .5) * 2 * r; if (!inside(u) || !clear(t, v, .35)) continue; const [x, y, z] = P(t, v); if (!env.free(x, z, .6)) continue; const H = h * (.86 + hash(k, i, 83) * .28), turn = hash(k, i, 84) * 6.28;
    if (kind === 'meta') { AT.meta(far, near, x, y, z, H, k * 7 + i, C.needles); solid(x, z, .34, y + 6); } else { const lean = kind === 'zelk' ? .05 : .02; crown(kind, x, y - .05, z, H, w * (.92 + hash(k, i, 85) * .2), turn, (hash(k, i, 86) - .5) * lean, (hash(k, i, 87) - .5) * lean); solid(x, z, .2, y + 5); }
    yield;
  }
  // ---- fittings
  for (const [t, o, way, kind] of BENCHES) if (inside(t)) { put(far, t, o, way > 0 ? 0 : PI, .05); put(near, t, o, way > 0 ? 0 : PI, .05); AT[kind](far, near); for (const e of [-.6, 0, .6]) block(t + e, o, .28, .5); yield; }
  for (const [t, o] of LAMPS) if (inside(t)) { const [x, y, z] = put(far, t, o); AT.lamp(far); solid(x, z, .12, y + 4); }
  yield;
  for (const [a, b, o] of FENCES) for (const [u, v] of cut(a, b, t0, t1, 2.4)) { const A = P(u, o), B = P(v, o); far.at(0, 0, 0); far.bar(A, [A[0], A[1] + 1.1, A[2]], .03, .03, 4, IRON); for (const h of [.2, 1.02]) far.bar([A[0], A[1] + h, A[2]], [B[0], B[1] + h, B[2]], .018, .018, 3, IRON); near.at(0, 0, 0); for (let j = 1; j < 14; j++) { const c = A.map((q, n) => q + (B[n] - q) * j / 14); near.bar([c[0], c[1] + .2, c[2]], [c[0], c[1] + 1.02, c[2]], .009, .009, 3, IRON); } for (let j = 0; j < 4; j++) block(u + (v - u) * (j + .5) / 4, o, .3, 1.1); }
  yield;
  for (const [t, a, b] of BOLLARDS) if (inside(t)) for (let o = a + .6; o < b; o += 1.7) { const [x, y, z] = put(far, t, o); if (env.road(x, z, 0)) continue; far.bar([0, -.05, 0], [0, .82, 0], .075, .07, 6, [.25, .255, .26], 1); far.bar([0, .60, 0], [0, .70, 0], .08, .08, 6, [.80, .66, .16]); solid(x, z, .1, y + .8); }
  yield;
  for (const [kind, t, o, turn] of THINGS) if (inside(t)) { const g = put(far, t, o, turn); put(near, t, o, turn); AT[kind](far, near, { g, solid, text, crown, C, P, t, o }); yield; }
}
