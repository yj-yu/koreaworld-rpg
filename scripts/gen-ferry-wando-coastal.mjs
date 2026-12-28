// Wando port passenger terminal, 339 Jangbogo-daero, finished January 2018. An
// oval glass drum sits in the open end of two folded metal wings that meet in
// a point to the north east, with a brick-floored court between them (read from
// the satellite picture). The street front follows the Korea Tourism
// Organization photo: dark standing-seam fascia with the name, outward leaning
// glass, white louvres, brick ground floor, white canopy on round columns.
// Heights, sea front and drum wall are estimated.
import { ShapeUtils, Vector2 } from 'three';
import { GLOW, HUE, addBox, addQuad, addTri, bar, jitter, panel, shade } from './lib/honam-kit.mjs';
import { createLeveled } from './lib/leveled-kit.mjs';
import { signStrips } from './lib/sign-strokes.mjs';
import { writeWando } from './lib/wando-terminal.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const id = 'ferry-wando-coastal', L = createLeveled({ seed: 2018, flat: 'all' });
const { b, d: detail } = L;
L.everyDevice = true;
// Straight wall from p to q; the outside is on the left of a walk towards q (z runs south).
const run = ([x0, z0], [x1, z1]) => { const l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l]; return [l, (u, y, d = 0) => [x0 + t[0] * u - t[1] * d, y, z0 + t[1] * u + t[0] * d]]; };
const turn = P => P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? [...P].reverse() : P;
const sides = P => turn(P).map((p, i, a) => [p, a[(i + 1) % a.length]]);
// Horizontal face; y may be a number or a height function of (x, z).
const cap = (P, y, hex, down = false) => { const v = P.map(p => new Vector2(p[0], p[1])), h = typeof y === 'function' ? y : () => y;
  for (const t of ShapeUtils.triangulateShape(v, [])) { const q = t.map(i => [P[i][0], h(...P[i]), P[i][1]]), up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0; if (up === down) q.reverse(); addTri(b, ...q, hex); } };
const prism = (P, y0, y1, hex, top = hex, soffit = false) => { for (const [p, q] of sides(P)) { const [l, f] = run(p, q); panel(b, f, 0, l, y0, y1, 0, hex); } cap(P, y1, top); if (soffit) cap(P, y0, shade(hex, .8), true); };
// Glazing: panes, thin flat mullions, optional deeper posts every `post` panes.
function glaze(f, u0, u1, y0, y1, cols, rows, { lit = .25, d = .02, tint = glass, line = frame, post = 0, t = .045, tr = .04 } = {}) {
  const w = (u1 - u0) / cols, h = (y1 - y0) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const on = b.rng() < lit; panel(b, f, u0 + i * w, u0 + (i + 1) * w, y0 + j * h, y0 + (j + 1) * h, d, on ? shade(HUE.glassPale, .62 + b.rng() * .28) : jitter(b, tint, .12), on ? GLOW : 0); }
  for (let i = 0; i <= cols; i++) if (post && i % post === 0) bar(b, f, u0 + i * w - .09, u0 + i * w + .09, y0, y1, d, d + .2, line); else panel(b, f, u0 + i * w - t, u0 + i * w + t, y0, y1, d + .04, line);
  for (let j = 0; j <= rows; j++) panel(detail, f, u0, u1, y0 + j * h - tr, y0 + j * h + tr, d + .05, line);
}
const plant = (x, z, y, w = 1.4, d = 1, h = 1.4) => { addBox(b, x - w, x + w, y, y + h, z - d, z + d, 0x959b9b); for (const v of [.3, .6, .9]) addBox(detail, x - w - .03, x + w + .03, y + v * h - .1, y + v * h, z - d - .03, z + d + .03, 0x747b7b); };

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
  for (let m = 0; m < c; m++) { const u = m * l / c, w = u + l / c; addQuad(b, f(u, Y(u, 3)), f(w, Y(w, 3)), f(w, Y(w, 2)), f(u, Y(u, 2)), jitter(b, court ? pale : metal, .04)); if (m && !court) addQuad(detail, f(u - .03, Y(u, 3), .03), f(u + .03, Y(u, 3), .03), f(u + .03, Y(u, 2), .03), f(u - .03, Y(u, 2), .03), shade(metal, .74)); }
  addQuad(b, f(0, Y(0, 2) - .02, .05), f(l, Y(l, 2) - .02, .05), f(l, Y(l, 2) + .14, .05), f(0, Y(0, 2) + .14, .05), 0x9aa4a6);
  addQuad(b, [IN[k][0], G + p[3] - .1, IN[k][1]], [IN[n][0], G + q[3] - .1, IN[n][1]], f(l, Y(l, 3)), f(0, Y(0, 3)), 0x74797b); });
