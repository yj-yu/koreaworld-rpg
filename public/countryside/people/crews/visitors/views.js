// At the viewpoints of public/grounds/standing: people who lean on the railing, take a picture or read the board, others who sit on the floor of the pavilion.
// ESTIMATED: the shares, up to four at one place.
import { groundRange } from '../../../village/forms.js';
import { footing as underneath } from '../../../../grounds/stand.js';
import { lookOut } from '../../../../grounds/standing/views.js';
import { frame } from '../../../field/ground.js';
import { person } from '../../tasks.js';
import { wearOn } from '../../visitors/dress.js';
import { standing } from './place.js';

const { abs, cos, floor, PI, sin } = Math;
const DECK = .16;   // metres of its boards over the highest ground
const FLOOR = .42;  // and of the round pavilion
const RAIL = .47;   // metres from the railing to somebody who leans on it
const APART = .7;
const BOARD = 1.05; // metres to either side of the middle of a board that stay free for its reader

const LEANS = ['leaningWoman', 'leaningMan'];
const dressed = (role, day) => ({ wear: wearOn(/oman/.test(role) ? 'woman' : 'man', day) });

/** Places along a railing `wide` metres long, off the board at u0 and the telescope at u1 */
export function railPlaces(wide, u0, u1 = null) {
  const out = [];
  for (let u = -wide / 2 + .5; u <= wide / 2 - .5 + 1e-6; u += APART) if (abs(u - u0) > BOARD && (u1 === null || abs(u - u1) > .5)) out.push(u);
  return out;
}

const some = (list, n, daily) => list.map((q, i) => [daily(20 + i), q]).sort((a, b) => a[0] - b[0]).slice(0, n).map(([, q]) => q);

export function* onDeck(site, put, env, { day }, { seed, daily }) {
  const { wide, deep, look } = site;
  const f = frame(site.x, site.z, lookOut(site, env));
  const y = underneath({ ground: (u, v) => env.H(...f.at(u, v)) }, wide / 2, deep / 2).high + DECK;
  const edge = deep / 2 - .06;
  const stand = (role, u, v, turn, k) => {
    const [x, z] = f.at(u, v);
    put(person(role, { x, y, z }, f.yaw + turn, seed + k, dressed(role, day)));
  };
  const n = 1 + floor(daily(2) * 3);
  for (const [k, u] of some(railPlaces(wide, -wide * .2, look % 3 ? wide * .22 : null), n, daily).entries()) {
    stand(LEANS[floor(daily(5 + k) * 2)], u, edge - RAIL, 0, k);
    yield;
  }
  if (deep > 2.6 && daily(3) < .5) stand('reader', -wide * .2, edge - .4 - .85, 0, 7);
  else if (deep > 2.2 && daily(3) < .8) stand('snapper', wide * .1, -deep / 2 + .7, 0, 8);
}

export function* atRail(site, put, env, { day }, { seed, daily }) {
  const f = frame(site.x, site.z, lookOut(site, env));
  for (const [k, u] of some(railPlaces(site.wide, 0), 1 + floor(daily(2) * 2.5), daily).entries()) {
    const role = LEANS[floor(daily(5 + k) * 2)];
    const a = standing(env, role, f.at(u, -RAIL), f.yaw, seed + k, { r: .2, uneven: .3, ...dressed(role, day) });
    if (a) put(a);
    yield;
  }
}

export function* atBoard(site, put, env, { day }, { seed, daily }) {
  const f = frame(site.x, site.z, lookOut(site, env));
  const roles = ['reader', 'woman', 'snapper'];
  for (let k = 0; k < 1 + floor(daily(2) * 2); k++) {
    const a = standing(env, roles[k + floor(daily(3) * 2)], f.at((k - .3) * .7, -1.1), f.yaw, seed + k, { uneven: .3, ...dressed(roles[k + floor(daily(3) * 2)], day) });
    if (a) put(a);
    yield;
  }
}

/** Cross-legged on the floor, in a loose circle */
export function* inPavilion(site, put, env, _, { seed, daily }) {
  const y = groundRange(env.H, site.x, site.z, site.wide / 2 + .5).high + FLOOR;
  const n = 1 + floor(daily(2) * 3);
  const turn = daily(3) * 2 * PI;
  for (let k = 0; k < n; k++) {
    const a = turn + k / n * 2 * PI;
    const r = site.wide * .22;
    put(person(['sitter', 'oldman', 'fanner'][floor(daily(4 + k) * 3)], { x: site.x + r * sin(a), y, z: site.z + r * cos(a) }, a + PI, seed + k));
    yield;
  }
}
