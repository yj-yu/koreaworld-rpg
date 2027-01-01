// Jindo Tower on the summit of Manggeumsan over the Uldolmok strait: 60 m and
// seven storeys (published). After a photograph and the aerial picture: a glass
// body that widens upwards between dark louvred corners, an observation storey
// under a thin flat roof, a concrete porch wedge beside the entrance, a leaning
// metal-clad fin behind, a gravel-roofed wing, a low hall with a leaning grey
// wall and a curved viewing deck. The body stands on the mapped outline.
// Storey heights, panel joints and the back of the building are estimated.
import { GLOW, addPolyFrustum, addStrut, finishModel, handrail, jitter, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(60, [.6, .52, .36]), id = 'jindo-tower', RY = 1.45, C = Math.cos(RY), S = Math.sin(RY);
const F = 7.75, TIP = F + 59.2;                                          // floor (106.2 m), tip of the fin
const conc = 0xa39c90, dark = 0x37332f, stripe = 0x8f8a82, glass = 0x3f6580, steel = 0x8b9196, metal = 0xa9adae, rim = 0xb9b5ab, gravel = 0x6e5a4c, deck = 0x9a958b;
const W = (x, y, z) => [x * C - z * S, y, x * S + z * C];                // plan east, south -> model axes
const sub = (a, c) => a.map((v, i) => v - c[i]), dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2], cross = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
const mix = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t);
// Convex face from model points, turned towards `out` (a direction).
function face(P, hex, out, k = 0) { let n = [0, 0, 0]; for (let i = 1; i < P.length - 1; i++) { const c = cross(sub(P[i], P[0]), sub(P[i + 1], P[0])); n = n.map((v, a) => v + c[a]); } const f = dot(n, out) < 0, q = f ? [...P].reverse() : P, l = Math.hypot(...n) * (f ? -1 : 1); for (let i = 1; i < q.length - 1; i++) b.pushTri(k, q[0], q[i], q[i + 1], hex, n.map(v => v / l)); }
const UP = [0, 1, 0], DOWN = [0, -1, 0], centre = P => [0, 1].map(i => P.reduce((s, p) => s + p[i], 0) / P.length);
// Frame on a sloping quad: u and v run 0..1, d is metres outwards.
function frame(p0, p1, q0, q1, out) { let n = cross(sub(p1, p0), sub(q0, p0)); if (dot(n, out) < 0) n = n.map(v => -v); const l = Math.hypot(...n), N = n.map(v => v / l); return Object.assign((u, v, d = 0) => { const a = mix(mix(p0, p1, u), mix(q0, q1, u), v); return a.map((w, i) => w + N[i] * d); }, { N, w: Math.hypot(...sub(p1, p0)) }); }
const cell = (f, u0, u1, v0, v1, d, hex, k) => face([f(u0, v0, d), f(u1, v0, d), f(u1, v1, d), f(u0, v1, d)], hex, f.N, k);
function rib(f, u0, u1, v0, v1, d0, d, hex, ends = false) { cell(f, u0, u1, v0, v1, d, hex); face([f(u0, v1, d0), f(u1, v1, d0), f(u1, v1, d), f(u0, v1, d)], shade(hex, 1.08), sub(f(0, 1), f(0, 0))); face([f(u0, v0, d0), f(u1, v0, d0), f(u1, v0, d), f(u0, v0, d)], shade(hex, .6), sub(f(0, 0), f(0, 1))); if (ends) for (const [u, o] of [[u0, sub(f(0, 0), f(1, 0))], [u1, sub(f(1, 0), f(0, 0))]]) face([f(u, v0, d0), f(u, v1, d0), f(u, v1, d), f(u, v0, d)], shade(hex, .8), o); }
// Walls of a polygon prism; `paint(frame, i)` draws each side.
const sides = (P, Q, y0, y1, paint) => P.forEach((p, i) => { const j = (i + 1) % P.length, m = centre(P), e = [(p[0] + P[j][0]) / 2 - m[0], (p[1] + P[j][1]) / 2 - m[1]]; paint(frame(W(p[0], y0, p[1]), W(P[j][0], y0, P[j][1]), W(Q[i][0], y1, Q[i][1]), W(Q[j][0], y1, Q[j][1]), W(e[0], 0, e[1])), i); });
const grow = (P, k, m = centre(P)) => P.map(p => [m[0] + (p[0] - m[0]) * k, m[1] + (p[1] - m[1]) * k]);
const cap = (P, y, hex, dir = UP) => face(P.map(p => W(p[0], y, p[1])), hex, dir);
const panels = (f, nu, nv, hex, j = .06, d = 0) => { for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) cell(f, u / nu, (u + 1) / nu, v / nv, (v + 1) / nv, d, jitter(b, hex, j)); };
function slab(P, y0, y1, hex, under = true) { sides(P, P, y0, y1, f => cell(f, 0, 1, 0, 1, 0, shade(hex, .85))); cap(P, y1, hex); if (under) cap(P, y0, shade(hex, .6), DOWN); }

