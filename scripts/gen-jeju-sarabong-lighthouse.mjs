// Sanji Lighthouse, Jeju: the 18 m round white tower of 1999 rising from its
// flat-roofed office, the 9 m tower of 1916 beside it, the square building on
// the north terrace, the red-roofed keepers' house, a grey store, a dark low
// hall and the long white fence. Plan, roof forms and colours were modelled by
// eye against an aerial view and the mapped outlines. The tower heights are
// published; walls, openings and levels are estimates. Pivot ground is y = 12.4,
// the front (+Z) looks up the lane to the road; the bluff falls to the sea at -Z.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { lavaFace } from './lib/jeju-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1916, [.8, .68, .46]), id = 'jeju-sarabong-lighthouse';
let G = 10.5; // floor of the block being drawn
const white = 0xdad8d0, off = 0xc6c4bc, trim = 0xaeb0ad, dark = 0x4a5054, glass = 0x3a515c, slab = 0x9b9890, teal = 0x4b807b, LIT = 0x8b8468;

// Smooth round shell from [radius, height] pairs, drawn upwards.
function lathe(cx, cz, profile, hex, { n = 24, bucket = 0 } = {}) {
  for (let i = 1; i < profile.length; i++) {
    const [r0, y0] = profile[i - 1], [r1, y1] = profile[i], l = Math.hypot(r1 - r0, y1 - y0) || 1, ny = (r0 - r1) / l, k = (y1 - y0) / l;
    const P = [], N = [], C = [], I = [], c = shade(hex, .97 + b.rng() * .05);
    for (let j = 0; j <= n; j++) { const a = j / n * Math.PI * 2, x = Math.cos(a), z = Math.sin(a);
      for (const [r, y] of [[r0, y0], [r1, y1]]) { P.push([cx + x * r, y, cz + z * r]); N.push([x * k, ny, z * k]); C.push(c); }
      if (j < n) { const q = j * 2; I.push(q + 2, q, q + 1, q + 2, q + 1, q + 3); } }
    b.pushIndexedMesh(bucket, P, N, C, I);
  }
}
// Frame on a cylinder: u is an arc length around direction a.
const round = (cx, cz, r, a) => (u, y, d = 0) => { const t = a - u / r, R = r + d; return [cx + Math.cos(t) * R, y, cz + Math.sin(t) * R]; };

