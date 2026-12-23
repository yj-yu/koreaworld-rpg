// Manseon House, the ski house of the Manseon base at Deogyusan Resort, Muju.
// The mapped 4,161 m2 outline gives a 58 m centre range between two splayed wings,
// about 134 m end to end, with the runs to the south (+Z). The resort is built in a
// Tyrolean manner. After an aerial picture: grey brown shingles, four steep
// cross gables side by side over the middle, four pointed slate roofed bays on
// the slope side, a spired corner tower and broad hipped wings. Storeys, heights,
// walls, balconies, arcades and the ski terrace are estimated.
import { BOTH, GLOW, addBox, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1990), id = 'resort-ski-muju';
const PLASTER = 0xc9c1ae, WOOD = 0x6b4a31, PALEW = 0x8a6444, DARK = 0x3f2d22, STONE = 0x827a6e, ROOF = 0x6a6056, SLATE = 0x4f656c, GLASS = 0x43555c, LITG = 0x8a8c78, GREEN = 0x3d5a48, TRIM = 0xd2cab8;
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; return Object.assign((u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[1] + uz * u + ux * d], { l }); };
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });

// Rubble plinth, window with shutters, segmental arch bay and boarded balcony.
function rubble(g, u0, u1, y0, y1, d = .08, w = 3.1) { panel(b, g, u0, u1, y0, y1, d - .02, shade(STONE, .55)); const ny = Math.max(1, Math.round((y1 - y0) / .95)), h = (y1 - y0) / ny; for (let j = 0; j < ny; j++) { const n = Math.max(1, Math.round((u1 - u0) / w) + (j % 2)), a = (u1 - u0) / n; for (let i = 0; i < n; i++) panel(b, g, u0 + i * a + .025, u0 + (i + 1) * a - .025, y0 + j * h + .025, y0 + (j + 1) * h, d, jitter(b, STONE, .16)); } }
function casement(g, c, y0, y1, w = 1.3, { lit = .4, shut = true, d = .02 } = {}) {
  const on = b.rng() < lit, h = w / 2; panel(b, g, c - h - .09, c + h + .09, y0 - .09, y1 + .09, d, TRIM);
  for (const s of BOTH) panel(b, g, s < 0 ? c - h : c + .03, s < 0 ? c - .03 : c + h, y0, y1, d + .015, on ? LITG : jitter(b, GLASS, .2), on ? GLOW : 0);
  if (shut) panel(b, g, c - h, c + h, y0 + (y1 - y0) * .64, y0 + (y1 - y0) * .64 + .05, d + .025, TRIM); panel(b, g, c - h - .15, c + h + .15, y0 - .22, y0 - .09, d + .02, DARK);
  if (shut) for (const s of BOTH) panel(b, g, c + s * (h + .36) - .24, c + s * (h + .36) + .24, y0 - .05, y1 + .05, d + .02, GREEN);
}
function archBay(g, u0, u1, y0, spring, top, lit = .7) { // glazed recess behind a segmental arch
  const r = (u1 - u0) / 2 - .32, c = (u0 + u1) / 2, rise = top - spring - .35, n = 6, on = b.rng() < lit;
  for (const [p, q] of [[-r, -.04], [.04, r]]) panel(b, g, c + p, c + q, y0, spring, -.28, on ? LITG : jitter(b, GLASS, .2), on ? GLOW : 0); panel(b, g, c - r, c + r, spring, top, -.29, GLASS);
  bar(b, g, c - r, c + r, spring - .06, spring + .06, -.28, -.16, DARK); bar(b, g, c - .05, c + .05, y0, top - .3, -.28, -.18, DARK);
  for (const s of BOTH) { const u = c + s * r; panel(b, g, s < 0 ? u0 : u, s < 0 ? u : u1, y0, top, 0, PLASTER); addQuad(b, ...(s < 0 ? [g(u, y0, 0), g(u, y0, -.28), g(u, spring, -.28), g(u, spring, 0)] : [g(u, y0, -.28), g(u, y0, 0), g(u, spring, 0), g(u, spring, -.28)]), shade(PLASTER, .75)); }
  for (let i = 0; i < n; i++) { const p = i / n * 2 - 1, q = (i + 1) / n * 2 - 1, Y = t => spring + rise * Math.sqrt(1 - t * t); addQuad(b, g(c + p * r, Y(p)), g(c + q * r, Y(q)), g(c + q * r, top), g(c + p * r, top), PLASTER); addQuad(b, g(c + p * r, Y(p), -.28), g(c + q * r, Y(q), -.28), g(c + q * r, Y(q)), g(c + p * r, Y(p)), shade(PLASTER, .6)); }
}
function balcony(g, u0, u1, y, out = 1.3) {
  bar(b, g, u0, u1, y - .22, y, 0, out, WOOD); addQuad(b, g(u1, y - .22, 0), g(u0, y - .22, 0), g(u0, y - .22, out), g(u1, y - .22, out), DARK);
  const n = Math.round((u1 - u0) / 1.08), w = (u1 - u0) / n; for (let i = 0; i < n; i++) panel(b, g, u0 + i * w + .05, u0 + (i + 1) * w - .05, y + .1, y + .86, out - .02, jitter(b, i % 2 ? PALEW : 0x7c5839, .1)); panel(b, g, u0, u1, y, y + .9, out - .06, DARK);
  bar(b, g, u0 - .06, u1 + .06, y + .88, y + 1.02, out - .16, out + .06, WOOD);
  for (const u of [u0, u1]) { const v = [g(u, y, 0), g(u, y, out), g(u, y + .95, out), g(u, y + .95, 0)]; addQuad(b, ...v, PALEW); addQuad(b, ...v.slice().reverse(), PALEW); }
  for (let u = u0 + .8; u < u1; u += 6) addStrut(b, g(u, y - .2, out - .15), g(u, y - 1.1, .05), .08, WOOD);
}