// ---- Terrace round the tower: stone skirt down into the summit, paving, rails.
const terrace = [[-2, -14.5], [6, -20], [17, -17], [33, -3], [39.6, 1.2], [39.6, 7.2], [33, 9.5], [20, 13.6], [6, 9.5], [-3, 7]];
sides(terrace, terrace, 0, F, f => { panels(f, Math.max(1, Math.round(f.w / 3)), 4, 0x8b8377, .1); rib(f, 0, 1, .965, 1.002, 0, .12, rim); });
cap(terrace, F, deck); { const m = [36, 4.2]; for (let i = 0; i < 20; i++) { const p = (a, r, y) => W(m[0] + Math.sin(a) * r, y, m[1] + Math.cos(a) * r), a0 = i / 20 * 2 * Math.PI, a1 = (i + 1) / 20 * 2 * Math.PI; face([p(a0, 0, F + .02), p(a0, 2.3, F + .02), p(a1, 2.3, F + .02)], jitter(b, 0xa89f90, .05), UP); face([p(a0, 2.3, F + .02), p(a0, 3, F + .02), p(a1, 3, F + .02), p(a1, 2.3, F + .02)], 0x7b756b, UP); } }
for (let t = 0; t < 5; t++) face([[18 + t * 3.4, -8.8 + t * 2.2], [18.25 + t * 3.4, -9.05 + t * 2.2], [21.6 + t * 3.4, 1.2 + t * 1.1], [21.3 + t * 3.4, 1.3 + t * 1.1]].map(p => W(p[0], F + .015, p[1])), 0x827c72, UP);
// Seats and lamps on the terrace.
for (const [x, z] of [[24, -8], [28, -4.4], [31.6, 7.2]]) { const P = [[x - .9, z - .5], [x + .7, z + .9], [x + 1, z + .55], [x - .6, z - .85]]; slab(P, F + .32, F + .46, 0x7d664d); slab(grow(P, .7), F, F + .32, 0x77726a, false); }
for (const [x, z] of [[22, -12.2], [32, -3], [30.5, 9.3], [7.5, 9.6]]) { addStrut(b, W(x, F - .1, z), W(x, F + 5, z), .06, 0x6b7074, 0, 6); addStrut(b, W(x, F + 5, z), W(x + (x < 10 ? .9 : -.9), F + 5.15, z + (z < 0 ? .5 : -.5)), .05, 0x6b7074, 0, 5); }
const rail = (pts, y = F) => handrail(b, pts.map(p => W(p[0], y, p[1])), { h: 1.1, step: 2.4, hex: metal, r: .032, rails: 3 });
rail([[17.2, -16.6], [32.9, -2.7], [39.3, 1.4], [39.3, 2.2]]); rail([[39.3, 6.2], [39.3, 7], [32.9, 9.2], [20, 13.3], [9, 10.3]]);
// Stairs from the plaza in the east.
for (let k = 0; k < 9; k++) { const x = 39.6 + k * .42, y = F - .16 * (k + 1), P = [[x, 2.2], [x + .42, 2.2], [x + .42, 6.2], [x, 6.2]]; cap(P, y, jitter(b, 0x9d978c, .05)); face([W(x, y, 2.2), W(x, y, 6.2), W(x, y + .16, 6.2), W(x, y + .16, 2.2)], 0x7d776d, W(1, 0, 0)); }
face([W(43.38, 5.3, 2.2), W(43.38, 5.3, 6.2), W(43.38, F - 1.44, 6.2), W(43.38, F - 1.44, 2.2)], 0x7d776d, W(1, 0, 0));
for (const [z, s] of [[2.2, -1], [6.2, 1]]) { const P = [[39.6, z - .15], [43.5, z - .15], [43.5, z + .15], [39.6, z + .15]]; sides(P, P, 5.2, F - .3, f => cell(f, 0, 1, 0, 1, 0, 0x8b8377)); cap(P, F - .3, rim); addStrut(b, W(39.6, F + 1, z), W(43.4, F - .35, z), .035, metal, 0, 5); for (const [x, y] of [[41.4, F - .4], [43.4, F - .4]]) addStrut(b, W(x, y - .2, z), W(x, F + 1 - (x - 39.6) * .355, z), .03, metal, 0, 4); }

