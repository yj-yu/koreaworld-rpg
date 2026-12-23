// Gokseong Seomjingang Observatory, 1234 Seomjingang-ro, Gurye. It stands on its
// mapped 242 m2 outline: a west block, an east block and a skewed entrance at the front.
// Sources give a main room with a 600 mm Ritchey-Chretien telescope, a second
// room with medium telescopes and a planetarium with an 8 m screen dome.
// Heights, cladding, openings and which block carries which dome are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(2007, [.55, .5, .42]), id = 'astro-gokseong-seomjingang';
const F = 3.3;               // ground floor; the pivot ground is y = 3
const white = 0xc6c8c5, grey = 0x7f868a, dark = 0x363d45, navy = 0x26344a, frame = 0x4d565c, glass = 0x476173, stone = 0x8e8a82, dome = 0xc9ccca;
const TW = F + 5.9, TE = F + 7.7;                 // parapets of the west and east blocks
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
// Frame on a wall from p to q, seen with p on the left.
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; return Object.assign((u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[1] + uz * u + ux * d], { l }); };
function cassette(g, u0, u1, y0, y1, d, hex, w = 1.5, h = 1.05) {
  const nx = Math.max(1, Math.round((u1 - u0) / w)), ny = Math.max(1, Math.round((y1 - y0) / h)), a = (u1 - u0) / nx, c = (y1 - y0) / ny;
  panel(b, g, u0, u1, y0, y1, d, shade(hex, .55));
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) panel(b, g, u0 + i * a + .012, u0 + (i + 1) * a - .012, y0 + j * c + .012, y0 + (j + 1) * c - .012, d + .012, jitter(b, hex, .04));
}
const courses = (g, u0, u1, y0, y1) => cassette(g, u0, u1, y0, y1, .02, stone, 1.05, .5);
function poly(pts, y, hex) { for (let i = 1; i < pts.length - 1; i++) { const [p, q, r] = [pts[0], pts[i], pts[i + 1]].map(v => [v[0], y, v[1]]); addQuad(b, p, q, r, r, hex); } }

// Blocks: walls face outwards, in plan order.
const W = { x0: -12.1, x1: -2.9, z0: -4.6, z1: 7.1, top: TW }, E = { x0: -2.6, x1: 7.9, z0: -8, z1: 2.8, top: TE };
for (const k of [W, E]) {
  addBox(b, k.x0 + .03, k.x1 - .03, 0, k.top - .5, k.z0 + .03, k.z1 - .03, shade(stone, .5));
  const y = k.top - .55; addQuad(b, [k.x0, y, k.z1], [k.x1, y, k.z1], [k.x1, y, k.z0], [k.x0, y, k.z0], 0x7b7e7b);
  const s = [edge([k.x0, k.z1], [k.x1, k.z1]), edge([k.x1, k.z1], [k.x1, k.z0]), edge([k.x1, k.z0], [k.x0, k.z0]), edge([k.x0, k.z0], [k.x0, k.z1])];
  k.f = s; for (const g of s) {
    courses(g, 0, g.l, 0, F + .5); cassette(g, 0, g.l, F + .5, k.top, 0, white);
    bar(b, g, -.05, g.l + .05, k.top - .02, k.top + .1, -.28, .07, grey); addQuad(b, g(g.l, y, -.26), g(0, y, -.26), g(0, k.top, -.26), g(g.l, k.top, -.26), shade(white, .75));
    bar(b, g, 0, g.l, F + .44, F + .54, 0, .06, grey);
  }
}
const window = (g, u0, u1, y0, y1, cols, rows = 1, lit = .4) => { curtainWall(b, g, u0, u1, y0, y1, { cols, rows, glass, frame, lit, d: .03, bar: .055, depth: .1 }); bar(b, g, u0 - .08, u1 + .08, y0 - .1, y0 - .02, .02, .18, grey); };
// West front: dark panel with the Plough in small lamps, over a strip window.
{ const [f, r, k, l] = W.f; cassette(f, .55, 8.65, F + 2.15, TW - .45, .05, navy, 1.35, .82);
  bar(b, f, .42, 8.78, F + 2.02, F + 2.14, .02, .16, white); bar(b, f, .42, 8.78, TW - .44, TW - .33, .02, .16, white); for (const u of [.42, 8.66]) bar(b, f, u, u + .12, F + 2.02, TW - .33, .02, .16, white);
  const st = [[1.35, 4.7], [2.5, 5], [3.35, 4.55], [4.35, 4.15], [4.6, 3.1], [6.7, 2.95], [6.95, 4.25]].map(([u, y]) => [u + .15, F + y - .1]);
  st.forEach(([u, y], i) => { const n = 8, q = .085; for (let a = 0; a < n; a += 2) { const p = m => { const t = m / n * 2 * Math.PI; return f(u + Math.cos(t) * q * 1.3, y + Math.sin(t) * q * 1.3, .085); }; addQuad(b, f(u, y, .085), p(a), p(a + 1), p(a + 2), 0xf0ead6, GLOW); }
    const e = st[i + 1] || st[3]; const du = e[0] - u, dy = e[1] - y, m = Math.hypot(du, dy), nu = -dy / m * .014, nv = du / m * .014; addQuad(b, f(u + nu, y + nv, .078), f(u - nu, y - nv, .078), f(e[0] - nu, e[1] - nv, .078), f(e[0] + nu, e[1] + nv, .078), 0x8ea0b4); });
  window(f, .9, 8.3, F + .75, F + 1.8, 6, 1, .5); window(l, 2, 5, F + 1, F + 2.4, 3); window(l, 7, 10, F + 1, F + 2.4, 3); window(k, 3, 6.4, F + 1, F + 2.2, 4); window(l, 5.2, 6.6, F + 3.6, F + 4.8, 1); }
