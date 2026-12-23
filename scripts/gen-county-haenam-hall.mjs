// Haenam County Hall: seven storeys and one basement, 18,597 m2, finished in September 2021 (Haema Architects).
// Plan and roofs follow the mapped outline and the aerial view: a white seven storey office block of seven wide bays with solar panels on the
// roof and two rear towers, a five storey council wing in the east with small staggered windows, a low two storey wing in the west with a lawn
// on its roof, and a broad white stair from the citizens' plaza to a terrace at the second floor. Storey heights and window detail are estimates.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(2021, [.6, .52, .38]), id = 'county-haenam-hall';
const G = 4.1, H1 = 4.6, H = 3.9, F2 = G + H1, TOP = F2 + 6 * H, T5 = F2 + 4 * H; // plaza level, storeys, second floor; y = 0 is buried
const white = 0xdad8d1, off = 0xc6c4bc, grey = 0x9a9b98, glass = 0x46606e, frame = 0x6d7579, dark = 0x3d4448, solar = 0x27313f, stone = 0xaba69b;
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], f = (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d]; f.L = l; return f; };
const pane = (f, u0, u1, y0, y1, d, lit) => { const on = b.rng() < lit; panel(b, f, u0, u1, y0, y1, d, on ? shade(0x8fa2a4, .8 + b.rng() * .35) : jitter(b, glass, .16), on ? GLOW : 0); };
const flat = (pts, y, hex) => addQuad(b, ...pts.map(([x, z]) => [x, y, z]), hex);
// Upstand round a roof: outer face, coping and inner face. pts run front left, front right, back right, back left.
const parapet = (pts, y, up, t = .5, hex = white) => pts.forEach((p, i) => { const f = edge(p, pts[(i + 1) % pts.length]); bar(b, f, 0, f.L, y - .35, y + up, -t, .04, hex); addQuad(b, f(f.L, y, -t), f(0, y, -t), f(0, y + up, -t), f(f.L, y + up, -t), shade(hex, .8)); });
const rect = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
// Solar panels: tilted rows of dark modules.
const array = (x0, x1, z0, z1, y) => { const n = Math.max(1, Math.round((z1 - z0) / 2.1)), d = (z1 - z0) / n, m = Math.max(1, Math.round((x1 - x0) / 4.4)), w = (x1 - x0) / m; for (let j = 0; j < n; j++) { const a = z0 + j * d, c = a + d * .86; for (let i = 0; i < m; i++) addQuad(b, [x0 + i * w + .05, y + .35, c], [x0 + (i + 1) * w - .05, y + .35, c], [x0 + (i + 1) * w - .05, y + .95, a], [x0 + i * w + .05, y + .95, a], jitter(b, solar, .14)); addQuad(b, [x1, y + .05, a], [x0, y + .05, a], [x0, y + .95, a], [x1, y + .95, a], 0x737a7e); } };
// Plain storeys of the sides and back: a white wall with grouped windows.
function wall(f, u0, u1, y0, y1, { w = 4.2, share = .62, lit = .28, hex = white, first = y0, h = H, sill = 1.05, head = .75 } = {}) {
  panel(b, f, u0, u1, y0, y1, 0, hex); const n = Math.max(1, Math.round((u1 - u0) / w)), W = (u1 - u0) / n;
  for (let y = first; y < y1 - 2.5; y += h) for (let i = 0; i < n; i++) { const a = u0 + (i + .5 - share / 2) * W, c = a + share * W, m = (a + c) / 2; pane(f, a, c, y + sill, y + h - head, .02, lit); panel(b, f, m - .04, m + .04, y + sill, y + h - head, .035, frame); bar(b, f, a - .12, c + .12, y + sill - .14, y + sill, 0, .16, shade(hex, .92)); panel(b, f, a, c, y + h - head, y + h - head + .16, .012, shade(hex, .6)); if (i === 0) panel(b, f, u0, u1, y - .03, y + .03, .012, shade(hex, .78)); }
}

