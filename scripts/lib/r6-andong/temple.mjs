// Bracket sets, name boards and railings shared by the temple halls of this set.
import { edge, mulberry32 } from '../leveled-kit.mjs';
import { outEdges, tone, stroke } from './hanok.mjs';

/** Multi-arm bracket sets on the wall lines, with the panel between and the purlin they carry. */
export function brackets({ b, d }, { x0, x1, z0, z1, y0, y1, out = .8, tiers = 3, spots, skip = [], arm = 0x5d7d70, tip = 0xb9a06c, panel = 0xc4b69a, purlin = 0x7c4636, plate = 0x6d4634, w = .13 }) {
  outEdges(x0, x1, z0, z1).forEach((e, i) => {
    const side = ['front', 'right', 'back', 'left'][i], at = spots[side], h = (y1 - y0) / tiers;
    if (skip.includes(side)) return;
    if (panel) e.quad(b, 0, e.len, y0, y1 + .12, -.02, panel);
    e.bar(b, -.18, e.len + .18, y0 - .05, y0 + .1, -.2, .2, plate);
    e.bar(b, -out, e.len + out, y1 - .16, y1 + .04, out - .1, out + .1, purlin);
    for (const s of at) for (let k = 0; k < tiers; k++) {
      const y = y0 + .1 + k * h, o = out * k / tiers, a = .3 + .16 * k;
      low(b, e, s - a, s + a, y + h * .3, y + h * .82, o, o + .07, k % 2 ? tone(arm, .86) : arm);
      low(b, e, s - w / 2, s + w / 2, y + h * .08, y + h * .84, 0, out * (k + 1) / tiers + .14, k % 2 ? arm : tone(arm, .8));
      e.quad(d, s - w / 2 - .01, s + w / 2 + .01, y + h * .34, y + h * .76, out * (k + 1) / tiers + .15, tip);
      for (const q of [-1, 1]) low(d, e, s + q * (a - .07) - .07, s + q * (a - .07) + .07, y + h * .8, y + h * .99, o - .01, o + .09, tip);
    }
  });
}
/** Bar seen from below and in front: no top face. */
const low = (b, e, s0, s1, y0, y1, o0, o1, hex) => {
  e.quad(b, s0, s1, y0, y1, o1, hex);
  b.pushQuad(0, e.p(s0, y0, o0), e.p(s0, y0, o1), e.p(s1, y0, o1), e.p(s1, y0, o0), tone(hex, .9), [0, -1, 0]);
  for (const [s, k] of [[s0, -1], [s1, 1]]) b.pushQuad(0, e.p(s, y0, o0), e.p(s, y1, o0), e.p(s, y1, o1), e.p(s, y0, o1), hex, [e.dx * k, 0, e.dz * k]);
};
/** Evenly spread bracket places: one on each column line and n between. */
export const spread = (cuts, n) => { const p = []; for (let i = 0; i + 1 < cuts.length; i++) for (let k = 0; k <= n[i]; k++) p.push(cuts[i] + (cuts[i + 1] - cuts[i]) * k / (n[i] + 1)); p.push(cuts.at(-1)); return p.map(v => Math.abs(v - cuts[0])); };

