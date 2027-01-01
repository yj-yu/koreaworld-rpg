// Gucheondong visitor center of Deogyusan National Park, 159 Gucheondong 1-ro.
// Aerial views show one long gabled house of about 31 by 13 m beside the car
// park, its ridge 14 degrees off north, with a gabled entrance on the car park
// side; the three-winged outline on the map does not match it. Ground follows
// public elevation tiles. Heights, the lower storey where the hill falls away,
// stream-boulder walls, windows and all fittings are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const base = startModel(1614, [.63, .48, .28]), id = 'npark-deogyusan-gucheondong', L = 4.9, F = L + 1, H = F + 3.6, RISE = 3.5;   // y = 0 is 4.9 m below the pivot
let b = base;
const river = 0x8b877c, lime = 0xc8bfab, wood = 0x75553d, woodD = 0x49352a, glass = 0x4b5e62, frame = 0x4a3a2f, pave = 0x98938a, slate = 0x50574f;
// Ground above the pivot: x from -20 to 20 in steps of 4.
const GZ = [-12, -6, 0, 6, 9, 12, 18], DEM = [
  [3.2, 3.2, 3, 2.8, 2.4, 1.8, 1.1, .4, -.4, -1, -1.5], [3, 2.9, 2.5, 2.1, 1.5, .9, .2, -.6, -1.3, -2, -2.6], [2.5, 2.2, 1.8, 1.3, .7, 0, -.8, -1.6, -2.3, -3.1, -3.8],
  [1.9, 1.5, 1.1, .5, -.1, -.8, -1.6, -2.5, -3.4, -4.3, -5.2], [1.6, 1.2, .8, .2, -.4, -1.2, -2.1, -3, -4, -4.9, -5.8], [1.2, .9, .5, -.1, -.7, -1.5, -2.4, -3.4, -4.4, -5.3, -6.3], [.5, .1, -.2, -.7, -1.3, -2, -3, -4, -5, -6, -6.9]];
const ground = (x, z) => { const p = Math.max(0, Math.min(9.99, (x + 20) / 4)), i = p | 0, u = p - i; let j = 0; while (j < 5 && z > GZ[j + 1]) j++; const v = Math.max(0, Math.min(1, (z - GZ[j]) / (GZ[j + 1] - GZ[j]))), r = q => DEM[q][i] * (1 - u) + DEM[q][i + 1] * u; return r(j) * (1 - v) + r(j + 1) * v + L; };
// Draw in a frame whose x axis runs from o along the unit vector d.
const turned = (o, d) => { const T = p => [o[0] + p[0] * d[0] - p[2] * d[1], p[1], o[1] + p[0] * d[1] + p[2] * d[0]]; return Object.assign(Object.create(base), { pushQuad: (k, p, q, r, s, ...m) => base.pushQuad(k, T(p), T(q), T(r), T(s), ...m), pushTri: (k, p, q, r, ...m) => base.pushTri(k, T(p), T(q), T(r), ...m) }); };

// Rounded stream boulders set in mortar: six-cornered faces, no two alike.
function boulders(f, u0, u1, y0, y1, s = .62, holes = []) {
  panel(b, f, u0, u1, y0, y1, 0, 0x66625a); const n = Math.max(1, Math.round((y1 - y0) / (s * .84))), h = (y1 - y0) / n;
  for (let j = 0; j < n; j++) for (let u = u0; u < u1 - .12;) { const w = Math.min(s * (.92 + b.rng() * .8), u1 - u), y = y0 + j * h + .025, t = y + h - .05, m = h * .26, d = .05 + b.rng() * .05, hex = jitter(b, river, .2); let a = u + .025, c = u + w - .025; u += w;
    for (const o of holes) if (t > o[2] + .05 && y < o[3] - .05 && c > o[0] && a < o[1]) { if (o[0] - a > c - o[1]) c = Math.min(c, o[0] - .03); else a = Math.max(a, o[1] + .03); }
    if (c - a < .14) continue; const k = Math.min(.16, (c - a) * .26);
    if (s > 1) { panel(b, f, a, c, y, t, .04, hex); continue; }
    addQuad(b, f(a, y + m, d * .5), f(c, y + m, d * .5), f(c, t - m, d * .5), f(a, t - m, d * .5), hex); addQuad(b, f(a + k, y, d * .4), f(c - k, y, d * .4), f(c, y + m, d * .5), f(a, y + m, d * .5), shade(hex, .85)); addQuad(b, f(a, t - m, d * .5), f(c, t - m, d * .5), f(c - k, t, d * .4), f(a + k, t, d * .4), shade(hex, 1.12)); }
}
function win(f, u0, u1, y0, y1, cols, lit = .4) {
  const w = (u1 - u0) / cols; for (let i = 0; i < cols; i++) { const on = b.rng() < lit; panel(b, f, u0 + i * w, u0 + (i + 1) * w, y0, y1, .04, on ? shade(HUE.glassPale, .8 + b.rng() * .4) : jitter(b, glass, .2), on ? GLOW : 0); }
  for (let i = 0; i <= cols; i++) panel(b, f, u0 + i * w - .045, u0 + i * w + .045, y0, y1, .07, frame); bar(b, f, u0 - .14, u1 + .14, y0 - .1, y0, 0, .2, wood); panel(b, f, u0 - .14, u1 + .14, y1, y1 + .1, .075, wood);
}

