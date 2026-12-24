// Yeosu Airport passenger terminal. The plan is the mapped outline at
// 34.84026 N, 127.61399 E: a 113 x 24 m strip along the apron with a 90 x 35 m
// hall on the landside, facing the road to the west. From a satellite view: ten
// white barrel vaults across the hall, a green flat strip behind them, eleven
// white masts whose booms reach over the grey sloping roof of the apron strip,
// lower flat blocks at both ends, two boarding bridges, two solid and three
// glazed kerb canopies. Heights, the glass front and wall detail are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(2004, [.6, .52, .38]), id = 'airport-yeosu-terminal', G = 4;   // floor at the pivot terrain, yOff -4: the mapped ground falls 4 m across the plan
const metal = 0xaab1b3, metalD = 0x80888b, white = 0xc6cac8, stone = 0x9a8f7e, stoneD = 0x736a5e, frame = 0x5d686d, glass = 0x47666f, sea = 0x2f6676, green = 0x3d7449, slate = 0x66747f, vault = 0xb4bbbf;
const X0 = -40.6, X1 = 49.4, CX = (X0 + X1) / 2, ZF = 32.6, S0 = -52.8, S1 = 60, M0 = -45, M1 = 48.6, ZB = -25, ZM = -2, S = G + 10, YG = G + 8.6;
const run = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l]; return [l, (u, y, d = 0) => [x0 + t[0] * u - t[1] * d, y, z0 + t[1] * u + t[0] * d]]; };
// Glass band with flat glazing lines, for walls seen from farther away.
const glazing = (f, u0, u1, y0, y1, { cols, rows, hex = glass, lit = .3, d = .02 }) => { const w = (u1 - u0) / cols, h = (y1 - y0) / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) panel(b, f, u0 + i * w, u0 + (i + 1) * w, y0 + j * h, y0 + (j + 1) * h, d, jitter(b, hex, .13), b.rng() < lit ? GLOW : 0);
  for (let i = 0; i <= cols; i++) panel(b, f, u0 + i * w - .035, u0 + i * w + .035, y0, y1, d + .03, frame); for (let j = 0; j <= rows; j++) panel(b, f, u0, u1, y0 + j * h - .035, y0 + j * h + .035, d + .035, frame); };

// Ten barrel vaults across the hall: they fall and curve down to the front eaves.
const NV = 10, vw = (X1 - X0) / NV, V0 = 7, V1 = 35.2, NZ = 5, NA = 7, low = z => { const t = (z - V0) / (V1 - V0); return G + 11 - 2.9 * t * t; }, rise = a => 1.9 * (1 - (2 * a - 1) ** 2), VZ = Array.from({ length: NZ + 1 }, (_, i) => V0 + (V1 - V0) * i / NZ);
for (let k = 0; k < NV; k++) { const x = a => X0 + (k + a) * vw, p = (a, z, o = 0) => [x(a), low(z) + rise(a) + o, z], tone = jitter(b, vault, .03);
  for (let i = 0; i < NZ; i++) for (let j = 0; j < NA; j++) { const a = j / NA, c = (j + 1) / NA, z = VZ[i], q = VZ[i + 1]; addQuad(b, p(a, q), p(c, q), p(c, z), p(a, z), i % 2 ? tone : shade(vault, 1.06));
    if (i >= NZ - 1) addQuad(b, p(a, z, -.3), p(c, z, -.3), p(c, q, -.3), p(a, q, -.3), 0xb6b9b4); }
  for (let j = 0; j < NA; j++) { const a = j / NA, c = (j + 1) / NA; addQuad(b, p(a, V1, -.34), p(c, V1, -.34), p(c, V1, .1), p(a, V1, .1), white); addQuad(b, p(a, V1, .1), p(c, V1, .1), p(c, V1 - .3, .1), p(a, V1 - .3, .1), white);
    addQuad(b, [x(c), low(V0) - 2.5, V0], [x(a), low(V0) - 2.5, V0], p(a, V0, .08), p(c, V0, .08), white);
    // Glazed arch over the front wall.
    const y = low(ZF) - .4; addQuad(b, [x(a), y, ZF], [x(c), y, ZF], p(c, ZF, -.02), p(a, ZF, -.02), jitter(b, glass, .2), (j * 3 + k) % 5 === 0 ? GLOW : 0); if (j) addStrut(b, [x(a), y, ZF + .04], p(a, ZF + .04, -.1), .035, frame); } }
