// The slides of a water park: open channels and closed tubes of glass fibre from the platform of a tower down to a pool, on posts, and the tower with its stair.
//   ESTIMATED throughout: number, ways and colours. Slope and bends as the bake lays them: at most 1 in 5 on the way, a level end of 5 m (EN 1069-1 asks for a run-out).
import { hash, tint } from '../../../nature/kit.js';
import { handrail, lathe } from '../../masts/round.js';
import { blockRect, level } from '../../stand.js';
import { CONCRETE, PAINT, STEEL, WHITE, YELLOW, pick } from '../paint.js';
import { at, framesOf, ringAt, sweep } from '../sweep.js';

export const BORE = .62; // half the width of a channel or tube
const COLOURS = [[.75, .62, .24], [.27, .5, .62], [.68, .32, .26], [.3, .56, .45], [.72, .72, .68]];
const POST = 3;          // points of the way from post to post

/** Frames along the middle of a slide, from its tower down to the pool, counted from the middle of its site at height 0 */
export function slideFrames(site, env) {
  const { points: P } = site;
  const [a, b] = [P[0], P.at(-1)].map(p => env.H(p.x, p.z));
  const line = P.map((p, i) => {
    const [q, r] = [P[Math.max(0, i - 1)], P[Math.min(P.length - 1, i + 1)]];
    return { p: [p.x - site.x, a + (b - a) * p.down + p.y, p.z - site.z], face: Math.atan2(r.x - q.x, -(r.z - q.z)) };
  });
  // both ends are drawn too
  const more = [line[0], line.at(-1)].map((e, i) => {
    const n = i ? line.at(-2) : line[1];
    return { ...e, p: e.p.map((v, k) => 2 * v - n.p[k]) };
  });
  return framesOf([more[0], ...line, more[1]]);
}

export function* slide(site, env, out) {
  const { far, near } = out;
  const { look, open } = site;
  const F = slideFrames(site, env);
  for (const S of [far, near]) S.at(site.x, 0, site.z, 0);
  const colour = COLOURS[look % COLOURS.length];
  if (open) {
    const half = Array.from({ length: 5 }, (_, i) => [-BORE * Math.cos(i * Math.PI / 4), -BORE * Math.sin(i * Math.PI / 4)]);
    sweep(far, F, half, colour, { both: true, smooth: true });
    if (site.state === 'open') sweep(near, F, [[-.25, -BORE + .06], [.25, -BORE + .06]], [.55, .72, .76]);
  } else sweep(far, F, ringAt(0, 0, BORE, 7), colour, { closed: true, smooth: true });
  yield;
  for (let i = 1; i < F.length - 1; i++) {
    const f = F[i];
    const [x, y, z] = at(f, 0, -BORE);
    const ground = env.H(x + site.x, z + site.z);
    if (i % POST === 1 && y - ground > .7) {
      far.bar([x, ground - .3, z], [x, y - .1, z], .12, .1, 5, STEEL);
      near.box(x, ground - .4, z, .6, .5, .6, CONCRETE);
      out.solid(x + site.x, z + site.z, .2, y);
    }
    const [c, d] = [-.05, .05].map(w => ({ ...f, p: at(f, 0, 0, w) }));
    sweep(near, [c, d], open ? [[-BORE - .06, .03], [-BORE * .75, -BORE * .75], [0, -BORE - .06], [BORE * .75, -BORE * .75], [BORE + .06, .03]] : ringAt(0, 0, BORE + .05, 7), tint(colour, .82), open ? { both: true } : { closed: true });
    if (i % 5 === 4) yield;
  }
}

/** Where the slides start: a deck on four posts under a small roof, its stair in flights behind (-v) */
export function* tower(site, f, out) {
  const { high, look } = site;
  const [body, trim] = pick(PAINT, look);
  const { far, near, drop, high: ground } = level(f, out, 2.2, 4);
  const deck = high;
  for (const [u, v] of [[-1.8, 3.8], [1.8, 3.8], [1.8, .2], [-1.8, .2], [-1.8, -3.9], [1.8, -3.9]]) {
    far.bar([u, -drop, v], [u, v > 0 ? deck + 2.6 : deck, v], .14, .14, 5, WHITE);
    near.box(u, -drop, v, .7, drop + .15, .7, CONCRETE);
  }
  far.box(0, deck - .15, 2, 4.2, .15, 4.2, tint(STEEL, .95), { bottom: true });
  lathe(far, [[2.9, deck + 2.5], [.2, deck + 3.6], [0, deck + 3.6]], 4, i => (i ? trim : body), { z: 2 });
  lathe(far, [[.2, deck + 3.55], [2.85, deck + 2.45]], 4, tint(body, .6), { z: 2 });
  yield;
  // flights from side to side
  const flights = Math.max(2, Math.round(deck / 1.7));
  const rise = deck / flights;
  for (let i = 0; i < flights; i++) {
    const e = i % 2 ? -1 : 1;
    const [y0, y1] = [rise * i, rise * (i + 1)];
    const v = i % 2 ? -1.1 : -2.9;
    const P = [[-1.5 * e, y0, v - .55], [1.5 * e, y1, v - .55], [1.5 * e, y1, v + .55], [-1.5 * e, y0, v + .55]];
    far.quad(...P, tint(STEEL, .85));
    far.quad(...[...P].reverse(), tint(STEEL, .7));
    near.box(1.75 * e, y1 - .08, -2, .7, .08, 3, STEEL, { bottom: true });
    handrail(near, [[-1.5 * e, y0, v - .55], [1.5 * e, y1, v - .55]], YELLOW, { high: 1 });
    if (i % 3 === 2) yield;
  }
  handrail(near, [[-2.05, deck, 0], [-2.05, deck, 4.05], [2.05, deck, 4.05], [2.05, deck, 0]], YELLOW);
  for (let i = 0; i < 3; i++) near.box(-1.4, deck + .01 + i * .24, 1 + .1 * hash(i, look, 4), .95, .22, .95, pick(COLOURS, look + i)); // tubes on a pile
  blockRect(f, out, 0, 0, 3.9, 8, ground + 2.4);
}
