// Hamdeok beach, Jocheon-eup, Jeju: the arched footbridge that crosses the dip in
// the lava outcrop to the small islet, with the path that leads to it. Model +X
// follows the bridge, which the satellite view shows 9.5 degrees west of north;
// +Z points to Seoubong (east). The course of the path, the length and width of
// the bridge, the dark deck beside the path and the outline of the lava follow
// that view. Rise, railings, stone work and all heights are estimated. The ground
// follows the public elevation tiles.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(5250), id = 'beach-jeju-hamdeok';
const G = 2, L = 12.6, W = 1.45, E = G + 1.35, RISE = 1.7;       // pivot ground, half span, half width, deck at the abutments, rise
const basalt = 0x4c4c4e, pale = 0x7a7976, plank = 0x877560, timber = 0x7d674f, white = 0xc3c4bf, steel = 0x8a9295, dark = 0x3c4347, sea = 0x3f7480;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
const deck = x => Math.abs(x) <= L ? E + RISE * (1 - (x / L) ** 2) : E, rib = x => G - .5 + (E + RISE - .55 - G + .5) * (1 - (x / L) ** 2);
// Height over the pivot in centimetres, 6 m grid from x -60, z -24.
const DEM = `11 12 14 11 -7 -34 -51 -52 -46 -21 16 56 78 87 87 72 47 32 24
14 14 14 6 -17 -53 -72 -77 -73 -47 -11 24 43 48 56 61 60 54 47
14 14 14 2 -23 -60 -79 -86 -82 -60 -25 6 28 36 48 64 81 87 85
14 14 14 3 -21 -56 -73 -81 -76 -56 -19 12 37 53 62 78 99 112 109
14 14 14 5 -12 -36 -55 -64 -57 -35 0 29 56 81 94 100 106 114 114
-9 -12 -10 -11 -12 -13 -18 -24 -16 4 35 56 78 99 112 111 112 114 114
-19 -30 -37 -45 -52 -53 -54 -52 -38 -10 32 73 99 106 114 114 114 114 98
-22 -31 -39 -46 -54 -61 -69 -76 -83 -91 -96 -71 -45 -19 9 38 66 95 70
-24 -32 -40 -47 -55 -62 -70 -77 -85 -92 -96 -96 -96 -102 -106 -106 -105 -77 -67`.split(/\s+/).map(Number);
const ground = (x, z) => { const p = Math.max(0, Math.min(17.999, x / 6 + 10)), q = Math.max(0, Math.min(7.999, z / 6 + 4)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (a, c) => DEM[c * 19 + a] / 100; return G + (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
// Rounded lava boulders: three uneven rings and a cap.
function rock(x, z, r, h, y = G - .5, hex = basalt) { const n = 7, a0 = b.rng() * 6, k = Array.from({ length: n }, () => .78 + b.rng() * .42), sx = (b.rng() - .5) * r * .3, sz = (b.rng() - .5) * r * .3;
  const P = (i, t) => { const a = a0 + i / n * 6.2832, q = r * k[i % n] * [1.12, .95, .55][t]; return [x + q * Math.cos(a) + sx * t, y + (h - y) * [0, .62 + .16 * Math.sin(i * 2 + x), .95][t], z + q * Math.sin(a) + sz * t]; };
  for (let t = 0; t < 2; t++) for (let i = 0; i < n; i++) addQuad(b, P(i + 1, t), P(i, t), P(i, t + 1), P(i + 1, t + 1), jitter(b, t ? hex : shadeHex, .2)); for (let i = 0; i < n; i++) addTri(b, P(i + 1, 2), P(i, 2), [x + sx * 2, h, z + sz * 2], jitter(b, 0x5c5b59, .14)); }
const shadeHex = 0x39393b;

// Deck boards across the bridge, side stringers and two white arch ribs.
const N = 52; for (let i = 0; i < N; i++) { const a = -L + i * 2 * L / N, e = a + 2 * L / N, y0 = deck(a), y1 = deck(e); addQuad(b, [a + .012, y0, W], [e - .012, y1, W], [e - .012, y1, -W], [a + .012, y0, -W], jitter(b, plank, .13)); }
const M = 16; for (let i = 0; i < M; i++) { const a = -L + i * 2 * L / M, e = a + 2 * L / M, A = deck(a), B = deck(e);
  addQuad(b, [a, A - .03, W], [a, A - .03, -W], [e, B - .03, -W], [e, B - .03, W], 0x3a342d); addQuad(b, [a, A - .24, -W], [e, B - .24, -W], [e, B - .24, W], [a, A - .24, W], 0x4e463c);
  for (const s of BOTH) { const z = s * (W + .04), q = [[a, A - .3, z], [e, B - .3, z], [e, B + .03, z], [a, A + .03, z]]; addQuad(b, ...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), white); const w = s * (W - .1), v = [[a, A - .3, w], [e, B - .3, w], [e, B, w], [a, A, w]]; addQuad(b, ...(s < 0 ? v : [v[1], v[0], v[3], v[2]]), shade(white, .7)); addQuad(b, [a, A - .3, Math.min(z, w)], [e, B - .3, Math.min(z, w)], [e, B - .3, Math.max(z, w)], [a, A - .3, Math.max(z, w)], shade(white, .6)); addQuad(b, [a, A + .03, Math.max(z, w)], [e, B + .03, Math.max(z, w)], [e, B + .03, Math.min(z, w)], [a, A + .03, Math.min(z, w)], white); }
  for (const s of BOTH) { const c = s * 1.12, h = .26, y0 = rib(a), y1 = rib(e); for (const [d, o] of [[.12, 1], [-.12, -1]]) { const q = [[a, y0 - h, c + d], [e, y1 - h, c + d], [e, y1 + h, c + d], [a, y0 + h, c + d]]; addQuad(b, ...(o > 0 ? q : [q[1], q[0], q[3], q[2]]), white); } addQuad(b, [a, y0 + h, c + .12], [e, y1 + h, c + .12], [e, y1 + h, c - .12], [a, y0 + h, c - .12], shade(white, 1.04)); addQuad(b, [a, y0 - h, c - .12], [e, y1 - h, c - .12], [e, y1 - h, c + .12], [a, y0 - h, c + .12], shade(white, .55));
    if (i && deck(a) - rib(a) > .75) slab(a - .06, a + .06, y0 + .2, A - .24, c - .07, c + .07, white); }
  if (i % 2) addStrut(b, [a, rib(a), -1.1], [a, rib(a), 1.1], .06, shade(white, .85)); }

// Railing: posts, slender balusters, wire and a timber hand rail. Deck height comes from y(t).
function railing(p, q, y, n, balusters = 0) { const at = (t, h) => { const x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; return [x, y(x, z) + h, z]; };
  for (let i = 0; i <= n; i++) { const [x, h, z] = at(i / n, 0); addBox(b, x - .045, x + .045, h - .1, h + 1.12, z - .045, z + .045, white); if (i < n) { addStrut(b, at(i / n, 1.14), at((i + 1) / n, 1.14), .055, timber); addStrut(b, at(i / n, .2), at((i + 1) / n, .2), .022, white); addStrut(b, at(i / n, .96), at((i + 1) / n, .96), .022, white); for (let k = 1; k <= balusters; k++) { const t = (i + k / (balusters + 1)) / n, u = at(t, .2), v = at(t, .96); addBox(b, u[0] - .012, u[0] + .012, u[1], v[1], u[2] - .012, u[2] + .012, white); } } } }
for (const s of BOTH) railing([-L, s * (W - .02)], [L, s * (W - .02)], deck, 13, 3);

// Abutments of coursed basalt that stand in the rock.
for (const s of BOTH) { const x0 = Math.min(s * 12.2, s * 15.2), x1 = Math.max(s * 12.2, s * 15.2); slab(x0, x1, 0, E - .28, -2, 2, 0x343537); slab(x0 - .12, x1 + .12, E - .28, E - .03, -2.12, 2.12, pale);
  for (const [f, u] of [[wallFrame('front', 2), 1], [wallFrame('back', 2), -1]]) for (let j = 0; j < 7; j++) { const a = u > 0 ? x0 : -x1; for (let i = 0; i < 5; i++) { const w = 3 / 5; panel(b, f, a + i * w + .015, a + (i + 1) * w - .015, .1 + j * .44, .1 + j * .44 + .415, .03, jitter(b, 0x5a5a5b, .18)); } }
  const f = wallFrame(s > 0 ? 'left' : 'right', -12.2); for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) panel(b, f, -2 + i * .667 + .015, -2 + (i + 1) * .667 - .015, .1 + j * .44, .1 + j * .44 + .415, .03, jitter(b, 0x5a5a5b, .18)); }

// Path of pale basalt slabs over the rock: down from each abutment, then along the ground.
const SOUTH = [[-15.2, 0], [-18, -.1], [-24, -.9], [-31, -2.2], [-38.2, -3.1], [-46, -3.4], [-56, -3.6]], NORTH = [[15.2, 0], [18, -1], [22, -2.3], [32.3, -3], [36, -1], [40.5, 2.4], [45, 6.8]];
function path(P, half, from, to) {
  const len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const at = d => { let i = 1; while (i < P.length - 1 && len[i] < d) i++; const t = (d - len[i - 1]) / (len[i] - len[i - 1]); return P[i - 1].map((v, k) => v + (P[i][k] - v) * t); };
  const T = len.at(-1), n = Math.round(T / 1.15), ring = i => { const d = T * i / n, p = at(d), a = at(Math.max(0, d - 1.5)), c = at(Math.min(T, d + 1.5)), l = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / l, nz = (c[0] - a[0]) / l, w = half(d), g = Math.max(...[-1, 0, 1].map(k => ground(p[0] + nx * w * k, p[1] + nz * w * k))) + .16, y = Math.max(g, from + (g - from) * Math.min(1, d / to)); return { p, nx, nz, w, y: d === 0 ? from : y }; };
  const Q = (r, k, y) => [r.p[0] + r.nx * r.w * k, y, r.p[1] + r.nz * r.w * k];
  for (let i = 0; i < n; i++) { const A = ring(i), B = ring(i + 1); for (let k = -1; k < 1; k++) { const o = (i % 2 ? .18 : -.18), k0 = k < 0 ? -1 : o, k1 = k < 0 ? o : 1; addQuad(b, Q(A, k1, A.y), Q(B, k1, B.y), Q(B, k0, B.y), Q(A, k0, A.y), jitter(b, paveHex, .1)); }
    addQuad(b, Q(A, 1, A.y - .95), Q(B, 1, B.y - .95), Q(B, 1, B.y), Q(A, 1, A.y), jitter(b, 0x55555a, .16)); addQuad(b, Q(B, -1, B.y - .95), Q(A, -1, A.y - .95), Q(A, -1, A.y), Q(B, -1, B.y), jitter(b, 0x55555a, .16)); }
  return ring;
}
const paveHex = 0x86847f;
path(SOUTH, d => d < 3 ? 1.75 : d < 16 ? 1.75 + Math.sin((d - 3) / 13 * Math.PI) * 1.1 : 1.6, E, 13); path(NORTH, d => d > 18 ? 1.05 : 1.5, E, 5);
// Low basalt kerb stones along the raised part.
for (const s of BOTH) for (let i = 0; i < 9; i++) { const x = -15.6 - i * 1.25, z = -.02 * (x + 15) ** 2 * .35 + s * (2 + Math.sin(i / 9 * Math.PI) * .95), y = ground(x, z); rock(x, z, .62 + b.rng() * .2, Math.max(y + .5, E - i * .16 - .1), y - .4); }

// Dark timber deck east of the path, with two pale chairs that face the walkers.
{ const x0 = -45.2, x1 = -32.8, z0 = -.9, z1 = 4.2, y = Math.max(ground(x0, z0), ground(x1, z0), ground(-39, z0), ground(x1, z1)) + .4; slab(x0, x1, y - .3, y - .05, z0, z1, 0x3a332c); const n = 34; for (let i = 0; i < n; i++) { const q = x0 + i * (x1 - x0) / n; addQuad(b, [q + .015, y, z1], [q + (x1 - x0) / n - .015, y, z1], [q + (x1 - x0) / n - .015, y, z0], [q + .015, y, z0], jitter(b, 0x5b4e42, .13)); }
  for (const x of [x0 + .2, -41, -37, x1 - .2]) for (const z of [z0 + .2, z1 - .2]) slab(x - .1, x + .1, 0, y - .2, z - .1, z + .1, 0x3a332c);
  slab(-40.4, -37.6, y - .3, y - .15, z0 - .4, z0 + .02, 0x5b4e42);
  for (const c of [-39.55, -38.45]) { const hex = 0xb39d78, z = 2.5; for (const u of [-.42, .42]) { slab(c + u - .035, c + u + .035, y, y + 1.75, z + .24, z + .31, hex); slab(c + u - .035, c + u + .035, y, y + .8, z - .3, z - .23, hex); } slab(c - .48, c + .48, y + .78, y + .86, z - .34, z + .32, hex); slab(c - .46, c + .46, y + .78 - .2, y + .78, z - .34, z - .3, shade(hex, .9)); for (const h of [1.28, 1.52]) slab(c - .46, c + .46, y + h, y + h + .16, z + .2, z + .25, jitter(b, hex, .06)); slab(c - .44, c + .44, y + .14, y + .3, z - .32, z - .28, shade(hex, .92)); }
  const y0 = y;
  slab(-35.4, -33.4, y, y + .82, 2.9, 3.5, 0x5a5a5b); addQuad(b, [-35.5, y + .82, 3.6], [-33.3, y + .82, 3.6], [-33.3, y + 1.12, 2.8], [-35.5, y + 1.12, 2.8], 0xb6b4a9); addQuad(b, [-33.3, y + .8, 2.79], [-35.5, y + .8, 2.79], [-35.5, y + 1.12, 2.79], [-33.3, y + 1.12, 2.79], 0x77766f); for (const s of BOTH) { const x = -34.4 + s * 1.1, q = [[x, y + .82, 3.6], [x, y + .82, 2.8], [x, y + 1.12, 2.8]]; addTri(b, ...(s > 0 ? q : [q[1], q[0], q[2]]), 0x77766f); }
  signText(b, (u, v, d) => [-34.4 + u, y0 + .85 + v * .3 + d, 3.52 - v * .72], '서우봉', 0, .28, .42, { d: .012, hex: sea }); }

// Lamps on the bridge ends and low lights along the deck edge.
for (const x of [-L - 1.2, L + 1.2]) for (const s of BOTH) { const z = s * 1.95; addPolyFrustum(b, { cx: x, cz: z, y0: E - .1, y1: E + 3.1, r0: .08, r1: .05, sides: 8, hex: dark }); addPolyFrustum(b, { cx: x, cz: z, y0: E + 3.1, y1: E + 3.42, r0: .11, r1: .15, sides: 8, hex: 0xe9dcb4, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: E + 3.42, y1: E + 3.54, r0: .25, r1: .08, sides: 8, hex: dark }); }
for (let x = -10; x <= 10; x += 4) for (const s of BOTH) panel(b, wallFrame(s > 0 ? 'back' : 'front', -(W - .12)), s > 0 ? -x - .14 : x - .14, s > 0 ? -x + .14 : x + .14, deck(x) + .06, deck(x) + .14, .02, 0xe9dcb4, GLOW);

// Name stone at the landing, cut on both faces, and the winter notice.
{ const x = -50.4, z = 1.2, g = ground(-50.4, 1.2), y = g + .55; slab(x - 2.9, x + 2.9, g - .5, y, z - .7, z + .7, 0x5b5b5c); slab(x - 3, x + 3, y, y + .1, z - .8, z + .8, pale);
  const top = u => y + 1.72 + .16 * Math.sin(u * 1.4 + 1) - .035 * u * u, n = 10, h = 2.7 * 2 / n; for (const [f, s] of [[wallFrame('front', z + .3), 1], [wallFrame('back', -z + .3), -1]]) { for (let i = 0; i < n; i++) { const a = -2.7 + i * h, e = a + h, c = s * x; addQuad(b, f(c + a, y + .1, 0), f(c + e, y + .1, 0), f(c + e, top(s * e), 0), f(c + a, top(s * a), 0), jitter(b, 0x57575a, .08)); if (s > 0) addQuad(b, f(c + a, top(a), 0), f(c + e, top(e), 0), f(c + e, top(e), -.6), f(c + a, top(a), -.6), jitter(b, 0x6b6a68, .1)); } signText(b, f, '함덕해수욕장', s * x, y + .55, .74, { d: .03, hex: 0xd9d4c4, gap: .16 }); }
  for (const s of BOTH) { const f = wallFrame(s > 0 ? 'right' : 'left', 2.7, x, z); panel(b, f, -.3, .3, y + .1, top(s * 2.7), 0, 0x4e4e51); } }
{ const x = -45.6, z = -6.4, G = ground(-45.6, -6.4); for (const u of [-.7, .7]) slab(x + u - .04, x + u + .04, G, G + 3, z - .04, z + .04, steel); slab(x - .85, x + .85, G + 1.95, G + 3, z - .03, z + .03, 0xb7b6ac); for (const f of [wallFrame('front', z + .03), wallFrame('back', -z + .03)]) { const c = f(1, 0)[0] > 0 ? x : -x; panel(b, f, c - .82, c + .82, G + 2.62, G + 2.96, .012, 0x984436); signText(b, f, '너울 주의', c, G + 2.69, .2, { d: .025, hex: 0xe4e0d4 }); signText(b, f, '수영금지', c, G + 2.17, .28, { d: .025, hex: 0x31383c }); } }
{ const x = -14.4, z = 2.45; slab(x - .04, x + .04, G - .6, E + 1.8, z - .04, z + .04, steel); slab(x - .4, x + .4, E + .85, E + 1.75, z + .04, z + .1, 0xa4513c); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, c = (i + 1) / 10 * 6.2832; addStrut(b, [x + .28 * Math.cos(a), E + 1.3 + .28 * Math.sin(a), z + .17], [x + .28 * Math.cos(c), E + 1.3 + .28 * Math.sin(c), z + .17], .055, i % 5 ? 0xb2553d : 0xcfccc2); } }

