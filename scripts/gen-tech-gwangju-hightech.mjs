// Head office of the Gwangju Technopark, 333 Cheomdan Gwagi-ro, in the Gwangju high-tech industrial complex.
// Published: head office of 4 floors over 1 basement, 6,911 square metres, on a 99,174 square metre site of twelve buildings.
// The plan is a mapped outline on that site: a 68 m slab whose east end swells into a hall towards the street. That this outline
// is the head office, and the facade, storey heights, roof and entrance, are estimates. Ground is y = 3.5 at the pivot.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(333, [.62, .62, .56]), id = 'tech-gwangju-hightech', G = 3.5, F = G + .45, H = [4.5, 3.9, 3.9, 3.9], TOP = F + 16.2;
const WHITE = 0xc3c4bf, GREY = 0x7b8385, DARK = 0x343c42, GLASS = 0x47616d, STONE = 0x85807a, STEEL = 0x8b9396, BLUE = 0x3e5f78;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
// Mapped corners, front (south) side first, then round by the east hall. The hall corner is rounded.
const arc = (p, q, r, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(k => u * u * p[k] + 2 * u * t * q[k] + t * t * r[k]); });
const hall = arc([26.4, 10.4], [28.4, 22.6], [36, 21.7], 9).concat(arc([36.6, 21.4], [42.6, 14], [36.3, -7.7], 11).slice(1));
const plan = [[-41.9, 10.3], ...hall, [6.8, -8.6], [7.2, -14.9], [-5.1, -15.2], [-5.4, -9.3], [-46.4, -9.3]], N = plan.length, hallN = hall.length;
const edge = (pl, i) => { const [x0, z0] = pl[i], [x1, z1] = pl[(i + 1) % pl.length], l = Math.hypot(x1 - x0, z1 - z0) || 1, a = (x1 - x0) / l, c = (z1 - z0) / l; return Object.assign((u, y, d = 0) => [x0 + a * u - c * d, y, z0 + c * u + a * d], { l, n: [-c, a] }); };
const off = (pl, k) => pl.map((p, i) => { const e = edge(pl, (i + pl.length - 1) % pl.length).n, f = edge(pl, i).n, q = 1 + e[0] * f[0] + e[1] * f[1]; return [p[0] + (e[0] + f[0]) * k / q, p[1] + (e[1] + f[1]) * k / q]; });
const cap = (pl, y, hex) => { for (const t of ShapeUtils.triangulateShape(pl.map(p => new Vector2(...p)), [])) { const [p, q, r] = t.map(i => [pl[i][0], y, pl[i][1]]); addQuad(b, p, q, r, r, hex); } };
const band = (pl, y0, y1, hex, k = 0) => pl.forEach((_, i) => { const g = edge(pl, i); panel(b, g, 0, g.l, y0, y1, 0, hex, k); });
const ring = (pl, y, q, hex) => pl.forEach((p, i) => { const j = (i + 1) % pl.length; addQuad(b, [p[0], y, p[1]], [pl[j][0], y, pl[j][1]], [q[j][0], y, q[j][1]], [q[i][0], y, q[i][1]], hex); });
const level = i => F + H.slice(0, i).reduce((a, v) => a + v, 0);

// Body, buried plinth, roof with a parapet.
band(off(plan, .25), 0, F, STONE); ring(off(plan, .25), F, plan, 0x9a958c); band(plan, F, TOP + .9, WHITE); const inner = off(plan, -.35); ring(plan, TOP + .9, inner, 0xaaaca7); band(inner, TOP, TOP + .9, 0x8f918d); cap(inner, TOP + .05, 0x74746e);
const isHall = i => i >= 1 && i < hallN;

// Slab: ribbon windows between white spandrels, a stone base, thin sun fins on the south side.
const ribbon = (g, u0, u1, y, h, { lit = .3, w = 1.55, fin = 0 } = {}) => { const n = Math.max(1, Math.round((u1 - u0) / w)), s = (u1 - u0) / n;
  for (let i = 0; i < n; i++) { const on = b.rng() < lit; panel(b, g, u0 + i * s, u0 + (i + 1) * s, y, y + h, .02, on ? shade(0x8b9890, .8 + b.rng() * .3) : jitter(b, GLASS, .2), on ? GLOW : 0); if (i) bar(b, g, u0 + i * s - .035, u0 + i * s + .035, y, y + h, .02, .1, DARK); }
  bar(b, g, u0 - .08, u1 + .08, y - .1, y, 0, .2, GREY); bar(b, g, u0 - .08, u1 + .08, y + h, y + h + .1, 0, fin || .16, GREY); for (const u of [u0, u1]) bar(b, g, u - .08, u + .04, y - .1, y + h + .1, 0, .16, GREY); };
