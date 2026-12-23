// Changwon city hall, 151 Jungang-daero, Uichang-gu.
// Front after the photo "Changwon City Hall" on Wikimedia Commons (looked at only): four storeys in cream panels with punched
// windows, a boxed portico over the open entrance with the name on it, a round pink stair tower in the gap on each side,
// link bands in front of the towers, a big screen on top of the portico.
// Plan: OpenStreetMap footprint (ODbL), wing tips and portico set after the aerial view (looked at only).
// Estimated: heights (from storey counts), rear, ends of the wings, roof rooms. The screen is as in the photo of 2016, left blank.
// Local frame: x along the front, z toward the round plaza; the caller's turn sets it 10 degrees off east.
import { addBox, edge, lathe, GLASS, GLOW } from '../leveled-kit.mjs';
import { panels, fin, parapet, plant, steps, poles, curtain } from '../changwon/modern.mjs';
import { turn } from '../changwon/giwa.mjs';
import { write } from './letters.mjs';

const CREAM = 0xcfc8b8, SHADE = 0xbdb6a7, PINK = 0xb89d8e, JOINT = 0x8f897d, PANE = 0x4b666e, DARK = 0x5d5a55, H = 3.9, Y0 = .7, TOP = Y0 + 4 * H + 2.1;

/** Panel wall with n punched windows a floor, glass set back in the openings. */
function punched({ b, d }, e, n, { s0 = 0, s1 = e.len, floors = 4, first = 0, ww = .78, sill = 1.55, wh = 1.75, y0 = Y0, top = TOP, low = -4, lit = () => false, wide = null, hex = CREAM } = {}) {
  const w = (s1 - s0) / n, r = -.28, g0 = y0 + first * H; e.quad(b, s0, s1, g0, top - 1, r, PANE, GLASS);
  if (!first) e.quad(b, s0, s1, low, y0 + .02, .03, DARK);
  let y = g0;
  for (let f = first; f <= floors; f++) { const a = y0 + f * H + sill, last = f === floors, y1 = last ? top : a; if (last) y = y0 + (f - 1) * H + sill + wh; e.quad(b, s0, s1, y, y1, 0, hex);
    if (!last) b.pushQuad(0, e.p(s0, a, 0), e.p(s1, a, 0), e.p(s1, a, r), e.p(s0, a, r), SHADE, [0, 1, 0]); if (y > g0) b.pushQuad(0, e.p(s0, y, 0), e.p(s1, y, 0), e.p(s1, y, r), e.p(s0, y, r), SHADE, [0, -1, 0]);
    if (last) break; y = a + wh;
    const m = wide?.includes(f) ? n / 2 : n, W = (s1 - s0) / m, q = wide?.includes(f) ? .88 : ww; for (let i = 0; i <= m; i++) { const p0 = Math.max(s0, s0 + i * W - W * (1 - q) / 2), p1 = Math.min(s1, s0 + i * W + W * (1 - q) / 2); e.quad(b, p0, p1, a, a + wh, 0, hex); }
    for (let i = 0; i < m; i++) { const p0 = s0 + (i + (1 - q) / 2) * W, p1 = s0 + (i + (1 + q) / 2) * W, c = (p0 + p1) / 2; if (lit(i, f)) e.quad(b, p0, p1, a, a + wh, r + .03, 0x7f8f8c, GLOW); e.quad(d, c - .04, c + .04, a, a + wh, r + .05, 0x343c3e); if (q > .8) for (const t of [-.25, .25]) e.quad(d, c + t * (p1 - p0) - .03, c + t * (p1 - p0) + .03, a, a + wh, r + .05, 0x343c3e); for (const [s, k] of [[p0, 1], [p1, -1]]) { const u = e.p(1, 0).map((v, j) => (v - e.p(0, 0)[j]) * k); d.pushQuad(0, e.p(s, a, 0), e.p(s, a + wh, 0), e.p(s, a + wh, r), e.p(s, a, r), SHADE, u); } }
    for (const v of [a, a + wh]) e.quad(d, s0, s1, v - .02, v + .02, .015, JOINT); e.quad(d, s0, s1, a - .8, a - .76, .015, JOINT);
  }
  e.quad(d, s0, s1, top - 1.4, top - 1.36, .015, JOINT); for (let i = 0; i <= n; i++) { const s = Math.min(s1 - .02, Math.max(s0 + .02, s0 + i * w)); if (!wide) e.quad(d, s - .02, s + .02, g0, top, .018, JOINT); else for (let f = first; f <= floors; f++) if (!(wide.includes(f) && i % 2)) e.quad(d, s - .02, s + .02, Math.max(g0, y0 + (f - 1) * H + sill + wh), f === floors ? top : y0 + f * H + sill + (i % (wide.includes(f) ? 2 : 1) ? 0 : wh), .018, JOINT); }
}

