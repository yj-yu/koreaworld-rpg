// Seonjinri fort on its hill over Sacheon bay. Published: main enclosure about 18 by 20 m
// on the top with a stone tower base of 4 m, a side enclosure of about 18 by 40 m, inner
// stone wall 2.5 m high on the south and 4.3 m on the north with a slope of 53 degrees,
// large natural stones 0.6 to 1.2 m long with small filling stones; gate rebuilt after a
// gate of Himeji castle on four base stones and two post holes; stele of the 1592 victory
// on the south-west side and an air force memorial (encykorea.aks.ac.kr E0026014, knnews.co.kr
// 1067407). Tower base, west, south and east walls and the gate placed from an aerial view
// (viewed only; trees hide part of the line). Estimated: wall heights, gate size and joinery, memorials, that the tall one stands on the base.
// y = 0 is the ground at the middle of the summit. x east, z south.
import { createLeveled, addBox, addPolyFrustum, ribbon, slab, mulberry32, GLOW } from '../leveled-kit.mjs';
import { C, place, giwaRoof, tone, boxPts } from './hanok.mjs';
import { groundOf, steps } from './school.mjs';

const ground = groundOf([-90, -75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75, 90], [-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75],
  [[-12.6,-10.2,-7.4,-5.3,-4.8,-4.8,-5.2,-5.7,-5.7,-5.9,-7.1,-10,-13.7],
    [-9.2,-6.4,-3.7,-1.8,-1,-1.4,-2.3,-2.6,-2.4,-2.8,-4,-6.6,-10.2],
    [-7.4,-3.4,-0.5,1.3,2,1.4,0.2,-0.6,-0.4,-1.2,-2.3,-4.4,-8.1],
    [-6.3,-1.8,1.1,2.8,3.4,2.9,1.5,0.6,0.4,-0.3,-1.7,-4.1,-7.7],
    [-5.1,-1.1,1.7,3.3,3,1.9,1.2,0.6,0.5,0,-1.7,-4.7,-8.4],
    [-3.6,-1,1.4,2.7,1.7,0.2,0,0,-0.1,-0.8,-2.1,-5,-8.7],
    [-2.5,-1.2,0.1,0.6,-0.5,-1.9,-1.9,-1.9,-1.9,-2.1,-3.3,-6.1,-9.7],
    [-2.9,-2,-1.9,-2.2,-3.3,-4.5,-4.1,-4,-4,-4.2,-5.1,-7.7,-10.5],
    [-5,-4.1,-4.3,-5.2,-6.1,-6.8,-6.7,-6.7,-6.7,-6.6,-6.8,-8.6,-10.7],
    [-8.6,-7.3,-7.9,-8.8,-9.4,-9.2,-8.6,-8.5,-8.5,-8.3,-7.9,-9.4,-10.9],
    [-12.5,-11.7,-11.6,-11.6,-11.4,-10.6,-9.7,-9.5,-9.5,-9.3,-8.8,-9.8,-11.4]]);
const STONE = 0xa29a8a, JOINT = 0x67614f, CAP = 0xaaa392, TURF = 0x87865a, TIMBER = 0x4d3f33, TIMBER2 = 0x5d4d3e, PLASTER = 0xd4d0c4, IRON = 0x35383a;
const GATE = { x: 25.6, z: 18.6, ry: -.13 }, KEEP = { x: -54.5, z: -48, ry: -.5, w: 6.4, l: 7.2, h: 4 };
const EAST = [[44, -14], [52, 3], [52, 27], [47, 34]], SOUTH = [[18.4, 18.4], [-10, 20], [-40, 17]], WEST = [[-66.5, -2], [-64, -22], [-62.5, -36]];

