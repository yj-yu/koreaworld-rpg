// Crossings and water works of Seoul's side streams (Jungnangcheon, Anyangcheon, Hongjecheon, Yangjaecheon, Tancheon, Bulgwangcheon, Dorimcheon ...):
//   0 stepping stones (rough hewn granite blocks in one row), 1 low submersible concrete bridges (kerbs, removable steel posts), 2 boulder weirs.
//   Where the game draws a foot path over the water the bridge is a wide culvert causeway that carries it, elsewhere a slab on piers.
// Places, water height and banks come from public/data/nature/stream-stones.json, baked by scripts/nature/stream-stones.mjs from the terrain and paths
//   of the chunks. Causeways (real) lie on a foot path that crosses the water without a bridge (OpenStreetMap, ODbL). All other sites, and the size,
//   shape and number of the blocks everywhere, are estimates: blocks 0.8 to 1.2 m with 0.3 m gaps, tops about 0.25 m above the water as usual here.
//   3 beside the artificial waterfall of Hongjecheon at the foot of Ansan (hongje-falls.js): a water wheel with its thatched mill and a sail boat (Seoul city
//   news 1278084, Korea Tourism Organization). Estimates: the size and place of wheel, mill and boat.
// The warning signs carry plain wording, not that of a real board. Cheonggyecheon is not covered (src/cheonggyecheon.js).
import { hash, tint, mix } from './kit.js';
import { solidRow } from './hongje-falls.js';
export const id = 'stream-stones', R = 150, FINE = 55;
const { max, min, round, floor, sin, cos, PI, hypot } = Math;
const GRAN = [.60, .585, .555], WARM = [.62, .575, .51], TOP = [.655, .64, .605], WET = [.27, .265, .235], MOSS = [.29, .31, .20], CON = [.63, .62, .59], CONW = [.36, .355, .33], STEEL = [.60, .62, .63], FOAM = [.80, .84, .84];
export async function load(env) {
  const d = await env.json('nature/stream-stones.json');
  return [{ k: 'falls', x: -3555, z: -1622, r: 40, kind: 3 }, ...d.sites.map(([kind, st, real, ax, az, yaw, L, la, lb, y0, g, w], i) => ({ k: kind + '-' + i, x: ax + cos(yaw) * L / 2, z: az - sin(yaw) * L / 2, r: L / 2 + 4, kind, name: d.streams[st], real, ax, az, yaw, L, la, lb, y0, g, w }))];
}
export const sites = (data, x, z, r) => data.filter(s => hypot(s.x - x, s.z - z) < r + s.r);

// Hewn block: irregular ring of n corners in four levels, dark and mossy at the waterline, worn pale top. lx along the walk, lz along the stream.
function block(S, x, y, z, lx, lz, top, foot, seed, wl, { n = 8, round: q = .36, tone = 1, chip = .09, clean = 0 } = {}) {
  const h = (i, j) => hash(seed, i, j), base = tint(mix(GRAN, WARM, h(1, 1) * .8), tone * (.86 + .24 * h(2, 1))), tx = (h(3, 1) - .5) * .05, tz = (h(4, 1) - .5) * .05;
  const lev = [[foot, 1.08], [min(wl + .05, top - .11), 1.03], [top - .06, 1], [top, .89]], P = lev.map(([ly, k], l) => Array.from({ length: n }, (_, i) => {
    const a = (i + .5) / n * 2 * PI + (h(i, 9) - .5) * .28, c = cos(a), s = sin(a), e = 1 / max(Math.abs(c) ** (1 / q) + Math.abs(s) ** (1 / q), .01) ** q; // rounded rectangle
    const u = k * (1 - chip * 1.6 * h(i, l > 2 ? 3 : l)), px = c * e * lx / 2 * u, pz = s * e * lz / 2 * u;
    return [x + px, y + ly + (l > 1 ? px * tx + pz * tz - (l === 2 ? h(i, 7) * .05 : h(i, 8) * .018) : l ? (h(i, 6) - .5) * .05 : 0), z + pz];
  }));
  const cols = [clean ? tint(base, .8) : WET, null, tint(base, 1.08)];
  for (let l = 0; l < 3; l++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, t = .88 + .24 * h(i, 20 + l), c = tint(cols[l] || mix(base, clean ? base : MOSS, .12 + .3 * h(i, 30) ** 2), t); S.quad(P[l][j], P[l][i], P[l + 1][i], P[l + 1][j], c); }
  let c0 = [0, 0, 0]; for (const p of P[3]) c0 = c0.map((v, i) => v + p[i] / n); c0[1] += .004;
  const T = mix(mix(base, TOP, .7), WARM, .25 * h(5, 1)); for (let i = 0; i < n; i++) S.tri(P[3][(i + 1) % n], P[3][i], c0, tint(T, .985 + .03 * h(i, 40)));
}
const at8 = (a, t) => { const i = max(0, min(a.length - 1, t + 8)), f = floor(i), v = a[f], w = a[min(a.length - 1, f + 1)]; return v == null || w == null ? v ?? w : v + (w - v) * (i - f); };

