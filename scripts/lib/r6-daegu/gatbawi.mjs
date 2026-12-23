// Gatbawi: seated stone Buddha of Gwanbong with a flat rock on its head, set
// against natural rock above a prayer yard. Plan from an aerial view, form of the
// rocks, hat, cases and altar from a photo (both looked at only). Heights, back side estimated.
import { addBox, addPolyFrustum, createLeveled, ribbon, surface, tube, GLOW, mulberry32 } from '../leveled-kit.mjs';
import { group } from './parts.mjs';
import { ball, loft, mix } from './buddha.mjs';

const G = 0xa39a8a, G2 = 0x92897a, DEEP = 0x676156, ROCK = 0x908778, ROCK2 = 0x736a5d, PAVE = 0xaaa498, IRON = 0x3a3d3c;

/** Weathered boulder: a squared ellipsoid with fixed bumps and darker clefts. */
function rock(B, x, y, z, rx, ry, rz, seed, nu = 12, nv = 8, hex = ROCK) {
  const r = mulberry32(seed), k = Array.from({ length: 6 }, () => [r() * 4 + 1.5, r() * 6.3, r() * 4 + 1, r() * 6.3]);
  const f = (a, e) => k.reduce((s, [m, p, n, q]) => s + Math.sin(Math.round(m) * a + p) * Math.cos(n * e + q), 0) / 6, sg = v => Math.sign(v) * Math.pow(Math.abs(v), .62);
  surface(B, (u, v) => { const a = u * Math.PI * 2, e = (v - .5) * Math.PI, w = 1 + .22 * f(a, e) * Math.cos(e); return [x + sg(Math.cos(e)) * sg(Math.sin(a)) * rx * w, y + sg(Math.sin(e)) * ry * (1 + .1 * f(a, 2) * Math.cos(e)), z + sg(Math.cos(e)) * sg(Math.cos(a)) * rz * w]; }, nu, nv, (u, v) => { const a = u * Math.PI * 2, e = (v - .5) * Math.PI; return mix(hex, ROCK2, Math.max(0, Math.min(1, .35 - f(a, e) * 1.6))); });
}