function tower(cx, cz, y0, top, r0, r1, { n = 24, windows = [], posts = 16, lamp = 1 }) {
  // Heights below the finial: shaft, corbelled gallery, lantern, dome.
  const lan = 2.15 * lamp, dome = 1.25 * lamp, fin = .95 * lamp, deck = top - fin - dome - lan - .5 * lamp, R = r1 + .85 * lamp, L = r1 * .74;
  const at = y => r0 + (r1 - r0) * (y - y0) / (deck - y0);
  lathe(cx, cz, [[r0 + .28, y0 - .1], [r0 + .28, y0 + .55], [r0 + .1, y0 + .68]], off, { n });
  const cuts = 6; for (let i = 0; i < cuts; i++) { const a = y0 + .6 + i * (deck - .75 * lamp - y0 - .6) / cuts, c = y0 + .6 + (i + 1) * (deck - .75 * lamp - y0 - .6) / cuts; lathe(cx, cz, [[at(a), a], [at(c), c]], white, { n }); }
  const s = deck - .75 * lamp;
  lathe(cx, cz, [[at(s), s], [r1 + .14, s + .06], [r1 + .14, s + .2], [r1 + .05, s + .26], [r1 + .28 * lamp, s + .5 * lamp], [R - .1, deck - .12], [R, deck - .12], [R, deck + .06], [L, deck + .06]], off, { n });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, c = Math.cos(a), q = Math.sin(a); addStrut(b, [cx + c * (r1 + .02), s + .3, cz + q * (r1 + .02)], [cx + c * (R - .14), deck - .16, cz + q * (R - .14)], .06, trim); }
  const ring = (r, y, t, hex, m = posts) => { for (let i = 0; i < m; i++) { const a = i / m * 6.2832, e = (i + 1) / m * 6.2832; addStrut(b, [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], [cx + Math.cos(e) * r, y, cz + Math.sin(e) * r], t, hex); } };
  for (const h of [.38, .72, 1.08]) ring(R - .1, deck + h, h > 1 ? .032 : .018, white);
  for (let i = 0; i < posts; i++) { const a = i / posts * 6.2832, x = cx + Math.cos(a) * (R - .1), z = cz + Math.sin(a) * (R - .1); addStrut(b, [x, deck, z], [x, deck + 1.08, z], .025, white); }
  // Lantern: low wall, panes with crossed bars, lens on its pedestal.
  const w0 = deck + .06, g0 = w0 + .62 * lamp, g1 = w0 + lan, k = 12;
  lathe(cx, cz, [[L, w0], [L, g0], [L + .07, g0], [L + .07, g0 + .07], [L - .04, g0 + .07]], white, { n });
  for (let i = 0; i < k; i++) {
    const a = i / k * 6.2832, e = (i + 1) / k * 6.2832, P = (t, y, r = L - .02) => [cx + Math.cos(t) * r, y, cz + Math.sin(t) * r];
    addQuad(b, P(e, g0), P(a, g0), P(a, g1), P(e, g1), i % 2 ? 0xa8a184 : 0x7f979c, i % 2 ? GLOW : 0);
    addStrut(b, P(a, g0, L), P(a, g1, L), .035, white);
    addStrut(b, P(a, g0, L), P(e, g1, L), .017, trim); addStrut(b, P(e, g0, L), P(a, g1, L), .017, trim);
  }
  ring(L, (g0 + g1) / 2, .02, trim, k);
  lathe(cx, cz, [[L - .02, g1 - .06], [L + .2, g1], [L + .2, g1 + .12], [L + .06, g1 + .2], [L * .9, g1 + dome * .45], [L * .62, g1 + dome * .76], [L * .24, g1 + dome * .96], [.13, g1 + dome]], off, { n });
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, P = (r, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; addStrut(b, P(L + .05, g1 + .22), P(L * .9 + .01, g1 + dome * .46), .022, trim); addStrut(b, P(L * .9 + .01, g1 + dome * .46), P(L * .62, g1 + dome * .78), .022, trim); }
  lathe(cx, cz, [[.13, g1 + dome - .05], [.13, g1 + dome + .12], [.24 * lamp, g1 + dome + .22], [.24 * lamp, g1 + dome + .34], [.06, g1 + dome + .46]], trim, { n: 10 });
  addStrut(b, [cx, g1 + dome + .4, cz], [cx, top, cz], .022, dark); addPolyFrustum(b, { cx, cz, y0: top - .3, y1: top - .22, r0: .07, r1: .07, sides: 6, hex: dark });
  // Windows with a sill, a hood and two panes, and an iron service ladder.
  for (const [a, y, w, h, lit] of windows) {
    const f = round(cx, cz, at(y + h / 2), a);
    bar(b, f, -w / 2 - .1, w / 2 + .1, y - .1, y + h + .1, -.02, .06, trim); panel(b, f, -w / 2, w / 2, y, y + h, .075, lit ? LIT : glass, lit ? GLOW : 0);
    bar(b, f, -.02, .02, y, y + h, .06, .1, white); bar(b, f, -w / 2, w / 2, y + h * .5 - .02, y + h * .5 + .02, .06, .1, white);
    bar(b, f, -w / 2 - .18, w / 2 + .18, y - .18, y - .08, -.02, .16, off); bar(b, f, -w / 2 - .18, w / 2 + .18, y + h + .1, y + h + .2, -.02, .24, off);
  }
  return deck;
}

