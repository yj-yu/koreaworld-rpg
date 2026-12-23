// Wando port passenger terminal, 339 Jangbogo-daero, finished January 2018
// (4,785 m2 gross). The plan is the mapped outline at 34.31655 N, 126.76116 E:
// a boat-shaped building of about 3,280 m2 whose bow points out to the north
// east. Street level holds the ticket hall and cafe, the floor above offices.
// Roof shape, heights, facade materials and column positions are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';

const b = startModel(2018, [.62, .54, .4]), id = 'ferry-wando-coastal';
const G = 3, F = 3.3;   // ground at the pivot, hall floor
const white = 0xc6c9c6, grey = 0x868d90, dark = 0x363d42, frame = 0x59636a, glass = 0x42616d, stone = 0x8d877c, wood = 0x8a6a4c, teal = 0x2f6472;
const mix = (a, c, t) => a + (c - a) * t;
// Outline in the model frame, front (street) side then sea side, west to east.
const FR = [[-47.9, 10.3], [-46.2, 16.1], [-38.3, 19.1], [-17.6, 17.2], [-17.6, 22.9], [-9.3, 26.3], [2.6, 19.8], [40.6, -11], [47.9, -20.7]];
const BK = [[-47.9, 10.3], [-44.2, -8], [-36.1, -14.3], [-30.6, -17.7], [-30.6, -23.7], [-12.7, -26.3], [47, -26.3], [47.9, -20.7]];
const cut = (L, x, right) => { for (let i = 1; i < L.length; i++) if (L[i][0] > L[i - 1][0] && (right ? x < L[i][0] - 1e-6 : x <= L[i][0] + 1e-6)) return mix(L[i - 1][1], L[i][1], Math.max(0, (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0]))); return L.at(-1)[1]; };
// The roof climbs towards the bow like a sheer line and is slightly crowned.
const sheer = x => { const t = (x + 47.9) / 95.8; return G + 9.3 + 1 * t + 3.4 * t ** 2.6; };
const under = x => sheer(x) - .95;
const quad = (p, q, r, s, hex, k = 0) => addQuad(b, p, q, r, s, hex, k);

// Roof skin in standing-seam strips, and a boarded soffit.
{
  const xs = new Set([...FR, ...BK].map(p => p[0])); for (let i = 0; i <= 80; i++) xs.add(+(-47.9 + 95.8 * i / 80).toFixed(2));
  const X = [...xs].sort((a, c) => a - c).filter((x, i, a) => !i || x - a[i - 1] > .12);
  for (let i = 1; i < X.length; i++) {
    const x0 = X[i - 1], x1 = X[i], z = [[cut(BK, x0, true), cut(FR, x0, true)], [cut(BK, x1), cut(FR, x1)]], n = 4;
    const top = (k, t) => { const [a, c] = z[k], x = k ? x1 : x0; return [x, sheer(x) + 4 * t * (1 - t) * Math.min(1.3, (c - a) * .035), mix(a, c, t)]; };
    const c = jitter(b, 0xaeb4b4, .05);
    for (let j = 0; j < n; j++) {
      quad(top(0, j / n), top(0, (j + 1) / n), top(1, (j + 1) / n), top(1, j / n), c);
      if (i % 2) { const u = (p, d, e) => [p[0] + d, p[1] + e, p[2]], p = top(0, j / n), q = top(0, (j + 1) / n); quad(u(p, -.04, 0), u(q, -.04, 0), u(q, 0, .1), u(p, 0, .1), grey); quad(u(p, 0, .1), u(q, 0, .1), u(q, .04, 0), u(p, .04, 0), grey); }
    }
    quad([x0, under(x0), z[0][1]], [x0, under(x0), z[0][0]], [x1, under(x1), z[1][0]], [x1, under(x1), z[1][1]], jitter(b, wood, .1));
  }
}
// Deep white rim with a shadow gap, all round.
const ring = [...FR, ...BK.slice(1, -1).reverse()];
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return { l, t, x: u => m[0] + t[0] * u, f: (u, y, d = 0) => [m[0] + t[0] * u - t[1] * d, y, m[1] + t[1] * u + t[0] * d] }; };
ring.forEach((p, i) => {
  const e = edge(p, ring[(i + 1) % ring.length]), n = Math.max(1, Math.round(e.l / 3));
  for (let k = 0; k < n; k++) {
    const a = -e.l / 2 + e.l * k / n, c = a + e.l / n, A = sheer(e.x(a)), C = sheer(e.x(c)), lay = (lo, hi, d, hex, g = .012) => quad(e.f(a + g, A + lo, d), e.f(c - g, C + lo, d), e.f(c - g, C + hi, d), e.f(a + g, A + hi, d), hex);
    lay(-.95, .16, 0, dark, 0); lay(-.74, .12, .05, jitter(b, white, .02)); lay(-.93, -.8, .03, teal);
    quad(e.f(a, A + .16, .06), e.f(c, C + .16, .06), e.f(c, C + .16, -.35), e.f(a, A + .16, -.35), grey);
  }
});

