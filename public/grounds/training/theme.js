// Driving schools and dog parks outside Seoul, a site module of public/countryside (see public/nature/index.js).
//   MEASURED: where they are and their outlines (OpenStreetMap through Overture, ODbL). READ from the rules: the sizes of the test course (format.js) and of the
//   agility obstacles (dogs.js). ESTIMATED: how the course lies in its outline, what stands in a dog park and where, colours.
//   Which and where: public/data/grounds/training_*.bin, scripts/bake-grounds-training.mjs.
//   course.js the road and its paint    beside.js signals, signs, cars, booth    dogs.js the dog park
//   Every piece is a site of its own, so that the nearest ones are drawn first. The cars that stand on the road of a course
//   drive in the hours of lessons, and its signals change: public/grounds/motion/machines/{lesson,signals}.js.
import { frame } from '../../countryside/hill/frame.js';
import { stand } from '../../countryside/works/ground.js';
import { TIMB, frame as place, seat } from '../../nature/play-parks.js';
import { FENCES } from '../barriers/fences.js';
import { solid } from '../barriers/lay.js';
import { onSlope } from '../pits/machines.js';
import { pergola } from '../playgrounds/shapes.js';
import { give, moves, versionOf } from '../motion/claims.js';
import { booth, car, sign, signal } from './beside.js';
import { arm, bar, bay, bend, core, hill, road, yard } from './course.js';
import { aframe, board, jump, lock, post, seesaw, tunnel, tyre, walk, weave } from './dogs.js';
import { store as real } from './real.js';

export const id = 'training';
export const R = 180;
export const FINE = 35;

export const load = () => real;
export const away = store => {
  store.clear();
  return [];
};
const MOVES = new Set(['car', 'signal']);
export const sites = (store, x, z, r) => {
  const all = store.near(x, z, r);
  for (const s of all) if (MOVES.has(s.kind)) s.version = versionOf(s);
  return all;
};

const LAID = { road, bend, core, arm, bar, hill, bay, yard };
const STOOD = { sign, booth, lock, aframe, walk, seesaw, jump, weave, tyre, board, post };
// lines of the barriers: their name there and their height. Fences of dog parks are ESTIMATED as 1.5 m, the beam has its middle 60 cm up or more (별표 23)
const LINES = { fence: ['mesh', 1.5], rail: ['rail', .78] };

export function* build(site, env, out) {
  const { kind } = site;
  const f = frame(site, env);
  if (LINES[kind]) {
    const [name, high] = LINES[kind];
    const line = { ...site, name, high, wide: .1, points: [-1, 1].map(e => f.world(e * site.long / 2, 0)) };
    yield* FENCES[name](line, env, out);
    solid(line, env, out);
    return;
  }
  if (LAID[kind]) {
    yield* LAID[kind](site, f, out); // not asked whether it is free: the cars on it may stand there already
    return;
  }
  if (kind === 'bench' || kind === 'shade') {
    site.absent = !f.free(0, 0, .5); // nobody sits on what does not stand there
    if (site.absent) return;
    const K = place({ f: out.far, n: out.near, x: site.x, z: site.z, yaw: site.yaw, ground: env.H, solid: (...a) => out.solid(...a) }, 0, 0, 0);
    const wood = TIMB[site.look % TIMB.length];
    if (kind === 'bench') seat(K, 0, 0, 0, wood);
    else pergola(K, wood);
    return;
  }
  if (kind === 'car' && moves(site)) return;
  const h = yield* stand(site, env, out);
  if (!h) return;
  h.look = site.look;
  if (kind === 'car') yield* onSlope(h, env, 1.5, 3, () => car(h));
  else if (kind === 'tunnel') yield* tunnel(h, site.long);
  else if (kind === 'signal') yield* signal(h, moves(site) ? () => give(site, out, { x: site.x, y: h.y, z: site.z, yaw: site.yaw }) : null);
  else yield* STOOD[kind](h);
}
