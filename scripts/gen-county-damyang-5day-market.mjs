// Damyang Market, Damyang-eup: the riverside market rebuilt from 2021 with a garden on its roof.
// Published: 6,213 sq m on three levels, 50 shops below, a food court on the second floor, garden above. The curved plan, the slotted white
// eave on the yard side, the round roof lights, ring paths, lawns, timber decks and the garden stair at the south tip follow the aerial view.
// One public photograph of the shop floor shows round white columns, white ceilings, dark window frames and teal shop plates.
// Storey heights, facade rhythm, how high the rings stand and the sign are estimates. Points are metres east and south of the pivot; ground is y = 1.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2722, [.74, .66, .5]), id = 'county-damyang-5day-market', G = 1, F2 = G + 4.7, RF = G + 9.3, RY = 1.26, C = Math.cos(RY), Q = Math.sin(RY);
const M = ([x, z]) => [x * C - z * Q, x * Q + z * C], pt = (x, z, y) => { const p = M([x, z]); return [p[0], y, p[1]]; };
const white = 0xdedcd3, pale = 0xcfcbbf, soffit = 0xc6c3b8, dark = 0x3a4244, teal = 0x2f6f6c, deck = 0x8a5f4c, lawn = 0x66703f, glassHex = 0x47606a, pave = 0xb8b2a3;
// Roof edge: the yard side from north to south, then the river side back to the north.
const east = [[13, -42.6], [18.6, -39], [23.6, -33.4], [27.6, -26.8], [30, -19.4], [30.2, -12.6], [28, -5.8], [23.8, -.4], [18, 3.4], [11.6, 5.6], [6.4, 8.2], [2.6, 12.4], [.4, 17.8], [-1, 25], [-3.4, 32.6], [-7.6, 40.4], [-13, 47.4]];
const west = [[-26.6, 45.6], [-29, 45], [-28.6, 34], [-27, 25], [-24.8, 17], [-24.6, 11], [-22, 6.4], [-17.6, 1], [-13, -8.6], [-11.2, -15], [-7.6, -20], [-1, -26], [6.4, -32], [11.4, -37.6]];
const plan = [...east, ...west];
const area = pl => pl.reduce((a, p, i) => { const q = pl[(i + 1) % pl.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0); // positive: clockwise seen from above
const edge = (pl, i) => { const [x0, z0] = pl[i], [x1, z1] = pl[(i + 1) % pl.length], l = Math.hypot(x1 - x0, z1 - z0), a = (x1 - x0) / l, c = (z1 - z0) / l, f = (u, y, d = 0) => pt(x0 + a * (l - u) + c * d, z0 + c * (l - u) - a * d, y); f.l = l; f.n = [c, -a]; return f; };
const inset = (pl, k) => pl.map((p, i) => { const e = edge(pl, (i + pl.length - 1) % pl.length).n, f = edge(pl, i).n, q = 1 + e[0] * f[0] + e[1] * f[1], d = typeof k === 'function' ? k(i) : k; return [p[0] - (e[0] + f[0]) * d / q, p[1] - (e[1] + f[1]) * d / q]; });
const cap = (pl, y, hex, up = true) => { for (const t of ShapeUtils.triangulateShape(pl.map(p => new Vector2(...p)), [])) { const q = t.map(i => pl[i]), s = area(q); const v = q.map(p => pt(p[0], p[1], y)); addTri(b, ...((s < 0) === up ? v : v.reverse()), hex); } };
const walls = (pl, y0, y1, hex, d = 0, ok = () => true) => pl.forEach((_, i) => { if (ok(i)) { const f = edge(pl, i); panel(b, f, 0, f.l, y0, y1, d, hex); } });
const E = i => i < east.length - 1, slim = inset(plan, i => i < east.length ? 3 : .1); // terrace edge inside the slotted eave

// Ground: paving under the eave, then shops behind the columns.
const foot = inset(plan, i => i < east.length ? .4 : .1), shopL = inset(plan, i => i < east.length ? 4.6 : .25), up = inset(plan, i => i < east.length ? 3.9 : .25);
walls(foot, 0, G + .1, 0x8f8b81); cap(foot, G + .1, pave);
walls(shopL, G, F2, 0x77736a, 0, E); walls(shopL, 0, F2, 0xb9b5a9, 0, i => !E(i)); walls(inset(plan, i => i < east.length ? 3 : .1), F2 - .55, F2 + .75, white); cap(slim, F2 - .55, soffit, false); cap(slim, F2 + .02, pave);
walls(up, F2, RF, 0x8d918f); walls(slim, RF - .5, RF + 1.05, white); const inn = inset(slim, .28); inn.forEach((_, i) => { const f = edge(inn, i), g = edge(slim, i); addQuad(b, f(f.l, RF, 0), f(0, RF, 0), f(0, RF + 1.05, 0), f(f.l, RF + 1.05, 0), shade(white, .86)); addQuad(b, g(0, RF + 1.05), g(g.l, RF + 1.05), f(f.l, RF + 1.05), f(0, RF + 1.05), white); });
cap(inn, RF, 0xc5bfae); // terrace

const trades = ['채소', '떡', '과일', '국수', '죽세공', '딸기', '건어물', '정육', '반찬', '쌀', '참기름', '생선', '꽃', '옷', '한과', '그릇'], goods = [0x71854f, 0x9a4231, 0xbb7a34, 0xc9c0a2, 0x8c6d48];
let s = 0;
shopL.forEach((_, i) => { const g = edge(shopL, i); if (g.l < 2.5) return; const yard = E(i), m = Math.max(1, Math.round(g.l / (yard ? 4 : 5))), w = g.l / m, y = G + .1, t = y + 2.75;
  for (let j = 0; j < m; j++) { const u = (j + .5) * w, k = s++;
    if (!yard) { bar(b, g, u - w / 2 - .12, u - w / 2 + .12, 0, F2 - .5, 0, .1, white); if (k % 5 === 2) { panel(b, g, u - 1.3, u + 1.3, G, t, .03, 0x7e878a); for (let q = 1; q < 5; q++) panel(b, g, u - 1.3, u + 1.3, G + q * .55, G + q * .55 + .05, .04, 0x646d70); continue; } panel(b, g, u - w * .4, u + w * .4, y + .9, t, .03, jitter(b, glassHex, .14)); panel(b, g, u - .04, u + .04, y + .9, t, .05, dark); continue; }
    panel(b, g, u - w / 2 + .1, u + w / 2 - .1, y, t + .5, .03, dark); const open = k % 3 !== 1; // dark frames round tall panes
    if (open) { panel(b, g, u - w / 2 + .2, u + w / 2 - .2, y + .95, t, .045, 0xcfc4a6, GLOW); for (let q = 0; q < 2; q++) panel(b, g, u - w / 2 + .3, u + w / 2 - .3, y + 1.25 + q * .6, y + 1.55 + q * .6, .06, jitter(b, goods[(k + q) % 5], .2)); for (let q = 0; q < 3; q++) { const a = u + (q - 1) * 1.15, c = goods[(q * 2 + k) % 5]; bar(b, g, a - .5, a + .5, y, y + .5, .2, 1, 0xa98e68); addQuad(b, g(a - .46, y + .56, .98), g(a + .46, y + .56, .98), g(a + .46, y + .86, .22), g(a - .46, y + .86, .22), jitter(b, c, .15)); } }
    else for (let q = 0; q < 3; q++) { const a = u - w / 2 + .18 + q * (w - .36) / 3; panel(b, g, a + .03, a + (w - .36) / 3 - .03, y + .08, t, .045, jitter(b, glassHex, .14)); }
    panel(b, g, u - 1.05, u + 1.05, t + .06, t + .78, .1, teal); signText(b, g, trades[k * 5 % 16], u, t + .2, .44, { d: .115, hex: 0xeef0ea, gap: .3, bucket: GLOW }); } });
// Upper floor: ribbon windows between the white bands.
up.forEach((_, i) => { const g = edge(up, i); if (g.l < 2) return; const m = Math.max(1, Math.round(g.l / (E(i) ? 1.9 : 3))), w = g.l / m; for (let j = 0; j < m; j++) { const on = (j * 5 + i * 3) % 7 < 2; panel(b, g, j * w + .05, (j + 1) * w - .05, F2 + (E(i) ? .1 : 1), RF - .55, .03, on ? 0xbfae86 : jitter(b, glassHex, .15), on ? GLOW : 0); bar(b, g, j * w - .05, j * w + .05, F2 + .05, RF - .5, .03, .13, dark); } if (E(i)) panel(b, g, 0, g.l, F2 + 2.75, F2 + 2.84, .06, dark); });
// Rail on the terrace parapet.
slim.forEach((_, i) => { const g = edge(slim, i), n = Math.max(1, Math.round(g.l / 3)); if (i === east.length - 1) return; addStrut(b, g(0, RF + 1.32, -.14), g(g.l, RF + 1.32, -.14), .04, 0x9aa1a2); for (let j = 0; j < n; j++) addStrut(b, g(j * g.l / n, RF + 1.05, -.14), g(j * g.l / n, RF + 1.32, -.14), .03, 0x9aa1a2); });

// White eave with a row of oblong openings, carried by round columns, all along the yard side.
const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const strip = (p0, p1, q0, q1, y0, y1, hex) => { addQuad(b, pt(...q0, y1), pt(...q1, y1), pt(...p1, y1), pt(...p0, y1), hex); addQuad(b, pt(...p0, y0), pt(...p1, y0), pt(...q1, y0), pt(...q0, y0), soffit); };
for (let i = 0; i < east.length - 1; i++) { const o0 = east[i], o1 = east[i + 1], i0 = slim[i], i1 = slim[i + 1], l = Math.hypot(o1[0] - o0[0], o1[1] - o0[1]), n = Math.max(1, Math.round(l / 3.7)), y0 = RF - .42, y1 = RF + .06;
  const at = (t, d) => lerp(lerp(o0, o1, t), lerp(i0, i1, t), d); strip(o0, o1, at(0, .24), at(1, .24), y0, y1, white); strip(at(0, .72), at(1, .72), i0, i1, y0, y1, white);
  const f = edge(plan, i); panel(b, f, 0, f.l, y0, y1, 0, white); const h = (d, r) => { const p = at(0, d), q = at(1, d); addQuad(b, pt(...(r ? q : p), y0), pt(...(r ? p : q), y0), pt(...(r ? p : q), y1), pt(...(r ? q : p), y1), shade(white, .8)); }; h(.24, false); h(.72, true);
  for (let j = 0; j < n; j++) { const a = (j + .82) / n, c = (j + 1.18) / n; if (j < n - 1) strip(at(a, .24), at(c, .24), at(a, .72), at(c, .72), y0, y1, white); } strip(o0, at(.18 / n, 0), i0, at(.18 / n, 1), y0, y1 + .01, white); strip(at(1 - .18 / n, 0), o1, at(1 - .18 / n, 1), i1, y0, y1 + .01, white);
  if (i % 1 === 0) { const [x, z] = M(at(.5, .5)); addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: y0 + .02, r0: .42, r1: .42, sides: 10, hex: 0xe0ded6, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: G - .2, y1: G + .16, r0: 1.05, r1: 1, sides: 10, hex: 0xa89f88 }); } }

