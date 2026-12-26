// Glasshouses of Gyeongju Donggungwon (2013), the botanical garden by Bomun lake.
// Outlines and ridges: aerial view, checked with OpenStreetMap (ODbL). Front of the main house:
// photograph on korean.visitkorea.or.kr. Estimated: heights (from the photograph and the 14.5 m of the
// map), the back walls, the walls of the second house, the inside behind the panes.
import { createLeveled, ribbon, lathe } from '../leveled-kit.mjs';
import { frame } from './frame.mjs';

const CREAM = 0xd6d1c4, STONE = 0xc4b49c, PANE = [0x5b6b52, 0x66775c, 0x52634f, 0x6d7a60], VENT = 0x7d98ad, LATT = 0x8c9a92;
const ROOF = 0x6d8299, SKIRT = 0x8c8a7e;

/** One bay: a lattice strip, then a window with tilted vents above and below. */
function bay({ b, d }, e, s, w, y0, y1, k, plain = false) {
  const lw = Math.min(1.5, w * .3), x0 = s + lw, x1 = s + w - .12, h = y1 - y0, a = y0 + h * .17, c = y1 - h * .15;
  e.quad(b, s, x0, y0, y1, 0, LATT);
  e.quad(b, x0, x1, a, c, 0, PANE[k % 4]);
  e.quad(b, x0, x1, y0, a, .02, VENT); e.quad(b, x0, x1, c, y1, .02, 0x9aaba6);
  e.quad(b, s + w - .12, s + w + .12, y0, y1, .1, CREAM);
  e.quad(b, x0 - .07, x0 + .07, y0, y1, .06, CREAM);
  for (const y of [a, c]) e.quad(b, x0, x1, y - .06, y + .06, .06, CREAM);
  const n = plain ? 2 : 3;
  for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; e.quad(b, x - .035, x + .035, y0, y1, .05, CREAM); }
  e.quad(b, x0, x1, (a + c) / 2 - .03, (a + c) / 2 + .03, .05, CREAM);
  if (plain) return;
  // Lattice: square knots on thin bars.
  for (const f of [.33, .67]) e.quad(d, s + lw * f - .03, s + lw * f + .03, y0, y1, .04, CREAM);
  for (let y = y0 + .5; y < y1 - .4; y += 1.05) {
    e.quad(d, s, x0, y - .03, y + .03, .04, CREAM);
    for (const [p0, p1, q0, q1] of [[.2, .8, .26, .33], [.2, .8, -.33, -.26], [.2, .26, -.33, .33], [.74, .8, -.33, .33]]) e.quad(d, s + lw * p0, s + lw * p1, y + q0, y + q1, .05, CREAM);
  }
  for (const f of [.25, .75]) { const y = a + (c - a) * f; e.quad(d, x0, x1, y - .025, y + .025, .05, CREAM); }
}

const ribs = (b, F, U, V, Y, u, v, y, gap, hex) => {
  const at = (x, s, t) => F.p(x, Y + (y - Y) * t + .05, s * (V + (v - V) * t));
  for (let x = -U + gap; x < U; x += gap) for (const s of [1, -1]) {
    const t = Math.min(1, (U - Math.abs(x)) / (U - u)), q = F.p(1, 0, 0), o = F.p(0, 0, 0);
    ribbon(b, [at(x, s, 0), at(x, s, t)], .09, hex, { across: q.map((c, k) => c - o[k]) });
  }
};

function chimi(b, F, u, y, s) {
  const o = (x, h, v) => F.p(u + x * s, y + h, v), S = [[-.5, 0], [.7, 0], [.75, 1.5], [.1, 1.9], [.1, 1.1], [-.4, .6]];
  for (const v of [.28, -.28]) for (const [i, j, k] of [[0, 1, 4], [1, 2, 4], [2, 3, 4], [0, 4, 5]]) F.quad(b, [o(...S[i], v), o(...S[j], v), o(...S[k], v)], CREAM, [0, 0, v]);
  for (const [i, j, n] of [[1, 2, [s, 0, 0]], [2, 3, [0, 1, 0]], [3, 4, [-s, 0, 0]], [4, 5, [-s, 1, 0]], [5, 0, [-s, 0, 0]]]) F.quad(b, [o(...S[i], -.28), o(...S[i], .28), o(...S[j], .28), o(...S[j], -.28)], CREAM, n);
}

function fascia(b, F, U, V, y, h = .32) {
  for (const e of F.sides(-U, U, -V, V)) e.quad(b, 0, e.len, y - h, y, 0, CREAM);
}

