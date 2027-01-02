// Protected old trees outside Seoul: 8,250 village and shrine trees and natural monuments, each with the height and girth of its register.
// One module of public/nature/index.js. The bole, main limbs, props and what stands at the foot join the shared mesh there; the leaves are
// trees of the streamer's own pools (crowns.js), so a site costs no draw call. A visitor at the plate can read it (../read.js, notes.js).
// Documented (Korea Forest Service, Korea Heritage Service): species, height, girth, age, number of trees, place, class.
// Estimated: the exact spot (spot.js), branching (shape.js), what stands round the tree (dress.js), sizes the register leaves empty.
import { hash } from '../../nature/kit.js';
import { catalogue, tileReader } from '../tiles.js';
import { frame, toWay } from '../place.js';
import { bindReader } from '../read.js';
import { boleOf, drawBole, drawRoots } from './bole.js';
import { cavityOf, choose, dress } from './dress.js';
import { drawLimbs } from './limbs.js';
import { plate, wording } from './plate.js';
import { sizeOf, treeShape } from './shape.js';
import { dir } from './skin.js';
import { FORM_COUNT, speciesOf } from './species.js';
import { companions, plotOf, trunkSpot } from './spot.js';
const { PI, max, min, round, hypot } = Math;

export const id = 'old-trees', R = 260, FINE = 60;
const MOST = 5; // trees of a group that are drawn

/** One row of a tile as a site. classes: names of the ranks. */
export function siteOf([form, , , height, girth, age, count, species, label, rank], x, z, k, classes) {
  return { k, x, z, r: count > 1 ? 18 : 12, form, height, girth, age, count: count || 1, species, label, rank: classes[rank] || null, seed: round(x * 7) ^ round(z * 13) };
}

export async function load(env) {
  const index = await catalogue(env);
  return { reader: tileReader(index, 't', (row, x, z, key) => siteOf(row, x, z, key, index.classes)), list: [] };
}

export function sites(D, x, z, r, env) {
  D.list.length = 0;
  bindReader(env);
  return D.reader.near(env, x, z, r, D.list).filter(s => hypot(s.x - x, s.z - z) - s.r < r);
}

// One tree at (x, z): shape, bole, limbs and crowns. Returns the context the dressing works with. Generator.
function* grow(env, out, plot, F, x, z, height, girth, age, seed, light) {
  const y = env.H(x, z), ground = (u, v) => env.H(x + u, z + v) - y, T = treeShape(F, height, girth, seed, light), B = boleOf(T, ground, light ? null : cavityOf(age, T.r, seed));
  out.far.at(x, y, z); out.near.at(x, y, z);
  drawBole(out.far, T, B); yield;
  const { arms, leader } = drawLimbs(out.far, T); yield;
  drawRoots(out.near, T, B, ground); yield;
  for (const { crown: [pool, u, h, v, ...rest] } of [...T.limbs, ...T.arms]) out.crown(pool, x + u, y + h, z + v, ...rest);
  out.solid(x, z, T.r * .95, y + T.fork);
  return { far: out.far, near: out.near, out, plot, T, B, ground, arms, leader, x, y, z, seed };
}

export function* build(s, env, out) {
  const F = speciesOf(s.form, s.species), { height, girth } = sizeOf(s, F), r = girth / 200 / PI, seed = s.seed, spot = yield* trunkSpot(env, s.x, s.z, r);
  if (!spot) return;
  const [x, z] = spot, plot = plotOf(env), C = yield* grow(env, out, plot, F, x, z, height, girth, s.age, seed, false);
  const way = toWay(env, x, z), front = way - PI / 2, others = min(MOST, s.count) - 1; yield;
  const reach = yield* dress(C, choose({ age: s.age, height, rank: s.rank, seed }, C.T), front);
  // the notice stands beside the way in and looks out
  for (let i = 0; i < 9; i++) {
    const a = front + (i % 2 ? -1 : 1) * (.35 + .35 * i), [u, v] = dir(a), q = reach + .75; yield;
    if (!plot.free(x + u * q, z + v * q, .6)) continue;
    plot.claim(x + u * q, z + v * q, .8);
    plate(out.near, out, frame(env, x + u * q, z + v * q, a + PI / 2, 0), wording(s, F), seed & 1023);
    // read.js offers the plate to a visitor who stands before it; the sentences load on the first read
    out.marker = { heritage: s.rank ? s.label : '보호수', prompt: '보호수 안내판 읽기', x: x + u * q, z: z + v * q, y: env.H(x + u * q, z + v * q), read: () => import('./notes.js').then(n => n.reading(s, F)) };
    break;
  }
  if (others < 1) return;
  const spots = yield* companions(env, plot, x, z, others, max(reach + 2.5, height * .42), r * .8, seed);
  for (const [i, [u, v]] of spots.entries()) yield* grow(env, out, plot, F, u, v, max(2.2, height * (.68 + .28 * hash(seed, i, 301))), max(60, girth * (.5 + .3 * hash(seed, i, 302))), s.age, seed + 97 * (i + 1), true);
}

/** A made up site for the preview and the test. n: form 1 to 12, else by seed. */
export function sample(x, z, seed, { n = 0, name = '' } = {}) {
  const form = n ? (n - 1) % FORM_COUNT : Math.floor(hash(seed, 1, 311) * FORM_COUNT), F = speciesOf(form, name), size = .55 + 1.1 * hash(seed, 2, 311);
  const height = round(F.height * size ** .6), girth = round(F.girth * size * (.85 + .3 * hash(seed, 3, 311)));
  return { ...siteOf([form, 0, 0, height, girth, 120 + round(420 * size * hash(seed, 4, 311)), hash(seed, 5, 311) < .12 ? 3 : 1, F.name, name || '시험군 시험면 시험리', -1], x, z, 'sample:' + seed, []), seed };
}