// Keep the existing wings and glazing. Blender frames the entrance a-B,
// the brick wall and sunshades at B-C, and the quay doors on g-H.
const kind = { J: 'c', K: 'c', M: 'c', N: 'c', O: 'c', A: 's', a: 'entry', B: 'brick', C: 'b', D: 'b', E: 'h', F: 'h', g: 'h', H: 'h', I: 'h' };
const sq = (f, u, y, w = 1.3, h = 1.5) => { bar(b, f, u - w / 2 - .08, u + w / 2 + .08, y - .08, y + h + .08, 0, .07, 0xb9bcb8); panel(b, f, u - w / 2, u + w / 2, y, y + h, .08, glass, b.rng() < .3 ? GLOW : 0); };
RIM.forEach((k, i) => { const n = RIM[(i + 1) % RIM.length], [l, f] = run(IN[k], IN[n]), t = G + Math.max(V[k][3], V[n][3]), z = kind[k], cols = Math.max(1, Math.round(l / 1.7));
  if (z === 'c') { panel(b, f, 0, l, 0, t, 0, 0xb4b7b4); if (l > 20) glaze(f, 1, l - 1, G + 5.6, t - .6, Math.round(l / 2.4), 2, { lit: .25 }); return; }
  if (z === 'entry' || z === 'brick') return;
  const cut = z === 'b' ? 0 : l;
  if (cut) { panel(b, f, 0, cut, C1 - .4, C1 + .5, .02, frame); glaze(f, 0, cut, C1 + .5, t, Math.round(cut / 1.7), 3, { lit: .16 }); }
  if (z === 'b') {
    panel(b, f, 0, l, 0, t, 0, brick);
    for (const y of [C1 + .5, G + 2.4, G + 7.3]) panel(b, f, 0, l, y, y + .04, .012, shade(brick, .7));
    for (let u = 2.4; u < l - 1; u += 3.6) { sq(f, u, G + 1.3); sq(f, u, G + 6.2); }
  }
  if (z === 's') { panel(b, f, 0, l, 0, G + .12, .03, stone); glaze(f, 0, l, G + .12, C1 - .4, cols, 2, { lit: .45 }); }
  if (z === 'h' && k !== 'g') { panel(b, f, 0, l, 0, G + .9, 0, stone); glaze(f, 0, l, G + .9, C1 - .4, cols, 1, { lit: .4 }); for (let u = 0; u < l; u += 6.8) bar(b, f, u - .25, u + .25, G, t, 0, .3, white); } });