// Inner wall line: the outline drawn back under the eaves.
const inset = (P, dist) => P.map((p, i) => {
  const a = edge(P[(i + P.length - 1) % P.length], p), c = edge(p, P[(i + 1) % P.length]), d0 = dist[(i + P.length - 1) % P.length], d1 = dist[i], k = a.t[0] * c.t[1] - a.t[1] * c.t[0];
  if (Math.abs(k) < .02) return [p[0] + c.t[1] * d1, p[1] - c.t[0] * d1];
  const A = [p[0] + a.t[1] * d0, p[1] - a.t[0] * d0], C = [p[0] + c.t[1] * d1, p[1] - c.t[0] * d1], s = ((C[0] - A[0]) * c.t[1] - (C[1] - A[1]) * c.t[0]) / k;
  return [A[0] + a.t[0] * s, A[1] + a.t[1] * s];
});
const W = inset(ring, [1.2, 1.2, 3.4, 1.2, 1.6, 1.6, 3.2, 3.2, 2, 2.4, 1, 1, 1, 1, 1]);
// kinds along the ring: g glass, s stone with windows, b boarding side
const kind = 'ssgsggggbbssss';
W.forEach((p, i) => {
  const e = edge(p, W[(i + 1) % W.length]), L = e.l / 2, k = kind[i] ?? 's', n = Math.max(1, Math.round(e.l / (k === 's' ? 2.4 : 1.9))), w = e.l / n, f = e.f, Y = u => under(e.x(u)) + .02;
  panel(b, f, -L, L, 0, F, .12, stone); quad(f(-L, F, .12), f(L, F, .12), f(L, F, 0), f(-L, F, 0), stone);
  for (let j = 0; j < n; j++) {
    const a = -L + j * w, c = a + w, solid = k === 's' && j % 3 !== 1;
    const pane = (y0, y1, y2, lit, hex = glass) => { const on = b.rng() < lit; quad(f(a, y0), f(c, y0), f(c, y2), f(a, y1), on ? shade(0x5f7a83, .88 + b.rng() * .24) : jitter(b, hex, .09), on ? GLOW : 0); };
    if (solid) { for (let r = 0; r < 5; r++) { const h = 4.5 / 5; panel(b, f, a + .012, c - .012, F + r * h + .012, F + (r + 1) * h - .012, .02, jitter(b, stone, .1)); } panel(b, f, a, c, F, F + 4.5, 0, dark); }
    else { pane(F, F + 2.9, F + 2.9, .55); pane(F + 2.9, F + 4.5, F + 4.5, .2); }
    bar(b, f, a, c, F + 4.5, F + 5.15, 0, .14, white);
    if (solid) { quad(f(a, F + 5.15), f(c, F + 5.15), f(c, Y(c)), f(a, Y(a)), jitter(b, 0xb3b6b2, .03)); panel(b, f, a + .3, c - .3, F + 6, F + 7.5, .03, dark); panel(b, f, a + .38, c - .38, F + 6.08, F + 7.42, .045, jitter(b, glass, .2), b.rng() < .3 ? GLOW : 0); }
    else { pane(F + 5.15, F + 6.1, F + 6.1, 0, 0x33434a); pane(F + 6.1, F + 8, F + 8, .3); pane(F + 8, Y(a), Y(c), .1); }
    if (k !== 's') { bar(b, f, a - .04, a + .04, F, F + 4.5, 0, .14, frame); bar(b, f, a - .04, a + .04, F + 5.15, Y(a), 0, .14, frame); }
  }
  if (k !== 's') for (const y of [F + 1, F + 2.9, F + 6.1, F + 8]) bar(b, f, -L, L, y - .035, y + .035, 0, .1, frame);
});

