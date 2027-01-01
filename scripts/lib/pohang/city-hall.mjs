// Pohang City Hall, Daejam-dong. Published (imaeil.com 2006-11-29, skyscraperpage.com b133633):
// 14 floors above ground and 3 below, 54,160 m2, on a hillside site, finished about the turn of
// 2006 to 2007. Read off an aerial view (viewed only): the tower with five folded louvre bays on
// the west side, the grid crown and helicopter pad, the paved deck with sunken courts, the low
// gallery with six roof slots, the south wing with solar roofs over the car park, the long west
// wing with two solar roofs. Estimated: heights, floors, glazing, wall panels, colours, doors.
import { createLeveled } from './common.mjs';
import { reader, slab, walls, tube, addBox, ribbon, ringWall, prism, grow, roof, panels, curtain, punched, plant, solar, frame, rect, circle, shade, edge, GLASS, GLOW } from '../r7-a8/blocks.mjs';

const WHITE = 0xd8d6cf, STONE = 0xc3beb2, PAVE = 0xb89f7c, PAVE2 = 0xa9a294, GLASSC = 0x4a6878, GREEN = 0x3f8a62, ROOF = 0xb3b0a8;
const p = reader(780, 75), q = (x, y) => [(x - 550) * 124 / 1100 + .6, (y - 550) * 124 / 1100 - 48.5];
export const DECK = [p(38, 205), p(150, 150), p(210, 90), p(290, 62), p(380, 165), p(432, 297), p(560, 266), p(212, 478), p(130, 455)];
export const TOWER = [q(315, 245), q(505, 135), q(695, 475), q(515, 575)], TOP = 58;
export const SOUTH = [p(212, 478), p(560, 266), p(612, 352), p(285, 588)], SH = 12.4;
export const GALLERY = [p(382, 168), p(436, 137), p(497, 262), p(434, 298)];
export const WEST = [q(-60, 455), q(175, 325), q(262, 440), q(-30, 600)];
const COURTS = [[p(287, 232), p(343, 197), p(377, 240), p(318, 276)], [p(195, 190), p(222, 175), p(300, 300), p(276, 316)]];

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .62, metal: .1 }, emissive: [1, .88, .66], seed: 3 }), { b, d } = L, LOW = -20;
  // Deck: paved top with joints, parapet rail, stone and glass front below where the hill falls.
  slab(b, DECK, 0, PAVE, { holes: COURTS });
  walls(DECK, (e, i) => {
    if (i > 2 && i < 6) return;
    panels(L, e, LOW, .2, { hex: STONE, w: 8, h: 5, foot: false });
    if (i >= 7 || i === 0) { const n = Math.round(e.len / 5), w = e.len / n; for (let k = 0; k < n; k++) for (const y of [-4.2, -8.6]) { e.quad(b, k * w + .6, (k + 1) * w - .6, y, y + 2.7, .04, GLASSC, GLASS); e.bar(b, k * w + .5, (k + 1) * w - .5, y - .15, y, 0, .2, shade(STONE, .85)); e.quad(d, (k + .5) * w - .04, (k + .5) * w + .04, y, y + 2.7, .07, 0xb0b5b6); } }
    e.bar(b, 0, e.len, .2, 1.05, -.3, 0, WHITE);
  });
  COURTS.forEach((c, k) => { slab(b, c, -5, 0x6f7a62); walls(c.slice().reverse(), e => { const f = edge(e.p(0, 0).filter((_, i) => i !== 1), e.p(e.len, 0).filter((_, i) => i !== 1), -1); void f; e.quad(b, 0, e.len, -5, -.4, 0, GLASSC, GLASS); e.quad(b, 0, e.len, -.4, 0, 0, WHITE); for (let s = 1.5; s < e.len; s += 3) e.quad(b, s - .06, s + .06, -5, -.4, .02, 0xb6babb); });
    walls(c, e => { e.bar(b, 0, e.len, 0, .45, -.12, .12, WHITE); ribbon(b, [e.p(0, 1.05), e.p(e.len, 1.05)], .07, 0x8f989b); for (let s = .5; s < e.len; s += 2) ribbon(d, [e.p(s, .45), e.p(s, 1.05)], .05, 0x8f989b, { across: [e.dx, 0, e.dz] }); }); });
  // Paving bands: paler strips along the two main directions.
  { const F = frame(...p(190, 280), -.54), clip = [-16, 17]; for (let v = -14; v <= 22; v += 5) { const r = rect(F, clip[0], clip[1] - 6, v, v + .7); slab(d, r, .012, PAVE2); } for (let u = -16; u <= 8; u += 6) slab(d, rect(F, u, u + .5, -14, 22.7), .014, PAVE2); }
  // Pool ring with a spire on the deck.
  { const [x, z] = p(172, 292); prism(b, circle(x, z, 6, 20), 0, .4, 0x8f8d86, { top: 0x5a727a }); tube(b, [[x, .4, z], [x - 1, 9, z - 2], [x - 3, 14, z - 7]], t => .42 - .34 * t, 0xaeb6b8, { sides: 6 }); for (let k = 0; k < 3; k++) { const a = 1 + k * 2.1; tube(b, [[x + Math.cos(a) * 3.4, .4, z + Math.sin(a) * 3.4], [x - .6, 5, z - 1]], .16, 0xaeb6b8, { sides: 4 }); } }

  // Tower.
  const F0 = .2, FL = (TOP - F0) / 14, e = []; walls(TOWER, x => e.push(x)); ringWall(b, grow(TOWER, .3), LOW + 6, F0, STONE);
  const [N, E, S, W] = e;
  curtain(L, E, F0, TOP, { floors: 14, bay: 5.2, band: 1.3, pier: .7, out: .4, hex: STONE, glass: GLASSC, lit: .11 });
  panels(L, N, F0, TOP, { hex: WHITE, w: 5.5, h: FL * 2 }); for (let f = 0; f < 14; f++) { N.quad(b, N.len * .36, N.len * .64, F0 + f * FL + 1.1, F0 + (f + 1) * FL - .5, .05, GLASSC, GLASS); }
  // South end: a white blade and a tall glass strip beside it.
  panels(L, S, F0, TOP + 5.2, { hex: WHITE, s0: 0, s1: S.len * .62, w: 4.6, h: FL * 2 }); curtain(L, S, F0, TOP, { floors: 14, bay: 3, band: .5, pier: .2, out: .2, hex: WHITE, s0: S.len * .62, lit: .14 }); S.bar(b, S.len * .6, S.len * .63, F0, TOP + 5.2, 0, .8, WHITE);
  // West: five folded bays, each a slanting louvre screen with a glass slot in the fold.
  W.quad(b, 0, W.len, F0, TOP, 0, GLASSC, GLASS);
  for (let f = 1; f <= 14; f++) W.quad(b, 0, W.len, F0 + f * FL - .5, F0 + f * FL, .05, WHITE);
  for (let k = 0; k < 5; k++) {
    const w = W.len / 5, s0 = k * w + .1, s1 = (k + 1) * w - .5, O = 3.4, a = 5, t = TOP + 1.2, P = (u, y) => W.p(s0 + (s1 - s0) * u, y, .1 + O * u), nn = [W.p(0, 0, 1)[0] - W.p(0, 0, 0)[0], 0, W.p(0, 0, 1)[2] - W.p(0, 0, 0)[2]];
    b.pushQuad(0, P(0, a), P(0, t), P(1, t), P(1, a), 0xbcb8ae); b.pushQuad(0, P(1, a), P(1, t), W.p(s1, t, 0), W.p(s1, a, 0), shade(WHITE, .92)); b.pushTri(0, P(0, t), P(1, t), W.p(s1, t, 0), WHITE, [0, 1, 0]); b.pushTri(0, P(0, a), P(1, a), W.p(s1, a, 0), shade(WHITE, .8), [0, -1, 0]);
    for (let i = 0; i < 9; i++) { const u = (i + .15) / 9, v = u + .055, q0 = y => { const r = P(u, y); return [r[0] + nn[0] * .22, y, r[2] + nn[2] * .22]; }, q1 = y => { const r = P(v, y); return [r[0] + nn[0] * .22, y, r[2] + nn[2] * .22]; }; b.pushQuad(0, q0(a), q0(t), q1(t), q1(a), WHITE); b.pushQuad(0, P(u, a), P(u, t), q0(t), q0(a), shade(WHITE, .86)); }
    for (let y = a + FL; y < t; y += FL) d.pushQuad(0, ...[[0, y - .06], [0, y + .06], [1, y + .06], [1, y - .06]].map(([u, h]) => { const r = P(u, h); return [r[0] + nn[0] * .03, h, r[2] + nn[2] * .03]; }), 0x8f8c84);
  }
  // Ground floor on the deck: warm lobby glass, canopy, doors.
  W.quad(b, 1, W.len - 1, F0 + .1, 4, .06, 0xa8a898, GLOW); for (let s = 1; s < W.len; s += 2.3) W.bar(b, s - .07, s + .07, F0, 4.4, 0, .2, WHITE); W.bar(b, 10, 22, 4.1, 4.5, 0, 5, WHITE); for (const s of [10.6, 21.4]) { const [x, , z] = W.p(s, 0, 4.6); tube(b, [[x, 0, z], [x, 4.1, z]], .16, 0xbfc3c3, { sides: 8 }); } for (const s of [14, 16, 18]) { W.bar(d, s - .9, s - .82, .2, 2.7, .1, .2, 0x555d61); W.bar(d, s - .9, s + .9, 2.7, 2.8, .1, .22, 0x555d61); }
  // Roof: plant, white grid crown on posts, the green pad over the north half.
  roof(L, TOWER, TOP, { h: 1.2, hex: 0x5d8a78 });
  const A = Math.atan2(TOWER[1][1] - TOWER[0][1], TOWER[1][0] - TOWER[0][0]), C = [0, 1].map(k => TOWER.reduce((s, v) => s + v[k], 0) / 4), T = frame(...C, A), U = 12.2, V = 21.8, CR = TOP + 5;
  for (let i = 0; i <= 5; i++) { const u = -U + 2 * U * i / 5; prism(b, rect(T, u - .16, u + .16, -V, V), CR - .5, CR, WHITE, { under: true }); for (const v of [-V + .3, -V / 3, V / 3, V - .3]) if (i % 5 === 0 || Math.abs(v) > 15) { const [x, z] = T(u, v); tube(b, [[x, TOP + .1, z], [x, CR - .4, z]], .18, WHITE, { sides: 5 }); } }
  for (let j = 0; j <= 9; j++) { const v = -V + 2 * V * j / 9; prism(b, rect(T, -U, U, v - .16, v + .16), CR - .46, CR + .02, WHITE, { under: true }); }
  plant(L, T, 5, 11, 9, 9, TOP + .2, 3.4); plant(L, T, -6, 6, 6, 8, TOP + .2, 2.6); plant(L, T, 2, -6, 12, 12, TOP + .2, 4);
  { const pad = rect(T, -8, 10.5, -19, -1), y = CR + 1; prism(b, pad, y - .5, y, 0xbfc2c0, { top: GREEN, under: true }); const line = (u0, u1, v0, v1) => slab(b, rect(T, u0, u1, v0, v1), y + .03, 0xdedcd4); line(-7, 9.5, -18, -17.6); line(-7, 9.5, -2.4, -2); line(-7, -6.6, -18, -2); line(9.1, 9.5, -18, -2); line(-1.2, -.5, -13, -7); line(3, 3.7, -13, -7); line(-1.2, 3.7, -10.4, -9.7);
    const c = T(1.25, -10), a = circle(...c, 6, 28), i = circle(...c, 5.5, 28); slab(b, a, y + .035, 0xdedcd4, { holes: [i] }); walls(pad, w => { for (const o of [.4, .9]) ribbon(b, [w.p(0, y + o, .9), w.p(w.len, y + o, .9)], .06, 0x9aa3a6); for (let s = 0; s <= w.len; s += 2.6) ribbon(d, [w.p(s, y - .2, .2), w.p(s, y + .9, .9)], .07, 0x9aa3a6, { across: [w.dx, 0, w.dz] }); }); }

  // Low gallery with six slots in its roof.
  walls(GALLERY, (g, i) => { if (i === 0) return; curtain(L, g, 0, 5.4, { floors: 1, bay: 4, band: .9, pier: .5, hex: WHITE, lit: .3 }); }); roof(L, GALLERY, 5.4, { h: .7, hex: 0xc2bdb0 });
  { const a = Math.atan2(GALLERY[1][1] - GALLERY[0][1], GALLERY[1][0] - GALLERY[0][0]), G = frame(...[0, 1].map(k => GALLERY.reduce((s, v) => s + v[k], 0) / 4), a); for (let k = 0; k < 6; k++) { const v = -8.5 + k * 3.9, r = rect(G, -2.9, 2.9, v, v + 1.6); prism(b, r, 5.4, 6, WHITE, { top: null }); slab(b, r, 5.9, 0x2f4450, { bucket: GLASS }); } }

  // South wing: six floors to the car park, three above the deck.
  const s = []; walls(SOUTH, x => s.push(x)); ringWall(b, grow(SOUTH, .35), LOW, -13.4, shade(STONE, .8));
  curtain(L, s[2], -13.4, SH, { floors: 6, bay: 6.2, band: 1.3, pier: .8, out: .5, hex: STONE, lit: .12, fine: 3 }); curtain(L, s[0], 0, SH, { floors: 3, bay: 5, band: 1, pier: .5, hex: STONE, lit: .12 });
  curtain(L, s[3], -13.4, SH, { floors: 6, bay: 2.6, band: .4, pier: .16, out: .2, hex: WHITE, lit: .12 }); punched(L, s[1], -13.4, SH, [[-11.5, -9.6], [-7.2, -5.3], [-2.9, -1], [1.4, 3.3], [5.6, 7.5]], { hex: STONE, bay: 5, win: 2.6 });
  roof(L, SOUTH, SH, { h: 1, hex: ROOF });
  { const a = Math.atan2(SOUTH[1][1] - SOUTH[0][1], SOUTH[1][0] - SOUTH[0][0]), G = frame(...[0, 1].map(k => SOUTH.reduce((t, v) => t + v[k], 0) / 4), a), l = Math.hypot(SOUTH[1][0] - SOUTH[0][0], SOUTH[1][1] - SOUTH[0][1]) / 2; solar(L, G, -l + 7, -l + 24, -8.6, 8.6, SH + .1, 7); solar(L, G, -l + 33, -l + 45, -8.6, 8.6, SH + .1, 7); prism(b, rect(G, -l + 25.5, -l + 31.5, -9, 9), SH, SH + 2.6, WHITE); prism(b, rect(G, l - 28, l - 2.4, -8.5, 6.5), SH, SH + 3.2, STONE, { top: 0xc4c0b4 }); plant(L, G, -l + 4, 3, 3, 5, SH, 1.8);
    // Terrace shelf and entrance canopy on the car park side.
    prism(b, rect(G, -l + 1, l - 22, 11.2, 16), LOW, -13, STONE, { top: 0x6f755a }); const M = G(4, 13); void M; prism(b, rect(G, 6, 20, 10.5, 17.4), -9.4, -8.9, WHITE, { under: true }); for (const u of [7, 19]) { const [x, z] = G(u, 16.6); tube(b, [[x, LOW, z], [x, -9.4, z]], .25, 0xbfc3c3, { sides: 8 }); }
    for (let k = 0; k < 4; k++) { const f = s[2], c = f.len / 2 - 14 + k * 2.4; f.quad(b, c, c + 2.1, -13, -10, .33, 0xa8a898, GLOW); f.bar(d, c - .12, c, -13, -10, .3, .42, 0x555d61); } }

  // West wing with two long solar roofs.
  const w = []; walls(WEST, x => w.push(x)); ringWall(b, WEST, LOW + 4, -4, shade(STONE, .8));
  for (const [i, f] of w.entries()) if (i === 1 || i === 3) panels(L, f, -4, 8, { hex: STONE, w: 5, h: 4 }); else curtain(L, f, -4, 8, { floors: 3, bay: 4.6, band: 1, pier: .5, hex: STONE, lit: .1 });
  roof(L, WEST, 8, { h: .8, hex: 0x8e9591 });
  { const a = Math.atan2(WEST[1][1] - WEST[0][1], WEST[1][0] - WEST[0][0]), G = frame(...[0, 1].map(k => WEST.reduce((t, v) => t + v[k], 0) / 4), a); solar(L, G, -12, 13, -6.8, -1.6, 8.2, 3); solar(L, G, -12, 13, 1.4, 6.6, 8.2, 3); }
  L.info = { top: CR + 1.9 }; return L;
}