// Two plain lines visible in the KTO street view. No port logo. The secondary
// line is a small set of strokes in the same plane, only at walking distance.
{
  const [span, g] = run(V.a, V.B), at = (u, y, depth) => g(u, y + (u - span/2)*.012, depth);
  const middle = span*.54, white = 0xe4e4de;
  signText(b, at, '완도항여객선터미널', middle, G + 11.77, 1.27,
    { d: .13, hex: white, bucket: GLOW, gap: .11, w: .145 });
  const strokes = {
    W: ['00 2a 55 8a a0'], A: ['0a 40 8a','16 76'], N: ['0a 00 7a 70'],
    D: ['00 50 72 78 5a 0a 00'], O: ['20 50 72 78 5a 2a 08 02 20'],
    F: ['0a 00 70','05 55'], E: ['70 00 0a 7a','05 55'],
    R: ['0a 00 50 71 74 55 05','45 7a'], Y: ['00 45 80','45 4a'],
    T: ['00 80','40 4a'], M: ['0a 00 46 80 8a'], I: ['30 3a'], L: ['00 0a 6a'],
  };
  const text = 'WANDO FERRY TERMINAL', scale = .049;
  const advance = ch => ch==='I' ? 5 : ch==='W' ? 14 : ch===' ' ? 7 : 11;
  let u = middle - [...text].reduce((sum,ch) => sum+advance(ch),0)*scale/2;
  for (const ch of text) {
    for (const path of strokes[ch] || []) for (const quad of signStrips(path,.77))
      addQuad(detail, ...quad.map(([x,y]) => at(u+(x+(ch==='I'?0:1))*scale,G+11.42+y*scale,.14)),white,GLOW);
    u += advance(ch)*scale;
  }
}
// Oval drum: dark glass with white bands and a flat metal roof in a white rim.
let drum;
{ const N = 40, c = [-28.8, 5], T = [.93, -.37], P = k => Array.from({ length: N }, (_, i) => { const t = -i / N * 2 * Math.PI, u = (22.4 + k) * Math.cos(t), v = (15 + k) * Math.sin(t); return [c[0] + T[0] * u - T[1] * v, c[1] + T[1] * u + T[0] * v]; }), H = G + 10.9;
  drum = P(-1);
  sides(drum).forEach(([p, q], i) => { const [l, f] = run(p, q); panel(b, f, 0, l, 0, G + .4, .04, stone); glaze(f, 0, l, G + .4, G + 4.5, 2, 1, { lit: .4, t: .03 }); panel(b, f, 0, l, G + 4.5, G + 5.5, .03, white); glaze(f, 0, l, G + 5.5, H - .9, 2, 2, { lit: .2, t: .03 }); panel(b, f, 0, l, G + 7.5, G + 7.9, .1, white); });
  sides(P(0)).forEach(([p, q]) => { const [l, f] = run(p, q); bar(b, f, 0, l, H - .9, H, -1.1, 0, white); addQuad(b, f(0, H, 0), f(l, H, 0), f(l, H, -.7), f(0, H, -.7), white); });
  cap(P(-.7), H - .02, shade(roof, .97)); for (let i = -4; i <= 4; i++) { const u = i * 4.4, v = 14 * Math.sqrt(1 - (u / 21.7) ** 2) - .6, w = (m, s) => [c[0] + T[0] * (u + s) - T[1] * m, H, c[1] + T[1] * (u + s) + T[0] * m]; addQuad(b, w(v, -.04), w(v, .04), w(-v, .04), w(-v, -.04), shade(roof, .8)); } }
// Brick court between the wings, one floor up.
cap([[-29, -12], [15.3, -14.2], [15.8, -11.2], [-16, 17], [-22, 4]], G + 5, 0x935a42); { const [l, f] = run([-6, -11.5], [-3, 3]); bar(b, f, 0, l, G + 5, G + 6.1, -.25, 0, white); }
// Hook-shaped roof opening over the stair near the point, with a brick lining.
{ const c = [33, -18.6], o = [], n = []; for (let i = 0; i <= 8; i++) { const t = -Math.PI / 2 + i / 8 * Math.PI * .86; o.push([c[0] + 4.3 * Math.cos(t), c[1] + 4.8 * Math.sin(t)]); n.push([c[0] + 1.6 * Math.cos(t), c[1] + 1.8 * Math.sin(t)]); } const P = [[24.5, -23.4], ...o, [27.4, -9.2], [26.2, -11.6], ...n.reverse(), [24.5, -20.6]], y = G + 14.65; cap(P, y, 0x33383a); for (const [p, q] of sides(P)) { const [l, f] = run(p, q); bar(b, f, 0, l, y - .9, y + .3, -.2, .05, white); } for (let i = 0; i < 8; i++) { const [l, f] = run(o[i + 1], o[i]); panel(b, f, 0, l, y, y + .55, .22, brick); } }
// Keep the enclosed west gallery. The east gallery has an open side.
{ const W = [[-52, -26.6], [-36.4, -26.6], [-33, -22], [-38, -17.6], [-52, -15.6]]; prism(W, G + 4.3, G + 4.9, white, 0xc2c6c5, true); for (const [p, q] of sides(W)) { const [l, f] = run(p, q); glaze(f, .3, l - .3, G + .9, G + 4.3, Math.max(1, Math.round(l / 2.4)), 1, { lit: .3, d: -.3 }); panel(b, f, .3, l - .3, 0, G + .9, -.28, stone); } }
// Louvred plant on the roofs.
for (const [x, z, y] of [[-20, -17, 13.4], [-14, -17, 13.5]]) plant(x, z, G + y, 1.6, 1, 1.2);
await writeWando(L,id,{ ground:G, wall:IN, roof:V, drum });
