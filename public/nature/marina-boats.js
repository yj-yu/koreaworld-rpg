// Moored boats and floating docks of three marinas on the Han river: Yeouido (Seoul Marina), Banpo and Jamwon.
// Places, lengths and beams: public/data/nature/marina-boats.json, read by eye off a satellite picture. The kinds, colours, cabins, masts and the heights
//   above the water are ESTIMATES; no make or name of a real boat is meant. The boats lie still and nobody boards them; the docks can be walked on.
import { hash, tint } from './kit.js';
export const id = 'marina-boats', R = 380, FINE = 80;
const { atan2, hypot, max, min, round } = Math;
const WY = 3.55, DOCK = WY + .5;
const WHITE = [.88, .88, .86], CREAM = [.83, .81, .75], GLASS = [.1, .13, .16], TEAK = [.52, .46, .39], SEAT = [.74, .7, .62], PLANK = [.5, .48, .44], FLOAT = [.24, .26, .28], PILE = [.3, .31, .32], STEEL = [.8, .82, .83], BLUE = [.16, .27, .43], CANVAS = [.2, .28, .42];
const STRIPE = [BLUE, [.1, .12, .16], [.5, .13, .13], [.2, .4, .45], WHITE];

export async function load(env) {
  return (await env.json('nature/marina-boats.json')).marinas.map(m => { const L = [...m.docks.flatMap(d => [[d[0], d[1]], [d[2], d[3]]]), ...m.boats.map(b => [b[0], b[1]])], X = L.map(p => p[0]), Z = L.map(p => p[1]), x = (min(...X) + max(...X)) / 2, z = (min(...Z) + max(...Z)) / 2; return { k: m.id, x, z, r: max(...L.map(p => hypot(p[0] - x, p[1] - z))) + 4, docks: m.docks, boats: m.boats }; });
}
export const sites = (D, x, z, r) => D.filter(s => hypot(s.x - x, s.z - z) < r + s.r);

