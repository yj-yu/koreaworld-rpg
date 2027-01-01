// Main hall of the Busan Modern and Contemporary History Museum, the former central bank branch of 1963.
// Twelve bays of narrow recessed windows between stone piers, a scalloped parapet, a deep entrance block and a
// two storey white and brick wing on the west side. Heights are scaled from a photo (storey 3.7 m, estimated).
import { ribbon } from '../leveled-kit.mjs';
import { oneDraw, box, fan } from './parts.mjs';

const STONE = 0xb5ab9f, STONE2 = 0xa59b90, STONE3 = 0xbfb6aa, JOINT = 0x8b8279, SCALLOP = 0xc9c5bd, PANE = 0x9db3ab, DARK = 0x2c3536, WHITE = 0xd3d1ca, BRICK = 0x8a4236;
const W = 39.5, D = 17.5, H = 23.5, BASE = 4;
// Local frame: s metres east along the front from its west corner, o metres south into the block.
const C = Math.cos(.0506), S = Math.sin(.0506);
export const T = (s, y, o) => { const u = s - W / 2, v = o - D / 2; return [u * C - v * S, y, u * S + v * C]; };

/** Window column in a wall. F(u, y, depth) maps along the wall, up and inwards. */
function column({ b, d }, F, n, u0, u1, rows, y0, y1, spandrel) {
  const q = (t, a, c, e, f, k, hex) => t.pushQuad(0, F(a, e, k), F(a, f, k), F(c, f, k), F(c, e, k), hex, n);
  let y = y0;
  for (const [lo, hi] of [...rows, [y1, y1]]) {
    if (lo - y > .02) q(b, u0, u1, y, lo, .1, spandrel);
    if (hi > lo) {
      const split = lo + (hi - lo) * .3;
      q(b, u0, u1, lo, split, .38, DARK); q(b, u0, u1, split, hi, .38, PANE);
      b.pushQuad(0, F(u0, lo, .1), F(u0, lo, .38), F(u1, lo, .38), F(u1, lo, .1), STONE3, [0, 1, 0]);
      d.pushQuad(0, F(u0, hi, .1), F(u0, hi, .38), F(u1, hi, .38), F(u1, hi, .1), STONE2, [0, -1, 0]);
      const m = (u0 + u1) / 2;
      for (const [a, c, e, f] of [[u0, u0 + .07, lo, hi], [u1 - .07, u1, lo, hi], [u0, u1, split - .04, split + .04], [u0, u1, hi - .07, hi], [m - .03, m + .03, lo, split]]) q(d, a, c, e, f, .34, 0x22292a);
    }
    y = hi;
  }
}

