// The plants of the sand above the reach of the waves, the rope that keeps walkers off them and the board walk of Sinduri.
// Sources: the dune of Sinduri, natural monument no. 431, 3.4 km long and 0.5 to 1.3 km wide, is crossed on wooden decks past beach vitex and rugosa roses;
//   its shortest round is 1.2 km (https://www.segye.com/newsView/20260824509097).
// ESTIMATED: where on the beach the plants stand, how densely, their sizes by season, the way of the walk (the map has none) and its width of 1.5 m.
import { hash, mix, tint } from '../../nature/kit.js';
import { GREY_WOOD, WOOD } from './colours.js';

const { PI, cos, sin, max, min } = Math;
const STRAW = [.7, .61, .4];

/** Green of the year: 0 in winter, 1 from June to September. md: month * 100 + day */
export function green(md) {
  const m = Math.floor(md / 100) + (md % 100) / 31;
  return max(0, min(1, min((m - 4) / 1.6, (11.2 - m) / 1.4)));
}

/** Tufts of sand sedge on a patch: broad stiff leaves in a rosette, a thick ear from May to July */
export function sedge(h, { seed, md, n = 9, wide = 5 }) {
  const { near, far } = h;
  const fresh = green(md);
  const col = mix(STRAW, [.42, .55, .2], fresh);
  for (let i = 0; i < n; i++) {
    const [x, z] = [(hash(seed, i, 1) - .5) * wide, (hash(seed, i, 2) - .5) * wide * .6];
    const y = h.ground(x, z) - .02;
    const high = (.13 + .12 * hash(seed, i, 3)) * (.6 + .4 * fresh);
    for (let k = 0; k < 5; k++) {
      const a = (k + hash(seed, i, 4)) / 5 * 2 * PI;
      (k < 2 ? far : near).blade(x + cos(a) * .03, y, z + sin(a) * .03, high * (.7 + .3 * hash(seed, i * 5 + k, 6)), .045, a, .2, tint(col, .85 + .3 * hash(seed, i * 5 + k, 5)));
    }
    if (md > 500 && md < 720 && hash(seed, i, 7) < .6) near.bar([x, y, z], [x, y + .16, z], .012, .028, 4, mix([.62, .66, .3], [.6, .47, .22], max(0, (md - 610) / 110)), 1);
  }
}

/** Beach vitex: a low mat of round grey green leaves with blue flowers from July to September, bare twigs in winter */
export function vitex(h, { seed, md }) {
  const { near, far } = h;
  const fresh = green(md);
  const col = mix([.42, .35, .26], [.44, .55, .42], fresh);
  for (let i = 0; i < 6; i++) {
    const [x, z] = [(hash(seed, i, 1) - .5) * 3.6, (hash(seed, i, 2) - .5) * 2];
    const r = .5 + .6 * hash(seed, i, 3);
    far.rock(x, h.ground(x, z) - .04, z, r, .1 + .16 * fresh, r * .8, tint(col, .85 + .3 * hash(seed, i, 4)), { seed: seed + i, rough: .45, sides: 7, rows: 2, sunk: .35 });
    if (md > 700 && md < 930) for (let k = 0; k < 3; k++) near.rock(x + (hash(seed, i, k, 5) - .5) * r, h.ground(x, z) + .2, z + (hash(seed, k, i, 6) - .5) * r, .05, .07, .05, [.45, .42, .8], { sides: 4, rows: 1, rough: 0 });
  }
}

/** Posts with one rope along the edge of the plants. long: metres */
export function ropeFence(h, long = 38) {
  const n = Math.round(long / 4.75);
  const at = i => {
    const x = -long / 2 + i * long / n;
    return [x, h.ground(x, 0), 0];
  };
  for (let i = 0; i <= n; i++) {
    const [x, y] = at(i);
    h.far.bar([x, y - .3, 0], [x, y + .75, 0], .045, .045, 5, GREY_WOOD, 1);
    if (i === n) break;
    const [u, v] = at(i + 1);
    h.near.bar([x, y + .66, 0], [(x + u) / 2, (y + v) / 2 + .5, 0], .012, .012, 3, WOOD).bar([(x + u) / 2, (y + v) / 2 + .5, 0], [u, v + .66, 0], .012, .012, 3, WOOD);
  }
}

/** A stretch of the walk on posts, with a rope on both sides. It keeps .35 m over the highest ground under each length of 2.5 m */
export function boardWalk(h, long = 40) {
  const { far, near } = h;
  const step = 2.5;
  const n = Math.round(long / step);
  const line = [];
  for (let i = 0; i <= n; i++) {
    const t = -long / 2 + i * step;
    line.push([t, max(...[-1.2, 0, 1.2].map(d => max(h.ground(t + d, -.7), h.ground(t + d, .7)))) + .35]);
  }
  for (let i = 0; i < n; i++) {
    const [[a, p], [c, q]] = [line[i], line[i + 1]];
    const col = tint(WOOD, .92 + .12 * hash(i, 3));
    far.quad([a, p, .75], [c, q, .75], [c, q, -.75], [a, p, -.75], col);
    for (const z of [.75, -.75]) {
      const L = [[a, p - .14, z], [c, q - .14, z], [c, q, z], [a, p, z]];
      far.quad(...(z > 0 ? L : [L[1], L[0], L[3], L[2]]), tint(WOOD, .7));
      const foot = h.ground(a, z) - .3;
      near.bar([a, foot, z], [a, p + .8, z], .04, .04, 4, GREY_WOOD, 1).bar([a, p + .72, z], [c, q + .72, z], .014, .014, 3, WOOD);
    }
    for (let k = 1; k < 5; k++) {
      const [t, y] = [a + step * k / 5, p + (q - p) * k / 5 + .006];
      near.quad([t - .012, y, .74], [t + .012, y, .74], [t + .012, y, -.74], [t - .012, y, -.74], tint(WOOD, .5));
    }
  }
  h.path(0, 0, 0, line, .7, 0);
}
