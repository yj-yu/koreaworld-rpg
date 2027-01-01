// Gwangju National Museum, main building (1978, Park Chun-myung). A white
// two-storey hall whose tiled roofs only ring the edge: behind them lies a flat
// white roof with plant rooms. In front stand a tall middle roof with gables to
// the sides and two corner roofs with gables to the court, over white columns
// and an upper gallery. The 66 x 48 m plan is the mapped outline. Heights,
// bays and joinery are estimates. Real ground at the pivot is y = 3.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1978, [.7, .56, .34]), id = 'gwangju-national-museum';
const G = 3, F2 = G + 4.7, HEAD = G + 9.5, EAVE = G + 10.5, FLAT = G + 12.6, PAR = G + 13.5;
const white = 0xd9d4c8, cream = 0xc9c2b3, stone = 0xa49e92, dark = 0x394248, tile = 0x3f454c, roll = 0x565d65, lime = 0xd3cfc4, brown = 0x5d4a3c, flat = 0xb9bcbc;
const mix = (p, q, t) => p + (q - p) * t, at3 = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
const face = (hex, want, ...q) => { const e = q[1].map((v, i) => v - q[0][i]), g = q[2].map((v, i) => v - q[0][i]), c = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; if (c[0] * want[0] + c[1] * want[1] + c[2] * want[2] < 0) q.reverse(); (q.length > 3 ? addQuad : addTri)(b, ...q, hex); };

// Tiled slope between an eave line and a top line: concave, with raised cover tiles.
// lift raises the two eave ends the way hanok corners rise.
function tiles(e0, e1, t0, t1, { lift = [0, 0], sag = .1, seg = 3, pitch = 1.25, soffit = 2.6 } = {}) {
  const L = Math.hypot(e1[0] - e0[0], e1[2] - e0[2]), n = Math.max(2, Math.round(L / pitch)), w = .17 / L;
  const P = (u, v, up = 0) => { const p = at3(at3(e0, e1, u), at3(t0, t1, u), v), k = (1 - v) ** 2;
    p[1] += up - Math.sin(v * Math.PI) * sag * Math.abs(t0[1] - e0[1]) + k * (lift[0] * (1 - u) ** 5 + lift[1] * u ** 5); return p; };
  for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, m = (a + c) / 2, hex = jitter(b, roll, .1);
    for (let k = 0; k < seg; k++) { const v = k / seg, z = (k + 1) / seg;
      face(jitter(b, tile, .09), [0, 1, 0], P(a, v), P(c, v), P(c, z), P(a, z));
      for (const s of BOTH) face(hex, [0, 1, 0], P(m + s * w, v, .02), P(m, v, .2), P(m, z, .2), P(m + s * w, z, .02)); }
    const low = (p, d) => [p[0], p[1] - d, p[2]], o = [e0[0] - t0[0], 0, e0[2] - t0[2]], ol = Math.hypot(...o) || 1, inn = p => [p[0] - o[0] / ol * soffit, p[1] - .15, p[2] - o[2] / ol * soffit];
    face(i % 2 ? HUE.makse : 0x5a6067, o, low(P(a, 0), .42), low(P(c, 0), .42), P(c, 0, .05), P(a, 0, .05));
    face(cream, [0, -1, 0], low(P(a, 0), .42), low(P(c, 0), .42), inn(low(P(c, 0), .42)), inn(low(P(a, 0), .42))); }
  return P;
}
// White-jointed ridge along a line of points.
function ridge(pts, w = .5, h = .7) {
  for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, nx = -(q[2] - p[2]) / l * w / 2, nz = (q[0] - p[0]) / l * w / 2;
    const c = (v, s, y) => [v[0] + nx * s, v[1] + y, v[2] + nz * s];
    for (const s of BOTH) { face(lime, [nx * s, 0, nz * s], c(p, s, -.15), c(q, s, -.15), c(q, s, h * .72), c(p, s, h * .72)); face(roll, [nx * s, .3, nz * s], c(p, s * 1.15, h * .72), c(q, s * 1.15, h * .72), c(q, 0, h), c(p, 0, h)); } }
  for (const [p, q] of [[pts[0], pts[1]], [pts.at(-1), pts.at(-2)]]) { const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, d = [p[0] - q[0], 0, p[2] - q[2]].map(v => v / l), c = (s, y) => [p[0] - d[2] * s * w / 2, p[1] + y, p[2] + d[0] * s * w / 2]; face(lime, d, c(-1, -.15), c(1, -.15), c(1, h), c(-1, h)); }
}
const hip = (p, q, l = .9) => ridge([0, .3, .6, .82, 1].map(t => { const v = at3(p, q, t); v[1] += l * Math.max(0, t) ** 5 - Math.sin(t * Math.PI) * .1 * Math.abs(p[1] - q[1]) + .05; return v; }), .46, .58);