// Gabled roof with its ridge along x: courses of dark slate, verge boards, eaves.
function slates(S, x0, x1, y, rise, { rows = 6, cell = 1.7, ends = [1, -1] } = {}) {
  const n = Math.round((x1 - x0) / cell), w = (x1 - x0) / n, A = (t, x, u = 0, s = 1) => [x, y + rise * (1 - t) + u, s * S * t];
  for (const s of BOTH) { const q = (hex, ...v) => addQuad(b, ...(s < 0 ? v.reverse() : v), hex);
    for (let k = 0; k < rows; k++) { const f = k / rows, g = (k + 1) / rows, o = k % 2 ? w / 2 : 0;
      for (let i = 0; i < n + (o ? 1 : 0); i++) { const a = Math.max(x0, x0 + i * w - o), e = Math.min(x1, x0 + (i + 1) * w - o); q(jitter(b, slate, .08), A(g, a, .05, s), A(g, e, .05, s), A(f, e, 0, s), A(f, a, 0, s)); }
      q(shade(slate, .55), A(g, x0, -.02, s), A(g, x1, -.02, s), A(g, x1, .05, s), A(g, x0, .05, s)); }
    q(woodD, A(1, x0, -.24, s), A(1, x1, -.24, s), A(1, x1, .05, s), A(1, x0, .05, s)); q(wood, A(0, x0, -.2, s), A(0, x1, -.2, s), A(1, x1, -.2, s), A(1, x0, -.2, s));
    for (const e of ends) { const X = e > 0 ? x1 : x0, v = [A(1, X, -.26, s), A(0, X, -.26, s), A(0, X, .1, s), A(1, X, .1, s)]; addQuad(b, ...(s * e > 0 ? v : v.reverse()), woodD); } }
  addBox(b, x0, x1, y + rise - .05, y + rise + .16, -.2, .2, shade(slate, .7));
}

// The long house: boulder plinth and lower storey, lime walls between posts above.
const X = 15.2, D = 5.8, PX = -5.4, PW = 3.4, UF = F - 3.3;
for (const side of ['front', 'back', 'left', 'right']) {
  const long = side === 'front' || side === 'back', half = long ? X : D, f = wallFrame(side, long ? D : X), n = long ? 8 : 3, w = 2 * half / n, front = side === 'front';
  const gap = i => front && Math.abs(-half + (i + .5) * w - PX) < 2;
  // Below the floor: rough stone, and windows of the lower storey where it stands free.
  const low = front ? [4, 5, 6, 7] : side === 'back' ? [0, 1] : side === 'right' ? [0, 1, 2] : [], holes = low.map(i => [-half + i * w + .7, -half + (i + 1) * w - .7, UF + 1, UF + 2.4]);
  boulders(f, -half, half, 0, F - .1, front || side === 'right' ? .95 : 1.7, holes); for (const h of holes) win(f, ...h, 3, .5);
  bar(b, f, -half - .06, half + .06, F - .14, F + .04, 0, .14, pave);
  boulders(f, -half, front ? PX - PW : half, F + .04, F + .85, 1.05); if (front) boulders(f, PX + PW, half, F + .04, F + .85, 1.05); 
  panel(b, f, -half, half, F + .85, H, 0, lime); bar(b, f, -half, half, F + .85, F + .97, 0, .14, pave); bar(b, f, -half, half, H - .3, H, 0, .17, wood);
  for (let i = 0; i <= n; i++) { const u = -half + i * w; bar(b, f, u - .13, u + .13, F + .97, H, 0, .13, wood); }
  for (let i = 0; i < n; i++) if (!gap(i)) win(f, -half + i * w + .55, -half + (i + 1) * w - .55, F + 1.15, H - .55, 3, .4);
  if (!long) { const k = RISE / (D + .95), T = u => H + RISE - .3 - Math.abs(u) * k; addTri(b, f(-D, H, 0), f(D, H, 0), f(0, T(0), 0), lime); for (const v of [.8, 1.7]) { const a = (T(0) - H - v) / k; bar(b, f, -a, a, H + v, H + v + .16, 0, .08, wood); } bar(b, f, -.11, .11, H, T(0) - .1, 0, .08, wood); win(f, -1.1, 1.1, H + .98, H + 1.66, 3, .5); }
}
slates(D + .95, -X - .85, X + .85, H - .16, RISE);