// Office block.
const X0 = -38.9, X1 = 21.3, Zf = 6.5, Zb = -12.4, front = edge([X0, Zf], [X1, Zf]), bays = 7, B = front.L / bays;
addBox(b, X0 + .5, X1 - .5, F2 + H - .4, TOP, Zb + .1, Zf - 1.4, 0x8b8b87); addBox(b, X0 + .5, X1 - .5, 0, F2 + H, Zb + .1, Zf - 2.7, 0x8b8b87); flat(rect(X0, X1, Zb, Zf), TOP + .02, grey);
for (let i = 0; i < bays; i++) {
  const a = i * B, c = a + B, low = i === 0 ? G : F2; // the west wing hides the foot of the first bays
  for (const [p, q] of [[a, a + .55], [c - .55, c]]) { const side = p === a; panel(b, front, p, q, F2 + H - .4, TOP + 1.15, 0, white); const u = side ? q : p, v = [front(u, F2 + H - .4, 0), front(u, F2 + H - .4, -1.3), front(u, TOP - .6, -1.3), front(u, TOP - .6, 0)]; addQuad(b, ...(side ? v : v.reverse()), off); }
  panel(b, front, a + .55, c - .55, TOP - .6, TOP + 1.15, 0, white); addQuad(b, front(a + .55, TOP - .6, 0), front(a + .55, TOP - .6, -1.3), front(c - .55, TOP - .6, -1.3), front(c - .55, TOP - .6, 0), 0xa3a19a); // deep head
  addQuad(b, front(a + .18, TOP + 1.15, 0), front(c - .18, TOP + 1.15, 0), front(c - .18, TOP + 1.15, -.7), front(a + .18, TOP + 1.15, -.7), white); addQuad(b, front(c - .18, TOP, -.7), front(a + .18, TOP, -.7), front(a + .18, TOP + 1.15, -.7), front(c - .18, TOP + 1.15, -.7), off);
  panel(b, front, c - .06, c + .06, F2 + H - .4, TOP + 1.15, .012, 0x86867f); // shadow joint between bays
  for (let k = 1; k < 6; k++) { const y = F2 + k * H, n = 4, w = (B - 1.1) / n; bar(b, front, a + .55, c - .55, y - .4, y + .85, -1.3, -.55, white); for (let j = 0; j < n; j++) { const p = a + .55 + j * w; pane(front, p, p + w, y + .85, y + H - .4, -1.28, .3); if (j) bar(b, front, p - .05, p + .05, y + .85, y + H - .4, -1.28, -1.1, frame); } if (k % 2) panel(b, front, a + .55 + w * (i % 3), a + .55 + w * (i % 3 + 1), y + .85, y + H - .4, -1.2, 0xb7b9b4); }
}
{ // The two public floors: glass set back behind round columns.
  const D = -2.6, n = 21, W = front.L / n; addQuad(b, front(0, F2 + H - .4, D), front(front.L, F2 + H - .4, D), front(front.L, F2 + H - .4, 0), front(0, F2 + H - .4, 0), 0xb0aea6); bar(b, front, 0, front.L, F2 - .5, F2 + .05, D, -.2, white);
  for (let i = 0; i < n; i++) { const a = i * W; if (a + W < 24 && i < 7) { pane(front, a, a + W, F2 + .1, F2 + H - .4, D, .4); continue; } for (const [y0, y1] of [[G + .1, F2 - .5], [F2 + .1, F2 + H - .4]]) { pane(front, a, a + W, y0, y1, D, .5); panel(b, front, a - .05, a + .05, y0, y1, D + .05, frame); panel(b, front, a, a + W, y0 + 2.5, y0 + 2.58, D + .05, frame); } }
  for (let i = 0; i <= bays; i++) { const p = front(Math.min(front.L - .5, Math.max(.5, i * B)), 0, -.55); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: G - .5, y1: F2 + H - .3, r0: .42, r1: .42, sides: 10, hex: white, capTop: false }); }
  for (const [y, u0] of [[F2 + .1, 32.4], [G + .1, 47.5]]) for (let i = 0; i < 3; i++) { const u = u0 + i * 2; bar(b, front, u - .9, u + .9, y, y + 2.5, D + .06, D + .14, dark); panel(b, front, u - .8, u + .8, y + .06, y + 2.42, D + .15, 0x93a7aa, GLOW); panel(b, front, u - .02, u + .02, y, y + 2.5, D + .16, dark); }
}
{ // Sides, back and rear towers.
  const W = edge([-39.4, -22.4], [X0, Zf]), E = edge([X1, Zf], [X1, -19.7]); wall(W, 0, W.L, 0, TOP, { first: G + H1, w: 5.8 }); wall(E, 0, E.L, 0, TOP, { first: F2, w: 6.4 });
  wall(edge([2.8, Zb], [-19.7, Zb]), 0, 22.5, 0, TOP, { first: G + .4, w: 3.75, share: .7 });
  for (const [x0, x1, z] of [[-39.4, -19.7, -22.4], [2.8, X1, -19.7]]) { addBox(b, x0 + .3, x1 - .3, 0, TOP, z + .3, Zb + .5, 0x8b8b87); flat(rect(x0, x1, z, Zb + .1), TOP + .02, grey); const f = edge([x1, z], [x0, z]); wall(f, 0, f.L, 0, TOP, { first: G + .4, w: 4.9, share: .5 }); }
  for (const f of [edge([-19.7, Zb], [-19.7, -22.4]), edge([2.8, -19.7], [2.8, Zb])]) wall(f, 0, f.L, 0, TOP, { first: F2, w: 5, share: .35 });
  for (const f of [W, E, edge([X1, -19.7], [2.8, -19.7]), edge([2.8, -19.7], [2.8, Zb]), edge([2.8, Zb], [-19.7, Zb]), edge([-19.7, Zb], [-19.7, -22.4]), edge([-19.7, -22.4], [-39.4, -22.4])]) { bar(b, f, 0, f.L, TOP - .3, TOP + 1.15, -.7, .04, white); addQuad(b, f(f.L, TOP, -.7), f(0, TOP, -.7), f(0, TOP + 1.15, -.7), f(f.L, TOP + 1.15, -.7), off); }
  const y = TOP + .04; array(-37.6, -15.4, -2.2, 5, y); array(-14.4, 13.2, -2.2, 5, y); array(14.4, 20.2, -2.2, 5, y); array(-38.1, -29.4, -11.2, -3.4, y); array(-38.1, -29.4, -20.6, -12.4, y); array(9.8, 20.2, -10.6, -3.4, y); array(4.2, 9.2, -18.4, -13.2, y);
  addBox(b, -27.8, -21, TOP, TOP + 2.4, -20.8, -13.6, off); addBox(b, 0, 8.6, TOP, TOP + 2.6, -10.8, -4, off); addBox(b, 11, 20, TOP, TOP + 1.7, -18.6, -12, 0xa9aaa6);
  for (let i = 0; i < 14; i++) { const x = -27 + (i % 7) * 3.7, z = -10.4 + (i > 6 ? 3.9 : 0); addBox(b, x - 1, x + 1, TOP, TOP + 1.1 + (i % 3) * .25, z - .8, z + .8, jitter(b, 0x868c8e, .1)); if (i % 2) addPolyFrustum(b, { cx: x, cz: z, y0: TOP + 1, y1: TOP + 1.65, r0: .5, r1: .5, sides: 8, hex: 0x5b6265 }); }
}