// ---- Tower body: narrow at the foot, wide under the roof.
const top = [[16, -2], [10.5, -11.3], [-1.5, -7.2], [-3.2, 5.6], [3.6, 7.6], [14, 7.2]], mid = [7, -.6], foot = grow(top, .77, mid), H1 = F + 20.6, H2 = F + 27.2, obs = grow(top, 1.045, mid);
sides(foot, top, F, H1, (f, i) => {
  const wide = f.w > 6.5, g0 = wide ? .2 : .3, cols = Math.max(2, Math.round(f.w * (1 - 2 * g0) / 1.25)), N = 21, sh = i === 3 ? .5 : 0;
  cell(f, 0, 1, 0, 1, -.02, dark);
  for (let k = 0; k < N; k++) { const v0 = (k + .3) / N, v1 = (k + .72) / N; for (const [a, c] of [[0, g0 * (.95 - sh * .2)], [1 - g0 * .95, 1]]) { cell(f, a, c, v0, v1, .07, jitter(b, stripe, .06)); face([f(a, v1, 0), f(c, v1, 0), f(c, v1, .07), f(a, v1, .07)], rim, UP); } }
  // Glass narrows towards the foot, as on the photograph.
  const G = (u, v, d) => f(g0 + .03 + .02 * (1 - v) + u * (1 - 2 * g0 - .06 - .04 * (1 - v)), v, d); G.N = f.N; const rows = 14, bot = i === 0 ? 2 : 0;
  for (let r = bot; r < rows; r++) for (let c = 0; c < cols; c++) cell(G, c / cols, (c + 1) / cols, r / rows, (r + 1) / rows, .03, jitter(b, r % 2 ? glass : shade(glass, .72), .16), b.rng() < .1 ? GLOW : 0);
  for (let r = Math.max(1, bot); r <= rows; r++) if (r % 2 === 0) rib(G, 0, 1, r / rows - .006, r / rows + .006, .03, .13, steel);
  for (let c = 0; c <= cols; c++) cell(G, c / cols - .035 / cols, c / cols + .035 / cols, bot / rows, 1, .06, shade(steel, .8));
  if (i === 0) { // entrance at the foot of the north-east side
    for (let c = 0; c < 4; c++) cell(G, c / 4 + .015, (c + 1) / 4 - .015, .002, .115, .05, 0x7f95a0, GLOW); rib(G, -.06, 1.06, .122, .142, 0, 1.7, steel, true);
    const w = f.w * (1 - 2 * g0 - .06), e = (u, y, d) => { const p = f(.5 + u / f.w, 0, d + .16); return [p[0], y, p[2]]; }; rib(G, .02, .98, .15, .2, .03, .15, 0x2d3f4c, true);
    signText(b, (u, y, d) => { const p = f(.5 + u / f.w * (dot(cross(sub(f(1, 0), f(0, 0)), UP), f.N) > 0 ? 1 : -1), .154 + y / 20.6, d + .16); return p; }, '진도타워', 0, 0, .74, { d: .02, hex: 0xd8d9d4, gap: .16 }); void w; void e;
  }
});
// Ledge, observation storey, thin roof with an overhang.
slab(grow(top, 1.11, mid), H1, H1 + .45, 0x5a6067);
sides(grow(top, 1.0, mid), obs, H1 + .45, H2, (f, i) => {
  const n = Math.max(3, Math.round(f.w / 1.5)), solid = i === 3 || i === 4; cell(f, 0, 1, 0, 1, -.02, dark);
  for (let c = 0; c < n; c++) { const strip = solid && c < n / 3; for (const [v0, v1] of [[0, .3], [.3, .8], [.8, 1]]) if (strip) for (let k = 0; k < 2; k++) cell(f, c / n, (c + 1) / n, v0 + (v1 - v0) * (k * .5 + .1), v0 + (v1 - v0) * (k * .5 + .38), .05, stripe); else cell(f, (c + .03) / n, (c + .97) / n, v0 + .01, v1 - .01, .02, jitter(b, v0 === .3 ? 0x8fa5ab : 0x5d7c8a, .1), b.rng() < .4 ? GLOW : 0); }
  for (const v of [.3, .8]) rib(f, 0, 1, v - .01, v + .01, .02, .1, metal);
});
const roof = grow(top, 1.13, mid); slab(roof, H2, H2 + .5, 0x7d8286); sides(roof, roof, H2 + .5, H2 + .9, f => { rib(f, 0, 1, 0, 1, -.35, 0, 0x6c7175); cell({ ...f, N: f.N.map(v => -v), call: 0 } && Object.assign((u, v, d) => f(u, v, -.35 - d), { N: f.N.map(v => -v) }), 0, 1, 0, 1, 0, 0x6c7175); });
{ const P = [[8.5, 4.6], [12.6, 3.6], [13.3, 6.1], [9.2, 7]]; slab(P, H2 + .5, H2 + 2.9, 0x8f9390, false); cap(grow(P, .9), H2 + 2.93, 0x4a7f6c); }

