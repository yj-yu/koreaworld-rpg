// Ttangkkeut (Land's End) Observatory on Sajabong, Haenam: 39.5 m, one basement
// and nine storeys, built in the shape of a torch. Plan read by eye from aerial
// pictures: a ship shaped deck with its bow to the north-west and a round stern to
// the south, a broad stair between two planted pits, a round glass shaft, a wide
// white collar with a green roof, a domed glass flame and a crescent wing on the
// east. Deck height, storeys, materials and the flame profile are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

// G: ground at the tower foot, A: south apron, D: upper deck, H: collar.
const b = startModel(395, [.6, .5, .34]), id = 'haenam-ttangkkeut-observatory', G = 3, A = G + 3.3, D = G + 7.2, H = G + 32.4, TOP = G + 41.7;
const PALE = 0xbdbab0, SAND = 0xaa9d88, STONE = 0x8f887c, GLASS = 0x46626f, TEAL = 0x5d8878, STEEL = 0x858c90;
const mix = (a, c, t) => a + (c - a) * t, TAU = Math.PI * 2;
// Curved wall frame: u in metres along the arc from angle a0 (0 = front, + = right), R may follow height.
const arc = (cx, cz, R, a0 = 0) => { const r = typeof R === 'function' ? R : () => R, k = typeof R === 'function' ? R(0) : R; return (u, y, d = 0) => { const a = a0 + u / k, q = r(y) + d; return [cx + Math.sin(a) * q, y, cz + Math.cos(a) * q]; }; };
// Turned surface through profile points [radius, height, colour, bucket].
function lathe(cx, cz, prof, n, pick) { for (let j = 1; j < prof.length; j++) { const [r0, y0] = prof[j - 1], [r1, y1, hex, k = 0] = prof[j]; for (let i = 0; i < n; i++) { const p = (r, y, m) => [cx + Math.sin(m / n * TAU) * r, y, cz + Math.cos(m / n * TAU) * r], h = pick ? pick(j, i, hex) : hex; if (h == null) continue; if (r1 < .01) addTri(b, p(r0, y0, i), p(r0, y0, i + 1), p(0, y1, 0), h, k); else if (r0 < .01) addTri(b, p(0, y0, 0), p(r1, y1, i + 1), p(r1, y1, i), h, k); else addQuad(b, p(r0, y0, i), p(r0, y0, i + 1), p(r1, y1, i + 1), p(r1, y1, i), h, k); } } }
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; return Object.assign((u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[1] + uz * u + ux * d], { l }); };
const r = P => [...P].reverse(), scale = (P, c, k) => P.map(p => [mix(c[0], p[0], k), mix(c[1], p[1], k)]);
// Outlines run clockwise on a north-up map; edge() wants the outside on its right, so walls walk them backwards.
const walls = (P, y0, y1, hex, w = 1.7, rows = 1) => { const Q = r(P); Q.forEach((p, i) => { const f = edge(p, Q[(i + 1) % Q.length]), n = Math.max(1, Math.round(f.l / w)); for (let j = 0; j < rows; j++) for (let k = 0; k < n; k++) panel(b, f, k * f.l / n, (k + 1) * f.l / n, mix(y0, y1, j / rows), mix(y0, y1, (j + 1) / rows), 0, jitter(b, hex, .08)); }); };
const top = (P, c, y, hex) => { const Q = r(P); Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length]; addTri(b, [c[0], y, c[1]], [p[0], y, p[1]], [q[0], y, q[1]], jitter(b, hex, .025)); }); };
const coping = (P, y, h = .95, skip = []) => { const Q = r(P); Q.forEach((p, i) => { if (skip.includes((2 * Q.length - 2 - i) % Q.length)) return; const f = edge(p, Q[(i + 1) % Q.length]); bar(b, f, 0, f.l, y - .35, y + h, -.32, .08, PALE); panel(b, (u, v, d) => f(f.l - u, v, d), 0, f.l, y, y + h, -.32, shade(PALE, .88)); }); };

