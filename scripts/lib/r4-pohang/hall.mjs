// Pohang culture and arts centre. Read off an aerial view (viewed only): the long green flat roof,
// the raised brown curved roof that crosses it over the stage, the light blue roof at the west end,
// the pointed east wing, the green covered walk to a spiral stair on the hill side, and the two
// round terraces with red paving at both ends. Outline also from OpenStreetMap (ODbL). Estimated:
// heights, windows, cladding joints, porch, rails and colours below the roofs.
import { createLeveled, GLASS, GLOW } from '../leveled-kit.mjs';
import { reader, slab, walls, edge, tube, ribbon, ringWall, prism, grow, circle, roof, panels, curtain, punched, plant, shade, frame, rect } from '../r7-a8/blocks.mjs';

const WHITE = 0xd6d2c8, GRANITE = 0xc2b6a6, GRANITE2 = 0x9b9084, GREEN = 0x4b8f5c, BLUE = 0x7f9cc0, BROWN = 0x8f7a62, RED = 0x8d5a47, PANE = 0x46647a, RAIL = 0xa3abae;
const p = reader(800, 49.09), H = 11.2;
export const MAIN = [p(172, 412), p(262, 392), p(360, 402), p(585, 302), p(640, 205), p(668, 308), p(662, 392), p(540, 424), p(378, 470), p(205, 520)];
const Q = frame(...p(330, 405), Math.atan2(540 - 270, 365 - 292)); // along the brown roof, toward the car park
const TL = 17.6, TW = 4.3;
export const STAGE = rect(Q, -TL, TL, -TW, TW);
export const ROT = [[...p(205, 565), 7.9], [...p(662, 402), 7.7]];
export const WALK = [p(455, 132), p(495, 122), p(545, 300), p(508, 318)];