// Gabled range. Local x runs along the ridge, +z is the long front.
function range({ cx, cz, a, X, Z, F, eave, ridge, base, over = 1.7, ends, hip = null }) {
  const ca = Math.cos(a), sa = Math.sin(a), at = (x, y, z) => [cx + x * ca + z * sa, y, cz - x * sa + z * ca], p2 = (x, z) => { const v = at(x, 0, z); return [v[0], v[2]]; };
  const c = [p2(-X, Z), p2(X, Z), p2(X, -Z), p2(-X, -Z)], g = c.map((p, i) => edge(p, c[(i + 1) % 4])), k = (ridge - eave) / Z, ye = eave - over * k;
  for (const e of g) { rubble(e, 0, e.l, base, F + .35); }
  if (hip != null) { // steep hipped roof with a short ridge and a timber eaves board
    const O = over, xo = X + O, zo = Z + O, n = 3, pt = (sx, sz, t) => at(sx * (hip + (xo - hip) * (1 - t)), ye + (ridge - ye) * t + .3, sz * zo * (1 - t));
    for (const [A, B] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) for (let j = 0; j < n; j++) { const q = (u, t) => { const m = pt(...A, t), o = pt(...B, t); return m.map((v, e) => v + (o[e] - v) * u); }, t0 = j / n, t1 = (j + 1) / n; for (let i = 0; i < 6; i++) { const v = [q(i / 6, t0), q((i + 1) / 6, t0), q((i + 1) / 6, t1), q(i / 6, t1)].map((r, e) => e < 2 ? [r[0], r[1] + .06, r[2]] : r); addQuad(b, ...v, jitter(b, ROOF, .1)); } }
    const cc = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, z]) => p2(x * xo, z * zo)); cc.forEach((q, i) => { const e = edge(q, cc[(i + 1) % 4]); bar(b, e, 0, e.l, ye - .1, ye + .36, -.1, .04, WOOD); addStrut(b, pt(...[[-1, 1], [1, 1], [1, -1], [-1, -1]][i], 0), pt(...[[-1, 1], [1, 1], [1, -1], [-1, -1]][i], 1), .14, shade(ROOF, .7)); }); addQuad(b, ...cc.map(([x, z]) => [x, ye, z]).reverse(), PALEW); addStrut(b, at(-hip, ridge + .38, 0), at(hip, ridge + .38, 0), .16, shade(ROOF, .7));
  } else {
  // Roof: shingle strips, underside, bargeboards and ridge.
  const n = Math.round((2 * X + 2 * over) / 2.7), w = (2 * X + 2 * over) / n, xo = -X - over;
  for (const s of BOTH) for (let i = 0; i < n; i++) { const p = xo + i * w, q = p + w; for (let j = 0; j < 2; j++) { const z0 = (Z + over) * (1 - j / 2), z1 = (Z + over) * (1 - (j + 1) / 2), h = z => ridge - z * k + .3, lift = .06; const v = [at(p, h(z0) + lift, s * z0), at(q, h(z0) + lift, s * z0), at(q, h(z1), s * z1), at(p, h(z1), s * z1)]; addQuad(b, ...(s > 0 ? v : v.reverse()), jitter(b, ROOF, .1)); } 
    const u = [at(p, ye, s * (Z + over)), at(q, ye, s * (Z + over)), at(q, eave, s * Z), at(p, eave, s * Z)]; addQuad(b, ...(s > 0 ? u.reverse() : u), PALEW); }
  for (const s of BOTH) { const e = s > 0 ? edge(p2(xo, Z + over), p2(-xo, Z + over)) : edge(p2(-xo, -Z - over), p2(xo, -Z - over)); bar(b, e, 0, e.l, ye - .05, ye + .38, -.1, .04, WOOD); }
  for (const s of BOTH) for (const t of BOTH) { const x = s * (X + over), A = at(x, ye, t * (Z + over)), B = at(x, ridge, 0), A1 = [A[0], A[1] + .42, A[2]], B1 = [B[0], B[1] + .42, B[2]], v = [A, B, B1, A1]; addQuad(b, ...(s * t > 0 ? v : v.reverse()), TRIM); const I = at(s * X, eave, t * Z), J = at(s * X, ridge, 0), m = [A, I, J, B]; addQuad(b, ...(s * t > 0 ? m : m.reverse()), PALEW); }
  addStrut(b, at(xo, ridge + .4, 0), at(-xo, ridge + .4, 0), .16, shade(ROOF, .7));
  // Boarded gable triangles with a timber truss.
  for (const [i, s] of [[1, 1], [3, -1]]) { if (!ends.includes(i)) continue; const e = g[i], m = 14, q = e.l / m, H = u => eave + (Z - Math.abs(u - Z)) * k;
    for (let j = 0; j < m; j++) { const u = j * q; addQuad(b, e(u, eave), e(u + q, eave), e(u + q, H(u + q)), e(u, H(u)), jitter(b, PALEW, .13)); }
    const o = over - .08; addStrut(b, e(Z * .45, eave + Z * .45 * k, o), e(Z * 1.55, eave + Z * .45 * k, o), .13, WOOD); addStrut(b, e(Z, eave + Z * .45 * k, o), e(Z, ridge, o), .13, WOOD); for (const v of BOTH) addStrut(b, e(Z, eave + Z * .48 * k, o), e(Z + v * Z * .28, ridge - Z * .28 * k, o), .1, WOOD); }
  }
  return { at, p2, g, k };
}
const wallBand = (g, u0, u1, y0, y1, hex = PLASTER) => panel(b, g, u0, u1, y0, y1, 0, hex);
const boards = (g, u0, u1, y0, y1) => { const n = Math.round((u1 - u0) / 1.7), w = (u1 - u0) / n; for (let i = 0; i < n; i++) panel(b, g, u0 + i * w + .012, u0 + (i + 1) * w - .012, y0, y1, .01, jitter(b, PALEW, .13)); panel(b, g, u0, u1, y0, y1, 0, DARK); };