for (let k = 0; k <= NV; k++) for (let i = 0; i < NZ; i++) { const x = X0 + k * vw, z = VZ[i], q = VZ[i + 1], e = .22, o = .16; addQuad(b, [x - e, low(q) + o, q], [x + e, low(q) + o, q], [x + e, low(z) + o, z], [x - e, low(z) + o, z], 0xa3aaac); if (k === 0 || k === NV) { const s = k ? 1 : -1, w = [[x + s * e, low(q) - .35, q], [x + s * e, low(z) - .35, z], [x + s * e, low(z) + o, z], [x + s * e, low(q) + o, q]]; addQuad(b, ...(s > 0 ? w : w.reverse()), white); } }

// Landside front: glass between white fins on the vault springings.
const f = wallFrame('front', ZF, CX), U = (X1 - X0) / 2, FT = low(ZF) - .4, Y2 = G + 4.6;
bar(b, f, -U, U, 0, G + .12, -.1, .3, stoneD);
for (let k = 0; k < NV; k++) { const a = -U + k * vw, c = a + vw;
  curtainWall(b, f, a, c, G + .12, Y2 - .4, { cols: 4, rows: 1, glass, frame, lit: .6, d: 0, bar: .06, depth: .09 }); bar(b, f, a, c, Y2 - .4, Y2 + .4, 0, .2, metal);
  curtainWall(b, f, a, c, Y2 + .4, FT, { cols: 5, rows: 2, glass, frame, lit: .34, d: 0, bar: .06, depth: .09 }); }
for (let k = 0; k <= NV; k++) { const u = -U + k * vw; bar(b, f, u - .2, u + .2, 0, FT + .3, 0, .6, white); addStrut(b, f(u, FT - 1.4, .5), f(u, low(V1) - .3, V1 - ZF - .3), .1, white); }

// Plain pale end walls of the hall with a few small windows.
for (const s of BOTH) { const x = s < 0 ? X0 : X1, [l, g] = s < 0 ? run(x, ZM, x, ZF) : run(x, ZF, x, ZM), zAt = u => s < 0 ? ZM + u : ZF - u, n = 9, w = l / n;
  bar(b, g, 0, l, 0, G + .9, 0, .1, stoneD);
  for (let k = 0; k < n; k++) { const a = k * w, c = a + w, h = u => zAt(u) < V0 ? YG + .5 : low(zAt(u)) - .05, m = Math.min(h(a), h(c));
    addQuad(b, g(a, G + .9, 0), g(c, G + .9, 0), g(c, h(c), 0), g(a, h(a), 0), metalD);
    const r = 3, y0 = G + .93, q = (m - y0) / r; for (let i = 0; i < r; i++) panel(b, g, a + .02, c - .02, y0 + i * q + .02, y0 + (i + 1) * q - .02, .04, jitter(b, 0xbcc0bd, .03));
    if (zAt(a + w / 2) > 12 && zAt(a + w / 2) < 30) curtainWall(b, g, a + 1.1, c - 1.1, G + 5.4, G + 7, { cols: 2, rows: 1, glass, frame, lit: .4, d: .06, bar: .06, depth: .08 }); } }

// Green flat strip between hall and apron strip, with upstands and a pipe run.
addQuad(b, [X0, YG, V0], [X1, YG, V0], [X1, YG, -4.6], [X0, YG, -4.6], green);
for (const x of [X0, X1]) addBox(b, x - .12, x + .3, YG - .2, YG + .55, -4.6, V0, white);
for (let i = 0; i < 11; i++) { const x = -40 + i * 8.9; addBox(b, x - .2, x + .2, YG, YG + .32, -2.6, 4.2, white); if (i < 10) { addPolyFrustum(b, { cx: x + 4.4, cz: -1.2, y0: YG, y1: YG + .9, r0: .9, r1: .9, sides: 8, hex: 0x55705c }); addBox(b, x + 2.8, x + 5.8, YG, YG + .7, 3.6, 5.2, 0x8f9896); } }
addBox(b, X0 + .4, X1 - .4, YG + .32, YG + .5, 1.7, 1.95, white);