export function hall() {
  const L = createLeveled({ flat: true, matte: { rough: .7, metal: .04 }, emissive: [1, .86, .6], seed: 5 }), { b, d } = L, F0 = .5;
  ringWall(b, grow(MAIN, .3), -4, F0, GRANITE2);
  walls(MAIN, (e, i) => {
    if (i === 6 || i === 7) { curtain(L, e, F0, H, { floors: 2, bay: 4, band: 1.6, pier: .9, out: .5, hex: WHITE, pierHex: GRANITE, glass: PANE, lit: .18, top: 2 }); return; }
    if (e.len < 5) { panels(L, e, F0, H, { hex: GRANITE, w: 2.6, h: 2.6 }); return; }
    punched(L, e, F0, H, i === 8 ? [[1.4, 3.8], [5.8, 8]] : [[1.6, 3.4], [5.9, 7.7]], { hex: GRANITE, bay: 4.4, win: i === 8 ? 2.7 : 1.7, glass: PANE, w: 4.4, h: 2.7 }); e.bar(b, 0, e.len, H - .8, H, 0, .2, WHITE);
  });
  roof(L, MAIN, H, { h: 1, cap: WHITE, hex: GREEN, w: .45 });
  // Blue roof sheet at the west end, green field joints.
  { const r = [p(180, 417), p(222, 408), p(248, 502), p(210, 512)].map(([x, z]) => [x + .3, z]); slab(b, r, H + .5, BLUE); walls(r, e => e.quad(b, 0, e.len, H, H + .5, 0, shade(BLUE, .8))); const m = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t); for (let i = 1; i < 7; i++) { const a = m(r[0], r[1], i / 7), c = m(r[3], r[2], i / 7); ribbon(d, [[a[0], H + .55, a[1]], [c[0], H + .55, c[1]]], .1, shade(BLUE, .8), { across: [1, 0, 0] }); } }
  // Stage house: granite sides, brown roof bent like a shallow wave, sheet seams.
  const T0 = 15.2, top = v => T0 + 1.5 * (1 - (v / TW) ** 2), rise = u => 1.3 * Math.max(0, -u / TL) ** 2;
  walls(STAGE, (e, i) => { panels(L, e, i % 2 ? F0 : F0, T0 + .1, { hex: i === 1 ? WHITE : GRANITE, w: 4.4, h: 2.7 }); });
  ringWall(b, grow(STAGE, .25), -4, F0, GRANITE2);
  const P = (u, v, o = 0) => { const [x, z] = Q(u, v); return [x, top(Math.min(TW, Math.max(-TW, v))) + rise(u) + o, z]; }, nv = 8, nu = 6, E = TW + .7, U = TL + 1.2;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const [v0, v1] = [j, j + 1].map(k => -E + 2 * E * k / nv), [u0, u1] = [i, i + 1].map(k => -U + 2 * U * k / nu), n = [0, 1, 0]; b.pushQuad(0, P(u0, v0, .5), P(u1, v0, .5), P(u1, v1, .5), P(u0, v1, .5), shade(BROWN, .95 + ((i * 3 + j) % 4) * .035), n); b.pushQuad(0, P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), WHITE, [0, -1, 0]); }
  for (const s of [-1, 1]) for (let i = 0; i < nu; i++) { const [u0, u1] = [i, i + 1].map(k => -U + 2 * U * k / nu); b.pushQuad(0, P(u0, s * E), P(u1, s * E), P(u1, s * E, .5), P(u0, s * E, .5), shade(BROWN, .7)); } for (const s of [-1, 1]) for (let j = 0; j < nv; j++) { const [v0, v1] = [j, j + 1].map(k => -E + 2 * E * k / nv); b.pushQuad(0, P(s * U, v0), P(s * U, v1), P(s * U, v1, .5), P(s * U, v0, .5), WHITE); }
  for (let u = -U + .9; u < U; u += .9) for (let j = 0; j < 4; j++) ribbon(d, [P(u, -E + E * j / 2, .54), P(u, -E + E * (j + 1) / 2, .54)], .07, shade(BROWN, .7), { across: [Q(1, 0)[0] - Q(0, 0)[0], 0, Q(1, 0)[1] - Q(0, 0)[1]] });
  // Entrance end of the stage house: tall glass, doors, porch slab on two posts, steps.
  { const e = edge(Q(TL, TW), Q(TL, -TW), 1), out = e.p(0, 0, 1)[0] - e.p(0, 0, 0)[0], dir = Math.sign(out * (Q(1, 0)[0] - Q(0, 0)[0]) + (e.p(0, 0, 1)[2] - e.p(0, 0, 0)[2]) * (Q(1, 0)[1] - Q(0, 0)[1])), f = dir > 0 ? e : edge(Q(TL, TW), Q(TL, -TW), -1), l = f.len;
    f.quad(b, 1, l - 1, F0, 12.6, .05, PANE, GLASS); f.quad(b, 1.1, l - 1.1, F0 + .1, 3.4, .08, 0xb0a58c, GLOW); for (const y of [3.5, 6.5, 9.5, 12.6]) f.bar(b, .8, l - .8, y - .12, y + .12, .04, .24, WHITE); for (let s = 1; s <= l - .9; s += (l - 2) / 5) f.bar(b, s - .07, s + .07, F0, 12.6, .04, .2, WHITE); for (let s = 1.6; s < l - 1; s += 1.25) f.bar(d, s, s + .06, F0, 3.4, .08, .16, 0x51585b);
    f.bar(b, -.6, l + .6, 4, 4.5, 0, 4.6, WHITE); for (const s of [.2, l - .2]) { const [x, , z] = f.p(s, 0, 4); tube(b, [[x, -1, z], [x, 4, z]], .28, GRANITE, { sides: 10 }); } for (let k = 0; k < 4; k++) f.bar(b, -1 - k * .3, l + 1 + k * .3, -2.5, F0 - .02 - k * .13, 0, 5 + k * .34, k % 2 ? 0xa9a298 : 0xb5aea3); }
  // Roof huts and plant on the green roof.
  { const G = frame(...p(405, 372), -.2); prism(b, rect(G, -3, 3, -2.4, 2.4), H, H + 3, WHITE, { top: GREEN }); prism(b, rect(G, -3.2, 3.6, 2.9, 3.4), H, H + 1.6, WHITE); const K = frame(...p(560, 360), -.27); plant(L, K, 0, 0, 2.6, 1.8, H, 1.5); plant(L, K, -5, 1, 2, 1.6, H, 1.3); const e = p(520, 455); prism(b, rect(frame(...e, -.3), -1.8, 1.8, -3, 2.6), H - 2, H - 1.5, WHITE, { top: GREEN, under: true }); }
  // Round terraces: low drum, red paving, white ring wall with coping, posts and rail.
  for (const [k, [x, z, r]] of ROT.entries()) { const y = 4.2, n = 28, R = circle(x, z, r, n), I = circle(x, z, r - .45, n), W = circle(x, z, r - 1.6, n);
    ringWall(b, circle(x, z, r - .5, n), -4, y - .4, GRANITE); walls(circle(x, z, r - .45, n), (e, i) => { if (i % 2) return; e.quad(b, .15, e.len - .15, .9, 3.1, .03, i % 6 ? PANE : 0xb0a58c, i % 6 ? GLASS : GLOW); e.bar(d, .1, e.len - .1, .8, .9, 0, .12, WHITE); });
    slab(b, R, y - .4, WHITE, { down: true }); ringWall(b, R, y - .4, y + 1, WHITE); ringWall(b, I.slice().reverse(), y, y + 1, WHITE); slab(b, R, y + 1, WHITE, { holes: [I] }); slab(b, I, y, k ? 0x8f8c7c : 0xa39c90, { holes: [W] }); slab(b, W, y + .01, RED);
    const t = circle(x, z, r - .22, n); for (let i = 0; i < n; i++) { const a = t[i], c = t[(i + 1) % n]; ribbon(b, [[a[0], y + 1.5, a[1]], [c[0], y + 1.5, c[1]]], .07, RAIL); ribbon(d, [[a[0], y + 1, a[1]], [a[0], y + 1.5, a[1]]], .06, RAIL, { across: [1, 0, 0] }); }
    for (let g = 1; g < 4; g++) { const c = circle(x, z, (r - 1.6) * g / 4, 20); for (let i = 0; i < 20; i++) { const a = c[i], e = c[(i + 1) % 20]; ribbon(d, [[a[0], y + .025, a[1]], [e[0], y + .025, e[1]]], .06, 0x6e4637, { across: [Math.cos(i / 20 * 6.283), 0, Math.sin(i / 20 * 6.283)] }); } } }
  // Covered walk to the hill side and its spiral stair.
  walls(WALK, (e, i) => { if (i === 2) return; panels(L, e, -2, 6.4, { hex: GRANITE, w: 4, h: 2.8 }); if (e.len > 8) for (let s = 1.4; s < e.len - 2; s += 3.4) { e.quad(b, s, s + 2, 3.4, 5.2, .03, PANE, GLASS); e.bar(d, s - .1, s + 2.1, 3.25, 3.4, 0, .14, WHITE); } }); roof(L, WALK, 6.4, { h: .7, cap: WHITE, hex: GREEN, w: .3 });
  { const [x, z] = p(476, 116), n = 22; tube(b, [[x, -1, z], [x, 8.2, z]], .16, RAIL, { sides: 8 }); let q = null; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 3, y = .3 + i / n * 6.1, r = 1.9, s = [x + Math.cos(a) * r, y, z + Math.sin(a) * r], g = [x + Math.cos(a + .43) * r, y, z + Math.sin(a + .43) * r]; b.pushTri(0, [x, y, z], s, g, 0x8d9698, [0, 1, 0]); if (q) { ribbon(b, [q.map((v, k) => k === 1 ? v + 1 : v), s.map((v, k) => k === 1 ? v + 1 : v)], .07, RAIL); ribbon(b, [q, s], .22, RAIL); } ribbon(d, [s, [s[0], y + 1, s[2]]], .05, RAIL, { across: [Math.cos(a), 0, Math.sin(a)] }); q = s; } }
  L.info = { top: P(-U, 0, .5)[1] }; return L;
}
