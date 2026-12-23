// Ulsan Express Bus Terminal: two storey hall on the avenue, covered bays to the west.
import { slab, ribbon, tube, edge, walls, addStrut, GLOW } from '../leveled-kit.mjs';
import { ringWall, prism, grow, parapet } from './shared.mjs';

const WHITE = 0xd3d2cd, PANEL = 0xc1c4c4, PANEL2 = 0x9fa6a9, BLUE = 0x3f6a94, GL = 0x4d6d80, FRAME = 0x99a2a6, STONE = 0x918c83, ROOF = 0x8d8f8b, DARK = 0x3d454b, PAVE = 0xa7a49b, LIT = 0xe8e0c8;
const U = [.9703, -.2419], V = [.2419, .9703], at = (u, v) => [U[0] * u + V[0] * v, U[1] * u + V[1] * v];
const P = (u, y, v) => { const [x, z] = at(u, v); return [x, y, z]; }, box = (u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
const UP = [U[0], 0, U[1]], VP = [V[0], 0, V[1]];

export function terminal(L) {
  const { b, d } = L, S = -3, H = 8.6, body = box(-20.5, 20.5, -14.2, 14.2);
  ringWall(b, grow(body, .2), S, .2, STONE); parapet(b, body, H, 1, .35, WHITE, ROOF);
  prism(b, box(-22, 22, 14.2, 18), S, .16, STONE, { top: PAVE });
  walls(body, (e, i) => {
    const front = i === 2, bays = i === 3, n = Math.round(e.len / 3.42), w = e.len / n;
    e.quad(b, 0, e.len, .2, H, 0, PANEL);
    // Ground floor: shopfront glass to the avenue, the bays and the east side.
    if (i !== 0) {
      e.quad(b, .8, e.len - .8, .5, 3.5, .06, GL); e.bar(b, 0, e.len, 3.5, 4.5, 0, front || bays ? .9 : .3, WHITE); e.quad(b, 1, e.len - 1, 3.18, 3.4, .1, LIT, GLOW);
      for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .3, Math.max(.3, k * w)); e.bar(b, s - .3, s + .3, .2, 3.5, 0, .3, PANEL2); if (k < n) { ribbon(d, [e.p((k + .5) * w, .5, .1), e.p((k + .5) * w, 3.5, .1)], .08, FRAME, { across: [e.dx, 0, e.dz] }); ribbon(d, [e.p(k * w, 2.55, .1), e.p(k * w + w, 2.55, .1)], .08, FRAME); } }
      const doors = front ? [3, 6, 9] : bays ? [1, 3, 5, 7] : [4];
      for (const k of doors) { const s = (k + .5) * w; if (s > e.len - 1.5) continue; e.quad(b, s - 1.3, s + 1.3, .22, 2.5, .12, DARK); for (const o of [-1.3, 0, 1.3]) e.bar(d, s + o - .05, s + o + .05, .22, 2.5, .12, .22, WHITE); e.bar(d, s - 1.3, s + 1.3, 2.5, 2.62, .12, .24, WHITE); for (const o of [-.2, .2]) e.bar(d, s + o - .025, s + o + .025, 1, 1.7, .14, .22, 0xcfd2d2); }
    } else for (const s of [6, 17, 29]) { e.quad(b, s - 1.2, s + 1.2, .22, 2.6, .06, 0x6c767b); e.bar(b, s - 1.6, s + 1.6, 2.75, 2.95, 0, 1.1, WHITE); }
    // Upper floor: ribbon windows between a blue line and the cornice.
    e.quad(b, .9, e.len - .9, 5.3, 7.2, .06, GL); e.bar(b, .7, e.len - .7, 5.1, 5.3, 0, .22, WHITE); e.bar(b, 0, e.len, 7.45, 8, 0, .1, BLUE);
    for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .95, Math.max(.95, k * w)); e.bar(b, s - .11, s + .11, 5.3, 7.2, .06, .18, WHITE); if (k < n) ribbon(d, [e.p((k + .5) * w, 5.3, .1), e.p((k + .5) * w, 7.2, .1)], .06, FRAME, { across: [e.dx, 0, e.dz] }); if (k < n && (k * 5 + i * 3) % 7 === 0) e.quad(b, Math.max(1, k * w + .15), Math.min(e.len - 1, k * w + w - .15), 5.35, 7.15, .09, 0x6b7f88, GLOW); }
    ribbon(d, [e.p(.9, 6.55, .1), e.p(e.len - .9, 6.55, .1)], .06, FRAME);
    for (let k = 1; k < n; k++) ribbon(d, [e.p(k * w, 8, .03), e.p(k * w, 9.6, .03)], .05, PANEL2, { across: [e.dx, 0, e.dz] });
  });
  // Raised entrance block with a blank name board over the middle doors.
  const F = edge(at(-20.5, 14.2), at(20.5, 14.2), -1);
  prism(b, box(-7.4, 7.4, 8, 15), H, 12.4, WHITE, { top: ROOF }); ringWall(b, box(-7.4, 7.4, 14.21, 15), 4.5, H, WHITE); F.quad(b, 14.2, 26.8, 4.9, 8.2, .86, GL);
  for (let k = 0; k <= 6; k++) ribbon(b, [F.p(14.2 + k * 2.1, 4.9, .9), F.p(14.2 + k * 2.1, 8.2, .9)], .14, WHITE, { across: UP }); for (const y of [6, 7.1]) ribbon(b, [F.p(14.2, y, .9), F.p(26.8, y, .9)], .1, WHITE);
  F.bar(b, 14.4, 26.6, 9.4, 11.6, .8, 1.05, BLUE); F.quad(b, 14.8, 26.2, 9.62, 9.74, 1.08, LIT, GLOW); F.quad(b, 14.8, 26.2, 11.26, 11.38, 1.08, LIT, GLOW);
  prism(b, box(-8.6, 8.6, 14.2, 18.6), 3.5, 4, WHITE, { under: true, top: PANEL2 }); for (const u of [-8, 8]) { const [x, z] = at(u, 18); tube(b, [[x, S, z], [x, 3.5, z]], .16, FRAME, { sides: 8 }); }
  // Roof: plant room, tank, chillers and an empty sign frame.
  prism(b, box(8.5, 17, -10, -3), H, 12, PANEL2, { top: ROOF }); prism(b, box(10, 15, -8.6, -4.4), 12, 13.6, 0x6b8599);
  for (const [u, v] of [[-15, -9], [-10, -9], [-5, -9], [0, -9]]) { prism(b, box(u - 1.8, u + 1.8, v - 1.2, v + 1.2), H + .3, H + 1.8, 0xa9aeae); for (const o of [-.85, .85]) prism(d, box(u + o - .55, u + o + .55, v - .55, v + .55), H + 1.8, H + 2, DARK); }
  { for (const u of [-18, -14, -10]) { addStrut(b, P(u, H, -1), P(u, H + 5.4, -1), .1, PANEL2); addStrut(b, P(u, H, -4), P(u, H + 4.4, -1), .07, PANEL2); } const p = box(-18.8, -9.2, -.95, -.6); ringWall(b, p, H + 2.2, H + 5.6, 0xb9bdbd); slab(b, p, H + 5.6, WHITE); for (const y of [2.9, 3.9, 4.9]) ribbon(d, [P(-18.8, H + y, -.57), P(-9.2, H + y, -.57)], .05, PANEL2); }
  // Seven bays, each with a kerb nose, a number board and a bench under one canopy.
  const c0 = -52, c1 = -20.7, y = 4.6;
  prism(b, box(c0, c1, -12.5, -4), S, .2, STONE, { top: PAVE });
  for (const [v, k] of [[-13.6, 0], [-2.2, .7]]) { const p = P(c0, y + k, v), q = P(c1, y + k, v); b.pushQuad(0, p.map((s, i) => i === 1 ? s - .3 : s), p, q, q.map((s, i) => i === 1 ? s - .3 : s), WHITE); }
  b.pushQuad(0, P(c0, y, -13.6), P(c1, y, -13.6), P(c1, y + .7, -2.2), P(c0, y + .7, -2.2), 0xb0b8bb, [0, 1, 0]); b.pushQuad(0, P(c0, y - .3, -13.6), P(c0, y + .4, -2.2), P(c1, y + .4, -2.2), P(c1, y - .3, -13.6), WHITE, [0, -1, 0]);
  for (const u of [c0, c1]) b.pushQuad(0, P(u, y - .3, -13.6), P(u, y, -13.6), P(u, y + .7, -2.2), P(u, y + .4, -2.2), WHITE, UP);
  for (let k = 1; k < 26; k++) { const u = c0 + (c1 - c0) * k / 26; ribbon(d, [P(u, y + .04, -13.6), P(u, y + .74, -2.2)], .1, PANEL2, { across: UP }); }
  const w = (c1 - c0 - 1) / 7;
  for (let k = 0; k <= 7; k++) {
    const u = c0 + .5 + k * w, [x, z] = at(u, -8.2); tube(b, [[x, .2, z], [x, y - .1, z]], .15, FRAME, { sides: 8 }); for (const v of [-12.4, -3.4]) addStrut(b, P(u, 3.4, -8.2), P(u, y - .05 + (v > -8 ? .35 : -.2), v), .08, FRAME);
    prism(b, box(u - .2, u + .2, -4, 2), S, .32, 0xc3bfb2); ribbon(d, [P(u, .34, -4), P(u, .34, 2)], .3, 0xc9ab54, { across: UP });
    if (k < 7) {
      const m = u + w / 2; for (const o of [-.62, .62]) ribbon(b, [P(m + o, 2.7, -4.3), P(m + o, y + .2, -4.3)], .07, FRAME, { across: UP });
      prism(b, box(m - 1.3, m + 1.3, -4.42, -4.22), 2.55, 3.35, BLUE, { under: true }); b.pushQuad(GLOW, P(m - .5, 2.7, -4.19), P(m - .5, 3.2, -4.19), P(m + .5, 3.2, -4.19), P(m + .5, 2.7, -4.19), LIT, VP);
      ringWall(b, box(m - 1.5, m + 1.5, -10.6, -10), .52, .64, 0x7d868a); slab(b, box(m - 1.5, m + 1.5, -10.6, -10), .64, 0x8d979b); for (const o of [-1.2, 1.2]) prism(d, box(m + o - .06, m + o + .06, -10.5, -10.1), .2, .52, DARK);
      b.pushQuad(GLOW, P(m - 1, y + .1, -8.1), P(m + 1, y + .1, -8.1), P(m + 1, y + .1, -7.9), P(m - 1, y + .1, -7.9), LIT, [0, -1, 0]);
    }
  }
  // Glass wind screen along the back of the platform.
  const G = edge(at(c0, -12.4), at(c1, -12.4), 1); G.quad(b, .4, G.len - .4, .5, 2.4, 0, 0x7f98a4); for (let k = 0; k <= 14; k++) { const s = .4 + (G.len - .8) * k / 14; ribbon(k % 2 ? d : b, [G.p(s, .2, .03), G.p(s, 2.5, .03)], .09, FRAME, { across: UP }); } ribbon(b, [G.p(.4, 2.45, .03), G.p(G.len - .4, 2.45, .03)], .1, FRAME);
  // Bollards on the forecourt.
  for (let k = 0; k < 11; k++) { const u = -20 + k * 4; if (Math.abs(u) < 5) continue; const [x, z] = at(u, 17.6); tube(d, [[x, .1, z], [x, .95, z]], .09, 0xb9bcba, { sides: 6 }); }
}
