// Bulyeongsa, Uljin (founded 651 by tradition), a nunnery in a river bend of the Buryeong valley.
// Daeungbojeon (main hall, 1725) with its stone pagoda, the two side halls and the other tiled halls.
// Place, outlines, directions: aerial view. Front of the main hall, colours, pagoda: photograph on
// korean.visitkorea.or.kr. Estimated: heights (from the photograph), the backs, every hall that the
// photograph does not show, floor heights (public elevation data). The pond is left out: the ground
// of the map slopes there. Characters on boards and pillars are left out.
import { createLeveled } from '../leveled-kit.mjs';
import { facing } from './frame.mjs';
import { hall, roof, bays, podium, steps, shade, tileWall } from './hall.mjs';

// Ground every 10 m, x -90..90, z -40..60, less the ground at the origin.
const G = [
  [215.9, 216.1, 216.7, 217, 216.8, 216.3, 215.6, 214.9, 214.3, 213.7, 213, 212.3, 212.4, 213, 213.2, 212.8, 212.1, 211.3, 210.7],
  [215.4, 215.4, 215.2, 215.3, 215.2, 214.6, 213.4, 212.4, 211.6, 211.4, 211.1, 210.7, 210.9, 211.7, 212.2, 212.3, 211.9, 211, 209.9],
  [214.7, 214.3, 213.4, 212.9, 212.8, 212.3, 211.1, 209.8, 209, 208.8, 208.9, 209.3, 209.8, 210.6, 211.5, 211.9, 211.7, 210.6, 208.9],
  [214.2, 212.8, 211.5, 210.7, 210.1, 209.6, 208.4, 207.2, 206.4, 206.1, 206.4, 207.5, 208.9, 210.1, 210.8, 211.2, 211, 210, 207.8],
  [213.1, 210.8, 209.1, 208.1, 207.6, 207, 205.8, 204.3, 203.5, 203.7, 204.7, 206.3, 208.4, 209.9, 210.2, 210.4, 210.3, 209, 206.5],
  [211.7, 208.8, 206.4, 205.3, 204.7, 204.2, 203.3, 202.2, 201.4, 202.2, 204, 206.1, 208.3, 209.9, 210.1, 210, 209.4, 207.7, 205.1],
  [210, 206.8, 204.1, 202.3, 201.5, 201.3, 201.3, 201.1, 200.9, 201.9, 204.2, 206.8, 208.9, 209.9, 210.2, 209.5, 208.1, 206.3, 203.8],
  [207.6, 204.2, 201.8, 200.1, 199, 199, 199.3, 199.8, 200.4, 202, 204.7, 207.6, 209.5, 209.9, 209.4, 208.2, 206.8, 205.2, 203.2],
  [205.5, 202, 200, 198.6, 197.8, 197.6, 198.2, 199.1, 200.5, 202.8, 205.7, 208.2, 209.7, 209.7, 208.5, 206.9, 205.7, 204.7, 203.1],
  [205, 201.6, 199.5, 198.4, 197.9, 197.8, 198.6, 200, 201.8, 204.3, 206.9, 208.6, 209.3, 209.1, 207.8, 206.3, 205.1, 204.4, 203.3],
];
const at = (x, z) => { const u = (x + 90) / 10, v = (z + 40) / 10, i = Math.min(17, Math.floor(u)), j = Math.min(8, Math.floor(v)), f = u - i, g = v - j; return (G[j][i] * (1 - f) + G[j][i + 1] * f) * (1 - g) + (G[j + 1][i] * (1 - f) + G[j + 1][i + 1] * f) * g; };
const OX = 1.5, OZ = -7, Y0 = at(OX, OZ);
export const ground = (x, z) => at(x, z) - Y0;

const TILE = 0x4b5257, STONE = 0xa7987c, RED = 0x5b3a30, TEAL = 0x2f6a5c, WOOD = 0x54402f;
const plain = { post: WOOD, wall: 0xcfcabd, door: 0x8a6040, paper: 0xa9805a, lattice: 0x6b4a30, board: 0x7a5a40, base: 0xb3a68d };