// South apron: round stern with three curved white steps, two planted pits.
const LOW = r([[-9.8, 16], [-11.6, 20], [-11.9, 24], [-10.6, 28.6], [-7, 32.4], [-1.4, 34.4], [4.1, 34.3], [9.5, 32], [14.4, 27.6], [17.6, 21.5], [17, 16.5], [13.4, 13]]), LC = [2.6, 22];
[[1, -1.1, PALE], [.955, -.55, SAND], [.91, 0, PALE]].forEach(([k, dy, h]) => { const P = scale(LOW, LC, k); walls(P, k === 1 ? G - .5 : A + dy - .55, A + dy, shade(PALE, .92), 3); top(P, LC, A + dy, h === PALE ? shade(PALE, .97) : h); });
for (const [cx, cz, rx, rz, a] of [[-6.6, 22.6, 2.6, 4, -.15], [10.2, 24.2, 2.4, 4.6, .7]]) { const P = Array.from({ length: 12 }, (_, i) => { const t = i / 12 * TAU, x = Math.sin(t) * rx, z = -Math.cos(t) * rz; return [cx - x * Math.cos(a) * -1 + z * Math.sin(a) * -1, cz + x * Math.sin(a) + z * Math.cos(a)]; }); walls(P, A - .2, A + .5, PALE, 3); top(P, [cx, cz], A + .5, PALE); top(scale(P, [cx, cz], .86), [cx, cz], A + .52, 0x5b5f43); for (let i = 0; i < 6; i++) { const x = cx + (b.rng() - .5) * rx * 1.1, z = cz + (b.rng() - .5) * rz * .9, q = .5 + b.rng() * .4; addPolyFrustum(b, { cx: x, cz: z, y0: A + .45, y1: A + .45 + q, r0: q, r1: q * .5, sides: 6, hex: jitter(b, 0x46553a, .15) }); } }

// Upper deck: pointed bow, straight west side, parapet, paving joints.
const UP = [[-6.8, -7.6], [-5.6, -4.6], [-3.6, -3.4], [3.6, -4], [9, -1.2], [11.6, 5.2], [13.2, 10], [12.6, 14.4], [8.6, 18.6], [5, 21.6], [-1, 21.6], [-4.6, 19.8], [-9.6, 17], [-8.7, 8.8], [-7.7, .8]], UC = [1.2, 9];
walls(UP, G - 3, D - .2, STONE, 2, 5); top(UP, UC, D, SAND); coping(UP, D, .95, [2, 3, 9]);
{ // Entrance to the ground floor under the deck on both sides of the stair, and the name.
  const f = edge([-4.6, 19.8], [-1, 21.6]), g = edge([5, 21.6], [8.6, 18.6]); for (const h of [f, g]) { curtainWall(b, h, .5, h.l - .4, A, A + 2.9, { cols: 3, rows: 1, glass: GLASS, frame: STEEL, lit: .6, d: .03, depth: .07 }); bar(b, h, .2, h.l - .1, A + 3, A + 3.25, 0, .9, PALE); }
  const e = edge([-1.7, 22.1], [5.7, 22.1]), n = 22, t = .36, c = 3.7; for (let i = 0; i < n; i++) bar(b, e, c - 2.9, c + 2.9, A - .1, D - (i + 1) * (D - A) / (n + 1), i * t - .5, (i + 1) * t - .5, shade(SAND, i % 2 ? 1.04 : .94)); for (const s of BOTH) { const x = c + s * 3.05, z = i => i * t - .5, v = [e(x, A - .1, z(0)), e(x, A - .1, z(n)), e(x, A + .9, z(n)), e(x, D + .9, z(0))], w = [e(x + s * .3, A - .1, z(0)), e(x + s * .3, A - .1, z(n)), e(x + s * .3, A + .9, z(n)), e(x + s * .3, D + .9, z(0))]; addQuad(b, ...(s > 0 ? r(v) : v), PALE); addQuad(b, ...(s > 0 ? w : r(w)), PALE); addQuad(b, ...(s > 0 ? [v[3], v[2], w[2], w[3]] : [w[3], w[2], v[2], v[3]]), shade(PALE, 1.06)); addQuad(b, ...(s > 0 ? [v[1], w[1], w[2], v[2]] : [w[1], v[1], v[2], w[2]]), PALE); } }