// Entrance: a gabled cross wing over the doors, open porch on round posts.
{ const z1 = 9.7, y1 = F + 3, g = (u, y, d = 0) => [PX + u, y, D + d];
  curtainWall(b, g, -PW + .5, PW - .5, F, F + 2.9, { cols: 5, rows: 1, glass, frame, lit: .85, d: .2, bar: .08, depth: .1 }); bar(b, g, -1.4, 1.4, F, F + 2.45, .22, .36, frame); for (const s of BOTH) { panel(b, g, s * .68 - .6, s * .68 + .6, F + .12, F + 2.33, .37, 0x8c988f, GLOW); bar(b, g, s * .14 - .03, s * .14 + .03, F + .8, F + 1.6, .37, .44, 0xa9a493); }
  addBox(b, PX - PW, PX + PW, 0, F - .02, D, z1 + .4, 0x7d786e); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const w = 2 * PW / 5, d = (z1 + .4 - D) / 3; addQuad(b, [PX - PW + i * w + .02, F, D + (j + 1) * d - .02], [PX - PW + (i + 1) * w - .02, F, D + (j + 1) * d - .02], [PX - PW + (i + 1) * w - .02, F, D + j * d + .02], [PX - PW + i * w + .02, F, D + j * d + .02], jitter(b, pave, .08)); }
  for (const s of BOTH) for (const z of [z1 - .35, 7.7]) { const x = PX + s * 2.95; addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: F + .35, r0: .36, r1: .27, sides: 8, hex: pave }); addPolyFrustum(b, { cx: x, cz: z, y0: F + .33, y1, r0: .2, r1: .18, sides: 10, hex: wood, capTop: false }); }
  for (const z of [z1 - .35, 7.7]) addBox(b, PX - 3.3, PX + 3.3, y1 - .3, y1, z - .13, z + .13, wood, 0, { bottom: true }); for (const s of BOTH) addBox(b, PX + s * 2.95 - .12, PX + s * 2.95 + .12, y1 - .28, y1 + .3, D, z1 - .3, wood, 0, { bottom: true });
  b = turned([PX, 0], [0, 1]); slates(4.1, 1.4, 10.6, y1 + .1, 2.9, { rows: 4, ends: [1] }); b = base;
  { const f = (u, y, d = 0) => [PX + u, y, z1 - .1 + d], A = v => 3.7 * (1 - v / 2.62); addTri(b, f(-3.5, y1 + .2, -.12), f(3.5, y1 + .2, -.12), f(0, y1 + 2.68, -.12), lime); bar(b, f, -.09, .09, y1, y1 + 2.5, -.12, -.03, wood); for (const v of [.9, 1.7]) bar(b, f, -A(v), A(v), y1 + v, y1 + v + .14, -.12, -.05, wood); }
  const f = (u, y, d = 0) => [PX + u, y, z1 - .2 + d]; bar(b, f, -3.4, 3.4, y1 - .72, y1 + .22, .02, .16, 0x3a2d24); panel(b, (u, y, d) => f(-u, y, .01 - d), -3.4, 3.4, y1 - .72, y1 + .22, 0, woodD); signText(b, f, '덕유산탐방안내소', 0, y1 - .56, .6, { d: .185, bucket: GLOW, hex: 0xe6dabd, w: .085, gap: .18 });
  const e = ground(PX, 11.4), n = Math.max(3, Math.round((F - e) / .175) - 1); steps(b, { u: PX, w: 5.4, edge: z1 + .4, y0: e, y1: F, n, tread: .31, base: 1.6, hex: pave });
  for (const s of BOTH) handrail(b, [[PX + s * 3.25, F, D + .6], [PX + s * 3.25, F, z1 + .3]], { hex: wood, r: .045, step: 1.8, rails: 2 }); }