function sign(out, env, s, t, side, l1, l2, l3) {
  // post with a board at right angles to the approach, on dry ground beside it
  const c = cos(s.yaw), n = sin(s.yaw), W = (u, v) => [s.ax + c * u + n * v, s.az - n * u + c * v];
  const dir = t < 0 ? -1 : 1;
  for (const [o, v] of [[0, 1.55 * side], [0, -1.55 * side], [1.4, 1.7 * side], [1.4, -1.7 * side], [2.8, 1.8 * side], [2.8, -1.8 * side]]) {
    const [x, z] = W(t + o * dir, v), y = env.H(x, z); if (env.cover(x, z) === 3 || y < s.y0 + .12 || env.road(x, z, .15) || !env.free(x, z, .3)) continue;
    const S = out.near.at(x, y, z, s.yaw + (dir > 0 ? PI / 2 : -PI / 2)); // the board faces the person who comes down to the water
    out.far.at(x, y, z, s.yaw + (dir > 0 ? PI / 2 : -PI / 2)); for (const a of [-.3, .3]) out.far.bar([a, -.3, 0], [a, 1.98, 0], .024, .024, 6, STEEL, 1);
    out.far.box(0, 1.08, .035, .74, .84, .022, [.86, .87, .85], { bottom: true });
    S.box(0, 1.70, .05, .70, .19, .012, [.80, .16, .12], { bottom: true }); S.box(0, 1.12, .05, .70, .07, .012, [.90, .70, .10], { bottom: true });
    for (const a of [-.3, .3]) for (const b of [1.2, 1.76]) S.box(a, b, -.03, .075, .03, .06, tint(STEEL, .7), { bottom: true });
    const fx = c * dir, fz = -n * dir, X = x + fx * .062, Z = z + fz * .062, hw = q => q.length * .036;
    out.text(l1, X, Z, fx, fz, .15, y + 1.735, .12, [.97, .97, .95]); out.text(l2, X, Z, fx, fz, min(.31, hw(l2)), y + 1.50, .085, [.10, .12, .16]); out.text(l3, X, Z, fx, fz, min(.31, hw(l3)), y + 1.34, .075, [.10, .12, .16]);
    return;
  }
}
// a path or road is in the way at u along the row, v downstream
const blocked = (s, env, u, v, r) => !!env.road(s.ax + cos(s.yaw) * u + sin(s.yaw) * v, s.az - sin(s.yaw) * u + cos(s.yaw) * v, r);
// rip rap round a landing: boulders half in the bank on both sides of the row
function* toe(out, s, t, dir, w0, seed, env) {
  for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) {
    const h = j => hash(seed + i, sd, j), k = .2 + .36 * h(3) ** 1.4, v = sd * (w0 + .5 + i * .66 + .45 * h(1)), u = t + dir * (-.35 + 1.7 * h(2)); if (h(6) < .14) continue;
    if (i & 1) yield; if (blocked(s, env, u, v, k * .8)) continue;
    const y = min(at8(s.g, u - k), at8(s.g, u + k), at8(s.g, u)) / 100, wl = at8(s.w, t) / 100 - y;
    block(out.far, u, y, v, k * (1.7 + .7 * h(7)), k * (1.7 + .7 * h(4)), .1 + .3 * k + .1 * h(5), -.5, seed * 7 + i * 3 + sd, max(-.3, wl), { n: 6, round: .75, chip: .16, tone: .84 });
  }
}

