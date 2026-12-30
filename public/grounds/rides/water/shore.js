// Beside the pools: rows of loungers under parasols, stacked away when the pools are closed, and in a children's pool the frame with buckets that tip over.
//   ESTIMATED throughout.
import { tint } from '../../../nature/kit.js';
import { strip } from '../../barriers/lay.js';
import { handrail, lathe } from '../../masts/round.js';
import { blockRect, level } from '../../stand.js';
import { CONCRETE, PAINT, STEEL, WHITE, YELLOW, pick } from '../paint.js';

const EACH = 2.8; // metres of a row for one parasol and two loungers

export function* shades(site, f, out) {
  const { long, look, state } = site;
  const [body, trim] = pick(PAINT, look);
  const n = Math.max(1, Math.floor(long / EACH));
  if (state !== 'open') { // piles under a sheet
    for (let i = 0; i < Math.ceil(n / 4); i++) {
      f.put(out.far, (i - (Math.ceil(n / 4) - 1) / 2) * 3, 0);
      out.far.box(0, -.3, 0, 2.1, 1.35, .9, tint([.4, .46, .48], .95 + .05 * (i % 2)), { taper: .92 });
      f.put(out.near, (i - (Math.ceil(n / 4) - 1) / 2) * 3, 0);
      for (const u of [-.6, .6]) strip(out.near, [u, .2, .47], [u, 1.02, .45], .02, [1, 0, 0], WHITE);
      yield;
    }
    return;
  }
  for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) * EACH;
    f.put(out.far, u, 0);
    f.put(out.near, u, 0);
    lathe(out.far, [[1.35, 2.05], [.08, 2.6], [0, 2.6]], 8, (_, j) => (j % 2 ? WHITE : body));
    lathe(out.far, [[.08, 2.55], [1.33, 2.02]], 8, tint(body, .62));
    out.far.bar([0, -.2, 0], [0, 2.5, 0], .03, .03, 4, WHITE);
    for (const e of [-.75, .75]) {
      out.far.box(e, .28, .25, .62, .07, 1.3, trim, { bottom: true });
      out.near.quad([e - .3, .33, -.4], [e + .3, .33, -.4], [e + .3, .8, -.85], [e - .3, .8, -.85], tint(trim, .9));
      out.near.quad([e - .3, .8, -.85], [e + .3, .8, -.85], [e + .3, .33, -.4], [e - .3, .33, -.4], trim);
      for (const [a, b] of [[-.26, -.3], [.26, -.3], [.26, .8], [-.26, .8]]) out.near.bar([e + a, -.1, b], [e + a, .3, b], .02, .02, 3, WHITE);
    }
    if (i % 2) yield;
  }
}

/** A frame with nets of pipes, two small slides and the bucket on top */
export function* play(site, f, out) {
  const { look } = site;
  const [body, trim] = pick(PAINT, look);
  const { far, near, high } = level(f, out, 3.5);
  const deck = 2.1;
  for (const [u, v] of [[-1.8, -1.8], [1.8, -1.8], [1.8, 1.8], [-1.8, 1.8]]) far.bar([u, -.5, v], [u, 5.2, v], .1, .1, 5, trim);
  far.box(0, deck - .14, 0, 3.8, .14, 3.8, body, { bottom: true });
  lathe(far, [[2.9, 4.9], [0, 6.1]], 4, body);
  lathe(far, [[0, 6.05], [2.85, 4.85]], 4, tint(body, .6));
  yield;
  // the bucket over the front, empty while the pool is closed
  lathe(far, [[0, 5.9], [.45, 5.9], [.75, 7.1], [.68, 7.1], [.4, 6.1], [0, 6.1]], 10, i => (i > 2 ? tint(YELLOW, .7) : YELLOW), { z: 2.3 });
  for (const e of [-1, 1]) far.bar([e * 1.7, 5.1, 1.8], [e * .8, 6.7, 2.3], .06, .06, 4, STEEL);
  for (const e of [-1, 1]) {
    const c = pick(PAINT, look + 2 + e)[0];
    const S = [[1.9, deck, 0], [2.7, 1.3, .25], [3.3, .55, .45], [3.7, .25, .5]].map(([u, y, v]) => [u * e, y, v]);
    for (let i = 1; i < S.length; i++) {
      strip(far, S[i - 1], S[i], .32, [0, 0, 1], c);
      for (const s of [-.32, .32]) strip(near, [S[i - 1][0], S[i - 1][1] + .12, S[i - 1][2] + s], [S[i][0], S[i][1] + .12, S[i][2] + s], .12, [0, 1, 0], tint(c, .85));
    }
    yield;
  }
  handrail(near, [[-1.8, deck, -1.8], [1.8, deck, -1.8]], YELLOW, { high: .9 });
  handrail(near, [[-1.8, deck, 1.8], [1.8, deck, 1.8]], YELLOW, { high: .9 });
  for (let i = 0; i < 6; i++) near.box(0, deck * i / 6, -2 - (5 - i) * .24, 1, .08, .26, STEEL, { bottom: true });
  for (const e of [-1, 1]) near.bar([e * 1.8, 1.2, -1.8], [e * 1.8, 1.2, 1.8], .05, .05, 5, WHITE);
  near.box(0, -.3, 0, .5, 1.6, .5, CONCRETE);
  blockRect(f, out, 0, 0, 3.8, 3.8, high + 1.6);
}