// Retaining kerb and paved strip along the front, stepping down with the ground.
for (let i = 0; i < 6; i++) { const x0 = PX + PW + .3 + i * 2.8, x1 = x0 + 2.8, y = ground((x0 + x1) / 2, 7) + .12; addBox(b, x0, x1, Math.max(0, y - 1.4), y, D + .1, D + 1.7, jitter(b, pave, .06)); }

// Trail post, valley map and boulders from the stream.
{ const x = -12.6, z = 10.6, y = ground(x, z), f = (u, v, d) => [x + u, v, z + d]; for (const s of BOTH) { addPolyFrustum(b, { cx: x + s * 1.95, cz: z, y0: Math.max(0, y - .5), y1: y + 2.75, r0: .15, r1: .13, sides: 8, hex: woodD }); }
  bar(b, f, -1.85, 1.85, y + .75, y + 2.45, -.05, .06, wood); panel(b, (u, v, d) => f(-u, v, -.06 - d), -1.85, 1.85, y + .75, y + 2.45, 0, wood); panel(b, f, -1.72, 1.72, y + .85, y + 2.05, .07, 0xa1a488); for (const [a, c, h] of [[-1.6, 0, .75], [-.4, 1.5, .95], [.7, 1.7, .5]]) addTri(b, f(a, y + .9, .08), f(c, y + .9, .08), f((a + c) / 2, y + .9 + h, .08), jitter(b, 0x64745d, .16)); for (let i = 0; i < 6; i++) { const u = v => -1.5 + v * .5, h = v => y + 1.02 + .1 * Math.sin(v * 1.7); addQuad(b, f(u(i), h(i), .09), f(u(i + 1), h(i + 1), .09), f(u(i + 1), h(i + 1) + .07, .09), f(u(i), h(i) + .07, .09), 0x54788a); }
  signText(b, f, '구천동 계곡 안내', 0, y + 2.13, .23, { d: .075, hex: 0xe2dac6, w: .036 });
  for (const s of BOTH) { const v = [[x - 2.3, y + 2.6, z + s * .55], [x + 2.3, y + 2.6, z + s * .55], [x + 2.3, y + 3, z], [x - 2.3, y + 3, z]]; addQuad(b, ...(s < 0 ? v.reverse() : v), HUE.tile); addQuad(b, ...v.reverse(), woodD); } }
{ const x = .4, z = 11.4, y = ground(x, z), f = (u, v, d) => [x + u, v, z + d]; addBox(b, x - .13, x + .13, Math.max(0, y - .5), y + 2.9, z - .13, z + .13, woodD);
  for (const [t, v, s] of [['백련사', 2.25, 1], ['향적봉', 1.7, 1], ['주차장', 1.15, -1]]) { const a = s > 0 ? -.25 : -1.65, c = a + 1.9; bar(b, f, a, c, y + v, y + v + .42, .13, .2, wood); const p = s > 0 ? [f(c, y + v, .2), f(c + .3, y + v + .21, .2), f(c, y + v + .42, .2)] : [f(a, y + v + .42, .2), f(a - .3, y + v + .21, .2), f(a, y + v, .2)]; addTri(b, ...p, woodD); addTri(b, p[1], p[0], p[2], wood); panel(b, (u, w, d) => f(-u, w, .12 - d), -c, -a, y + v, y + v + .42, 0, woodD); signText(b, f, t, (a + c) / 2, y + v + .08, .27, { d: .215, hex: 0xe4dcc8, w: .042 }); } }
for (const [x, z, r, h] of [[-9.6, 9.4, .8, .9], [-10.2, 10.6, .5, .5], [2.9, 9.4, .95, 1.1], [4.3, 10, .6, .6], [-15.6, 9.6, .7, .7]]) { const y = ground(x, z), c = jitter(b, river, .15), o = b.rng() * 3; addPolyFrustum(b, { cx: x, cz: z, y0: Math.max(0, y - .4), y1: y + h * .5, r0: r * .95, r1: r, sides: 8, hex: c, angleOff: o, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y + h * .5, y1: y + h * .85, r0: r, r1: r * .7, sides: 8, hex: shade(c, 1.1), angleOff: o, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y + h * .85, y1: y + h, r0: r * .7, r1: r * .25, sides: 8, hex: shade(c, 1.2), angleOff: o }); }
await finishModel(base, id, {});
