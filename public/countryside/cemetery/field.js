// One field of a cemetery: its terraces, the walls that hold them, the stairs in the middle, and what stands on the treads.
import { hash, mix, tint } from '../../nature/kit.js';
import { slopeAt } from '../grid.js';
import { frame, sheet } from '../hill/frame.js';
import { turf } from '../hill/seasons.js';
import { headstone, mound, offerings, plate } from './graves.js';
import { STAIRS, gravesOn, wallsOn } from './plan.js';
import { AT, FLAT, edgeAt, treads } from './terrace.js';
import { TALL, urnWall } from './urn-walls.js';

const WALL = [[.56, .55, .52], [.5, .49, .46]];
const STEP = [.66, .65, .62];
const PAVED = [.6, .59, .57];
const LEAN = .12;  // metres the top of a wall stands back
const RISER = .19;
const RUN = .3;

/** The frame of a field: v runs down the slope, on level ground to the lane */
export function frameOf(site, env) {
  const { rise, yaw } = slopeAt(env, site.x, site.z, 9);
  return { rise, f: frame({ ...site, yaw: rise < FLAT ? site.yaw : yaw }, env), yaw: rise < FLAT ? site.yaw : yaw };
}

function tread(S, f, t, col) {
  f.zero(S).mark(1);
  if (t.flat) {
    const row = edge => AT.slice(t.from, t.to + 1).map(u => [u, t.height(u, edge[0]), edge[0]]);
    sheet(S, [row(t.up), row(t.up.map((v, i) => (v + t.low[i]) / 2)), row(t.low)], col);
    S.mark();
    return;
  }
  for (let i = t.from; i < t.to; i++) {
    const [a, b] = [AT[i], AT[i + 1]];
    S.quad([a, t.y, t.low[i] - LEAN], [b, t.y, t.low[i + 1] - LEAN], [b, t.y, t.up[i + 1]], [a, t.y, t.up[i]], tint(col, .97 + .06 * hash(i, t.k, 61)));
  }
  S.mark();
  const foot = u => f.ground(u, edgeAt(t.low, u)) - .2;
  for (let i = t.from; i < t.to; i++) {
    const [a, b] = [AT[i], AT[i + 1]];
    S.quad([a, foot(a), t.low[i]], [b, foot(b), t.low[i + 1]], [b, t.y, t.low[i + 1] - LEAN], [a, t.y, t.low[i] - LEAN], WALL[(i + t.k) & 1]);
  }
  // the ends run out into the slope
  const [l, r] = [t.from, t.to];
  S.tri([AT[l], t.y, t.up[l]], [AT[l], foot(AT[l]), t.low[l]], [AT[l], t.y, t.low[l] - LEAN], WALL[0]);
  S.tri([AT[r], t.y, t.up[r]], [AT[r], t.y, t.low[r] - LEAN], [AT[r], foot(AT[r]), t.low[r]], WALL[0]);
}

/** Steps down from a tread, and what they rise */
function stairs(S, f, t) {
  const n = Math.max(1, Math.ceil(t.wall / RISER) - 1);
  const [x, z] = f.world(0, edgeAt(t.low, 0));
  for (let i = 0; i < n; i++) {
    const top = t.y - (i + 1) * t.wall / (n + 1);
    const y = t.y - t.wall - .3;
    S.at(x, 0, z, f.yaw).box(0, y, (i + .5) * RUN, 2 * STAIRS, top - y, RUN, STEP);
  }
  return n * RUN;
}

/** The treads can be walked on, and the stairs from the top one to the bottom */
function walkable(out, f, yaw, all) {
  for (const t of all) {
    for (const [a, b] of [[AT[t.from], 0], [0, AT[t.to]]]) {
      const middle = u => (edgeAt(t.up, u) + edgeAt(t.low, u)) / 2;
      const [p, q] = [[a + .2, middle(a + .2)], [b - .2, middle(b - .2)]];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const deep = Math.min(...[a, (a + b) / 2, b].map(u => edgeAt(t.low, u) - edgeAt(t.up, u)));
      const [x, z] = f.world(...p);
      out.path(x, z, t.y, yaw - Math.atan2(q[1] - p[1], q[0] - p[0]), [[0, 0], [long / 2, 0], [long, 0]], deep / 2 - .2);
    }
  }
  const [x, z] = f.world(0, 0);
  for (const t of all) {
    const from = edgeAt(t.low, 0) - .5;
    const run = Math.max(RUN, (Math.ceil(t.wall / RISER) - 1) * RUN) + .1;
    out.path(x, z, t.y, yaw - Math.PI / 2, [[from, 0], [from + .5, 0], [from + .5 + run, -t.wall]], STAIRS);
  }
}

/** site: { x, z, yaw (to the lane), seed, style }; visits: calendar.js */
export function* buildField(site, env, out, visits) {
  const { rise, f: plain, yaw } = frameOf(site, env);
  const f = { ...plain, yaw };
  const all = treads(f.ground, rise).filter(t => [t.from, (t.from + t.to) >> 1, t.to].every(i => f.free(AT[i] * .9, (t.up[i] + t.low[i]) / 2, .6)));
  if (!all.length) return;
  const green = mix(tint(turf(env.day), .96 + .08 * hash(site.seed, 62)), [.5, .45, .33], .08);
  const { far, near } = out;
  for (const t of all) {
    tread(far, f, t, site.style === 'walls' ? PAVED : green);
    yield;
  }
  const raised = all.filter(t => !t.flat);
  for (const t of raised) stairs(near, f, t);
  near.mark();
  if (raised.length) walkable(out, f, yaw, raised);
  yield;
  for (const t of all) {
    const put = (S, u, v, turn = 0) => {
      const [x, z] = f.world(u, v);
      return S.at(x, t.height(u, v), z, yaw + turn);
    };
    if (site.style === 'walls') {
      for (const [i, { a, b }] of wallsOn(t).entries()) {
        const [u, v] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const turn = -Math.atan2(b[1] - a[1], b[0] - a[0]);
        urnWall(put(far, u, v, turn), put(near, u, v, turn), Math.hypot(b[0] - a[0], b[1] - a[1]) - .06, site.seed + i + (t.k || 0) * 9, visits);
        for (const q of [.2, .5, .8]) f.solid(out, a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, .45, TALL + t.wall);
        yield;
      }
      continue;
    }
    for (const g of gravesOn(t, site.seed)) {
      if (!f.free(g.u, g.v, .7)) continue;
      put(far, g.u, g.v);
      put(near, g.u, g.v);
      const flat = site.style === 'flat';
      if (flat) plate(far, g.seed);
      else mound(far, near, tint(green, .9 + .1 * hash(g.seed, 63)));
      // the stone stands in front of a mound, at the head of a flat grave
      const z = flat ? -.45 : 1.12;
      headstone(far, near, z, g.seed);
      offerings(near, flat ? .75 : 1.5, g.seed, visits);
    }
    yield;
  }
}