// Glazed link and the council wing with its field of small windows.
{ const f = edge([X1, 2.6], [28.4, 2.6]), k = edge([28.4, Zb], [X1, Zb]); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { pane(f, i * f.L / 4, (i + 1) * f.L / 4, G + .3 + j * 4, G + 4.1 + j * 4, 0, .4); pane(k, i * k.L / 4, (i + 1) * k.L / 4, G + .3 + j * 4, G + 4.1 + j * 4, 0, .3); } for (const e of [f, k]) for (let j = 0; j < 5; j++) bar(b, e, 0, e.L, G + j * 4, G + .3 + j * 4, 0, .12, off); addBox(b, X1, 28.4, 0, G + .1, Zb, 2.6, stone); flat(rect(X1, 28.4, Zb, 2.6), G + 16.4, 0x7f8482); parapet(rect(X1, 28.4, Zb, 2.6), G + 16.4, .7, .3); }
const Y0 = 28.4, Y1 = 60.2, cf = edge([Y0, 6.4], [Y1, 6.4]);
addBox(b, Y0 + .4, Y1 - .4, 0, T5, Zb + .1, 3.6, 0x8b8b87);
{ const n = 20, w = cf.L / n; panel(b, cf, 0, cf.L, F2 - .4, T5 + 1.2, 0, white); addQuad(b, cf(0, F2 - .4, -2.8), cf(cf.L, F2 - .4, -2.8), cf(cf.L, F2 - .4, 0), cf(0, F2 - .4, 0), 0xa9a79f);
  for (let k = 0; k < 6; k++) for (let i = 0; i < n; i++) { if (k < 2 && i > 5 && i < 9) continue; const u = (i + .5 + (k % 2 ? .28 : -.22)) * w, y = F2 + .55 + k * 2.6; pane(cf, u - .38, u + .38, y, y + 1.45, .02, .3); bar(b, cf, u + .38, u + .5, y, y + 1.45, 0, .1, off); }
  for (let i = 0; i < 10; i++) { pane(cf, i * cf.L / 10, (i + 1) * cf.L / 10, G + .2, F2 - .4, -2.8, .4); panel(b, cf, i * cf.L / 10 - .06, i * cf.L / 10 + .06, G, F2 - .4, -2.75, frame); if (i % 2 === 0) { const p = cf(i * cf.L / 10 + .6, 0, -.5); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: G - .5, y1: F2 - .3, r0: .33, r1: .33, sides: 8, hex: white, capTop: false }); } }
  bar(b, cf, 9.4, 14.6, F2 - 1.25, F2 - .4, .02, 1.6, white); signText(b, cf, '해남군의회', 12, F2 - 1.08, .56, { d: 1.63, hex: dark, gap: .2 }); for (const s of BOTH) panel(b, cf, 12 + s * 1.1 - .95, 12 + s * 1.1 + .95, G + .15, G + 2.6, -2.7, 0x93a7aa, GLOW);
  const er = edge([Y1, 6.4], [Y1, Zb]), ek = edge([Y1, Zb], [Y0, Zb]), ew = edge([Y0, Zb], [Y0, 6.4]); wall(er, 0, er.L, 0, T5 + 1.2, { first: G + .4, w: 3.2, share: .3 }); wall(ek, 0, ek.L, 0, T5 + 1.2, { first: G + .4, w: 4, share: .45 }); wall(ew, 0, ew.L, G + 4, T5 + 1.2, { first: T5 - 3.9, w: 6 });
  flat(rect(Y0, Y1, Zb, 6.4), T5 + .02, 0xb7ac98); for (const f of [cf, er, ek, ew]) { addQuad(b, f(0, T5 + 1.2, 0), f(f.L, T5 + 1.2, 0), f(f.L - .5, T5 + 1.2, -.5), f(.5, T5 + 1.2, -.5), white); addQuad(b, f(f.L, T5, -.5), f(0, T5, -.5), f(0, T5 + 1.2, -.5), f(f.L, T5 + 1.2, -.5), off); }
  array(51, 59.4, -10.8, 4.6, T5 + .04); addBox(b, 50.2, 50.6, T5, T5 + 1, Zb + .5, 6, white); addBox(b, 31, 38, T5, T5 + 2.6, -11.4, -6.6, off);
  for (let i = 0; i < 8; i++) { const x = 31 + (i % 4) * 4.6, z = i > 3 ? 3.4 : -1.4; addBox(b, x - 1.7, x + 1.7, T5, T5 + .5, z - .8, z + .8, 0x7d6a58); addPolyFrustum(b, { cx: x + (i % 2 ? .6 : -.5), cz: z, y0: T5 + .45, y1: T5 + 1.15, r0: .75, r1: .3, sides: 6, hex: jitter(b, 0x6b6a44, .2) }); } }