// Flat white roof with parapet, raised hall and plant rooms.
const X = 33, Zn = -23.6, Zs = 24, PX = 26, Pn = -18.8, Ps = 8.4;
addBox(b, -PX, PX, EAVE, FLAT, Pn, Ps, flat);
for (const [x0, x1, z0, z1] of [[-PX, PX, Pn, Pn + .45], [-PX, PX, Ps - .45, Ps], [-PX, -PX + .45, Pn + .45, Ps - .45], [PX - .45, PX, Pn + .45, Ps - .45]]) addBox(b, x0, x1, EAVE, PAR, z0, z1, white);
addBox(b, -10.8, 10.8, FLAT, FLAT + 1.5, -14.6, 6, 0xc3c6c6);
for (const s of BOTH) {
  addBox(b, s * 10.8, s * 12.2, FLAT, FLAT + .7, -9, -7.8, flat);
  for (const [x, z, w, d, h] of [[20.6, -14.8, 2, 2.6, 1.7], [18.7, -6, 3.2, 1.5, 1.2], [20.4, 3.6, 1.8, 2.6, 1.7], [15.6, -11.4, .8, 5, .5], [15.6, 1.6, .8, 3.8, .5], [23.6, -1.6, 1.2, 1.2, .9]]) {
    const cx = s * x; addBox(b, cx - w, cx + w, FLAT, FLAT + h, z - d / 2, z + d / 2, 0xc7cac9);
    if (h > 1) for (let i = 0; i < 3; i++) panel(b, wallFrame('front', d / 2, cx, z), -w + .25, w - .25, FLAT + .3 + i * .32, FLAT + .48 + i * .32, .02, 0x6f7577); }
}
// Ring of tiled slopes.
const N0 = [-X, EAVE, Zn], N1 = [X, EAVE, Zn];
tiles(N1, N0, [PX, PAR, Pn], [-PX, PAR, Pn], { lift: [.9, .9], pitch: 2, seg: 2 });
for (const s of BOTH) {
  tiles([s * X, EAVE, Zn], [s * X, EAVE, 13.5], [s * PX, PAR, Pn], [s * PX, PAR, 13.5], { lift: [.9, 0], pitch: 1.6, seg: 2 });
  hip([s * PX, PAR, Pn], [s * X, EAVE, Zn]);
  // Slope between the middle roof and the corner roof.
  tiles([s * 10, EAVE, 21.6], [s * 21, EAVE, 21.6], [s * 9.4, PAR - .1, Ps], [s * 21, PAR - .1, Ps], { sag: .13 });
  // Corner roof, gable to the court.
  const c = s * 25.6, w = 7.4, R = G + 17.3, zg = 17.6, lo = EAVE + 2.05, g = 4.2;
  for (const k of BOTH) {
    const P = tiles([c + k * w, EAVE, Ps + 1], [c + k * w, EAVE, Zs], [c, R, Ps - .2], [c, R, zg], { lift: [0, .9], seg: 4, sag: .16 });
    ridge([.98, .8, .62, .45].map(v => P(1, v, .1)), .5, .62);
    hip([c + k * g, lo + .15, zg + .25], [c + k * w, EAVE, Zs]);
    for (let i = 0; i < 5; i++) { const v = [1, .85, .72, .59, .47, .36], p = P(1, v[i], -.12), q = P(1, v[i + 1], -.12); // brick gable in three panels
      p[2] = q[2] = zg - .22; face(jitter(b, 0x85837d, .08), [0, 0, 1], p, q, [q[0], lo - .4, q[2]], [p[0], lo - .4, p[2]]);
      const a = P(1, v[i], .02), e = P(1, v[i + 1], .02); a[2] = e[2] = zg + .06; face(lime, [0, 0, 1], a, e, [e[0], e[1] - .42, e[2]], [a[0], a[1] - .42, a[2]]); }
  }
  ridge([[c, R + .1, Ps - 1], [c, R, zg - 4], [c, R + .18, zg + .3]], .6, .8);
  tiles([c - w, EAVE, Zs], [c + w, EAVE, Zs], [c - g, lo, zg - .4], [c + g, lo, zg - .4], { lift: [.9, .9] });
}
// Middle roof: ridge across, gables to the sides, rear closed by a white wall.
const RX = 9.7, RZ = 6.6, RY = G + 20.2, W = 13.4, ME = EAVE + .25;
{
  const y = z => { const v = 1 - (z - RZ) / (Zs + .3 - RZ); return ME + (RY - ME) * v - Math.sin(v * Math.PI) * .17 * (RY - ME); };
  const P = tiles([-W, ME, Zs + .3], [W, ME, Zs + .3], [-RX + 1e-3, RY, RZ], [RX, RY, RZ], { lift: [1, 1], sag: .17, seg: 6, pitch: 1.2 });
  ridge([[-RX - .3, RY + .35, RZ], [-RX * .6, RY + .08, RZ], [0, RY, RZ], [RX * .6, RY + .08, RZ], [RX + .3, RY + .35, RZ]], .8, 1.15);
  face(white, [0, 0, -1], [-RX, FLAT, RZ - .4], [RX, FLAT, RZ - .4], [RX, RY + .1, RZ - .4], [-RX, RY + .1, RZ - .4]);
  for (const s of BOTH) { const u = s > 0 ? 1 : 0, side = v => P(u, v, .1);
    ridge([.99, .8, .62, .46].map(side), .55, .7); ridge([.46, .3, .16, .06, 0].map(side), .48, .6);
    const base = PAR - .1, vs = [1, .85, .7, .56, .43, .32]; // brick gable field and white verge
    for (let i = 0; i < 5; i++) { const p = P(u, vs[i], -.1), q = P(u, vs[i + 1], -.1), a = [s * (RX - .45), p[1], p[2]], c = [s * (RX - .45), q[1], q[2]];
      face(jitter(b, 0x85837d, .08), [s, 0, 0], a, c, [c[0], Math.min(base, c[1]), c[2]], [a[0], base, a[2]]);
      face(lime, [s, 0, 0], [p[0] + s * .3, p[1] + .12, p[2]], [q[0] + s * .3, q[1] + .12, q[2]], [q[0] + s * .3, q[1] - .34, q[2]], [p[0] + s * .3, p[1] - .34, p[2]]); }
    face(tile, [s, .5, 0], P(u, .43), P(u, .2), [s * (RX - .3), base - 1.6, P(u, .2)[2]], [s * (RX - .3), base + .2, P(u, .43)[2]]);
  }
}

