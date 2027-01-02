// The floating buildings of the Han river: restaurants, marinas, cruise terminals, rescue stations and boathouses, each kind with its own look.
// Shapes only, no scene (./float-houses.js puts them on the river, tests/float-houses.mjs checks them).
// Compared with the pictures of the facility list on hangang.seoul.go.kr (looked at, not kept). ESTIMATES: heights, colours, window grids and all that
// the pictures do not show; kinds given to a building without a picture (no src in data/hangang/float-houses.json) are a guess. No name, logo or sign.
// Axes: x along the building, z across it with +z = the river, y metres above the deck of the pontoon. Walls stand at x = +-a, z = +-b.
import { kit, poly, block, PAINT, DECK, STEEL, LAMP, CABIN } from '../traffic-ext/boat-geometry.js';
const { min, max, round, sin, cos, PI, hypot, abs, floor } = Math;

const WHITE = [.62, .63, .62], GREY = [.34, .36, .37], CONC = [.3, .3, .29], DARK = [.045, .05, .058], GLASS = [.05, .085, .1], NAVY = [.03, .06, .13], WOOD = [.3, .17, .09], CREAM = [.55, .5, .41],
  GREEN = [.05, .16, .06], RED = [.42, .035, .03], ORANGE = [.6, .17, .03], BLUE = [.07, .13, .36], TEAL = [.04, .24, .24], PINK = [.3, .125, .165], BRONZE = [.3, .13, .05], GOLD = [.42, .3, .12], PALE = [.55, .6, .61], VIOLET = [.16, .06, .34], RIM = [.6, .64, .66], PANE = [.24, .3, .32];
const F = 3.5; // height of a storey

export const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** Rectangle with round corners of radius r (r0 at the -x end, r1 at the +x end) */
const soft = (x0, x1, z0, z1, r0, r1 = r0, n = 3) => [[x1, z1, r1, 0], [x0, z1, r0, 1], [x0, z0, r0, 2], [x1, z0, r1, 3]].flatMap(([x, z, r, q]) => Array.from({ length: n + 1 }, (_, k) => { const w = (q + k / n) * PI / 2; return [x - r * (q === 0 || q === 3 ? 1 : -1) + r * cos(w), z - r * (q < 2 ? 1 : -1) + r * sin(w)]; }));
export const oval = (rx, rz, n = 18, cx = 0, cz = 0) => Array.from({ length: n }, (_, k) => [cx + rx * cos(k / n * 2 * PI), cz + rz * sin(k / n * 2 * PI)]);
const mid = P => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
/** A convex outline moved out by d */
export const grow = (P, d) => { const n = P.length, [cx, cz] = mid(P), N = P.map((p, i) => { const q = P[(i + 1) % n], l = hypot(q[0] - p[0], q[1] - p[1]) || 1, v = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l], s = v[0] * (p[0] - cx) + v[1] * (p[1] - cz) < 0 ? -1 : 1; return [v[0] * s, v[1] * s]; }); return P.map((p, i) => { const m = N[(i + n - 1) % n], k = N[i], c = 1 + m[0] * k[0] + m[1] * k[1]; return [p[0] + (m[0] + k[0]) * d / c, p[1] + (m[1] + k[1]) * d / c]; }); };

export function maker(h) {
  const G = kit(0), S = []; let seed = abs(round(h.x * 7 + h.z * 3)) % 997;
  const rand = () => { const v = sin(++seed * 12.9898) * 43758.5453; return v - floor(v); };
  /** pane: glass a little brighter or darker, some rooms lit at night */
  const pane = (P, out, tint = GLASS, on = .6) => { const r = rand(); poly(G, P, tint.map((v, i) => v * (.65 + 1.1 * r) + [.012, .02, .024][i]), [CABIN[0], on * (.2 + .8 * rand())], out); };
  const edges = (P, f) => { const c = mid(P); P.forEach((p, i) => { const q = P[(i + 1) % P.length], l = hypot(q[0] - p[0], q[1] - p[1]); if (l < .02) return; let nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l; if (nx * (p[0] - c[0]) + nz * (p[1] - c[1]) < 0) { nx = -nx; nz = -nz; } f(p, q, l, [nx, 0, nz]); }); };
  const lid = (P, y, col, m = DECK, up = 1) => poly(G, P.map(p => [p[0], y, p[1]]), col, m, [0, up, 0]);
  const strip = (P, y0, y1, col, m = PAINT) => edges(P, (p, q, l, n) => poly(G, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], col, m, n));
  /** Storey: walls of colour col from y0 to y1 with panes from g0 to g1 above y0, one every bay metres, gap between them */
  const storey = (P, y0, y1, col, { g = [.9, 2.7], bay = 2.8, gap = .16, tint, on, only = () => true, solid = true, m = PAINT } = {}) => {
    strip(P, y0, y1, col, m); if (solid) S.push({ P, y0, y1 }); if (!g) return;
    edges(P, (p, q, l, n) => { if (!only(n)) return; const k = max(1, round(l / bay)), w = l / k, e = min(gap, w * .3) / 2, at = (s, y) => [p[0] + (q[0] - p[0]) * s / l + n[0] * .03, y, p[1] + (q[1] - p[1]) * s / l + n[2] * .03]; for (let i = 0; i < k; i++) pane([at(i * w + e, y0 + g[0]), at((i + 1) * w - e, y0 + g[0]), at((i + 1) * w - e, y0 + g[1]), at(i * w + e, y0 + g[1])], n, tint, on); });
  };
  /** Glass from floor to ceiling */
  const curtain = (P, y0, y1, col = RIM, o = {}) => storey(P, y0, y1, col, { g: [.12, y1 - y0 - .1], bay: 2.4, gap: .12, ...o });
  /** Plate over an outline, d metres wider than it */
  const plate = (P, y, th, d, col, top = CONC, m = PAINT) => { const Q = grow(P, d); strip(Q, y, y + th, col, m); lid(Q, y + th, top); if (d > .3) lid(Q, y, col, m, -1); };
  /** Railing round an outline: a band of glass or bars and a hand rail */
  const fence = (P, y, d = -.15, col = RIM, band = PANE) => edges(grow(P, d), (p, q, l, n) => { const w = (e0, e1, c, m) => poly(G, [[p[0], y + e0, p[1]], [q[0], y + e0, q[1]], [q[0], y + e1, q[1]], [p[0], y + e1, p[1]]], c, m, n); w(.12, .86, band, [.12, 0]); w(.98, 1.06, col, STEEL); });
  const box = (x, y, z, sx, sy, sz, col, m) => block(G, x, y, z, sx, sy, sz, col, m), solid = (x0, x1, z0, z1, y0, y1) => S.push({ P: rect(x0, x1, z0, z1), y0, y1 });
  const post = (x, y0, y1, z, col = RIM, w = .16) => box(x, y0, z, w, y1 - y0, w, col, STEEL);
  /** Square or round tent on a pole */
  const cone = (x, y, z, r, hgt, col, n = 4) => { const p = k => [x + r * cos((k + .5) / n * 2 * PI), y, z + r * sin((k + .5) / n * 2 * PI)]; for (let k = 0; k < n; k++) { const u = p(k), v = p(k + 1); poly(G, [u, v, [x, y + hgt, z]], col, DECK, [u[0] + v[0] - 2 * x, 1, u[2] + v[2] - 2 * z]); } };
  const parasol = (x, y, z, col) => { post(x, y, y + 2.3, z, RIM, .06); cone(x, y + 2.1, z, 1.7, .6, col); };
  const drum = (x, y0, y1, z, r, col, n = 8, m = PAINT, top = col) => { const P = oval(r, r, n, x, z); strip(P, y0, y1, col, m); lid(P, y1, top); };
  /** A door with its frame on the wall z */
  const door = (x, z, y = 0, w = 2.2, col = WHITE) => { const s = z < 0 ? -1 : 1; box(x, y, z + s * .06, w + .3, 2.65, .12, col); poly(G, [[x - w / 2, y + .05, z + s * .14], [x + w / 2, y + .05, z + s * .14], [x + w / 2, y + 2.4, z + s * .14], [x - w / 2, y + 2.4, z + s * .14]], GLASS, [.07, 1], [0, 0, s]); };
  const roofBits = (P, y) => { const [x, z] = mid(P), r = rand(); box(x + r * 3 - 1.5, y, z, 1.8, 1.1, 1.1, GREY); box(x + r * 3 + 1.6, y, z + .4, 1, .8, .9, CONC); };
  return { G, S, rand, pane, edges, lid, strip, storey, curtain, plate, fence, box, solid, post, cone, parasol, drum, door, roofBits };
}