/** Glass drum with a ribbed eight sided roof, for the links between the houses. */
function drum(L, cx, cz, R, y0, eave, top) {
  const { b, d } = L, F = frame(cx, cz, Math.cos(.32), Math.sin(.32), y0), at = (k, r, y) => F.p(r * Math.cos(k * Math.PI / 4), y, r * Math.sin(k * Math.PI / 4));
  for (let k = 0; k < 8; k++) {
    const m = [Math.cos((k + .5) * Math.PI / 4), 0, Math.sin((k + .5) * Math.PI / 4)], q = (r, ya, yb, hex, f0 = 0, f1 = 1) => {
      const A = at(k, r, 0), B = at(k + 1, r, 0), g = (f, y) => [A[0] + (B[0] - A[0]) * f, y0 + y, A[2] + (B[2] - A[2]) * f];
      F.quad(b, [g(f0, ya), g(f0, yb), g(f1, yb), g(f1, ya)], hex, m);
    };
    q(R - .6, -4, .9, STONE); q(R - .6, .9, eave, PANE[k % 4]); q(R - .55, eave - .9, eave, 0x9aaba6);
    for (const f of [0, .25, .5, .75]) q(R - .5, .9, eave, CREAM, f, f + .025);
    q(R - .5, eave * .55, eave * .55 + .08, CREAM); q(R, eave - .25, eave, CREAM);
    F.quad(b, [at(k, R, eave), at(k + 1, R, eave), at(0, 0, top)], k % 2 ? ROOF : ROOF + 0x080808, [0, 1, 0]);
    ribbon(b, [at(k, R, eave + .05), at(0, 0, top + .05)], .14, CREAM, { across: [-Math.sin(k * Math.PI / 4 + .32), 0, Math.cos(k * Math.PI / 4 + .32)] });
    const A = at(k, R, eave + .05), B = at(k + 1, R, eave + .05), M = A.map((x, i) => (x + B[i]) / 2);
    ribbon(d, [M, at(0, 0, top + .05)], .08, CREAM, { across: [-Math.sin((k + .5) * Math.PI / 4 + .32), 0, Math.cos((k + .5) * Math.PI / 4 + .32)] });
  }
}

