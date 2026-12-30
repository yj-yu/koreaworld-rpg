// A steel pole for mobile phones, and a large dish that stands on the ground (earth station).
import { tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { blockRound, level } from '../stand.js';
import { CONCRETE, WHITE, ZINC } from './colours.js';

export function* pole({ mast }, f, out) {
  const { high, half, look } = mast;
  const { far, near, high: ground, drop } = level(f, out, half + .3);
  const top = Math.max(.14, half * .5);
  const colour = tint(ZINC, 1 + .02 * (look % 6));
  far.box(0, -drop, 0, 2 * half + .9, drop + .25, 2 * half + .9, CONCRETE[look % 3]);
  far.bar([0, .2, 0], [0, high, 0], half, top, 10, colour, 1);
  for (const y of [.25, high * .33, high * .66]) { // flanges where the parts are bolted together
    const r = half + (top - half) * y / high + .07;
    near.bar([0, y, 0], [0, y + .08, 0], r, r, 10, tint(colour, .85), 1);
  }
  yield;
  for (let y = 2.8; y < Math.min(high, 14); y += .45) { // pegs to climb on, from where nobody reaches them
    const r = half + (top - half) * y / high;
    const e = Math.round(y / .45) % 2 ? 1 : -1;
    strip(near, [e * r, y, 0], [e * (r + .17), y, 0], .014, [0, 1, 0], ZINC);
  }
  blockRound(f, out, 0, 0, half + .25, ground + high);
}

/** half: radius of the dish. It looks up to the south, where the satellites over the equator stand (about 45 degrees high from Korea) */
export function* dish({ mast }, f, out) {
  const { half: r, look } = mast;
  const { far, near, high: ground, drop } = level(f, out, r * .5);
  const y = r * 1.05 + .6;
  far.box(0, -drop, 0, r * 1.2, drop + .3, r * 1.2, CONCRETE[look % 3]);
  far.bar([0, .2, 0], [0, y, 0], r * .2, r * .16, 8, WHITE);
  yield;
  // the bowl: rings along its axis (0, s, s)
  const s = Math.SQRT1_2;
  const point = (along, q, t) => [q * Math.cos(t), y + along * s + q * Math.sin(t) * s, along * s - q * Math.sin(t) * s];
  const rings = [[.12, 0], [.16, .4], [.28, .75], [.46, 1]].map(([a, q]) => [a * r, q * r]);
  const n = 16;
  for (let i = 1; i < rings.length; i++) {
    for (let j = 0; j < n; j++) {
      const [t, u] = [j, j + 1].map(k => k / n * 2 * Math.PI);
      const [a, b, c, d] = [point(...rings[i - 1], t), point(...rings[i], t), point(...rings[i], u), point(...rings[i - 1], u)];
      if (i > 1) far.quad(a, b, c, d, WHITE).quad(d, c, b, a, tint(WHITE, .8));
      else far.tri(a, b, c, WHITE).tri(c, b, a, tint(WHITE, .8));
    }
    yield;
  }
  for (const t of [.5, 2.6, 4.7]) strip(near, point(.4 * r, r * .9, t), point(1.05 * r, 0, 0), .04, [0, 1, 0], ZINC);
  near.box(...point(1.05 * r, 0, 0), .25, .25, .25, ZINC, { bottom: true });
  blockRound(f, out, 0, 0, r * .6, ground + y);
}