/** One function for each kind of building: (tools, a, b, storeys) */
export const STYLES = {
  // hut or boat store
  shed(o, a, b) { const P = rect(-a, a, -b, b), c = [WHITE, GREY, NAVY, CREAM][floor(o.rand() * 4)]; o.storey(P, 0, 2.7, c, { g: [1, 2.1], bay: 3.4, gap: 1.6 }); o.plate(P, 2.7, .22, .35, WHITE, GREY); o.door(a * .3, -b, 0, 1.3, RIM); },
  // one long storey under a flat roof
  cabin(o, a, b) { const P = rect(-a, a, -b, b); o.storey(P, 0, 3.3, WHITE, { bay: 2.2, gap: .5, g: [.95, 2.6] }); o.plate(P, 3.3, .4, 1, WHITE, GREY); o.door(-a * .3, -b); o.roofBits(P, 3.7); for (const x of [-a - .7, a + .7]) o.post(x, 0, 3.3, b + .7, WHITE); },
  // club house: a full storey, a glazed one set back behind a terrace
  club(o, a, b) {
    const P = rect(-a, a, -b, b), Q = rect(-a * .45, a - .4, -b + .3, b - 1); o.storey(P, 0, F, WHITE, { bay: 2.6, gap: .5 }); o.plate(P, F, .35, .5, WHITE, WOOD); o.fence(P, F + .35, .4);
    o.curtain(Q, F + .35, 2 * F + .1, WHITE, { bay: 2.6 }); o.plate(Q, 2 * F + .1, .35, .9, WHITE, GREY); o.door(0, -b); o.roofBits(Q, 2 * F + .45); o.post(a - 1, 2 * F + .4, 2 * F + 5, 0, RIM, .1); for (const k of [-.62, -.85]) o.parasol(a * k, F + .35, b * .35, CREAM);
  },
  // glass restaurant with plates between the storeys
  glass(o, a, b, f) { const P = rect(-a, a, -b, b); for (let k = 0; k < f; k++) { o.curtain(P, k * (F + .3), k * (F + .3) + F, RIM); o.plate(P, k * (F + .3) + F, .3, k < f - 1 ? .9 : .6, WHITE, WOOD); } const y = f * (F + .3); o.fence(P, y, .5); o.box(-a * .6, y, -b * .3, a * .45, 2.5, b * .9, GREY); o.door(a * .2, -b); for (let k = 0; k < min(4, a / 5); k++) o.parasol(a * (.05 + k * .24), y, b * .35, CREAM); },
  // white storey below, open roof with a canopy, a dark wall at the end where one comes in
  terrace(o, a, b) {
    const P = rect(-a, a, -b, b), y = F + .35; o.curtain(P, 0, F, WHITE); o.plate(P, F, .35, .6, WHITE, WOOD); o.fence(P, y, .5); const Q = rect(-a * .2, a - .8, -b + .6, b - .8);
    o.edges(Q, (p, q, l) => { const n = max(1, round(l / 5)); for (let k = 0; k < n; k++) o.post(p[0] + (q[0] - p[0]) * k / n, y, y + 2.8, p[1] + (q[1] - p[1]) * k / n); }); o.plate(Q, y + 2.8, .25, .5, DARK, DARK);
    o.box(-a - .2, 0, 0, .5, y + 2.6, 2 * b + 1.4, DARK); o.box(-a + a * .3, 0, -b - .35, a * .62, y + 2.6, .4, DARK); o.solid(-a - .5, a, -b - .6, b, 0, y); for (let k = 0; k < 3; k++) o.box(a * (.1 + .3 * k), y + 3.05, 0, 2.4, .8, 1.1, GREEN, DECK); o.door(a * .3, -b);
  },
  // plain concrete with one taller block and a row of round tents on the roof
  dome(o, a, b) {
    const P = rect(-a, a, -b, b), Q = rect(-a, -a * .45, -b - .3, b); o.storey(P, 0, 4, CONC, { bay: 4, gap: 2, g: [1, 2.8], only: n => n[2] > .5 || n[0] > .5 }); o.plate(P, 4, .3, .1, CONC, WOOD); o.fence(P, 4.3, 0); o.storey(Q, 0, 7, CONC, { g: null }); o.lid(Q, 7, GREY);
    const m = max(2, floor(a * 1.4 / 3.4)), x0 = -a * .4 + 1.6; for (let k = 0; k < m; k++) { const x = x0 + k * (a * 1.4 - 2.4) / max(1, m - 1), n = 8; o.drum(x, 4.3, 5.5, -b * .3, 1.45, WHITE, n, DECK); o.cone(x, 5.5, -b * .3, 1.45, 1.1, WHITE, n); } for (const x of [-a * .4, a * .3, a - .4]) o.post(x, 4.3, 7.6, b - .4, DARK, .08); o.door(-a * .3, -b, 0, 2, DARK);
  },
  // long white boat station, bands and ribbons of windows, all decks open round about
  terminal(o, a, b) {
    const P = rect(-a, a, -b + .8, b - .8), Q = rect(-a * .82, a * .7, -b * .7, b * .62); o.storey(P, 0, F, WHITE, { g: [.8, 2.8] }); o.plate(P, F, .5, 1.1, WHITE, GREY); o.fence(P, F + .5, 1, RIM, WHITE); o.storey(Q, F + .5, 2 * F + .3, WHITE, { g: [.6, 2.6] }); o.plate(Q, 2 * F + .3, .4, .9, WHITE, GREY);
    o.box(0, 2 * F + .7, -b * .3, 5, 2, .5, WHITE); o.roofBits(Q, 2 * F + .7); o.door(-1, -b + .8, 0, 3); for (const x of [-a * .5, a * .5]) o.door(x, -b + .8); for (const x of [-a, a]) o.post(x, 0, 6.5, b - .3, RIM, .1); o.parasol(a * .82, F + .5, 0, CREAM);
  },
  // the same in cream with dark ribbons, three storeys
  hall(o, a, b, f) { const P = rect(-a, a, -b, b); for (let k = 0; k < f; k++) { o.storey(P, k * F, (k + 1) * F, k ? DARK : CREAM, { g: [.7, 2.7], bay: 3 }); o.strip(rect(-a - .5, a + .5, -b - .5, b + .5), (k + 1) * F - .55, (k + 1) * F, CREAM); o.lid(rect(-a - .5, a + .5, -b - .5, b + .5), (k + 1) * F, WOOD); o.lid(rect(-a - .5, a + .5, -b - .5, b + .5), (k + 1) * F - .55, CREAM, PAINT, -1); o.fence(P, (k + 1) * F, .4, CREAM); } o.door(0, -b); for (const x of [-a * .5, 0, a * .5]) o.parasol(x, f * F, 0, CREAM); },
  // three storeys in bands and a tower of green glass over the way in
  tower(o, a, b, f) { STYLES.hall(o, a, b, f); const Q = rect(-3.6, 3.6, -b - 2.6, -b + 3); o.curtain(Q, 0, f * F + 2.6, DARK, { tint: [.03, .15, .13], bay: 1.8, g: [.1, f * F + 2.4] }); for (let k = 1; k < 5; k++) o.strip(grow(Q, .06), k * 2.6, k * 2.6 + .12, DARK); o.plate(Q, f * F + 2.6, .3, .2, DARK, GREY); o.door(0, -b - 2.6, 0, 3, RIM); for (let k = 0; k < 7; k++) { const w = (k + 1) / 8 * PI; o.box(cos(w) * 2.2, f * F + 2.9, -b - 1.6, .3, .7 + sin(w) * 2, .2, RIM, STEEL); } },
  // glass hall whose roof falls from the far end to a dark tower with the stairs, thin lines of light up the walls
  slope(o, a, b) {
    const hi = 11, lo = 7.2, Y = x => lo + (hi - lo) * (a + x) / (2 * a), n = round(a * 2 / 1.7); o.solid(-a, a, -b, b, 0, lo);
    for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const u = -a + 2 * a * k / n, v = -a + 2 * a * (k + 1) / n; for (let y = 0; y < Y(u) - .5; y += 3.6) o.pane([[u, y, s * b], [v, y, s * b], [v, min(y + 3.6, Y(v)), s * b], [u, min(y + 3.6, Y(u)), s * b]], [0, 0, s], undefined, .9); poly(o.G, [[u - .06, 0, s * (b + .06)], [u + .06, 0, s * (b + .06)], [u + .06, Y(u), s * (b + .06)], [u - .06, Y(u), s * (b + .06)]], RIM, LAMP, [0, 0, s]); }
    for (const y of [3.5, 7]) for (const s of [-1, 1]) { poly(o.G, [[-a, y, s * (b + .04)], [a, y, s * (b + .04)], [a, y + .3, s * (b + .04)], [-a, y + .3, s * (b + .04)]], DARK, PAINT, [0, 0, s]); }
    o.pane([[a, 0, -b], [a, 0, b], [a, hi, b], [a, hi, -b]], [1, 0, 0]); poly(o.G, [[-a, lo, -b], [a, hi, -b], [a, hi, b], [-a, lo, b]], GREY, PAINT, [0, 1, 0]); o.storey(rect(-a - 3, -a + 1.2, -b - .4, b + .4), 0, 12, DARK, { g: null }); o.lid(rect(-a - 3, -a + 1.2, -b - .4, b + .4), 12, GREY); o.door(a * .4, -b);
  },
  // training hall: one high storey under a thick roof that rises over the glazed end
  eave(o, a, b) {
    const P = rect(-a, a, -b, b); o.storey(P, 0, 4, WHITE, { g: [2.2, 3.7], bay: 1.9, gap: .1 }); for (const s of [-1, 1]) { o.pane([[a * .35, .2, s * (b + .04)], [a - .2, .2, s * (b + .04)], [a - .2, 3.8, s * (b + .04)], [a * .35, 3.8, s * (b + .04)]], [0, 0, s]); }
    const Y = x => 4 + (x + a) / (2 * a) * 1.7, X0 = -a - .8, X1 = a + 3, Z = b + 1.4, c = (x, z, d) => [x, Y(x) + d, z]; poly(o.G, [c(X0, -Z, .5), c(X1, -Z, .5), c(X1, Z, .5), c(X0, Z, .5)], GREY, PAINT, [0, 1, 0]); poly(o.G, [c(X0, -Z, 0), c(X1, -Z, 0), c(X1, Z, 0), c(X0, Z, 0)], WHITE, PAINT, [0, -1, 0]); for (const s of [-1, 1]) { poly(o.G, [c(X0, s * Z, 0), c(X1, s * Z, 0), c(X1, s * Z, .5), c(X0, s * Z, .5)], WHITE, PAINT, [0, 0, s]); poly(o.G, [[-a, 4, s * b], [a, 4, s * b], [a, Y(a), s * b]], WHITE, PAINT, [0, 0, s]); } for (const x of [X0, X1]) poly(o.G, [c(x, -Z, 0), c(x, Z, 0), c(x, Z, .5), c(x, -Z, .5)], WHITE, PAINT, [x, 0, 0]); poly(o.G, [[a, 4, -b], [a, 4, b], [a, Y(a), b], [a, Y(a), -b]], GLASS, CABIN, [1, 0, 0]);
    o.door(-a * .1, -b); for (const z of [-b, b]) o.post(a + 2.4, 0, Y(a + 2.4), z, WHITE, .22);
  },
  // white decks with round corners and black ribbons, open roof
  round(o, a, b, f) { for (let k = 0; k < f; k++) { const P = soft(-a + k * 1.2, a - k * 1.8, -b + k * .7, b - k * .7, b * .42, b * .6, 4), y = k * 3.3; o.storey(P, y, y + 2.6, DARK, { g: [.25, 2.4], bay: 2.6, gap: .08 }); o.plate(P, y + 2.6, .7, .7, WHITE, WOOD); if (k === f - 1) { o.fence(P, y + 3.3, .5); for (const [x, z] of [[-.5, .3], [-.2, -.3], [.1, .3], [.4, -.2]]) o.parasol(x * a, y + 3.3, z * b, GREEN); o.box(-a * .72, y + 3.3, 0, 3, 2.4, 3, WHITE); } } o.door(0, -b, 0, 2.6); },
  // office on a narrow foot, the upper storey wider and glazed under a bowed roof
  stilt(o, a, b) {
    const P = rect(-a * .72, a * .8, -b + 1, b - 1), Q = rect(-a, a, -b, b), n = 8, y = 6.6, Y = x => y + 2.6 + 1.3 * (1 - (x / (a + 1.2)) ** 2); o.storey(P, 0, 3.4, WHITE, { bay: 2.4, gap: .8, g: [1, 2.3] }); o.storey(P, 3.4, 5.8, WHITE, { bay: 2.4, gap: .8, g: [.6, 1.9] }); o.plate(P, 3.2, .2, .9, WHITE, GREY); o.fence(P, 3.4, .8); o.storey(Q, 5.8, y, WHITE, { g: null }); o.lid(Q, 5.8, WHITE, PAINT, -1); o.curtain(Q, y, y + 2.6, WHITE, { bay: 1.8, tint: [.03, .12, .11] });
    for (let k = 0; k < n; k++) { const u = -a - 1.2 + (2 * a + 2.4) * k / n, v = -a - 1.2 + (2 * a + 2.4) * (k + 1) / n; poly(o.G, [[u, Y(u) + .3, -b - 1], [v, Y(v) + .3, -b - 1], [v, Y(v) + .3, b + 1], [u, Y(u) + .3, b + 1]], GREY, PAINT, [0, 1, 0]); for (const s of [-1, 1]) { poly(o.G, [[u, Y(u) - .1, s * (b + 1)], [v, Y(v) - .1, s * (b + 1)], [v, Y(v) + .3, s * (b + 1)], [u, Y(u) + .3, s * (b + 1)]], WHITE, PAINT, [0, 0, s]); if (k && k < n - 1) poly(o.G, [[u, y + 2.6, s * b], [v, y + 2.6, s * b], [v, Y(v), s * b], [u, Y(u), s * b]], WHITE, PAINT, [0, 0, s]); } }
    for (const x of [-a + .6, a - .6]) for (const z of [-b + .6, b - .6]) o.post(x, 0, 5.8, z, WHITE, .3); o.door(0, -b + 1);
  },
  // cruise terminal: glazed storeys behind two white ribbons that cross and run on along the edges of the floors
  ribbon(o, a, b) {
    const P = rect(-a, a, -b, b), y1 = 4.6, y2 = 9.4, n = 14; o.curtain(P, 0, y1, DARK, { bay: 3, g: [.1, 4.4] }); o.curtain(rect(-a * .55, a, -b, b), y1, y2, DARK, { bay: 3, g: [.1, 4.6] }); o.plate(rect(-a * .55, a, -b, b), y2, .3, .3, WHITE, WOOD); o.lid(P, y1 + .01, WOOD); o.fence(rect(-a, -a * .5, -b, b), y1, 0);
    const X = -a * .25, A = x => x > X ? y1 - .3 : y1 - .3 + (y2 - y1) * (1 - cos((X - x) / (a * .75 + 3) * PI * 1.15)) / 2, B = x => x > X ? y2 - .4 : y2 - .4 - (y2 - y1) * (1 - cos((X - x) / (a * .75 + 3) * PI)) / 2;
    for (const [f, h, d] of [[A, 1.5, .9], [B, 1.7, 1.15]]) for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const u = -a - 3 + (2 * a + 4) * k / n, v = -a - 3 + (2 * a + 4) * (k + 1) / n, z = s * (b + d); poly(o.G, [[u, f(u), z], [v, f(v), z], [v, f(v) + h, z], [u, f(u) + h, z]], WHITE, PAINT, [0, 0, s]); poly(o.G, [[u, f(u) + h, z], [v, f(v) + h, z], [v, f(v) + h, s * (b - 1)], [u, f(u) + h, s * (b - 1)]], WHITE, PAINT, [0, 1, 0]); poly(o.G, [[u, f(u), z], [v, f(v), z], [v, f(v), s * (b - 1)], [u, f(u), s * (b - 1)]], WHITE, PAINT, [0, -1, 0]); }
    for (const [y, h] of [[y1 - .3, 1.5], [y2 - .4, 1.7]]) poly(o.G, [[a + 1, y, -b - 1], [a + 1, y, b + 1], [a + 1, y + h, b + 1], [a + 1, y + h, -b - 1]], WHITE, PAINT, [1, 0, 0]); o.door(a * .3, -b, 0, 4);
  },
  // rescue station of grey steel boxes, orange at one corner
  steel(o, a, b) { const P = rect(-a, a, -b, b), Q = rect(-a, a * .55, -b, b); o.storey(P, 0, 3.4, GREY, { bay: 3.2, gap: 1.4, g: [1, 2.4] }); o.storey(Q, 3.4, 6.6, [.4, .41, .4], { bay: 3.2, gap: 1.4, g: [1, 2.3] }); o.lid(P, 3.41, GREY); o.plate(Q, 6.6, .25, .15, GREY, CONC); o.fence(P, 3.4, -.1); o.fence(Q, 6.85, 0); o.box(a - 1, 3.4, 0, 1.6, 3, 2 * b, CREAM); o.box(-a + .4, 0, -b - .05, 1, 6.6, .2, ORANGE); o.box(-a * .3, 6.85, 0, 5, 2.3, 2.4, GREY); o.door(a * .1, -b, 0, 3, RIM); o.post(-a * .6, 6.8, 12, 0, RIM, .1); },
  // rescue station: three storeys of glass behind grey louvres, look-out on the roof
  rescue(o, a, b, f) { const P = rect(-a, a, -b, b), y = f * F; o.strip(grow(P, .2), -.4, .7, TEAL); for (let k = 0; k < f; k++) o.storey(P, k * F, (k + 1) * F, GREY, { g: [.3, 3.2], bay: 2.6, gap: .5 }); for (let q = 1.1; q < y; q += .85) o.strip(grow(P, .16), q, q + .16, GREY); o.plate(P, y, .3, .25, GREY, CONC); o.fence(P, y + .3, .1); const Q = oval(2.4, 2.4, 8, -a * .4, 0); o.curtain(Q, y + .3, y + 4.2, GREY, { g: [2, 3.6], bay: 1.8 }); o.plate(Q, y + 4.2, .3, .5, GREY, GREY); o.post(-a * .4, y + 4.5, y + 9, 0, RIM, .1); o.door(0, -b, 0, 3.4); o.box(a * .55, F - .5, -b - .7, 6, .2, 1.5, WHITE); },
  // rescue station behind slats the colour of old timber
  slat(o, a, b) { const P = rect(-a, a, -b, b), C = [.23, .2, .165]; o.storey(P, 0, 7, DARK, { g: [.5, 6.6], bay: 3, on: .4 }); for (let q = .3; q < 6.8; q += .62) o.strip(grow(P, .14), q, q + .3, C); o.plate(P, 7, .4, .2, C, GREY); o.fence(P, 7.4, 0); o.door(-a * .2, -b - .1, 0, 3.4, C); for (const x of [-a * .5, a * .4]) o.box(x, 7.4, 0, 3, 1.6, 2.2, GREY); o.post(a * .7, 7.4, 12, 0, RIM, .1); },
  // two pale storeys and a taller shaft of black glass
  lift(o, a, b) { const P = rect(-a, a, -b, b); o.strip(grow(P, .3), -.5, .3, TEAL); o.storey(P, 0, F, PALE, { bay: 3.6, gap: 2.2, g: [1, 2.3] }); o.storey(P, F, 2 * F, PALE, { bay: 3.6, gap: 2.2, g: [1, 2.3], }); o.plate(P, 2 * F, .25, .1, PALE, WOOD); o.fence(P, 2 * F + .25, -.1); const Q = rect(a * .1, a * .55, -b - .4, -b + 4); o.storey(Q, 0, 2 * F + 3, PALE, { g: null }); o.pane([[a * .16, .3, -b - .44], [a * .42, .3, -b - .44], [a * .42, 2 * F + 2.4, -b - .44], [a * .16, 2 * F + 2.4, -b - .44]], [0, 0, -1], DARK); o.lid(Q, 2 * F + 3, GREY); for (const x of [-a * .8, -a * .2]) for (const z of [-b * .6, b * .6]) o.post(x, 2 * F, 2 * F + 2.7, z, WHITE, .14); o.plate(rect(-a * .8, -a * .2, -b * .6, b * .6), 2 * F + 2.7, .15, .1, WHITE, WHITE); o.door(-a * .2, -b, 0, 2.6); },
  // white, the upper storey hung out with a dark ribbon, roof terrace, a tall block at the side
  lift2(o, a, b) { const P = rect(-a + 1.4, a - 1.4, -b + .9, b - .9), Q = rect(-a, a * .35, -b, b), T = rect(a * .5, a, -b, b - 2); o.storey(P, 0, F, WHITE, { bay: 3, gap: 1, g: [1, 2.6] }); o.storey(Q, F, 2 * F + .2, WHITE, { g: [.7, 2.6], bay: 2.4, gap: .06, tint: DARK }); o.lid(Q, F, WHITE, PAINT, -1); o.strip(grow(Q, .08), 2 * F - .5, 2 * F + .2, [.17, .1, .09]); o.lid(Q, 2 * F + .2, WOOD); o.fence(Q, 2 * F + .2, -.1); o.storey(T, 0, 2 * F + 3.2, WHITE, { g: [1.2, 9.6], bay: 9, gap: 3.4, tint: DARK, only: n => n[2] < -.5 }); o.lid(T, 2 * F + 3.2, GREY); o.lid(P, F + .01, WOOD); for (const x of [-a * .85, a * .15]) for (const z of [-b * .7, b * .7]) o.post(x, 2 * F, 2 * F + 2.9, z, WHITE, .14); o.plate(rect(-a * .85, a * .15, -b * .7, b * .7), 2 * F + 2.9, .18, .1, WHITE, WHITE); o.door(a * .4, -b + .9, 0, 2); },
  // low white training boat: deckhouse with raked ends, a smaller bridge above, green decks
  yacht(o, a, b) {
    o.lid(rect(-a - 1.6, a + 1.6, -b - 1.4, b + 1.4), .03, [.07, .24, .13]); const wedge = (x0, x1, z, y0, y1, rk, col, g) => { const n = max(2, round((x1 - x0) / 2.4)); for (const s of [-1, 1]) { poly(o.G, [[x0, y0, s * z], [x1, y0, s * z], [x1 - rk, y1, s * z], [x0 + rk, y1, s * z]], col, PAINT, [0, 0, s]); for (let k = 0; k < n; k++) { const u = x0 + rk + (x1 - x0 - 2 * rk) * (k + .1) / n, v = x0 + rk + (x1 - x0 - 2 * rk) * (k + .9) / n; o.pane([[u, y0 + g[0], s * (z + .03)], [v, y0 + g[0], s * (z + .03)], [v, y0 + g[1], s * (z + .03)], [u, y0 + g[1], s * (z + .03)]], [0, 0, s]); } } for (const [x, d] of [[x0, 1], [x1, -1]]) { poly(o.G, [[x, y0, -z], [x, y0, z], [x + d * rk, y1, z], [x + d * rk, y1, -z]], col, PAINT, [-d, .3, 0]); const q = (y, e) => [x + d * rk * (y - y0) / (y1 - y0) - d * .04, y, e]; o.pane([q(y0 + g[0], -z * .85), q(y0 + g[0], z * .85), q(y0 + g[1], z * .85), q(y0 + g[1], -z * .85)], [-d, .3, 0], DARK); } o.solid(x0, x1, -z, z, y0, y1); };
    wedge(-a, a, b - .6, 0, 2.9, 1.5, WHITE, [1.1, 2.2]); const R = rect(-a + 1, a - 1, -b, b); o.plate(R, 2.9, .2, .2, WHITE, [.07, .24, .13]); o.fence(R, 3.1, .1, RIM, WHITE); wedge(-a * .35, a * .4, b - 1.5, 3.1, 5.6, .9, WHITE, [.9, 2]); o.plate(rect(-a * .35 + .7, a * .4 - .7, -b + 1.5, b - 1.5), 5.6, .2, .2, WHITE, WHITE); o.post(0, 5.8, 9.4, 0, WHITE, .14); o.box(0, 7.6, 0, .2, .12, 2.2, WHITE); o.door(a * .5, -b + .6, 0, 1.4);
  },
  // two folded volumes of ribbed, milky panels over a glazed foot
  fold(o, a, b) {
    const M = [.5, .55, .57], prism = (x0, x1, z0, z1, y0, ya, yb) => { const n = round((x1 - x0) / 1.7), Y = x => ya + (yb - ya) * (x - x0) / (x1 - x0); for (const [z, s] of [[z0, -1], [z1, 1]]) for (let k = 0; k < n; k++) { const u = x0 + (x1 - x0) * k / n, v = x0 + (x1 - x0) * (k + 1) / n, e = k % 2 ? 1 : .9; poly(o.G, [[u, y0, z], [v, y0, z], [v, Y(v), z], [u, Y(u), z]], M.map(c => c * e), [.3, .35], [0, 0, s]); } for (const x of [x0, x1]) poly(o.G, [[x, y0, z0], [x, y0, z1], [x, Y(x), z1], [x, Y(x), z0]], M, [.3, .35], [x - (x0 + x1) / 2, 0, 0]); poly(o.G, [[x0, ya, z0], [x1, yb, z0], [x1, yb, z1], [x0, ya, z1]], WHITE, PAINT, [0, 1, 0]); poly(o.G, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], WHITE, PAINT, [0, -1, 0]); };
    o.curtain(rect(-a + 1, a - 1, -b + 1, b - 1), 0, 3.2, RIM, { tint: [.05, .13, .13] }); prism(-a, a, -b, b * .3, 3.2, 6.6, 8.2); prism(-a + 3, a - 2.5, -b * .4, b, 3.2, 8.6, 11.2); o.solid(-a, a, -b, b, 3.2, 8); o.door(a * .2, -b + 1, 0, 3);
  },
  // large glass block over a red fascia, roof garden round a smaller glass box
  crown(o, a, b) { const P = rect(-a + 3, a - 3, -b + 3, b - 3), Q = rect(-a * .3, a * .25, -b * .3, b * .35), y = 9.2; o.curtain(P, 0, 3, DARK, { bay: 3.4 }); o.strip(grow(P, 1.2), 3, 3.9, RED); o.lid(grow(P, 1.2), 3.9, WOOD); o.lid(grow(P, 1.2), 3, DARK, PAINT, -1); o.fence(P, 3.9, 1.1); o.curtain(P, 3.9, y, [.3, .38, .37], { bay: 2.8, tint: [.08, .15, .14] }); o.strip(grow(P, .07), 6.4, 6.6, GREY); o.plate(P, y, .3, .15, GREY, WOOD); o.fence(P, y + .3, .05); o.curtain(Q, y + .3, y + 3.8, RIM, { tint: [.08, .15, .14] }); o.plate(Q, y + 3.8, .2, .2, RIM, GREY); for (let k = 0; k < 7; k++) { const x = -a + 5 + k * (2 * a - 10) / 6; for (const s of [-1, 1]) o.box(x, y + .3, s * (b - 4.2), 2, 1.5, 1, GREEN, DECK); } for (const k of [-.75, .5, .72]) o.parasol(a * k * .85, y + .3, b * .3, RED); o.door(0, -b + 3, 0, 4); },
  // arts centre: three storeys whose panels open in waves along both long sides
  wave(o, a, b) {
    const P = rect(-a, a, -b, b), H = 12.2, n = 30, C = [.24, .23, .21], L = [.5, .43, .3]; o.storey(P, 0, H, DARK, { g: null }); o.plate(P, H, .3, .15, L, WOOD); o.fence(P, H + .3, -.2);
    const w1 = t => 5.3 + 1.6 * sin(t * 2 * PI + 2.4), w2 = t => 8 + 1.1 * sin(t * 2 * PI + .9), w3 = t => 10.6 + .9 * sin(t * 2 * PI - .6);
    for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const u = -a + 2 * a * k / n, v = u + 2 * a / n - .05, t = (k + .5) / n, z = s * (b + .05), q = (y0, y1, c, m, d = 0) => poly(o.G, [[u, y0, z + s * d], [v, y0, z + s * d], [v, y1, z + s * d], [u, y1, z + s * d]], c, m, [0, 0, s]); q(0, 1.1, C, PAINT, .05); o.pane([[u, 1.1, z], [v, 1.1, z], [v, w1(t), z], [u, w1(t), z]], [0, 0, s], undefined, .9); q(w1(t), w2(t), C, PAINT, .12); q(w2(t), w3(t), L, [.3, .5], .05); q(w3(t), H, L.map(c => c * .8), [.3, .3], .14); }
    for (const x of [-a, a]) for (let k = 0; k < 8; k++) { const u = -b + 2 * b * k / 8, v = u + 2 * b / 8 - .06, X = x * 1.002, c = (y0, y1, col, m) => poly(o.G, [[X, y0, u], [X, y0, v], [X, y1, v], [X, y1, u]], col, m, [x, 0, 0]); c(5.4, 8, C, PAINT); c(8.2, 11.8, L, [.3, .5]); o.pane([[X, 1.2, u], [X, 1.2, v], [X, 5, v], [X, 5, u]], [x, 0, 0]); } o.door(a * .15, -b - .2, 0, 5, C);
  },
  // black foot, gilded glass above, terraces
  gold(o, a, b, f) { const P = rect(-a, a, -b, b); for (let k = 0; k < f; k++) { const Q = k === 2 ? rect(-a, a * .45, -b, b) : P, y = k * (F + .2); o.curtain(Q, y, y + F - .2, k ? GOLD : DARK, { tint: k ? [.13, .1, .05] : DARK, on: 1 }); o.plate(Q, y + F - .2, .4, .9, k ? GOLD : DARK, WOOD); } o.fence(P, 2 * (F + .2), .7, GOLD); o.fence(rect(-a, a * .45, -b, b), 3 * (F + .2), .7, GOLD); for (const k of [.6, .85]) o.parasol(a * k, 2 * (F + .2), 0, CREAM); o.door(0, -b, 0, 3, GOLD); },
  // two glazed storeys behind a frame of bronze posts and beams, timber skirt, two tall lights
  frame(o, a, b) { const P = rect(-a, a, -b, b), Q = grow(P, .9), y = 8.4; o.strip(grow(P, 1.2), -.4, .9, WOOD); o.lid(grow(P, 1.2), .05, WOOD); o.curtain(P, 0, 4, DARK, { on: 1 }); o.curtain(P, 4, 8, DARK, { on: 1 }); o.strip(grow(P, .2), 3.8, 4.3, DARK); for (const q of [4, y - .35]) o.strip(Q, q, q + .28, BRONZE); o.edges(Q, (p, q, l) => { const n = max(1, round(l / 3.6)); for (let k = 0; k < n; k++) o.post(p[0] + (q[0] - p[0]) * k / n, 0, y, p[1] + (q[1] - p[1]) * k / n, BRONZE, .22); }); o.lid(Q, y, WOOD); o.fence(Q, y, 0, BRONZE); for (const x of [a * .5, a * .62]) o.box(x, y, -b * .4, .55, 5.6, .55, [.5, .68, .72], LAMP); o.box(-a * .5, y, 0, 6, 2.4, 4, DARK); o.door(0, -b, 0, 3.4, BRONZE); },
  // white ship that never sails: three decks with round ends, lawns on the roofs, bridge and mast
  ferry(o, a, b, f) { o.strip(soft(-a - .3, a + .3, -b - .3, b + .3, b * .4, b * .6), -.6, 1, WHITE); let y = 0, x1 = a; for (let k = 0; k < f; k++) { const P = soft(-a + k * 2.2, x1, -b + k * .8, b - k * .8, b * .38, b * .55); o.storey(P, y, y + 2.8, WHITE, { g: [.7, 2.3], bay: 2.3, gap: .7 }); o.plate(P, y + 2.8, .4, .7, WHITE, k ? GREEN : GREY); o.fence(P, y + 3.2, .6, WHITE, WHITE); y += 3.2; x1 -= a * .34; } const c = -a * .15; o.curtain(soft(c - 4, c + 4, -b * .4, b * .4, 1, 2.4), y, y + 2.5, WHITE, { g: [.8, 2.2], bay: 1.6 }); o.plate(soft(c - 4, c + 4, -b * .4, b * .4, 1, 2.4), y + 2.5, .25, .5, WHITE, WHITE); o.drum(c - 6.5, y, y + 3.4, 0, 1.2, WHITE, 10, PAINT, DARK); o.post(c, y + 2.7, y + 8, 0, WHITE, .2); o.box(c, y + 5, 0, .16, .14, 3, WHITE); o.drum(c + 1.4, y + 2.75, y + 3.7, 0, .7, WHITE, 8); for (const k of [.45, .7]) o.parasol(a * k, 3.2, b * .3, CREAM); o.door(a * .1, -b, 0, 3); },
  // low house with red posts under a green hipped roof
  pavilion(o, a, b) { const P = rect(-a, a, -b, b), y = 3, d = 1.1, r = min(b, a) + d; o.storey(P, 0, y, CREAM, { bay: 2.6, gap: .5 }); const Q = rect(-a - d, a + d, -b - d, b + d); o.lid(Q, y, CREAM, PAINT, -1); o.strip(Q, y, y + .25, RED); const c = (x, z) => [x, y + .25, z], R = [-(a + d - r), a + d - r].map(x => [x, y + 2.7, 0]); for (const s of [-1, 1]) { poly(o.G, [c(-a - d, s * (b + d)), c(a + d, s * (b + d)), R[1], R[0]], TEAL, PAINT, [0, 1, s]); poly(o.G, [c(s * (a + d), -b - d), c(s * (a + d), b + d), R[s > 0 ? 1 : 0]], TEAL, PAINT, [s, 1, 0]); } o.edges(rect(-a - .7, a + .7, -b - .7, b + .7), (p, q, l) => { const n = max(1, round(l / 3.4)); for (let k = 0; k < n; k++) o.post(p[0] + (q[0] - p[0]) * k / n, 0, y, p[1] + (q[1] - p[1]) * k / n, RED, .2); }); o.door(0, -b, 0, 2.4, RED); },
  // pink sailing ship with portholes, three masts with yards, a round tower at the stern
  pirate(o, a, b) {
    const P = soft(-a, a, -b + .6, b - .6, 1.5, b * .75), W = PINK; o.storey(P, 0, 6.2, W, { g: null }); o.plate(P, 6.2, .4, .25, WHITE, WOOD); o.fence(P, 6.6, .1, WHITE, WHITE); for (const y of [2, 4.6]) for (const s of [-1, 1]) for (let x = -a + 3; x < a - b * .75; x += 2.7) { const z = s * (b - .56), R = (r, d, c, m) => poly(o.G, Array.from({ length: 8 }, (_, k) => [x + r * cos(k * PI / 4), y + r * sin(k * PI / 4), z + s * d]), c, m, [0, 0, s]); R(.78, 0, WHITE, PAINT); R(.58, .03, GLASS, CABIN); }
    const D = rect(-a + 4, a * .35, -b + 2.2, b - 2.2); o.storey(D, 6.6, 9.4, WHITE, { bay: 2.2, gap: .7, g: [.8, 2.2] }); o.plate(D, 9.4, .3, .5, WHITE, WOOD); o.fence(D, 9.7, .4, WHITE, WHITE); o.drum(-a + 1, 0, 9, -b + .4, 2.2, W, 10, PAINT, TEAL); o.cone(-a + 1, 9, -b + .4, 2.5, 1.6, TEAL, 10);
    for (const [x, h] of [[-a * .55, 15], [0, 18], [a * .5, 15.5]]) { o.post(x, 6.6, h, 0, WHITE, .26); for (const k of [.62, .8, .95]) o.box(x, h * k, 0, .14, .14, 8.5 - 5 * (k - .5), WHITE); } poly(o.G, [[a - .5, 6.8, -.15], [a - .5, 6.8, .15], [a + 5, 9.2, 0]], WHITE, PAINT, [0, 1, 0]); poly(o.G, [[a - .5, 6.5, 0], [a - .5, 6.8, 0], [a + 5, 9.2, 0]], WHITE, PAINT, [0, 0, 1]); o.door(0, -b + .6, 0, 2.4);
  },
  // boat station, two grey storeys with orange stripes, a stack of orange discs on posts over the middle
  disc(o, a, b) { const P = rect(-a, a, -b, b), y = 2 * F + .6; o.storey(P, 0, F, GREY, { bay: 3, g: [.5, 2.9] }); o.plate(P, F, .3, .9, GREY, CONC); o.fence(P, F + .3, .8); const L = soft(-a, -a * .3, -b + 1, b - 1, 1.6), R = soft(a * .3, a, -b + 1, b - 1, 1.6); for (const Q of [L, R]) { o.storey(Q, F + .3, y, GREY, { g: [.7, 2.7], bay: 2.4 }); o.lid(Q, y, CONC); o.fence(Q, y, 0); } o.curtain(rect(-a * .3, a * .3, -b * .4, b - 1), F + .3, y, GREY); o.lid(rect(-a * .3, a * .3, -b * .4, b - 1), y, CONC); for (const s of [-1, 1]) for (const e of [-1, 1]) o.box(s * a * .45, F + .3, e * (b - .97), .7, y - F - .3, .12, ORANGE); for (const [r, h] of [[5.4, 3.7], [3.7, 4.7], [2.2, 5.5]]) { const Q = oval(r, r, 14, 0, 0); o.strip(Q, y + h, y + h + .35, ORANGE); o.lid(Q, y + h + .35, ORANGE, PAINT); o.lid(Q, y + h, CREAM, PAINT, -1); } for (const x of [-3, 3]) for (const z of [-3, 3]) o.post(x, y, y + 3.8, z, RIM, .18); for (let k = 0; k < 5; k++) o.parasol(-a * .5 + k * a * .25, F + .3, -b - .2 + 1, VIOLET); o.door(0, -b, 0, 4); },
};
/** Shape of a house h of data/hangang/float-houses.json: { G: kit, S: [{ P, y0, y1 }] outlines that stop people } */
export function shape(h) { const o = maker(h); STYLES[h.style](o, h.a, h.b, h.floors); return { G: o.G, S: o.S }; }