// Round terrace step at the tower foot, and the curved skylight wall on the deck.
{ const R = 6.2, c = [.6, 3.4], n = 20, p = (a, q, y) => [c[0] + Math.sin(a) * q, y, c[1] + Math.cos(a) * q]; for (let i = 0; i < n; i++) { const a = -2 + i * 4 / n, e = a + 4 / n; addQuad(b, p(a, R, D), p(e, R, D), p(e, R, D + .16), p(a, R, D + .16), 0x6b665d); addTri(b, [c[0], D + .16, c[1] - 3], p(a, R, D + .16), p(e, R, D + .16), shade(SAND, 1.06)); }
  const f = arc(1.9, 20, 7, Math.PI - .5); for (let i = 0; i < 6; i++) { const u = i * 7 / 6; bar(b, f, u, u + 7 / 6, D, D + 1.5, -.25, 0, STONE); panel(b, (x, y, d) => f(7 - x, y, d), 7 - u - 7 / 6, 7 - u, D, D + 1.5, -.25, shade(STONE, .9)); } const n2 = 12, q = i => { const t = i / n2 * TAU; return [1.9 + Math.sin(t) * 2.9, D + .75, 15 + Math.cos(t) * 1.35]; }; for (let i = 0; i < n2; i++) { const [v, w] = [q(i), q(i + 1)]; addTri(b, [1.9, D + 1.25, 15], v, w, 0x9fb1b2); addQuad(b, [v[0], D, v[2]], [w[0], D, w[2]], w, v, PALE); } }

// Crescent wing on the east side, green roof with a white rim, glazed outer wall.
{ const O = [[9.8, -8], [12.6, -6.6], [15.2, -3.6], [16.5, .6], [16.7, 4], [16, 7.2]], I = [[8, -5], [9.4, -3], [10.6, -.6], [11.2, 1.8], [11.3, 4.4], [11, 7.2]], y = D + 3.6, P = [...O, ...r(I)], q = O.length;
  for (let i = 1; i < q; i++) { addQuad(b, [O[i - 1][0], y, O[i - 1][1]], [I[i - 1][0], y, I[i - 1][1]], [I[i][0], y, I[i][1]], [O[i][0], y, O[i][1]], jitter(b, TEAL, .05)); } coping(P, y, .5); walls(P, G - 2, D - .5, STONE, 2.4, 3);
  r(P).forEach((p, i, Q) => { const f = edge(p, Q[(i + 1) % Q.length]); panel(b, f, 0, f.l, D - .5, D, 0, PALE); curtainWall(b, f, 0, f.l, D, y - .35, { cols: Math.max(1, Math.round(f.l / 1.7)), rows: 1, glass: GLASS, frame: PALE, lit: .4, depth: .08 }); }); }

// Shaft: glass to the west and south, ribbed pale panels to the east and north.
const R = 4.6, N = 24, F0 = D, fl = 7, dy = (H - 3.4 - F0) / fl;
{ const f0 = arc(0, 0, R, 0), w = R * TAU / N; walls(Array.from({ length: 16 }, (_, i) => [Math.sin(-i / 16 * TAU) * (R + .9), Math.cos(i / 16 * TAU) * (R + .9)]).reverse(), G - 1, D - .1, STONE, 3, 2);
  for (let i = 0; i < N; i++) { const glass = i > 11 && i < 24 || i < 3, u = i * w; for (let k = 0; k < fl; k++) { const y = F0 + k * dy; if (glass) for (const [lo, hi] of [[y + .55, y + dy]]) { const on = b.rng() < .28; panel(b, f0, u, u + w, lo, hi, 0, on ? shade(0x7fa0a8, .85 + b.rng() * .35) : jitter(b, GLASS, .16), on ? GLOW : 0); } else panel(b, f0, u, u + w, y + .55, y + dy, 0, jitter(b, PALE, .05)); panel(b, f0, u, u + w, y, y + .55, .05, shade(glass ? 0x8e989a : STONE, 1.05)); } bar(b, f0, u - (glass ? .06 : .16), u + (glass ? .06 : .16), F0, H - 3.4, 0, glass ? .16 : .32, glass ? 0xaab0af : shade(PALE, .93)); }
  const f = arc(0, 0, R); bar(b, f, -2.1, 2.1, D + .16, D + 3.1, 0, 1.9, PALE); panel(b, f, -1.6, 1.6, D + .2, D + 2.35, 1.92, 0x7fa0a8, GLOW); for (const u of [-1.6, -.05, 1.5]) bar(b, f, u, u + .1, D + .16, D + 2.4, 1.9, 1.98, STEEL); signText(b, f, '땅끝전망대', 0, D + 2.48, .52, { d: 1.96, hex: 0x3a4a4f, gap: .2, w: .12 });
  // 115 wish panels round the tower foot, five rows.
  let left = 115; for (let k = 0; left; k++) for (let j = 0; j < 5 && left; j++, left--) { const s = k % 2 ? 1 : -1, u = s * (2.6 + Math.floor(k / 2) * .52); panel(b, f, u - .2, u + .2, D + .5 + j * .46, D + .9 + j * .46, .36, jitter(b, [0x8d6b3f, 0x6e7b78, 0xa79776][(j + k) % 3], .15)); } }