// White raking columns along the street front, one pair to a bay.
{
  const e = edge(FR[6], FR[7]), n = 7;
  for (let i = 0; i < n; i++) {
    const u = -e.l / 2 + 2.6 + i * (e.l - 5.2) / (n - 1), p = e.f(u, G - .6, -1.7);
    addPolyFrustum(b, { cx: p[0], cz: p[2], y0: G - .8, y1: F + .35, r0: .5, r1: .42, sides: 10, hex: stone });
    for (const s of BOTH) { const q = e.f(u + s * 2.1, 0, -.75); addStrut(b, [p[0], F + .3, p[2]], [q[0], under(q[0]) + .05, q[2]], .16, white); }
  }
  // Viewing deck of the upper floor behind the columns.
  const deck = (a, c, y0, y1, d0, d1, hex) => bar(b, e.f, a, c, y0, y1, d0, d1, hex);
  deck(-e.l / 2 + 4, e.l / 2 - 5, F + 4.75, F + 5.1, -3.2, -2.1, white);
  handrail(b, [-e.l / 2 + 4.1, e.l / 2 - 5.1].map(u => e.f(u, F + 5.1, -2.18)), { step: 2.4, rails: 3, hex: grey, r: .03 });
}

// Main entrance on the street side: a wide canopy with the port's name.
const front = edge(W[2], W[3]);
{
  const f = front.f, U = 7.4;
  bar(b, f, -U, U, F + 3.5, F + 4, 0, 5.6, white); bar(b, f, -U - .05, U + .05, F + 3.42, F + 3.5, 0, 5.65, teal);
  quad(f(-U + .2, F + 3.415, 0), f(U - .2, F + 3.415, 0), f(U - .2, F + 3.415, 5.4), f(-U + .2, F + 3.415, 5.4), wood);
  for (const s of BOTH) for (const d of [4.9]) { const p = f(s * (U - .8), 0, d); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: G - .8, y1: F + 3.45, r0: .2, r1: .2, sides: 10, hex: white }); }
  for (const u of [-4.6, 0, 4.6]) {
    bar(b, f, u - 1.7, u + 1.7, F, F + 2.7, .05, 1.1, frame); panel(b, f, u - 1.6, u + 1.6, F + 2.32, F + 2.62, 1.11, teal);
    for (const s of BOTH) { panel(b, f, u + (s < 0 ? -1.55 : .05), u + (s < 0 ? -.05 : 1.55), F + .08, F + 2.25, 1.11, 0x8ca0a5, GLOW); bar(b, f, u + s * .2 - .025, u + s * .2 + .025, F + .85, F + 1.5, 1.11, 1.18, white); }
    signText(b, f, u ? '들어가는곳' : '매표소', u, F + 2.38, .19, { d: 1.12, hex: 0xe5e2d6, gap: .14 });
  }
  signText(b, f, '완도항여객선터미널', 0, F + 5.95, 1.15, { d: .2, hex: 0xe9e6da, bucket: GLOW, gap: .24, w: .13 });
  bar(b, f, -8.2, 8.2, F + 5.7, F + 7.4, 0, .17, teal);
  // Entrance slab and tactile strip.
  addBox(b, f(0, 0, 0)[0] - 9.5, f(0, 0, 0)[0] + 9.5, 0, F, 15, 22.6, 0x8d8a82); addBox(b, f(0, 0, 0)[0] - 10, f(0, 0, 0)[0] + 10, 0, F - .15, 22.6, 23, 0x99958b);
  for (const u of [-4.6, 0, 4.6]) panel(b, (x, z) => [f(0, 0, 0)[0] + x, F + .012, z], u - .15, u + .15, 22.5, 18.4, 0, 0xb09546);
}
// Shop row in the wing next to the entrance.
{
  const e = edge(W[5], W[6]), f = e.f, L = e.l / 2; bar(b, f, -L + .5, L - .5, F + 2.95, F + 3.6, .02, .3, 0x4a4037);
  signText(b, f, '카페   특산물   매점', 0, F + 3.07, .42, { d: .32, hex: 0xeae0c4, bucket: GLOW, gap: .16 });
  bar(b, f, -.95, .95, F, F + 2.5, .02, .2, frame); for (const s of BOTH) panel(b, f, s < 0 ? -.85 : .04, s < 0 ? -.04 : .85, F + .08, F + 2.4, .21, 0x8ca0a5, GLOW);
  bar(b, f, -L + .4, L - .4, F + 2.75, F + 2.88, .02, 1.4, teal);
}
// Sea side: boarding gates below a long flat canopy, and a ramped walkway.
{
  const e = edge(W[9], W[10]), f = e.f, L = 26;
  bar(b, f, -L, L, F + 3.3, F + 3.62, 0, 3.4, white); bar(b, f, -L, L, F - .3, F, 0, 3.2, 0x8d8a82); panel(b, f, -L, L, 0, F - .3, 3.2, 0x7d7a73);
  for (let i = 0; i <= 8; i++) { const p = f(-L + .5 + i * (2 * L - 1) / 8, 0, 3); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: F, y1: F + 3.32, r0: .11, r1: .11, sides: 8, hex: white }); }
  for (let i = 0; i < 4; i++) {
    const u = -18 + i * 12; bar(b, f, u - 1.5, u + 1.5, F, F + 2.9, .02, .4, frame);
    for (const s of BOTH) panel(b, f, u + (s < 0 ? -1.4 : .05), u + (s < 0 ? -.05 : 1.4), F + .05, F + 2.2, .41, 0x8ca0a5, GLOW);
    panel(b, f, u - 1.4, u + 1.4, F + 2.28, F + 2.8, .41, teal); signText(b, f, i ? '승선장' : '하선장', u, F + 2.38, .32, { d: .42, hex: 0xe9e6da, bucket: GLOW, gap: .2 });
  }
  handrail(b, [f(-L, F, 3.05), f(-L + 5.8, F, 3.05)], { step: 1.6 }); handrail(b, [f(L - 5.8, F, 3.05), f(L, F, 3.05)], { step: 1.6 });
  signText(b, f, '완도항', 12, F + 6.1, 1.3, { d: .16, hex: 0xe9e6da, bucket: GLOW, gap: .26, w: .13 });
}
// Mast and radar on the bow, plant screens on the roof.
{
  const y = sheer(35); addPolyFrustum(b, { cx: 35, cz: -18, y0: y, y1: y + .7, r0: .6, r1: .45, sides: 8, hex: grey });
  addStrut(b, [35, y + .6, -18], [35, y + 2.2, -18], .09, white); addBox(b, 34.2, 35.8, y + 2, y + 2.14, -18.1, -17.9, white);
  for (const [x, z, w, d] of [[-30, 2, 4, 2.4], [-20, -8, 5, 2.6], [-4, -6, 5, 2.6]]) { const g = sheer(x); addBox(b, x - w, x + w, g, g + 1.5, z - d, z + d, 0x7f8688); for (const s of BOTH) for (let i = 0; i < 5; i++) addBox(b, x - w, x + w, g + .75 + i * .15, g + .82 + i * .15, z + s * (d + .03) - .03, z + s * (d + .03) + .03, 0xa0a6a6); }
}
// Forecourt: flagpoles, benches and bollards.
for (let i = 0; i < 3; i++) { const x = -46 + i * 1.8, z = 21.5; addPolyFrustum(b, { cx: x, cz: z, y0: G - 1.6, y1: G + .3, r0: .3, r1: .26, sides: 8, hex: stone }); addPolyFrustum(b, { cx: x, cz: z, y0: G + .3, y1: G + 8.4, r0: .07, r1: .04, sides: 6, hex: 0xb5b9b8 }); }
for (const [x, z] of [[-3, 25.8], [6, 19.6], [-37.6, 20.8]]) { addBox(b, x - 1.1, x + 1.1, G + .36, G + .45, z - .25, z + .25, wood, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * .85 - .06, x + s * .85 + .06, G - 1.2, G + .37, z - .2, z + .2, grey); }
for (let i = 0; i < 6; i++) { const x = -36.5 + i * 3.6, z = 23.6; addPolyFrustum(b, { cx: x, cz: z, y0: G - 1.3, y1: G + .85, r0: .11, r1: .1, sides: 8, hex: 0xa8aca9 }); addPolyFrustum(b, { cx: x, cz: z, y0: G + .62, y1: G + .72, r0: .115, r1: .115, sides: 8, hex: teal }); }
await finishModel(b, id, { quantum: .002 });
