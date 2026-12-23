// Wando port passenger terminal, 339 Jangbogo-daero, finished January 2018. An
// oval glass drum sits in the open end of two folded metal wings that meet in
// a point to the north east, with a brick-floored court between them (read from
// the satellite picture). The street front follows the Korea Tourism
// Organization photo: dark standing-seam fascia with the name, outward leaning
// glass, white louvres, brick ground floor, white canopy on round columns.
// Heights, sea front and drum wall are estimated.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const id = 'ferry-wando-coastal', b = startModel(2018, [.62, .54, .4]);
// Straight wall from p to q; the outside is on the left of a walk towards q (z runs south).
const run = ([x0, z0], [x1, z1]) => { const l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l]; return [l, (u, y, d = 0) => [x0 + t[0] * u - t[1] * d, y, z0 + t[1] * u + t[0] * d]]; };
const turn = P => P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? [...P].reverse() : P;
const sides = P => turn(P).map((p, i, a) => [p, a[(i + 1) % a.length]]);
// Horizontal face; y may be a number or a height function of (x, z).
const cap = (P, y, hex, down = false) => { const v = P.map(p => new Vector2(p[0], p[1])), h = typeof y === 'function' ? y : () => y;
  for (const t of ShapeUtils.triangulateShape(v, [])) { const q = t.map(i => [P[i][0], h(...P[i]), P[i][1]]), up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0; if (up === down) q.reverse(); addTri(b, ...q, hex); } };
const prism = (P, y0, y1, hex, top = hex, soffit = false) => { for (const [p, q] of sides(P)) { const [l, f] = run(p, q); panel(b, f, 0, l, y0, y1, 0, hex); } cap(P, y1, top); if (soffit) cap(P, y0, shade(hex, .8), true); };
// Parapet along open lines: outer face, inner face, coping.
const parapet = (p, q, y0, y1, hex, w = .3) => { const [l, f] = run(p, q); panel(b, f, 0, l, y0, y1, .02, hex); addQuad(b, f(l, y0, -w), f(0, y0, -w), f(0, y1, -w), f(l, y1, -w), shade(hex, .85)); addQuad(b, f(0, y1, .02), f(l, y1, .02), f(l, y1, -w), f(0, y1, -w), shade(hex, 1.04)); };
// Glazing: panes, thin flat mullions, optional deeper posts every `post` panes.
function glaze(f, u0, u1, y0, y1, cols, rows, { lit = .25, d = .02, tint = glass, line = frame, post = 0, t = .045, tr = .04 } = {}) {
  const w = (u1 - u0) / cols, h = (y1 - y0) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const on = b.rng() < lit; panel(b, f, u0 + i * w, u0 + (i + 1) * w, y0 + j * h, y0 + (j + 1) * h, d, on ? shade(HUE.glassPale, .62 + b.rng() * .28) : jitter(b, tint, .12), on ? GLOW : 0); }
  for (let i = 0; i <= cols; i++) if (post && i % post === 0) bar(b, f, u0 + i * w - .09, u0 + i * w + .09, y0, y1, d, d + .2, line); else panel(b, f, u0 + i * w - t, u0 + i * w + t, y0, y1, d + .04, line);
  for (let j = 0; j <= rows; j++) panel(b, f, u0, u1, y0 + j * h - tr, y0 + j * h + tr, d + .05, line);
}
// Clad wall with joints and window bands: bands = [[y0, y1, panes a bay]].
function wall(p, q, y0, y1, { hex = white, bands = [], bay = 6, joint = 1.6, lit = .22, gap = .5, skip = [] } = {}) {
  const [l, f] = run(p, q), n = Math.max(1, Math.round(l / bay)), w = l / n;
  for (let k = 0; k < n; k++) { panel(b, f, k * w, (k + 1) * w, y0, y1, 0, jitter(b, hex, .025)); if (joint) panel(b, f, k * w - .015, k * w + .015, y0, y1, .012, shade(hex, .66)); }
  if (joint) for (let y = y0 + joint; y < y1 - .2; y += joint) panel(b, f, 0, l, y, y + .03, .01, shade(hex, .7));
  bands.forEach(([a, c, m = 3], j) => { for (let k = 0; k < n; k++) { if (skip.includes(k + ':' + j)) continue; const s = k * w + gap, e = (k + 1) * w - gap; glaze(f, s, e, a, c, m, 1, { lit, d: .03 }); bar(b, f, s - .08, e + .08, a - .12, a, 0, .14, shade(hex, .8)); } });
  return [l, f];
}
// Two-leaf glass doors.
function doors(f, u, y, d = .05, w = 2.6) {
  bar(b, f, u - w / 2, u + w / 2, y, y + 2.6, 0, d + .1, frame);
  for (const s of BOTH) { panel(b, f, u + (s < 0 ? -w / 2 + .1 : .04), u + (s < 0 ? -.04 : w / 2 - .1), y + .06, y + 2.3, d + .115, 0x8ca0a5, GLOW); panel(b, f, u + s * .2 - .03, u + s * .2 + .03, y + .85, y + 1.5, d + .14, 0xb6b9b7); }
  panel(b, f, u - w / 2 + .1, u + w / 2 - .1, y + 1.1, y + 1.17, d + .125, 0xb9bcba);
}
const post = (x, z, y0, y1, r, hex, n = 8) => addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0: r, r1: r, sides: n, hex, capTop: false });
const plant = (x, z, y, w = 1.4, d = 1, h = 1.4) => { addBox(b, x - w, x + w, y, y + h, z - d, z + d, 0x959b9b); for (const v of [.3, .6, .9]) addBox(b, x - w - .03, x + w + .03, y + v * h - .1, y + v * h, z - d - .03, z + d + .03, 0x747b7b); };