// Body: ground storey, slab, gallery and upper storey. The front steps back
// between the corner blocks; the entrance lies behind the middle columns.
const bodyZ = 17.4, col = 20.9;
addBox(b, -30, 30, 0, HEAD + 1, -21, bodyZ, cream);
for (const s of BOTH) addBox(b, s * 20.4, s * 30, 0, HEAD + 1, bodyZ, 20, cream);
function storeys(f, u0, u1, n, { door = false, blind = 0, lit = .35, rich = false } = {}) {
  const w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) { const a = u0 + i * w + .42, c = u0 + (i + 1) * w - .42;
    if (door) { for (let k = 0; k < 3; k++) { const p = a + k * (c - a) / 3, q = a + (k + 1) * (c - a) / 3; panel(b, f, p, q, G + .1, F2 - .9, .03, shade(0x6d7f84, .8 + .2 * k), k === 1 ? GLOW : 0); panel(b, f, p - .04, p + .04, G + .1, F2 - .9, .06, dark); } bar(b, f, a, c, G + 2.5, G + 2.62, .02, .1, dark); }
    else if (!(blind && i % blind === 1)) { panel(b, f, a, c, G + .9, F2 - .9, .03, b.rng() < lit ? 0x4d5452 : jitter(b, 0x3b4a51, .15), b.rng() < lit ? GLOW : 0); for (let k = 1; k < (rich ? 4 : 2); k++) { const u = mix(a, c, k / (rich ? 4 : 2)); panel(b, f, u - .05, u + .05, G + .9, F2 - .9, .05, white); } panel(b, f, a, c, G + 2.9, G + 3, .055, white); bar(b, f, a - .1, c + .1, G + .75, G + .9, 0, .14, white); }
    const on = b.rng() < lit; panel(b, f, a, c, F2 + .9, HEAD - .5, .03, on ? 0x4d5452 : jitter(b, 0x343f45, .15), on ? GLOW : 0);
    for (let k = 1; k < (rich ? 4 : 2); k++) { const u = mix(a, c, k / (rich ? 4 : 2)); panel(b, f, u - .05, u + .05, F2 + .9, HEAD - .5, .05, white); } panel(b, f, a, c, HEAD - 1.5, HEAD - 1.4, .055, white); }
  for (let i = 0; i <= n; i++) bar(b, f, u0 + i * w - .3, u0 + i * w + .3, G - .6, HEAD, 0, .24, white);
  bar(b, f, u0, u1, HEAD - .1, HEAD + .55, 0, .32, white);
  bar(b, f, u0, u1, 0, G + .5, 0, .3, stone);
}
const fr = wallFrame('front', 0);
storeys(wallFrame('front', bodyZ), -20.4, -8.4, 3, { rich: true }); storeys(wallFrame('front', bodyZ), 8.4, 20.4, 3, { rich: true }); storeys(wallFrame('front', bodyZ), -8.4, 8.4, 3, { door: true, lit: .7, rich: true });
for (const s of BOTH) { storeys(wallFrame('front', 20), s > 0 ? 20.4 : -30, s > 0 ? 30 : -20.4, 3, { rich: true });
  storeys(wallFrame(s > 0 ? 'right' : 'left', 30, 0, -.5), -20.5, 20.5, 9, { blind: 3 }); }