// Rendered flat-roofed block: parapet, plinth, windows [u, w, y, h, lit] and doors per side.
function block(x0, x1, z0, z1, h, sides, { tone = white, roof = slab } = {}) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, X = (x1 - x0) / 2, Z = (z1 - z0) / 2;
  addBox(b, x0, x1, G - .1, G + h, z0, z1, tone, 0, { top: false });
  addBox(b, x0 + .28, x1 - .28, G + h - .2, G + h, z0 + .28, z1 - .28, roof);
  for (const [s, U, D] of [['front', X, Z], ['back', X, Z], ['left', Z, X], ['right', Z, X]]) {
    const f = wallFrame(s, D, cx, cz), long = U + .12;
    bar(b, f, -long, long, G + h - .12, G + h + .1, -.3, .14, off); bar(b, f, -U, U, G + h + .1, G + h + .48, -.18, 0, tone); bar(b, f, -U - .04, U + .04, G + h + .48, G + h + .55, -.24, .05, trim);
    addQuad(b, f(U, G + h, -.18), f(-U, G + h, -.18), f(-U, G + h + .48, -.18), f(U, G + h + .48, -.18), shade(tone, .85));
    bar(b, f, -U - .03, U + .03, G - .1, G + .42, 0, .05, 0x7d7a74);
    for (const [u, w, y, q, lit] of sides[s] || []) {
      if (y === 0) { // door, two steps and a canopy
        bar(b, f, u - w / 2 - .1, u + w / 2 + .1, G, G + q + .1, 0, .08, trim); panel(b, f, u - w / 2, u + w / 2, G + .06, G + q, .09, 0x55666c);
        for (const k of w > 1.4 ? BOTH : [0]) { panel(b, f, u + k * w / 4 - w * (w > 1.4 ? .2 : .36), u + k * w / 4 + w * (w > 1.4 ? .2 : .36), G + .95, G + q - .14, .1, lit ? LIT : glass, lit ? GLOW : 0); bar(b, f, u + k * .1 + .06, u + k * .1 + .09, G + .9, G + 1.25, .1, .15, HUE.steel); }
        bar(b, f, u - w / 2 - .4, u + w / 2 + .4, G - .1, G + .12, 0, .7, slab); bar(b, f, u - w / 2 - .5, u + w / 2 + .5, G + q + .22, G + q + .36, 0, 1.05, off);
        for (const k of BOTH) addStrut(b, f(u + k * (w / 2 + .4), G + .1, .92), f(u + k * (w / 2 + .4), G + q + .24, .92), .04, HUE.steel);
        continue;
      }
      bar(b, f, u - w / 2 - .09, u + w / 2 + .09, G + y - .09, G + y + q + .09, 0, .05, trim);
      const m = Math.max(1, Math.round(w / .8)); for (let i = 0; i < m; i++) panel(b, f, u - w / 2 + i * w / m + .03, u - w / 2 + (i + 1) * w / m - .03, G + y, G + y + q, .06, lit ? LIT : jitter(b, glass, .15), lit ? GLOW : 0);
      bar(b, f, u - w / 2 - .16, u + w / 2 + .16, G + y - .18, G + y - .08, 0, .13, off);
    }
    // Rainwater pipe near each corner.
    addStrut(b, f(U - .35, G + .1, .08), f(U - .35, G + h, .08), .045, trim);
  }
}


// Ground under the plan, from the terrain model, on a 6 m grid in model axes.
const GX = [-30, -24, -18, -12, -6, 0, 6, 12, 18, 24, 30], GZ = [-24, -18, -12, -6, 0, 6, 12, 18, 24], DEM = [
  [-16, -14, -12, -10.2, -8.5, -7.1, -6, -5.2, -4.9, -5.5, -6.6], [-12.5, -10.7, -8.9, -7.3, -5.8, -4.3, -3.5, -3, -2.7, -3.3, -4.4],
  [-9.3, -7.7, -6.1, -4.7, -3.6, -2.6, -1.8, -1.4, -1.3, -1.8, -2.6], [-6.7, -5.3, -4, -2.9, -1.9, -1.1, -.5, -.3, -.3, -.6, -1.5],
  [-5.1, -3.6, -2.4, -1.4, -.6, 0, .3, .5, .4, 0, -.8], [-4.1, -2.6, -1.3, -.4, .3, .7, 1, 1, .8, .3, -.4],
  [-3.5, -1.9, -.6, .3, .8, 1.2, 1.3, 1.4, 1.2, .7, 0], [-2.9, -1.3, 0, .8, 1.3, 1.5, 1.6, 1.7, 1.5, 1, .2], [-2.3, -.7, .5, 1.3, 1.7, 1.9, 2, 1.9, 1.8, 1.2, .6]];