export function build() {
  const L = oneDraw(1963), { b, d } = L;
  const N = [S, 0, -C], up = [0, 1, 0], WEST = [-C, 0, -S], EAST = [C, 0, S];
  const front = (u, y, k) => T(u, y, k), rows = [[5.7, 9], [11.1, 13.1], [14.8, 16.8], [18.5, 20.5]];
  const bay = W / 12, half = .72;
  const wall = (t, F, n, u0, u1, y0, y1, k, hex) => t.pushQuad(0, F(u0, y0, k), F(u0, y1, k), F(u1, y1, k), F(u1, y0, k), hex, n);
  // Front: plain base, piers, window columns.
  wall(b, front, N, 0, W, -1.5, BASE, -.12, STONE2);
  b.pushQuad(0, front(0, BASE, -.12), front(0, BASE, 0), front(W, BASE, 0), front(W, BASE, -.12), STONE3, up);
  for (let i = 0; i <= 12; i++) {
    const a = i ? (i - .5) * bay + half : 0, c = i < 12 ? (i + .5) * bay - half : W;
    wall(b, front, N, a, c, BASE, 21, 0, i % 3 === 1 ? STONE3 : STONE);
    if (i) b.pushQuad(0, front(a, BASE, 0), front(a, 21, 0), front(a, 21, .38), front(a, BASE, .38), STONE2, WEST);
    if (i < 12) b.pushQuad(0, front(c, BASE, 0), front(c, 21, 0), front(c, 21, .38), front(c, BASE, .38), STONE2, EAST);
    for (let y = BASE + .92; y < 21; y += .925) ribbon(d, [front(a, y, -.012), front(c, y, -.012)], .035, JOINT);
    ribbon(d, [front((a + c) / 2, BASE, -.05), front((a + c) / 2, 21, -.05)], .14, STONE3, { across: [C, 0, S] });
    if (i < 12) column(L, front, N, c, c + 2 * half, rows, BASE, 21, STONE2);
  }
  for (let x = 1.65; x < W; x += 3.29) ribbon(d, [front(x, -.5, -.135), front(x, BASE, -.135)], .035, JOINT, { across: [C, 0, S] });
  for (const y of [1.3, 2.65]) ribbon(d, [front(0, y, -.135), front(W, y, -.135)], .035, JOINT);
  // Parapet of concave panels, two to a bay, returning on both sides.
  const scallop = (F, n, len, count, side) => {
    for (let i = 0; i < count; i++) {
      const p = len * i / count, r = len * (i + 1) / count, at = [[p, -.1], [p + (r - p) * .28, .1], [p + (r - p) * .72, .1], [r, -.1]];
      for (let k = 0; k < 3; k++) {
        const [u0, k0] = at[k], [u1, k1] = at[k + 1], g = (k1 - k0) / (u1 - u0), m = [n[0] + side[0] * g, 0, n[2] + side[2] * g], l = Math.hypot(...m);
        b.pushQuad(0, F(u0, 21, k0), F(u0, H, k0), F(u1, H, k1), F(u1, 21, k1), k === 1 ? SCALLOP : 0xb9b4ab, m.map(v => v / l));
      }
    }
    b.pushQuad(0, F(0, H, -.1), F(0, H, .5), F(len, H, .5), F(len, H, -.1), 0xaaa69d, up);
  };
  scallop(front, N, W, 24, [C, 0, S]);
  // Sides: pier, paired slim windows with white spandrels, blank pier, then the higher stair shaft.
  for (const [F, n, side] of [[(u, y, k) => T(k, y, u), WEST, [-S, 0, C]]]) {
    wall(b, F, n, 0, 3.6, -1.5, 21, 0, STONE); wall(b, F, n, 6, 10, -1.5, 21, 0, STONE3); wall(b, F, n, 13.8, D, -1.5, 22.6, 0, WHITE);
    for (const [u, m, k] of [[3.6, 1, 1], [6, -1, 1]]) b.pushQuad(0, F(u, 0, 0), F(u, 21, 0), F(u, 21, .38), F(u, 0, .38), STONE2, side.map(v => v * m));
    for (const [u0, u1] of [[3.6, 4.65], [4.95, 6]]) column(L, F, n, u0, u1, [[1.2, 3.4], ...rows], -1.5, 21, WHITE);
    wall(b, F, n, 4.65, 4.95, -1.5, 21, .02, SCALLOP);
    scallop(F, n, 10, 6, side);
    for (const y of [3.9, 7.6, 11.3, 15, 18.7]) for (const [e, h, k] of [[0, 0xe0ded8, .01], [.09, DARK, .03]]) wall(k < .02 ? d : b, F, n, 14.7 + e, 16.1 - e, y + e, y + 1.6 - e, -k, h);
    for (const u of [1.2, 2.4, 7.3, 8.7]) ribbon(d, [F(u, 0, -.012), F(u, 21, -.012)], .035, JOINT, { across: side });
    for (let y = 1.8; y < 21; y += 1.85) for (const [p, r] of [[0, 3.6], [6, 10]]) ribbon(d, [F(p, y, -.012), F(r, y, -.012)], .035, JOINT);
  }
  // Stair shafts stand a little proud of the side walls and above the roof.
  for (const [s0, s1, f] of [[-.35, 5.4, 'tlrio']]) {
    box(b, T, s0, s1, -1.5, 25.2, 10, 13.8, 0x9b9087, f);
    const x = s0 < 0 ? s0 - .02 : s1 + .02; for (const y of [6.2, 9.9, 13.6, 17.3, 22.3]) b.pushQuad(0, T(x, y, 11.4), T(x, y + 1.2, 11.4), T(x, y + 1.2, 12.5), T(x, y, 12.5), DARK, s0 < 0 ? WEST : EAST);
  }
  // Roof, back wall, plant.
  b.pushQuad(0, T(.4, 22.3, .4), T(W - .4, 22.3, .4), T(W - .4, 22.3, D), T(.4, 22.3, D), 0xd0d0ca, up);
  b.pushQuad(0, T(0, 22.3, .5), T(0, H, .5), T(W, H, .5), T(W, 22.3, .5), 0xaaa69d, [-N[0], 0, -N[2]]);
  wall(b, (u, y, k) => T(u, y, D + k), [-S, 0, C], 0, W, -1.5, 22.6, 0, WHITE);
  for (let i = 0; i < 9; i++) for (const [lo, hi] of [[1.4, 3], ...rows]) b.pushQuad(0, T(3 + i * 4, Math.max(lo, hi - 1.7), D + .03), T(3 + i * 4, hi, D + .03), T(5 + i * 4, hi, D + .03), T(5 + i * 4, Math.max(lo, hi - 1.7), D + .03), DARK, [-S, 0, C]);
  box(b, T, 27.5, 34, 22.3, 24.4, 9, 15.5, 0x5f7c92, 'tlrio'); box(b, T, 8, 13.5, 22.3, 24.6, 9, 14, 0xb9b6ae, 'tlrio');
  for (const s of [16, 19, 22]) box(d, T, s, s + 1.6, 22.3, 23.5, 11.5, 13, 0xa7abaa, 'tlrio');
  // East wing, set back from the front: pier, paired windows, pier and the shaft with single windows.
  const E1 = W + 6.5, ew = (u, y, k) => T(E1 - k, y, 30 - u), ES = [S, 0, -C];
  wall(b, (u, y, k) => T(W - k, y, u), EAST, 0, 5, -1.5, 21, 0, STONE); scallop((u, y, k) => T(W - k, y, u), EAST, 5, 3, [-S, 0, C]);
  box(b, T, W, E1, -1.5, 22.6, 5, 30, 0xb3afa7, 'tio');
  wall(b, ew, EAST, 0, 4.4, -1.5, 22.6, 0, STONE); wall(b, ew, EAST, 7.4, 11, -1.5, 22.6, 0, STONE3); wall(b, ew, EAST, 15.2, 25, -1.5, 22.6, 0, SCALLOP);
  for (const [p, r] of [[4.4, 5.8], [6, 7.4]]) column(L, ew, EAST, p, r, [[1.2, 3.4], ...rows], -1.5, 22.6, WHITE);
  wall(b, ew, EAST, 5.8, 6, -1.5, 22.6, .02, SCALLOP);
  for (const [u, m] of [[4.4, 1], [7.4, -1]]) b.pushQuad(0, ew(u, 0, 0), ew(u, 22.6, 0), ew(u, 22.6, .38), ew(u, 0, .38), STONE2, ES.map(v => v * m));
  box(b, T, W + 1, E1 + .35, -1.5, 25, 14.8, 19, 0xa3988e, 'tlrio');
  for (const y of [2, 6.2, 9.9, 13.6, 17.3, 21]) wall(b, ew, EAST, 11.8, 13.6, y, y + 1.5, -.37, DARK);
  for (const u of [1.5, 3, 8.6, 9.8]) ribbon(d, [ew(u, 0, -.012), ew(u, 22.6, -.012)], .035, JOINT, { across: ES });
  for (let y = 1.8; y < 22; y += 1.85) for (const [p, r] of [[0, 4.4], [7.4, 11]]) ribbon(d, [ew(p, y, -.012), ew(r, y, -.012)], .035, JOINT);
  // Low white lobby on the east side.
  box(b, T, E1, E1 + 4.5, -1.5, 4.2, 14, 29, WHITE, 'trio');
  for (const [p, r] of [[15, 17.6], [18.4, 21]]) for (const [e, h, k] of [[-.12, 0xbab7af, .01], [0, 0x2b3435, .03]]) b.pushQuad(0, T(E1 + 4.5 + k, 1 + e, p + e), T(E1 + 4.5 + k, 2.8 - e, p + e), T(E1 + 4.5 + k, 2.8 - e, r - e), T(E1 + 4.5 + k, 1 + e, r - e), h, EAST);
  b.pushQuad(0, T(E1 + 4.52, 0, 22), T(E1 + 4.52, 3.2, 22), T(E1 + 4.52, 3.2, 25), T(E1 + 4.52, 0, 25), 0x22282a, EAST);
  // Lower rear block.
  box(b, T, 6, W, -1.5, 11.5, D, D + 7.5, 0xa19d96, 'tlo');
  for (let i = 0; i < 7; i++) for (const y of [1.5, 5, 8.4]) b.pushQuad(0, T(8.5 + i * 4.3, y, D + 7.53), T(8.5 + i * 4.3, y + 1.6, D + 7.53), T(10.9 + i * 4.3, y + 1.6, D + 7.53), T(10.9 + i * 4.3, y, D + 7.53), DARK, [-S, 0, C]);
  // Entrance block: splayed jambs, dark sign band without letters, tinted band, marble band, doors.
  const PORTAL = 0xa8a39a, e0 = 15.4, e1 = 29, eo = -4.4, eh = 8.1, m0 = 19, m1 = 25.4;
  box(b, T, e0, e1, -1.5, eh, eo, 0, PORTAL, 'tlr');
  for (const [p, r] of [[e0, m0 - .9], [m1 + .9, e1]]) wall(b, front, N, p, r, -1.5, eh, eo, PORTAL);
  wall(b, front, N, m0 - .9, m1 + .9, 7.6, eh, eo, PORTAL);
  for (const [p, r, n] of [[m0 - .9, m0, EAST], [m1 + .9, m1, WEST]]) b.pushQuad(0, T(p, 0, eo), T(p, 7.6, eo), T(r, 7.6, eo + 1.7), T(r, 0, eo + 1.7), STONE3, n);
  const door = (y0, y1, hex, k = 0) => wall(b, front, N, m0, m1, y0, y1, eo + 1.7 - k, hex);
  door(5.05, 7.6, 0x9cc0b6); door(3.9, 5.05, 0x7fb3a6, .06); door(2.75, 3.9, 0x5d4138, .05); door(0, 2.75, 0x23282a);
  box(b, T, m0 - .9, m1 + .9, 6.6, 7.7, eo - .18, eo + .9, 0x333a44, 'blrit');
  wall(b, front, N, m0 - .9, m1 + .9, 6.6, 7.7, eo - .18, 0x333a44);
  for (let i = 0; i <= 6; i++) { const x = m0 + (m1 - m0) * i / 6; ribbon(d, [front(x, 5.05, eo + 1.62), front(x, 6.6, eo + 1.62)], .1, 0x3a3f3f, { across: [C, 0, S] }); ribbon(b, [front(x, 0, eo + 1.6), front(x, 2.75, eo + 1.6)], .1, 0xa9acab, { across: [C, 0, S] }); }
  box(d, T, m0, m1, 2.62, 2.86, eo + 1.4, eo + 1.65, 0xb4b7b6, 'tbi');
  for (let k = 0; k < 2; k++) box(d, T, m0 - .4 - k * .4, m1 + .4 + k * .4, -.3, .3 - k * .15, eo - .5 - k * .4, eo + 1.7, 0x8f8b84, 'tlri');
  // Planters along the front.
  for (const [p, r] of [[1, 14.4], [30, W]]) { box(b, T, p, r, -.6, .55, -2, -.12, 0x8d8a83, 'tlri'); box(d, T, p + .3, r - .3, .55, 1.05, -1.7, -.4, 0x59653f, 'tlri'); }
  // West wing: brick ground floor, white upper floor, roof balustrade and a ribbed grey hall behind.
  const w0 = -8.4, w1 = -.05, f0 = 3, f1 = 25, wing = (t, s0, s1, y0, y1, o0, o1, hex, f) => box(t, T, s0, s1, y0, y1, o0, o1, hex, f);
  wing(b, w0, w1, -1.5, 3.3, f0, 12, BRICK, 'li'); wing(b, w0, w1, -1.5, 3.3, 12, f1, 0xb9b5ac, 'lo');
  wing(b, w0 - .15, w1, 3.3, 6.9, f0 - .15, f1, WHITE, 'tlio');
  wing(b, w0 - .9, w1, 2.75, 2.98, f0 - 1, f1, 0xd8d6cf, 'tbli');
  for (const [s, o, u, v, l] of [[w0 - .15, f0 - .15, 1, 0, w1 - w0], [w0 - .15, f0 - .15, 0, 1, 13]]) { // balustrade
    const p = (t, y) => T(s + u * t, y, o + v * t), a = u ? [C, 0, S] : [-S, 0, C];
    ribbon(b, [p(0, 7.75), p(l, 7.75)], .22, WHITE);
    for (let t = .2; t < l; t += 1.1) ribbon(b, [p(t, 6.9), p(t, 7.65)], .36, WHITE, { across: a });
  }
  const pane = (F, n, u, w, y0, y1) => { wall(d, F, n, u - .08, u + w + .08, y0 - .08, y1 + .08, -.01, 0x8d8b85); wall(b, F, n, u, u + w, y0, y1, -.03, 0x46585a); ribbon(d, [F(u + w / 2, y0, -.05), F(u + w / 2, y1, -.05)], .06, 0x2a3131, { across: n === N ? [C, 0, S] : [-S, 0, C] }); };
  const wf = (u, y, k) => T(w0 + u, y, f0 + k), wn = (u, y, k) => T(w0 - .15 + k, y, f0 + u), ws = (u, y, k) => T(w0 + k, y, f0 + u);
  pane((u, y, k) => wf(u, y, k - .15), N, 2.6, 3.6, 4.4, 6); pane(wf, N, 1, 2.6, .9, 2.4); pane(wf, N, 4.4, 2.6, .9, 2.4);
  for (let i = 0; i < 8; i++) pane(wn, WEST, 1.2 + i * 2.65, 1.1, 4.3, 6);
  for (const u of [.8, 3.2, 5.6]) pane(ws, WEST, u, 1.6, .9, 2.4);
  for (const u of [10.5, 13.5, 16.5]) wall(b, ws, WEST, u, u + 2.2, 0, 2.6, -.03, 0x2b2f30);
  wing(b, w0 + 1.6, w1, 6.9, 10.4, 12.5, f1, 0x9fa09c, 'tlio');
  for (let o = 13; o < f1; o += .95) ribbon(d, [T(w0 + 1.55, 6.9, o), T(w0 + 1.55, 10.4, o)], .3, 0xb0b1ad, { across: [-S, 0, C] });
  return L;
}