function figure({ b, d }, y0) {
  const drape = (x, y, c) => { const h = y - y0; if (h > 2.35) return 0; const k = Math.min(1, Math.max(0, (h - .5) / .7)), t = .016 * Math.cos((h + x * .5 * k) * 13); return t * Math.max(0, c) * Math.min(1, (2.35 - h) / .3); };
  const shade = (x, y, c) => mix(mix(G, 0x877f71, Math.max(0, Math.min(.8, .3 + .5 * Math.sin(x * 7.3 + Math.sin(y * 2.1) * 1.4) + (y - y0 - 1.6) * .22))), DEEP, Math.max(0, Math.min(.6, -drape(x, y, c) * 26)));
  // crossed legs, trunk, sloping shoulders and the short neck
  loft(b, [[0, 0, .3, 1.45, 1.0], [.3, 0, .32, 1.55, 1.08], [.62, 0, .26, 1.4, .95], [.9, 0, .08, 1.0, .66], [1.35, 0, -.02, .82, .5], [1.9, 0, -.04, .95, .52], [2.3, 0, -.06, .98, .47], [2.55, 0, -.06, .72, .4], [2.7, 0, -.02, .36, .33], [2.85, 0, 0, .33, .32]].map(r => [r[0] + y0, ...r.slice(1)]), 28, 24, { fold: drape, tint: shade });
  for (const s of [-1, 1]) { ball(b, s * 1.12, y0 + .36, .62, .55, .36, .6, G, 10, 6); ball(b, s * .84, y0 + 2.2, -.04, .37, .37, .36, G, 10, 6); }
  tube(b, [[-.95, .36, 1.12], [-.3, .3, 1.38], [.35, .32, 1.38], [.95, .4, 1.1]].map(p => [p[0], p[1] + y0, p[2]]), .2, G2, { sides: 7 });
  // hem spread over the seat
  for (let i = -6; i <= 6; i++) { const x = i * .2; tube(d, [[x * .95, .2, 1.42 - x * x * .22], [x, -.15, 1.52 - x * x * .2], [x * 1.04, -.5 + Math.abs(i % 2) * .1, 1.5 - x * x * .2]].map(p => [p[0], p[1] + y0, p[2]]), .085, i % 2 ? G : G2, { sides: 5 }); }
  // right hand over the knee with the fingers down, left hand in the lap
  tube(b, [[-.74, 2.44, -.05], [-1.0, 2.14, -.02], [-1.16, 1.7, .05], [-1.2, 1.2, .3], [-1.05, .85, .82]].map(p => [p[0], p[1] + y0, p[2]]), t => t ? .4 - t * .19 : .12, G, { sides: 8 });
  ball(b, -1.02, y0 + .74, 1.02, .17, .1, .2, G, 8, 5); for (let i = 0; i < 4; i++) tube(b, [[-1.13 + i * .075, .74, 1.14], [-1.13 + i * .078, .6, 1.24], [-1.13 + i * .078, .42, 1.24 - i * .005]].map(p => [p[0], p[1] + y0, p[2]]), .037, G, { sides: 5 });
  tube(b, [[.74, 2.44, -.05], [1.0, 2.14, -.02], [1.15, 1.7, .05], [1.08, 1.15, .35], [.45, .82, .85]].map(p => [p[0], p[1] + y0, p[2]]), t => t ? .4 - t * .19 : .12, G, { sides: 8 });
  ball(b, .22, y0 + .78, .98, .3, .09, .17, G, 9, 5); for (let i = 0; i < 4; i++) tube(d, [[.1, .8, .86 + i * .07], [-.12, .81, .88 + i * .07], [-.2, .86, .88 + i * .07]].map(p => [p[0], p[1] + y0, p[2]]), .035, G, { sides: 4 });
  // robe edge across the chest
  for (const [o, B, h] of [[0, b, G2], [.13, d, G2]]) tube(B, [[-.36, 2.6, .24], [-.42, 2.3, .4], [-.33, 2.0, .47], [-.05, 1.8, .5], [.3, 1.9, .49], [.52, 2.2, .43], [.5, 2.55, .28]].map(p => [p[0] * (1 + o * .5), p[1] + y0 - o, p[2]]), o ? .02 : .026, h, { sides: 5 });
  // broad face, solemn eyes, small mouth, long ears, bare head with a low knot
  const H = y0 + 3.32;
  loft(b, [[-.62, 0, .06, .14, .14], [-.54, 0, .05, .34, .32], [-.3, 0, .03, .49, .48], [0, 0, 0, .52, .53], [.25, 0, -.02, .5, .52], [.48, 0, -.03, .38, .4], [.6, 0, -.04, .27, .28], [.72, 0, -.04, .24, .24], [.78, 0, -.04, .1, .1]].map(r => [r[0] + H, ...r.slice(1)]), 18, 12, { tint: (x, y, c) => y > H + .27 + .1 * c ? 0x857e71 : mix(G, G2, .5 + .5 * Math.sin(x * 9 + y * 4)) });
  const on = (x, k = 1) => .53 * Math.sqrt(Math.max(0, 1 - (x / .53) ** 2)) * k;
  for (const s of [-1, 1]) {
    ball(b, s * .53, H - .1, -.02, .05, .34, .12, G2, 7, 6); ball(d, s * .575, H - .05, .01, .02, .2, .06, DEEP, 5, 4);
    const eye = [-.15, -.07, .02, .1, .17].map((t, i) => { const x = s * (.22 + t); return [x, H + .02 + [.0, -.018, -.02, -.01, .015][i], on(x) + .012]; });
    ribbon(b, eye, .03, 0x4f4a41); tube(b, eye.map(p => [p[0], p[1] + .045, p[2] - .012]), .032, G, { sides: 5 }); tube(d, eye.map(p => [p[0], p[1] - .04, p[2] - .012]), .024, G, { sides: 4 });
    tube(b, [-.17, -.06, .06, .18].map((t, i) => { const x = s * (.22 + t); return [x, H + [.1, .16, .17, .12][i], on(x) - .005]; }), .022, G2, { sides: 4 });
  }
  b.pushTri(0, [0, H + .12, .52], [-.095, H - .2, .5], [0, H - .17, .64], G, [-.8, 0, .6]); b.pushTri(0, [0, H + .12, .52], [.095, H - .2, .5], [0, H - .17, .64], G, [.8, 0, .6]); b.pushTri(0, [-.095, H - .2, .5], [.095, H - .2, .5], [0, H - .17, .64], DEEP, [0, -1, 0]);
  ball(b, 0, H - .3, .485, .13, .028, .045, 0x8f8272, 8, 4); ball(b, 0, H - .35, .465, .1, .032, .045, 0x988b7a, 8, 4); ball(d, 0, H + .24, .5, .03, .03, .025, G2, 6, 4);
  for (const y of [-.66, -.58]) tube(d, Array.from({ length: 7 }, (_, i) => { const a = (i / 6 - .5) * 2.4; return [Math.sin(a) * .35, H + y, Math.cos(a) * .35]; }), .018, DEEP, { sides: 4 });
  // The flat natural rock: a level plate about 0.2 m thick, long from side to side, its
  // edge broken into short straight chips, paler where it has split and dark on top.
  const T = H + .56, r = mulberry32(11), N = 17, rim = Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, k = (.9 + r() * .13) * (i === 4 || i === 5 ? .84 : i === 12 ? .88 : 1); return [Math.cos(a) * k * 1.22, Math.sin(a) * k * .98]; });
  const th = rim.map((_, i) => .17 + .05 * Math.sin(i * 1.9)), tip = v => T + v[0] * .035 - v[1] * .02;
  rim.forEach((p, i) => {
    const j = (i + 1) % N, q = rim[j], o = [p[0] + q[0], 0, p[1] + q[1]], P = (v, y, k = 1) => [v[0] * k, tip(v) + y, v[1] * k - .04], face = [0x9b9384, 0x837b6d, 0xa79f8f, 0x746c60][(i * 3) % 4];
    b.pushTri(0, [0, T + .27, -.04], P(p, th[i] + .03, .8), P(q, th[j] + .03, .8), 0x7d7669, [0, 1, 0]);
    b.pushQuad(0, P(p, th[i] + .03, .8), P(q, th[j] + .03, .8), P(q, th[j]), P(p, th[i]), i % 3 ? 0x868072 : 0x726b5f, [o[0] * .1, 1, o[2] * .1]);
    b.pushQuad(0, P(p, th[i]), P(q, th[j]), P(q, .02, .97), P(p, .02, .97), face, o);
    b.pushTri(0, [0, T - .04, -.04], P(p, .02, .97), P(q, .02, .97), DEEP, [0, -1, 0]);
  });
}