// ---- Porch wedge: concrete roof edge rising from a point on the ground to its tip.
{ const Q = [17.6, 11.6], P = [27.6, 4.4], R = [16.2, .6], tip = F + 15.2, qh = F + 11.6, qb = W(Q[0], F, Q[1]), qt = W(Q[0], qh, Q[1]), pt = W(P[0], tip, P[1]), pb = W(P[0], F, P[1]), rt = W(R[0], tip - .6, R[1]), rb = W(R[0], F, R[1]);
  const out = W(.58, 0, .81), back = W(-.5, 0, .3), N = 8, M = 6;     // out: towards the plaza
  for (let k = 0; k < N; k++) for (let m = 0; m < M; m++) { // the great triangle in cast panels
    const lo = (m0, k0) => mix(mix(qb, pt, k0), mix(qt, pt, k0), m0), q = [lo(m / M, k / N), lo(m / M, (k + 1) / N), lo((m + 1) / M, (k + 1) / N), lo((m + 1) / M, k / N)]; face(k === N - 1 ? [q[0], q[1], q[3]] : q, jitter(b, conc, .05), out);
  }
  const o = v => v.map((c, i) => c - out[i] * .5);                       // inner side of that panel, soffit and walls
  face([o(qb), o(pt), o(qt)], shade(conc, .55), out.map(v => -v)); face([qb, pt, o(pt), o(qb)], shade(conc, .6), DOWN);
  for (let k = 0; k < 9; k++) { const a = k / 9, c = (k + 1) / 9; face([mix(o(qb), rb, 0), mix(rb, rt, a), mix(rb, rt, c), o(qb)].slice(0, 3), jitter(b, 0x5e5850, .08), W(.7, 0, .7)); face([mix(o(qb), rt, a), mix(o(qb), rt, c), o(pt)], jitter(b, 0x5a544d, .06), DOWN); }
  face([qb, qt, rt, rb], shade(conc, .9), back);
  const f = frame(rb, pb, rt, pt, W(.3, 0, -.95)); panels(f, 4, 5, rim, .05, .35); const g = frame(rb, pb, rt, pt, W(-.3, 0, .95)); panels(g, 2, 9, 0x5e5850, .08);
  rib(Object.assign((u, v, d) => mix(pb, pt, v).map((w, i) => w + W(.36, 0, .13)[i] * d + W(-.13, 0, .36)[i] * (u - .5)), { N: W(.94, 0, .34) }), 0, 1, 0, 1, 0, .1, rim, true);
  face([qt, pt, rt], gravel, UP); const e = [qt, pt, rt]; e.forEach((p, i) => addStrut(b, p, e[(i + 1) % 3], .2, rim, 0, 4));
  for (const [x, z, h] of [[24.9, 5.2, 11.6], [20, 8.7, 5.4]]) { const c = W(x, 0, z); addPolyFrustum(b, { cx: c[0], cz: c[2], y0: F, y1: F + h, r0: .42, r1: .42, sides: 12, hex: 0xaaa69c, capTop: false }); }
}

