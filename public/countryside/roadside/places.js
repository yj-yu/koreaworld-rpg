// Which roadside thing stands in a cell of the land. What the road itself asks for comes first: a county border, a bend, a slope of rock, a village, a blind
// junction. An ordinary piece of road gets something of the season by a fixed draw, or stays empty.
// ESTIMATED: the shares below. No survey says where these things stand.
import { hash } from '../../nature/kit.js';
import { openHour } from './calendar.js';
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

export const follows = 'season:';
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
  // A normal view covers about sixteen 160 m cells. Keep room for
  // a return trip without retaining the whole 900-cell shared-grid limit.
  const keep = 144;
  let looks = 0, plannedDay, pending, last;
  const grid = createGrid({
    cell: CELL,
    pick(i, j, env) {
      if (looks <= 0 || !known((i + .5) * CELL, (j + .5) * CELL, CELL * .75)) {
        pending = true;
        return undefined;
      }
      looks--;
      return choose(i, j, env);
    },
  });
  return {
    known: grid.known,
    near(x, z, r, env, settled = true) {
      const day = env.day, open = +openHour(env.hour);
      // Only reuse a completed view. An unavailable road or a budget
      // miss must get another chance even when the player is stationary.
      if (settled && last && x === last.x && z === last.z && r === last.r &&
          day === plannedDay && open === last.open) return last.out.slice();
      last = null;
      pending = false;
      if (day !== plannedDay) {
        // An empty cell can be a seasonal awning, a dormant flower bed
        // or a grit box. Keep the permanent road geometry and signs.
        for (const [key, site] of grid.known) {
          if (!site || site.kind === 'stand' || site.kind === 'flowers' || site.kind === 'grit') grid.known.delete(key);
        }
        plannedDay = day;
      }
      looks = LOOKS;
      // During a village tile change keep emitting known sites so the
      // renderer does not retire them while we wait to survey new roads.
      const out = grid.near(x, z, r, env, settled ? Infinity : 0);
      // Protect visible sites on the way back, even when they were
      // among the earliest inserted. Bound the loop for large tool scans.
      const cells = grid.known;
      if (cells.size > keep) {
        let left = cells.size;
        for (const [key, site] of cells) {
          cells.delete(key);
          if (site && Math.hypot(site.x - x, site.z - z) < r + (site.r || 0)) cells.set(key, site);
          if (cells.size <= keep || !--left) break;
        }
      }
      for (let i = 0; i < out.length; i++) {
        const site = out[i];
        const key = follows + site.k;
        // Never mutate a cached site. Its old mesh may still be queued.
        if (site.kind === 'stand') {
          const base = key + ':' + site.crop + ':';
          if (!site.sold) out[i] = { ...site, k: base + 'bare' };
          else {
            out[i] = { ...site, k: base + open, was: base + (1 - open) };
          }
        } else if (site.kind === 'grit') out[i] = { ...site, k: key };
        else if (site.kind === 'flowers' || site.kind === 'notices') out[i] = { ...site, k: key + ':' + day };
      }
      if (settled && !pending && cells.size <= keep) last = { x, z, r, open, out: out.slice() };
      return out;
    },
  };
}