/** Broken granite block: ring of plan points raised in uneven courses, flat faces, own tone for each. */
function crag(B, ring, y0, y1, seed, { rows = 3, taper = .82, hex = ROCK, rough = .22, tilt = [0, 0] } = {}) {
  const r = mulberry32(seed), n = ring.length, cx = ring.reduce((s, p) => s + p[0] / n, 0), cz = ring.reduce((s, p) => s + p[1] / n, 0), lv = [];
  for (let j = 0; j <= rows; j++) { const t = j / rows, k = 1 - (1 - taper) * t ** 2; lv.push(ring.map(([x, z]) => { const u = j && j < rows ? (r() - .5) * rough * 2 : (r() - .5) * rough * .6; return [cx + (x - cx) * k + u, y0 + (y1 - y0) * t + (j ? (r() - .5) * rough * 1.6 : 0) + (j === rows ? (x - cx) * tilt[0] + (z - cz) * tilt[1] : 0), cz + (z - cz) * k + u * (r() - .3)]; })); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n, h = mix(hex, r() < .3 ? 0x7b6a58 : ROCK2, r() * .6 + (j ? 0 : .15)); B.pushTri(0, lv[j][i], lv[j][q], lv[j + 1][q], h); B.pushTri(0, lv[j][i], lv[j + 1][q], lv[j + 1][i], mix(h, 0xa8a090, r() * .25)); }
  const top = lv[rows], m = top.reduce((s, p) => s.map((v, k) => v + p[k] / n), [0, .12, 0]); for (let i = 0; i < n; i++) B.pushTri(0, m, top[i], top[(i + 1) % n], mix(hex, 0xa9a192, .3 + r() * .5), [0, 1, 0]);
}
const oval = (x, z, rx, rz, n, turn = 0, s = 1) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, k = 1 + .14 * Math.sin(i * 2.7 + s), u = Math.cos(a) * rx * k, w = Math.sin(a) * rz * k; return [x + u * Math.cos(turn) + w * Math.sin(turn), z - u * Math.sin(turn) + w * Math.cos(turn)]; });