export function build() {
  const L = createLeveled({ flat: 'all', seed: 7, matte: { rough: .82, metal: 0 } }), { b, d } = L;
  // Every place below is in metres from the middle of the aerial view; the pivot is in the yard.
  const face = (x, z, fx, fz, y) => facing(x - OX, z - OZ, fx, fz, y), rf = { tile: TILE, under: 0x5a3f2e };

  // Main hall, three bays each way under deep painted brackets.
  const M = face(1.8, -18.2, 0, 1, 3.05), u = 5.2, v = 4.6, h = 3.15, bh = 1.75;
  const paint = { post: RED, beam: 0x3c7a68, green: 0x4d9179, wall: 0xc9a77a, base: 0xa7987c, gframe: 0x64473a };
  const E = M.sides(-u, u, -v, v);
  bays(L, E[0], 'gdg', 0, h, { ...paint, paper: 0xd6d3c9, door: 0x64473a, pw: .26, fine: 2 });
  for (const i of [1, 2, 3]) bays(L, E[i], 'pgp', 0, h, { ...paint, leaves: 2 });
  E.forEach((e, i) => {
    const p = (s, y, o) => e.p(s, y, o), k = i % 2 ? 7 : 8, out = [e.p(0, 0, 1), e.p(0, 0, 0)].reduce((a, c) => a.map((x, n) => x - c[n])), q = (B, pts, hex) => b === B || d === B ? pushQ(B, pts, hex, out) : 0;
    // Board under the brackets, painted flat beams, then the sloping panel behind the arms.
    e.bar(b, -.25, e.len + .25, h - .05, h + .16, 0, .22, 0x7c4134); e.quad(d, 0, e.len, h - .3, h - .08, .1, 0x9a4b35);
    for (let s = .5; s < e.len; s += 1.3) e.quad(d, s, s + .35, h - .3, h - .08, .11, 0xc2a45c);
    q(b, [p(0, h + .1, .05), p(e.len, h + .1, .05), p(e.len + .7, h + bh, .75), p(-.7, h + bh, .75)], 0x24473f);
    for (let c = 0; c <= k; c++) {
      const s = c * e.len / k, f = (c / k - .5) * 1.2, w = .15, W = .5;
      q(b, [p(s - w, h + .16, .16), p(s + w, h + .16, .16), p(s + f + W, h + bh - .1, 1.15), p(s + f - W, h + bh - .1, 1.15)], TEAL);
      if (i !== 2) for (const [y, o, l, hex] of i ? [[1.48, 1.15, .54, 0x4f8f7a]] : [[.62, .55, .34, 0x4f8f7a], [1.05, .85, .44, 0x5c9a84], [1.48, 1.15, .54, 0x4f8f7a]]) { const m = s + f * (y / bh); e.quad(d, m - l, m + l, h + y - .1, h + y + .06, o + .06, hex); e.quad(d, m - l * .28, m + l * .28, h + y - .3, h + y - .1, o + .08, 0xb5553b); }
      if (c < k && !i) { const m = s + e.len / k / 2; e.quad(d, m - .22, m + .22, h + .35, h + 1, .4, 0xb8755a); }
    }
  });
  podium(L, M, u + 1.7, v + 1.5, -6, 0, STONE, { inner: [u - .1, v - .1], course: .5 });
  steps(b, M, 0, v + 1.5, 1.5, -2.3, 0, STONE);
  roof(L, M, { U: 8.4, V: 7.6, ru: 5.1, split: .42, y0: h + bh - .25, y1: h + bh + 4.15, wu: u + .9, wv: v + .9, wy: h + bh + .02, lift: .85, sag: .3, tile: 0x596066, rim: 0x2f5b50, under: 0x2c6456, gable: 0x8c5a44, rafter: 0xa86a48, rows: .6, rafters: .8, fine: 2, cap: .26, S: [-1, -.8, -.45, .45, .8, 1], T: [0, .2, .42, 1], fascia: .26 });
  // Dark name board without writing, and pillar boards.
  { const e = E[0], m = e.len / 2; pushQ(b, [e.p(m - .75, h + .25, .95), e.p(m + .75, h + .25, .95), e.p(m + .75, h + 1.35, 1.32), e.p(m - .75, h + 1.35, 1.32)], 0x1d1f22, [0, 0, 1]); pushQ(d, [e.p(m - .87, h + .15, .9), e.p(m + .87, h + .15, .9), e.p(m + .87, h + 1.47, 1.3), e.p(m - .87, h + 1.47, 1.3)], 0x9a7a4a, [0, 0, 1]);
    for (let k = 0; k < 4; k++) { const s = k * e.len / 3; e.quad(b, s - .13, s + .13, .5, h - .5, .13, 0x23262a); e.quad(d, s - .035, s + .035, .65, h - .65, .14, 0x9fb0a4); } }

  // Three storey stone pagoda with its low rail, in the axis of the hall.
  const P = face(1.5, -7.2, 0, 1, 0), box = (B, r, y0, y1, hex, o = {}) => P.box(B, -r, r, y0, y1, -r, r, hex, o), ST = 0xa99a7a;
  box(b, .95, -.8, .28, 0x9c8f76); box(b, .68, .28, .95, ST); box(b, .86, .95, 1.1, shade(ST, 1.08), { bottom: true });
  for (const [r, y, hh] of [[.42, 1.1, .8], [.37, 2.25, .34], [.31, 2.95, .3]]) {
    box(b, r, y, y + hh, ST); const c = r + .34, t = y + hh; box(b, c, t, t + .13, shade(ST, 1.05), { top: false, bottom: true }); box(d, r + .14, t - .1, t, shade(ST, .85), { top: false });
    P.hip(b, [c, c, t + .13], [r * .8, r * .8, t + .36], shade(ST, 1.02)); for (const e of P.sides(-r, r, -r, r)) { e.quad(d, 0, .07, y, t, .01, shade(ST, 1.12)); e.quad(d, 2 * r - .07, 2 * r, y, t, .01, shade(ST, 1.12)); }
  }
  box(b, .2, 3.6, 3.85, ST); box(b, .13, 3.85, 4.1, shade(ST, .9)); P.hip(b, [.22, .22, 4.05], [0, 0, 4.45], ST);
  for (const x of [-1.9, 1.9]) for (const z of [-1.9, 1.9]) P.box(b, x - .13, x + .13, -.6, .85, z - .13, z + .13, 0x948a76);
  for (const e of P.sides(-1.9, 1.9, -1.9, 1.9)) e.bar(b, .13, 3.67, .28, .46, -.09, .09, 0x9b917c);

  // Side halls of the yard and the wings behind them.
  const std = (x, z, fx, fz, o, y = null) => hall(L, face(x, z, fx, fz, y ?? ground(x, z) + .55), { h: 2.75, over: 1.15, base: .5, deep: 2.6, stone: STONE, colours: plain, ...o, roof: { ...rf, ...o.roof } });
  const yA = .7, yD = 1;
  std(-11.6, -3.8, 1, 0, { u: 7, v: 2.9, front: 'dpdd', back: 'pwpw', rise: 2.6, kind: 'hip', split: .45, stepsAt: [0], base: .9 }, yA);
  std(-24.8, -4.6, -1, 0, { fine: 0, u: 6.4, v: 2.7, front: 'wdw', back: 'xxx', rise: 2.4 }, yA - .3);
  std(-18, 1.6, 0, 1, { fine: 0, u: 9, v: 2.5, front: 'wdw', back: 'xxx', rise: 2.3, kind: 'hip', split: .5 }, yA - .6);
  std(10.6, -3.4, -1, 0, { u: 7, v: 2.9, front: 'ddpd', back: 'pwpw', rise: 2.6, kind: 'hip', split: .45, stepsAt: [0], base: 1.1 }, yD);
  std(20, -7.4, 0, 1, { fine: 0, u: 9.2, v: 2.8, front: 'xxx', back: 'wbw', rise: 2.5 }, yD + .5);
  std(20, 1.8, 0, 1, { fine: 0, u: 9.2, v: 2.4, front: 'wdw', back: 'xxx', rise: 2.2 }, yD);
  std(38.6, -8.8, 0, 1, { fine: 0, rear: false, u: 7, v: 3, front: 'wdw', back: 'ppp', rise: 2.5 }, 5);
  std(42.6, .2, 1, 0, { fine: 0, u: 6.6, v: 2.5, front: 'wdw', back: 'ppp', rise: 2.2, kind: 'hip' }, 5);

  // Assembly hall south of the yard: long gabled roof on a high base towards the valley.
  std(-2.4, 13, 0, 1, { u: 9, v: 5.9, h: 3.2, front: 'ddddd', back: 'ppppp', left: 'pwp', rise: 4, over: 1.5, stepsAt: [-4, 4], roof: { rows: 1.1 }, base: 1.7, deep: 2.5 }, -2.6);
  // Halls in a row under the hill, west to east.
  std(-32, -21.2, 0, 1, { fine: 0, rear: false, u: 7, v: 5, h: 3, front: 'gdg', back: 'ppp', left: 'pp', rise: 3.4, over: 1.3, stepsAt: [0], bracket: .5, base: 1.6, colours: { ...paint, paper: 0x4d9179, wall: 0xcbb894 } });
  std(-15, -20, 0, 1, { fine: 0, rear: false, u: 6.4, v: 4.1, h: 2.9, front: 'gdg', back: 'ppp', left: 'pp', rise: 3, over: 1.2, stepsAt: [0], bracket: .45, base: 1.6, colours: { ...paint, paper: 0x4d9179, wall: 0xcbb894 } });
  std(22.2, -20.2, 0, 1, { fine: 0, rear: false, u: 6.6, v: 5, h: 3, front: 'gdg', back: 'ppp', left: 'pgp', rise: 3.5, over: 1.4, kind: 'hip', bracket: .6, stepsAt: [0], base: 1.6, colours: { ...paint, paper: 0x4d9179, wall: 0xcbb894 } });
  // Hall at the pond, open towards the water.
  std(-48, 14.2, -.1, 1, { fine: 0, u: 6.6, v: 4.6, h: 2.9, front: 'odo', back: 'wpw', left: 'ow', rise: 3.2, over: 1.4, kind: 'hip' });
  // Curved wall along the drive below the assembly hall.
  tileWall(L, [[-27, 45], [-18, 37], [-9, 31.5], [0, 30.2]].map(([x, z]) => [x - OX, z - OZ, ground(x, z) - .1]), { h: 1.25, gap: 1 });
  return L;
}

function pushQ(B, pts, hex, o) {
  const [a, c, e] = pts, s = [0, 1, 2].map(k => c[k] - a[k]), t = [0, 1, 2].map(k => pts[3][k] - a[k]);
  let n = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]]; const l = Math.hypot(...n) || 1, g = n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? -1 : 1;
  B.pushQuad(0, ...pts, hex, n.map(x => x * g / l));
}