// East block: tall glazing in the recess, observation room windows upstairs.
{ const [f, r, k, l] = E.f; curtainWall(b, f, 1, 6.6, F + .04, F + 3, { cols: 5, rows: 1, glass, frame, lit: .7, d: .04, bar: .06, depth: .12 }); curtainWall(b, f, 1, 6.6, F + 3.5, TE - .9, { cols: 5, rows: 2, glass, frame, lit: .4, d: .04, bar: .06, depth: .12 });
  bar(b, f, .7, 7.2, F + 3.02, F + 3.3, .02, .9, white); bar(b, f, .85, 1, F, TE - .75, .02, .3, white); bar(b, f, 6.6, 6.75, F, TE - .75, .02, .3, white); bar(b, f, .85, 6.75, TE - .9, TE - .75, .02, .3, white);
  for (const u of [2, 5.6]) { window(r, u, u + 2.4, F + 1, F + 2.5, 3); window(r, u, u + 2.4, F + 4.5, F + 6, 3); window(k, u + .4, u + 2.6, F + 4.5, F + 6, 3, 1, .3); }
  bar(b, k, 7.6, 8.7, F, F + 2.2, .01, .08, frame); panel(b, k, 7.68, 8.62, F + .05, F + 2.12, .09, 0x6e777a); // service door
  for (let i = 0; i < 9; i++) bar(b, k, .7, 2.1, F + 1 + i * .15, F + 1.09 + i * .15, .02, .07, frame); }
// Skewed entrance pavilion on the mapped outline.
{ const P = [[4.2, 2.8], [5, 9.2], [9.4, 6.7], [7.6, 2.4]], T = F + 3.75, up = P.slice().reverse();
  const s = [edge(P[0], P[1]), edge(P[1], P[2]), edge(P[2], P[3])];
  for (const [i, g] of s.entries()) { courses(g, 0, g.l, 0, F + .02); curtainWall(b, g, .15, g.l - .15, F + .04, T - .5, { cols: i === 1 ? 5 : 5, rows: 2, glass, frame, lit: .65, d: -.05, bar: .06, depth: .12 }); for (const u of [0, g.l - .18]) bar(b, g, u, u + .18, F, T - .5, -.08, .08, white); panel(b, g, 0, g.l, T - .5, T, 0, white); }
  const g = s[1], c = g.l / 2; bar(b, g, c - 1.2, c + 1.2, F, F + 2.6, -.05, .3, frame); for (const k of BOTH) { panel(b, g, c + (k < 0 ? -1.08 : .04), c + (k < 0 ? -.04 : 1.08), F + .08, F + 2.42, .31, 0x8fa3a8, GLOW); bar(b, g, c + k * .17 - .02, c + k * .17 + .02, F + .8, F + 1.5, .31, .38, 0xb4b7b2); }
  panel(b, g, c - 1.08, c + 1.08, F + 1, F + 1.07, .318, 0x5f7f92);
  // Flat roof reaching out over the doors.
  const o = [[3.7, 2.8], [4.4, 10.7], [5.2, 11], [10.9, 7.75], [10.7, 7], [8.7, 2.4]]; poly(o, T + .3, 0x8b8f8d); poly(o.slice().reverse(), T, 0xa9aba6); for (let i = 0; i < 5; i++) panel(b, edge(o[i], o[i + 1]), 0, edge(o[i], o[i + 1]).l, T, T + .3, 0, i < 4 ? white : grey);
  for (const [x, z] of [[5.35, 10.35], [10, 7.75]]) { addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: T, r0: .11, r1: .11, sides: 10, hex: white, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: F + .12, r0: .2, r1: .2, sides: 10, hex: grey }); }
  const v = edge(o[2], o[3]); bar(b, v, .9, 5.7, T + .02, T + .86, .02, .1, navy); signText(b, v, '섬진강천문대', 3.3, T + .17, .55, { d: .115, bucket: GLOW, gap: .22, hex: 0xe9e4d6 }); 
  for (const u of [1.6, 3.3, 5]) { const p = v(u, T - .02, -.8); addQuad(b, [p[0] - .16, p[1], p[2] - .16], [p[0] + .16, p[1], p[2] - .16], [p[0] + .16, p[1], p[2] + .16], [p[0] - .16, p[1], p[2] + .16], 0xffe9c6, GLOW); } }