// Apron strip: baggage doors below, gate lounge above, flat lower end blocks.
function strip(x0, z0, x1, z1, { bay = 5.6, doors = false } = {}) {
  const [l, g] = run(x0, z0, x1, z1), n = Math.max(1, Math.round(l / bay)), w = l / n;
  panel(b, g, 0, l, 0, S, 0, metalD); bar(b, g, 0, l, 0, G + .9, 0, .1, stoneD);
  for (let k = 0; k < n; k++) { const a = k * w, c = a + w;
    for (const [p, q] of [[Y2 - .1, Y2 + 1.1], [S - 1.5, S - .4]]) panel(b, g, a + .02, c - .02, p + .02, q - .02, .05, jitter(b, metal, .05));
    for (const m of [[a, a + .5], [c - .5, c]]) panel(b, g, m[0], m[1], G + .9, Y2 - .1, .05, stone);
    if (doors && k % 3 === 1) { panel(b, g, a + .5, c - .5, G, Y2 - .5, .11, 0x838a8b); for (let y = G + .3; y < Y2 - .6; y += .45) panel(b, g, a + .5, c - .5, y, y + .05, .12, 0x656c6e); bar(b, g, a + .4, c - .4, Y2 - .5, Y2 - .35, 0, .6, 0xa58b3c); }
    else { panel(b, g, a + .5, c - .5, G + .9, G + 1.7, .05, stone); curtainWall(b, g, a + .5, c - .5, G + 1.7, Y2 - .1, { cols: 3, rows: 1, glass, frame, lit: .3, d: .02, bar: .05, depth: .07 }); }
    glazing(g, a + .12, c - .12, Y2 + 1.1, S - 1.5, { cols: 3, rows: 1, lit: .4 }); }
  bar(b, g, 0, l, S - .4, S + .3, -.4, .3, white);
}
strip(S1, ZB, S0, ZB, { doors: true }); strip(S1, ZM, S1, ZB); strip(S0, ZB, S0, ZM); strip(S0, ZM, X0, ZM); strip(X1, ZM, S1, ZM);
addQuad(b, [S0, S, ZM], [M0, S, ZM], [M0, S, ZB], [S0, S, ZB], 0x7e8990); addQuad(b, [M1, S, ZM], [S1, S, ZM], [S1, S, ZB], [M1, S, ZB], 0xa4acb2);
addBox(b, 52.6, 56.4, S, S + 1.2, -17, -14.5, metal);
// Grey roof of the strip: one long slope that rises to the apron edge.
const R0 = -4.6, R1 = -26.6, ry = z => G + 12 + 2.1 * ((R0 - z) / (R0 - R1)) ** 1.35, NR = 26, NS = 2, rz = i => R0 + (R1 - R0) * i / NS, E0 = M0 - .5, E1 = M1 + .4, rw = (E1 - E0) / NR;
for (let i = 0; i < NS; i++) { const z = rz(i), q = rz(i + 1), y = ry(z), v = ry(q);
  for (let k = 0; k < NR; k++) { const a = E0 + k * rw, c = a + rw; addQuad(b, [a, y, z], [c, y, z], [c, v, q], [a, v, q], jitter(b, slate, .04)); if (k) { addQuad(b, [a - .06, y, z], [a, y + .1, z], [a, v + .1, q], [a - .06, v, q], 0x7c8993); addQuad(b, [a, y + .1, z], [a + .06, y, z], [a + .06, v, q], [a, v + .1, q], 0x586670); } }
  for (const s of BOTH) { const x = s < 0 ? E0 : E1, w = [[x, y - .5, z], [x, v - .5, q], [x, v + .1, q], [x, y + .1, z]], wx = s < 0 ? M0 : M1, u = [[wx, S - .1, z], [wx, S - .1, Math.max(q, ZB)], [wx, ry(Math.max(q, ZB)) - .3, Math.max(q, ZB)], [wx, y - .3, z]]; addQuad(b, ...(s > 0 ? w : w.reverse()), white); addQuad(b, ...(s > 0 ? u : u.reverse()), metal); } }
addQuad(b, [E1, ry(R1) - .5, R1], [E0, ry(R1) - .5, R1], [E0, ry(R1) + .1, R1], [E1, ry(R1) + .1, R1], white); addQuad(b, [E0, ry(R1) - .5, R1], [E1, ry(R1) - .5, R1], [E1, ry(ZB) - .5, ZB], [E0, ry(ZB) - .5, ZB], 0xaeb2ae);
addQuad(b, [E0, ry(R0) - .5, R0], [E1, ry(R0) - .5, R0], [E1, ry(R0) + .1, R0], [E0, ry(R0) + .1, R0], white);
{ const [l, g] = run(M1, ZB, M0, ZB); panel(b, g, 0, l, S, ry(ZB) - .4, -.02, metalD); glazing(g, .5, l - .5, S + .4, ry(ZB) - .6, { cols: 34, rows: 1, lit: .4 });
  const [m, h] = run(M0, R0 - .5, M1, R0 - .5); panel(b, h, 0, m, YG, ry(R0) - .4, 0, metal); glazing(h, .5, m - .5, YG + 1, ry(R0) - .6, { cols: 28, rows: 1 }); }