// Low west wing: white walls folding out to the street corner, a lawn and a pale terrace on top.
{ const P = [[-51.6, 19.7], [-10.6, 6.5], [X0, -7], [-60.1, -8.5]], A = P[0], C = P[1], T = F2 + H + .4, f = edge(A, C), l = edge(P[3], A), k = edge([X0, -7.5], P[3]);
  for (const [e, L] of [[l, l.L], [k, k.L]]) wall(e, 0, L, 0, T, { first: G + .3, w: 4.6, share: .6, h: 4.2 });
  const n = 14, w = f.L / n; panel(b, f, 0, f.L, 0, G + .3, 0, stone); for (let i = 0; i < n; i++) { pane(f, i * w, (i + 1) * w, G + .3, T - 1.5, -.5, .45); bar(b, f, i * w - .06, i * w + .06, G + .3, T - 1.5, -.5, -.2, frame); } bar(b, f, 0, f.L, F2 - .35, F2 + .1, -.5, -.05, white); bar(b, f, 0, .5, G, T - 1.4, -.5, .02, white);
  bar(b, f, 0, f.L, T - 1.5, T + 1.1, -1.2, .02, white); addQuad(b, f(f.L, T, -1.2), f(0, T, -1.2), f(0, T + 1.1, -1.2), f(f.L, T + 1.1, -1.2), off);
  for (const e of [l, k]) { bar(b, e, 0, e.L, T - .3, T + 1.1, -.9, .02, white); addQuad(b, e(e.L, T, -.9), e(0, T, -.9), e(0, T + 1.1, -.9), e(e.L, T + 1.1, -.9), off); }
  flat([A, C, [X0, 6.4], [-56.4, 4.6]], T, 0xc0b39c); flat([[-56.4, 4.6], [X0, 6.4], P[2], P[3]], T, 0xc0b39c); flat([[-56, 3.6], [-41.6, -.4], [-41.6, -6.8], [-59, -7.4]], T + .14, 0x5d7040); { const e = edge([-56, 3.6], [-41.6, -.4]); bar(b, e, 0, e.L, T, T + .55, -.4, .1, 0x8a7a63); }
  for (let i = 0; i < 4; i++) addBox(b, -48 + i * 5.2, -46 + i * 5.2, T, T + .45, 6 - i * .4, 6.6 - i * .4, 0x94785a); }