const G = 3, C1 = G + 4.6;   // ground at the pivot, top of the street canopy
const white = 0xc9cbc8, pale = 0xa4aaab, frame = 0x7d898d, glass = 0x34525b, brick = 0x96583f, metal = 0x5d6467, roof = 0x8d9f9f, stone = 0x827d75;
// Corners [x, z, roof edge, fascia foot].
const V = { A: [-18, 29, 13.4, 12.3], a: [-13, 28, 13.9, 9.9], B: [2.5, 22.5, 15.2, 9.5], C: [26.5, 4, 13.7, 9.8], D: [38.5, -8, 13.2, 10.2], E: [47, -20, 12.6, 10.4], F: [44.5, -27, 12.6, 10.2], g: [32, -28, 13, 9.8], H: [4.5, -29, 13.2, 9.6], I: [-12, -28, 13, 9.6], J: [-34, -21, 12.4, 9.8],
  K: [-28.5, -12.5, 12.6, 9.8], M: [15.5, -14.5, 13.4, 9.8], N: [16, -11, 13.4, 9.8], O: [-17.5, 18.5, 13, 9.8], p: [-31, -17.5, 13.8], q: [15, -21.4, 14.7], r: [36, -20, 13.8], s: [-14, 23.4, 13.7], t: [3, 16, 15.2], u: [22, -3.6, 14.6] };
