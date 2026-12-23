// Bandi Land, 1324 Museol-ro, Muju. The pivot is the Bandibyeol Astronomy
// Science Museum on the slope: a round tower under a 13 m silver observing dome,
// a curved wing with a grey seamed roof and a green-roofed hall between them.
// Down the hill in the same file stands the insect museum: a round hall with a
// flat grey roof, a sloping glass link and the 30 m glass dome of the greenhouse.
// Plans and roofs follow a view from above; heights come from shadows. Walls,
// windows, doors and signs are estimated. Two draws. Ground at the pivot is
// y = 11.5; +z is north, towards the brick plaza.
import { BOTH, GLOW, HUE, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(752), id = 'astro-muju-bandibyeol';
const G = 11.5, F = G + 1.6, LOW = G - 3.4;
const WHITE = 0xc4c3bc, NAVY = 0x37465a, STONE = 0x8f897d, GLASS = 0x41606c, LITG = 0x8b9b98, DOME = 0xabb1b3, STEEL = 0x878f94, SEAM = 0x767e83, ROOF = 0x727a7d, GREEN = 0x3f8a63, CREAM = 0xb9ae98;
const mix = (a, c, t) => a + (c - a) * t, lerp = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
function edge(p, q) {
  const dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
  return { len, f: (u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[1] + uz * u + ux * d] };
}
// Flat star-shaped polygon looking up, seen from its first corner.
function up(P, y, hex) { let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; }); const v = (a > 0 ? [...P].reverse() : P).map(p => [p[0], y, p[1]]); for (let i = 1; i < v.length - 1; i++) addTri(b, v[0], v[i], v[i + 1], hex); }
// Row of windows, some lit.
function row(e, u0, u1, y0, y1, n, lit = .35) {
  const w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) { const on = b.rng() < lit, u = u0 + i * w; panel(b, e.f, u + .06, u + w - .06, y0, y1, .05, on ? shade(LITG, .85 + b.rng() * .25) : jitter(b, GLASS, .14), on ? GLOW : 0); }
  bar(b, e.f, u0 - .1, u1 + .1, y0 - .16, y0, 0, .22, WHITE); bar(b, e.f, u0 - .1, u1 + .1, y1, y1 + .14, 0, .28, SEAM);
}
const circle = (c, r, n, a0 = 0) => [...Array(n)].map((_, i) => { const a = a0 + i / n * 2 * Math.PI; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });

// Dome builder: drum, ring, seamed gores and an optional open shutter.
function dome(x, z, y, r, { n = 36, m = 8, seam = 3, drum = 1, squash = 1, slit = null }) {
  addPolyFrustum(b, { cx: x, cz: z, y0: y - drum, y1: y, r0: r + .1, r1: r + .1, sides: n, hex: WHITE, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y - .22, y1: y + .06, r0: r + .26, r1: r + .26, sides: n, hex: STEEL });
  const P = (i, j, e = 0) => { const a = i / n * 2 * Math.PI, t = j / m * Math.PI / 2; return [x + Math.sin(a) * Math.cos(t) * (r + e), y + .06 + Math.sin(t) * (r + e) * squash, z + Math.cos(a) * Math.cos(t) * (r + e)]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) addQuad(b, P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), jitter(b, DOME, .02));
  for (let i = 0; i < n; i += seam) for (let j = 0; j < m - 1; j++) addQuad(b, P(i - .09, j, .04), P(i + .09, j, .04), P(i + .09, j + 1, .04), P(i - .09, j + 1, .04), SEAM);
  if (!slit) return; const { a, w } = slit, s = Math.sin(a), c = Math.cos(a), N = 14, Q = (t, u, e) => { const q = Math.cos(t) * (r + e), v = Math.sin(t) * (r + e); return [x + s * q + c * u, y + .06 + v, z + c * q - s * u]; };
  for (let i = 0; i < N; i++) { const p = .05 + 1.95 * i / N, q = .05 + 1.95 * (i + 1) / N, open = i > 3 && i < 10, e = open ? .06 : .2; addQuad(b, Q(p, -w, e), Q(p, w, e), Q(q, w, e), Q(q, -w, e), open ? 0x20262c : jitter(b, 0xa9afb1, .05));
    for (const k of BOTH) for (const [u0, u1, e0, e1, h] of [[k * w, k * (w + .24), .28, .28, STEEL], [k * (w + .24), k * (w + .24), -.12, .28, shade(STEEL, .8)], [k * w, k * w, .28, .04, shade(STEEL, .65)]]) { const v = [Q(p, u0, e0), Q(p, u1, e1), Q(q, u1, e1), Q(q, u0, e0)]; addQuad(b, ...(k > 0 === (u0 !== u1 || e0 > e1) ? v : v.slice().reverse()), h); if (u0 === u1) addQuad(b, ...(k > 0 === (u0 !== u1 || e0 > e1) ? v.slice().reverse() : v), h); } }
}