// Lava outcrop: a rough sheet that follows the ground inside the outline of the rock.
const OUT = [[42.8, -34.9], [37.2, -31.9], [21.9, -33.2], [8.3, -31.6], [9.5, -17.2], [5.2, -2.5], [-5.3, -1.6], [-9, -10], [-20.8, -9.4], [-35.2, -15.7], [-41.4, -24.5], [-54.4, -24.1], [-66.3, -14.4], [-76.8, -5.9], [-78.1, 9.4], [-61.1, 16.1], [-47.1, 24.9], [-39.3, 31.9], [-27.1, 28.3], [-16.4, 26.2], [-8.8, 19.7], [4.1, 11.5], [14, 14.5], [22.9, 22.4], [34, 17.8], [44.7, 15.8], [50.4, 5.1], [54.6, -20]];
const inside = (x, z) => { let c = false; for (let i = 0, j = OUT.length - 1; i < OUT.length; j = i++) { const [a, d] = OUT[i], [e, f] = OUT[j]; if ((d > z) !== (f > z) && x < (e - a) * (z - d) / (f - d) + a) c = !c; } return c; };
{ const S = 3.2, hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return v - Math.floor(v); }, keep = (i, j) => { const x = -57 + (i + .5) * S, z = -25 + (j + .5) * S; return x < 50 && x > -57 && z < 25 && inside(x, z); };
  const V = (i, j) => { const x = -57 + i * S, z = -25 + j * S, n = [[0, 0], [-1, 0], [0, -1], [-1, -1]].filter(([p, q]) => keep(i + p, j + q)).length, onPath = [SOUTH, NORTH].some(P => P.some((p, k) => { if (!k) return false; const a = P[k - 1], l2 = (p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2, t = Math.max(0, Math.min(1, ((x - a[0]) * (p[0] - a[0]) + (z - a[1]) * (p[1] - a[1])) / l2)); return Math.hypot(x - a[0] - (p[0] - a[0]) * t, z - a[1] - (p[1] - a[1]) * t) < 3.4; })), g = Math.max(ground(x, z), G - .8); return [x + (hash(i, j) - .5) * 1.5, n < 4 ? ground(x, z) - .35 : g + (onPath ? .03 : .06 + hash(j, i + 7) ** 2 * .5), z + (hash(j, i) - .5) * 1.5]; };
  for (let i = 0; i < 34; i++) for (let j = 0; j < 16; j++) if (keep(i, j)) { const p = V(i, j + 1), q = V(i + 1, j + 1), r = V(i + 1, j), t = V(i, j), sea = (p[1] + r[1]) / 2 < G - .45, hex = sea ? 0x3a3b3c : i < 16 && hash(i, j + 3) > .72 ? 0x5e5848 : 0x47474a; if (hash(i + 2, j) > .5) { addTri(b, p, q, r, jitter(b, hex, .18)); addTri(b, p, r, t, jitter(b, hex, .18)); } else { addTri(b, p, q, t, jitter(b, hex, .18)); addTri(b, q, r, t, jitter(b, hex, .18)); } } }
