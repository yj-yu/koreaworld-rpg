// Paragliding launch site on the summit of Gonryunsan, Chilpo-ri, Pohang.
// Published: about 3,000 square metres, launch ground of artificial turf, steep cement access road, no shade
// or rest house, a small privately built safety control room with power and air conditioning
// (news.tf.co.kr/read/ogmeta/2374849.htm). Summit 176 m: position from the terrain model.
// Estimated: outline of the turf, two launch directions, fence, windsocks, sign, hut size and colours;
// the wing laid out ready for launch is there to show the use of the place.
// The turf follows the terrain model, so heights here are relative to 182.6 m in that model.
import { createLeveled, addBox, addStrut, addPolyFrustum, lathe, ribbon, surface, sampleDemPoints, latLonToXZ } from '../leveled-kit.mjs';
import { place, at, boxPts, faces, glazing, rail, bench, floor, steps, tone } from './parts.mjs';

export const LAT = 36.13491, LON = 129.39175, DEM = 182.6;
const TURF = 0x64744a, TURF2 = 0x6b7b50, EDGE = 0x6c5a45, WOOD = 0x8d6e4e, STEEL = 0x9aa1a3, RED = 0xb8452f, WHITE = 0xdcdad2;
const SX = 27, SZ = 21, N = 14;
const [X0, Z0] = latLonToXZ(LAT, LON), key = [];
for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) key.push([X0 - 34 + 68 * i / N, Z0 - 34 + 68 * j / N]);
const dem = sampleDemPoints(key);
/** Ground height near the summit, relative to the origin. */
export function ground(x, z) {
  const u = Math.max(0, Math.min(N - 1e-6, (x + 34) / 68 * N)), v = Math.max(0, Math.min(N - 1e-6, (z + 34) / 68 * N)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, h = (a, c) => dem[c * (N + 1) + a] - DEM;
  return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g;
}
const LIFT = .34, rim = a => 1 + .07 * Math.sin(3 * a + .6) + .05 * Math.sin(2 * a + 2), edgeAt = (a, k = 1) => [Math.cos(a) * SX * rim(a) * k, Math.sin(a) * SZ * rim(a) * k];

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .86, metal: .02 }, seed: 54 }), { b, d } = L, T = Math.PI * 2, y = (x, z) => ground(x, z) + LIFT;
  // Turf draped over the summit in rolled lanes, with a timber edge and an earth skirt.
  surface(b, (u, v) => { const [x, z] = edgeAt(-u * T, .001 + .999 * v); return [x, y(x, z), z]; }, 44, 7, TURF);
  for (let i = 0; i < 44; i++) { const [p, q] = [edgeAt(i * T / 44), edgeAt((i + 1) * T / 44)], [r, s] = [edgeAt(i * T / 44, 1.012), edgeAt((i + 1) * T / 44, 1.012)], n = [p[0], 0, p[1]], h = (a, o) => [a[0], y(...a) + o, a[1]]; b.pushQuad(0, h(p, .1), h(q, .1), h(s, .1), h(r, .1), EDGE, [0, 1, 0]); b.pushQuad(0, h(r, .1), h(s, .1), h(s, -2.2), h(r, -2.2), 0x7d7462, n); b.pushQuad(0, h(p, .1), h(q, .1), h(q, -.05), h(p, -.05), EDGE, n.map(v => -v)); }
  for (let z = -18; z <= 18; z += 4) { const xs = []; for (let x = -26; x <= 26; x += 4) { const a = Math.atan2(z / SZ, x / SX); if (Math.hypot(x / SX, z / SZ) < rim(a) * .93) xs.push(x); } for (let i = 0; i + 1 < xs.length; i++) d.pushQuad(0, [xs[i], y(xs[i], z) + .03, z], [xs[i + 1], y(xs[i + 1], z) + .03, z], [xs[i + 1], y(xs[i + 1], z + .07) + .03, z + .07], [xs[i], y(xs[i], z + .07) + .03, z + .07], TURF2, [0, 1, 0]); }
  // White take-off lines toward the sea (east) and the northeast.
  const line = (pts, w) => { for (let i = 0; i + 1 < pts.length; i++) { const [p, q] = [pts[i], pts[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 2.5)), o = [-(q[1] - p[1]) / l * w, (q[0] - p[0]) / l * w]; for (let k = 0; k < n; k++) { const c = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], a = c(k / n), e = c((k + 1) / n), h = (m, s) => [m[0] + o[0] * s, y(m[0] + o[0] * s, m[1] + o[1] * s) + .06, m[1] + o[1] * s]; b.pushQuad(0, h(a, -1), h(e, -1), h(e, 1), h(a, 1), WHITE, [0, 1, 0]); } } };
  line([[19, -10], [22, -1], [20.5, 9]], .11); line([[3, -17], [11, -15.5]], .11);
  // Rope fence round the back, open at both launch edges.
  const post = a => { const [x, z] = edgeAt(a, .975); return [x, y(x, z), z]; }, run = (a0, a1) => { const n = Math.round((a1 - a0) / .1), p = []; for (let i = 0; i <= n; i++) p.push(post(a0 + (a1 - a0) * i / n)); for (const q of p) addPolyFrustum(b, { cx: q[0], cz: q[2], y0: q[1] - .5, y1: q[1] + 1, r0: .075, r1: .065, sides: 5, hex: WOOD }); for (const k of [.5, .9]) for (let i = 0; i + 1 < p.length; i++) { const m = p[i].map((v, j) => (v + p[i + 1][j]) / 2); ribbon(b, [[p[i][0], p[i][1] + k, p[i][2]], [m[0], m[1] + k - .07, m[2]], [p[i + 1][0], p[i + 1][1] + k, p[i + 1][2]]], .045, 0xc9b98f); } };
  run(.75, 2.75); run(3.15, 4.45);
  // Control hut: a prefabricated cabin with a wide window over the launch ground.
  const C = { x: -20.5, z: 6.6, ry: 1.2 }, cy = y(-20.5, 6.6) + .12;
  place(L, { ...C, y: cy }, L => {
    const fc = faces(-3, 3, -1.25, 1.25), { b, d } = L; addBox(b, -3.1, 3.1, -2, 0, -1.35, 1.35, 0x9f9a90);
    fc.forEach((e, i) => { e.quad(b, 0, e.len, 0, 2.6, 0, 0xcfd0ca); e.bar(b, 0, e.len, 2.46, 2.66, 0, .06, 0x4d6a7c); e.bar(b, 0, e.len, 0, .14, 0, .05, 0x4d6a7c); for (let s = .3; s < e.len; s += .3) e.quad(d, s, s + .03, .16, 2.44, .012, 0xb0b3ae); if (i === 0) { glazing(L, e, { s0: .5, s1: 3.7, y0: .95, y1: 2.15, n: 3, o: .03, rows: [] }); e.bar(b, 4.35, 5.25, .14, 2.15, 0, .05, 0x5f7480); e.quad(d, 4.5, 5.1, 1.3, 2, .06, 0x50646e); e.bar(d, 5.08, 5.14, 1, 1.12, .05, .12, 0xd0d2d0); } if (i === 1) glazing(L, e, { s0: .7, s1: 1.8, y0: 1, y1: 2.1, n: 1, o: .03, rows: [] }); });
    floor(b, -3.06, 3.06, -1.31, 1.31, 2.66, 0x8f989b); addBox(b, -3.2, 3.9, 2.7, 2.78, 1.2, 2.6, 0x6f7c82, 0, { bottom: true }); for (const x of [-3.05, 3.75]) addStrut(b, [x, -.6, 2.45], [x, 2.7, 2.45], .04, STEEL);
    addBox(b, -2.6, -1.8, .15, .8, -1.62, -1.27, 0xd4d4ce, 0, { bottom: true }); addStrut(b, [2.7, 2.6, -1], [2.7, 5.2, -1], .035, STEEL); for (const h of [4.6, 5]) ribbon(d, [[2.3, h, -1], [3.1, h, -1]], .05, STEEL); addBox(b, 1.3, 2.4, -1.2, .05, 1.3, 2.1, 0xa8a297); bench(L, -1.4, 1.75);
  });
  // Windsocks on tall poles, bent by the sea wind.
  const sock = (x, z, h) => { const g = y(x, z); addPolyFrustum(b, { cx: x, cz: z, y0: g - 1, y1: g + h, r0: .06, r1: .035, sides: 6, hex: 0xd2d3ce }); addPolyFrustum(b, { cx: x, cz: z, y0: g - .4, y1: g + .22, r0: .32, r1: .26, sides: 8, hex: 0x9f9a90 }); const w = [-.93, -.37]; let p = [x, g + h - .3, z]; for (let i = 0; i < 5; i++) { const r = .34 - i * .035, r2 = r - .035, q = [p[0] + w[0] * .5, p[1] - .05 - i * .035, p[2] + w[1] * .5], ring = (c, r) => [0, 1, 2, 3, 4, 5].map(k => { const a = k * Math.PI / 3; return [c[0] - w[1] * Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2] + w[0] * Math.cos(a) * r]; }), A = ring(p, r), B = ring(q, r2); for (let k = 0; k < 6; k++) { const m = (k + 1) % 6, a = (k + .5) * Math.PI / 3; b.pushQuad(0, A[k], A[m], B[m], B[k], i % 2 ? WHITE : RED, [-w[1] * Math.cos(a), Math.sin(a), w[0] * Math.cos(a)]); } p = q; } };
  sock(13, 15.4, 6); sock(15.5, -14.2, 5);
  // Wing spread on the turf with lines to a harness: two shades, open cells in front.
  const wing = (cx, cz, ry, c1, c2) => place(L, { x: cx, z: cz, ry }, ({ b, d }) => {
    const f = { x: cx, z: cz, ry }, g = (x, z) => y(...at(f, [x, z])), W = 5.1, n = 16, s = t => { const u = 2 * t - 1; return { x: u * W, f: 1.05 - 1.5 * u * u, l: 2.35 * Math.sqrt(Math.max(.06, 1 - u * u * .94)) }; };
    for (let i = 0; i < n; i++) { const p = s(i / n), q = s((i + 1) / n), m = Math.abs(i - 7.5), col = m < 3 ? c1 : m < 6 ? c2 : c1, v = (e, k, h) => [e.x, g(e.x, e.f - e.l * k) + h, e.f - e.l * k], N = [0, 1, 0]; b.pushQuad(0, v(p, 0, .42), v(q, 0, .42), v(q, .35, .36), v(p, .35, .36), col, N); b.pushQuad(0, v(p, .35, .36), v(q, .35, .36), v(q, 1, .08), v(p, 1, .08), tone(col, .92), [0, 1, -.15]); b.pushQuad(0, v(p, 0, .04), v(q, 0, .04), v(q, 0, .42), v(p, 0, .42), i % 2 ? 0x2c3236 : tone(col, .7), [0, 0, 1]); if (i % 2 === 0) d.pushQuad(0, v(p, 0, .43), v({ ...p, x: p.x + .05 }, 0, .43), v({ ...p, x: p.x + .05 }, 1, .1), v(p, 1, .1), tone(col, .7), N); if (i % 3 === 1) ribbon(d, [v(p, .1, .3), [Math.sign(p.x) * .25, g(0, 6.4) + .35, 6.4]], .02, 0xd8d4c4); }
    const h = g(0, 6.7); addBox(b, -.32, .32, h, h + .42, 6.4, 7.1, 0x3c4a52); addBox(b, -.26, .26, h + .42, h + .8, 6.4, 6.62, 0x4d5f68); lathe(b, .75, 6.6, [[.15, g(.75, 6.6)], [.17, g(.75, 6.6) + .14], [.02, g(.75, 6.6) + .26]], WHITE, { sides: 8 });
  });
  wing(8, 2, Math.PI / 2 - .1, 0xc8602c, 0xd9b23c); wing(-3, -6.5, 2.5, 0x3f7290, 0xd5d5cd);
  // Summit marker stone and blank notice board by the road gap.
  place(L, { x: -16.5, y: y(-16.5, -6.5), z: -6.5, ry: 1.35 }, ({ b, d }) => { addBox(b, -1.1, 1.1, -1, .28, -.5, .5, 0x99938a); addPolyFrustum(b, { y0: .28, y1: 1.7, r0: .66, r1: .42, sides: 7, hex: 0x86817a }); b.pushQuad(0, [-.3, .5, .6], [.3, .5, .6], [.26, 1.45, .47], [-.26, 1.45, .47], 0xb9b4a9, [0, .1, 1]); for (const x of [2.2, 4.4]) addBox(b, x - .06, x + .06, -1, 2.2, -.06, .06, WOOD); addBox(b, 2.1, 4.5, 1, 2.1, -.03, .03, 0xc9c5b8, 0, { bottom: true }); addBox(b, 2, 4.6, 2.2, 2.3, -.25, .25, 0x5b4a38, 0, { bottom: true }); addBox(d, 2.25, 4.35, 1.8, 1.98, .035, .045, 0x4d6a7c); for (const u of [1.2, 1.36, 1.52]) addBox(d, 2.25, 3.9, u, u + .05, .035, .045, 0x8d8f8a); });
  const poly = []; for (let i = 0; i < 12; i++) poly.push(edgeAt(i * T / 12, 1.06)); const out = []; for (let i = 0; i < 16; i++) out.push(edgeAt(i * T / 16, .99).map(v => +v.toFixed(2))); const plat = [{ pts: out, d: LIFT }];
  return { L, plat, poly, coll: [{ pts: boxPts(C, -3.1, 3.1, -1.35, 1.35), h: cy + 2.7 }, { pts: boxPts({ x: -16.5, z: -6.5, ry: 1.35 }, -1, 1, -.5, .5), h: 1.8 }] };
}