// White stair from the plaza to the terrace in front of the second floor.
{ const x0 = -12.4, x1 = -.6, z0 = 17.2, n = 26, tr = .58, rise = (F2 - G) / n; addBox(b, x0, x1 + 4.6, F2 - .5, F2, Zf - 2.4, z0, 0xb5aa95, 0, { bottom: true });
  for (let i = 0; i < n; i++) { const y = F2 - (i + 1) * rise, z = z0 + i * tr, land = i === 12 ? 0 : 0; addQuad(b, [x0, y + land, z + tr], [x1, y, z + tr], [x1, y, z], [x0, y, z], i % 2 ? 0xd6d3ca : 0xcdcac1); addQuad(b, [x0, y, z], [x1, y, z], [x1, y + rise, z], [x0, y + rise, z], 0xb0ada4); }
  const ze = z0 + n * tr; for (const [x, s] of [[x0, -1], [x1, 1]]) { const v = [[x, G - 1, z0], [x, G - 1, ze], [x, G + .75, ze], [x, F2 + .75, z0]], o = v.map(p => [p[0] + s * .35, p[1], p[2]]); addQuad(b, ...(s < 0 ? o : o.slice().reverse()), white); addQuad(b, ...(s < 0 ? v.slice().reverse() : v), off); const q = [v[3], v[2], o[2], o[3]]; addQuad(b, ...(s < 0 ? q.slice().reverse() : q), white); addBox(b, Math.min(x, x + s * .35), Math.max(x, x + s * .35), G - 1, G + .75, ze - .02, ze + .3, white); addStrut(b, [x + s * .17, F2 + 1.05, z0], [x + s * .17, G + 1.05, ze], .04, frame); }
  handrail(b, [[-6.5, F2 - .2, z0 + .3], [-6.5, G + .02, ze - .3]], { h: 1, rails: 2, step: 3 }); panel(b, wallFrame('left', -x0), Zf, z0, F2 - .5, F2 + 1.05, .01, white); addQuad(b, [x0 + .3, F2, z0], [x0 + .3, F2, Zf], [x0 + .3, F2 + 1.05, Zf], [x0 + .3, F2 + 1.05, z0], off); addQuad(b, [x0, F2 + 1.05, z0], [x0 + .3, F2 + 1.05, z0], [x0 + .3, F2 + 1.05, Zf], [x0, F2 + 1.05, Zf], white);
  handrail(b, [[x1 + .35, F2, z0 - .1], [x1 + 4.5, F2, z0 - .1], [x1 + 4.5, F2, Zf - .3]], { h: 1.1, rails: 4, step: 1.6 });
  for (const [x, z] of [[-11.9, 9], [-11.9, 13], [-11.9, 16.7], [3.6, 9.4], [3.6, 16.6]]) addPolyFrustum(b, { cx: x, cz: z, y0: G - .6, y1: F2 - .4, r0: .3, r1: .3, sides: 8, hex: white, capTop: false });
  const f = wallFrame('front', 16.9, -6.5); for (let i = 0; i < 4; i++) pane(wallFrame('left', 11.6), 7.4 + i * 2.3, 9.6 + i * 2.3, G + .1, F2 - .6, 0, .5);
  paving(b, -15, 26, ze, ze + 2.6, G + .05, { size: 2.6, hex: 0xaea692 }); }