// ---- Metal-clad fin: leans south as it rises, cut to a point at the top.
{ const at = (y, u, w) => { const t = (y - F) / (TIP - F), z = -15.6 + 10.5 * Math.max(0, t) ** .92, k = 1 - .42 * t; return W(3.6 + 1.2 * t + w * 2.6 * k, y, z + u * 3.9 * k); }; // u along the lean, w across
  const ring = [[1, 0], [.25, 1], [-1, .35], [-1, -.35], [.25, -1]], cut = i => TIP - [13.5, 9, 0, 0, 9][i], rows = 22, m = y => at(y, -.1, 0);
  for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; for (let k = 0; k < rows; k++) { const y = (v, e) => 2.8 + (cut(e) - 2.8) * v / rows, P = [at(y(k, i), ...ring[i]), at(y(k, j), ...ring[j]), at(y(k + 1, j), ...ring[j]), at(y(k + 1, i), ...ring[i])], c = mix(P[0], P[2], .5); face(P, jitter(b, metal, .09), sub(c, m(c[1]))); const o = sub(c, m(c[1])), l = Math.hypot(...o), w = o.map(v => v / l * .02); face([P[0], P[1], P[1].map((v, a) => v + (a === 1 ? .09 : 0)), P[0].map((v, a) => v + (a === 1 ? .09 : 0))].map(q => q.map((v, a) => v + w[a])), 0x6f7577, o); } }
  const T = ring.map((q, i) => at(cut(i), ...q)); face([T[0], T[1], T[2], T[3], T[4]], shade(metal, .9), at(TIP, 5, 0).map((v, i) => v - at(TIP, 0, 0)[i] + (i === 1 ? 4 : 0)));
}