// Centre range with arcade, balcony floor and dormers.
const F = 1.8, C = range({ cx: -4.5, cz: 2.4, a: 0, X: 30, Z: 13.2, F, eave: 9.7, ridge: 18.4, base: -2.4, ends: [1, 3] });
{ const [f, r, k, l] = C.g, n = 14, w = f.l / n;
  for (let i = 0; i < n; i++) archBay(f, i * w, (i + 1) * w, F + .02, 4.1, 5.6, .75);
  boards(f, 0, f.l, 5.6, 9.7); balcony(f, 1, 23.6, 6);
  for (let i = 0; i < n; i++) if (i < 5 || i > 11) casement(f, (i + .5) * w, 6.35, 8.4, 1.5, { shut: true, d: .03 });
  wallBand(k, 0, k.l, F, 5.6); boards(k, 0, k.l, 5.6, 9.7); for (let i = 0; i < n; i++) { casement(k, (i + .5) * w, 2.9, 4.5, 1.4, { shut: false }); casement(k, (i + .5) * w, 6.6, 8.4, 1.3, { shut: i % 2 === 0, d: .03 }); }
  for (const g of [r, l]) { wallBand(g, 0, g.l, F, 5.6); boards(g, 0, g.l, 5.6, 9.7); for (const u of [3.4, 9, 17.4, 23]) { casement(g, u, 2.9, 4.5, 1.4, { shut: false }); casement(g, u, 6.6, 8.4, 1.3, { d: .03 }); } for (const u of [9, 13.2, 17.4]) casement(g, u, 10.4, 12.1, 1.3, { shut: false, d: .03 }); }
  // North door under a small roof, towards the road.
  bar(b, k, 27.2, 32.8, F, 5, .02, .3, WOOD); for (let i = 0; i < 4; i++) panel(b, k, 27.5 + i * 1.26, 28.68 + i * 1.26, F + .05, 4.2, .31, LITG, GLOW); bar(b, k, 26.4, 33.6, 5, 5.25, 0, 2.6, ROOF); for (const u of [26.9, 33.1]) bar(b, k, u - .14, u + .14, -1.5, 5, 2.1, 2.38, WOOD); bar(b, k, 26, 34, -2.4, F, 0, 2.6, STONE); for (let i = 0; i < 6; i++) bar(b, k, 26.6, 33.4, -2.4, F - (i + 1) * .3, 2.6 + i * .34, 2.94 + i * .34, i % 2 ? 0x8d867a : 0x857e72);
}
const dbl = (q, hex, k = 0) => { addQuad(b, ...q, hex, k); };
// Four steep cross gables, ridge to ridge, over the middle of the range.
const GX = [-6.3, 0, 6.3, 12.6], HW = 3.15, RY = 22.6, VY = 15.8, ZN = -15.2, ZS = 7.2;
for (const x of GX) {
  const e = edge([x + HW, ZN + 1.2], [x - HW, ZN + 1.2]); // north face, down to the ground
  rubble(e, 0, 2 * HW, -2.4, F + .35); wallBand(e, 0, 2 * HW, F, 5.6); boards(e, 0, 2 * HW, 5.6, VY); addTri(b, e(0, VY), e(2 * HW, VY), e(HW, RY - .15), PALEW); for (const y of [2.8, 6.8, 10.4]) for (const u of [1.7, 4.6]) casement(e, u, y, y + 1.8, 1.3, { shut: false, d: .03 }); casement(e, HW, 13.6, 15.6, 1.5, { shut: false, d: .03, lit: .8 }); casement(e, HW, 17, 18.6, 1, { shut: false, d: .03 }); balcony(e, .3, 2 * HW - .3, 9.9, 1);
  for (const s of BOTH) { const m = 7, z = i => ZN + (ZS - 3 - ZN) * i / m; for (let i = 0; i < m; i++) for (let j = 0; j < 2; j++) { const at = (t, q) => [x + s * HW * (1 - t), VY + (RY - VY) * t, q], v = [at(j / 2, z(i + 1)), at(j / 2, z(i)), at((j + 1) / 2, z(i)), at((j + 1) / 2, z(i + 1))].map((r, k) => k < 2 ? [r[0], r[1] + .05, r[2]] : r); addQuad(b, ...(s > 0 ? v : v.reverse()), jitter(b, ROOF, .09)); }
    // Pointed south end falling to the big slope.
    const tip = [x, 18.4 - (ZS - 1.2) * C.k + .4, ZS + 1.2], a = [x, RY, ZS - 3], c = [x + s * HW, VY, ZS - 3]; addTri(b, ...(s > 0 ? [tip, c, a] : [a, c, tip]), jitter(b, 0x82776a, .05));
    const vg = [[x + s * (HW + .1), VY - .25, ZN], [x, RY - .2, ZN], [x, RY + .28, ZN], [x + s * (HW + .1), VY + .22, ZN]]; addQuad(b, ...(s < 0 ? vg : vg.reverse()), TRIM); const u = [[x + s * HW, VY - .1, ZN], [x, RY - .1, ZN], [x, RY - .1, ZN + 1.3], [x + s * HW, VY - .1, ZN + 1.3]]; addQuad(b, ...(s < 0 ? u.reverse() : u), DARK); }
  addStrut(b, [x, RY + .1, ZN], [x, RY + .1, ZS - 3], .14, shade(ROOF, .7));
}
for (const [x, s] of [[GX[0] - HW, -1], [GX[3] + HW, 1]]) { const g = s < 0 ? edge([x, ZN + 1.2], [x, ZS - 3]) : edge([x, ZS - 3], [x, ZN + 1.2]); boards(g, 0, g.l, 9.7, VY + .1); const q = s < 0 ? 0 : g.l - 3.2; rubble(g, q, q + 3.2, -2.4, F + .3); wallBand(g, q, q + 3.2, F, 9.7); }
// Four bays on the slope side, each under a tall pointed roof of blue slate.
const spindle = (x, z, rx, rz, y0, y1, hex = SLATE, n = 12) => { const P = (i, r, y) => { const t = i / n * 2 * Math.PI, c = Math.cos(t), q = Math.sin(t); return [x + Math.sign(q) * Math.abs(q) ** 1.25 * rx * r, y, z + c * rz * r]; }, R = [[1, y0], [.93, y0 + (y1 - y0) * .22], [.62, y0 + (y1 - y0) * .62], [.02, y1]]; for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) addQuad(b, P(i, ...R[k]), P(i + 1, ...R[k]), P(i + 1, ...R[k + 1]), P(i, ...R[k + 1]), shade(hex, (i % 2 ? .95 : 1.05) + (b.rng() - .5) * .07)); addTri(b, P(i + 1, 1, y0), P(i, 1, y0), [x, y0, z], DARK); } addStrut(b, [x, y1 - .1, z], [x, y1 + 1.3, z], .05, 0xa88f4e); };
GX.forEach((x, i) => { const z0 = 15.6, z1 = 19.2, h = 2.1, W = [[x - h, z0], [x - h, z1 - 1.3], [x - .9, z1], [x + .9, z1], [x + h, z1 - 1.3], [x + h, z0]];
  for (let k = 0; k < 5; k++) { const g = edge(W[k], W[k + 1]), l = g.l; rubble(g, 0, l, -2.4, F + .3); wallBand(g, 0, l, F, 10.4); if (k && k < 4) { for (const [a, c] of [[F + .5, 4.6], [6.3, 9.3]]) { const on = b.rng() < .6; panel(b, g, .16, l - .16, a, c, .02, TRIM); for (const v of [0, 1]) panel(b, g, .26 + v * (l - .46) / 2, .2 + (v + 1) * (l - .46) / 2, a + .1, c - .1, .04, on ? LITG : jitter(b, GLASS, .15), on ? GLOW : 0); } } panel(b, g, 0, l, 5.2, 5.9, .03, WOOD); }
  spindle(x, 15.9, 2.75, 5, 10.2, 18.2); });