// Eleven white masts on the green strip, booms down to the roof, stays between.
const mx = k => -41 + k * 8.9, AY = G + 17.4, top = k => [mx(k), AY, -4.2], tip = k => [mx(k), ry(-15) + .35, -15];
for (let k = 0; k < 11; k++) { const x = mx(k);
  addStrut(b, [x, YG, 2.4], top(k), .24, white); addStrut(b, top(k), tip(k), .19, white); addStrut(b, [x, ry(R0) - .2, -4.9], top(k), .12, white);
  addBox(b, x - .35, x + .35, YG, YG + .4, 2, 2.8, metalD); addBox(b, x - .3, x + .3, ry(-15), ry(-15) + .5, -15.3, -14.7, white);
  if (k < 10) { addStrut(b, top(k), top(k + 1), .13, white); addStrut(b, top(k), tip(k + 1), .035, 0x9aa1a3); addStrut(b, top(k + 1), tip(k), .035, 0x9aa1a3); } }

// Kerb canopies: two solid square ones at the doors, glazed shelters between.
const cy = G + 3.7;
for (const [a, c] of [[-20.4, -8.2], [25.8, 37.6]]) { const z0 = ZF + .3, z1 = 43; addBox(b, a, c, cy, cy + .3, z0, z1, 0x7a8686, 0, { bottom: true }); for (let i = 0; i < 4; i++) { const w = (c - a) / 4; addBox(b, a + i * w + .04, a + (i + 1) * w - .04, cy + .3, cy + .34, z0 + .5, z1 - .2, i % 2 ? 0x7c8a89 : 0x86938f); }
  const g = wallFrame('front', z1, (a + c) / 2), w = (c - a) / 2; bar(b, g, -w - .1, w + .1, cy - .1, cy + .55, -.35, .1, white); for (const s of BOTH) bar(b, wallFrame(s < 0 ? 'left' : 'right', w, (a + c) / 2, (z0 + z1) / 2), -(z1 - z0) / 2 + .4, (z1 - z0) / 2, cy - .1, cy + .55, -.3, .1, white);
  const t = a < 0 ? '출발' : '도착'; bar(b, g, -1.7, 1.7, cy - .06, cy + .52, .1, .2, sea); signText(b, g, t, 0, cy + .04, .4, { d: .22, bucket: GLOW, gap: .25 });
  for (const x of [a + 1.2, c - 1.2]) for (const z of [35.6, 41.4]) { addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: cy, r0: .2, r1: .2, sides: 10, hex: white, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + .5, r0: .28, r1: .28, sides: 10, hex: stoneD }); }
  for (const z of [35.6, 39.4]) addBox(b, (a + c) / 2 - 2, (a + c) / 2 + 2, cy - .06, cy - .01, z - .1, z + .1, 0xe9dcc0, GLOW, { bottom: true, top: false }); }
for (const [a, c] of [[X0 - .4, -21.2], [-7.4, 25], [38.4, X1 + .6]]) { const z0 = 36.6, z1 = 42.2, y = G + 3.2, n = Math.round((c - a) / 2.4), w = (c - a) / n;
  for (let i = 0; i < n; i++) { const x = a + i * w, d = z1 - z0, z = z0, h = jitter(b, 0x5f7f80, .12); addQuad(b, [x, y + .1, z + d], [x + w, y + .1, z + d], [x + w, y + .1, z], [x, y + .1, z], h); addQuad(b, [x, y + .08, z], [x + w, y + .08, z], [x + w, y + .08, z + d], [x, y + .08, z + d], h); }
  for (let i = 0; i <= n; i++) addBox(b, a + i * w - .05, a + i * w + .05, y, y + .2, z0, z1, white, 0, { bottom: true }); for (const z of [z0, (z0 + z1) / 2, z1]) addBox(b, a, c, y - .06, y + .22, z - .07, z + .07, white, 0, { bottom: true });
  for (let i = 0; i <= n; i += 3) for (const z of [z0 + .2, z1 - .2]) addPolyFrustum(b, { cx: a + i * w, cz: z, y0: G, y1: y, r0: .09, r1: .09, sides: 8, hex: white, capTop: false }); }
{ const g = wallFrame('front', 42.3, 8.8), y = G + 3.45; signText(b, g, '여수공항', 0, y + .25, 2.5, { d: .1, hex: 0xd3d6cf, bucket: GLOW, gap: .26, w: .12 });
  for (const u of [-5.4, -3.6, -1.4, .8, 3.1, 5.4]) addStrut(b, g(u, y - .2, 0), g(u, y + 2.5, 0), .04, frame); for (const v of [.55, 2.2]) bar(b, g, -5.7, 5.7, y + v, y + v + .07, -.04, .04, frame); }
