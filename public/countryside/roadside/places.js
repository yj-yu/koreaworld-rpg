// Which roadside thing stands in a cell of the land. What the road itself asks for comes first: a county border, a bend, a slope of rock, a village, a blind
// junction. An ordinary piece of road gets something of the season by a fixed draw, or stays empty.
// ESTIMATED: the shares below. No survey says where these things stand.
import { hash } from '../../nature/kit.js';
import { createGrid } from '../grid.js';
import { CELL, inTown, survey } from './survey.js';
import { regionOf } from './regions.js';
import * as bend from './bend.js';
import * as border from './border.js';
import * as flowers from './flowers.js';
import * as grit from './grit.js';
import * as mirror from './mirror.js';
import * as notices from './notices.js';
import * as rockfall from './rockfall.js';
import * as silver from './silver.js';
import * as stand from './stand.js';
import * as warning from './warning.js';

/** kind -> module with find(env, survey, region, draw) -> { x, z, r, ... } or null, and *build(site, env, out) */
export const KINDS = { border, bend, rockfall, silver, mirror, stand, flowers, grit, warning, notices };

const FIRST = ['border', 'bend', 'rockfall', 'silver', 'mirror'];
// share of the ordinary cells that try a kind; what is left of 1 stays empty
const SHARES = [['stand', .24], ['flowers', .22], ['grit', .16], ['warning', .16], ['notices', .05]];
const LOOKS = 3; // cells looked at in one call: each costs a fraction of a millisecond
const GATE = 30; // metres round the entrance of a village that belong to the village

/** Draws of a cell: draw(n) is a fixed number from 0 to 1 */
const drawOf = (i, j) => n => hash(i, j, 700 + n);

/** The site of a cell, or null */
export function choose(i, j, env) {
  const s = survey(env, i, j);
  if (!s) return null;
  const [road] = s.roads;
  const mid = road.S[road.at[road.at.length >> 1]];
  if (inTown(env, mid.x, mid.z)) return null;
  const region = regionOf(env, mid.x, mid.z);
  const draw = drawOf(i, j);
  const attempt = kind => {
    const site = KINDS[kind].find(env, s, region, draw);
    if (!site || env.villages.near(site.x, site.z, 150).some(v => Math.hypot(v.gate.x - site.x, v.gate.z - site.z) < GATE)) return null;
    return { k: `${kind}${i}_${j}`, kind, ...site };
  };
  for (const kind of FIRST) {
    const site = attempt(kind);
    if (site) return site;
  }
  let left = draw(0);
  for (const [kind, share] of SHARES) {
    if (left < share) return attempt(kind);
    left -= share;
  }
  return null;
}

/** known(x, z): whether the roads round a place are loaded. near(x, z, r, env) as in ../grid.js */
export function createPlaces(known) {
  let looks = 0;
  const grid = createGrid({
    cell: CELL,
    pick(i, j, env) {
      if (looks <= 0 || !known((i + .5) * CELL, (j + .5) * CELL, CELL * .75)) return undefined;
      looks--;
      return choose(i, j, env);
    },
  });
  return {
    known: grid.known,
    near(x, z, r, env) {
      looks = LOOKS;
      return grid.near(x, z, r, env, Infinity); // cells that are not known yet cost nothing, so only the looks are counted
    },
  };
}
