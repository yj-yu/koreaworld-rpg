// Sanji Lighthouse, Jeju: the 18 m round white tower of 1999 standing on its
// one-storey office, the 9 m tower of 1916 on the keeper's house beside it, and
// a machinery block, on a basalt terrace. The three buildings follow mapped
// outlines; which one carries which tower is a guess. Tower heights and form are published,
// openings, gallery, buildings and terrace are estimates. Pivot ground is y = 5,
// the terrace floor G is 2.2 m above it because the hillside falls to the sea (+Z).
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { lavaFace, lavaWall, oldTree } from './lib/jeju-kit.mjs';

const b = startModel(1916, [.8, .68, .46]), id = 'jeju-sarabong-lighthouse', G = 7.2;
const white = 0xdad8d0, off = 0xc6c4bc, trim = 0xaeb0ad, dark = 0x4a5054, glass = 0x3a515c, slab = 0x9b9890, LIT = 0x8b8468;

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
function block(x0, x1, z0, z1, h, sides, tone = white) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, X = (x1 - x0) / 2, Z = (z1 - z0) / 2;
  addBox(b, x0, x1, G - .1, G + h, z0, z1, tone, 0, { top: false });
  addBox(b, x0 + .28, x1 - .28, G + h - .2, G + h, z0 + .28, z1 - .28, slab);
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

// Terrace: basalt retaining walls down the slope, paved court, low parapet.
const X = 17.6, XR = 15.9, Z = 12.8; // the road runs close by the +X corner
addBox(b, -X + .05, XR - .05, 0, G - .04, -Z + .05, Z - .05, 0x77756f);
lavaFace(b, wallFrame('front', Z), -X, XR, 0, G + .02, 0, { course: .52, size: .95 });
for (const s of ['left', 'right']) lavaFace(b, wallFrame(s, s === 'left' ? X : XR), -Z, Z, 0, G + .02, 0, { course: .6, size: 1.15 });
lavaFace(b, wallFrame('back', Z), -XR, X, G - 2, G + .02, 0, { course: .6, size: 1.2 });
paving(b, 1.9, XR - .5, -.2, Z - .5, G + .02, { size: 1.15, hex: 0x8d8a82 });
paving(b, -X + .5, 1.9, -1, 4.9, G + .02, { size: 1.3, hex: 0x86847d });
lavaWall(b, [[2.2, Z - .32], [XR - .32, Z - .32], [XR - .32, 1.2]], G, .62, { t: .46, size: .5 });
lavaWall(b, [[-X + .32, 4.6], [-X + .32, Z - .3]], G, .62, { t: .46, size: .5 });
handrail(b, [[2.4, G + .7, Z - .3], [XR - .3, G + .7, Z - .3], [XR - .3, G + .7, 1.3]], { h: .62, step: 1.9, rails: 2, hex: 0xc9c9c2 });

// The lane between the buildings meets the hillside by a short flight.
steps(b, { u: 1.8, w: 3.6, edge: -X, y0: G - 1.1, y1: G + .02, n: 5, tread: .34, dir: 'x-', hex: 0x86847d });

// 1999: office with the tall tower rising through its roof.
block(-15, -1, -11.4, -1, 3.5, { front: [[-5.2, 2.2, 1, 1.35, 1], [5.3, 2.2, 1, 1.35, 0], [2.4, 1.1, 1, 1.35, 1]], back: [[-4, 1.8, 1.1, 1.2], [4, 1.8, 1.1, 1.2]], left: [[-2.6, 1.8, 1, 1.3, 1], [2.6, 1.8, 1, 1.3]], right: [[0, 1.4, 1, 1.3]] });
const F = Math.PI / 2;
tower(-8.6, -3.4, G, G + 18, 2.75, 2.1, { n: 28, posts: 20, windows: [[F, G + 5.1, .8, 1.25, 1], [F - 1.25, G + 7.6, .7, 1.1, 0], [F, G + 9.8, .75, 1.2, 0], [F + 1.5, G + 8.4, .7, 1.1, 0], [F + 3.1, G + 6.4, .7, 1.1, 0], [F + 3.1, G + 10, .7, 1.1, 1]] });
{ // Entrance at the foot of the tower, with a segmental hood.
  const f = wallFrame('front', -.52, -8.6);
  bar(b, f, -1.35, 1.35, G, G + 3.05, -.6, .28, white); panel(b, f, -.95, .95, G + .1, G + 2.5, .29, 0x3c484c);
  for (const s of BOTH) { bar(b, f, s * .47 - .43, s * .47 + .43, G + .14, G + 2.44, .29, .33, 0x5b7076); panel(b, f, s * .47 - .32, s * .47 + .32, G + .95, G + 2.32, .34, LIT, GLOW); bar(b, f, s * .12 - .02, s * .12 + .02, G + .95, G + 1.4, .33, .4, HUE.steel); }
  bar(b, f, -1.6, 1.6, G + 3.05, G + 3.25, -.6, 1.15, off); bar(b, f, -1.5, 1.5, G - .1, G + .1, 0, 1.2, slab);
  bar(b, f, -.8, .8, G + 2.62, G + 2.94, .28, .31, 0x8c9596);
}
// Roof gear on the office: tank, antenna mast and air units.
addPolyFrustum(b, { cx: -13, cz: -8.8, y0: G + 3.5, y1: G + 4.7, r0: .7, r1: .66, sides: 12, hex: 0x9fa9ab });
addStrut(b, [-2.2, G + 3.5, -9.8], [-2.2, G + 8.2, -9.8], .05, trim); for (const y of [5.6, 6.5, 7.4]) addStrut(b, [-2.8, G + y, -9.8], [-1.6, G + y, -9.8], .022, trim);
for (const x of [-5, -3.8]) { addBox(b, x - .45, x + .45, G + 3.5, G + 4.35, -8, -7.3, 0xb8b9b3); addPolyFrustum(b, { cx: x, cz: -7.65, y0: G + 4.35, y1: G + 4.4, r0: .3, r1: .3, sides: 10, hex: dark }); }