// Torch head: flared cup of glass, white collar, green roof, ribbed glass flame.
{ const y = H - 3.4, n = N, cup = [[R + .1, y], [R + .5, y + .5, PALE], [6.3, y + 2.9, GLASS], [6.9, y + 3.4, PALE], [7.7, y + 3.5, PALE], [7.8, y + 4.4, shade(PALE, 1.1)], [6, y + 4.55, shade(PALE, 1.12)], [5.8, y + 4.3, PALE], [4.7, y + 5.3, TEAL]];
  lathe(0, 0, cup, n, (j, i, h) => j === 2 ? jitter(b, h, .16) : h === TEAL ? shade(h, i % 2 ? 1.03 : .95) : h);
  for (let i = 0; i < n; i += 1) { const a = i / n * TAU, s = Math.sin(a), c = Math.cos(a); addStrut(b, [s * (R + .55), y + .4, c * (R + .55)], [s * 6.4, y + 2.95, c * 6.4], .07, PALE); if (!(i % 2)) { addStrut(b, [s * 7.6, y + 4.4, c * 7.6], [s * 7.6, y + 5.4, c * 7.6], .03, STEEL); } }
  for (let i = 0; i < n; i++) { const p = k => [Math.sin(k / n * TAU) * 7.6, y + 5.4, Math.cos(k / n * TAU) * 7.6]; addStrut(b, p(i), p(i + 1), .04, STEEL); }
  const y0 = y + 5.2, m = 16, prof = [[4.7, 0], [4.9, 1.7], [4.6, 3.4], [3.6, 5], [2, 6.2], [.7, 6.9]], hh = TOP - .9 - y0, q = (k, i, d = 0) => [Math.sin(i / m * TAU) * (prof[k][0] + d), y0 + prof[k][1] / 6.9 * hh, Math.cos(i / m * TAU) * (prof[k][0] + d)];
  for (let k = 1; k < prof.length; k++) for (let i = 0; i < m; i++) { const on = b.rng() < .4; addQuad(b, q(k - 1, i), q(k - 1, i + 1), q(k, i + 1), q(k, i), on ? shade(0x8aa3a8, .85 + b.rng() * .3) : jitter(b, 0x5a7078, .14), on ? GLOW : 0); addStrut(b, q(k - 1, i, .05), q(k, i, .05), .08, 0xb4b9b7); }
  for (let k = 1; k < prof.length - 1; k++) for (let i = 0; i < m; i++) addStrut(b, q(k, i, .04), q(k, i + 1, .04), .05, 0xb4b9b7);
  addPolyFrustum(b, { cx: 0, cz: 0, y0: TOP - .95, y1: TOP - .6, r0: .85, r1: .5, sides: 10, hex: PALE }); addStrut(b, [0, TOP - .7, 0], [0, TOP, 0], .06, STEEL); }
await finishModel(b, id, { quantum: .002, fine: 1 });