function* stones(s, out, env) {
  const { L } = s, seed = round(s.ax * 3 + s.az), wide = L > 40, H = (i, j) => hash(seed, i, j), pitch = .98 + .1 * H(1, 0) + (wide ? .12 : 0), n = max(4, round((L + .5) / pitch)), p = (L + .5) / n;
  const lx = p - .3, wy = t => at8(s.w, max(.2, min(L - .2, t))) / 100, lo = wy(0), hi = wy(L);
  const S = out.far.at(s.ax, s.y0, s.az, s.yaw);
  for (let i = 0; i < n; i++) {
    const t = -.25 + p * (i + .5), w = wy(t), y = max(w, lo + (hi - lo) * t / L) + .25 + (H(i, 1) - .5) * .05;
    block(S, t + (H(i, 2) - .5) * .06, 0, (H(i, 3) - .5) * .2, lx * (.94 + .14 * H(i, 4)), .95 + .27 * H(i, 5), y, min(w - .55, at8(s.g, t) / 100 - .1), seed + i * 13, w, { n: 8 });
    if (!(i % 6)) yield;
  }
  // one unbroken way over the row (the 0.3 m gaps are a step) and down the slabs on either bank
  const T = t => max(wy(t), lo + (hi - lo) * max(0, min(L, t)) / L) + .25, way = []; for (let t = -min(3, s.la); t < -.4; t += .8) way.push([t, at8(s.g, t) / 100 + .06]);
  const m = round(L / 1.5); for (let i = 0; i <= m; i++) { const t = -.35 + (L + .7) * i / m; way.push([t, T(t)]); }
  for (let t = L + 1.1; t <= L + min(3, s.lb); t += .8) way.push([t, at8(s.g, t) / 100 + .06]);
  out.path(s.ax, s.az, s.y0, s.yaw, way, .58);
  // a loose boulder or two shed downstream of the row
  for (let i = 0; i < min(9, L / 3); i++) { const t = .8 + (L - 1.6) * H(i, 60), w = wy(t), k = .28 + .3 * H(i, 61); block(S, t, w, 1.15 + 1.1 * H(i, 62), k * 1.7, k * 1.4, .04 + .12 * H(i, 63), -.5, seed + 900 + i, 0, { n: 6, round: .8, chip: .18, tone: .8 }); }
  yield;
  for (const [t0, dir, len, e] of [[0, -1, s.la, 0], [L, 1, s.lb, 1]]) { // flat slabs up the bank to the path
    yield* toe(out, s, t0, dir, .75, seed + 50 + e, env);
    let u = .55; for (let i = 0; u < len; i++) { const d = .5 + .16 * H(i, 70 + e), t = t0 + dir * (u + d / 2), y = at8(s.g, t) / 100, k = y + .06 - (at8(s.w, t0) / 100); block(S, t, y, (H(i, 72 + e) - .5) * .22, d, 1.0 + .3 * H(i, 74 + e), .065, -.35, seed + 300 + i + e * 40, k < .2 ? 0 : -.2, { n: 8, round: .4, chip: .07, clean: 1 }); u += d + .09; }
    yield;
  }
}