const cell = (a, v) => Math.max(0, Math.min(a.length - 2, Math.floor((v - a[0]) / 6)));
const ground = (x, z) => { const i = cell(GX, x), j = cell(GZ, z), u = (x - GX[i]) / 6, v = (z - GZ[j]) / 6, q = (a, c, t) => a + (c - a) * t; return 12.4 + q(q(DEM[j][i], DEM[j][i + 1], u), q(DEM[j + 1][i], DEM[j + 1][i + 1], u), v); };

// Court: one paved apron that starts level with the office and climbs with the lane.
const court = (x, z) => Math.max(ground(x, z) + .1, 10.5 + Math.max(0, z - 1.5) * .1);
function surface(poly, nx, nz, hex, h = court, dy = 0) { // poly: x0(z), x1(z) over z0..z1
  const [z0, z1, l, r] = poly;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const za = z0 + (z1 - z0) * j / nz, zb = z0 + (z1 - z0) * (j + 1) / nz, X = (z, k) => l(z) + (r(z) - l(z)) * k / nx, P = (z, k) => [X(z, k), h(X(z, k), z) + dy, z];
    addQuad(b, P(zb, i), P(zb, i + 1), P(za, i + 1), P(za, i), jitter(b, hex, .05));
  }
}
const west = z => z < 2 ? -29.6 : Math.min(-29.2 + Math.max(0, z - 12) * .8, -21.6), east = z => z < 1.6 ? -1.4 : z < 12 ? -4 - (z - 1.6) * .85 : -12.6;
surface([-8.6, 1.6, west, east], 7, 4, 0x8f8c84); surface([1.6, 12, west, east], 6, 4, 0x918d83); surface([12, 24, west, z => z < 21 ? -12.6 : -14.5], 4, 5, 0x8d897f);
surface([24, 34, z => -21.6 + (z - 24) * .3, z => -16.6 + (z - 24) * .3], 1, 3, 0x86837b, (x, z) => Math.max(13.02 + (x + 18) * .19 + (z - 24) * .06, 12.75));
// Retaining walls of the court and of the north terrace, basalt below, white coping above.
const N = 9.6, stone = { course: 1, size: 2.4, hex: 0x817d76 };
const wall = (p, q, top, foot = 0, h = .8) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, f = (u, y, d = 0) => [p[0] + dx * u - dz * d, y, p[1] + dz * u + dx * d];
  lavaFace(b, f, 0, l, Math.max(foot, 0), top, 0, stone);
  if (h) { bar(b, f, -.1, l + .1, top, top + h, -.24, .04, white); addQuad(b, f(l + .1, top, -.24), f(-.1, top, -.24), f(-.1, top + h, -.24), f(l + .1, top + h, -.24), white); bar(b, f, -.14, l + .14, top + h, top + h + .07, -.3, .1, trim); }
};
wall([-29.6, -9.4], [-29.6, 2], 10.45, 2); wall([-29.2, 2], [-29.2, 12], 11.2, 6, .5); wall([-29.2, 12], [-21.6, 21.6], 12.3, 8, .5);
wall([-14.8, -9.4], [-29.6, -9.4], 10.45, 2);
addBox(b, -29.4, -14.9, 9, 10.44, -9.3, -8.5, 0x8f8c84);
wall([-14.8, -22.8], [-14.8, -8.6], N - .05, 0); wall([-.5, -22.8], [-14.8, -22.8], N - .05, 0); wall([-.5, -8.6], [-.5, -22.8], N - .05, 0);
addBox(b, -14.7, -.6, N - .3, N, -22.7, -8.4, 0x908d86);