const at = (k, y = V[k][2]) => [V[k][0], G + y, V[k][1]];
const facet = (s, hue = 1) => { const q = [...s].map(k => at(k)); if ((q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) < 0) q.reverse(); addTri(b, ...q, shade(roof, hue)); };
for (const [s, h] of [['JpI', .96], ['IpH', .96], ['pqH', .96], ['Hqg', .95], ['gqr', .97], ['grF', .97], ['FrE', .93], ['JKp', 1.1], ['KMp', 1.08], ['Mqp', 1.08], ['MNq', .9], ['Nuq', 1], ['uqr', 1], ['urE', 1.02], ['uED', 1.02], ['uDC', 1.05], ['utC', 1.05], ['tBC', 1.05], ['tBa', 1.12], ['sta', 1.12], ['saA', 1.12], ['sAO', .9], ['sOt', .94], ['tON', .96], ['tNu', .96]]) facet(s, h);
// Standing-seam fascia, raked soffit and the wall line behind it.
const RIM = [...'JKMNOAaBCDEFgHI'], IN = {}, mid = (k, y) => at(k, y);
RIM.forEach((k, i) => { const a = V[RIM[(i + RIM.length - 1) % RIM.length]], c = V[RIM[(i + 1) % RIM.length]], v = V[k], n = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; }, m = n(a, v), o = n(v, c), e = 1 + m[0] * o[0] + m[1] * o[1], w = 'KMNO'.includes(k) ? .5 : k === 'A' ? 1 : 1.7; IN[k] = [v[0] + (m[0] + o[0]) / Math.max(.5, e) * w, v[1] + (m[1] + o[1]) / Math.max(.5, e) * w]; });
IN.A = [-15.2, 25]; IN.a = [-12.2, 25.4];
RIM.forEach((k, i) => { const n = RIM[(i + 1) % RIM.length], p = V[k], q = V[n], [l, f] = run(p, q), Y = (u, j) => G + p[j] + (q[j] - p[j]) * u / l, court = 'KMN'.includes(k), c = Math.max(1, Math.round(l / 1.15));
  for (let m = 0; m < c; m++) { const u = m * l / c, w = u + l / c; addQuad(b, f(u, Y(u, 3)), f(w, Y(w, 3)), f(w, Y(w, 2)), f(u, Y(u, 2)), jitter(b, court ? pale : metal, .04)); if (m && !court) addQuad(b, f(u - .03, Y(u, 3), .03), f(u + .03, Y(u, 3), .03), f(u + .03, Y(u, 2), .03), f(u - .03, Y(u, 2), .03), shade(metal, .74)); }
  addQuad(b, f(0, Y(0, 2) - .02, .05), f(l, Y(l, 2) - .02, .05), f(l, Y(l, 2) + .14, .05), f(0, Y(0, 2) + .14, .05), 0x9aa4a6);
  addQuad(b, [IN[k][0], G + p[3] - .1, IN[k][1]], [IN[n][0], G + q[3] - .1, IN[n][1]], f(l, Y(l, 3)), f(0, Y(0, 3)), 0x74797b); });
// Walls of the wings: s street glass, w glass behind louvres, b brick, h harbour glass, c court.
const kind = { J: 'c', K: 'c', M: 'c', N: 'c', O: 'c', A: 's', a: 's', B: 'm', C: 'b', D: 'b', E: 'h', F: 'h', g: 'h', H: 'h', I: 'h' };
const sq = (f, u, y, w = 1.3, h = 1.5) => { bar(b, f, u - w / 2 - .08, u + w / 2 + .08, y - .08, y + h + .08, 0, .07, 0xb9bcb8); panel(b, f, u - w / 2, u + w / 2, y, y + h, .08, glass, b.rng() < .3 ? GLOW : 0); };
RIM.forEach((k, i) => { const n = RIM[(i + 1) % RIM.length], [l, f] = run(IN[k], IN[n]), t = G + Math.max(V[k][3], V[n][3]), z = kind[k], cols = Math.max(1, Math.round(l / 1.7));
  if (z === 'c') { panel(b, f, 0, l, 0, t, 0, 0xb4b7b4); if (l > 20) glaze(f, 1, l - 1, G + 5.6, t - .6, Math.round(l / 2.4), 2, { lit: .25 }); return; }
  const cut = z === 'm' ? l * .52 : z === 'b' ? 0 : l;
  if (cut) { panel(b, f, 0, cut, C1 - .4, C1 + .5, .02, frame); glaze(f, 0, cut, C1 + .5, t, Math.round(cut / 1.7), 3, { lit: .16 }); }
  if (cut < l) { panel(b, f, cut, l, 0, t, 0, brick); for (const y of [C1 + .5, G + 2.4, G + 7.3]) panel(b, f, cut, l, y, y + .04, .012, shade(brick, .7)); for (let u = cut + 2.4; u < l - 1; u += 3.6) { sq(f, u, G + 1.3); if (z === 'b') sq(f, u, G + 6.2); } if (z === 'm') { glaze(f, cut, l, C1 + .8, t, Math.round((l - cut) / 1.7), 3, { lit: .16 }); } }
  if (z === 'm') { panel(b, f, 0, cut, 0, C1, 0, brick); for (let u = 9; u < cut; u += 3.8) sq(f, u, G + 1.3); for (let j = 0; j < 6; j++) for (const [a, c] of [[1.2, l * .42], [l * .44, l * .74]]) bar(b, f, a, c, C1 + 1 + j * .68, C1 + 1.09 + j * .68, .5, .62, white); for (let u = 1.6; u < l * .74; u += 3.2) panel(b, f, u - .05, u + .05, C1 + .8, C1 + 4.7, .49, white); }
  if (z === 's') { panel(b, f, 0, l, 0, G + .12, .03, stone); glaze(f, 0, l, G + .12, C1 - .4, cols, 2, { lit: .45 }); }
  if (z === 'h') { panel(b, f, 0, l, 0, G + .9, 0, stone); glaze(f, 0, l, G + .9, C1 - .4, cols, 1, { lit: .4 }); for (let u = 0; u < l; u += 6.8) bar(b, f, u - .25, u + .25, G, t, 0, .3, white); } });
