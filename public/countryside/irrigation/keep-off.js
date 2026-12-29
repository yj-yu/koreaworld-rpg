// Room for the other things of the fields. public/countryside/field puts canals, pumping stations, wells and huts of its own on the same ground, and in season
// machines, sheaves and scarecrows. What stays all year is asked for once; the ground of the seasonal things is left free whatever the day.
import { CELL } from '../../nature/farmland-plan.js';
import { ROOM, createPlan } from '../field/plan.js';
import * as stream from '../stream/index.js';

const PITCH = CELL / 2; // the grid of field/plan.js: a place on every corner and edge middle, moved along the edge
const SHIFT = 24;
const SEASONAL = Math.max(...['planting', 'harvest', 'scarecrows', 'sheaves', 'manure'].map(kind => ROOM[kind][0]));
const LOOKS = 4;        // the other themes survey a few places at each look
const MIDWINTER = 10;   // a day on which the fields hold only what stays

const toNode = v => Math.abs(v - Math.round(v / PITCH) * PITCH);
const toLine = v => Math.abs(v - Math.round(v / CELL) * CELL);

/** Whether a circle touches ground that the fields use in some season */
export function seasonalNear(x, z, r) {
  const reach = r + SEASONAL;
  const beside = (across, along) => Math.hypot(toLine(across), Math.max(0, toNode(along) - SHIFT)) < reach;
  return beside(x, z) || beside(z, x);
}

export function createKeepOff() {
  const fields = createPlan();
  let still;
  const touches = (list, s) => list.some(o => Math.hypot(o.x - s.x, o.z - s.z) < o.r + s.r - 1);
  /** true: free, false: taken, undefined: not known yet. Remembered with the site */
  return function settled(site, env) {
    if (site.settled !== undefined) return site.settled;
    if (env.countyReady === false) return undefined;
    still ||= Object.create(env, { day: { value: MIDWINTER } });
    const taken = touches(fields.near(site.x, site.z, site.r, still), site)
      || site.kind !== 'canal' && touches(stream.sites(null, site.x, site.z, site.r, env), site);
    if (taken) return site.settled = false;
    site.looks = (site.looks || 0) + 1;
    return site.looks < LOOKS ? undefined : site.settled = true;
  };
}
