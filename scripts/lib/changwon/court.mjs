// Changwon district court: long granite front with a tall pillared porch, courtroom blocks behind it.
import { addBox, edge, walls, ribbon, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { panels, fin, parapet, plant, steps, poles, curtain, bands, rect } from './modern.mjs';
import { turn } from './giwa.mjs';

const WHITE = 0xd0ccc1, STONE = 0xc3baa9, DARK = 0x9d9484, GREY = 0xa5a8a7, FRAME = 0xb5babb, PANE = 0x566f7b, WARM = 0xa8a08c, low = -8, y0 = 1.5;

export function court(L) {
  const { b, d } = L, h = 3.8, X0 = -57, X1 = 39, F = 32.8, B = 19, C = -9, W = 13, lit = (c, f) => (c * 7 + f * 5 + c * f) % 8 === 0;
  const o = { y0, h, low, bay: 4, band: 1.5, wall: STONE, pier: WHITE, pierW: 1.05, out: .5, glass: PANE, frame: FRAME, lit, mull: 2 };
  // Front slab, six storeys, with a two storey dark granite base and a set back cornice.
  for (const [p, q] of [[[C - W, F], [X0, F]], [[X1, F], [C + W, F]]]) { const e = edge(p, q, 1); bands(L, e, { ...o, floors: 6 }); fin(b, e, 0, e.len, y0 + h - .1, y0 + h + .5, 0, .72, WHITE); }
  const top = y0 + 6 * h, end = (e, t, n) => { panels(L, e, 0, e.len, low, t, STONE, { w: 2.4, h: 1.27 }); const m = e.len / 2; for (let f = 0; f < n; f++) { e.quad(b, m - 1.3, m + 1.3, y0 + f * h + 1.3, y0 + f * h + 3.2, .05, PANE, GLASS); fin(d, e, m - .05, m + .05, y0 + f * h + 1.3, y0 + f * h + 3.2, .05, .13, FRAME); fin(b, e, m - 1.45, m + 1.45, y0 + f * h + 1.08, y0 + f * h + 1.3, 0, .2, WHITE); } };
  end(edge([X0, F], [X0, B], 1), top, 6); end(edge([X1, B], [X1, F], 1), top, 6);
  bands(L, edge([X0, B], [-33, B], 1), { ...o, floors: 6 }); { const e = edge([-33, B], [X1, B], 1); panels(L, e, 0, e.len, 12, top, STONE, { w: 4, h: 1.9 }); for (let i = 0; i < 17; i++) for (const y of [18.2, 21.8]) e.quad(b, 1.2 + i * 4.2, 3.6 + i * 4.2, y, y + 1.8, .05, (i + (y > 20)) % 6 ? PANE : WARM, (i + (y > 20)) % 6 ? GLASS : GLOW); }
  const S = rect(X0, X1, B, F); parapet(b, S, top, 1.3, WHITE); walls(rect(X0 - .5, X1 + .5, B - .5, F + .55), e => { e.bar(b, 0, e.len, top - .35, top + .25, -.45, .2, WHITE); });
  // Middle: glazed hall behind four pairs of square pillars, heavy entablature, blank round stone above.
  const e = edge([C + W, F + .2], [C - W, F + .2], 1); e.quad(b, 0, e.len, low, y0, .02, DARK); curtain(L, e, 0, e.len, y0, top - 3, { step: 2.17, rows: 7, depth: 0, glass: 0x66828d, frame: FRAME, lit: (i, r) => r < 2 ? i % 3 !== 1 : r === 4 && i % 4 === 1, glow: WARM });
  for (let i = 1; i < 5; i++) fin(b, e, 0, e.len, y0 + i * h + .9, y0 + i * h + 1.3, 0, .3, WHITE);
  for (const x of [-11.6, -4.2, 4.2, 11.6]) { addBox(b, C + x - .85, C + x + .85, low, top - 3, F + 5.2, F + 6.9, WHITE, 0, { top: false }); addBox(b, C + x - 1.1, C + x + 1.1, y0, y0 + 1, F + 4.95, F + 7.15, DARK); addBox(b, C + x - 1.05, C + x + 1.05, top - 3.7, top - 3, F + 5, F + 7.1, STONE, 0, { bottom: true, top: false }); for (let y = 3.6; y < 19; y += 1.6) addBox(d, C + x - .87, C + x + .87, y, y + .05, F + 5.18, F + 6.92, 0x9a958a, 0, { top: false }); }
  addBox(b, C - W - .4, C + W + .4, top - 3, top + 2.4, F - .5, F + 7.6, WHITE, 0, { bottom: true }); addBox(b, C - W - .8, C + W + .8, top + 1.8, top + 2.45, F - .9, F + 8, STONE, 0, { bottom: true }); addBox(d, C - W - .43, C + W + .43, top - 2.3, top - 2.2, F, F + 7.63, 0x9a958a, 0, { top: false });
  for (const s of [-1, 1]) b.pushQuad(0, [C + s * W, low, F - .3], [C + s * W, top - 3, F - .3], [C + s * W, top - 3, F + .6], [C + s * W, low, F + .6], WHITE, [s, 0, 0]);
  { const N = 16, z = F + 7.62, y = top - .35; for (const [r, k, hex] of [[1.5, 0, DARK], [1.2, .03, STONE]]) for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, c = (i + 1) / N * Math.PI * 2; b.pushTri(0, [C, y, z + k], [C + Math.cos(a) * r, y + Math.sin(a) * r, z + k], [C + Math.cos(c) * r, y + Math.sin(c) * r, z + k], hex, [0, 0, 1]); } }
  for (const x of [-8, 0, 8]) for (const z of [2.4]) addBox(b, C + x - .5, C + x + .5, top - 3.08, top - 3.02, F + z, F + z + 1, WARM, GLOW, { bottom: true, top: false });
  for (let i = -3; i <= 3; i++) fin(d, e, W + i * 1.6 - .06, W + i * 1.6 + .06, y0, 4.2, .02, .16, 0x6d7678); addBox(b, C - 6, C + 6, 4.4, 4.75, F + .2, F + 3, GREY, 0, { bottom: true });
  // Porch floor, broad stair, ramp and lamps.
  addBox(b, C - 17, C + 17, low, y0, F, F + 8.6, 0xb4ad9f); steps(b, C - 13, C + 13, F + 8.6, y0, 10, 1, 0xbab3a6, .38, .15); for (let i = 1; i < 9; i++) addBox(d, C - 17 + i * 3.8, C - 16.96 + i * 3.8, y0, y0 + .012, F + .3, F + 8.6, 0x8e887b);
  for (const s of [-1, 1]) { addBox(b, C + s * 13, C + s * 17, low, y0 + .45, F + 8.6, F + 12.6, 0xa9a192); addBox(b, C + s * 15 - .1, C + s * 15 + .1, y0 + .45, y0 + 3.6, F + 10.5, F + 10.7, 0x6b6f70); addBox(b, C + s * 15 - .4, C + s * 15 + .4, y0 + 3.6, y0 + 4.3, F + 10.2, F + 11, WARM, GLOW);
    ribbon(b, [[C + s * 4.4, y0 + .95, F + 8.6], [C + s * 4.4, .95, F + 12.4]], .09, FRAME); for (let i = 0; i < 4; i++) addBox(d, C + s * 4.4 - .03, C + s * 4.4 + .03, y0 - i * .48, y0 + .92 - i * .48, F + 8.7 + i * 1.2, F + 8.76 + i * 1.2, FRAME); }
  b.pushQuad(0, [C + 17, y0, F + 3.6], [C + 17, y0, F + 6.4], [C + 35, .05, F + 6.4], [C + 35, .05, F + 3.6], 0xaca496, [0, 1, 0]); for (const z of [3.6, 6.4]) { b.pushQuad(0, [C + 17, low, F + z], [C + 17, y0, F + z], [C + 35, .05, F + z], [C + 35, low, F + z], 0x9f9788, [0, 0, z > 5 ? 1 : -1]); ribbon(b, [[C + 17, y0 + .9, F + z], [C + 35, .95, F + z]], .07, FRAME); for (let i = 0; i < 9; i++) { const y = y0 - i * .16; addBox(d, C + 17.1 + i * 2.2, C + 17.16 + i * 2.2, y - .1, y + .9, F + z - .03, F + z + .03, FRAME); } }
  // Courtroom block between the slab and the rear wing: taller floors, slit windows.
  const slit = (g, t, n, door = 0) => { if (g.len < 9) { panels(L, g, 0, g.len, low, t, STONE, { w: 2.4, h: 1.4 }); return; } panels(L, g, 0, g.len, low, t, STONE, { w: 3, h: 1.42 }); const m = Math.round(g.len / 3.4), w = g.len / m, H = (t - y0) / n; for (let f = 0; f < n; f++) { fin(b, g, 0, g.len, y0 + (f + 1) * H - .35, y0 + (f + 1) * H - .05, 0, .22, WHITE); for (let c = 0; c < m; c++) { const s = (c + .5) * w, on = lit(c, f); if (door && !f && Math.abs(s - 20) < 7) continue; g.quad(b, s - .75, s + .75, y0 + f * H + 1.1, y0 + (f + 1) * H - .9, .05, on ? WARM : PANE, on ? GLOW : GLASS); fin(d, g, s - .85, s - .7, y0 + f * H + 1.1, y0 + (f + 1) * H - .9, 0, .25, WHITE); fin(d, g, s + .7, s + .85, y0 + f * H + 1.1, y0 + (f + 1) * H - .9, 0, .25, WHITE); } } };
  const t2 = 16.8, t3 = 20.5, M = [[-33, B], [-35.8, -31], [7, -31], [10.4, -10], [46.4, -10], [39, B]]; walls(M, (g, i) => { if (i !== 5 && i !== 3) slit(g, t2, 3, i === 1); }); parapet(b, M, t2, 1, WHITE);
  const R = rect(10, 46, -57, -10); walls(R, (g, i) => { if (i === 2) panels(L, g, 0, g.len, t2, t3, STONE, { w: 3, h: 1.4 }); else slit(g, t3, 4); }); parapet(b, R, t3, 1.1, WHITE);
  // Roof light over the middle hall and machines.
  addBox(b, -22, 2, t2, t2 + 1.6, -18, 8, WHITE); addBox(b, -21, 1, t2 + 1.6, t2 + 2.3, -17, 7, 0x7b949d, GLASS); for (let i = 0; i <= 8; i++) addBox(d, -21.08, 1.08, t2 + 1.6, t2 + 2.38, -17.05 + i * 3, -16.9 + i * 3, FRAME); for (let i = 1; i < 6; i++) addBox(d, -21 + i * 3.7, -20.9 + i * 3.7, t2 + 2.3, t2 + 2.38, -17, 7, FRAME);
  addBox(b, C - 10, C + 10, top, top + 4, B + 1.5, F - 2.5, STONE); parapet(b, rect(C - 10.3, C + 10.3, B + 1.2, F - 2.2), top + 4, .4, WHITE);
  for (const [x, z, y] of [[-42, 26, top], [-30, 26, top], [18, 26, top], [30, 26, top], [20, 4, t2], [32, 4, t2], [22, -28, t3], [34, -44, t3]]) plant(L, x, z, y, 5, 5, 2.4);
  // Rear entrance, flag poles, plain name stone.
  const r = edge([-35, -31], [7, -31], 1); fin(b, r, 14, 26, 4.3, 4.8, 0, 3.4, WHITE); r.quad(b, 15.5, 24.5, y0, 4.2, .08, 0x66828d, GLASS); for (let i = 0; i <= 5; i++) fin(d, r, 15.45 + i * 1.8, 15.55 + i * 1.8, y0, 4.2, .08, .18, FRAME); addBox(b, -21.5, -8.5, low, y0, -35, -31, DARK); steps(b, -20, -10, -35, y0, 9, -1, 0xb0a99b, .34, .16);
  poles(L, [-36, -33, -30], 47, 11); addBox(b, 14, 23, -2, 1.9, 47, 47.8, DARK); addBox(b, 14.6, 22.4, .6, 1.55, 47.78, 47.84, 0x57544d);
  turn(L, 60);
}