// Local axes: figure at the origin, front +z. World turn 32.7 degrees, read from the edge of the prayer yard.
export const RY = 32.7 * Math.PI / 180, SEAT = 4, YARD = .6;
export const yard = [[11, 10.9], [4, 23.1], [-15.3, 22.6], [-13.2, 11]];
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .93, metal: 0 } }), { b, d } = L;
  group(L, 0, 0, RY, () => {
    // Prayer yard: paving with green mats, retaining wall below, stone rail.
    const Y = YARD, C = [-3.6, 17], inn = yard.map(([x, z]) => [C[0] + (x - C[0]) * .86, C[1] + (z - C[1]) * .84]), P3 = ([x, z], y) => [x, y, z];
    b.pushQuad(0, ...yard.map(p => P3(p, Y)), PAVE, [0, 1, 0]); b.pushQuad(0, ...inn.map(p => P3(p, Y + .05)), 0x376252, [0, 1, 0]);
    yard.forEach((p, i) => { const q = yard[(i + 1) % 4], o = [p[0] + q[0] - 2 * C[0], 0, p[1] + q[1] - 2 * C[1]]; if (i === 3) return;
      for (let k = 0; k < 5; k++) { const y1 = Y - k * 1.5; b.pushQuad(0, P3(p, y1 - 1.5), P3(q, y1 - 1.5), P3(q, y1), P3(p, y1), k % 2 ? 0x8d8679 : 0x968f82, o); }
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(len / 2), at = (t, y) => [p[0] + (q[0] - p[0]) * t, y, p[1] + (q[1] - p[1]) * t];
      for (const y of [.55, 1]) ribbon(b, [at(0, Y + y), at(1, Y + y)], .1, 0x9d978a); for (let k = 0; k <= n; k++) { const [x, , z] = at(k / n, 0); addPolyFrustum(k % 2 ? d : b, { cx: x, cz: z, y0: Y - .1, y1: Y + 1.25, r0: .16, r1: .13, sides: 4, hex: PAVE }); }
      for (let k = 1; k < 7; k++) d.pushQuad(0, at(0, Y - k * .75), at(1, Y - k * .75), at(1, Y - k * .75 + .05), at(0, Y - k * .75 + .05), 0x6d675c, o); });
    // mats laid in rows, seams between them
    for (let i = 1; i < 9; i++) { const f = (e, t) => e[0].map((v, k) => v + (e[1][k] - v) * t), p = f([inn[3], inn[0]], i / 9), q = f([inn[2], inn[1]], i / 9); d.pushQuad(0, [p[0] - .03, Y + .055, p[1]], [q[0] - .03, Y + .055, q[1]], [q[0] + .03, Y + .055, q[1]], [p[0] + .03, Y + .055, p[1]], 0x2f5647, [0, 1, 0]); }
    // Glass cases for small lamps along the rock side, brown frames under a metal roof.
    const run = (x0, x1, z0, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.5), at = (t, y, o = 0) => { const l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l, nz = (x1 - x0) / l; return [x0 + (x1 - x0) * t + nx * o, y, z0 + (z1 - z0) * t + nz * o]; }, H = Y + 2.3;
      b.pushQuad(0, at(0, Y, .7), at(1, Y, .7), at(1, Y + .5, .7), at(0, Y + .5, .7), 0x55463a); b.pushQuad(1, at(0, Y + .5, .68), at(1, Y + .5, .68), at(1, H, .68), at(0, H, .68), 0x33444a); b.pushQuad(0, at(0, H, 1.05), at(1, H, 1.05), at(1, H + .2, 1.05), at(0, H + .2, 1.05), 0x5d4a3b); b.pushQuad(0, at(0, H + .2, 1.05), at(1, H + .2, 1.05), at(1, H + .42, -.5), at(0, H + .42, -.5), 0x6b5746, [0, 1, 0]); b.pushQuad(0, at(0, H, 1.05), at(1, H, 1.05), at(1, H, .6), at(0, H, .6), 0x43372e, [0, -1, 0]);
      for (const t of [0, 1]) b.pushQuad(0, at(t, Y, -.5), at(t, Y, .7), at(t, H + .2, .7), at(t, H + .3, -.5), 0x5d4a3b);
      for (let i = 0; i <= n; i++) b.pushQuad(0, at(i / n - .035 / n * 1.5, Y + .5, .72), at(i / n + .035 / n * 1.5, Y + .5, .72), at(i / n + .035 / n * 1.5, H, .72), at(i / n - .035 / n * 1.5, H, .72), 0x6d5848);
      for (let k = 1; k < 4; k++) { d.pushQuad(0, at(0, Y + .5 + k * .45, .69), at(1, Y + .5 + k * .45, .69), at(1, Y + .54 + k * .45, .69), at(0, Y + .54 + k * .45, .69), 0x6d7f7c); b.pushQuad(GLOW, at(.02, Y + .43 + k * .45, .685), at(.98, Y + .43 + k * .45, .685), at(.98, Y + .49 + k * .45, .685), at(.02, Y + .49 + k * .45, .685), 0x8b7a52); }
      for (let i = 0; i < n * 2; i++) addPolyFrustum(d, { cx: at((i + .5) / n / 2, 0, .3)[0], cz: at((i + .5) / n / 2, 0, .3)[2], y0: H + .3, y1: H + .58, r0: .1, r1: .03, sides: 5, hex: 0xc4bfb2 }); };
    run(-12.6, -1.4, 10.9, 10.9); run(2.2, 10, 10.9, 10.9);
    // Rocks: the sheer block under the figure, the slab behind it, boulders to its right hand side.
    crag(b, [[-2.7, -2], [2.6, -2.2], [3.4, .4], [2.9, 3.1], [.6, 3.6], [-2.1, 3.3], [-3, .6]], -3, SEAT - .15, 5, { rows: 3, taper: .92, hex: 0x958a7b });
    crag(b, [[-2.2, 2.4], [1.4, 2.8], [2.2, 6.2], [1.6, 9.6], [-1, 9.9], [-2.6, 6]], -3, 2.5, 6, { rows: 3, taper: .86, hex: 0x8e8272, tilt: [0, -.2] });
    crag(b, oval(4.8, 4.8, 2.9, 4.4, 9, 0, 2), -4, 2.9, 7, { rows: 3, taper: .74, hex: 0x8d7f6d, tilt: [-.1, -.16] }); crag(b, oval(8, 5.8, 2.2, 3.4, 8, 0, 4), -4, 1.7, 8, { rows: 2, taper: .7, hex: 0x857a6b });
    crag(b, oval(4.9, -.8, 2.3, 1.9, 8, 0, 1), -2, 4.3, 9, { rows: 3, taper: .72, hex: 0x857c6e });
    { // standing slab with a slanting broken top
      const o = [[-2.7, 3.2], [-2.45, 6.1], [-1.2, 7.6], [.5, 8.55], [1.7, 7.6], [3.2, 5], [3.0, 3.2]], zf = y => -1.65 - (y - 3.2) * .14, rr = mulberry32(3), F = (p, k) => [p[0] * (k ? .93 : 1), p[1] - (k ? .25 : 0), zf(p[1]) - k * 1.7], c = [.2, 5.4, zf(5.4) + .12];
      o.forEach((p, i) => { const q = o[(i + 1) % 7], m = [(p[0] + q[0]) / 2 + (rr() - .5) * .2, (p[1] + q[1]) / 2, zf((p[1] + q[1]) / 2) + .04]; for (const [u, v] of [[p, m], [m, q]]) b.pushTri(0, c, u.length > 2 ? u : F(u, 0), v.length > 2 ? v : F(v, 0), mix(0xa09480, 0x8f8473, .2 + rr() * .5), [0, 0, 1]); b.pushQuad(0, F(p, 0), F(q, 0), F(q, 1), F(p, 1), mix(ROCK, ROCK2, rr())); b.pushTri(0, [.2, 5, -4.2], F(p, 1), F(q, 1), ROCK2, [0, 0, -1]); });
    }
    rock(b, -1.9, 3.4, -5.4, 1.9, 2.1, 1.8, 21, 9, 5); rock(b, -9.2, 2.3, -3.6, 1.7, 3.2, 2.1, 22, 9, 5); rock(b, -6.3, 2.6, -.4, 2.3, 2.9, 1.6, 23, 10, 6); rock(b, -15, 1.4, -2, 3.7, 2.7, 2.5, 24, 11, 5); rock(b, -21, .3, -6.4, 2.7, 2.4, 2.5, 25, 9, 5); rock(b, -8.6, .4, 5.6, 2.2, 2.1, 2.2, 26, 9, 5); rock(b, -4.9, .7, 5.4, 1.9, 2.4, 2.3, 27, 9, 5); rock(b, -11.6, .2, 2.2, 2.4, 2.1, 2.1, 28, 9, 5); rock(b, 2.6, 1.2, -5.2, 2.3, 2.6, 1.7, 29, 9, 4);
    // Seat with a trimmed top, the figure, the granite altar with flowers in front of it.
    addPolyFrustum(b, { cx: 0, cz: .15, y0: SEAT - .3, y1: SEAT + .3, r0: 1.8, r1: 1.72, sides: 12, hex: G2 }); figure(L, SEAT + .3);
    addBox(b, -1.1, 1.1, SEAT - .5, SEAT + .55, 2.05, 2.75, 0xc4c0b6); addBox(b, -1.25, 1.25, SEAT + .55, SEAT + .68, 1.95, 2.85, 0xcfcbc1); for (const x of [-.7, 0, .7]) d.pushQuad(0, [x - .3, SEAT - .35, 2.757], [x + .3, SEAT - .35, 2.757], [x + .3, SEAT + .4, 2.757], [x - .3, SEAT + .4, 2.757], 0xaca89d, [0, 0, 1]);
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) ball(i ? d : b, s * (.85 + (i % 2) * .16), SEAT + .92 + i * .05, 2.4 + (i > 1 ? .13 : -.1), .17, .16, .17, [0xa04a52, 0xb8924a, 0x9c5a78, 0xc0b8a8][i], 5, 3); addPolyFrustum(b, { cx: s * .9, cz: 2.4, y0: SEAT + .68, y1: SEAT + .84, r0: .1, r1: .15, sides: 6, hex: 0x8c8a84 }); } addPolyFrustum(b, { cx: 0, cz: 2.4, y0: SEAT + .68, y1: SEAT + .95, r0: .14, r1: .22, sides: 8, hex: 0x6d5f45 });
    // Way up on the north east side, two stone lanterns at the yard corners.
    for (let i = 0; i < 9; i++) addBox(b, 10.2 + i * .34, 10.54 + i * .34, -6, YARD - i * .17, 9.4 - i * .1, 11.2 - i * .1, i % 2 ? PAVE : 0x9c9689);
  });
  return L;
}
const c0 = Math.cos(RY), s0 = Math.sin(RY), W = ([x, z]) => [x * c0 + z * s0, -x * s0 + z * c0], rc = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(W);
export const local = W, plat = [{ pts: yard.map(W), h: YARD }];
export const coll = [{ pts: rc(-3, 3, -4, 3), h: SEAT + 3 }, { pts: rc(-2.4, 9.8, 3, 9.8), h: 2.8 }, { pts: rc(2.6, 7, -2.6, 3), h: 4.2 }, { pts: rc(-12, -2.4, 3.5, 8), h: 2.4 }, { pts: rc(-11, -3, -5.5, 3.5), h: 4.5 }, { pts: rc(-18.5, -11, -4.4, .5), h: 3.8 }, { pts: rc(-23.5, -18.5, -8.6, -4), h: 2.6 }, { pts: rc(-12.6, -1.4, 9.8, 11.7), h: YARD + 2.5 }, { pts: rc(2.2, 10, 9.8, 11.7), h: YARD + 2.5 }];