// Garden stair from the terrace to the ground at the south tip, with planted steps beside it.
{ const n = 26, B = [-33.4, 63.4], B2 = [-31.6, 65.2]; const at = (t, w) => lerp(lerp([-15.6, 45], B, t), lerp([-12.6, 47.6], B2, t), w);
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, y1 = RF - (i + .2) * (RF - G) / n, y0 = y1 - (RF - G) / n; addQuad(b, pt(...at(t1, 0), y1), pt(...at(t1, 1), y1), pt(...at(t0, 1), y1), pt(...at(t0, 0), y1), i % 2 ? 0xc9c4b6 : 0xbdb8aa); addQuad(b, pt(...at(t1, 0), y0), pt(...at(t1, 1), y0), pt(...at(t1, 1), y1), pt(...at(t1, 0), y1), 0xa8a395); }
  for (const w of [0, 1]) { const p = at(0, w), q = at(1, w), v = [pt(...p, 0), pt(...q, 0), pt(...q, G + .8), pt(...p, RF + 1.05)]; addQuad(b, ...v, white); addQuad(b, ...v.slice().reverse(), white); addStrut(b, pt(...p, RF + 1.1), pt(...q, G + .86), .09, 0xb9bdbb); }
  for (let k = 1; k < 6; k++) { const y = G + k * 1.55, t = Math.min(1, (RF + 1 - y) / (RF - G)), o = lerp([-12.6, 47.6], B2, 0), e = lerp([-12.6, 47.6], B2, t), d = [.02, .03]; addQuad(b, pt(o[0] + d[0], o[1] + d[1], y), pt(e[0] + d[0], e[1] + d[1], y), pt(e[0] + d[0], e[1] + d[1], y + .06), pt(o[0] + d[0], o[1] + d[1], y + .06), 0xa9a598); addQuad(b, pt(e[0] + d[0], e[1] + d[1], y), pt(o[0] + d[0], o[1] + d[1], y), pt(o[0] + d[0], o[1] + d[1], y + .06), pt(e[0] + d[0], e[1] + d[1], y + .06), 0xa9a598); }
  const m = 8, S = t => lerp([-29, 45], [-35.6, 61.6], t); for (let i = 0; i < m; i++) { const t0 = i / m, t1 = (i + 1) / m, y = RF - .3 - i * (RF - G - .5) / m, yn = y - (RF - G - .5) / m; const a = S(t0), c = S(t1), e = at(t0 * .93, 0), f = at(t1 * .93, 0), a1 = lerp(a, c, .42), e1 = lerp(e, f, .42);
    addQuad(b, pt(...c, y), pt(...f, y), pt(...e1, y), pt(...a1, y), jitter(b, 0x6b7345, .14)); addQuad(b, pt(...a1, y), pt(...e1, y), pt(...e, y), pt(...a, y), pave); addQuad(b, pt(...c, i === m - 1 ? 0 : yn), pt(...f, i === m - 1 ? 0 : yn), pt(...f, y), pt(...c, y), white); addQuad(b, pt(...a, 0), pt(...c, 0), pt(...c, y), pt(...a, y), white); } }