// Name of the planetarium room on the west side wall, large letters on the east parapet.
signText(b, E.f[1], '섬진강천문대', 5.4, TE - 1.15, .78, { d: .04, hex: 0x2c3947, gap: .3 });

// Domes. A drum, a rail ring, then gores with raised seams.
function domeAt(x, z, y, r, { n = 40, m = 10, seam = 4, drum = 1, slit = null }) {
  addPolyFrustum(b, { cx: x, cz: z, y0: y - drum, y1: y, r0: r + .06, r1: r + .06, sides: n, hex: white, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y - .16, y1: y + .05, r0: r + .2, r1: r + .2, sides: n, hex: grey });
  const P = (i, j, e = 0) => { const a = i / n * 2 * Math.PI, t = j / m * Math.PI / 2; return [x + Math.sin(a) * Math.cos(t) * (r + e), y + .05 + Math.sin(t) * (r + e), z + Math.cos(a) * Math.cos(t) * (r + e)]; };
  for (let i = 0; i < n; i++) { const g = jitter(b, dome, .025); for (let j = 0; j < m; j++) addQuad(b, P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), j % 2 ? g : shade(dome, .97)); }
  for (let i = 0; i < n; i += seam) for (let j = 0; j < m - 1; j++) { const w = .1; addQuad(b, P(i - w, j, .035), P(i + w, j, .035), P(i + w, j + 1, .035), P(i - w, j + 1, .035), shade(dome, .72)); }
  if (slit) { // shutter track over the crown, half open to the sky
    const { a, w } = slit, s = Math.sin(a), c = Math.cos(a), Q = (t, u, e) => { const q = Math.cos(t) * (r + e), v = Math.sin(t) * (r + e); return [x + s * q + c * u, y + .05 + v, z + c * q - s * u]; }, N = 14, t0 = .06, t1 = 1.95;
    for (let i = 0; i < N; i++) { const p = t0 + (t1 - t0) * i / N, q = t0 + (t1 - t0) * (i + 1) / N, open = i > 3 && i < 9;
      addQuad(b, Q(p, -w, open ? .05 : .13), Q(p, w, open ? .05 : .13), Q(q, w, open ? .05 : .13), Q(q, -w, open ? .05 : .13), open ? 0x1d2329 : shade(dome, i % 2 ? .86 : .92));
      for (const k of BOTH) { const o = k * w, e = k * (w + .13); const v = [Q(p, o, .2), Q(p, e, .2), Q(q, e, .2), Q(q, o, .2)]; addQuad(b, ...(k > 0 ? v : v.reverse()), grey); const h = [Q(p, e, -.1), Q(q, e, -.1), Q(q, e, .2), Q(p, e, .2)]; addQuad(b, ...(k > 0 ? h : h.reverse()), shade(grey, .8)); const g = [Q(p, o, .04), Q(p, o, .2), Q(q, o, .2), Q(q, o, .04)]; addQuad(b, ...(k > 0 ? g : g.reverse()), shade(grey, .7)); } }
    // Telescope tube in the opening.
    const e = .88, d0 = Q(e, 0, -1.2), d1 = Q(e, 0, .02); addStrut(b, d0, d1, .34, 0x5b6a78);
  }
}
domeAt(-7.5, 1.25, TW + .35, 4.05, { drum: 1, seam: 2 });
domeAt(3.1, -3.7, TE + 1.15, 3.15, { n: 40, drum: 1.8, slit: { a: .42, w: .72 } });
// Door from the drum to the roof deck, deck rail, telescopes on piers.
{ const g = wallFrame('front', -3.7 + 3.2, 3.1); bar(b, g, -.5, .5, TE - .55, TE + .85, -.1, .12, frame); panel(b, g, -.42, .42, TE - .5, TE + .78, .13, 0x7a8589); }
handrail(b, [[E.x0 + .15, TE + .08, E.z0 + .15], [E.x0 + .15, TE + .08, E.z1 - .15], [E.x1 - .15, TE + .08, E.z1 - .15], [E.x1 - .15, TE + .08, E.z0 + .15]], { h: .75, rails: 2, step: 1.7, r: .025 });
for (const [x, a] of [[-1.1, .5], [6.3, -.4]]) { const y = TE - .55; addPolyFrustum(b, { cx: x, cz: 1.2, y0: y, y1: y + 1.15, r0: .16, r1: .12, sides: 8, hex: grey }); addStrut(b, [x - Math.sin(a) * .5, y + 1.05, .8], [x + Math.sin(a) * .7, y + 1.95, 1.9], .13, 0xd0d1cb); addStrut(b, [x - .3, y + 1.3, 1.2], [x + .3, y + 1.2, 1.2], .05, dark); }

