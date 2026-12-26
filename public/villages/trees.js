// The protected old trees of the country at their real places (public/data/villages/heritage.json): a module of public/nature.
// Wood, props, fence, board and ropes join the shared nature mesh, the crowns are drawn trees of the streamer (addTrees), so a tree costs no draw call.
// Place, height, girth, age and rites come from the Korea Heritage Service. The build of the limbs, where the fence runs and which way the board looks
// are ESTIMATED. A place that is not free on the map is moved by up to 12 m.
import { gameNow } from '../lib/game-day.js';
import { hash } from '../nature/kit.js';
import { daysSince } from './lunar.js';
import { SPECIES, inBloom } from './species.js';
import { formOf, matrices } from './tree-form.js';
import * as shapes from './tree-shapes.js';

const { cos, sin, max, min, PI } = Math;
const ROPE_DAYS = 30; // how long the rope of a rite stays up: ESTIMATED, it is left until it falls
const PLANTED = 900; // metres from which the crown is given back
const planted = new Map(); // number -> { x, z, form, free }

const dayOfYear = t => {
  const d = new Date(t + 9 * 36e5);
  return (d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1;
};

/** What the season and the village have done to a tree on the day of t: '' or letters b blossom, r rope, o offerings, t rope of the tug of war */
export function dressOf(tree, t) {
  let s = inBloom(tree.sp, dayOfYear(t), tree.lat) ? 'b' : '';
  const since = tree.rite ? daysSince(tree.rite, t, ROPE_DAYS) : null;
  if (since !== null || tree.has.includes('rope')) s += 'r';
  if (since === 0) s += 'o';
  if (since !== null && since >= 0 && tree.has.includes('tug')) s += 't';
  return s;
}

/** Lines of the notice board. Numbers the heritage service does not give are left out */
export function boardLines(tree) {
  return [
    tree.name,
    '천연기념물',
    `수종  ${SPECIES[tree.sp].ko}`,
    tree.age && `수령  약 ${tree.age}년`,
    [tree.h && `높이 ${tree.h}m`, tree.girth && `둘레 ${tree.girth}m`].filter(Boolean).join('  '),
  ].filter(Boolean);
}

export function* spotNear(env, x, z, r, reach) {
  if (env.free(x, z, r)) return [x, z];
  for (let q = 1.5; q <= reach; q += 1.5) {
    for (let i = 0; i < 12; i++) {
      const u = x + cos(i * PI / 6) * q;
      const v = z + sin(i * PI / 6) * q;
      if (env.free(u, v, r)) return [u, v];
    }
    yield;
  }
  return [x, z];
}

/** Gives back the crowns of the trees the player has left behind */
export function clearFar(x, z, most = PLANTED) {
  for (const [no, p] of planted) {
    if (Math.hypot(p.x - x, p.z - z) < most) continue;
    p.free();
    planted.delete(no);
  }
}

export function* build(site, env, out) {
  const { tree, dress } = site;
  const form = formOf(tree);
  const [x, z] = yield* spotNear(env, site.x, site.z, min(1.6, form.r), 12);
  const y = env.H(x, z);
  site.at = [x, z];
  shapes.wood(out.far, tree, form, x, y, z);
  yield;
  if (form.tufts.length) shapes.cushions(out.far, out.near, tree, form, x, y, z);
  if (dress.includes('b')) shapes.blossom(out.far, tree, form, x, y, z);
  shapes.props(out.far, out, env, tree, form, x, y, z);
  out.solid(x, z, form.r * .95, y + 6);
  yield;
  const reach = max(form.r + 2.4, min(8, (form.reach[0] + form.reach[1]) * .3));
  shapes.ground(out.near, env, tree, form, x, y, z, reach);
  yield;
  // the board stands where there is room for a reader, nearest to a lane
  let gate = 0;
  let best = Infinity;
  for (let i = 0; i < 12; i++) {
    const a = hash(tree.no, 7) * 6 + i * PI / 6;
    const u = x + cos(a) * (reach + .9);
    const v = z + sin(a) * (reach + .9);
    if (env.free(u, v, .8)) {
      const d = env.road(u, v, 30)?.d ?? 30 + i * .01;
      if (d < best) {
        best = d;
        gate = a;
      }
    }
    yield;
  }
  if (!tree.has.includes('open')) yield* shapes.fence(out.near, out, env, tree, x, z, reach, gate);
  if (best < Infinity) {
    site.board = [x + cos(gate) * (reach + .9), z + sin(gate) * (reach + .9)];
    shapes.board(out.near, out, env, ...site.board, gate, boardLines(tree));
  }
  const hip = min(1.3, form.top * .75);
  // round all the stems that rise from the foot
  const round = max(form.r * 1.08, ...form.stems.filter(s => !s.y).map(s => Math.hypot(s.x + s.lx * hip, s.z + s.lz * hip) + form.r * .36));
  if (dress.includes('t')) shapes.tugRope(out.near, x, y + .4, z, round, tree.no);
  if (dress.includes('r')) shapes.goldenRope(out.near, x, y + hip, z, round, tree.no);
  if (dress.includes('o')) {
    const q = round + 1;
    const u = x + cos(gate) * q;
    const v = z + sin(gate) * q;
    shapes.offerings(out.near, u, env.H(u, v), v, PI / 2 - gate);
  }
  const streamer = globalThis.__game?.streamer;
  if (form.stems.length && streamer?.addTrees && !planted.has(tree.no)) {
    const free = streamer.addTrees(form.pool, matrices(form, x, y, z), [x, y + form.h / 2, z, max(form.h, ...form.reach)]);
    planted.set(tree.no, { x, z, free });
  }
}
