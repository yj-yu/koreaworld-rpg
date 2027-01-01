// A low weir of concrete across a river or the outlet of a pond (보): a sill over the whole width, an apron below it, a wall at each bank. The water of the game has the
//   level of the ground there, so the sill stands a little above the water upstream and nothing falls at it but a line of foam.
//   MEASURED: line or outline. ESTIMATED: sill 35 cm above the water and 1 to 2 m wide, apron, walls.
import { hash, mix, tint } from '../../nature/kit.js';
import { sheet } from '../../countryside/hill/frame.js';
import { CONCRETE, FOAM, WET, poured } from './colours.js';
import { groundOf } from './fit.js';
import { partFrame } from './line.js';
import { walkable } from './solid.js';

const WATER = 3;
const OVER = .35;

/** The sill of a weir over its whole length: { env, dam, top, wet(i), ground(i, d) }. Water upstream, and what is dry stays without a sill */
export function weirOf(dam, env) {
  if (dam.fit?.env === env) return dam.fit;
  const { line } = dam;
  const ground = groundOf(dam, env);
  const wet = Array.from({ length: line.last + 1 }, (_, i) => [0, -5, 5].some(d => env.cover(...line.at(i, d)) === WATER));
  const levels = wet.flatMap((w, i) => (w ? [Math.max(ground(i, -6), ground(i, 0))] : [])).sort((a, b) => a - b);
  const top = levels.length ? levels[levels.length >> 1] + OVER : -Infinity;
  return dam.fit = { env, dam, top, ground, wet: i => wet[i] };
}

export function* weir(part, env, out) {
  const { dam, from, to } = part;
  const fit = weirOf(dam, env);
  if (fit.top === -Infinity) return;
  const f = partFrame(part, env);
  const { far, near } = out;
  const half = dam.crest / 2;
  const section = i => {
    const apron = Math.max(half + 1.5, Math.min(dam.valley[i], half + 9));
    const low = d => Math.min(fit.top - .3, fit.ground(i, d) + .1);
    const upstream = Math.min(fit.top - .3, fit.ground(i, -half - .4) - .3);
    return [[-half - .4, upstream], [-half, fit.top], [half, fit.top], [half + 1.2, low(half + 1.2)], [apron, low(apron)], [apron + .1, fit.ground(i, apron) - .4]];
  };
  f.zero(far);
  f.zero(near);
  for (let i = from; i < to; i++) {
    const dry = [i, i + 1].map(k => !fit.wet(k) && fit.ground(k, 0) > fit.top - .15);
    if (dry[0] && dry[1]) continue;
    const [a, b] = [section(i), section(i + 1)];
    const at = (k, [d, y]) => {
      const [u, v] = f.uv(k, d);
      return [u, y, v];
    };
    const tone = poured(dam.look, i, 0);
    const cells = a.map((p, k) => [at(i, p), at(i + 1, b[k])]);
    sheet(far, cells, row => [WET, tint(tone, .92), mix(tone, WET, .6), mix(CONCRETE, WET, .85), WET][row], { flat: true });
    walkable(fit, out, i, a, b);
    // ragged tongues of white water over the edge
    for (let k = 0; k < 14; k++) {
      const s = i + (k + hash(i, k, 3)) / 14;
      const t = s - i;
      const y = d => {
        const [q, r] = [a, b].map(rows => rows.findIndex((p, j) => j > 0 && p[0] >= d));
        const lerp = (rows, j) => rows[j - 1][1] + (rows[j][1] - rows[j - 1][1]) * (d - rows[j - 1][0]) / (rows[j][0] - rows[j - 1][0] || 1);
        return lerp(a, q) * (1 - t) + lerp(b, r) * t + .05;
      };
      const [d0, d1] = [half * .6, half + 1.2 + hash(i, k, 4) * .25];
      const w = .02 + .03 * hash(i, k, 5);
      const point = (q, d) => {
        const [u, v] = f.uv(Math.min(i + 1, Math.max(i, q)), d);
        return [u, y(d), v];
      };
      near.tri(point(s - w, d0), point(s, d1), point(s + w, d0), tint(FOAM, .85 + .15 * hash(i, k, 6)));
    }
    // the wall at a bank
    dry.forEach((is, e) => {
      if (!is) return;
      const [u, v] = f.uv(i + (e ? .85 : .15), 0);
      const y = fit.top + .9;
      far.box(u, fit.top - 1, v, .5, y - fit.top + 1, 2 * half + 6, tint(tone, 1.05));
    });
    yield;
  }
}
