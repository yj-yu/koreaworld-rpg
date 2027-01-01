// The training ground of a driving school: one course or more, the place where the cars stand, the booth and the beam before those who wait.
//   MEASURED: the outline. READ: the sizes of the course. ESTIMATED: how it lies, all that stands beside it.
import { hash } from '../../../../public/nature/kit.js';
import { KINDS } from '../../../../public/grounds/training/format.js';
import { area, placer } from '../shapes.mjs';
import { first } from '../pits/quarry.mjs';
import { maker, meet, spots } from '../pits/plot.mjs';
import { course, lengthOf } from './course.mjs';
import { fitCourse } from './fit.mjs';

const { PI } = Math;
const COURSES = 3;        // at most
const SMALL = 9000;       // square metres of outline from which a second one is looked for
const YARDS = [[33, 11], [23, 11], [15.5, 11], [10.5, 10]]; // of parked cars
const STANDS = new Set(['sign', 'signal']); // beside the road, where there may be no room

export const thing = maker(KINDS);

export function school({ plot, gate, seed }) {
  const { ring } = plot;
  const out = [];
  const courses = [];
  const size = Math.abs(area(ring));
  while (courses.length < (size < SMALL ? 1 : COURSES)) {
    const open = (x, z) => plot.open(x, z) && !courses.some(c => c.holds(x, z));
    const c = fitCourse({ ring, open, fall: plot.fall });
    if (!c) break;
    const list = course(c.a, c.b);
    const at = placer(c);
    const pieces = list.map(({ kind, u, v, turn, ...more }) => thing(kind, ...at(u, v), c.yaw + turn, { look: seed % 3, ...more }));
    out.push(...pieces.filter(t => !STANDS.has(t.kind) || plot.clear(t)));
    const [s, k] = [Math.sin(c.yaw), Math.cos(c.yaw)];
    const inside = m => (x, z) => Math.abs(k * (x - c.x) - s * (z - c.z)) < c.a / 2 + m && Math.abs(s * (x - c.x) + k * (z - c.z)) < c.b / 2 + m;
    courses.push({ ...c, long: lengthOf(list), pieces, holds: inside(6) });
  }
  for (const c of courses) plot.take({ x: c.x, z: c.z, yaw: c.yaw, w: c.a + 9.4, d: c.b + 9.4 });
  // where the cars stand: as near to the way in as there is room
  const yaw = courses[0]?.yaw ?? 0;
  const from = gate || { x: ring[0][0], z: ring[0][1] };
  const near = spots(ring, from, { step: 4, most: 1500 });
  let place = null;
  for (const [long, wide] of YARDS) {
    place = first(plot, near, (p, turn) => thing('yard', p.x, p.z, turn, { long, wide, look: seed % 3 }), { level: 1.6, turns: 4, yaw, margin: 0 });
    if (place) break;
  }
  if (place) {
    out.push(place);
    const at = placer(place);
    const n = Math.floor((place.long - 1) / 2.5);
    for (let k = 0; k < n; k++) {
      const h = q => hash(seed, k, q);
      if (h(91) < .25) continue; // out on the road
      out.push(thing('car', ...at((k - (n - 1) / 2) * 2.5, -place.wide / 2 + 3), place.yaw + (h(92) < .3 ? PI : 0), { look: h(93) < .35 ? 1 : 0 }));
    }
  }
  const round = place ? near.map(p => ({ ...p, d: Math.hypot(p.x - place.x, p.z - place.z) })).sort((a, b) => a.d - b.d || a.x - b.x || a.z - b.z) : near;
  const add = (make, how) => {
    const t = first(plot, round, make, { yaw, turns: 4, margin: 0, ...how });
    if (t) out.push(t);
  };
  if (size > 5000) add((p, turn) => thing('booth', p.x, p.z, turn), { level: 1.4 });
  add((p, turn) => thing('rail', p.x, p.z, turn, { long: 12 }));
  // cars out on the course, on the straights, in their lane
  for (const c of courses) {
    c.pieces.filter(t => t.kind === 'road' && t.long > 11).forEach((t, k) => {
      if (hash(seed, k, 94) > .45) return;
      const car = thing('car', ...placer(t)((hash(seed, k, 95) - .5) * (t.long - 9), -1.6), t.yaw - PI / 2, { look: hash(seed, k, 96) < .3 ? 1 : 0 });
      if (!c.pieces.some(o => (o.kind === 'arm' || o.kind === 'core') && meet(o, car))) out.push(car);
    });
  }
  return { things: out, courses };
}
