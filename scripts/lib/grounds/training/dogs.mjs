// What stands in a dog park. MEASURED: its outline, its fence where the map has one (public/data/grounds/barriers_*.bin draws it). ESTIMATED: the rest, in the usual
// form of such places: a fence with one lock of two gates for each part, a smaller part for small dogs and a larger one, obstacles, benches in the shade.
import { hash } from '../../../../public/nature/kit.js';
import { area, inside, placer, smallestRect } from '../shapes.mjs';
import { alongRing, spots } from '../pits/plot.mjs';
import { first } from '../pits/quarry.mjs';
import { thing } from './school.mjs';

const { PI } = Math;
const PARTED = 500;    // square metres from which there are two parts
const SMALL = .36;     // share of the length that the small dogs have
const PIECE = 10;      // metres of fence
const LOCK = 1.35;     // metres of fence that a lock takes, to each side
const BACK = .35;      // metres from the outline inwards

/** Pieces of fence between two places, leaving out LOCK metres round the locks and what is not open */
export function fenceAlong(a, b, locks, open, fenced) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const at = t => [a[0] + (b[0] - a[0]) * t / long, a[1] + (b[1] - a[1]) * t / long];
  const wanted = t => {
    const [x, z] = at(t);
    return open(x, z) && !fenced(x, z) && !locks.some(l => Math.hypot(l.x - x, l.z - z) < LOCK);
  };
  const out = [];
  let from = null;
  const step = .25;
  for (let t = 0; t <= long + step; t += step) {
    const good = t <= long && wanted(t);
    if (good && from === null) from = t;
    if (good || from === null) continue;
    const to = t > long ? long : t - step;
    const n = Math.ceil((to - from) / PIECE);
    for (let k = 0; k < n; k++) {
      const [x, z] = at(from + (to - from) * (k + .5) / n);
      out.push(thing('fence', x, z, Math.atan2(a[1] - b[1], b[0] - a[0]), { long: (to - from) / n }));
    }
    from = null;
  }
  return out.filter(t => t.long > .4);
}

/** Where a line across the outline lies inside it: [[from, to] ...] along its u, for points at(t) */
function chords(ring, at, reach) {
  const out = [];
  let from = null;
  for (let t = -reach; t <= reach; t += .25) {
    const good = inside(...at(t), ring);
    if (good && from === null) from = t;
    if (!good && from !== null) {
      out.push([from, t - .25]);
      from = null;
    }
  }
  return out;
}

const OBSTACLES = [
  ['jump', 0, {}], ['tunnel', 0, { long: 4.5 }], ['jump', 0, {}], ['aframe', 600, {}], ['weave', 600, {}], ['seesaw', 900, {}], ['tyre', 900, {}], ['walk', 1300, {}], ['jump', 1300, {}], ['tunnel', 2500, { long: 6 }], ['jump', 2500, {}],
];