// 1999: office with the tall tower rising through its flat green roof.
const F = Math.PI / 2;
block(-26.4, -16, -8.9, .6, 3.5, { front: [[-3.7, 1.7, 1, 1.35, 1], [3.7, 1.7, 1, 1.35], [0, 1.9, 0, 2.4, 1]], back: [[-3, 1.8, 1, 1.3], [0, 1.8, 1, 1.3, 1], [3, 1.8, 1, 1.3]], left: [[-2.4, 1.8, 1, 1.3, 1], [2.4, 1.8, 1, 1.3]], right: [[-2.4, 1.8, 1, 1.3], [2.4, 1.8, 1, 1.3, 1]] }, { roof: teal });
signText(b, wallFrame('front', .6, -21.2, 0), '산지등대', -3.9, G + 2.72, .52, { d: .06, hex: 0x35545c, gap: .1 });
tower(-20.6, -4.4, G + 3.4, G + 18, 2.15, 1.65, { n: 28, posts: 20, windows: [[F, G + 5.6, .8, 1.25, 1], [F - 1.3, G + 7.8, .7, 1.1, 0], [F, G + 10, .75, 1.2, 0], [F + 1.5, G + 8.4, .7, 1.1, 0], [F + 3.1, G + 6.6, .7, 1.1, 0], [F + 3.1, G + 10, .7, 1.1, 1]] });
{ const f = round(-20.6, -4.4, 2.4, F + .75); bar(b, f, -.5, .5, G + 3.5, G + 5.5, -.2, .1, off); panel(b, f, -.36, .36, G + 3.62, G + 5.35, .11, 0x55666c); }
// Low side wings of the office and the roof gear.
addBox(b, -28.6, -26.4, G - .1, G + 2.6, -8.4, -3.6, off); addBox(b, -28.75, -26.4, G + 2.6, G + 2.75, -8.55, -3.45, trim);
addPolyFrustum(b, { cx: -25, cz: -7.6, y0: G + 3.5, y1: G + 4.7, r0: .7, r1: .66, sides: 12, hex: 0x9fa9ab });
addStrut(b, [-17, G + 3.5, -8], [-17, G + 8.2, -8], .05, trim); for (const y of [5.6, 6.5, 7.4]) addStrut(b, [-17.6, G + y, -8], [-16.4, G + y, -8], .022, trim);

// 1916: the short tower on its own round base in the court.
const O = 11.3;
addPolyFrustum(b, { cx: -7.6, cz: -2.2, y0: 8.6, y1: O - .15, r0: 3, r1: 3, sides: 20, hex: 0xa6a39b }); addPolyFrustum(b, { cx: -7.6, cz: -2.2, y0: O - .15, y1: O, r0: 2.7, r1: 2.7, sides: 20, hex: off });
tower(-7.6, -2.2, O, O + 9, 1.75, 1.42, { n: 20, posts: 14, lamp: .8, windows: [[F + .9, O + 1.1, .55, 1, 0], [F, O + 3.8, .55, .95, 1], [F - 1.1, O + 3.4, .5, .9, 0], [F + 3.1, O + 3, .5, .9, 0]] });
{ const f = round(-7.6, -2.2, 1.8, F); bar(b, f, -.62, .62, O, O + 2.35, -.1, .16, off); panel(b, f, -.42, .42, O + .1, O + 2.05, .17, 0x4c5d62); for (const y of [.2, 1.12]) bar(b, f, -.36, .36, O + y, O + y + .82, .17, .2, 0x5f7177); bar(b, f, -.8, .8, O + 2.35, O + 2.5, -.1, .5, off); }

