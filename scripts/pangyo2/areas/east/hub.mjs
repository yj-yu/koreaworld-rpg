// Business Support Hub, 815 Daewangpangyo-ro: 8 storeys above ground, 2 below, 78,802 m2.
// Plan: mapped outline (OpenStreetMap, ODbL). The blue bar laid across two wings follows the published renderings, the end wall at the
// crossing a photograph of the finished building (all looked at, not copied). Storey heights, levels and panel colours are estimated.
import { along, offset, parapet, fin, tube, GLASS, GLOW } from '../../site.mjs';
import { finned, columns, planter, plant, solar, prism } from '../../facades.mjs';
import { climb, shops, WHITE, PAVE } from './kit.mjs';

const F = 59.2, B = 5, H = 4.2, WING = F + B + 4 * H, SLAB = WING + 3.6, SH = 4.3, TOP = SLAB + 3 * SH;
// Along the north east edge (t) and in from it (d), metres.
const N = [10660.1, 16862.6], tx = .838, tz = .5457, P = (t, d) => [N[0] + tx * t - tz * d, N[1] + tz * t + tx * d];
const E = [10777.3, 16938.9], S1 = [10738.8, 17044.7], S2 = [10712.1, 17031.7], I1 = [10732, 16959], K = P(99.6, 0);
const LEFT = [P(0, 0), P(62, 0), P(63, 64.6), [10628.5, 16916.4]];
export const lot = [N, E, S1, [10716, 17050], [10688, 17036], [10686, 16998], [10680, 16966], [10628.5, 16916.4]].map((p, i) => i === 7 ? [10627, 16916] : p);