const joints = (g, u0, u1, step = 4.65) => { for (let u = u0 + step; u < u1 - 1; u += step) panel(b, g, u - .02, u + .02, F + H[0], TOP + .8, .006, shade(WHITE, .68)); };
{ const g = edge(plan, 0), L = g.l; joints(g, 0, L); panel(b, g, 0, L, F, F + H[0] - .35, .015, 0x6f6e6b); for (let u = 0; u < L - 1; u += 2.3) for (let k = 0; k < 2; k++) if (u < 26 || u > 44) panel(b, g, u + .02, Math.min(L, u + 2.28), F + .05 + k * .45, F + .48 + k * .45, .035, jitter(b, STONE, .1));
  bar(b, g, 0, L, F + H[0] - .35, F + H[0] - .05, 0, .28, GREY);
  for (let k = 0; k < 4; k++) for (let j = 0; j < 7; j++) { const u = 1.2 + j * 9.6, e = Math.min(L - .8, u + 8); if (!k && j > 2 && j < 5) continue; ribbon(g, u, e, level(k) + (k ? 1 : 1.15), k ? 1.95 : 2.1, { fin: k ? .75 : 0, lit: k ? .28 : .45 }); }
  for (let j = 0; j < 6; j++) { const u = 9.99 + j * 9.6; panel(b, g, u - .33, u + .33, F + H[0], TOP + .5, .03, 0xa5a8a4); } }
for (const i of [hallN + 0, hallN + 1, hallN + 2, hallN + 3, hallN + 4, N - 1]) { const g = edge(plan, i), L = g.l; panel(b, g, 0, L, F, F + H[0] - .35, .015, 0x6f6e6b); bar(b, g, 0, L, F + H[0] - .3, F + H[0] - .05, 0, .14, GREY); if (L < 8) { if (i === N - 1) for (let k = 0; k < 4; k++) ribbon(g, L / 2 - 1, L / 2 + 1, level(k) + 1.05, 1.9); continue; }
  if (L < 14) { for (let k = 0; k < 4; k++) for (const u of [2, 7.6]) ribbon(g, u, u + 2.8, level(k) + 1.05, 1.7, { lit: .5 }); continue; }
  if (i === N - 1) for (let k = 0; k < 4; k++) ribbon(g, L / 2 - 1, L / 2 + 1, level(k) + 1.05, 1.9); else for (let k = 0; k < 4; k++) { const m = Math.floor(L / 7); for (let j = 0; j < m; j++) { const u = (j + .5) * L / m; ribbon(g, u - 2.7, u + 2.7, level(k) + 1.05, 1.75, { lit: .22, w: 1.8 }); } } }

// East hall: a tall curtain wall between slim white fins, under a ring beam that carries the name.
for (let i = 1; i < hallN; i++) { const g = edge(plan, i), L = g.l, m = Math.max(1, Math.round(L / 1.9));
  for (let k = 0; k < 8; k++) { const y = F + .1 + k * 1.68; for (let j = 0; j < m; j++) { const on = b.rng() < .34; panel(b, g, j * L / m, (j + 1) * L / m, y, y + 1.68, .03, on ? shade(0x93a19c, .8 + b.rng() * .3) : jitter(b, 0x3f6473, .14), on ? GLOW : 0); } bar(b, g, 0, L, y + 1.62, y + 1.7, .03, .12, STEEL); }
  bar(b, g, -.07, .07, F, F + 13.6, .03, .42, WHITE); for (let j = 1; j < m; j++) bar(b, g, j * L / m - .03, j * L / m + .03, F, F + 13.6, .03, .14, STEEL); }
{ const h = hall.map((p, i) => { const e = edge(plan, Math.max(1, i)).n, f = edge(plan, Math.min(hallN - 1, i + 1)).n, s = Math.hypot(e[0] + f[0], e[1] + f[1]); return [(e[0] + f[0]) / s, (e[1] + f[1]) / s]; }), at = (i, d) => [hall[i][0] + h[i][0] * d, hall[i][1] + h[i][1] * d];
  for (let i = 0; i < hallN - 1; i++) { const p = at(i, .6), q = at(i + 1, .6), r = at(i, .05), t = at(i + 1, .05), y0 = F + 13.6, y1 = TOP + 1.3; addQuad(b, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], 0xb2b6b4); for (const y of [y0, y1]) addQuad(b, [p[0], y, p[1]], [q[0], y, q[1]], [t[0], y, t[1]], [r[0], y, r[1]], WHITE); addQuad(b, [q[0], y0 + .25, q[1]], [p[0], y0 + .25, p[1]], [p[0] + h[i][0] * .03, y0 + .5, p[1] + h[i][1] * .03], [q[0] + h[i + 1][0] * .03, y0 + .5, q[1] + h[i + 1][1] * .03], BLUE); } }