/** Stone wall along points: sloped outer face to the right of travel or left (side), walk on top. */
function rampart({ b, d }, pts, side, hAt, seed) {
  const rng = mulberry32(seed), cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = cum.at(-1), dirs = pts.slice(1).map((p, i) => { const l = cum[i + 1] - cum[i]; return [(p[0] - pts[i][0]) / l, (p[1] - pts[i][1]) / l]; });
  const at = s => { let i = 0; while (i < dirs.length - 1 && s > cum[i + 1]) i++; const t = s - cum[i], p = [pts[i][0] + dirs[i][0] * t, pts[i][1] + dirs[i][1] * t]; let v = dirs[i]; const k = 3, near = s - cum[i] < k && i ? [dirs[i - 1], .5 - (s - cum[i]) / k / 2] : cum[i + 1] - s < k && i < dirs.length - 1 ? [dirs[i + 1], .5 - (cum[i + 1] - s) / k / 2] : null; if (near) { v = v.map((c, m) => c + (near[0][m] - c) * near[1]); const l = Math.hypot(...v); v = v.map(c => c / l); } return { p, n: [-v[1] * side, v[0] * side] }; };
  const top = s => { const { p, n } = at(s); return ground(p[0] - n[0] * 2, p[1] - n[1] * 2) + hAt(s / len); };
  const P = (s, t, o = 0) => { const { p, n } = at(s), y1 = top(s), foot = ground(p[0] + n[0] * 2, p[1] + n[1] * 2) - 1.2, y = foot + (y1 - foot) * t, out = (y1 - y) * .42 + o; return [p[0] + n[0] * out, y, p[1] + n[1] * out]; };
  const N = s => { const { n } = at(s); return [n[0], .42, n[1]]; }, W = 2.4, m = Math.ceil(len / 4);
  for (let i = 0; i < m; i++) { const [a, c] = [len * i / m, len * (i + 1) / m], q = (s, o, y) => { const { p, n } = at(s); return [p[0] - n[0] * o, y ?? top(s), p[1] - n[1] * o]; };
    b.pushQuad(0, P(a, 0), P(c, 0), P(c, 1), P(a, 1), JOINT, N(a)); b.pushQuad(0, q(a, 0), q(c, 0), q(c, W), q(a, W), TURF, [0, 1, 0]); const g = s => { const v = q(s, W + 2.6); return [v[0], ground(v[0], v[2]) - .3, v[2]]; }; b.pushQuad(0, q(a, W), q(c, W), g(c), g(a), i % 2 ? TURF : tone(TURF, .95), [-N(a)[0], 1, -N(a)[2]]); }
  for (const [s, k] of [[0, -1], [len, 1]]) { const { p, n } = at(s), y = top(s), f = P(s, 0), g = [p[0] - n[0] * (W + 2.6), ground(p[0] - n[0] * 5, p[1] - n[1] * 5) - 1.2, p[1] - n[1] * (W + 2.6)], w = [p[0] - n[0] * W, y, p[1] - n[1] * W], v = k > 0 ? dirs.at(-1) : dirs[0]; b.pushQuad(0, f, P(s, 1), w, g, STONE, [v[0] * k, 0, v[1] * k]); }
  // Large stones in uneven rows, small ones wedged between them up close.
  const R = 5; let base = 0;
  for (let r = 0; r < R; r++) { const h = [.24, .22, .2, .18, .16][r], t0 = base, t1 = base + h; base = t1;
    for (let s = 0; s < len - .05;) { let e = Math.min(len, s + 1.15 + rng() * 1.05); if (len - e < .6) e = len; const g = .05, j = () => (rng() - .5) * .035, hex = tone([STONE, 0x9a9384, 0xa8a08c, 0x948f84][rng() * 4 | 0], .94 + rng() * .14), q = [P(s + g, t0 + .012 + j(), .07), P(e - g, t0 + .012 + j(), .07), P(e - g - rng() * .12, t1 - .012 + (r < R - 1 ? j() : 0), .07), P(s + g + rng() * .12, t1 - .012 + (r < R - 1 ? j() : 0), .07)]; b.pushQuad(0, ...q, hex, N((s + e) / 2)); if (r < R - 1 && rng() < .6) { const u = .1 + rng() * .1; d.pushTri(0, P(e - u, t1 - .014, .085), P(e + u, t1 - .014, .085), P(e, t1 + .026, .085), tone(STONE, .8), N(e)); } s = e; } }
  for (let i = 0; i < m; i++) { const a = len * i / m, c = len * (i + 1) / m; b.pushQuad(0, P(a, 1, .1), P(c, 1, .1), ...[c, a].map(s => { const { p, n } = at(s); return [p[0] - n[0] * .75, top(s) + .06, p[1] - n[1] * .75]; }), CAP, [0, 1, 0]); }
  return { at, len, top };
}