// 1916: keeper's house with a hipped tile roof and the short tower at its front.
{
  const x0 = 2.6, x1 = 15.4, z0 = -11.6, z1 = -3.6, h = 3, top = G + h;
  addBox(b, x0, x1, G - .1, top, z0, z1, white);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, X = (x1 - x0) / 2, Z = (z1 - z0) / 2;
  for (const [s, U, D, W] of [['front', X, Z, [[-1.3, 1.5], [2.1, 1.5], [4.9, 1.3]]], ['back', X, Z, [[-4, 1.4], [0, 1.4], [4, 1.4]]], ['left', Z, X, [[-1.6, 1.2], [1.8, 1.2]]], ['right', Z, X, [[-1.8, 1.4], [1.8, 1.4]]]]) {
    const f = wallFrame(s, D, cx, cz); bar(b, f, -U - .04, U + .04, G - .1, G + .4, 0, .07, 0x77756f);
    for (const [u, w] of W) { bar(b, f, u - w / 2 - .1, u + w / 2 + .1, G + .85, G + 2.4, 0, .06, off); for (const k of BOTH) for (const j of [0, 1]) panel(b, f, u + k * w / 4 - w * .22, u + k * w / 4 + w * .22, G + .95 + j * .7, G + 1.6 + j * .7, .07, s === 'front' && u > 0 ? LIT : glass, s === 'front' && u > 0 ? GLOW : 0); bar(b, f, u - w / 2 - .18, u + w / 2 + .18, G + .74, G + .85, 0, .14, trim); }
  }
  // Hipped roof in flat interlocking tiles laid in courses.
  const E = .55, eave = top + .02, rise = 2.05, g = X - Z, rows = 9, ry = t => eave + rise * t;
  addBox(b, x0 - E + .06, x1 + E - .06, eave - .16, eave, z0 - E + .06, z1 + E - .06, off, 0, { bottom: true });
  for (let j = 0; j < rows; j++) { const t0 = j / rows, t1 = (j + 1) / rows, hexes = 0x7e4a38;
    const ringAt = t => [(X + E) * (1 - t) + g * t, (Z + E) * (1 - t)];
    const [a0, c0] = ringAt(t0), [a1, c1] = ringAt(t1), y0 = ry(t0) + .07, y1 = ry(t1);
    for (const s of ['front', 'back', 'right', 'left']) { const lo = s === 'front' || s === 'back', f = wallFrame(s, 0, cx, cz), L0 = lo ? a0 : c0, L1 = lo ? a1 : c1, d0 = lo ? c0 : a0, d1 = lo ? c1 : a1, m = lo ? 7 : 4;
      for (let i = 0; i < m; i++) { const p = -1 + 2 * i / m, q = p + 2 / m; addQuad(b, f(p * L0, y0, d0), f(q * L0, y0, d0), f(q * L1, y1, d1), f(p * L1, y1, d1), jitter(b, hexes, .13)); }
      addQuad(b, f(-L0, y0 - .07, d0), f(L0, y0 - .07, d0), f(L0, y0, d0), f(-L0, y0, d0), 0x5a3529); } }
  addBox(b, cx - g - .1, cx + g + .1, eave + rise - .06, eave + rise + .16, cz - .13, cz + .13, 0x6a4133);
  for (const i of BOTH) for (const k of BOTH) addStrut(b, [cx + i * (X + E), eave + .08, cz + k * (Z + E)], [cx + i * g, eave + rise + .04, cz], .1, 0x6a4133);
  addBox(b, 13, 13.7, top + .8, top + 2.9, -9.6, -8.9, 0x9d9a92); addBox(b, 12.9, 13.8, top + 2.9, top + 3.05, -9.7, -8.8, off);
}
tower(5.1, -2.5, G, G + 9, 1.62, 1.36, { n: 20, posts: 14, lamp: .74, windows: [[F + .9, G + 1.1, .55, 1, 0], [F, G + 3.6, .55, .95, 1], [F - 1.1, G + 3.3, .5, .9, 0]] });
{ const f = round(5.1, -2.5, 1.66, F - .1); bar(b, f, -.62, .62, G, G + 2.35, -.1, .16, off); panel(b, f, -.42, .42, G + .1, G + 2.05, .17, 0x4c5d62); bar(b, f, -.36, .36, G + .2, G + 1, .17, .2, 0x5f7177); bar(b, f, -.36, .36, G + 1.12, G + 1.95, .17, .2, 0x5f7177); bar(b, f, -.8, .8, G + 2.35, G + 2.5, -.1, .5, off); bar(b, f, -.75, .75, G - .1, G + .12, 0, .75, slab); }