storeys(wallFrame('back', 21), -30, 30, 13, { blind: 2 });
// Gallery slab, balustrade and the columns under every eave.
function gallery(pts) {
  for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], f = (u, y, o = 0) => [p[0] + d[0] * u - d[1] * o, y, p[1] + d[1] * u + d[0] * o];
    bar(b, f, 0, l, F2 - .55, F2, -2.6, 0, white); bar(b, f, 0, l, F2 + .86, F2 + 1.02, -.2, .04, white); bar(b, f, 0, l, F2 + .1, F2 + .2, -.16, 0, white);
    const n = Math.round(l / .85); for (let k = 0; k <= n; k++) { const u = l * k / n; panel(b, f, u - .11, u + .11, F2 + .18, F2 + .88, k % 4 ? -.05 : .02, cream); if (k % 4 === 0) panel(b, (a, y, o) => f(2 * u - a, y, o), u - .11, u + .11, F2 + .18, F2 + .88, -.16, cream); } }
}
for (const s of BOTH) { const m = [[8.2, 19.4], [19.4, 19.4], [19.4, 22], [31.4, 22], [31.4, -22]].map(([x, z]) => [s * x, z]); gallery(s > 0 ? m : m.reverse()); }
gallery([[31.4, -22], [-31.4, -22]]);
const pillar = (x, z, r, y0 = G - .5, top = HEAD) => {
  addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: y0 + .75, r0: r * 1.5, r1: r * 1.4, sides: 8, hex: stone }); addPolyFrustum(b, { cx: x, cz: z, y0: y0 + .75, y1: top, r0: r, r1: r * .9, sides: r > .5 ? 12 : 8, hex: white, capTop: false });
  // Bracket cluster in dull brown under the beam, as on the real columns.
  addPolyFrustum(b, { cx: x, cz: z, y0: top, y1: top + .35, r0: r * 1.1, r1: r * 1.7, sides: 8, hex: brown, capBot: true }); addPolyFrustum(b, { cx: x, cz: z, y0: top + .35, y1: top + .85, r0: r * 1.8, r1: r * 2.9, sides: 4, angleOff: Math.PI / 4, hex: 0x7a6552, capTop: false, capBot: true });
};
for (const x of [-10.2, -3.6, 3.6, 10.2]) pillar(x, 21.9, .6);
for (const s of BOTH) { for (const x of [20.2, 25.6, 31]) pillar(s * x, 21.6, .42); for (const z of [14, 7, 0, -7, -14, -21.6]) pillar(s * 31, z, .42); }
for (const x of [-20.7, -10.3, 0, 10.3, 20.7]) pillar(x, -21.6, .42);
for (const [x0, x1, z] of [[-10.6, 10.6, 21.9], [-31.4, -19.8, 21.6], [19.8, 31.4, 21.6], [-31.4, 31.4, -21.6]]) addBox(b, x0, x1, HEAD + .55, HEAD + 1.15, z - .3, z + .3, white, 0, { bottom: true });
for (const s of BOTH) addBox(b, s * 30.7, s * 31.3, HEAD + .55, HEAD + 1.15, -21.6, 21.6, white, 0, { bottom: true });
for (let i = 0; i < 7; i++) { const x = -9 + i * 3; addBox(b, x - .16, x + .16, HEAD + .4, HEAD + 1.3, 21.9, 23.3, brown, 0, { bottom: true }); }
for (const x of [-6.9, 0, 6.9]) addPolyFrustum(b, { cx: x, cz: 19.4, y0: HEAD - .9, y1: HEAD - .3, r0: .3, r1: .4, sides: 8, hex: 0xe6d3a4, bucket: GLOW, capBot: true });
// Name board under the middle eave.
const f = wallFrame('front', 22.5); bar(b, f, -3.5, 3.5, HEAD + .15, HEAD + 1.25, 0, .2, 0x2c2d2e); signText(b, f, '국립광주박물관', 0, HEAD + .36, .66, { d: .24, hex: 0xe5dfcf });