// Entrance porch between the two middle bays, with the name of the house.
{ const e = edge([1.2, 19.5], [5.1, 19.5]); slab(1.1, 5.2, 4.7, 5, 15.6, 19.6, WOOD); const g = edge([-1.2, 19.5], [7.5, 19.5]); bar(b, g, 0, 8.7, 4.9, 6.75, -.1, .12, WOOD); signText(b, g, '만선하우스', 4.35, 5.18, 1.25, { d: .14, hex: 0xe2d7b8, bucket: GLOW, w: .13, gap: .32 }); panel(b, edge([7.5, 19.38], [-1.2, 19.38]), 0, 8.7, 4.9, 6.75, 0, DARK); for (const u of [.15, 3.75]) bar(b, e, u - .13, u + .13, F, 4.8, -.3, 0, WOOD); }
// Corner tower with a tall spire, and a small lantern on the west of the ridge.
{ const x = 22.4, z = 12.6, h = 2.5, T = 17, c = [[x - h, z + h], [x + h, z + h], [x + h, z - h], [x - h, z - h]]; for (let k = 0; k < 4; k++) { const g = edge(c[k], c[(k + 1) % 4]); rubble(g, 0, 5, -2.4, F + .3); wallBand(g, 0, 5, F, 13.4); boards(g, 0, 5, 13.4, T); for (const y of [3, 7, 10.6]) casement(g, 2.5, y, y + 1.9, 1.4, { shut: false, d: .03 }); for (const u of [1.5, 3.5]) casement(g, u, 14.3, 16.1, 1.1, { shut: false, d: .03, lit: .8 }); balcony(g, .1, 4.9, 13.5, .8); }
  const S = [[3.4, T - .4], [2.5, T + 1.5], [1.35, T + 6], [.04, T + 11.5]]; for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) { const P = (r, j) => { const t = (j + .5) * Math.PI / 4; const sq = k === 0 && r[0] > 3 ? 1.12 : 1; return [x + Math.sin(t) * r[0] * sq, r[1], z + Math.cos(t) * r[0] * sq]; }; addQuad(b, P(S[k], i), P(S[k], i + 1), P(S[k + 1], i + 1), P(S[k + 1], i), shade(SLATE, i % 2 ? .93 : 1.07)); if (!k) addTri(b, P(S[0], i + 1), P(S[0], i), [x, T - .4, z], DARK); } addStrut(b, [x, T + 11.3, z], [x, T + 13.2, z], .06, 0xa88f4e);
  addBox(b, -17.6, -15, 15.5, 19.6, 1, 3.6, PALEW); spindle(-16.3, 2.3, 2, 2, 19.5, 23, SLATE, 8); for (const x of [-26, -20.6]) { const z = 9.4, y = 18.4 - (z - 2.4) * C.k; addBox(b, x - 1.3, x + 1.3, y - 1, y + 1.7, 5, z, PALEW); panel(b, edge([x - 1.3, z], [x + 1.3, z]), .25, 2.35, y + .35, y + 1.5, .03, LITG, GLOW); for (const s of BOTH) { const q = [[x + s * 1.75, y + 1.35, z + .5], [x, y + 3, z + .5], [x, y + 3, 4], [x + s * 1.75, y + 1.35, 4]]; addQuad(b, ...(s < 0 ? q : q.reverse()), ROOF); addTri(b, ...(s > 0 ? [[x, y + 1.7, z], [x + 1.3, y + 1.7, z], [x, y + 2.9, z]] : [[x - 1.3, y + 1.7, z], [x, y + 1.7, z], [x, y + 2.9, z]]), PALEW); } } }