// Main doors under the canopy and the name on the fascia.
{ const [l, f] = run(IN.a, IN.B); for (const u of [4.4, 9]) doors(f, u, G + .06, .08, 3);
  const [L, g] = run(V.a, V.B), tilt = (u, y, d) => g(u, y + (u - L / 2) * .012, d); signText(b, tilt, '완도항여객선터미널', L * .52, G + 11, 1.6, { d: .1, hex: 0xe4e4de, bucket: GLOW, gap: .22, w: .17 }); }
// Oval drum: dark glass with white bands and a flat metal roof in a white rim.
{ const N = 40, c = [-28.8, 5], T = [.93, -.37], P = k => Array.from({ length: N }, (_, i) => { const t = -i / N * 2 * Math.PI, u = (22.4 + k) * Math.cos(t), v = (15 + k) * Math.sin(t); return [c[0] + T[0] * u - T[1] * v, c[1] + T[1] * u + T[0] * v]; }), H = G + 10.9;
  sides(P(-1)).forEach(([p, q], i) => { const [l, f] = run(p, q); panel(b, f, 0, l, 0, G + .4, .04, stone); glaze(f, 0, l, G + .4, G + 4.5, 2, 1, { lit: .4, t: .03 }); panel(b, f, 0, l, G + 4.5, G + 5.5, .03, white); glaze(f, 0, l, G + 5.5, H - .9, 2, 2, { lit: .2, t: .03 }); panel(b, f, 0, l, G + 7.5, G + 7.9, .1, white); });
  sides(P(0)).forEach(([p, q]) => { const [l, f] = run(p, q); bar(b, f, 0, l, H - .9, H, -1.1, 0, white); addQuad(b, f(0, H, 0), f(l, H, 0), f(l, H, -.7), f(0, H, -.7), white); });
  cap(P(-.7), H - .02, shade(roof, .97)); for (let i = -4; i <= 4; i++) { const u = i * 4.4, v = 14 * Math.sqrt(1 - (u / 21.7) ** 2) - .6, w = (m, s) => [c[0] + T[0] * (u + s) - T[1] * m, H, c[1] + T[1] * (u + s) + T[0] * m]; addQuad(b, w(v, -.04), w(v, .04), w(-v, .04), w(-v, -.04), shade(roof, .8)); } }