// Observatory tower: stone foot, two window floors, dark band and the dome.
{
  const C = [-.5, -1.9], R = 8.25, n = 32, P = circle(C, R, n), T = F + 11.3;
  P.forEach((p, i) => {
    const e = edge(P[(i + 1) % n], p), l = e.len; panel(b, e.f, 0, l, LOW, F, 0, jitter(b, STONE, .07)); panel(b, e.f, 0, l, F, F + 7.8, 0, jitter(b, WHITE, .025)); panel(b, e.f, 0, l, F + 7.8, T, 0, jitter(b, NAVY, .07));
    bar(b, e.f, 0, l, F - .12, F + .1, 0, .16, WHITE); bar(b, e.f, 0, l, F + 7.6, F + 7.95, 0, .2, SEAM); bar(b, e.f, 0, l, T - .3, T + .15, 0, .3, STEEL);
    if (i % 4 !== 3 && (i < 17 || i > 23)) for (const y of [F + 1, F + 4.7]) { const on = b.rng() < .35; panel(b, e.f, .16, l - .16, y, y + 1.9, .04, on ? LITG : jitter(b, GLASS, .12), on ? GLOW : 0); bar(b, e.f, .1, l - .1, y - .14, y, 0, .16, SEAM); }
    if (i % 2) panel(b, e.f, .3, l - .3, F + 8.7, F + 10.4, .04, jitter(b, 0x4c5d70, .1));
  });
  addPolyFrustum(b, { cx: C[0], cz: C[1], y0: T + .15, y1: T + .95, r0: R + .2, r1: 6.9, sides: n, hex: 0x959c9e });
  dome(C[0], C[1], T + 1.5, 6.6, { drum: .7, slit: { a: .55, w: .85 }, n: 32, m: 7, seam: 4 });
  // Name on the plaza side, straight letters set before the curve.
  const s = edge([-6.2, 6.75], [5.2, 6.75]); bar(b, s.f, 0, s.len, F + 8.75, F + 10.35, -.3, .1, NAVY); addQuad(b, s.f(s.len, F + 8.75, -.3), s.f(0, F + 8.75, -.3), s.f(0, F + 10.35, -.3), s.f(s.len, F + 10.35, -.3), NAVY); for (const u of [.8, 10.6]) addStrut(b, s.f(u, F + 9.5, -.3), s.f(u, F + 9.5, -3.4), .1, STEEL); signText(b, s.f, '반디별천문과학관', s.len / 2, F + 9.02, 1.05, { d: .14, hex: 0xd9dccf, bucket: GLOW, gap: .18 });
  // Ring steps east and north of the tower.
  for (const [r, y] of [[9.7, G + 1], [11.2, G + .62], [12.7, G + .24]]) for (let i = 0; i < 16; i++) { const a = p => 1.9 + (p / 16) * 2.35, v = (q, k, h) => [C[0] + k * Math.cos(a(q)), h, C[1] + k * Math.sin(a(q))]; addQuad(b, v(i, r, LOW), v(i, r, y), v(i + 1, r, y), v(i + 1, r, LOW), shade(0xa7a297, .85)); addQuad(b, v(i, r, y), v(i, r - 1.6, y), v(i + 1, r - 1.6, y), v(i + 1, r, y), jitter(b, 0xa7a297, .05)); }
}
// Curved wing: a fan of seamed metal bays with a glass wall to the court.
const OUT = [[29.1, -4.2], [28.2, -8.1], [26.6, -12.2], [24.3, -16.2], [21, -20.2], [15, -25.6]], INN = [[20.3, -2.7], [19.4, -6.2], [17.9, -9.6], [15.7, -12.6], [13.3, -15], [10.4, -17.2]], HI = F + 9.3, LO = F + 8;
{
  const push = (p, q, k) => { const l = Math.hypot(p[0] - q[0], p[1] - q[1]); return [p[0] + (p[0] - q[0]) / l * k, p[1] + (p[1] - q[1]) / l * k]; };
  const O = OUT.map((p, i) => push(p, INN[i], .7)), I = INN.map((p, i) => push(p, OUT[i], 1.1)), at = (p, y) => [p[0], y, p[1]];
  for (let i = 0; i < 5; i++) {
    for (let k = 0; k < 3; k++) { const m = (P, y, t) => at(lerp(P[i], P[i + 1], t), y), a = m(I, HI, k / 3), c = m(I, HI, (k + 1) / 3), d = m(O, LO, (k + 1) / 3), e = m(O, LO, k / 3); addQuad(b, a, e, d, c, jitter(b, ROOF, .05)); const w = k ? .05 : .16, up1 = v => [v[0], v[1] + .06, v[2]], n = lerp(a, c, w / 1.4), o = lerp(e, d, w / 1.6); addQuad(b, up1(a), up1(e), up1(o), up1(n), shade(ROOF, k ? .75 : .5)); }
    const w = edge(INN[i], INN[i + 1]), g = edge(OUT[i + 1], OUT[i]); // both seen from outside
    const inner = edge(INN[i + 1], INN[i]);
    panel(b, inner.f, 0, inner.len, LOW, F, 0, STONE); for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) { const on = b.rng() < .35, l = inner.len / 2; panel(b, inner.f, k * l, (k + 1) * l, F + j * 3, F + (j + 1) * 3, 0, on ? LITG : jitter(b, GLASS, .14), on ? GLOW : 0); panel(b, inner.f, k * l - .06, k * l + .06, F + j * 3, F + j * 3 + 3, .06, WHITE); }
    for (const y of [F + 3, F + 6, F + 8.9]) bar(b, inner.f, 0, inner.len, y - .2, y + .15, 0, .14, WHITE);
    panel(b, g.f, 0, g.len, LOW, LO, 0, jitter(b, CREAM, .04)); if (i < 4) for (const y of [F + 4.6]) row(g, .7, g.len - .7, y, y + 1.7, 2, .3); bar(b, g.f, -.1, g.len + .1, LO - .35, LO + .02, 0, .72, SEAM);
    addQuad(b, at(I[i], HI - .3), at(I[i], HI), at(I[i + 1], HI), at(I[i + 1], HI - .3), WHITE); addQuad(b, at(I[i + 1], HI - .3), at(INN[i + 1], HI - .4), at(INN[i], HI - .4), at(I[i], HI - .3), 0x9a968c);
  }
  // Gable end towards the plaza.
  const e = edge(INN[0], OUT[0]), l = e.len; addQuad(b, e.f(0, LOW), e.f(l, LOW), e.f(l, LO), e.f(0, HI - .1), CREAM); bar(b, e.f, .9, l - .9, F + .4, F + 7, .02, .16, WHITE); for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { const w = (l - 2.2) / 4, u = 1.1 + i * w, on = b.rng() < .5; panel(b, e.f, u + .05, u + w - .05, F + .6 + k * 3.2, F + 3.6 + k * 3.2, .19, on ? LITG : GLASS, on ? GLOW : 0); }
  addQuad(b, e.f(-1.1, HI - .35, .02), e.f(l + .7, LO - .33, .02), e.f(l + .7, LO + .04, .02), e.f(-1.1, HI + .04, .02), SEAM);
}
// Flat hall with the green roof, entrance on the court side.
{
  const P = [[5.8, -8], [10.4, -17.2], [15, -25.6], [10.4, -27.1], [.5, -9.2]], T = F + 8.2, w = edge([5.8, -8], [10.4, -17.2]), east = edge([10.4, -27.1], [.5, -9.2]), south = edge([15, -25.6], [10.4, -27.1]);
  up(P, T, GREEN); for (const e of [w, east, south]) { panel(b, e.f, 0, e.len, LOW, T, 0, CREAM); bar(b, e.f, 0, e.len, T - .1, T + .75, -.35, .1, e === east ? 0xc9bfa6 : WHITE); addQuad(b, e.f(e.len, T, -.36), e.f(0, T, -.36), e.f(0, T + .7, -.36), e.f(e.len, T + .7, -.36), shade(CREAM, .8)); }
  row(east, 2, 18.5, F + 5, F + 6.8, 8); row(east, 5, 18.5, F + 1.4, F + 3.2, 6);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) { const u = .9 + i * 1.42, on = b.rng() < .5; if (k === 0 && (i === 2 || i === 3)) continue; panel(b, w.f, u, u + 1.34, F + .1 + k * 3.7, F + 3.5 + k * 3.7, .05, on ? LITG : jitter(b, GLASS, .1), on ? GLOW : 0); }
  bar(b, w.f, .5, 9.8, F + 3.55, F + 3.85, 0, 2.6, WHITE); for (const s of BOTH) { const u = 5.17 + s * .72; panel(b, w.f, u - .68, u + .68, F + .05, F + 2.6, .06, 0xa3ab9c, GLOW); panel(b, w.f, u - .03, u + .03, F + .05, F + 2.6, .1, SEAM); bar(b, w.f, 5.17 + s * .14 - .03, 5.17 + s * .14 + .03, F + .9, F + 1.7, .06, .16, STEEL); } bar(b, w.f, 3.7, 6.65, F + 2.6, F + 2.8, 0, .2, SEAM);
}
// Raised court between tower and wing with broad steps to the plaza.
{
  const A = [20.3, -2.7], B = [7.6, 1.2]; up([A, B, [5.8, -8], [10.4, -17.2], [15.7, -12.6], [19.4, -6.2]], F, 0x9f9a8f);
  const e = edge(B, A), n = 11; for (let i = 0; i < n; i++) { const y = F - i * .17, d = i * .38; panel(b, e.f, 0, e.len, y - .17, y, d, shade(0x9f9a8f, .72)); if (i) addQuad(b, e.f(0, y, d), e.f(e.len, y, d), e.f(e.len, y, d - .38), e.f(0, y, d - .38), jitter(b, 0x9f9a8f, .05)); }
  panel(b, e.f, 0, e.len, LOW, F - n * .17, (n - 1) * .38, STONE); for (const k of [0, e.len]) { const v = [e.f(k, LOW, 0), e.f(k, LOW, 3.8), e.f(k, F - 1.87, 3.8), e.f(k, F, 0)]; addQuad(b, ...(k ? v.reverse() : v), STONE); }
  for (const k of [.3, 6.6, e.len - .3]) handrail(b, [e.f(k, F, 0), e.f(k, F - 1.7, 3.8)], { h: 1, step: 2, rails: 2, hex: STEEL });
}