// Roof garden: stacked rounds of deck and lawn, ring paths and two round roof lights.
const ring = (x, z, r, y0, y1, hex, sides = 28) => { const [cx, cz] = M([x, z]); addPolyFrustum(b, { cx, cz, y0, y1, r0: r, r1: r, sides, hex }); };
const annulus = (x, z, r0, r1, y, h, hex = white, a0 = 0, a1 = 2 * Math.PI, n = 28) => { for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n, P = (a, r, Y) => pt(x + Math.cos(a) * r, z + Math.sin(a) * r, Y); addQuad(b, P(p, r1, y + h), P(p, r0, y + h), P(q, r0, y + h), P(q, r1, y + h), hex); addQuad(b, P(q, r1, y), P(p, r1, y), P(p, r1, y + h), P(q, r1, y + h), shade(hex, .9)); addQuad(b, P(p, r0, y), P(q, r0, y), P(q, r0, y + h), P(p, r0, y + h), shade(hex, .85)); } };
ring(5.5, -13.4, 12.2, RF, RF + .35, deck); annulus(5.5, -13.4, 11.8, 12.2, RF + .35, .1, 0x6c4a3b, 3.3, 7, 20);
ring(1.7, -6.6, 11.4, RF, RF + .8, 0xb6ad9b); ring(1.7, -6.6, 10.7, RF + .7, RF + .88, lawn); annulus(.6, -7, 7.6, 9, RF + .85, .28);
cap([[-1.5, -13.8], [4.5, -13], [7.4, -9.6], [6, -8.6], [1, -9.4], [-2, -11]].reverse(), RF + .93, deck); cap([[-1.5, -13.8], [4.5, -13], [7.4, -9.6], [6, -8.6], [1, -9.4], [-2, -11]], RF + .93, deck);
ring(-14.6, 15.4, 9.2, RF, RF + .8, 0xb6ad9b); ring(-14.6, 15.4, 8.6, RF + .7, RF + .88, lawn); annulus(-15, 15.7, 4.7, 6.1, RF + .85, .28);
const poly = (pl, y, hex) => { const q = area(pl) > 0 ? pl : pl.slice().reverse(); cap(q, y, hex); walls(q, RF, y, 0xb6ad9b); };
poly([[-12, -1.4], [-1, 3], [1, 5.4], [-5.6, 11], [-9.4, 14], [-20.4, 7.6]], RF + .84, lawn);
const path = (pts, w, y) => { for (let i = 1; i < pts.length; i++) { const [p, q] = [pts[i - 1], pts[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l * w / 2, (q[0] - p[0]) / l * w / 2]; addQuad(b, pt(p[0] + n[0], p[1] + n[1], y), pt(q[0] + n[0], q[1] + n[1], y), pt(q[0] - n[0], q[1] - n[1], y), pt(p[0] - n[0], p[1] - n[1], y), white); addQuad(b, pt(p[0] - n[0], p[1] - n[1], y), pt(q[0] - n[0], q[1] - n[1], y), pt(q[0] + n[0], q[1] + n[1], y), pt(p[0] + n[0], p[1] + n[1], y), white); } };
path([[-8.6, -2], [-10, 2.6], [-11.8, 7]], 1.4, RF + 1.02); path([[2.6, 1.6], [-2.2, 4], [-6, 7.6], [-8.4, 12.2]], 1.4, RF + 1.03); path([[-2.6, -2.4], [.6, 5]], 1.5, RF + 1.05);
for (const [x, z, r] of [[-5.5, -6.6, 5.2], [-13.9, 10.5, 3.2]]) { annulus(x, z, r * .74, r, RF + .3, 1.75); ring(x, z, r * .75, RF + .8, RF + 1.5, 0x4c6a7a, 24); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4, d = r * .75; addStrut(b, pt(x - Math.cos(a) * d, z - Math.sin(a) * d, RF + 1.54), pt(x + Math.cos(a) * d, z + Math.sin(a) * d, RF + 1.54), .06, 0xc9cfd0); } }
ring(-19.6, 27.6, 7.2, RF, RF + .35, deck, 24); annulus(-19.6, 27.6, 7.2, 8.6, RF, .6, white, -.2, 2.5, 14);
poly([[-28, 34.4], [-24.6, 35.6], [-20, 37.6], [-15.4, 38], [-18.6, 44.2], [-28.3, 44.2]], RF + .4, lawn); poly([[6.8, -29.4], [12, -32.4], [16.4, -31.2], [23.2, -22.4], [18, -22], [12.6, -25.4]], RF + .4, lawn);
// Glazed stair heads at both tips, benches, low shrubs.
for (const [x, z, a] of [[10.6, -34.4, -.72], [-24, 42, .08]]) { const c = Math.cos(a), q = Math.sin(a), P = (u, v) => [x + u * c - v * q, z + u * q + v * c], pl = [P(-2.4, -1.7), P(2.4, -1.7), P(2.4, 1.7), P(-2.4, 1.7)]; walls(pl, RF, RF + 2.7, glassHex); for (let i = 0; i < 4; i++) { const f = edge(pl, i); for (let k = 0; k <= 3; k++) bar(b, f, k * f.l / 3 - .06, k * f.l / 3 + .06, RF, RF + 2.7, 0, .06, white); } const l = pl.map(p => [x + (p[0] - x) * 1.12, z + (p[1] - z) * 1.12]); walls(l, RF + 2.7, RF + 2.95, white); cap(l, RF + 2.95, 0xb4bcbd); }
for (let i = 0; i < 12; i++) { const a = -1.4 + i * .27, [x, z] = M([5.5 + Math.cos(a) * 9.6 + 4.6, -13.4 + Math.sin(a) * 9.6 + 1]); if (i % 3) addPolyFrustum(b, { cx: x, cz: z, y0: RF, y1: RF + .9, r0: .75, r1: .25, sides: 6, hex: jitter(b, 0x59663c, .15) }); }
for (const [x, z] of [[2.4, 22], [22.5, -14], [-4.6, 28], [21, -5], [6, 3.4]]) { const [cx, cz] = M([x - 6 * (x < 5 ? .7 : .1), z]); addBox(b, cx - .9, cx + .9, RF, RF + .45, cz - .25, cz + .25, 0x8f7050); }

// Name on the white band above the yard, where the plan bends in, and over the north end.
for (const [i, u] of [[7, 3.4], [3, 3.6]]) { const g = edge(slim, i); signText(b, g, '담양시장', g.l / 2, F2 - .42, .98, { d: .03, hex: 0x2c5a50, w: .14, gap: .35 }); }
{ const g = edge(plan, 8); bar(b, g, .4, g.l - .4, RF + .06, RF + 1.9, -.25, .02, white); addQuad(b, g(g.l - .4, RF + .06, -.25), g(.4, RF + .06, -.25), g(.4, RF + 1.9, -.25), g(g.l - .4, RF + 1.9, -.25), pale); signText(b, g, '담양시장', g.l / 2, RF + .3, 1.28, { d: .04, hex: 0x2c5a50, bucket: GLOW, w: .14, gap: .3 }); }
await finishModel(b, id, { indoors: 4, fine: 1, quantum: .004 });
