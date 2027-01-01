// At the small things of public/grounds/standing: viewpoints (./views.js), people who sort their waste in the evening, somebody who fills a bottle at the tap or drinks at a
// spring. ESTIMATED: the shares. Many estates have one evening a week for the waste; that day is not known, so each evening has a few.
import { store } from '../../../../grounds/standing/real.js';
import { frame } from '../../../field/ground.js';
import { wearOn } from '../../visitors/dress.js';
import { sitting, sortingWaste, walking } from '../../visitors/hours.js';
import { once, planAt, standing } from './place.js';
import { atBoard, atRail, inPavilion, onDeck } from './views.js';

const { floor, PI } = Math;

/** One or two before the bays or the flap, with their bags */
const sorters = (most, off) => function* sorters(site, put, env, { day }, { seed, daily }) {
  const f = frame(site.x, site.z, site.yaw);
  const n = 1 + floor(daily(2) * most);
  for (let k = 0; k < n; k++) {
    const u = n > 1 ? (k / (n - 1) - .5) * Math.max(.8, site.wide - 1) : (daily(3) - .5) * Math.max(0, site.wide - 1.2);
    const a = standing(env, 'binner', f.at(u, site.deep / 2 + off), site.yaw + PI, seed + k, { r: .15, uneven: .3, wear: wearOn('woman', day) });
    if (a) put(a);
    yield;
  }
};

/** Before the water, which runs to the side of +v */
const atWater = (role, off) => function* drinker(site, put, env, { day }, { seed }) {
  const f = frame(site.x, site.z, site.yaw);
  const a = standing(env, role, f.at(0, off), site.yaw + PI, seed, { r: .1, uneven: .3, wear: wearOn('man', day) });
  if (a) put(a);
};

const CREWS = {
  deck: [onDeck, .4, walking], rail: [atRail, .25, walking], board: [atBoard, .15, walking], pavilion: [inPavilion, .4, sitting],
  station: [sorters(3, .3), .5, sortingWaste], rack: [sorters(2, .5), .25, sortingWaste], bins: [sorters(1, .5), .05, sortingWaste],
  tap: [atWater('filler', .55), .15, sitting], spring: [atWater('drinker', .85), .25, walking],
};

const plansOf = once(site => {
  if (!CREWS[site.kind]) return [];
  const [crew, share, when] = CREWS[site.kind];
  return [planAt(site, 'stand', site.r, (clock, sun) => share * when(clock, sun), (...a) => crew(site, ...a))];
});

export const atThings = (x, z, r) => store.near(x, z, r).flatMap(plansOf);
