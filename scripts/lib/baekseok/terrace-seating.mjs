// Summer tables along the two edges of the brick path. The crossing
// from the lawn to the doors is clear. Dimensions in metres.
import { GLASS } from '../leveled-kit.mjs';
import { paint } from '../leveled-glass.mjs';
import { position } from './sites.mjs';

const sets = [[28.08, -19.48], [28.08, -15.74], [28.08, 8.3], [28.08, 12.5],
  [34.6, -15.3], [34.6, -10.8], [34.6, 7.9], [34.6, 12.44]];

// Fit individual feet to the same two triangles used for the paving.
// A flat slab would leave the downhill legs dangling on the long slope.
function floor(ground, u, v) {
  const [x, z] = position(u, v);
  const a = (x + 16460) / 10, c = (z + 8430) / 10;
  const i = Math.floor(a), j = Math.floor(c), s = a - i, t = c - j;
  const row = ground[j], next = ground[j + 1];
  return (s + t <= 1 ? row[i] * (1 - s - t) + row[i + 1] * s + next[i] * t :
    next[i + 1] * (s + t - 1) + row[i + 1] * (1 - t) + next[i] * (1 - s)) / 10;
}

export function summerTables({ b, d, day, night }, site, ground) {
  const cream = 0xf4f1df, edge = 0xbdbdb4, steel = 0x6e716f;
  // A little spill from the shop fronts on the white lacquer. Use the
  // unused end of the grass strip, separated by a gutter on all sides.
  for (let x = 240; x < 256; x++) for (let z = 25; z < 36; z++) {
    paint(day, x, z, [253, 252, 251]);
    paint(night, x, z, [49, 41, 28]);
  }
  function lacquer(k, corners, norm) {
    k.pushQuad(GLASS, ...corners, cream, norm);
    (k.buckets[GLASS].uv ??= []).push(248 / 256, 30 / 128, 248 / 256, 30 / 128,
      248 / 256, 30 / 128, 248 / 256, 30 / 128);
  }
  return sets.map(([u, v]) => {
    const y = floor(ground, u, v) - site.dem + .012;
    const p = (x, z, h = null) => {
      const [a, c] = site.point([u + x, v + z]);
      return [a, h === null ? floor(ground, u + x, v + z) - site.dem : y + h, c];
    };
    // Four posts carry each seat and the table. Keep both high backs and
    // the outline of the table on the simpler mesh.
    const leg = (x, z, r, height, colour) => {
      const corners = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
      for (let i = 0; i < 4; i++) {
        const a = corners[i], q = corners[(i + 1) % 4];
        // Keep the outside faces in both ranges, including when the
        // player approaches along the red path.
        const outside = i === (x > 0 ? 1 : 3) || i === (z > 0 ? 2 : 0);
        (outside ? b : d).pushQuad(0, p(...a), p(...a, height), p(...q, height), p(...q), colour);
      }
    };
    const board = (x, w, t, h) => {
      const q = [[x - w, -t], [x + w, -t], [x + w, t], [x - w, t]];
      lacquer(b, q.map(a => p(...a, h)), [0, 1, 0]);
      d.pushQuad(0, ...q.map(a => p(...a, h - .056)), edge, [0, -1, 0]);
      for (let i = 0; i < 4; i++) {
        const a = q[i], c = q[(i + 1) % 4];
        b.pushQuad(0, p(...a, h - .056), p(...a, h), p(...c, h), p(...c, h - .056), edge);
        leg(x + (a[0] - x) * .85, a[1] * .83, .034, h - .05, steel);
      }
    };
    board(0, .44, .45, .755);
    for (const side of [-1, 1]) {
      const q = (s, h, offset = 0) => p((.937 + (h - .45) * .16 + offset) * side, s * side, h);
      board(.735 * side, .236, .245, .452);
      for (const z of [-.235, .202]) {
        b.pushQuad(0, q(z, .45), q(z, .98), q(z + .052, .98), q(z + .052, .45), cream);
      }
      for (const [lo, hi, k] of [[.878, .98, b], [.705, .778, d], [.57, .633, d]]) {
        lacquer(k, [q(-.235, lo), q(-.235, hi), q(.254, hi), q(.254, lo)]);
        lacquer(k, [q(.254, lo, -.031), q(.254, hi, -.031),
          q(-.235, hi, -.031), q(-.235, lo, -.031)]);
      }
      d.pushQuad(0, q(-.235, .98), q(-.235, .98, -.031), q(.254, .98, -.031), q(.254, .98), cream, [0, 1, 0]);
    }
    const pts = site.ring([[u - 1.04, v - .45], [u + 1.04, v - .45],
      [u + 1.04, v + .45], [u - 1.04, v + .45]]);
    return { pts, h: +(y + .98).toFixed(3), low: +(y - .12).toFixed(3) };
  });
}