// Plaza with steps, ramp wall, rail, planting, benches, lamps and a name stone.
const PX0 = -13.2, PX1 = 12, PZ = 14.4;
addBox(b, PX0, PX1, 0, F - .02, 2, PZ, shade(stone, .8)); paving(b, PX0 + .02, PX1 - .02, 7.12, PZ - .35, F, { size: 1.5, hex: 0x96928a, bed: false }); paving(b, -2.88, 4.2, 2.82, 7.12, F, { size: 1.45, hex: 0x96928a, bed: false }); paving(b, 9, PX1 - .02, 2.1, 7.12, F, { size: 1.5, hex: 0x96928a, bed: false });
addQuad(b, [4, F - .006, 9.3], [9.6, F - .006, 9.3], [9.6, F - .006, 2], [4, F - .006, 2], 0x8a867e);
addBox(b, PX0, PX1, F - .2, F + .012, PZ - .35, PZ + .06, 0xa8a49a);
for (const [s, h] of [['front', [PX0, PX1]], ['left', [2, PZ]], ['right', [-PZ, -2]]]) { const g = wallFrame(s, s === 'front' ? PZ : s === 'left' ? -PX0 : PX1); if (s === 'front') { cassette(g, h[0], 1.6, 0, F - .2, .02, stone, 1.1, .5); cassette(g, 9.6, h[1], 0, F - .2, .02, stone, 1.1, .5); } else cassette(g, h[0], h[1], 0, F - .2, .02, stone, 1.1, .5); }
for (let k = 0; k < 14; k++) addBox(b, 1.8, 9.4, 0, F - (k + 1) * .165, PZ + k * .32, PZ + (k + 1) * .32, shade(0x9b978e, k % 2 ? 1.05 : .94));
for (const x of [1.95, 5.6, 9.25]) handrail(b, [[x, F, PZ], [x, F - 2.3, PZ + 4.48]], { h: .9, rails: 2, step: 1.6 });
handrail(b, [[PX0 + .15, F, 7.4], [PX0 + .15, F, PZ - .15], [-10.4, F, PZ - .15]], { h: 1.05, rails: 4, step: 1.8, r: .022 }); handrail(b, [[-4.8, F, PZ - .15], [1.7, F, PZ - .15]], { h: 1.05, rails: 4, step: 1.8, r: .022 }); handrail(b, [[9.5, F, PZ - .15], [PX1 - .15, F, PZ - .15], [PX1 - .15, F, 2.3]], { h: 1.05, rails: 4, step: 1.8, r: .022 });
let seed = 11; for (const x of [-10.4, -4.8]) { addBox(b, x - 2, x + 2, F, F + .42, 7.9, 9, 0x77736c); for (let i = 0; i < 4; i++) addBlob(b, { x: x - 1.4 + i * .93, y: F + .62, z: 8.45, rx: .58, ry: .34, rz: .42, midHex: i % 2 ? 0x434d33 : 0x5a573b, jit: .3, seed: seed += 7 }); }
for (const x of [-10.4, -4.8]) { for (let k = 0; k < 3; k++) slab(x - 1, x + 1, F + .42, F + .47, 11.4 + k * .17, 11.54 + k * .17, 0x84644a); for (const s of BOTH) addBox(b, x + s * .75 - .04, x + s * .75 + .04, F, F + .42, 11.42, 11.86, frame); }
for (const [x, z] of [[-12.6, 13.6], [-1.2, 13.6], [11.4, 13.6], [11.4, 3]]) { addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: F + 2.9, r0: .06, r1: .05, sides: 8, hex: frame }); addPolyFrustum(b, { cx: x, cz: z, y0: F + 2.9, y1: F + 3.2, r0: .13, r1: .13, sides: 8, hex: 0xffe9c6, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: F + 3.2, y1: F + 3.27, r0: .2, r1: .14, sides: 8, hex: frame }); }
{ const g = wallFrame('front', 14.3, -7.6); addBox(b, -10.2, -5, F, F + 1.2, 13.9, 14.3, 0x6d6a65); addBox(b, -10.35, -4.85, F, F + .15, 13.8, 14.4, 0x8e8a82); signText(b, g, '곡성섬진강천문대', 0, F + .36, .46, { d: .02, hex: 0xd8d3c5, gap: .16 }); }
await finishModel(b, id, { fine: 1 });
