// Which machines move: the nearest, as far as there is room in the mesh and in the table. One that moves already stays a little longer than it would have come in.
import { MOST } from './mesh.js';
import { PARTS, ROOM } from './table.js';

const STAY = .85;       // share of its distance that counts for one that moves already
const LEAVE = 25;       // metres beyond its reach that it goes on
const DETAIL = .7;      // share of the corners that shapes from afar may take: the rest is for what is seen close by
const FINER = 1.15;     // a machine keeps its details a little beyond the distance they came at

export const away = (m, x, z) => Math.max(0, Math.hypot(m.x - x, m.z - z) - (m.r || 0));

/**
 * list: machines { x, z, r, reach, cost: { corners, parts, texels } }, moving(m): whether it does so already.
 * Answers those to be taken, the nearest first. costOf(m): what it takes, known once its plan is made
 */
export function pick(list, x, z, moving, costOf = m => m.cost) {
  const near = [];
  for (const m of list) {
    const d = away(m, x, z);
    const now = moving(m);
    if (d < m.reach + (now ? LEAVE : 0)) near.push({ m, d: now ? d * STAY : d });
  }
  near.sort((a, b) => a.d - b.d);
  const room = { corners: MOST * DETAIL, parts: PARTS, texels: ROOM };
  const out = [];
  for (const { m } of near) {
    const cost = costOf(m);
    if (Object.keys(room).some(k => cost[k] > room[k])) continue;
    for (const k in room) room[k] -= cost[k];
    out.push(m);
  }
  return out;
}

/** Gives the details to the nearest of those that are drawn. list: [{ m, plan, near }] with near from the last time */
export function detail(list, x, z) {
  let room = MOST - list.reduce((n, l) => n + l.plan.corners[0], 0);
  const order = list.map(l => ({ l, d: away(l.m, x, z) })).sort((a, b) => a.d - b.d);
  let changed = false;
  for (const { l, d } of order) {
    const more = l.plan.corners[1];
    const near = more > 0 && more <= room && d < l.m.fine * (l.near ? FINER : 1);
    if (near) room -= more;
    if (near !== l.near) changed = true;
    l.near = near;
  }
  return changed;
}
