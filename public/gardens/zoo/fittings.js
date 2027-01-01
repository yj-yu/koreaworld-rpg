// What stands in an enclosure: the house for the night, a pool, trunks and a platform to climb on, a rack of hay. ESTIMATED: all forms and sizes.
import { hash, tint } from '../../nature/kit.js';
import { DARKWOOD, PLANK, STONE } from '../../retreats/wood.js';

const { cos, max, min, PI, sin } = Math;
const TURN = PI * 2;
const RENDER = [.72, .68, .6];
const BARK = [.45, .36, .28];
const HAY = [.74, .64, .38];

/** Lowest and highest ground under a rectangle */
function under(h, u, v, w, d) {
  const g = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([a, b]) => h.ground(u + a * w / 2, v + b * d / 2));
  return [min(...g), max(...g)];
}

/** A house of plastered blocks: the door for the animals looks to the front, a flat roof hangs over it for shade and rain */
export function house(h, { u, v, w, d }, high) {
  const [low, top] = under(h, u, v, w, d);
  h.far.box(u, low - .3, v, w, top - low + high + .3, d, RENDER);
  h.far.box(u, top + high, v + .7, w + .5, .2, d + 1.8, [.4, .42, .42], { bottom: true });
  for (const e of [-1, 1]) h.far.box(u + e * w * .44, h.ground(u + e * w * .44, v + d / 2 + 1.4) - .2, v + d / 2 + 1.4, .14, top - h.ground(u + e * w * .44, v + d / 2 + 1.4) + high + .2, .14, DARKWOOD);
  const door = min(high * .8, 4.4);
  h.far.quad([u - .9, top, v + d / 2 + .02], [u + .9, top, v + d / 2 + .02], [u + .9, top + door, v + d / 2 + .02], [u - .9, top + door, v + d / 2 + .02], [.1, .09, .08]);
  for (const e of [-1, 1]) h.near.box(u + e * 1, top, v + d / 2 + .05, .16, door + .1, .1, DARKWOOD);
  h.near.box(u, top + door, v + d / 2 + .05, 2.2, .16, .1, DARKWOOD, { bottom: true });
  for (let i = 0; i < 3; i++) h.solid(u - w / 3 + i * w / 3, v, d / 2, top + high);
}

/** A basin with a coping of stones above the ground, the water a hand below its edge */
export function pool(h, { u, v, r }, ice) {
  const [, top] = under(h, u, v, r * 1.4, r * 1.4);
  const n = 12;
  const rim = (i, k, y) => { const a = i / n * TURN; const w = r * k * (1 + .12 * sin(a * 2 + h.seed % 6) + .06 * sin(a * 3)); return [u + sin(a) * w * 1.05, y, v + cos(a) * w * .9]; };
  const [edge, level] = [top + .34, top + .2];
  h.far.mark(1).skin(ice ? null : 'water');
  for (let i = 0; i < n; i++) h.far.tri([u, level, v], rim(i, .82, level), rim(i + 1, .82, level), [.74, .8, .83]);
  h.far.skin().mark();
  for (let i = 0; i < n; i++) {
    const c = tint(STONE, .85 + .3 * hash(h.seed, i, 97));
    const foot = k => { const [a, , b] = rim(k, 1, 0); return h.ground(a, b) - .15; };
    h.far.quad(rim(i, .8, edge), rim(i + 1, .8, edge), rim(i + 1, .8, level - .05), rim(i, .8, level - .05), tint(c, .7)); // inside, wet
    h.far.quad(rim(i, 1, edge - .05), rim(i + 1, 1, edge - .05), rim(i + 1, .8, edge), rim(i, .8, edge), tint(c, 1.1));
    h.far.quad(rim(i, 1, foot(i)), rim(i + 1, 1, foot(i + 1)), rim(i + 1, 1, edge - .05), rim(i, 1, edge - .05), c);
    if (i % 3 === 0) { const [a, , b] = rim(i + .5, 1.08, 0); h.near.rock(a, h.ground(a, b), b, .4, .32, .34, tint(c, .95), { seed: i + h.seed % 97, rough: .3, sunk: .3, sides: 6, rows: 1 }); }
  }
  h.solid(u, v, r * .8, edge);
}

export function logs(h, { u, v }) {
  const g = (a, b) => h.ground(u + a, v + b);
  h.far.bar([u - 1.5, g(-1.5, .9) + .22, v + .9], [u + 1.3, g(1.3, 1.1) + .3, v + 1.1], .24, .2, 6, BARK, 2);
  h.far.bar([u - 1.3, g(-1.3, -1) + .1, v - 1], [u + .5, g(.5, 0) + 1.25, v], .16, .13, 6, tint(BARK, 1.1), 2);
  const top = max(g(-.4, -.9), g(1.4, .3), g(1.4, -.9)) + 1.1;
  h.far.box(u + .5, top, v - .3, 2, .12, 1.4, PLANK, { bottom: true });
  for (const [a, b] of [[-.4, -.9], [1.4, -.9], [1.4, .3], [-.4, .3]]) h.far.box(u + a, g(a, b) - .2, v + b, .16, top - g(a, b) + .2, .16, DARKWOOD);
  h.far.rock(u - .9, g(-.9, .1), v + .1, .5, .4, .45, STONE, { seed: h.seed % 97, sides: 6, rows: 2 });
}

export function hayRack(h, { u, v }) {
  const g = h.ground(u, v);
  for (const e of [-1, 1]) h.far.box(u + e * .85, g - .2, v, .1, 1.5, .1, DARKWOOD);
  h.far.bar([u - .85, g + .8, v], [u + .85, g + .8, v], .32, .32, 6, HAY, 2);
  h.near.box(u, g + 1.28, v, 2.1, .06, .9, [.4, .42, .42], { bottom: true });
  h.near.rock(u + .2, g, v + .7, .5, .12, .35, tint(HAY, .92), { sides: 6, rows: 1, sunk: .3 });
}