// stations of the hull from the stern to the bow: [place, half beam at the deck, half beam at the water, height of the deck], shares of length, beam, freeboard
const HULL = [[0, .43, .38, .9], [.3, .49, .43, .92], [.55, .49, .38, .98], [.73, .41, .26, 1.08], [.87, .27, .12, 1.19], [.96, .11, .03, 1.29], [1, .015, .01, 1.35]];
/** One boat in the frame of F and N: stern at 0, bow along +x, water at y 0. L length, B beam, kind m, c, s or o */
export function boat(F, N, L, B, kind, h, openHelm = false) {
  const c = kind === 'c', fb = min(1.7, max(.55, L * (kind === 'o' ? .09 : .105))), col = h(1) < .75 ? WHITE : CREAM, line = STRIPE[Math.floor(h(2) * 5)], hull = kind === 's' && h(3) < .4 ? BLUE : col;
  const S = HULL.map(([t, a, w, y]) => c && t > .8 ? [t * L, B * (t === 1 ? .3 : .44), B * (t === 1 ? .2 : .36), y * fb * .92] : [t * L, a * B, w * B, y * fb]);
  for (let i = 0; i + 1 < S.length; i++) for (const e of [1, -1]) {
    const [x0, a0, w0, y0] = S[i], [x1, a1, w1, y1] = S[i + 1], q = (k, lo) => lo === 2 ? [k ? x1 : x0, k ? y1 : y0, e * (k ? a1 : a0)] : lo ? [k ? x1 : x0, (k ? y1 : y0) * .72, e * (k ? a1 * .95 + w1 * .05 : a0 * .95 + w0 * .05)] : [k ? x1 : x0, -.3, e * (k ? w1 : w0)];
    const face = (a, b, d, g, k) => e > 0 ? F.quad(a, b, d, g, k) : F.quad(b, a, g, d, k);
    face(q(0, 0), q(1, 0), q(1, 1), q(0, 1), hull); face(q(0, 1), q(1, 1), q(1, 2), q(0, 2), line);
  }
  // deck, with a cockpit let into the stern of all but the wide boats
  const well = c ? 0 : min(.5, fb * .5);
  for (let i = 0; i + 1 < S.length; i++) {
    const [x0, a0, , y0] = S[i], [x1, a1, , y1] = S[i + 1]; if (i || c) { F.quad([x0, y0, a0], [x1, y1, a1], [x1, y1, -a1], [x0, y0, -a0], col); continue; }
    const m = .84, u = x0 + .22, v = x1, f = y0 - well, b0 = a0 * m, b1 = a1 * m; F.quad([u, f, b0], [v, f, b1], [v, f, -b1], [u, f, -b0], TEAK);
    for (const e of [1, -1]) { const Q = (a, b, d, g, k) => e > 0 ? F.quad(a, b, d, g, k) : F.quad(b, a, g, d, k); Q([x0, y0, e * a0], [v, y1, e * a1], [v, y1, e * b1], [u, y0, e * b0], col); Q([u, y0, e * b0], [v, y1, e * b1], [v, f, e * b1], [u, f, e * b0], tint(col, .9)); }
    F.quad([x0, y0, a0], [u, y0, b0], [u, y0, -b0], [x0, y0, -a0], col); F.quad([u, y0, b0], [u, f, b0], [u, f, -b0], [u, y0, -b0], tint(col, .9)); F.quad([v, f, b1], [v, y1, b1], [v, y1, -b1], [v, f, -b1], tint(col, .9));
    N.box(u + .32, f, 0, .5, .36, b0 * 1.8, SEAT);
  }
  { const [, a, w, y] = S[0]; F.quad([0, -.3, -w], [0, -.3, w], [0, y, a], [0, y, -a], hull); } // the stern
  if (c) { const [x, a, w, y] = S.at(-1); F.quad([x, -.3, w], [x, -.3, -w], [x, y, -a], [x, y, a], hull); }
  // a deck house with a raked front that narrows towards the bow: wall, band of windows, roof
  const y = fb * .95, house = (x0, x1, w, y0, ht, rake, nose = .72, sill = .36) => {
    const P = (t, e, front, o = 0) => { const q = t * ht, x = front ? x1 - rake * t + o : x0 + .12 * q - o, h = (w / 2 * (front ? nose : 1) + o) * (1 - .1 * t); return [x, y0 + q, e * h]; };
    for (const [a, b, k, o] of [[0, sill, col, 0], [sill, .86, GLASS, -.015], [.86, 1, col, .06]]) for (const [e0, f0, e1, f1] of [[1, 0, 1, 1], [1, 1, -1, 1], [-1, 1, -1, 0], [-1, 0, 1, 0]]) F.quad(P(a, e0, f0, o), P(a, e1, f1, o), P(b, e1, f1, o), P(b, e0, f0, o), k);
    F.quad(P(1, 1, 0, .06), P(1, 1, 1, .06), P(1, -1, 1, .06), P(1, -1, 0, .06), col); return y0 + ht;
  };
  const shade = (x0, x1, w, y0, ht) => { F.box((x0 + x1) / 2, y0 + ht, 0, x1 - x0, .07, w, CANVAS); for (const i of [x0 + .1, x1 - .1]) for (const e of [1, -1]) N.box(i, y0, e * (w / 2 - .08), .045, ht, .045, STEEL); };
  if (c) { const t = house(L * .14, L * .84, B * .76, y, 2.15, .5, .9); if (L > 12) shade(L * .2, L * .56, B * .6, t, 1.9); }
  else if (kind === 'm') {
    const big = L > 9, t = house(L * .3, L * .78, B * .7, y, big ? 1.55 : 1.15, L * .16, .5);
    if (big) { house(L * .32, L * .56, B * .5, t, .75, L * .05, .8, .55); shade(L * .28, L * .46, B * .5, t, 1.75); }
  } else if (kind === 's') {
    house(L * .3, L * .74, B * .56, y, .55, L * .1, .5, .3);
    const H = L * 1.25; F.bar([L * .56, y, 0], [L * .56, y + H, 0], .08, .05, 5, STEEL); F.bar([L * .55, y + 1.35, 0], [L * .1, y + 1.3, 0], .13, .1, 5, h(4) < .5 ? CANVAS : [.7, .69, .65], 1);
    N.bar([L * .98, fb * 1.34, 0], [L * .56, y + H * .97, 0], .012, .012, 3, STEEL); N.bar([.05, fb * .9, 0], [L * .56, y + H * .97, 0], .012, .012, 3, STEEL);
  } else {
    // The boardable yacht needs knee room behind the dashboard.
    const depth = openHelm ? .08 : .5;
    N.box(L * .42 + (.5 - depth) / 2, y, 0, depth, .75, B * .3, col);
    N.box(L * .52, y + .5, 0, .06, .5, B * .55, GLASS); N.box(L * .36, y, 0, .45, .4, B * .5, SEAT);
  }
  if (kind === 'm' || kind === 'o') { const n = L > 10 ? 0 : 1; if (n) { N.box(-.22, .1, 0, .4, fb + .25, .36, [.13, .14, .15]); } } // outboard engine
  if (kind !== 'o' && !c) for (const e of [1, -1]) { // bow rail
    const P = [[L * .73, S[3][3], S[3][1] * .92 * e], [L * .87, S[4][3], S[4][1] * .88 * e], [L * .985, S[6][3], 0]]; for (let i = 0; i < 2; i++) N.bar([P[i][0], P[i][1] + .55, P[i][2]], [P[i + 1][0], P[i + 1][1] + .5, P[i + 1][2]], .02, .02, 3, STEEL); for (const p of P.slice(0, 2)) N.box(p[0], p[1], p[2], .035, .55, .035, STEEL); }
  for (const t of [.25, .55]) for (const e of [1, -1]) N.bar([L * t, .12, e * (B * .485 + .07)], [L * t, .62, e * (B * .49 + .07)], .07, .07, 5, FLOAT, 1); // fenders
}
export function* build(s, env, out) {
  const F = out.far, N = out.near;
  for (const [x0, z0, x1, z1, w] of s.docks) {
    const L = hypot(x1 - x0, z1 - z0), yaw = atan2(-(z1 - z0) / L, (x1 - x0) / L), n = max(1, round(L / 9)); F.at(x0, 0, z0, yaw); N.at(x0, 0, z0, yaw);
    F.box(L / 2, WY - .3, 0, L, .62, w * .9, FLOAT); F.box(L / 2, DOCK - .18, 0, L, .18, w, PLANK); out.path(x0, z0, DOCK, yaw, [[0, 0], [L, 0]], w / 2 - .02);
    for (let i = 0; i <= n; i++) { const e = (i & 1 ? 1 : -1) * (w / 2 + .16); F.bar([min(L - .3, max(.3, L * i / n)), WY - 1.5, e], [min(L - .3, max(.3, L * i / n)), DOCK + 1.7, e], .15, .15, 6, PILE, 1); }
    if (w > 1.5) for (let q = 4; q < L - 2; q += 9) { N.box(q, DOCK, w / 2 - .2, .22, .95, .22, WHITE); N.mark(0, .7).box(q, DOCK + .95, w / 2 - .2, .24, .1, .24, [1, .9, .7]); N.mark(); } // power posts
    yield;
  }
  for (const [i, [bx, bz, sx, sz, B, kind]] of s.boats.entries()) {
    const L = hypot(bx - sx, bz - sz), yaw = atan2(-(bz - sz) / L, (bx - sx) / L), h = q => hash(round(bx * 3), round(bz * 3), q + i);
    F.at(sx, WY, sz, yaw); N.at(sx, WY, sz, yaw); boat(F, N, L, B, kind, h);
    for (let q = B / 2; q < L; q += B * .8) { const t = min(q, L - B * .3); out.solid(sx + (bx - sx) * t / L, sz + (bz - sz) * t / L, B * .36, WY + 2.4); } yield;
  }
}
