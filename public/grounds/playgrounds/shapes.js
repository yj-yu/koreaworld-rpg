// Pieces of a playground that nature/play-parks.js does not have: climbing dome, roundabout, bars, balance logs, pergola.
//   K is a frame of play-parks.js: f and n the coarse and the fine shapes, g(x, z) the ground there against the origin, block(x, z, r, top) a solid.
//   ESTIMATED: sizes, from common catalogues. The roundabout keeps to 2 m across and the heights under the 3 m that the safety standard allows.
import { mix, tint } from '../../nature/kit.js';

const { cos, sin, PI } = Math;
const STEEL = [.6, .61, .61];
const FOOT = .08; // metres a post goes into the ground

const post = (K, S, x, z, r, top, colour, sides = 6) => S.bar([x, K.g(x, z) - FOOT, z], [x, top, z], r, r, sides, colour, 1);

/** Half a ball of bars, 3 m across and 1.5 m high */
export function dome(K, C) {
  const [R, sides] = [1.5, 8];
  const ring = (tilt, shift) => Array.from({ length: sides }, (_, i) => {
    const a = (i + shift) / sides * 2 * PI;
    return [R * cos(tilt) * cos(a), R * sin(tilt), R * cos(tilt) * sin(a)];
  });
  const [low, high] = [ring(.42, .5), ring(.95, 0)];
  const foot = ring(0, 0).map(([x, , z]) => [x, K.g(x, z) - FOOT, z]);
  const top = [0, R, 0];
  const rod = (S, a, b, c) => S.bar(a, b, .021, .021, 4, c);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    rod(K.f, foot[i], low[i], C.a);
    rod(K.f, foot[j], low[i], C.a);
    rod(K.f, low[i], high[i], C.b);
    rod(K.f, low[i], high[j], C.b);
    rod(K.n, low[i], low[j], C.post);
    rod(K.n, high[i], high[j], C.post);
    rod(K.f, high[i], top, C.a);
    K.block(foot[i][0], foot[i][2], .45, R * .6);
  }
  K.n.bar([0, R - .02, 0], [0, R + .05, 0], .08, .05, 6, C.post, 1);
  K.block(0, 0, 1.1, R);
}

/** A platform to turn, 1.9 m across, with a wheel in the middle and four bows to hold */
export function roundabout(K, C) {
  const [r, y] = [.95, .16];
  K.f.bar([0, y - .08, 0], [0, y, 0], r, r, 14, tint(C.a, .8), 1);
  K.f.bar([0, K.g(0, 0) - FOOT, 0], [0, y - .06, 0], .3, .3, 8, STEEL);
  K.f.bar([0, y, 0], [0, .78, 0], .04, .04, 6, C.post);
  const wheel = Array.from({ length: 10 }, (_, i) => [.24 * cos(i / 5 * PI), .78, .24 * sin(i / 5 * PI)]);
  wheel.forEach((p, i) => K.n.bar(p, wheel[(i + 1) % 10], .018, .018, 4, STEEL));
  for (let i = 0; i < 4; i++) {
    const a = (i + .5) * PI / 2;
    const at = (d, h) => [d * cos(a), h, d * sin(a)];
    K.f.bar(at(.88, y), at(.88, .72), .022, .022, 5, C.b);
    K.f.bar(at(.88, .72), at(.42, .72), .022, .022, 5, C.b);
    K.f.bar(at(.42, .72), at(.42, y), .022, .022, 5, C.b);
    K.n.bar(at(0, .74), at(.24, .78), .014, .014, 4, STEEL);
  }
  K.block(0, 0, .95, .8);
}

/** Three bars for children, each lower than the one before */
export function bars(K, C) {
  const heights = [1.6, 1.3, 1];
  const X = [-1.88, -.63, .63, 1.88];
  X.forEach((x, i) => {
    post(K, K.f, x, 0, .038, Math.max(heights[i] || 0, heights[i - 1] || 0) + .06, C.a, 7);
    K.block(x, 0, .14, 1.4);
  });
  heights.forEach((h, i) => {
    K.f.bar([X[i], h, 0], [X[i + 1], h, 0], .016, .016, 5, STEEL);
    K.block((X[i] + X[i + 1]) / 2, 0, .2, h);
  });
}

/** Beams to balance on, one level, one rising, and three stumps */
export function logs(K, seed) {
  const wood = mix([.52, .4, .28], [.62, .52, .4], seed % 7 / 7);
  const beam = (a, b, r) => {
    K.f.bar(a, b, r, r * .94, 8, wood, 2);
    for (const t of [.15, .85]) {
      const [x, z] = [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t];
      post(K, K.f, x, z, .07, a[1] + (b[1] - a[1]) * t - r * .5, tint(wood, .75), 5);
    }
    for (let i = 0; i < 5; i++) K.block(a[0] + (b[0] - a[0]) * (i + .5) / 5, a[2] + (b[2] - a[2]) * (i + .5) / 5, .2, Math.max(a[1], b[1]) + r);
  };
  beam([-2.3, .3, -.25], [-.2, .3, .3], .11);
  beam([.1, .28, .3], [1.5, .46, -.3], .11);
  for (const [x, z, h] of [[1.85, -.28, .4], [2.2, .05, .3], [1.9, .38, .2]]) {
    post(K, K.f, x, z, .15, h, tint(wood, 1.05), 8);
    K.block(x, z, .18, h);
  }
}

/** A shelter of posts and slats, 4 by 2.8 m, with a bench on its long sides */
export function pergola(K, wood) {
  const [a, b, h] = [1.75, 1.15, 2.35];
  const frame = tint(wood, .8);
  for (const x of [-a, a]) {
    for (const z of [-b, b]) {
      K.f.box(x, K.g(x, z) - .1, z, .13, h - K.g(x, z) + .1, .13, frame);
      K.block(x, z, .13, h);
    }
  }
  for (const z of [-b, b]) K.f.box(0, h, z, 2 * a + .55, .16, .09, frame, { bottom: true });
  for (let i = 0; i < 9; i++) K.f.box(-a - .1 + i * (2 * a + .2) / 8, h + .16, 0, .07, .11, 2 * b + .6, wood, { bottom: true });
  for (const z of [-b + .32, b - .32]) {
    K.f.box(0, .4, z, 2 * a - .3, .05, .38, wood, { bottom: true });
    for (const x of [-1.2, 0, 1.2]) K.n.box(x, K.g(x, z) - .05, z, .1, .45 - K.g(x, z), .3, STEEL);
    for (const x of [-1.2, -.4, .4, 1.2]) K.block(x, z, .3, .46);
  }
}