export function build(a) {
  // West block: two glass drawers with slim silver uprights over an open ground floor, a garden on top.
  a.walls(offset(LEFT, -1.4), e => shops(a, e, { low: 52, top: F + B, bay: 3, lit: .7, wall: 0x8c9194 }));
  a.slab(LEFT, F + B - .1, 0xb9a48c, { down: true });
  for (const k of [0, 1]) {
    a.walls(LEFT, e => finned(a, e, { y0: F + B + k * 2 * H, floors: 2, h: H, bay: 1.5, band: .35, wall: 0xc9cdd0, dark: 0xb4babf, glass: 0x5d7480, proud: .45, lit: .3 }));
    a.walls(LEFT, e => fin(a.b, e, 0, e.len, a.up(F + B + k * 2 * H) - .4, a.up(F + B + k * 2 * H) + .25, 0, .8, WHITE));
  }
  parapet(a.b, a.ring(offset(LEFT, .1)), a.up(WING), 1.1, 0xc9cdd0, 0xa8a49a);
  a.slab([P(4, 35), P(58, 35), P(59, 60), P(5, 60)], WING + .08, 0x667a48); a.slab([P(12, 42), P(50, 42), P(50, 45), P(12, 45)], WING + .12, 0xa98a62);
  for (const [p, q] of [[[8, 38], [24, 38]], [[36, 38], [56, 38]], [[8, 56], [28, 56]], [[36, 56], [56, 56]]]) planter(a, P(...p), P(...q), WING, { w: 2, h: .5 });

  // East wing along the main road. Its rear roof is a terrace one storey lower.
  const back = [K, E, along(E, S1, .47), along(I1, S2, .02), I1], front = [along(I1, S2, .02), along(E, S1, .47), S1, S2], LOW = WING - H;
  const roadSide = e => e.p(e.len / 2, 0, 1)[0] - e.p(e.len / 2, 0, 0)[0] > .8;
  const wing = (ring, floors, skip) => a.walls(ring, (e, i) => {
    if (skip.includes(i)) return;
    if (roadSide(e)) return finned(a, e, { y0: F + B, floors, h: H, bay: 1.5, band: 1.1, wall: 0xdadddd, dark: 0xc3c8ca, glass: 0x4f6672, proud: .3, lit: .25 });
    finned(a, e, { y0: F + B, floors, h: H, bay: 1.6, band: .3, wall: 0xaab0b2, dark: 0x8d9598, glass: 0x5a6d74, every: 3, proud: .12, lit: .35 });
  });
  wing(back, 3, [2]); wing(front, 4, [0, 2]);
  const whole = [K, E, S1, S2, I1];
  a.walls(offset(whole, -.6), e => shops(a, e, { low: 52, top: F + B, bay: 3, lit: .7, wall: WHITE }));
  a.walls(offset(whole, .1), e => fin(a.b, e, 0, e.len, a.up(F + B) - .9, a.up(F + B) + .5, 0, 1, WHITE)); a.slab(offset(whole, 1), F + B - .9, 0xb9bbb9, { down: true }); a.slab(offset(whole, 1), F + B + .1, 0xb9bbb9);
  // Balcony lines on the plaza side.
  a.walls(whole, (e, i) => {
    if (i !== 3) return;
    for (const [k, s0, s1] of [[1, .25, .8], [2, .05, .62], [3, .3, .95]]) {
      const y = F + B + k * H, p = (s, o) => along(S2, I1, s, o);
      fin(a.b, e, e.len * s0, e.len * s1, a.up(y) - .2, a.up(y) + .35, 0, 1.7, WHITE);
      a.cap([p(s0), p(s1), p(s1, 1.7), p(s0, 1.7)], y - .2, y + .35);
    }
  });
  parapet(a.b, a.ring(back), a.up(LOW), 1.1, WHITE, 0xa8a49a); parapet(a.b, a.ring(offset(front, .5)), a.up(WING), 1.7, WHITE, 0x9a9b98);
  a.walls(front, (e, i) => { if (i === 0) e.quad(a.b, 0, e.len, a.up(LOW), a.up(WING), 0, 0x6c7d85, GLASS); });
  a.slab([along(I1, S2, .02), along(E, S1, .45), along(E, S1, .34), along(K, I1, .82)].map((p, i, r) => along(p, r[(i + 2) % 4], .07)), LOW + .08, 0x667a48);

  // End wall at the crossing: broad white frame, tall glass, louvres on the road side.
  a.walls(front, (e, i) => {
    if (i !== 2) return;
    const y0 = a.up(F + B), y1 = a.up(WING), near = e.p(0, 0)[0] > e.p(e.len, 0)[0], s = (p, q) => near ? [p, q] : [e.len - q, e.len - p];
    e.quad(a.b, 0, e.len, y0, y1, -.6, 0x45565f, GLASS);
    for (const [p, q] of [s(0, 4.6), s(e.len - 1.6, e.len)]) fin(a.b, e, p, q, y0, y1, -.6, .5, WHITE);
    fin(a.b, e, 0, e.len, y1 - 2, y1 + 1.7, -.6, .5, WHITE);
    a.lip(e, WING, WING + 1.7, -.6, .5);
    const [l0, l1] = s(4.6, 11.4); for (let y = y0 + .6; y < y1 - 2.2; y += .75) fin(a.b, e, l0, l1, y, y + .22, -.6, .25, 0xd9dcdc);
    const [g0, g1] = s(11.4, e.len - 1.6); for (let k = 0; k <= 9; k++) fin(k % 3 ? a.d : a.b, e, g0 + (g1 - g0) * k / 9 - .06, g0 + (g1 - g0) * k / 9 + .06, y0, y1 - 2, -.6, -.4, 0xc4c9ca);
    for (let y = y0 + 1.4; y < y1 - 2; y += 1.4) e.quad(a.d, g0, g1, y, y + .07, -.55, 0xc4c9ca);
    for (let k = 0; k < 9; k++) for (let f = 0; f < 4; f++) if (a.rnd() < .3) e.quad(a.b, g0 + (g1 - g0) * k / 9 + .1, g0 + (g1 - g0) * (k + 1) / 9 - .1, y0 + f * H + .4, y0 + (f + 1) * H - .9, -.57, 0x566a73, GLOW);
  });
  for (let y = 0; y < 3; y++) { const p = a.at(along(S1, S2, .3 + y * .13, -7)), g = a.ground(...along(S1, S2, .3 + y * .13, -7)); tube(a.b, [[p[0], a.up(g) - .5, p[1]], [p[0], a.up(g) + 11, p[1]]], .07, 0xd5d8d8, { sides: 5 }); }

  // Low glass hall between the wings, and two floors of glass bridge above it. The space between stays open.
  const hall = [P(62, 6), P(100, 6), P(108, 34), P(63, 40)];
  a.walls(hall, (e, i) => { if (i % 2 === 0) shops(a, e, { low: 54, top: F + 6, bay: 2.4, lit: .8, wall: WHITE }); }); a.slab(offset(hall, .8), F + 6.05, 0xcac3b4);
  const link = [P(60, 3), P(102, 3), P(102, 22), P(60, 22)], L0 = WING - 2 * H + .4;
  a.walls(link, (e, i) => { if (i % 2 === 0) finned(a, e, { y0: L0, floors: 2, h: H, bay: 2, band: .4, wall: WHITE, dark: 0xb4babf, glass: 0x5d7480, every: 2, proud: .15, lit: .5 }); });
  a.slab(link, L0 - .2, 0xb9a48c, { down: true }); a.slab(link, L0 + 2 * H, 0xa8a49a);

  // The blue bar: three storeys on columns, a mosaic of blue, pale and grey glass panels.
  const bar = [P(-1, -1), P(139.5, -1), P(131, 30), P(-1, 30)], blues = [0x2f62a8, 0x4a83c4, 0x6fa3d6, 0x9cc3e2, 0xc5dbea, 0x56748f, 0x3c4f66, 0x86adc9];
  a.walls(bar, e => {
    const n = Math.round(e.len / 2.4), w = e.len / n, y0 = a.up(SLAB);
    e.quad(a.b, 0, e.len, y0, a.up(TOP), 0, 0x4d7090, GLASS);
    for (let r = 0; r < 6; r++) {
      const y = y0 + r * SH / 2;
      for (let c = 0; c < n; c++) { const v = a.rnd(); if (v < .72) e.quad(a.b, c * w + .06, (c + 1) * w - .06, y + .08, y + SH / 2 - .06, .06, blues[Math.floor(a.rnd() * blues.length)], v < .4 ? GLASS : 0); else if (v < .8) e.quad(a.b, c * w + .06, (c + 1) * w - .06, y + .08, y + SH / 2 - .06, .06, 0x566a73, GLOW); }
      fin(a.d, e, 0, e.len, y - .05, y + .05, 0, .12, 0xb9c4cc);
    }
    for (let c = 0; c <= n; c++) e.quad(a.d, Math.max(0, c * w - .05), Math.min(e.len, c * w + .05), y0, a.up(TOP), .1, 0xc3ccd2);
    fin(a.b, e, 0, e.len, y0 - .35, y0 + .1, -.1, .25, 0xdfe2e3); fin(a.b, e, 0, e.len, a.up(TOP) - .1, a.up(TOP) + .9, -.1, .25, 0xdfe2e3);
  });
  a.slab(bar, SLAB - .35, 0xb08d6e, { down: true }); parapet(a.b, a.ring(offset(bar, .2)), a.up(TOP), .9, 0xdfe2e3, 0x8f9496);
  const posts = []; for (let t = 4; t < 136; t += 10) if (t < 60 || t > 101) posts.push(P(t, 3), P(Math.min(t, 128), 26)); columns(a, posts, WING - H, SLAB, .5);
  a.walls([P(8, 6), P(54, 6), P(54, 22), P(8, 22)], e => shops(a, e, { low: WING, top: SLAB - .35, bay: 3, lit: .5 }));
  a.walls([P(103, 4), P(132, 4), P(127, 24), P(103, 24)], e => { shops(a, e, { low: LOW, top: SLAB - .35, bay: 3, lit: .5 }); });
  for (const [t, d, w, l] of [[20, 13, 9, 14], [52, 14, 9, 16], [100, 14, 9, 18]]) { const [x, z] = a.at(P(t, d)); plant(a.L, x, z, a.up(TOP), w, l, 3.4, 0xa4acb0); }
  solar(a, P(4, 22), P(128, 22), TOP, { rows: 2 }); solar(a, along(I1, S2, .22, 4), along(I1, S2, .22, 24), WING, { rows: 12, pitch: 3.6 });

  // Plaza between the wings: level paving, lawns cut by paths, long stone seats, steps down to the street corner.
  const plaza = [P(63, 40), P(108, 34), I1, along(I1, S2, .96), [10697, 17021], [10691, 17000], P(63, 65)];
  a.slab(plaza, F, PAVE); a.walls(plaza, (e, i) => { if (i > 2) e.quad(a.b, 0, e.len, a.up(51), a.up(F), 0, 0xa9a69d); });
  for (const r of [[[10693, 16964], [10700, 16958], [10702, 16996], [10697, 16999]], [[10704, 16957], [10712, 16956], [10711, 17000], [10705, 17000]], [[10716, 16958], [10725, 16961], [10719, 16984], [10714, 16983]], [[10713, 16988], [10717.5, 16989], [10712, 17010], [10708, 17009]]]) { a.slab(r, F + .07, 0x64793f); prism(a, [along(r[0], r[3], .1, .7), along(r[0], r[3], .55, .7), along(r[0], r[3], .55, 1.3), along(r[0], r[3], .1, 1.3)], F - .1, F + .45, 0xc9c7c0); }
  const e0 = [10697, 17021], e1 = along(I1, S2, .96), foot = along(e0, e1, .5, .6), out = along(e0, e1, .5, -7.2); // .6 m into the plaza
  climb(a, out, foot, a.ground(...out), F, 10, 0xc9c6bd);

  // Glazed roof over the ramp to the car park.
  const R0 = [[10680.7, 17010.2], [10692.4, 17015.6], [10674, 17055.4], [10662.5, 17050]], Y = [62.6, 62.6, 62, 62], at = i => { const [x, z] = a.at(R0[i]); return [x, a.up(Y[i]), z]; };
  a.b.pushQuad(GLASS, at(0), at(1), at(2), at(3), 0x7d95a0, [0, 1, 0]); a.b.pushQuad(0, at(0), at(1), at(2), at(3), 0x9aa2a5, [0, -1, 0]);
  for (let i = 0; i < 4; i++) tube(a.b, [at(i), at((i + 1) % 4)], .35, WHITE, { sides: 4 });
  for (const [i, j] of [[0, 3], [1, 2]]) for (let k = 0; k <= 5; k++) { const g = along(R0[i], R0[j], k / 5), [x, z] = a.at(g); tube(a.b, [[x, a.up(a.ground(...g)) - .5, z], [x, a.up(Y[i] + (Y[j] - Y[i]) * k / 5), z]], .16, WHITE, { sides: 5 }); }
  for (let k = 1; k < 14; k++) { const p = a.at(along(R0[0], R0[3], k / 14)), q = a.at(along(R0[1], R0[2], k / 14)), y = a.up(62.65 - .6 * k / 14); tube(a.d, [[p[0], y, p[1]], [q[0], y, q[1]]], .08, WHITE, { sides: 4 }); }

  const S = 0x7d97ab;
  a.mass(LEFT, 52, WING, 0x93a1a8); a.mass([P(63, 6), P(100, 6), P(108, 34), P(63, 40)], 52, F + 6, 0x9fa7a6);
  a.mass([K, E, along(E, S1, .47), along(I1, S2, .02), I1], 52, LOW, 0x9aa4a8); a.mass(front, 52, WING + 1.7, 0xb5bcbe);
  a.mass(link, L0 - .2, L0 + 2 * H, 0x93a1a8, { open: true }); a.mass(bar, SLAB - .35, TOP + .9, S, { open: true });
  a.mass([P(8, 6), P(54, 6), P(54, 22), P(8, 22)], WING, SLAB, 0x93a1a8, { box: false }); a.mass([P(103, 4), P(132, 4), P(127, 24), P(103, 24)], LOW, SLAB, 0x93a1a8, { box: false });
  a.mass([P(63, 40), I1, along(I1, S2, .96), [10697, 17021], [10691, 17000], P(63, 65)], 51, F, 0xb4b1a8, { box: false });
  return { h: TOP - F + .9 };
}
export const trees = [[10685, 17006], [10678, 17020], [10672, 17033], [10666, 17043], [10697, 17028], [10691, 17040], [10685, 17052], [10700, 17040], [10756, 17050], [10762, 17034], [10768, 17018], [10774, 17001], [10780, 16985], [10786, 16968]];