// Square building on the north terrace, now used for shows and a cafe.
G = N;
block(-11.9, -2.5, -21.2, -10.4, 3.7, { front: [[-2.6, 2.6, .7, 2, 1], [2.6, 2.6, .7, 2, 1], [0, 1.5, 0, 2.3, 1]], back: [[-2.6, 3, .8, 1.9, 1], [2.6, 3, .8, 1.9]], left: [[-3, 2.6, .8, 1.9], [0, 2.6, .8, 1.9, 1], [3, 2.6, .8, 1.9]], right: [[-3, 2.6, .8, 1.9], [0, 2.6, .8, 1.9], [3, 2.6, .8, 1.9, 1]] }, { roof: teal });
addBox(b, -8.4, -7.2, G + 3.7, G + 4.5, -19.6, -18.6, 0xb8c9c4);
// Keepers' house: white walls, a red tiled skirt round a flat dark red roof.
G = 13.6;
{
  const x0 = -.6, x1 = 13.9, z0 = 7, z1 = 14.6, top = G + 3, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, X = (x1 - x0) / 2, Z = (z1 - z0) / 2, red = 0x8d463c;
  addBox(b, x0, x1, 11, top, z0, z1, white);
  for (const [s, U, D, W] of [['front', X, Z, [-5, -1.8, 5]], ['back', X, Z, [-4.6, 0, 4.6]], ['left', Z, X, [0]], ['right', Z, X, [0]]]) {
    const f = wallFrame(s, D, cx, cz); bar(b, f, -U - .04, U + .04, 11, G + .35, 0, .07, 0x77756f);
    for (const u of W) { bar(b, f, u - .95, u + .95, G + .85, G + 2.35, 0, .06, off); for (const k of BOTH) panel(b, f, u + k * .43 - .38, u + k * .43 + .38, G + .95, G + 2.25, .07, k > 0 && s === 'front' ? LIT : glass, k > 0 && s === 'front' ? GLOW : 0); bar(b, f, u - 1.1, u + 1.1, G + .72, G + .85, 0, .15, trim); }
    if (s === 'front') { bar(b, f, 1.35, 2.65, G, G + 2.35, 0, .07, trim); panel(b, f, 1.5, 2.5, G + .05, G + 2.2, .08, 0x5d4a40); bar(b, f, .9, 3.1, G - .3, G + .05, 0, 1.2, slab); }
    // Skirt: courses of tiles rising inwards, and the kerb round the flat roof.
    const E = .95, I = 1.15, rows = 4, L = t => U + E - (E + I) * t, Q = t => E - (E + I) * t, y = t => top + 1.15 * t, m = s === 'front' || s === 'back' ? 14 : 8;
    addQuad(b, f(-L(0), top - .2, Q(0)), f(L(0), top - .2, Q(0)), f(L(0), top + .02, Q(0)), f(-L(0), top + .02, Q(0)), off);
    addQuad(b, f(-U, top - .2, 0), f(U, top - .2, 0), f(L(0), top - .2, Q(0)), f(-L(0), top - .2, Q(0)), off);
    for (let j = 0; j < rows; j++) for (let i = 0; i < m; i++) { const t0 = j / rows, t1 = (j + 1) / rows, p = -1 + 2 * i / m, q = p + 2 / m; addQuad(b, f(p * L(t0), y(t0) + .05, Q(t0)), f(q * L(t0), y(t0) + .05, Q(t0)), f(q * L(t1), y(t1), Q(t1)), f(p * L(t1), y(t1), Q(t1)), jitter(b, red, .1)); }
    addQuad(b, f(L(1), top + .7, Q(1)), f(-L(1), top + .7, Q(1)), f(-L(1), y(1), Q(1)), f(L(1), y(1), Q(1)), shade(red, .8));
  }
  addBox(b, cx - X + 1.15, cx + X - 1.15, top - .1, top + .7, cz - Z + 1.15, cz + Z - 1.15, 0x744540);
  addBox(b, 3.4, 4.4, top + .7, top + 1.5, 10.6, 11.5, 0xc9c6bd);
}
// Grey store, small green-roofed shed and the dark low hall at the east end.
G = 13.5; block(-11.8, -2.4, 14.3, 21.8, 3, { back: [[-2.4, 1.6, 1, 1.2], [2.2, 2.4, 0, 2.3]], left: [[0, 1.8, 1, 1.2]], right: [[0, 1.8, 1, 1.2, 1]], front: [[-2, 1.6, 1, 1.2], [2, 1.6, 1, 1.2]] }, { tone: 0xb3b0a7, roof: 0x8d8c87 });
G = 12.2; block(19.4, 28, -7, -2.7, 2.7, { back: [[-2, 1.4, 1, 1.1], [2, 1.4, 1, 1.1]], left: [[0, 1, 0, 2.1]] }, { roof: teal });
G = 13;
addBox(b, 18.8, 30.9, 9.5, G + 2.6, -2.5, 11.9, 0x9a958b); addBox(b, 18.5, 31.2, G + 2.6, G + 2.85, -2.7, 12.2, 0x5f5552);
for (let i = 0; i < 12; i++) addBox(b, 18.9 + i * 1.05, 19 + i * 1.05, G + 2.85, G + 2.93, -2.6, 12.1, 0x6d625e);
{ const f = wallFrame('left', 0, 18.8, 4.7); for (const u of [-5, -1.7, 1.6, 4.9]) { bar(b, f, u - 1.2, u + 1.2, G + .1, G + 2.2, 0, .06, trim); panel(b, f, u - 1.05, u + 1.05, G + .2, G + 2.1, .07, glass); bar(b, f, u - .03, u + .03, G + .2, G + 2.1, .06, .1, trim); } }