function* bridge(s, out, env) {
  const { L } = s, seed = round(s.ax * 3 + s.az), S = out.far.at(s.ax, s.y0, s.az, s.yaw), Nn = out.near.at(s.ax, s.y0, s.az, s.yaw), wm = max(...s.w.map(v => v ?? -1e9)) / 100, cul = s.real, D = wm + (cul ? .40 : .52), HW = cul ? 1.48 : 1.05, G = t => at8(s.g, t) / 100;
  // walking line: the deck, then ramps of 1 in 7 until they meet the bank
  let a = 0, b = L; const yy = t => t < 0 ? max(D + t / 7, G(t) + .05) : t > L ? max(D - (t - L) / 7, G(t) + .05) : max(D, G(t) + .05);
  while (a > -7.5 && (a > -s.la || D + a / 7 > G(a) + .08)) a -= .5; while (b < L + 7.5 && (b < L + s.lb || D - (b - L) / 7 > G(b) + .08)) b += .5;
  const n = max(6, round((b - a) / (L > 40 ? 2.7 : 2))), dt = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const t0 = a + i * dt, t1 = t0 + dt, y0 = yy(t0), y1 = yy(t1), wet = t1 > .3 && t0 < L - .3, f0 = wet && !cul ? y0 - .3 : min(G(t0), y0) - .5, f1 = wet && !cul ? y1 - .3 : min(G(t1), y1) - .5, c = tint(CON, .94 + .1 * hash(seed, i, 1)), m = .012;
    for (const z of [-1, 1]) {
      const q = [[t0, f0, z * HW], [t1, f1, z * HW], [t1, y1, z * HW], [t0, y0, z * HW]], lo = [[t0, y0 - .1, z * HW], [t1, y1 - .1, z * HW]], C2 = tint(mix(CON, CONW, .55), .9 + .15 * hash(seed, i, 3 + z));
      const Q = (A, B, C, E, k) => z > 0 ? S.quad(A, B, C, E, k) : S.quad(B, A, E, C, k); Q(q[0], q[1], lo[1], lo[0], C2); Q(lo[0], lo[1], q[2], q[3], c);
      if (cul && wet && t0 > .6 && t1 < L - .6) { const zc = z * (HW + .006), r = min(.62, dt * .3), tc = (t0 + t1) / 2, yb = wm - .6, yt = D - .17; Q([tc - r, yb, zc], [tc + r, yb, zc], [tc + r, yt - .12, zc], [tc - r, yt - .12, zc], [.09, .095, .09]); Q([tc - r, yt - .12, zc], [tc + r, yt - .12, zc], [tc + r - .13, yt, zc], [tc - r + .13, yt, zc], [.09, .095, .09]); }
      // kerb blocks with a drain gap at every joint
      const k0 = t0 + .12, k1 = t1 - .12, ya = y0 + (y1 - y0) * .12 / dt, yb = y1 - (y1 - y0) * .12 / dt, zi = z * (HW - .16), zo = z * HW, kh = .15, K = tint(CON, 1.05 + .06 * hash(seed, i, 7 + z));
      Q([k0, ya, zo], [k1, yb, zo], [k1, yb + kh, zo], [k0, ya + kh, zo], K); Q([k1, yb, zi], [k0, ya, zi], [k0, ya + kh, zi], [k1, yb + kh, zi], tint(K, .92));
      const za = max(zi, zo), zb = min(zi, zo); S.quad([k0, ya + kh, za], [k1, yb + kh, za], [k1, yb + kh, zb], [k0, ya + kh, zb], K);
      S.quad([k0, ya, zb], [k0, ya, za], [k0, ya + kh, za], [k0, ya + kh, zb], K); S.quad([k1, yb, za], [k1, yb, zb], [k1, yb + kh, zb], [k1, yb + kh, za], K);
      // removable posts in sleeves, two pipe rails, every joint
      const px = t0, pz = z * (HW - .08), py = y0; S.bar([px, py - .02, pz], [px, py + .92, pz], .028, .028, 5, STEEL, 1);
      Nn.box(px, py, pz, .12, .05, .12, tint(STEEL, .75)); Nn.bar([px, py + .72, pz], [px, py + .80, pz], .029, .029, 6, [.88, .66, .08]);
      if (i < n - 1) for (const h of [.48, .86]) S.bar([t0, y0 + h, pz], [t1, y1 + h, pz], .011, .011, 3, tint(STEEL, .8));
    }
    S.quad([t0, y0, HW], [t1, y1, HW], [t1, y1, -HW], [t0, y0, -HW], tint(c, .97));
    Nn.mark(1).quad([t0 - m, y0 + .004, HW - .17], [t0 + m, y0 + .004, HW - .17], [t0 + m, y0 + .004, -HW + .17], [t0 - m, y0 + .004, -HW + .17], tint(CON, .55)).mark();
    if (wet && !cul && t0 > .5) S.box(t0, min(G(t0), wm - .5) - .1, 0, .34, D - .28 - min(G(t0), wm - .5) + .1, HW * 2 - .1, CONW); // piers
    if (!(i % 3)) yield;
  }
  out.path(s.ax, s.az, s.y0, s.yaw, Array.from({ length: n + 1 }, (_, i) => [a + i * dt, yy(a + i * dt)]), HW - .08, .9);
  yield* toe(out, s, 0, -1, HW, seed + 5, env); yield* toe(out, s, L, 1, HW, seed + 6, env);
}