for (const x of [CX - 2 * vw - vw / 2, CX - vw / 2, CX + vw / 2, CX + 2 * vw + vw / 2]) { const u = x - CX;
  bar(b, f, u - 2.1, u + 2.1, G, G + 2.95, .05, 1.3, frame);
  for (const [p, q] of [[-1.95, -1], [-.95, -.03], [.03, .95], [1, 1.95]]) panel(b, f, u + p, u + q, G + .08, G + 2.45, 1.32, Math.abs(p + q) > 2 ? 0x55707b : 0x8fa4a8, Math.abs(p + q) > 2 ? 0 : GLOW);
  for (const p of [-.98, 0, .98]) bar(b, f, u + p - .03, u + p + .03, G, G + 2.5, 1.3, 1.36, 0xa7adad); }

// Forecourt slab, steps, planters, benches, trolleys, stop posts.
const PZ = 43.4, PA = X0 - 1, PB = X1 + 1;
addBox(b, PA, PB, 0, G - .04, ZF, PZ, 0x79756d); paving(b, PA + .1, PB - .1, ZF + .32, PZ - .4, G - .005, { size: 5, hex: 0x9b968b, bed: false }); addBox(b, PA, PB, G - .04, G + .02, PZ - .35, PZ, 0xa9a69c);
for (let i = 0; i < 8; i++) addBox(b, PA, PB, 0, G - .3 * (i + 1), PZ + i * .36, PZ + (i + 1) * .36, i % 2 ? 0x8c887e : 0x969287);
for (const x of [CX - 24, CX, CX + 24]) for (const s of BOTH) handrail(b, [[x + s * .9, G, PZ - .1], [x + s * .9, G - 2.35, PZ + 2.75]], { h: .92, step: 1.3, rails: 2 });
addBox(b, PA + 1, PB - 1, G, G + .02, PZ - 1.3, PZ - 1, 0xa38843);
for (let i = 0; i < 18; i++) { const x = PA + 1.2 + i * (PB - PA - 2.4) / 17; addPolyFrustum(b, { cx: x, cz: PZ - .7, y0: G, y1: G + .8, r0: .08, r1: .08, sides: 7, hex: 0x868c8d }); addPolyFrustum(b, { cx: x, cz: PZ - .7, y0: G + .56, y1: G + .66, r0: .09, r1: .09, sides: 7, hex: 0xb39544, capTop: false }); }
let seed = 3;
for (const x of [X0 + 3, X0 + 6.6, X1 - 6.6, X1 - 3]) { addBox(b, x - 1.6, x + 1.6, G, G + .5, 38, 39.6, 0x8a867c); addBox(b, x - 1.48, x + 1.48, G + .5, G + .53, 38.12, 39.48, 0x4a4034); for (let k = 0; k < 2; k++) addBlob(b, { x: x - .72 + k * 1.44, y: G + .8, z: 38.8, rx: .78, ry: .42, rz: .55, midHex: k % 2 ? 0x45573d : 0x526244, jit: .3, seed: seed += 9 }); }
for (const x of [CX - 15, CX - 5, CX + 5, CX + 15]) { for (let k = 0; k < 4; k++) addBox(b, x - 1, x + 1, G + .42, G + .46, 37 + k * .13, 37.11 + k * .13, 0x7c6047, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * .8 - .04, x + s * .8 + .04, G, G + .42, 37.02, 37.5, frame); }
for (let k = 0; k < 6; k++) { const a = CX + 20 + k * .34, z = 34.4; addBox(b, a - .3, a + .3, G + .18, G + .22, z, z + .55, 0x9aa1a2, 0, { bottom: true }); for (const d of [.05, .5]) addStrut(b, [a - .3, G + .2, z + d], [a - .36, G + 1.02, z + d], .018, 0x9aa1a2); addBox(b, a - .39, a - .34, G + 1, G + 1.05, z, z + .55, sea); }
for (const [x, t] of [[CX - 19, '버스'], [CX + 19, '택시']]) { addBox(b, x - .05, x + .05, G, G + 2.7, 42.1, 42.2, frame); const g = wallFrame('front', 42.21, x); bar(b, g, -.55, .55, G + 2.2, G + 2.75, -.1, .02, sea); signText(b, g, t, 0, G + 2.31, .33, { d: .035 }); }