// Seaward machinery block with the fog horns, and a viewing court beside it.
block(-17.0, 1.6, 5.4, 12.2, 2.75, { front: [[-6.6, 2.4, 1, 1.2, 1], [-2.6, 2.4, 1, 1.2], [1.4, 2.4, 1, 1.2, 1], [5.4, 2.4, 1, 1.2]], back: [[-5.5, 1.1, 0, 2.15, 1], [-2.6, 1.6, 1, 1.1], [1, 1.6, 1, 1.1, 1], [5.2, 1.9, 0, 2.2]], left: [[0, 2, 1, 1.2]], right: [[0, 2.4, 1, 1.2, 1]] }, 0xd2d0c8);
for (const x of [-14.6, -13.5]) { addBox(b, x - .22, x + .22, G + 2.7, G + 3.9, 10.2, 10.6, trim); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, c = (i + 1) / 10 * 6.2832, y = G + 4.05, P = (t, r, z) => [x + Math.cos(t) * r, y + Math.sin(t) * r, z]; addQuad(b, P(a, .13, 10.4), P(c, .13, 10.4), P(c, .42, 11.5), P(a, .42, 11.5), 0xa9a79f); addQuad(b, P(c, .13, 10.4), P(a, .13, 10.4), P(a, .4, 11.47), P(c, .4, 11.47), 0x5b5d5c); } }
handrail(b, [[-9, G + 3.27, 5.7], [1.3, G + 3.27, 5.7], [1.3, G + 3.27, 11.9], [-9, G + 3.27, 11.9]], { h: .6, step: 1.7, rails: 2, hex: 0xc9c9c2 });

// Court: benches, an old iron buoy, lamp posts, wind-shaped evergreens in beds.
for (const x of [7.2, 11.8]) { for (const k of BOTH) addBox(b, x + k * .7 - .07, x + k * .7 + .07, G, G + .42, 10.3, 10.75, 0x67676a); for (let i = 0; i < 3; i++) addBox(b, x - .95, x + .95, G + .42, G + .48, 10.25 + i * .19, 10.41 + i * .19, HUE.woodPale, 0, { bottom: true }); }
lathe(13.4, 4.4, [[.55, G + .16], [.95, G + .5], [.95, G + 1.25], [.5, G + 1.6], [.3, G + 1.62]], 0x8f4334, { n: 16 }); addBox(b, 12.6, 14.2, G, G + .18, 3.6, 5.2, slab);
for (let i = 0; i < 4; i++) { const a = i * F + .78, c = Math.cos(a), s = Math.sin(a); addStrut(b, [13.4 + c * .45, G + 1.55, 4.4 + s * .45], [13.4 + c * .2, G + 2.8, 4.4 + s * .2], .035, 0x8f4334); } addPolyFrustum(b, { cx: 13.4, cz: 4.4, y0: G + 2.75, y1: G + 3.05, r0: .22, r1: .16, sides: 10, hex: 0xb9b08c, bucket: GLOW });
for (const [x, z] of [[2.6, 3.4], [14.9, 9.4], [-16.6, 4.2]]) { addStrut(b, [x, G, z], [x, G + 3, z], .05, dark); addPolyFrustum(b, { cx: x, cz: z, y0: G + 3, y1: G + 3.34, r0: .12, r1: .2, sides: 8, hex: 0xd8c794, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: G + 3.34, y1: G + 3.44, r0: .26, r1: .08, sides: 8, hex: dark }); }
for (const [x, z, h, s, l] of [[14.5, -1.4, 4.4, 1.35, [.5, -.6]], [-16.4, -6.2, 5, 1.15, [.3, -.9]]]) { lavaWall(b, [[x - 1, z - 1], [x + 1, z - 1], [x + 1, z + 1], [x - 1, z + 1], [x - 1, z - 1]], G, .3, { t: .22, size: .5, course: .3 }); addBox(b, x - .95, x + .95, G, G + .28, z - .95, z + .95, 0x55503f); oldTree(b, x, z, G + .2, { h, spread: s, lean: l, leaves: 90, blobs: 6, hex: 0x44593a }); }
await finishModel(b, id, { fine: 1 });
