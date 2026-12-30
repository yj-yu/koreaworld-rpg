// Haeundae: the timber walk down to the water and the curved stone benches at the head of the sand.
//   Places and lengths read by eye from an aerial view (reference only). Height, colour and joints are ESTIMATES.
import { rnd } from './site-kit.js';
import { facing, sandWalk } from './busan-beach-parts.js';

const { PI, cos, sin } = Math;
/** Benches [x, z], game metres. Their hollow side looks at the sea */
export const BENCHES = [[192055.6, 267375.5], [192182, 267287.6], [192222.2, 267260.9], [192267.9, 267237.5], [192308.8, 267214.2], [192607.8, 267112.2], [192651.3, 267101], [192701.7, 267089.8]];
const SEA = [.35, .94], WALKS = [[[192512.6, 267134.6], [192520.7, 267171.1], 3.6], [[192973, 267052], [192977, 267082], 3]];

function bench(K, seed) {
  const R = 4.2, n = 8, W = .62, a0 = -PI / 2 - .62, step = 1.24 / n;
  for (let i = 0; i < n; i++) {
    const a = a0 + i * step, b = a + step * .985, p = (r, t, y) => [r * cos(t), y, r * sin(t) + R];
    const c = [0xbdb6a8, 0xb3ac9e, 0xc4beb1][Math.floor(rnd(i, seed) * 3)];
    K.quad(p(R - W, a, .46), p(R - W, b, .46), p(R, b, .46), p(R, a, .46), c);
    K.quad(p(R, a, -.4), p(R, a, .46), p(R, b, .46), p(R, b, -.4), c);
    K.quad(p(R - W, b, -.4), p(R - W, b, .46), p(R - W, a, .46), p(R - W, a, -.4), c);
  }
  for (const [a, s] of [[a0, 1], [a0 + n * step, -1]]) {
    const p = (r, y) => [r * cos(a), y, r * sin(a) + R];
    s > 0 ? K.quad(p(R - W, -.4), p(R - W, .46), p(R, .46), p(R, -.4), 0xaaa396) : K.quad(p(R, -.4), p(R, .46), p(R - W, .46), p(R - W, -.4), 0xaaa396);
  }
  K.block(0, W / 2, 4.6, .8, .46);
}

/** Built into the mesh of the promenade (seaside.js) */
export function* onSand(K, { ground }) {
  BENCHES.forEach(([x, z], i) => K.at(x, ground(x, z), z, facing(...SEA), () => bench(K, i)));
  yield;
  for (const [a, b, w] of WALKS) sandWalk(K, ground, a, b, w);
}