// Rough brush strokes of the characters, on a 10 by 10 field.
export const HAN = {
  大: [[[1, 6.4], [9, 6.4]], [[5, 9.5], [4.8, 6], [1, .8]], [[5.1, 6], [9.2, .8]]],
  雄: [[[.6, 7.4], [4.6, 7.4]], [[2.6, 9.4], [.6, 3]], [[2.4, 5], [1.4, 1.4], [4, 2]], [[6.6, 9.4], [5, 6]], [[5.8, 7.6], [5.8, .6]], [[5.8, 7.4], [9.4, 7.4]], [[5.8, 5.2], [9, 5.2]], [[5.8, 3], [9, 3]], [[5.8, .8], [9.6, .8]], [[7.6, 7.4], [7.6, .8]]],
  殿: [[[1.4, 9], [5, 9], [5, 7], [1.4, 7]], [[1.4, 9], [.6, 1]], [[1.6, 5.4], [5.2, 5.4]], [[2.4, 6.6], [2.4, 3]], [[4.2, 6.6], [4.2, 3]], [[1.2, 3], [5.4, 3]], [[2.4, 2.4], [1.4, .6]], [[4, 2.4], [5, .6]], [[6.4, 9], [6.2, 6]], [[6.4, 9], [8.6, 9], [8.8, 6.4], [9.6, 6.4]], [[6.2, 4.6], [9, 4.6], [6, .6]], [[6.8, 3.6], [9.6, .6]]],
  安: [[[5, 9.6], [5, 8.4]], [[1, 6.8], [1.2, 8.2], [9, 8.2], [8.6, 6.8]], [[.8, 4.6], [9.2, 4.6]], [[4.4, 7.4], [2.6, 2.8], [8.4, .6]], [[6.8, 4.4], [5, 2], [1.4, .6]]],
  養: [[[3.4, 9.6], [4.2, 8.8]], [[6.6, 9.6], [5.8, 8.8]], [[1.8, 8.4], [8.2, 8.4]], [[2.6, 7.2], [7.4, 7.2]], [[.8, 6], [9.2, 6]], [[5, 8.4], [5, 6]], [[4, 5.6], [.8, 3.6]], [[6, 5.6], [9.2, 3.6]], [[3, 4.4], [7, 4.4], [7, 2.2], [3, 2.2], [3, 4.4]], [[3, 3.3], [7, 3.3]], [[3, 2.2], [3, .6], [5, 1.2]], [[5, 2.2], [8.6, .4]]],
  樓: [[[.4, 7], [3.6, 7]], [[2, 9.4], [2, .6]], [[2, 6.6], [.4, 3.4]], [[2, 6], [3.4, 4.2]], [[4.8, 8.6], [8.8, 8.6], [8.8, 5.6], [4.8, 5.6], [4.8, 8.6]], [[4, 7.1], [9.6, 7.1]], [[6.8, 9.6], [6.8, 4.4]], [[4.2, 3.4], [9.6, 3.4]], [[6.4, 4.4], [5, 1.8], [9, .6]], [[8, 3.2], [7, 1.4], [4.2, .6]]],
  門: [[[1.6, 9.4], [1.6, .4]], [[1.6, 9.4], [4.2, 9.4], [4.2, 5.8], [1.6, 5.8]], [[1.6, 7.6], [4.2, 7.6]], [[8.4, 9.4], [8.4, .6], [7.4, .8]], [[8.4, 9.4], [5.8, 9.4], [5.8, 5.8], [8.4, 5.8]], [[5.8, 7.6], [8.4, 7.6]]],
  浮: [[[1, 9], [2.2, 8]], [[.6, 6.4], [1.8, 5.6]], [[.8, .8], [2.4, 3.8]], [[8.8, 9.4], [3.6, 8.6]], [[4, 7.8], [4.6, 6.6]], [[6.2, 8], [6.4, 6.8]], [[8.8, 8.2], [7.8, 6.8]], [[4.2, 5.8], [8.4, 5.8], [6.4, 4.4]], [[6.4, 4.4], [6.4, .6], [5.2, 1.2]], [[3.2, 3.4], [9.6, 3.4]]],
  石: [[[1, 8.8], [9, 8.8]], [[4.8, 8.8], [.8, 3]], [[3.4, 5.4], [8.2, 5.4], [8.2, 1], [3.4, 1], [3.4, 5.4]]],
  寺: [[[2, 8.4], [8, 8.4]], [[5, 9.8], [5, 6.4]], [[.8, 6.4], [9.2, 6.4]], [[1, 4.2], [9, 4.2]], [[6.8, 5.6], [6.8, .6], [5.2, 1.2]], [[3, 3], [4.2, 1.8]]],
  停: [[[2.6, 9.4], [.6, 6]], [[1.8, 7.4], [1.8, .6]], [[6.4, 9.8], [6.4, 8.8]], [[3.2, 8.6], [9.6, 8.6]], [[4.6, 7.6], [8.2, 7.6], [8.2, 6], [4.6, 6], [4.6, 7.6]], [[3.2, 3.8], [3.2, 4.9], [9.6, 4.9], [9.4, 3.9]], [[4.4, 3.4], [8.6, 3.4]], [[6.5, 3.4], [6.5, .6], [5.4, 1]]],
  萬: [[[1, 8.8], [9, 8.8]], [[3.4, 9.8], [3.4, 7.8]], [[6.6, 9.8], [6.6, 7.8]], [[2.6, 7.2], [7.4, 7.2], [7.4, 4.4], [2.6, 4.4], [2.6, 7.2]], [[2.6, 5.8], [7.4, 5.8]], [[5, 7.2], [5, 1.6]], [[1.2, .5], [1.2, 3.4], [8.8, 3.4], [8.8, .6], [7.8, .9]], [[3, 1.4], [6.6, 1.6]], [[6, 2.4], [7, 1.2]]],
  歲: [[[4.6, 9.8], [4.6, 7.8]], [[4.6, 8.8], [7.4, 8.8]], [[2.4, 9.2], [2.4, 7.8]], [[.8, 7.6], [9.2, 7.6]], [[2, 6.4], [8.6, 6.4]], [[2, 6.4], [1.8, 3], [.6, .6]], [[6.4, 7.4], [7, 3.4], [9.2, .6]], [[8.6, 4.8], [5.8, 1]], [[3, 5.2], [5.4, 5.2]], [[4.2, 5.2], [4.2, 3.4]], [[3, 3.4], [5.6, 3.4]], [[4.4, 3.2], [2.8, 1]], [[7.8, 8.8], [8.6, 8.2]]],
  棣: [[[.4, 7], [3.6, 7]], [[2, 9.4], [2, .6]], [[2, 6.6], [.4, 3.4]], [[2, 6], [3.4, 4.2]], [[4.6, 8.2], [8.8, 8.2], [8.8, 5], [4.6, 5]], [[4, 6.6], [9.8, 6.6]], [[6.8, 9.6], [6.8, .6], [5.8, 1]], [[4.6, 3.8], [5.8, 2.8]], [[4.2, .9], [6.2, 2.2]], [[9, 4], [7.6, 2.8]], [[7.2, 2.8], [9.6, .8]]],
  華: [[[1, 8.8], [9, 8.8]], [[3.4, 9.8], [3.4, 7.8]], [[6.6, 9.8], [6.6, 7.8]], [[1.8, 7.2], [8.2, 7.2]], [[.8, 5.4], [9.2, 5.4]], [[3.2, 7.2], [3.2, 3.6]], [[6.8, 7.2], [6.8, 3.6]], [[1.4, 3.6], [8.6, 3.6]], [[.8, 1.9], [9.2, 1.9]], [[5, 7.8], [5, .3]]],
  亭: [[[5, 9.8], [5, 8.8]], [[1.2, 8.6], [8.8, 8.6]], [[3, 7.6], [7, 7.6], [7, 6], [3, 6], [3, 7.6]], [[1.2, 3.8], [1.2, 4.9], [8.8, 4.9], [8.6, 3.9]], [[2.6, 3.4], [7.4, 3.4]], [[5, 3.4], [5, .6], [3.8, 1]]],
  山: [[[5, 9], [5, 1.4]], [[1.6, 6], [1.6, 1.4], [8.4, 1.4]], [[8.4, 6], [8.4, .8]]],
  鳳: [[[2, 9.2], [1.8, 4], [.6, .6]], [[2, 9.2], [8.2, 9.2], [8.2, 3], [9.6, .8]], [[3.4, 7.9], [6.8, 7.9]], [[4, 7], [4, 2.6]], [[4, 7], [6.6, 7], [6.6, 5], [4, 5]], [[4, 6], [6.6, 6]], [[4, 3.8], [7, 3.8]], [[4, 2.6], [6.8, 2.6], [6.4, .8]], [[3.4, 1.8], [3, .9]], [[4.6, 1.8], [4.6, 1]], [[5.6, 1.8], [5.8, 1]]],
  凰: [[[2, 9.2], [1.8, 4], [.6, .6]], [[2, 9.2], [8.2, 9.2], [8.2, 3], [9.6, .8]], [[3.6, 7.6], [6.6, 7.6], [6.6, 5], [3.6, 5], [3.6, 7.6]], [[3.6, 6.3], [6.6, 6.3]], [[3.2, 4], [7, 4]], [[3.6, 2.6], [6.6, 2.6]], [[5.1, 4], [5.1, 1]], [[3, 1], [7.2, 1]]],
};
/** Keep only the triangles of fn whose middle passes the test. */
export function clip(L, test, fn) {
  for (const [k, n] of [...L.b.buckets, ...L.d.buckets].map(k => [k, k.idx.length]).reduce((a, v) => (a.push(v), a), [])) k.from = n;
  fn(L);
  for (const k of [...L.b.buckets, ...L.d.buckets]) {
    const out = k.idx.slice(0, k.from);
    for (let i = k.from; i < k.idx.length; i += 3) { const v = k.idx.slice(i, i + 3), m = [0, 1, 2].map(c => v.reduce((s, q) => s + k.pos[q * 3 + c], 0) / 3); if (test(m)) out.push(...v); }
    k.idx.length = 0; for (const v of out) k.idx.push(v); delete k.from;
  }
}
/** Rough fieldstone retaining wall: big uneven stones with small ones wedged between. */
export function fieldstone(b, e, { s0 = 0, s1 = e.len, y0, y1, row = .85, hex = 0x9c9486, seed = 1, o = 0 }) {
  const rng = mulberry32(seed), rows = Math.max(1, Math.round((y1 - y0) / row)), h = (y1 - y0) / rows;
  e.quad(b, s0, s1, y0, y1, o, 0x5d574e);
  const cut = Array.from({ length: rows + 1 }, (_, r) => u => r === 0 ? y0 : r === rows ? y1 : y0 + r * h + Math.sin(u * 1.9 + r * 2.1 + seed) * h * .13);
  for (let r = 0; r < rows; r++) for (let s = s0; s < s1 - .05;) {
    let n = Math.min(s1, s + h * (.8 + rng() * 1.5)); if (s1 - n < h * .6) n = s1;
    const g = .035, j = () => rng() * .1, c = tone(hex, .84 + rng() * .3), w = o + .03 + rng() * .05;
    const P = [[s + g + j(), cut[r](s) + g + j() * .5], [n - g - j(), cut[r](n) + g + j() * .5], [n - g - j(), cut[r + 1](n) - g - j() * .5], [s + g + j(), cut[r + 1](s) - g - j() * .5]].map(([u, v]) => e.p(u, v, w));
    b.pushQuad(0, ...P, c, e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k])); s = n;
  }
}
/** Dark board with light characters, read from right to left. face(u, v) gives world points. */
export function nameBoard({ b, d }, { text, w, h, face, frame = 0x4f6f62, board = 0x24211e, ink = 0xd8d0b8, vertical = false }) {
  b.pushQuad(0, face(-w / 2, 0, 0), face(w / 2, 0, 0), face(w / 2, h, 0), face(-w / 2, h, 0), frame);
  b.pushQuad(0, face(-w / 2 + .07, .07, .02), face(w / 2 - .07, .07, .02), face(w / 2 - .07, h - .07, .02), face(-w / 2 + .07, h - .07, .02), board);
  const n = text.length, u = vertical ? h : w, c = Math.min((u - .2) / n, (vertical ? w : h) - .2);
  [...text].forEach((ch, i) => {
    const t = (i + .5) / n - .5, cx = vertical ? 0 : -t * (w - .2), cy = vertical ? h / 2 - t * (h - .2) : h / 2;
    for (const s of HAN[ch]) stroke(d, s.map(([x, y]) => [cx + (x - 5) * c * .088, cy + (y - 5) * c * .088]), c * .085, ink, (x, y) => face(x, y, .035));
  });
}
/** Railing with a floor-high panel strip, bent posts and a round top rail, carried outside the floor. */
export function gyeja({ b, d }, pts, { h = .75, gap = 1.1, wood = 0x7c5a44, sides = 1 } = {}) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]], e = edge([p[0], p[2]], [q[0], q[2]], sides), n = Math.max(1, Math.round(e.len / gap)), y = p[1];
    e.quad(b, 0, e.len, y - .22, y + h * .42, .02, tone(wood, .92));
    e.bar(b, -.05, e.len + .05, y + h * .42, y + h * .5, -.02, .07, wood);
    e.bar(b, -.12, e.len + .12, y + h - .08, y + h, .1, .19, wood); e.quad(b, -.12, e.len + .12, y + h - .08, y + h, .1, tone(wood, .8));
    e.bar(b, -.05, e.len + .05, y - .24, y - .14, -.02, .08, tone(wood, .8));
    for (let k = 0; k <= n; k++) { const s = e.len * k / n; e.bar(k % 2 ? d : b, s - .04, s + .04, y - .14, y + h * .5, .02, .1, tone(wood, .82)); e.bar(k % 2 ? d : b, s - .035, s + .035, y + h * .5, y + h - .08, .05, .15, tone(wood, .82)); }
    for (let k = 0; k < n; k++) { const s = e.len * (k + .5) / n, a = Math.min(.26, e.len / n * .3); e.quad(d, s - a, s + a, y + h * .1, y + h * .3, .03, tone(wood, .55)); }
  }
}
/** Plain railing set on the floor edge: two rails and upright posts. */
export function flatRail({ b, d }, p, q, { y, h = .8, gap = 1.2, wood = 0x7a6d5d, side = -1 } = {}) {
  const e = edge(p, q, side), n = Math.max(1, Math.round(e.len / gap));
  for (const [a, c] of [[h - .1, h], [h * .42, h * .5]]) { e.bar(b, 0, e.len, y + a, y + c, -.05, .05, wood); e.quad(b, 0, e.len, y + a, y + c, -.05, wood); }
  e.quad(b, 0, e.len, y, y + h * .3, 0, tone(wood, .85));
  for (let k = 0; k <= n; k++) { const s = e.len * k / n; e.bar(b, s - .05, s + .05, y, y + h - .1, -.05, .05, tone(wood, .85)); }
  for (let k = 0; k < n * 4; k++) { const s = e.len * (k + .5) / n / 4; e.quad(d, s - .02, s + .02, y + h * .3, y + h - .1, 0, tone(wood, .75)); }
}