// ---- West wing: gravel roof inside a pale rim, concrete panels.
{ const P = [[-12.5, -11.5], [-2, -7], [-1.2, 7], [-8.5, 8]], y = F + 10.4; sides(P, P, .6, y, (f, i) => { panels(f, 5, 7, conc, .06); if (i === 3 || i === 0) for (let k = 0; k < 4; k++) { cell(f, .14 + k * .19, .27 + k * .19, .66, .8, .03, jitter(b, glass, .15)); cell(f, .14 + k * .19, .27 + k * .19, .82, .82 + .09, .03, jitter(b, glass, .15)); } }); cap(P, y - .3, gravel); sides(P, P, y, y + .35, f => rib(f, 0, 1, 0, 1, -.45, .06, rim, true)); const q = grow(P, .93); sides(q, q, y - .3, y + .35, f => cell(Object.assign((u, v, d) => f(u, v, -d), { N: f.N.map(v => -v) }), 0, 1, 0, 1, 0, rim)); }
// ---- Low hall: grey standing-seam walls leaning out over a strip of windows.
{ const P = [[-15.4, 7.4], [-9.4, 2.4], [1.6, 8.2], [-8.2, 15.6]], Q = grow(P, 1.13), y0 = 4.6, y1 = F + 6.4;
  sides(P, P, 0, y0 + 1.5, (f, i) => { panels(f, 5, 1, 0x85857f, .05); if (i !== 1) for (let k = 0; k < 8; k++) cell(f, .1 + k * .1, .185 + k * .1, .74, .95, .03, jitter(b, 0x2f4149, .15)); });
  sides(P, Q, y0 + 1.5, y1, f => { const n = Math.round(f.w / .62); for (let k = 0; k < n; k++) cell(f, k / n, (k + 1) / n, 0, 1, k % 2 ? .05 : 0, jitter(b, 0x767e84, .04)); rib(f, 0, 1, .96, 1.01, 0, .12, steel); });
  const n = 12; for (let k = 0; k < n; k++) face([mix(W(Q[0][0], y1, Q[0][1]), W(Q[3][0], y1, Q[3][1]), k / n), mix(W(Q[0][0], y1, Q[0][1]), W(Q[3][0], y1, Q[3][1]), (k + 1) / n), mix(W(Q[1][0], y1, Q[1][1]), W(Q[2][0], y1, Q[2][1]), (k + 1) / n), mix(W(Q[1][0], y1, Q[1][1]), W(Q[2][0], y1, Q[2][1]), k / n)], k % 2 ? 0xbfc1bf : 0x8a8f91, UP);
}
// ---- Curved viewing deck round the north side, glazed parapet.
{ const N = 22, a0 = -1.75, a1 = 1.45, p = (a, r, y) => W(4 + Math.sin(a) * r, y, -11.6 - Math.cos(a) * r);
  for (let k = 0; k < N; k++) { const a = a0 + (a1 - a0) * k / N, c = a0 + (a1 - a0) * (k + 1) / N, m = (a + c) / 2, o = W(Math.sin(m), 0, -Math.cos(m)), n = o.map(v => -v);
    face([p(a, 11, F - .02), p(c, 11, F - .02), p(c, 14.6, F - .02), p(a, 14.6, F - .02)], jitter(b, deck, .05), UP); face([p(a, 14.6, F - .02), p(c, 14.6, F - .02), p(c, 14.6, F - .7), p(a, 14.6, F - .7)], rim, o); face([p(a, 14.2, F - .7), p(c, 14.2, F - .7), p(c, 14.2, .7), p(a, 14.2, .7)], jitter(b, 0x857e73, .07), o); face([p(a, 14.6, F - .7), p(c, 14.6, F - .7), p(c, 14.2, F - .7), p(a, 14.2, F - .7)], 0x5e5a53, DOWN); face([p(a, 11, F), p(c, 11, F), p(c, 11, .7), p(a, 11, .7)], 0x6f695f, n);
    for (const [d, s] of [[14.5, o], [14.44, n]]) face([p(a, d, F + .1), p(c, d, F + .1), p(c, d, F + 1.12), p(a, d, F + 1.12)], jitter(b, 0x7f9aa2, .06), s); addStrut(b, p(a, 14.47, F + 1.15), p(c, 14.47, F + 1.15), .04, metal, 0, 4); addStrut(b, p(a, 14.47, F - .02), p(a, 14.47, F + 1.15), .035, metal, 0, 4); }
}
await finishModel(b, id, { quantum: .004, fine: .8 });