// Splayed wings: broad chalet gables turned to the south-west and south-east.
function wing(o, end, F, y1, y2) { const W = range(o), n = Math.round(2 * o.X / 5), eave = o.eave;
  W.g.forEach((g, i) => { const long = i % 2 === 0, m = long ? n : 6, w = g.l / m, front = i === end; if (!front) wallBand(g, 0, g.l, F, y1); boards(g, 0, g.l, y1, eave);
    if (front) { for (let j = 0; j < m; j++) archBay(g, j * w, (j + 1) * w, F + .02, F + 2.2, y1, .8); balcony(g, .5, g.l - .5, y1 + .35); for (let j = 0; j < m; j++) casement(g, (j + .5) * w, y1 + .7, y1 + 2.6, 1.5, { d: .03, lit: .5 }); }
    else for (let j = 0; j < m; j++) { const c = (j + .5) * w; casement(g, c, F + 1, F + 2.6, 1.3, { shut: false }); casement(g, c, y1 + .8, y1 + 2.5, 1.3, { shut: j % 2 === 0, d: .03 }); } }); return W; }
wing({ cx: -48.2, cz: -5.6, a: Math.PI / 4, X: 14, Z: 11, F: 4.4, eave: 11.7, ridge: 21.5, base: -.6, ends: [], hip: 3.2 }, 3, 4.4, 8.1);
wing({ cx: 46.8, cz: -1.6, a: -.816, X: 16, Z: 13, F: 1.8, eave: 9.7, ridge: 21, base: -4, ends: [], hip: 3 }, 1, 1.8, 5.6);