// Kerb and trunk guard of the old pine in the yard, lamps, flag poles and the name stone.
addPolyFrustum(b, { cx: 9.8, cz: 20.2, y0: G - .5, y1: G + .4, r0: 4.6, r1: 4.6, sides: 18, hex: 0x9b9587 }); addPolyFrustum(b, { cx: 9.8, cz: 20.2, y0: G + .38, y1: G + .43, r0: 4.2, r1: 4.2, sides: 18, hex: 0x5f6040 });
for (const [x, z] of [[-14.4, 31.4], [1.6, 31.4], [22, 24], [34, 14], [48, 14]]) { addStrut(b, [x, G - .3, z], [x, G + 4.4, z], .06, dark); addBox(b, x - .5, x + .5, G + 4.4, G + 4.5, z - .13, z + .13, dark); addBox(b, x - .42, x + .42, G + 4.34, G + 4.4, z - .09, z + .09, 0xe8dab6, GLOW, { bottom: true }); }
for (const x of [20, 22.2, 24.4]) { addBox(b, x - .3, x + .3, G - .2, G + .35, 29.7, 30.3, 0x98948a); addStrut(b, [x, G + .3, 30], [x, G + 9, 30], .055, 0xaeb2b3); }
{ const f = wallFrame('front', 31.3, 8); addBox(b, 4.4, 11.6, G - .4, G + .3, 30.4, 31.8, 0x8f897c); addBox(b, 5, 11, G + .3, G + 1.7, 30.7, 31.3, 0xb3ada0); signText(b, f, '해남군청', 0, G + .56, .9, { d: .02, hex: 0x3b3833, gap: .35 }); }
signText(b, front, '해남군청', 4.45 * B, TOP - .36, 1.36, { d: .03, hex: 0x34506a, w: .13, gap: .25 });
await finishModel(b, id, { quantum: .002, fine: 1 });