export function seonjinri() {
  const L = createLeveled({ flat: true, emissive: [1, .8, .5], matte: { rough: .86, metal: 0 }, seed: 17 }), { b, d } = L;
  rampart(L, EAST, -1, t => 1.5 + .3 * t, 3); rampart(L, SOUTH, -1, t => 2.3 - 1 * t, 8); rampart(L, WEST, -1, t => 1.2 + .6 * t, 5);

  // Gate: timber passage between stone shoulders, plastered room above, tiled roof.
  const gy = +(ground(GATE.x, GATE.z) + .15).toFixed(2), G = { ...GATE, y: gy };
  place(L, G, L => {
    const H = 3.7, wall = (k, x0, x1, y0, y1, z, hex, s = 1) => k.pushQuad(0, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], hex, [0, 0, s]);
    // Stone shoulders with corner blocks laid long and short.
    for (const s of [-1, 1]) { const x0 = s < 0 ? -7.4 : 2.7, x1 = s < 0 ? -2.7 : 7.4; const T = H - .15, k = .55, lo = [[x0 - (s < 0 ? k : 0), -4, 3 + k], [x1 + (s > 0 ? k : 0), -4, 3 + k], [x1 + (s > 0 ? k : 0), -4, -3 - k], [x0 - (s < 0 ? k : 0), -4, -3 - k]], hi = [[x0, T, 3], [x1, T, 3], [x1, T, -3], [x0, T, -3]], rng = mulberry32(41 + s);
      const nn = [[0, .1, 1], [1, .1, 0], [0, .1, -1], [-1, .1, 0]]; for (let i = 0; i < 4; i++) b.pushQuad(0, lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i], JOINT, nn[i]); slab(b, hi.map(p => [p[0], p[2]]), T, CAP);
      for (const f of s > 0 ? [0, 2, 3] : [0, 2, 1]) for (let r = 0; r < 6; r++) { const pt = (u, v) => { const A = lo[f].map((c, m) => c + (lo[(f + 1) % 4][m] - c) * u), B = hi[f].map((c, m) => c + (hi[(f + 1) % 4][m] - c) * u); return A.map((c, m) => c + (B[m] - c) * v + nn[f][m] * .05); }; const v0 = .38 + r * .1033, v1 = v0 + .1, w = f % 2 ? 7 : 4.7, cut = [0, r % 2 ? 1.35 / w : .7 / w]; while (cut.at(-1) < 1 - 1.5 / w) cut.push(cut.at(-1) + (.8 + rng() * .8) / w); cut.push(1); for (let c = 0; c + 1 < cut.length; c++) b.pushQuad(0, pt(cut[c] + .008, v0), pt(cut[c + 1] - .008, v0), pt(cut[c + 1] - .008, v1), pt(cut[c] + .008, v1), tone(c && c < cut.length - 2 ? STONE : 0xb0a997, .92 + rng() * .15), nn[f]); } }
    // Paved passage, main posts on base stones, lintel, side posts, doors standing open.
    addBox(b, -2.7, 2.7, -2.5, .06, -4, 4.4, 0x9f9786); for (let z = -3.4; z < 4.2; z += .95) d.pushQuad(0, [-2.7, .07, z], [2.7, .07, z], [2.7, .07, z + .04], [-2.7, .07, z + .04], 0x7b7466, [0, 1, 0]); steps(b, -2.5, 2.5, 4.4, 6.8, -1.9, .06, 5);
    for (const s of [-1, 1]) { for (const [z, w, t] of [[1.7, .3, .22], [-.4, .19, .19], [-2.5, .19, .19]]) { addBox(b, s * 2.32 - w, s * 2.32 + w, .28, H, z - t, z + t, z > 1 ? TIMBER : TIMBER2); addBox(d, s * 2.32 - w - .1, s * 2.32 + w + .1, .05, .28, z - t - .1, z + t + .1, C.granite); }
      addBox(b, s * 1.98 - .07, s * 1.98 + .07, .2, 3.05, -.65, 1.45, TIMBER2); for (const y of [.6, 1.3, 2, 2.7]) for (const q of [-1, 1]) d.pushQuad(0, [s * 1.98 + q * .085, y - .06, -.6], [s * 1.98 + q * .085, y - .06, 1.4], [s * 1.98 + q * .085, y + .06, 1.4], [s * 1.98 + q * .085, y + .06, -.6], IRON, [q, 0, 0]);
      for (const y of [1, 2.3]) d.pushQuad(0, [s * 2.32 - .32, y, 1.94], [s * 2.32 + .32, y, 1.94], [s * 2.32 + .32, y + .12, 1.94], [s * 2.32 - .32, y + .12, 1.94], IRON, [0, 0, 1]); }
    addBox(b, -2.7, 2.7, 3.05, 3.55, 1.45, 2, TIMBER); addBox(b, -2.7, 2.7, 3.2, 3.5, -2.7, -2.3, TIMBER2); for (let i = 0; i < 6; i++) addBox(i % 2 ? d : b, -2.35 + i * .94 - .1, -2.35 + i * .94 + .1, 3.5, H, -3.3, 3.5, TIMBER2, 0, { bottom: true });
    // Upper room: weather boards below, white plaster, barred windows.
    const X = 6.5, Z = 2.75, F = H, T = F + 3; addBox(b, -X - .25, X + .25, F, F + .22, -Z - .35, Z + .35, TIMBER, 0, { bottom: true });
    for (const s of [-1, 1]) { wall(b, -X, X, F + .2, F + 1, s * (Z + .06), TIMBER2, s); wall(b, -X, X, F + 1, T, s * Z, PLASTER, s); wall(b, -X, X, F + 1, F + 1.12, s * (Z + .1), TIMBER, s); for (const v of [.4, .6, .8]) wall(d, -X, X, F + v - .015, F + v + .015, s * (Z + .075), TIMBER, s);
      b.pushQuad(0, [s * (X + .06), F + .2, -Z], [s * (X + .06), F + .2, Z], [s * (X + .06), F + 1, Z], [s * (X + .06), F + 1, -Z], TIMBER2, [s, 0, 0]); b.pushQuad(0, [s * X, F + 1, -Z], [s * X, F + 1, Z], [s * X, T, Z], [s * X, T, -Z], PLASTER, [s, 0, 0]);
      for (const x of [-X, -3.9, -1.3, 1.3, 3.9, X]) addBox(b, x - .11, x + .11, F + .2, T, s * Z - .1, s * Z + .12, TIMBER);
      for (const x of s > 0 ? [-2.6, 0, 2.6] : [-2.6, 2.6]) { wall(b, x - .85, x + .85, F + 1.25, F + 2.4, s * (Z + .03), 0x33312d, s); for (const y of [F + 1.2, F + 2.4]) wall(b, x - .95, x + .95, y, y + .1, s * (Z + .09), TIMBER, s); for (let i = 0; i < 7; i++) wall(i % 2 ? d : b, x - .8 + i * .267 - .045, x - .8 + i * .267 + .045, F + 1.3, F + 2.4, s * (Z + .07), TIMBER2, s); }
      b.pushQuad(0, [s * (X + .03), F + 1.3, -.6], [s * (X + .03), F + 1.3, .6], [s * (X + .03), F + 2.3, .6], [s * (X + .03), F + 2.3, -.6], 0x33312d, [s, 0, 0]); for (let i = 0; i < 5; i++) d.pushQuad(0, [s * (X + .06), F + 1.3, -.5 + i * .25 - .04], [s * (X + .06), F + 1.3, -.5 + i * .25 + .04], [s * (X + .06), F + 2.3, -.5 + i * .25 + .04], [s * (X + .06), F + 2.3, -.5 + i * .25 - .04], TIMBER2, [s, 0, 0]); }
    giwaRoof(L, { X: X + 1.35, Z: Z + 1.35, y: T, h: 2.5, wx: X, wz: Z, nu: 4, g: .42, lift: .14, ridgeLift: .06, flat: true, gap: .62, rafters: .8, soffit: PLASTER, rafter: 0xb9b3a5, gable: PLASTER, ridgeH: .5, ridgeW: .36, ornament: .45 });
    for (const s of [-1, 1]) { addBox(b, s * 1.5 - .12, s * 1.5 + .12, 2.6, 2.95, 1.62, 1.86, 0xf0d8a4, GLOW); addBox(d, s * 1.5 - .16, s * 1.5 + .16, 2.95, 3.02, 1.58, 1.9, IRON); }
  });

  // Tower base on the summit: four battered faces, stairs on the east, paved top.
  const ky = +(ground(KEEP.x, KEEP.z) - .1).toFixed(2), K = { x: KEEP.x, z: KEEP.z, y: ky, ry: KEEP.ry }, { w, l, h } = KEEP;
  place(L, K, L => {
    const o = 1.9, lo = [[-w - o, -1.8, l + o], [w + o, -1.8, l + o], [w + o, -1.8, -l - o], [-w - o, -1.8, -l - o]], hi = [[-w, h, l], [w, h, l], [w, h, -l], [-w, h, -l]], nn = [[0, .35, 1], [1, .35, 0], [0, .35, -1], [-1, .35, 0]], rng = mulberry32(77);
    slab(b, hi.map(p => [p[0], p[2]]), h, 0xa7a08c);
    for (let f = 0; f < 4; f++) { const A = lo[f], B = lo[(f + 1) % 4], D = hi[(f + 1) % 4], E = hi[f]; b.pushQuad(0, A, B, D, E, JOINT, nn[f]);
      const pt = (u, v) => A.map((c, m) => { const p = c + (B[m] - c) * u, q = E[m] + (D[m] - E[m]) * u; return p + (q - p) * v + nn[f][m] * .06; }), W = f % 2 ? 2 * l : 2 * w; let v = .2;
      for (let r = 0; r < 5; r++) { const v1 = v + [.18, .17, .16, .15, .14][r], cut = [0, (r % 2 ? 1.9 : 1) / W]; while (cut.at(-1) < 1 - 2.8 / W) cut.push(cut.at(-1) + (1 + rng() * 1.1) / W); cut.push(1 - (r % 2 ? 1 : 1.9) / W, 1); for (let c = 0; c + 1 < cut.length; c++) if (cut[c + 1] > cut[c]) b.pushQuad(0, pt(cut[c] + .0025, v + .008), pt(cut[c + 1] - .0025, v + .008), pt(cut[c + 1] - .0025 - rng() * .004, v1 - .008), pt(cut[c] + .0025 + rng() * .004, v1 - .008), tone(c && c < cut.length - 2 ? STONE : 0xafa897, .9 + rng() * .18), nn[f]); v = v1; } }
    // Rim stones and paving lines.
    for (const [x0, x1, z0, z1] of [[-w, w, l - .8, l], [-w, w, -l, -l + .8], [-w, -w + .8, -l + .8, l - .8], [w - .8, w, -l + .8, l - .8]]) b.pushQuad(0, [x0, h + .03, z0], [x1, h + .03, z0], [x1, h + .03, z1], [x0, h + .03, z1], CAP, [0, 1, 0]);
    place(L, { ry: Math.PI / 2 }, L => steps(L.b, -1.5, 1.5, w - .1, w + 5.2, -.4, h + .04, 12));
    // Memorial: three steps, tall tapering shaft between two lower wings, blank plate, urn.
    for (const [r, y0, y1] of [[4.2, h, h + .35], [3.4, h + .35, h + .7], [2.7, h + .7, h + 1.05]]) addBox(b, -r, r, y0, y1, -r - .8, r - .8, r > 4 ? 0xb3ad9f : 0xbdb7a9);
    const y = h + 1.05; addPolyFrustum(b, { cx: 0, cz: -.8, y0: y, y1: y + 8.4, r0: 1.05, r1: .6, sides: 4, hex: 0xc4bfb1 }); addPolyFrustum(b, { cx: 0, cz: -.8, y0: y + 8.4, y1: y + 9.2, r0: .6, r1: .02, sides: 4, hex: 0xc4bfb1 });
    for (const s of [-1, 1]) { b.pushQuad(0, [s * .7, y, -.6], [s * 2.5, y, -.6], [s * 2.5, y + 1.9, -.6], [s * .7, y + 3.4, -.6], 0xb6b0a1, [0, 0, 1]); b.pushQuad(0, [s * .7, y, -1], [s * 2.5, y, -1], [s * 2.5, y + 1.9, -1], [s * .7, y + 3.4, -1], 0xb6b0a1, [0, 0, -1]); b.pushQuad(0, [s * .7, y + 3.4, -1], [s * .7, y + 3.4, -.6], [s * 2.5, y + 1.9, -.6], [s * 2.5, y + 1.9, -1], 0xc4bfb1, [s * .5, 1, 0]); b.pushQuad(0, [s * 2.5, y, -1], [s * 2.5, y, -.6], [s * 2.5, y + 1.9, -.6], [s * 2.5, y + 1.9, -1], 0xb6b0a1, [s, 0, 0]); }
    addBox(b, -.55, .55, y + .5, y + 1.7, -.02, .06, 0x4a4c4b); addBox(b, -.9, .9, y, y + .55, .5, 1.2, 0x8f8a7e); addPolyFrustum(b, { cx: 0, cz: .85, y0: y + .55, y1: y + .95, r0: .16, r1: .3, sides: 8, hex: 0x6f6b62 });
    // Posts and chains round the plinth.
    for (let i = 0; i < 4; i++) { const c = [[-4.8, 4.2], [4.8, 4.2], [4.8, -5.8], [-4.8, -5.8]], p = c[i], q = c[(i + 1) % 4]; addPolyFrustum(b, { cx: p[0], cz: p[1], y0: h, y1: h + .8, r0: .16, r1: .12, sides: 5, hex: 0xb3ad9f }); if (i) ribbon(d, [0, .25, .5, .75, 1].map(t => [p[0] + (q[0] - p[0]) * t, h + .68 - .3 * (1 - (2 * t - 1) ** 2), p[1] + (q[1] - p[1]) * t]), .05, 0x585c5e); }
  });
  // Side enclosure below the base: a low wall of field stones on the inner side.
  const low = [[[-43, -49], [-30, -41.5]], [[-41, -34], [-44, -22]]];
  low.forEach(([p, q], i) => rampartLow(L, p, q, 1.6 - i * .15, 50 + i));
  // Stele of the victory of 1592 on the seaward side.
  const S = { x: -60, z: 28, ry: -.5 }; S.y = +(ground(S.x, S.z) + .2).toFixed(2);
  place(L, S, L => {
    addBox(b, -4, 4, -2.2, .1, -3.4, 4, 0xa59e8e); addBox(b, -2.6, 2.6, .1, .5, -2.2, 1.6, 0xb0a999); addBox(b, -1.9, 1.9, .5, .95, -1.5, .9, 0xb9b3a4); addBox(b, -1.35, 1.35, .95, 1.75, -1, .4, 0x8f8b80);
    addBox(b, -.75, .75, 1.75, 5.2, -.62, .02, 0x6f6e69); b.pushQuad(0, [-.6, 1.95, .035], [.6, 1.95, .035], [.6, 5, .035], [-.6, 5, .035], 0x595a57, [0, 0, 1]); addBox(b, -1.05, 1.05, 5.2, 5.55, -.95, .35, 0xb0a999); addPolyFrustum(b, { cx: 0, cz: -.3, y0: 5.55, y1: 6.1, r0: 1.1, r1: .3, sides: 4, hex: 0xa29b8c });
    for (let i = 0; i < 7; i++) d.pushQuad(0, [-.05, 2.3 + i * .38, .05], [.05, 2.3 + i * .38, .05], [.05, 2.55 + i * .38, .05], [-.05, 2.55 + i * .38, .05], 0xc9c4b4, [0, 0, 1]); steps(b, -1.2, 1.2, 4, 5.2, -1, .1, 3);
    for (const [x, z] of [[-3.7, 3.7], [3.7, 3.7], [3.7, -3.1], [-3.7, -3.1]]) addPolyFrustum(b, { cx: x, cz: z, y0: .1, y1: 1, r0: .17, r1: .13, sides: 5, hex: 0xb3ad9f }); for (const y of [.5, .85]) { ribbon(d, [[-3.7, y, 3.7], [-3.7, y, -3.1], [3.7, y, -3.1], [3.7, y, 3.7]], .05, 0x7d8284); }
  });
  // Board with a blank plan of the fort beside the gate path.
  { const x = 14.5, z = 25, y = ground(x, z); for (const s of [-1, 1]) addBox(b, x - .06, x + .06, y - .5, y + 1.9, z + s * 1.1 - .06, z + s * 1.1 + .06, TIMBER2); addBox(b, x - .05, x + .08, y + .8, y + 1.8, z - 1, z + 1, 0xb9b39f); }

  const r2 = p => p.map(v => +v.toFixed(2)), strip = (pts, side, hs) => pts.slice(1).map((q, i) => { const p = pts[i], k = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / k * side, (q[0] - p[0]) / k * side]; return { pts: [[p[0] + n[0] * 1.2, p[1] + n[1] * 1.2], [q[0] + n[0] * 1.2, q[1] + n[1] * 1.2], [q[0] - n[0] * 2.4, q[1] - n[1] * 2.4], [p[0] - n[0] * 2.4, p[1] - n[1] * 2.4]].map(r2), h: +(Math.max(ground(...p), ground(...q)) + hs).toFixed(1) }; });
  const coll = [...strip(EAST, -1, 1.7), ...strip(SOUTH, -1, 1.8), ...strip(WEST, -1, 1.5), { pts: boxPts(G, -7.6, -2.1, -3.2, 3.2), h: +(gy + 7).toFixed(1) }, { pts: boxPts(G, 2.1, 7.6, -3.2, 3.2), h: +(gy + 7).toFixed(1) }, { pts: boxPts(K, -w - .8, w + .8, -l - .8, l + .8), h: +(ky + h).toFixed(1) }, { pts: boxPts(K, -2.7, 2.7, -3.5, 1.9), h: +(ky + h + 5).toFixed(1) }, { pts: boxPts(S, -1.9, 1.9, -1.5, .9), h: +(S.y + 6).toFixed(1) }];
  return { L, coll, ground, extent: [-88, 88, -72, 72], G, K, S };
}
/** Low wall of field stones, one metre and a half thick, level steps every six metres. */
function rampartLow({ b, d }, p, q, h, seed) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(len / 6), rng = mulberry32(seed);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, c = [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n], y = ground(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t);
    place({ b, d }, { x: c[0], z: c[1], y, ry: Math.atan2(-(q[1] - p[1]), q[0] - p[0]) }, ({ b, d }) => { const w = len / n; addBox(b, 0, w, -1.5, h, -.7, .7, JOINT);
      for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let x = 0; x < w - .1;) { const e = Math.min(w, x + .9 + rng() * .8), k = h / 3; (r === 2 || r === 1 ? b : d).pushQuad(0, [x + .04, r * k + .03, s * .75], [e - .04, r * k + .03, s * .75], [e - .06, (r + 1) * k - .03, s * .73], [x + .06, (r + 1) * k - .03, s * .73], tone(STONE, .88 + rng() * .2), [0, 0, s]); x = e; }
      b.pushQuad(0, [0, h + .03, -.75], [w, h + .03, -.75], [w, h + .03, .75], [0, h + .03, .75], CAP, [0, 1, 0]); }); }
}
