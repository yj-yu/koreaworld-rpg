// What stands between the rides: the gate where tickets are sold, stalls, and lamps on strings from post to post.
//   ESTIMATED throughout. The words are the plain ones: 매표소, ticket office, 놀이공원, amusement park, 매점, stall. No name of a real park.
import { tint } from '../../../nature/kit.js';
import { field } from '../../../countryside/town/forms.js';
import { strip } from '../../barriers/lay.js';
import { blockRect, level } from '../../stand.js';
import { CONCRETE, DARK, GLASS, PAINT, STEEL, WHITE, YELLOW, pick } from '../paint.js';
import { bulbs, slab } from './round.js';

const words = (out, f, str, u, v, half, y, tall, colour, site) => {
  const [x, z] = f.world(u, v);
  out.text(str, x, z, Math.sin(site.yaw), Math.cos(site.yaw), half, y, tall, colour);
};

/** Two ticket offices under one beam with the turnstiles between them */
export function* gate(site, f, out) {
  const { long, look, state } = site;
  const [body, trim] = pick(PAINT, look);
  const { far, near, drop, high } = level(f, out, long / 2, 2);
  slab(far, long, 4, drop);
  for (const e of [-1, 1]) {
    const u = e * (long / 2 - 1.5);
    far.box(u, .12, 0, 2.6, 2.7, 2.6, tint(WHITE, .97));
    far.box(u, 2.82, 0, 3, .25, 3.2, body, { bottom: true });
    far.mark(0, state === 'lit' ? .6 : 0);
    field(far, u, 1.05, 1.33, 1.8, 1.1, GLASS);
    far.mark();
    near.box(u, .95, 1.5, 2, .07, .4, STEEL, { bottom: true });
    near.box(u, 2.2, 1.34, 2.3, .5, .05, trim);
    words(out, f, '매표소', u, 1.38, .5, high + 2.27, .34, [.96, .95, .9], site);
    blockRect(f, out, u, 0, 2.6, 2.6, high + 3);
    far.box(e * (long / 2 - 3.1), .12, 0, .4, 5.2, .4, trim);
  }
  yield;
  far.box(0, 4, 0, long - 5.8, 1.1, .35, body, { bottom: true });
  words(out, f, '놀이공원', 0, .2, Math.min(2.2, (long - 6.4) / 2), high + 4.2, .7, [.96, .94, .85], site);
  const gap = long - 6.8;
  const n = Math.max(2, Math.round(gap / 1.3));
  for (let i = 0; i <= n; i++) {
    const u = (i / n - .5) * gap;
    near.box(u, .12, 0, .22, 1, 1.2, STEEL);
    if (i < n) near.bar([u + .1, .95, 0], [u + gap / n - .15, .95, 0], .025, .025, 4, DARK);
    if (i % 3 === 2) yield;
  }
  bulbs(near, Array.from({ length: 11 }, (_, i) => [(i / 10 - .5) * (long - 6), 5.16, .1]), .16, look, state);
}

/** A stall with an awning and its shutter, down when the park is closed */
export function* stall(site, f, out) {
  const { look, state } = site;
  const [body, trim] = pick(PAINT, look);
  const { far, near, drop, high } = level(f, out, 1.7, 1.6);
  slab(far, 3.2, 2.6, drop, .1);
  far.box(0, .1, -.3, 2.9, 2.5, 2, tint(WHITE, .95), { top: tint(STEEL, .8) });
  if (state === 'lit') {
    far.mark(0, .5);
    field(far, 0, 1.05, .72, 2.3, 1.05, tint(YELLOW, .9));
    far.mark();
    for (let i = 0; i < 4; i++) near.box(-.8 + i * .55, 1.1, .8, .28, .3 + .12 * (i % 2), .2, pick(PAINT, look + i + 1)[0]);
  } else {
    field(far, 0, 1.05, .72, 2.3, 1.05, tint(STEEL, .85));
    for (let i = 0; i < 6; i++) near.box(0, 1.1 + i * .17, .73, 2.3, .03, .03, tint(STEEL, .7));
  }
  yield;
  // stripes of the awning
  for (let i = 0; i < 6; i++) {
    const [a, b] = [i, i + 1].map(k => -1.5 + k * .5);
    const c = i % 2 ? WHITE : body;
    far.quad([a, 2.05, 1.65], [b, 2.05, 1.65], [b, 2.6, .7], [a, 2.6, .7], c);
    far.quad([a, 2.6, .7], [b, 2.6, .7], [b, 2.05, 1.65], [a, 2.05, 1.65], tint(c, .6));
    near.quad([a, 1.88, 1.65], [b, 1.88, 1.65], [b, 2.05, 1.65], [a, 2.05, 1.65], tint(c, .95));
  }
  near.box(0, .95, .85, 2.6, .07, .45, trim, { bottom: true });
  near.box(0, 2.62, .68, 1.5, .42, .08, trim);
  words(out, f, '매점', 0, .74, .4, high + 2.68, .3, [.96, .95, .9], site);
  blockRect(f, out, 0, -.3, 2.9, 2, high + 2.5);
}

const POST = 4.2;
const EVERY = 8;

/** Lamps on a string that sags between its posts */
export function* lights(site, f, out) {
  const { long, look, state } = site;
  const n = Math.max(1, Math.round(long / EVERY));
  f.zero(out.far);
  f.zero(out.near);
  const tops = Array.from({ length: n + 1 }, (_, i) => {
    const u = (i / n - .5) * long;
    const y = f.ground(u, 0);
    out.far.bar([u, y - .3, 0], [u, y + POST, 0], .06, .05, 5, DARK, 1);
    out.near.box(u, y - .3, 0, .4, .42, .4, CONCRETE);
    f.solid(out, u, 0, .15, POST);
    return [u, y + POST - .1];
  });
  yield;
  for (let i = 1; i <= n; i++) {
    const [a, b] = [tops[i - 1], tops[i]];
    const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - .7 * 4 * t * (1 - t), 0];
    for (let k = 0; k < 6; k++) strip(out.near, at(k / 6), at((k + 1) / 6), .012, [0, 1, 0], DARK);
    // the one part that is seen from far at night: a lamp at each metre and a half
    out.far.mark(0, state === 'lit' ? 1 : .2);
    for (let k = 0; k < 5; k++) {
      const [x, y] = at((k + .5) / 5);
      out.far.bar([x, y - .2, 0], [x, y, 0], .07, .04, 4, pick([[.95, .8, .45], [.93, .87, .72]], look + k), 0);
    }
    out.far.mark();
  }
}