export function build() {
  const L = createLeveled({ flat: 'all', seed: 3, matte: { rough: .5, metal: .06 } }), { b, d } = L;

  // Main house. Its front looks west over the lawn; u runs north to south.
  const A = frame(0, 0, -.232, .973), W = 31, D = 15.3, P = .9, EAVE = 6.4, U2 = 25.8, V2 = 10.6, Y1 = 7.9, Y2 = 10.6, TOP = 14.6;
  A.sides(-W - .7, W + .7, -D - .7, D + .7).forEach(e => { e.quad(b, 0, e.len, -4, P - .25, 0, STONE); e.quad(b, 0, e.len, P - .25, P, .06, 0xd0c3ae); });
  for (const e of A.sides(-W - .7, W + .7, -D - .7, D + .7)) b.pushQuad(0, e.p(0, P, .06), e.p(e.len, P, .06), e.p(e.len - .7, P, -.8), e.p(.7, P, -.8), 0xc2b49e, [0, 1, 0]);
  A.sides(-W, W, -D, D).forEach((e, i) => {
    const n = i % 2 ? 6 : 12, w = (e.len - .8) / n;
    e.quad(b, 0, .4, P, EAVE, .12, CREAM); e.quad(b, e.len - .4, e.len, P, EAVE, .12, CREAM);
    e.quad(b, 0, e.len, P, P + .5, .14, 0xcfc4b0);
    for (let k = 0; k < n; k++) if (i || k < 5 || k > 6) bay(L, e, .4 + k * w, w, P + .5, EAVE - .2, k + i, i === 2);
    if (!i) e.quad(b, .4 + 5 * w, .4 + 7 * w, P, EAVE, 0, PANE[2]);
  });
  A.hip(b, [W + 1.9, D + 1.9, EAVE], [U2, V2, Y1], SKIRT); fascia(b, A, W + 1.9, D + 1.9, EAVE);
  A.sides(-U2, U2, -V2, V2).forEach((e, i) => {
    const n = i % 2 ? 4 : 11, w = e.len / n;
    for (let k = 0; k < n; k++) {
      const s = k * w; if (i % 2 === 0 && k === 5) { e.quad(b, s, s + w, Y1, Y2, 0, LATT); continue; }
      e.quad(b, s, s + 1.1, Y1, Y2, 0, LATT); e.quad(b, s + 1.1, s + w, Y1, Y2 - .9, 0, PANE[(k + i) % 4]); e.quad(b, s + 1.1, s + w, Y2 - .9, Y2, .02, 0x9aaba6);
      for (const [x, t] of [[s, .1], [s + 1.1, .06], [s + 1.1 + (w - 1.1) / 2, .04]]) e.quad(b, x, x + t * 1.6, Y1, Y2, .06, CREAM);
      e.quad(d, s + 1.1, s + w, Y1 + .75, Y1 + .82, .05, CREAM); e.quad(d, s + .5, s + .56, Y1, Y2, .05, CREAM); e.quad(d, s, s + 1.1, Y1 + 1.2, Y1 + 1.26, .05, CREAM);
    }
    if (i % 2 === 0) { // the gilded roundel
      const m = e.len / 2; e.quad(b, m - 1.3, m + 1.3, Y1 + .1, Y2 - .1, .14, 0xb98a35);
      const c = e.p(m, (Y1 + Y2) / 2, .2), t = [e.dx, 0, e.dz], q = (a, r) => [c[0] + t[0] * Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2] + t[2] * Math.cos(a) * r];
      for (let k = 0; k < 8; k++) A.quad(d, [q(k * .785, .95), q(k * .785 + .785, .95), c], 0xd1a552, [0, 0, i ? -1 : 1]);
    }
  });
  A.hip(b, [U2 + 1.7, V2 + 1.7, Y2], [15.6, 0, TOP], ROOF); fascia(b, A, U2 + 1.7, V2 + 1.7, Y2);
  ribs(b, A, U2 + 1.7, V2 + 1.7, Y2, 15.6, 0, TOP, 3, 0xa9b6bf); ribs(d, A, U2 + 1.7, V2 + 1.7, Y2, 15.6, 0, TOP, 1, 0x8c9dab);
  for (const s of [1, -1]) for (const t of [1, -1]) {
    ribbon(b, [A.p((U2 + 1.7) * s, Y2 + .08, (V2 + 1.7) * t), A.p(15.6 * s, TOP + .08, 0)], .32, CREAM, { across: [.7, 0, .7 * s * t] });
    ribbon(b, [A.p((W + 1.9) * s, EAVE + .08, (D + 1.9) * t), A.p(U2 * s, Y1 + .08, V2 * t)], .28, CREAM, { across: [.7, 0, .7 * s * t] });
  }
  A.box(b, -15.6, 15.6, TOP - .1, TOP + .3, -.2, .2, CREAM); for (const s of [1, -1]) chimi(b, A, 15.3 * s, TOP, s);
  for (let x = -30; x <= 30; x += 2.5) for (const s of [1, -1]) ribbon(d, [A.p(x, EAVE + .05, (D + 1.9) * s), A.p(x * .84, Y1 + .05, V2 * s)], .08, 0xbdbab0, { across: [-.232, 0, .973] });

  // Entrance porch with its own hipped roof, steps and ramp rail.
  const pv = D + 2.6, K = frame(...[A.p(0, 0, pv)].map(q => [q[0], q[2]])[0], -.232, .973);
  K.box(b, -8, 8, -3, P, 1.9, 3.2, 0xcabca6); K.box(b, -7, 7, -3, P * .66, 3.2, 3.7, 0xc2b39c); K.box(b, -6.4, 6.4, -3, P * .33, 3.7, 4.2, 0xcabca6);
  K.quad(b, [K.p(-8, P, -2), K.p(8, P, -2), K.p(8, P, 1.9), K.p(-8, P, 1.9)], 0xc2b49e, [0, 1, 0]);
  for (const s of [-1, 1]) K.quad(b, [K.p(8 * s, -3, -2), K.p(8 * s, P, -2), K.p(8 * s, P, 1.9), K.p(8 * s, -3, 1.9)], 0xc2b49e, [s, 0, 0]);
  K.sides(-6.6, 6.6, -2.6, 1.6).forEach((e, i) => {
    if (i === 2) return;
    e.quad(b, 0, e.len, P, 4.4, 0, i ? LATT : 0x6e5a49); e.quad(b, 0, e.len, 3.5, 4.4, .05, CREAM);
    for (let s = 0; s <= e.len + .01; s += e.len / (i ? 2 : 6)) e.quad(b, Math.max(0, s - .16), Math.min(e.len, s + .16), P, 4.4, .08, CREAM);
    if (!i) { e.quad(b, 4.5, 8.7, P, 3.5, .06, 0x3b332c); for (let s = 4.5; s < 8.8; s += 1.05) e.quad(d, s, s + .07, P, 3.5, .1, 0x9b8b74); }
  });
  K.hip(b, [8.4, 3.2, 4.5], [6.2, 1, 5.7], SKIRT, { dv: -.2 }); K.box(b, -6.2, 6.2, 5.68, 5.72, -1.2, .8, SKIRT);
  for (const e of K.sides(-8.4, 8.4, -3.4, 3)) e.quad(b, 0, e.len, 4.2, 4.5, 0, CREAM);
  for (const y of [.55, 1]) ribbon(d, [K.p(9, P + y, 1.5), K.p(20, y - .1, 1.5)], .06, 0xe0ddd4);
  for (let x = 9; x <= 20; x += 2.2) ribbon(d, [K.p(x, -.2, 1.5), K.p(x, 1.9 - (x - 9) * .09, 1.5)], .06, 0xe0ddd4, { across: [-.232, 0, .973] });

  // Second house to the south-west, one storey under one hipped roof.
  const O = [-32.9, 33.8]; // from the pivot of the drawing to the middle of the main house
  const B = frame(-22.4 + O[0], 25.1 + O[1], .836, -.549, -2.2), Bu = 20.4, Bv = 12.7, E = 5.4, R = 9.4;
  B.sides(-Bu - .5, Bu + .5, -Bv - .5, Bv + .5).forEach(e => e.quad(b, 0, e.len, -4, .6, 0, STONE));
  B.sides(-Bu, Bu, -Bv, Bv).forEach((e, i) => { const n = i % 2 ? 5 : 8, w = e.len / n; for (let k = 0; k < n; k++) bay(L, e, k * w, w, .6, E - .1, k + i, i !== 2); });
  B.hip(b, [Bu + 1.7, Bv + 1.7, E], [10, 0, R], ROOF + 0x060606); fascia(b, B, Bu + 1.7, Bv + 1.7, E);
  ribs(b, B, Bu + 1.7, Bv + 1.7, E, 10, 0, R, 3, 0xa9b6bf); ribs(d, B, Bu + 1.7, Bv + 1.7, E, 10, 0, R, 1, 0x8c9dab);
  for (const s of [1, -1]) for (const t of [1, -1]) ribbon(b, [B.p((Bu + 1.7) * s, E + .08, (Bv + 1.7) * t), B.p(10 * s, R + .08, 0)], .3, CREAM, { across: [.7, 0, .7 * s * t] });
  B.box(b, -10, 10, R - .05, R + .22, -.16, .16, CREAM);
  B.box(b, -11.5, 11.5, 3.5, 3.9, -Bv - 5.2, -Bv - 1.8, 0xd9d8d2, { bottom: true });
  for (const x of [-11, -3.7, 3.7, 11]) B.box(b, x - .14, x + .14, -2, 3.5, -Bv - 5, -Bv - 4.7, CREAM, { top: false });

  // Links: two eight sided glass houses and the galleries that join them.
  drum(L, 7.4 + O[0], 12.8 + O[1], 10, -1.6, 4.4, 7.6);
  drum(L, 54.6 + O[0], -76.4 + O[1], 9.4, 0, 4.4, 7.4);
  for (const [x0, z0, x1, z1, y0] of [[14, 7.2, 21.6, -1.6, -1.2], [46.5, -72.5, 38, -65.5, 0]]) {
    const l = Math.hypot(x1 - x0, z1 - z0), G = frame((x0 + x1) / 2 + O[0], (z0 + z1) / 2 + O[1], (x1 - x0) / l, (z1 - z0) / l, y0);
    G.sides(-l / 2 - 2, l / 2 + 2, -2.6, 2.6).forEach((e, i) => { if (i % 2) return; e.quad(b, 0, e.len, -3, .9, .05, STONE); e.quad(b, 0, e.len, .9, 3.6, 0, PANE[1]); for (let s = .2; s < e.len; s += 1.5) e.quad(b, s, s + .1, .9, 3.6, .05, CREAM); e.quad(b, 0, e.len, 3.4, 3.7, .1, CREAM); });
    for (const s of [1, -1]) G.quad(b, [G.p(-l / 2 - 2, 3.6, 3 * s), G.p(l / 2 + 2, 3.6, 3 * s), G.p(l / 2 + 2, 4.9, 0), G.p(-l / 2 - 2, 4.9, 0)], ROOF, [0, 1, 0]);
  }

  // Two stone lanterns on the lawn.
  for (const [x, z] of [[-4.6, -54.6], [-9, -34.8]]) {
    const c = [x + O[0], z + O[1]], g = 0xbdb7aa;
    lathe(b, ...c, [[1.1, -1], [1.1, .3], [.75, .55], [.36, .7], [.34, 2], [.75, 2.3], [.75, 2.45]], g, { sides: 8, hard: true });
    lathe(b, ...c, [[.5, 2.45], [.5, 3.2]], 0x8d887c, { sides: 8, hard: true });
    lathe(b, ...c, [[.95, 3.2], [.95, 3.32], [.3, 3.75], [.3, 3.9], [.12, 4.3], [0, 4.4]], g, { sides: 8, hard: true });
  }
  return L;
}