// South entrance: glazed porch, canopy on round posts, the name above.
{ const g = edge(plan, 0), u = 34.8, a = u - 7.6, c = u + 7.6; panel(b, g, a, c, F, F + H[0] - .35, .05, 0x3d464b); for (let i = 0; i < 8; i++) { const v = a + .3 + i * 1.82, door = i > 2 && i < 5; panel(b, g, v, v + 1.76, F + .06, F + 3.9, .07, i % 3 ? 0x7d8f93 : 0x67808a, GLOW); bar(b, g, v - .06, v + .02, F, F + 3.95, .06, .18, STEEL); if (door) { bar(b, g, v, v + 1.76, F + 2.35, F + 2.45, .07, .16, STEEL); bar(b, g, v + (i % 2 ? 1.5 : .2), v + (i % 2 ? 1.56 : .26), F + .9, F + 1.6, .1, .2, 0xb9bbb6); } }
  const f = (x, y, d) => g(x, y, d); bar(b, g, a - .8, c + .8, F + 3.72, F + 4.15, .1, 4.4, WHITE); panel(b, g, a - .6, c + .6, F + 3.82, F + 4.05, 4.42, BLUE); for (const x of [a, u - 2.8, u + 2.8, c]) { const p = f(x, 0, 3.8); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: F - .3, y1: F + 3.72, r0: .17, r1: .17, sides: 10, hex: STEEL, capTop: false }); }
  for (let i = 0; i < 5; i++) bar(b, g, a + 1.2 + i * 3.1, a + 1.6 + i * 3.1, F + 3.68, F + 3.72, 1.8, 2.2, 0xe4dfcf, GLOW);
  signText(b, g, '광주테크노파크', u, TOP - .7, 1.55, { d: .12, hex: 0x335870, bucket: GLOW, w: .15, gap: .16 });
  // Steps, ramp and forecourt along the bearing of the wall.
  for (let i = 0; i < 3; i++) bar(b, g, a - 1.2, c + 1.2, 0, F - .02 - i * .15, .05, 4.9 + i * .38, i % 2 ? 0x928e86 : 0x9c978e);
  for (const x of [a - 1, c + 1]) { const p = f(x, F - .02, 4.8), q = f(x, F - .5, 6.1); addStrut(b, [p[0], F + .9, p[2]], [q[0], G + .9, q[2]], .03, STEEL); addStrut(b, p, [p[0], F + .9, p[2]], .03, STEEL); addStrut(b, q, [q[0], G + .9, q[2]], .03, STEEL); }
  for (const [x0, x1] of [[2, a - 2.4], [c + 2.2, 63]]) { bar(b, g, x0, x1, 0, G + .55, .6, 1.9, STONE); for (let x = x0 + .7; x < x1 - .4; x += 1.75) { const p = f(x, G + .75, 1.25); addBlob(b, { x: p[0], y: p[1], z: p[2], rx: .85, ry: .5, rz: .55, hex: Math.round(x) % 2 ? 0x474a35 : 0x54503a, seed: 3 + x, sub: 0 }); } } }

// Rooftop: lift and stair towers, chillers, a solar array and the lightning mast.
slab(-4.6, 6.6, TOP, TOP + 3.1, -14.6, -8.8, 0xa7aaa6); slab(-4.9, 6.9, TOP + 3.1, TOP + 3.35, -14.9, -8.5, GREY); ribbon(wallFrame('front', -8.8, 1), -3.6, 2.4, TOP + 1.2, 1.1, { lit: .2 }); slab(24, 30, TOP, TOP + 2.6, -5.6, .5, 0x9da19e); slab(23.7, 30.3, TOP + 2.6, TOP + 2.8, -5.9, .8, GREY);
for (let i = 0; i < 3; i++) { slab(-17 + i * 3.4, -14.4 + i * 3.4, TOP + .3, TOP + 2, -5.6, -3, 0x9b9f9c); addPolyFrustum(b, { cx: -15.7 + i * 3.4, cz: -4.3, y0: TOP + 2, y1: TOP + 2.25, r0: .85, r1: .85, sides: 10, hex: DARK }); }
for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = -39 + i * 5, z = -3 + j * 5.2; addQuad(b, [x, TOP + .5, z + 3], [x + 4.6, TOP + .5, z + 3], [x + 4.6, TOP + 1.7, z], [x, TOP + 1.7, z], 0x26364a); for (let k = 1; k < 4; k++) addStrut(b, [x + k * 1.15, TOP + .53, z + 3], [x + k * 1.15, TOP + 1.73, z], .025, STEEL); for (const u of [.4, 4.2]) addStrut(b, [x + u, TOP, z + .2], [x + u, TOP + 1.65, z + .1], .04, STEEL); }
addStrut(b, [27, TOP + 2.8, -2.5], [27, TOP + 7, -2.5], .05, STEEL);
// Name stone and three flag poles by the drive.
{ slab(13.4, 18.6, 0, G + 1.7, 23.2, 23.9, 0x6d6a66); slab(13.2, 18.8, 0, G + .3, 23, 24.1, 0x8c877e); signText(b, wallFrame('front', 23.92), '광주테크노파크', 16, G + .75, .55, { d: .02, hex: 0xd9d6cb, w: .13, gap: .16 }); for (let i = 0; i < 3; i++) { addStrut(b, [20.6 + i * 1.5, G - .4, 23.4], [20.6 + i * 1.5, G + 8.5, 23.4], .045, 0xa9adab); } }
// Service door and vents at the back.
{ const g = wallFrame('back', 15.2); bar(b, g, 1.2, 3.2, G - 1, F + 2.4, 0, .08, DARK); bar(b, g, .8, 3.6, F + 2.6, F + 2.75, 0, 1.2, GREY); }
await finishModel(b, id, { quantum: .002, fine: 1 });