// Brick court between the wings, one floor up.
cap([[-29, -12], [15.3, -14.2], [15.8, -11.2], [-16, 17], [-22, 4]], G + 5, 0x935a42); { const [l, f] = run([-6, -11.5], [-3, 3]); bar(b, f, 0, l, G + 5, G + 6.1, -.25, 0, white); }
// Hook-shaped roof opening over the stair near the point, with a brick lining.
{ const c = [33, -18.6], o = [], n = []; for (let i = 0; i <= 8; i++) { const t = -Math.PI / 2 + i / 8 * Math.PI * .86; o.push([c[0] + 4.3 * Math.cos(t), c[1] + 4.8 * Math.sin(t)]); n.push([c[0] + 1.6 * Math.cos(t), c[1] + 1.8 * Math.sin(t)]); } const P = [[24.5, -23.4], ...o, [27.4, -9.2], [26.2, -11.6], ...n.reverse(), [24.5, -20.6]], y = G + 14.65; cap(P, y, 0x33383a); for (const [p, q] of sides(P)) { const [l, f] = run(p, q); bar(b, f, 0, l, y - .9, y + .3, -.2, .05, white); } for (let i = 0; i < 8; i++) { const [l, f] = run(o[i + 1], o[i]); panel(b, f, 0, l, y, y + .55, .22, brick); } }
// White canopy along the street, on round columns.
{ const S = [[-47, 23.4], [-46.6, 26.4], [-41, 28.8], [-15, 30.6], [-6, 29.6], [6, 23.2], [29.5, 4.8], [27, 3.6], [2, 21], [-12, 25.8], [-17, 21], [-34, 21.6]], y = C1 - .6; prism(S, y, C1, white, 0xd0d1ce, true); for (const [p, q] of sides(S)) { const [l, f] = run(p, q); panel(b, f, 0, l, y + .02, y + .08, .02, frame); }
  for (const [x, z] of [[-43.4, 26.2], [-33, 27.6], [-22.6, 28.4], [-12.4, 28.6], [-3, 26.4]]) { post(x, z, 0, y, .55, 0xd0d1cd, 14); addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: G + .25, r0: .7, r1: .66, sides: 14, hex: stone }); }
  for (let i = 0; i < 10; i++) addBox(b, -40 + i * 4, -39.4 + i * 4, y - .03, y + .01, 25.4, 25.9, 0xffeccb, GLOW, { bottom: true });
  addBox(b, -46, -4, 0, G + .08, 21, 30.4, 0x8d877d); for (let i = 0; i < 6; i++) addBox(b, -36 + i * 6, -34.4 + i * 6, G + .06, G + .5, 30, 30.5, 0x9b968c); }
// Covered passages to the boats at both ends of the harbour side.
{ const W = [[-52, -26.6], [-36.4, -26.6], [-33, -22], [-38, -17.6], [-52, -15.6]]; prism(W, G + 4.3, G + 4.9, white, 0xc2c6c5, true); for (const [p, q] of sides(W)) { const [l, f] = run(p, q); glaze(f, .3, l - .3, G + .9, G + 4.3, Math.max(1, Math.round(l / 2.4)), 1, { lit: .3, d: -.3 }); panel(b, f, .3, l - .3, 0, G + .9, -.28, stone); }
  const [l, f] = run([54, -32], [2, -32]); bar(b, f, 0, l, G + 3.3, G + 3.55, -2.6, 0, white); for (let i = 0; i < 10; i++) { const p = f(.6 + i * 5.6, 0, -.3); post(p[0], p[2], 0, G + 3.3, .1, white, 6); const u = .2 + i * 5.2; addQuad(b, f(u, G + 3.57, 0), f(u + .3, G + 3.57, 0), f(u + .3, G + 3.57, -2.6), f(u, G + 3.57, -2.6), 0x5f6b70); }
  addBox(b, 2, 54, 0, G + .08, -32.2, -26, 0x827e76); const [m, g] = run(IN.g, IN.H); for (const u of [5, 13, 21]) { doors(g, u, G + .1, .1, 2.8); bar(b, g, u - 1.7, u + 1.7, G + 2.75, G + 3.3, .02, .35, 0x2b5f74); signText(b, g, '승선장', u, G + 2.86, .32, { d: .37, hex: 0xe6e5de, bucket: GLOW, gap: .2 }); } }
// Louvred plant on the roofs.
for (const [x, z, y] of [[-20, -17, 13.4], [-14, -17, 13.5]]) plant(x, z, G + y, 1.6, 1, 1.2);
await finishModel(b, id, { quantum: .002 });