// Ski terrace: boarded deck, steps, rails, racks with skis, tables and lamps.
const TZ = 27.4, TX0 = -26.6, TX1 = 24, DY = F - .04; addBox(b, TX0, TX1, -2.4, DY - .04, 15.5, TZ, 0x6f675c); for (let i = 0, n = 16, w = (TZ - 15.6) / n; i < n; i++) for (const [p, q] of [[TX0, -14], [-14, 5], [5, TX1]]) addQuad(b, [p, DY, 15.6 + (i + 1) * w - .03], [q, DY, 15.6 + (i + 1) * w - .03], [q, DY, 15.6 + i * w], [p, DY, 15.6 + i * w], jitter(b, PALEW, .16));
for (let i = 0; i < 7; i++) slab(-3, 9, -2.4, DY - (i + 1) * .16, TZ + i * .36, TZ + (i + 1) * .36, i % 2 ? 0x8d867a : 0x857e72);
handrail(b, [[-3.2, DY, TZ - .1], [TX0 + .1, DY, TZ - .1], [TX0 + .1, DY, 16.5]], { step: 2.4, rails: 2, r: .035, hex: WOOD }); handrail(b, [[9.2, DY, TZ - .1], [TX1 - .1, DY, TZ - .1], [TX1 - .1, DY, 16.5]], { step: 2.4, rails: 2, r: .035, hex: WOOD });
const SKI = [0x8d3a32, 0x2f5674, 0xb8a13f, 0x3d6a55, 0xb9b6ac, 0x5a4470];
for (const x of [-21.5, -16, 11, 18]) { addStrut(b, [x - 1.8, DY + 1.1, 25.6], [x + 1.8, DY + 1.1, 25.6], .06, DARK); for (const s of BOTH) { addStrut(b, [x + s * 1.8, DY, 25.2], [x + s * 1.8, DY + 1.1, 25.6], .05, DARK); addStrut(b, [x + s * 1.8, DY, 26], [x + s * 1.8, DY + 1.1, 25.6], .05, DARK); } for (let i = 0; i < 5; i++) addQuad(b, [x - 1.6 + i * .5, DY + .03, 26.05], [x - 1.48 + i * .5, DY + .03, 26.05], [x - 1.48 + i * .5, DY + 1.72, 25.42], [x - 1.6 + i * .5, DY + 1.72, 25.42], SKI[(i * 5 + x + 40) % 6]); for (let i = 0; i < 5; i++) addQuad(b, [x - 1.48 + i * .5, DY + .03, 26], [x - 1.6 + i * .5, DY + .03, 26], [x - 1.6 + i * .5, DY + 1.72, 25.37], [x - 1.48 + i * .5, DY + 1.72, 25.37], 0x4a4a4a); }
for (const x of [-24, -19, 9, 15.5]) { slab(x - .95, x + .95, DY + .7, DY + .78, 20.6, 21.5, PALEW); for (const s of BOTH) { slab(x - .95, x + .95, DY + .4, DY + .46, 21.05 + s * .8 - .16, 21.05 + s * .8 + .16, PALEW); addStrut(b, [x + s * .7, DY + .7, 21.05], [x + s * .7, DY, 20.4], .05, DARK); addStrut(b, [x + s * .7, DY + .7, 21.05], [x + s * .7, DY, 21.7], .05, DARK); } }
for (const x of [-26, -14, 5, 23]) { addStrut(b, [x, DY, 27], [x, DY + 3.6, 27], .07, DARK); slab(x - .2, x + .2, DY + 3.6, DY + 4.1, 26.8, 27.2, 0xd8c79c, GLOW); slab(x - .3, x + .3, DY + 4.1, DY + 4.2, 26.7, 27.3, DARK); }
// The lowest footing lies 4 m under the drawing's zero: lift all, so y = 0 is the bottom.
for (const k of b.buckets) for (let i = 1; i < k.pos.length; i += 3) k.pos[i] += 4;
await finishModel(b, id, { quantum: .004, fine: 1 });
