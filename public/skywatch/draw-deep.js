// Star clusters, nebulae and stars in the eyepiece, as the eye sees them: grey, since faint light has no colour. How many stars and how much glow come through follows
//   the aperture and the sky of the night. Real: size, brightness, tilt of the Andromeda galaxy (OpenNGC), stars of the sky catalogue in the field. ESTIMATED: the
//   single stars of the clusters are scattered at random, the shapes of the glows are drawn by eye.
import { RAD } from './almanac.js';
import { surface } from './catalog.js';
import { cloud, seeded } from './field.js';
import { paintLesson } from './star-lessons.js';
import { starColor } from '../lib/star-sky.js';

const { sin, cos, exp, sqrt, PI, max, min, hypot, atan2 } = Math;
const GREY = [.86, 1, .95];
const power = (mag, limit) => .16 * 10 ** (.4 * min(5.5, max(0, limit - mag)) * .8);
const lean = (e, k, angle) => [e * sin(angle * RAD) + k * cos(angle * RAD), e * cos(angle * RAD) - k * sin(angle * RAD)]; // along, across

/** Faint stars that belong to nothing: more of them through a larger mirror */
function dust(F, id, limit) {
  const random = seeded(id + ' field');
  const n = min(140, (F.minutes / 30) ** 2 * 10 ** (.32 * (limit - 9)));
  for (let i = 0; i < n; i++) F.star((random() - .5) * F.minutes * 60, (random() - .5) * F.minutes * 60, power(limit - 2.4 * random() ** 2.2, limit));
}
function openCluster(F, o, limit, real) {
  const random = seeded(o.id);
  const n = 40 + 60 * random();
  for (let i = 0; i < n; i++) {
    const r = o.long * 30 * sqrt(-Math.log(1 - random() * .98)) * .52;
    const a = random() * 2 * PI;
    const mag = o.mag + (real.length ? 5 : 3) + 6 * random() ** .6;
    if (mag < limit) F.star(r * cos(a), r * sin(a), power(mag, limit), random() < .1 ? [1, .85, .65] : [.88, .94, 1]);
  }
}
function* globular(F, o, limit) {
  const random = seeded(o.id);
  const core = o.long * 60 * .075;
  const edge = o.long * 30;
  const haze = .5 * 10 ** (-.4 * (surface(o) - 20.5));
  yield* F.sweep(edge, (e, k, x, y) => {
    const r = hypot(e, k);
    const v = haze / (1 + (r / core) ** 2) ** 1.15 * max(0, 1 - (r / edge) ** 2);
    F.add(x, y, v * GREY[0], v * GREY[1], v * GREY[2]);
  });
  for (let i = 0; i < 1500; i++) {
    if (i % 200 === 0) yield;
    const q = random();
    const r = core * sqrt(q / (1.045 - q));
    const a = random() * 2 * PI;
    const mag = o.mag + 6.6 + 4.5 * random() ** .45;
    if (mag < limit) F.star(r * cos(a), r * sin(a), power(mag, limit) * .8, [1, .96, .88], .62);
  }
}
/** Shapes of the glows: light at a place, given in half lengths of the object */
const SHAPES = {
  galaxy: (e, k) => {
    const [along, across] = lean(e, k, 35);
    const r = hypot(along, across / .32);
    const lane = 1 - .5 * exp(-(((across + .13) / .03) ** 2)) * min(1, r * 3);
    return (exp(-r * 7.5) * 1.7 + 2.6 * exp(-((r / .035) ** 1.2))) * lane;
  },
  nebula: (e, k) => {
    const r = hypot(e, k);
    const a = atan2(e, k);
    const wing = .45 + .75 * cloud(e * 9 + 5, k * 9) + .5 * cos(a * 2 - .5) * min(1, r * 4);
    const bay = 1 - .55 * exp(-((hypot(e - .05, k - .075) / .055) ** 2)); // the dark bay beside the bright middle
    return max(0, 2.4 * exp(-r * 8) + .5 * exp(-r * 3.2)) * wing * bay;
  },
  ring: (e, k) => { const [along, across] = lean(e, k, 60); const r = hypot(along, across / .75); return .25 * exp(-((r / .5) ** 2)) + 1.1 * exp(-(((r - .66) / .2) ** 2)); },
  dumbbell: (e, k) => { const [along, across] = lean(e, k, 30); const r = hypot(along, across); return exp(-((r / .75) ** 4)) * (.3 + .9 * exp(-((across / (.16 + .7 * along * along)) ** 2))); },
};
function* glow(F, o, dim) {
  const half = o.long * 30;
  const k = .11 * 10 ** (-.14 * (surface(o) + dim - 21.5)); // the eye levels bright and faint
  const shape = SHAPES[o.kind];
  yield* F.sweep(half * 1.15, (e, n, x, y) => {
    const v = k * shape(e / half, n / half) * max(0, 1.3 - 1.3 * (hypot(e, n) / half / 1.15) ** 4);
    if (v > .0004) F.add(x, y, v * GREY[0], v * GREY[1], v * GREY[2]);
  });
  // the four suns that light the Orion nebula
  if (o.id === 'M42') for (const [e, n, p] of [[0, 0, 2.6], [-8, 9, 1.5], [9, 11, 1.4], [5, 19, 1.2]]) F.star(e, n, p, [.9, .95, 1]);
}
function brilliant(F, colour, spikes) {
  F.star(0, 0, 9, colour, 2.1);
  const reach = F.n * .11;
  for (let i = -reach; i <= reach && spikes; i++) {
    const v = .55 * (1 - Math.abs(i) / reach) ** 2.4;
    for (const [x, y] of [[i, i], [i, -i]]) F.add(Math.round(F.n / 2 + x * .7), Math.round(F.n / 2 + y * .7), v * colour[0], v * colour[1], v * colour[2]);
  }
}

/** o: a target of programme.js, view: { limit: faintest star, dim: loss in the air, spikes }, stars: rows of data/stars-bsc5.json that lie in the field */
export function* drawDeep(F, o, view, stars) {
  const { limit } = view;
  if (o.kind === 'field') return paintLesson(F, o, stars, starColor);
  dust(F, o.id, limit);
  if (o.kind === 'star') return brilliant(F, starColor((stars[0]?.k ?? 70) * 100), view.spikes);
  for (const s of stars) F.star(s.e, s.n, min(7, power(s.mag, limit)), starColor(s.k * 100), 1.5);
  if (o.kind === 'open') return openCluster(F, o, limit, stars);
  if (o.kind === 'globular') return yield* globular(F, o, limit);
  if (o.kind !== 'double') return yield* glow(F, o, view.dim);
  const { mags, gap, angle, hues } = o.pair;
  hues.forEach((h, i) => F.star(i * gap * sin(angle * RAD), i * gap * cos(angle * RAD), 9 * 10 ** (-.4 * (mags[i] - mags[0]) * .7), [1, 3, 5].map(j => (parseInt(h.slice(j, j + 2), 16) / 255) ** 2.2), 1.6));
}