/** whole: not a part of a dog park that the map has divided already */
export function dogPark({ plot, gate, seed, whole, fenced }) {
  const { ring } = plot;
  const size = Math.abs(area(ring));
  const box = smallestRect(ring);
  const at = placer(box);
  const cut = box.long * (seed % 2 ? .5 - SMALL : SMALL - .5); // u of the fence between the two parts
  const parted = whole && size >= PARTED;
  const edge = alongRing(ring, 1);
  const local = ([x, z]) => Math.cos(box.yaw) * (x - box.x) - Math.sin(box.yaw) * (z - box.z);
  const locks = [];
  for (const part of parted ? [-1, 1] : [0]) {
    // near to the way in, well inside its part, on a straight stretch
    const from = gate || edge[0];
    const all = edge.map((p, i) => ({ ...p, i, d: Math.hypot(p.x - from.x, p.z - from.z), u: local([p.x, p.z]) }))
      .filter(p => (!part || (p.u - cut) * part > 2.5) && [-2, 2].every(k => Math.abs(Math.sin(edge.at((p.i + k) % edge.length).yaw - p.yaw)) < .1))
      .sort((a, b) => a.d - b.d || a.i - b.i);
    for (const p of all) {
      // v of the lock looks outwards, its outer gate on the fence
      const t = thing('lock', p.x + p.nx * (BACK + 1.1), p.z + p.nz * (BACK + 1.1), Math.atan2(-p.nx, -p.nz), { look: part > 0 ? 1 : 0 });
      if (!plot.fits([t], { level: .9 })) continue;
      plot.take(t);
      locks.push({ ...t, at: [p.x + p.nx * BACK, p.z + p.nz * BACK], nx: p.nx, nz: p.nz, part });
      break;
    }
  }
  const out = locks.map(({ at: _, nx, nz, part, ...t }) => t);
  const gaps = locks.map(l => ({ x: l.at[0], z: l.at[1] }));
  // ring by its real corners, so that the pieces are long and straight
  const corners = ring.map((_, i) => i).map(i => {
    const [p, q] = [ring.at(i - 1), ring[i]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const side = edge.reduce((best, e) => (Math.hypot(e.x - (p[0] + q[0]) / 2, e.z - (p[1] + q[1]) / 2) < best[0] ? [Math.hypot(e.x - (p[0] + q[0]) / 2, e.z - (p[1] + q[1]) / 2), e] : best), [Infinity, null])[1];
    return [[p[0] + side.nx * BACK, p[1] + side.nz * BACK], [q[0] + side.nx * BACK, q[1] + side.nz * BACK], l];
  });
  const fence = corners.flatMap(([a, b, l]) => (l < .8 ? [] : fenceAlong(a, b, gaps, plot.bare, fenced)));
  if (parted) for (const [a, b] of chords(ring, t => at(cut, t), box.wide)) if (b - a > 1.5) fence.push(...fenceAlong(at(cut, a + BACK), at(cut, b - BACK), [], plot.bare, () => false));
  plot.take(...fence);
  out.push(...fence);
  // a board and bags inside each lock, then seats, shade and obstacles
  for (const l of locks) {
    const beside = (kind, along, deep, more) => {
      const [tx, tz] = [-l.nz, l.nx];
      const t = thing(kind, l.at[0] + tx * along + l.nx * deep, l.at[1] + tz * along + l.nz * deep, l.yaw + PI, more);
      if (!plot.fits([t])) return;
      plot.take(t);
      out.push(t);
    };
    beside('board', 3.2, 1.8, { look: l.part ? (l.part * (cut > 0 ? 1 : -1) > 0 ? 1 : 0) : 0 });
    beside('post', -3.2, 1.8, {});
  }
  const middle = part => at(part ? (cut + part * box.long / 2) / 2 : 0, 0);
  for (const part of parted ? [-1, 1] : [0]) {
    const [mx, mz] = middle(part);
    const mine = spots(ring, { x: mx, z: mz }, { step: 3, most: 1200 }).filter(p => !part || (local([p.x, p.z]) - cut) * part > 1);
    const rim = mine.map(p => ({ ...p, d: -p.d })).sort((a, b) => a.d - b.d || a.x - b.x || a.z - b.z);
    const add = (list, kind, more, how) => {
      const t = first(plot, list, (p, yaw) => thing(kind, p.x, p.z, yaw, { look: Math.floor(hash(seed, part + 1, 97) * 16), ...more }), { yaw: box.yaw, turns: 4, margin: .8, from: -Infinity, ...how });
      if (t) out.push(t);
    };
    const share = parted ? size * (part * cut < 0 ? 1 - SMALL : SMALL) : size;
    if (share > 250) add(rim, 'shade', {});
    for (let k = 0; k < Math.min(6, 1 + Math.floor(share / 350)); k++) add(rim.slice(k * 5), 'bench', {});
    // the large dogs, or the only part, have the obstacles
    if (!parted || part * cut < 0) for (const [k, [kind, least, more]] of OBSTACLES.entries()) if (share >= Math.max(least, 280)) add(mine, kind, { ...more, look: (seed + k) % 16 }, { margin: 2.4 });
  }
  return { things: out, courses: [] };
}