// Insect museum down the hill. H: height of its own ground, 8 m below the pivot.
const H = G - 7.96;
{
  const C = [93.4, 109.6], R = 17.6, n = 40, P = circle(C, R, n), T = H + 3.8, m = 4;
  const v = (i, j) => { const a = i / n * 2 * Math.PI, r = R * j / m; return [C[0] + r * Math.cos(a), T + 1.1 * (1 - (j / m) ** 2), C[1] + r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) j ? addQuad(b, v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1), jitter(b, 0x7d8586, .03)) : addTri(b, v(i, 0), v(i + 1, 1), v(i, 1), 0x838b8c);
  addPolyFrustum(b, { cx: C[0], cz: C[1], y0: T + 1, y1: T + 1.35, r0: 1.7, r1: 1.5, sides: 16, hex: 0x939a9a });
  P.forEach((p, i) => { const e = edge(P[(i + 1) % n], p), l = e.len, north = i > 1 && i < 19; panel(b, e.f, 0, l, 0, T, 0, jitter(b, CREAM, .04)); bar(b, e.f, 0, l, T - .45, T + .22, -.3, .35, WHITE); if (north) { const on = b.rng() < .4; panel(b, e.f, .15, l - .15, H - .6, H + 2.5, .04, on ? LITG : jitter(b, GLASS, .12), on ? GLOW : 0); panel(b, e.f, l / 2 - .05, l / 2 + .05, H - .6, H + 2.5, .08, SEAM); } });
  const s = edge([88, 127.9], [98.8, 127.9]); bar(b, s.f, 0, s.len, H + 2.55, H + 4.3, -.9, .1, NAVY); signText(b, s.f, '곤충박물관', s.len / 2, H + 2.9, 1.05, { d: .14, hex: 0xd9dccf, bucket: GLOW });
  // Roofed passage out to the west.
  const Q = [[116.3, 118.6], [105.4, 114.2], [107.6, 109.6], [118, 114.8]], y = H + 5; up(Q, y, 0x6e6258); Q.forEach((p, i) => { const q = Q[(i + 1) % 4], e = edge(q, p); panel(b, e.f, 0, e.len, 0, y, 0, 0x9a8f7e); bar(b, e.f, 0, e.len, y - .3, y + .12, 0, .2, 0x5d544b); if (i !== 1) row(e, .8, e.len - .8, H + .6, H + 2.8, i === 3 ? 2 : 5, .4); });
}
// Glass link: gabled bays climbing from the round hall to the greenhouse.
const DC = [112.8, 61.6], DR = 15.2, S = H + 7.4;
{
  const a0 = [105.4, 92.9], a1 = [97.8, 89.1], c0 = [110.9, 78.2], c1 = [103.8, 74.9], n = 6, y = t => mix(H + 5.2, S + 1.2, t), at = (p, h) => [p[0], h, p[1]];
  const sides = [edge(a0, c0), edge(c1, a1)];
  for (let i = 0; i < n; i++) {
    const p = lerp(a0, c0, i / n), q = lerp(a0, c0, (i + 1) / n), r = lerp(a1, c1, i / n), s = lerp(a1, c1, (i + 1) / n), h = y(i / n), k = y((i + 1) / n), g = t => jitter(b, t ? 0x55877f : 0x679a90, .08), ridge = (m, o) => lerp(m, o, .5), rp = ridge(p, r), rq = ridge(q, s);
    addQuad(b, at(p, h), at(rp, h + 1.5), at(rq, k + 1.5), at(q, k), g(i % 2)); addQuad(b, at(rp, h + 1.5), at(r, h), at(s, k), at(rq, k + 1.5), g(i % 2));
    for (const [m, o, z] of [[p, rp, 1], [rp, r, 0]]) addStrut(b, at(m, z ? h : h + 1.5), at(o, z ? h + 1.5 : h), .09, WHITE);
    for (const [e, m, o, u0, u1] of [[sides[0], p, q, i, i + 1], [sides[1], r, s, n - i - 1, n - i]]) { const l = e.len / n, first = e === sides[0]; addQuad(b, e.f(u0 * l, first ? h - 3 : k - 3), e.f(u1 * l, first ? k - 3 : h - 3), e.f(u1 * l, first ? k : h), e.f(u0 * l, first ? h : k), b.rng() < .3 ? LITG : jitter(b, GLASS, .12)); addQuad(b, e.f(u0 * l, 0), e.f(u1 * l, 0), e.f(u1 * l, first ? k - 3 : h - 3), e.f(u0 * l, first ? h - 3 : k - 3), CREAM); addStrut(b, e.f(u0 * l, first ? h - 3 : k - 3), e.f(u0 * l, first ? h : k), .09, WHITE); }
  }
  addStrut(b, at(a0, y(0)), at(c0, y(1)), .13, WHITE); addStrut(b, at(a1, y(0)), at(c1, y(1)), .13, WHITE); addStrut(b, at(lerp(a0, a1, .5), y(0) + 1.5), at(lerp(c0, c1, .5), y(1) + 1.5), .13, WHITE);
  const J = [[106.2, 97], [96.6, 92.2], [98.4, 88.6], [107.4, 93.2]]; up(J, H + 5.4, 0x9a9b95); J.forEach((p, i) => { const e = edge(J[(i + 1) % 4], p); panel(b, e.f, 0, e.len, 0, H + 5.4, 0, 0xa7a59c); });
}
// Greenhouse: ribbed glass dome on a low ring wall, with a dark crown.
{
  const n = 32, PR = [[DR, 0], [13.7, 3.7], [9.7, 7.1], [4.6, 9]], v = (i, j, k = 0) => { const a = (i + .5) / n * 2 * Math.PI, r = PR[j][0] + k; return [DC[0] + r * Math.cos(a), S + PR[j][1] + k, DC[1] + r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) {
    const wall = edge([v(i + 1, 0)[0], v(i + 1, 0)[2]], [v(i, 0)[0], v(i, 0)[2]]); panel(b, wall.f, 0, wall.len, 0, S - 2.6, 0, jitter(b, CREAM, .05)); panel(b, wall.f, 0, wall.len, S - 2.6, S, 0, jitter(b, 0x5f8683, .1)); panel(b, wall.f, -.08, .08, S - 2.6, S, .06, WHITE); bar(b, wall.f, 0, wall.len, S - .15, S + .15, 0, .2, WHITE);
    for (let j = 0; j < 3; j++) {
      const on = b.rng() < .14; addQuad(b, v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i + 1, j), on ? shade(0x91aaa3, .95) : jitter(b, j ? 0x6b9691 : 0x5c8785, .09), on ? GLOW : 0);
      addStrut(b, v(i, j, .03), v(i, j + 1, .03), j < 2 ? .12 : .1, 0xd0cfc8); if (j) addStrut(b, v(i, j, .03), v(i + 1, j, .03), .09, 0xd0cfc8);
      if (j < 2) { const m = lerp(v(i, j, .05), v(i, j + 1, .05), .5), o = lerp(v(i + 1, j, .05), v(i + 1, j + 1, .05), .5); addQuad(b, m, [m[0], m[1] + .1, m[2]], [o[0], o[1] + .1, o[2]], o, 0xb9bab4); }
    }
  }
  addPolyFrustum(b, { cx: DC[0], cz: DC[1], y0: S + 8.9, y1: S + 9.7, r0: 4.7, r1: 4.7, sides: n, hex: WHITE, capTop: false }); addPolyFrustum(b, { cx: DC[0], cz: DC[1], y0: S + 9.7, y1: S + 10.5, r0: 4.75, r1: .6, sides: n, hex: 0x3a4a4a });
}
await finishModel(b, id, { quantum: .0045, fine: 1 });