function* weir(s, out, env) {
  // boulder riffle: a crest of large boulders with low dark sill stones between them, two looser rows below, white water in the gaps
  const { L } = s, seed = round(s.ax * 3 + s.az), H = (i, j) => hash(seed, i, j), S = out.far.at(s.ax, s.y0, s.az, s.yaw), N = out.near.at(s.ax, s.y0, s.az, s.yaw), wy = t => at8(s.w, max(.3, min(L - .3, t))) / 100, wd = max(1, L / 20), bow = t => -1.6 * sin(PI * max(0, min(1, t / L)));
  for (let r = 0; r < 3; r++) {
    let t = -.6 + r * .35, i = 0; const st = [1.0, 1.25 * wd, 1.7 * wd][r];
    while (t < L + .7) {
      const h = j => H(i * 5 + r * 700, j), z0 = bow(t) + r * 1.15 + (h(3) - .5) * .5, k = (r ? .3 : .42) + .24 * h(1), w = wy(t), top = [.16, .07, .04][r] + .2 * h(2) * (r ? .8 : 1), dry = t < .3 || t > L - .3, g = at8(s.g, t) / 100;
      if (!dry || !blocked(s, env, t, z0, k * .8)) block(S, t, dry ? max(w, g) : w, z0, k * (1.9 + .5 * h(4)), k * (1.6 + .6 * h(5)), top, -.6, seed + i * 11 + r * 501, 0, { n: r ? 6 : 7, round: .72, chip: .16, tone: .86 + .1 * h(6) });
      t += st * (.8 + .45 * h(7)); i++; if (!(i % 8)) yield;
    }
  }
  for (let t = .5, i = 0; t < L - .5; t += .95 * wd, i++) block(S, t, wy(t), bow(t) + (H(i, 82) - .5) * .5, .8 + .35 * H(i, 80), .5 + .3 * H(i, 81), .015 + .05 * H(i, 83), -.5, seed + 1500 + i, -.1, { n: 6, round: .5, chip: .12, tone: .62 });
  N.mark(1); // ragged foam, only a few centimetres wide, lying on the water below the lip
  for (let i = 0; i < min(90, L * 5); i++) { const t = .4 + (L - .8) * H(i, 90), r = H(i, 91) ** 1.6, z = bow(t) + .34 + r * 2.4, l = .05 + .13 * H(i, 92), b = (.02 + .05 * H(i, 93)) * (1.3 - r), y = wy(t) + .012 + .003 * (i % 4), d = (H(i, 94) - .5) * .5, c = tint(mix(FOAM, [.42, .47, .45], .15 + r * .7), .9), q = Array.from({ length: 6 }, (_, j) => { const a = -j / 6 * 2 * PI, k = .7 + .5 * H(i, 100 + j), v = sin(a) * l * k; return [t + cos(a) * b * k + v * d, y, z + v]; }); for (let j = 1; j < 5; j++) N.tri(q[0], q[j], q[j + 1], c); }
  N.mark(); yield;
}