// Boarding bridge: glazed link from the wall to a rotunda, then a telescopic
// tunnel of length L turned by a from straight out, with the cab at its end.
function bridge(x0, x1, zR, a, L, hex) {
  const y0 = G + 5, y1 = G + 7.7, link = [[x0, ZB + .4], [x1, zR]];
  const seg = (o, t, l0, l1, w, y, h, dy, c, ribs) => { const n = [-t[1], t[0]], q = (l, s, k) => [o[0] + t[0] * l + n[0] * s, y + k * h - dy * l, o[1] + t[1] * l + n[1] * s];
    addQuad(b, q(l1, w, 0), q(l0, w, 0), q(l0, w, 1), q(l1, w, 1), c); addQuad(b, q(l0, -w, 0), q(l1, -w, 0), q(l1, -w, 1), q(l0, -w, 1), c);
    addQuad(b, q(l0, w, 1), q(l0, -w, 1), q(l1, -w, 1), q(l1, w, 1), shade(c, 1.05)); addQuad(b, q(l0, -w, 0), q(l0, w, 0), q(l1, w, 0), q(l1, -w, 0), shade(c, .7));
    addQuad(b, q(l1, -w, 0), q(l1, w, 0), q(l1, w, 1), q(l1, -w, 1), shade(c, .8)); addQuad(b, q(l0, w, 0), q(l0, -w, 0), q(l0, -w, 1), q(l0, w, 1), shade(c, .8));
    const strip = (l, m, e, k0, k1, g) => { for (const s of BOTH) { const z = [q(l, s * e, k0), q(m, s * e, k0), q(m, s * e, k1), q(l, s * e, k1)]; addQuad(b, ...(s > 0 ? [z[1], z[0], z[3], z[2]] : z), g); } };
    if (ribs) for (let l = l0 + .5; l < l1 - .3; l += ribs) strip(l, l + .07, w + .02, 0, 1, shade(c, .72)); else strip(l0 + .5, l1 - 2.2, w + .02, .36, .8, glass); };
  const dx = x1 - x0, dz = zR - link[0][1], ll = Math.hypot(dx, dz), t = [Math.sin(a), -Math.cos(a)], o = [x1, zR], at = l => [x1 + t[0] * l, zR + t[1] * l];
  seg(link[0], [dx / ll, dz / ll], 0, ll, 1.35, y0, 2.7, 0, hex, 0);
  addPolyFrustum(b, { cx: x1, cz: zR, y0: y0 - .1, y1: y1 + .25, r0: 2, r1: 2, sides: 14, hex: metal, capBot: true }); addPolyFrustum(b, { cx: x1, cz: zR, y0: 0, y1: y0, r0: .5, r1: .5, sides: 10, hex: metalD, capTop: false });
  const m = L * .55; seg(o, t, 1.7, m + .4, 1.35, y0 + .02, 2.6, .04, shade(hex, .97), 1.3); seg(o, t, m, L - 1.2, 1.6, y0 - .12, 2.95, .04, shade(hex, .9), 1.3);
  const c = at(L); addPolyFrustum(b, { cx: c[0], cz: c[1], y0: y0 - 1.1, y1: y0 + 2.1, r0: 1.95, r1: 1.95, sides: 12, hex, capBot: true }); addPolyFrustum(b, { cx: c[0], cz: c[1], y0: y0 + .4, y1: y0 + 1.15, r0: 1.97, r1: 1.97, sides: 12, hex: glass, capTop: false });
  const p = at(L - 4.4); for (const s of BOTH) { const e = [p[0] - t[1] * s * 1.4, p[1] + t[0] * s * 1.4]; addBox(b, e[0] - .16, e[0] + .16, 0, y0 - .5, e[1] - .16, e[1] + .16, 0xb08d3a); addPolyFrustum(b, { cx: e[0], cz: e[1], y0: 0, y1: G + .4, r0: .45, r1: .45, sides: 10, hex: 0x3b3d3e }); }
}
bridge(-30, -29.5, -36, -.72, 21, white); bridge(37, 37.5, -36, -.37, 20, white);
await finishModel(b, id, { quantum: .004, fine: 1 });