export function changwonHall(L) {
  const { b, d } = L, lit = (i, f) => (i * 5 + f * 7 + i * f) % 9 === 0, c = 4.4, F = 6.7, B = -18, P = 13.9, x0 = c - 14, x1 = c + 14, gap = 6.4, l = x0 - gap, r = x1 + gap;
  b.flat = true;
  // West and east parts of the long block, open at ground level on the west front.
  const front = (p, q, n) => { const e = edge([q, F], [p, F], 1); punched(L, e, n, { first: 1, wide: [1], lit, low: 0 });
    b.pushQuad(0, [p, Y0 + H, F], [q, Y0 + H, F], [q, Y0 + H, F - 3], [p, Y0 + H, F - 3], SHADE, [0, -1, 0]); const g = edge([q, F - 3], [p, F - 3], 1); curtain(L, g, 0, g.len, Y0, Y0 + H, { step: 2.9, rows: 2, depth: 0, glass: PANE, frame: 0x6b7374, lit: (i, k) => k === 0 && i % 4 === 1 }); g.quad(b, 0, g.len, -4, Y0, .02, DARK);
    for (let i = 0; i <= n / 2; i++) { const x = p + .5 + (q - p - 1) * i / (n / 2); addBox(b, x - .5, x + .5, -4, Y0 + H, F - 1, F - .02, CREAM); } addBox(b, p, q, -4, .35, F - 3, F, 0xa9a499); };
  front(-45, l, 10); front(r, 50, 8);
  for (const [x, k] of [[l, 1], [r, -1]]) { const e = k > 0 ? edge([x, -4], [x, F], -1) : edge([x, F], [x, -4], -1); panels(L, e, 0, e.len, Y0 + H, TOP, CREAM, { w: 1.9, h: 1.9, joint: JOINT, line: .02 }); e.quad(b, 0, e.len, -4, Y0 + H, -.01, CREAM); e.quad(b, 4, 5.4, Y0 + 2 * H + 1.5, Y0 + 2 * H + 3, .03, PANE, GLASS); }
  // Wings swept forward, their ends and the rear.
  const W = [[-90.5, 12.6], [-78.6, 25.3], [-45, F], [-53, B], [-65, -14.5]], E = [[50, F], [67, 23], [86, 9], [65, -17], [57.8, B]];
  const wall = (p, q, n, o) => punched(L, edge(p, q, 1), n, { lit, ...o });
  wall(W[2], W[1], 12, { wide: [1] }); wall(W[1], W[0], 4, { ww: .55 }); wall(W[0], W[4], 12); wall(W[4], W[3], 4);
  wall(E[1], E[0], 8, { wide: [1] }); wall(E[2], E[1], 6, { ww: .6 }); wall(E[3], E[2], 10); wall(E[4], E[3], 2); wall(W[3], E[4], 34);
  for (const q of [W, E, [[l, F], [l, B], [-53, B], [-45, F]], [[50, F], [57.8, B], [r, B], [r, F]]]) parapet(b, q, TOP - 1.1, 1.1, CREAM, 0x7d9488);
  // Higher middle behind the portico with its window band.
  const T5 = TOP + 3.9, K = [[l, 0], [l, B + .01], [r, B + .01], [r, 0]]; for (const [p, q, n] of [[[r, -.4], [l, -.4], 10], [K[1], K[2], 12]]) { const e = edge(p, q, 1); e.quad(b, 0, e.len, n === 12 ? TOP - 1.2 : 0, T5, .02, CREAM); for (let i = 0; i < n; i++) { const s = (i + .5) * e.len / n; e.quad(b, s - 1.4, s + 1.4, TOP + .9, TOP + 2.6, .05, PANE, GLASS); e.quad(d, s - .04, s + .04, TOP + .9, TOP + 2.6, .07, 0x343c3e); } for (const y of [TOP + .8, TOP + 2.7]) e.quad(d, 0, e.len, y - .02, y + .02, .04, JOINT); }
  for (const [x, k] of [[l, -1], [r, 1]]) b.pushQuad(0, [x, TOP - 1.2, B], [x, T5, B], [x, T5, -.4], [x, TOP - 1.2, -.4], CREAM, [k, 0, 0]); parapet(b, [[l, -.4], [l, B], [r, B], [r, -.4]], T5 - .9, .9, CREAM, 0x7d9488);
  // Glass between the towers and the portico, round towers, link bands in front of them.
  for (const k of [-1, 1]) { const x = c + k * (14 + gap / 2), a = k < 0 ? l : x1, z = 3.4; const e = edge([a + gap, .2], [a, .2], 1); curtain(L, e, 0, gap, 0, TOP - 1, { step: 1.6, rows: 8, depth: 0, glass: 0x43565c, frame: 0x596164 });
    lathe(b, x, z, [[2.35, -3], [2.35, TOP + 1.5], [2.05, TOP + 1.5], [2.05, TOP + 1.2], [0, TOP + 1.2]], PINK, { sides: 20 }); for (let y = 1.7; y < TOP + 1; y += 1.7) lathe(d, x, z, [[2.365, y - .025], [2.365, y + .025]], 0x7d675b, { sides: 20 });
    const y0 = 12, y1 = 15.2, u = edge([a + gap, F], [a, F], 1); panels(L, u, -.05, gap + .05, y0, y1, CREAM, { w: 1.9, h: 1.6, joint: JOINT, line: .02 }); const v = edge([a, F - 1.1], [a + gap, F - 1.1], 1); v.quad(b, 0, gap, y0, y1, 0, SHADE); for (const [y, s] of [[y0, -1], [y1, 1]]) b.pushQuad(0, [a, y, F - 1.1], [a + gap, y, F - 1.1], [a + gap, y, F], [a, y, F], s > 0 ? CREAM : SHADE, [0, s, 0]); }
  // Portico: a panelled box on two broad piers.
  const yb = 8.8, yt = 16.2, pf = edge([x1, P], [x0, P], 1); const sides = [edge([x1, -.3], [x1, P], -1), edge([x0, P], [x0, -.3], -1)];
  panels(L, pf, 0, pf.len, yb, yt, CREAM, { w: 1.9, h: 1.85, joint: JOINT, line: .022 });
  for (const e of sides) { panels(L, e, 0, e.len, yb, yt, CREAM, { w: 1.9, h: 1.85, joint: JOINT, line: .022 }); const at = z => Math.abs(z - e.p(0, 0)[2]), [a, q] = [at(9.4), at(11.6)].sort((m, n) => m - n); e.quad(b, a, q, 12.2, 14.2, .03, PANE, GLASS); e.quad(d, (a + q) / 2 - .04, (a + q) / 2 + .04, 12.2, 14.2, .05, 0x343c3e); }
  b.pushQuad(0, [x0, yb, 5.2], [x1, yb, 5.2], [x1, yb, P], [x0, yb, P], 0x8d877c, [0, -1, 0]); b.pushQuad(0, [x0, yt - .5, -.3], [x0, yt - .5, P], [x1, yt - .5, P], [x1, yt - .5, -.3], 0x9c9d99, [0, 1, 0]);
  for (const x of [-10, -5, 0, 5, 10]) for (const z of [7.4, 11]) addBox(b, c + x - .3, c + x + .3, yb - .05, yb, z - .3, z + .3, 0xeee6d2, GLOW, { bottom: true });
  for (const k of [-1, 1]) { const a = Math.min(c + k * 14, c + k * 8.6), q = Math.max(c + k * 14, c + k * 8.6), z = P - 2.4; panels(L, edge([q, z], [a, z], 1), 0, q - a, -2, yb, CREAM, { w: 1.8, h: 1.75, joint: JOINT, line: .02 }); const i = edge([c + k * 8.6, k > 0 ? 5.2 : z], [c + k * 8.6, k > 0 ? z : 5.2], 1); panels(L, i, 0, i.len, -2, yb, SHADE, { w: 2, h: 1.75, joint: JOINT, line: .02 }); const o = edge([c + k * 14, k > 0 ? z : 0], [c + k * 14, k > 0 ? 0 : z], 1); panels(L, o, 0, o.len, -2, yb, CREAM, { w: 1.9, h: 1.75, joint: JOINT, line: .02 }); }
  { const g = edge([c + 8.6, 5.2], [c - 8.6, 5.2], 1); curtain(L, g, 0, g.len, Y0, 4.5, { step: 1.72, rows: 2, depth: 0, glass: PANE, frame: 0x9ea4a4, lit: (i, k) => k === 0 && i % 3 === 1 }); fin(b, g, 0, g.len, 4.5, 5.9, 0, .7, CREAM); curtain(L, g, 0, g.len, 5.9, yb, { step: 1.72, rows: 1, depth: 0, glass: PANE, frame: 0x9ea4a4, lit: i => i % 5 === 2 });
    // Glazed draught lobby.
    addBox(b, c - 4, c + 4, Y0, 3.5, 5.3, 8.4, 0x7c979b, GLASS); addBox(b, c - 4.2, c + 4.2, 3.5, 4.1, 5.3, 8.7, 0xd9d8d2, 0, { bottom: true }); for (const x of [-4, -2, -.9, .9, 2, 4]) addBox(Math.abs(x) > 3 ? b : d, c + x - .08, c + x + .08, Y0, 3.5, 8.4, 8.5, 0xd9d8d2); addBox(d, c - .06, c + .06, Y0, 2.9, 8.4, 8.48, 0xb9bdbd); }
  // Name in bronze letters, screen on the roof edge in a pale frame.
  const at = (x, y) => [x, y, P + .1]; write(b, at, [['창', c - 5.2, 11.9, 1.35], ['원', c - 2.2, 11.9, 1.35], ['시', c + .95, 11.9, 1.35], ['청', c + 3.9, 11.9, 1.35]], 0x6b5a34, [0, 0, 1], .13);
  { let x = c - 5.4; const t = []; for (const q of 'CHANGWON CITY HALL') { if (q !== ' ') t.push([q, x, 10.85, .62]); x += q === ' ' ? .42 : q === 'W' ? .72 : .6; } write(d, at, t, 0x4a4436, [0, 0, 1], .15); }
  { const a = c - 9, q = c + 9.5, z = P - 2.2, y0 = yt - .2, y1 = 25.4; addBox(b, a - .35, q + .35, y0, y1 + .35, z - 1.3, z, 0xd5d3cb); b.pushQuad(0, [a, y0 + .5, z + .02], [q, y0 + .5, z + .02], [q, y1, z + .02], [a, y1, z + .02], 0x2c3b52, [0, 0, 1]); for (let i = 1; i < 10; i++) d.pushQuad(0, [a + (q - a) * i / 10 - .02, y0 + .5, z + .03], [a + (q - a) * i / 10 + .02, y0 + .5, z + .03], [a + (q - a) * i / 10 + .02, y1, z + .03], [a + (q - a) * i / 10 - .02, y1, z + .03], 0x233044, [0, 0, 1]); for (let i = 1; i < 5; i++) { const y = y0 + .5 + (y1 - y0 - .5) * i / 5; d.pushQuad(0, [a, y - .02, z + .03], [q, y - .02, z + .03], [q, y + .02, z + .03], [a, y + .02, z + .03], 0x233044, [0, 0, 1]); } }
  // Entrance terrace, steps, planters, flag pole, roof machines.
  addBox(b, x0, x1, -4, Y0, -.3, P + 1.2, 0xaaa498); steps(b, c - 9, c + 9, P + 1.2, Y0, 5, 1, 0xb5afa3, .36, .15);
  for (const k of [-1, 1]) { addBox(b, c + k * 11.8 - 2.2, c + k * 11.8 + 2.2, -1, Y0 + .55, P + .9, P + 2.6, 0x9d968a); addBox(b, c + k * 11.8 - 2, c + k * 11.8 + 2, Y0 + .5, Y0 + .85, P + 1.1, P + 2.4, 0x5f6648); for (const x of [6.6, 7.8]) lathe(d, c + k * x, P + .5, [[.25, Y0], [.32, Y0 + .3], [.55, Y0 + .6], [.48, Y0 + .62], [0, Y0 + .55]], 0xc6c1b5, { sides: 8 }); }
  poles(L, [c - 18], P + 14, 14);
  for (const [x, z] of [[-34, -8], [-62, 2], [36, -9], [66, 4]]) plant(L, x, z, TOP - 1.1, 6, 6, 2.4);
  turn(L, -10);
}