// ---- beside the waterfall of Hongjecheon: the rock, water and trees are the mesh of hongje-falls.js, here is what stops a walker, the mill and the boat
function* falls(s, out, env) {
  const H = (i, j) => hash(i, j, 811);
  for (let u = 1; u < 60; u += 2) for (const [x, z, y] of solidRow(u, env.H)) out.solid(x, z, 1.4, y);
  yield; yield* mill(out, env, H); yield; boat(out, H);
}
// water wheel of 3.6 m at the upstream end with its thatched mill, and a small sail boat moored in the pool
function* mill(out, env, H) {
  const X = -3544.6, Z = -1659, w = 27.55, yaw = -PI / 2, g = max(env.H(X + 2.5, Z), w + .3) - .05, WD = [.40, .30, .2], F = o => o.at(X, w, Z, yaw), S = F(out.far), q = (a, r, z) => [cos(a) * r, 1.45 + sin(a) * r, z], n = 14; // +z looks over the stream
  S.at(X + 2.9, g, Z, yaw).box(0, -1, 0, 4.4, 1.3, 3.6, [.5, .485, .45]).box(0, .3, 0, 3.6, 2.1, 2.8, [.70, .62, .49]);
  for (const a of [-1.75, 0, 1.75]) for (const b of [-1.37, 1.37]) S.box(a, .3, b, .2, 2.2, .2, WD); S.box(0, 1.3, 1.42, 3.7, .14, .06, WD).box(-.9, .35, 1.41, .8, 1.7, .05, tint(WD, .8));
  const T = [.62, .52, .33], R = [[2.5, 2.05, 2.15], [2.2, 1.7, 2.75], [1.3, .75, 3.6], [.9, .12, 3.85]].map(([a, b, y]) => [[-a, y, -b], [a, y, -b], [a, y, b], [-a, y, b]]); // straw roof, rounded at the ridge
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; S.quad(R[k][j], R[k][i], R[k + 1][i], R[k + 1][j], tint(T, .8 + k * .08 + H(i, 600 + k) * .12)); } S.quad(R[3][3], R[3][2], R[3][1], R[3][0], T).quad(R[0][0], R[0][1], R[0][2], R[0][3], tint(T, .5));
  yield; F(S); for (const z of [-.38, .38]) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, k = z > 0; const f = k ? [q(a, 1.42, z), q(b, 1.42, z), q(b, 1.72, z), q(a, 1.72, z)] : [q(b, 1.42, z), q(a, 1.42, z), q(a, 1.72, z), q(b, 1.72, z)], c = tint(WD, .85 + H(i, 610) * .3); S.quad(f[0], f[3], f[2], f[1], c).quad(...(k ? [f[1], f[0], f[3], f[2]].reverse() : [f[1], f[0], f[3], f[2]].reverse()), c); S.quad(q(a, 1.72, z - .05), q(b, 1.72, z - .05), q(b, 1.72, z + .05), q(a, 1.72, z + .05), c); if (!(i % 2)) S.bar(q(a, .1, z), q(a, 1.45, z), .045, .04, 4, WD); }
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, A = q(a, 1.3, -.4), B = q(a, 1.3, .4), C = q(a + .06, 1.86, .4), D = q(a + .06, 1.86, -.4), c = tint(WD, .8 + H(i, 620) * .4); S.quad(A, B, C, D, c).quad(D, C, B, A, tint(c, .85)); }
  S.bar([0, 1.45, -1.6], [0, 1.45, .75], .1, .1, 7, tint(WD, .7), 1); for (const x of [-1, 1]) S.bar([x * .75, -.6, .62], [0, 1.4, .62], .07, .06, 5, WD); S.box(0, 3.32, -1.1, .5, .12, 2.5, WD, { bottom: true });
  for (const [x, z, r] of [[2.9, 0, 2.2], [0, 0, 1]]) out.solid(X + x, Z + z, r, w + 3.4);
}
function boat(out, H) {
  const S = out.far.at(-3561.5, 27.5, -1621.5, 1.95), B = [.36, .26, .17], P = [[-2.7, .12, .5], [-1.6, .55, .33], [0, .72, .26], [1.6, .6, .33], [2.9, .22, .62]], e = (p, k, y) => [p[0], y, p[1] * k]; // flat bottomed ferry boat with a square sail
  for (let i = 0; i < 4; i++) { const a = P[i], b = P[i + 1]; for (const k of [-1, 1]) { const q = [e(a, k * .7, -.2), e(b, k * .7, -.2), e(b, k, b[2]), e(a, k, a[2])], c = tint(B, .9 + H(i, 640) * .25); k > 0 ? S.quad(...q, c).quad(...[...q].reverse(), tint(c, .7)) : S.quad(...[...q].reverse(), c).quad(...q, tint(c, .7)); } S.quad(e(a, .85, .1), e(b, .85, .1), e(b, -.85, .1), e(a, -.85, .1), tint(B, 1.15)); }
  for (const [i, x] of [[0, -2.7], [4, 2.9]]) { const p = P[i]; S.box(x, -.2, 0, .1, p[2] + .25, p[1] * 2, B, { bottom: true }); }
  S.bar([.3, 0, 0], [.3, 4.3, 0], .06, .04, 6, tint(B, 1.2), 1); const sail = [.72, .53, .28];
  for (let k = 0; k < 4; k++) { const y = 1.1 + k * .75, w = 1.05 - k * .06, b = t => .3 - .22 * sin(PI * t), q = [[b(k / 4), y, w], [b(k / 4), y, -w], [b((k + 1) / 4), y + .72, -w + .06], [b((k + 1) / 4), y + .72, w - .06]], c = tint(sail, .92 + (k & 1) * .1); S.quad(...q, c).quad(...[...q].reverse(), c).bar([.3, y, -w - .05], [.3, y, w + .05], .025, .025, 4, B); }
}

export function* build(s, env, out) {
  yield* [stones, bridge, weir, falls][s.kind](s, out, env);
  if (s.kind > 1) return;
  yield; sign(out, env, s, -max(2.2, min(s.la, 3.4)), 1, '위험', '비가 오거나 물이 불면', '건너지 마세요');
  yield; sign(out, env, s, s.L + max(2.2, min(s.lb, 3.4)), -1, '주의', '하천 수위 상승 시', '통행을 금지합니다');
}