// Boulders: a row on the sea side of the deck, heaps at the abutments, loose blocks.
for (const [x, z, r, h] of [[-46.6, 6.2, 1.1, 1.1], [-44.4, 6.6, 1, .8], [-42.3, 6.3, 1.2, .9], [-40, 6.7, 1, .8], [-37.8, 6.3, 1.2, 1.4], [-35.6, 6.6, 1.1, 1.2], [-33.5, 6.2, 1.2, .9], [-31.2, 6.6, 1.1, 1.3], [13.6, 3.6, 2, 1.3], [13.8, -3.7, 1.9, 1.2], [10.6, 3.2, 1.4, .8], [10.4, -3.4, 1.5, .7], [-13.4, 3.7, 1.8, 1.4], [-13.8, -3.8, 1.9, 1.3], [-10.6, 3.3, 1.5, .9], [-10.2, -3.6, 1.6, .7], [5.6, 2.4, 1.1, .5], [-4.6, 2.2, 1.2, .6], [1.2, 3.4, 1.3, .7], [-1.6, 5.8, 1.6, .9], [20.4, 3.6, 1.5, 1], [25.6, 4.8, 1.9, 1.2], [29.4, -7.4, 1.6, 1.1], [35.6, 4.6, 1.7, 1.2], [39.4, -4.4, 1.8, 1.2], [46.4, 9.4, 1.4, 1.2], [47.4, 4.6, 1.5, 1.1], [43.6, 10.2, 1.2, .8], [-20.6, 6.6, 1.5, 1], [-26.2, 9.4, 1.8, 1.1], [-27.4, -7.6, 1.3, .8], [-34.8, -9.2, 1.4, .9]]) rock(x, z, r, Math.max(ground(x, z), G - .8) + h, ground(x, z) - .5);
for (const [x, z] of [[22.6, 1], [31.4, 1.4], [34.6, -6.2]]) { let y = ground(x, z) - .1; for (let k = 0; k < 4; k++) { const r = .46 - k * .1, h = .3 - k * .035; rock(x + (b.rng() - .5) * .08, z, r, y + h + .06, y); y += h; } }   // stacked stones
if (process.env.TERRAIN) for (let x = -60; x < 48; x += 4) for (let z = -24; z < 24; z += 4) addQuad(b, [x, ground(x, z + 4), z + 4], [x + 4, ground(x + 4, z + 4), z + 4], [x + 4, ground(x + 4, z), z], [x, ground(x, z), z], ground(x + 2, z + 2) < G - .75 ? 0x4b8d92 : 0xb5a88e);

await finishModel(b, id, { quantum: .002, fine: .8 });