// Entrance terrace: steps in the middle and a drive ramp curving up each side.
addBox(b, -12, 12, 0, G + .05, bodyZ, 24.6, 0xa39c8f);
for (let i = 0; i < 7; i++) addBox(b, -8.2, 8.2, 0, G - (i + 1) * .17, 24.6 + i * .36, 24.96 + i * .36, i % 2 ? 0x9c968a : 0xaaa498);
for (const s of BOTH) {
  const n = 9, R = t => { const a = t * 1.05; return [[12 + Math.sin(a) * 15, 20.4 + (1 - Math.cos(a)) * 7.2], [12 + Math.sin(a) * 13.4, 24.8 + (1 - Math.cos(a)) * 6.4]].map(p => [s * p[0], p[1]]); };
  for (let i = 0; i < n; i++) { const [a, c] = R(i / n), [e, g] = R((i + 1) / n), y0 = G + .05 - 1.5 * i / n, y1 = G + .05 - 1.5 * (i + 1) / n, v = (p, y) => [p[0], y, p[1]];
    face(jitter(b, 0xa8a297, .04), [0, 1, 0], v(a, y0), v(c, y0), v(g, y1), v(e, y1)); face(0x8f897d, [0, 0, 1], v(c, 0), v(g, 0), v(g, y1), v(c, y0));
    face(white, [0, 0, 1], v(c, y0), v(g, y1), v(g, y1 + .5), v(c, y0 + .5)); face(white, [0, 1, 0], v(c, y0 + .5), v(g, y1 + .5), [g[0], y1 + .5, g[1] - .3], [c[0], y0 + .5, c[1] - .3]); face(white, [0, 0, -1], [c[0], y0, c[1] - .3], [g[0], y1, g[1] - .3], [g[0], y1 + .5, g[1] - .3], [c[0], y0 + .5, c[1] - .3]); }
  addStrut(b, [s * 2.4, G + .95, 24.7], [s * 2.4, G - .3, 27.1], .035, HUE.steel); for (const [y, z] of [[G, 24.7], [G - 1.2, 27.1]]) addStrut(b, [s * 2.4, y, z], [s * 2.4, y + .95, z], .03, HUE.steel);
  addBox(b, s * 8.2, s * 8.9, 0, G + .35, 24.6, 27.2, stone);
}
await finishModel(b, id, { quantum: .002, fine: 1.2 });