// Long white fence along the edge of the bluff, stepped with the ground.
const fence = (p, q, n) => { for (let i = 0; i < n; i++) {
  const at = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], a = at(i / n), c = at((i + 1) / n), l = Math.hypot(c[0] - a[0], c[1] - a[1]), dx = (c[0] - a[0]) / l, dz = (c[1] - a[1]) / l;
  const y = Math.min(ground(...a), ground(...c)), t = Math.max(ground(...a), ground(...c)) + .95, f = (u, v, d = 0) => [a[0] + dx * u - dz * d, v, a[1] + dz * u + dx * d], k = (u, v, d) => f(l - u, v, -d);
  for (const g of [f, k]) bar(b, g, 0, l, y - .5, t, -.1, .1, white); bar(b, f, -.08, l + .02, t, t + .1, -.17, .17, trim); bar(b, k, 0, l, t, t + .1, -.17, .17, trim); bar(b, f, -.17, .17, y - .5, t + .22, -.18, .18, off); bar(b, k, l - .17, l + .17, y - .5, t + .22, -.18, .18, off);
} };
fence([-.4, -8.4], [31.6, -8.4], 8); fence([31.6, -8.4], [31.6, 12], 5);
// Garden court between the house and the fence, and the path to the red terrace.
surface([-6, .6, () => 3, () => 9.4], 2, 2, 0x8a5b48, (x, z) => ground(x, z) + .12); surface([.6, 5.8, () => -3.4, () => 17.4], 5, 2, 0x837e70, (x, z) => ground(x, z) + .1);
for (const [x, z] of [[-28.4, 3.4], [-13.6, 3.6], [-3.2, -6.6], [17.6, -5]]) { const y = Math.max(ground(x, z), court(x, z)) - .1; addStrut(b, [x, y - .3, z], [x, y + 3, z], .05, dark); addPolyFrustum(b, { cx: x, cz: z, y0: y + 3, y1: y + 3.34, r0: .12, r1: .2, sides: 8, hex: 0xd8c794, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: y + 3.34, y1: y + 3.44, r0: .26, r1: .08, sides: 8, hex: dark }); }
handrail(b, [[-29, 11.7, 2.2], [-29, 11.7, 12], [-21.7, 12.8, 21.4]], { h: .6, step: 2.4, rails: 2, hex: 0xc9c9c2 });
await finishModel(b, id, { quantum: .002, fine: 1 });
