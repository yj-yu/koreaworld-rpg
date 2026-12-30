// The roofs at both ends of a luge track: where the carts stand in rows and riders put on helmets, and where they give the carts back. ESTIMATED.
import { tint } from '../../../nature/kit.js';
import { strip } from '../../barriers/lay.js';
import { handrail } from '../../masts/round.js';
import { blockRect, level } from '../../stand.js';
import { CONCRETE, DARK, PAINT, STEEL, WHITE, YELLOW, pick } from '../paint.js';
import { slab } from '../park/round.js';

/** A cart: a tray on three wheels with a bar to steer by */
export function cart(far, near, u, v, colour) {
  far.box(u, .3, v, 1.1, .16, .5, colour, { bottom: true });
  near.box(u - .35, .46, v, .3, .22, .42, tint(colour, .7));
  for (const [a, b] of [[.45, 0], [-.4, .24], [-.4, -.24]]) near.box(u + a, .14, v + b, .26, .26, .1, DARK);
  strip(near, [u + .35, .4, v], [u + .12, .82, v], .025, [0, 0, 1], STEEL);
  strip(near, [u + .12, .82, v - .25], [u + .12, .82, v + .25], .03, [1, 0, 0], DARK);
}

export function* shed(site, f, out) {
  const { long, wide, end, look } = site;
  const [body, trim] = pick(PAINT, look);
  const { far, near, drop, high } = level(f, out, long / 2, wide / 2);
  slab(far, long, wide, drop, .15);
  const roof = 3.2;
  for (const e of [-1, 1]) for (const s of [-1, 0, 1]) far.box(s * (long / 2 - .4), .15, e * (wide / 2 - .4), .2, roof - .15, .2, STEEL);
  const over = [long / 2 + .5, wide / 2 + .5];
  for (const e of [-1, 1]) {
    const P = [[-over[0], roof, e * over[1]], [over[0], roof, e * over[1]], [over[0], roof + 1, 0], [-over[0], roof + 1, 0]];
    far.quad(...(e > 0 ? P : [...P].reverse()), body);
    far.quad(...(e > 0 ? [...P].reverse() : P), tint(body, .6));
    far.tri(...(e > 0 ? [[over[0], roof, over[1]], [over[0], roof, -over[1]], [over[0], roof + 1, 0]] : [[-over[0], roof, -over[1]], [-over[0], roof, over[1]], [-over[0], roof + 1, 0]]), trim);
  }
  yield;
  far.box(-long / 2 + 1.3, .15, -wide / 2 + 1.1, 1.8, 2.3, 1.4, WHITE);
  const rows = end ? 1 : 2;
  const count = Math.min(6, Math.floor((long - 3.5) / 1.4));
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < count; i++) cart(far, near, -long / 2 + 3.2 + i * 1.4, (j - (rows - 1) / 2) * 1.2 + .4, pick(PAINT, look + 1)[0]);
    yield;
  }
  for (const v of end ? [wide / 2 - .3] : [-wide / 2 + .3, wide / 2 - .3]) handrail(near, [-.1, .15, .4].map(t => [long * t, .15, v]), YELLOW);
  if (!end) for (let i = 0; i < 5; i++) near.box(-long / 2 + 2.6 + i * .4, 1.5, -wide / 2 + .5, .28, .22, .3, pick(PAINT, i)[0]); // helmets on a shelf
  if (!end) near.box(-long / 2 + 3.4, 1.42, -wide / 2 + .5, 2.2, .06, .35, CONCRETE);
  blockRect(f, out, -long / 2 + 1.3, -wide / 2 + 1.1, 1.8, 1.4, high + 2.4);
}
