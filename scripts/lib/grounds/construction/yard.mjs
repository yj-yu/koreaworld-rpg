// What stands about on a site: at the gate the wheel wash and the offices, further in material, heaps and machines. ESTIMATED: all of it. A site needs a wheel
// wash by law (대기환경보전법 시행규칙, table 14); where it is, how many offices there are and what lies where is drawn from the place of the site.
import { hash } from '../../../../public/nature/kit.js';
import { CONTAINER, SIZE } from '../../../../public/grounds/construction/format.js';
import { grow } from '../../../../public/grounds/golf/surface.js';
import { area as sizeOf } from '../shapes.mjs';
import { DRIVE } from './hoarding.mjs';

const CLEAR = 1;
const EDGE = 2.5;  // metres to the outline, for the hoarding and its struts
const TRIES = 45;
const SPAN = 32;   // metres between two things along a strip of earthworks

const ahead = (p, yaw, d) => ({ x: p.x + Math.sin(yaw) * d, z: p.z + Math.cos(yaw) * d });
const rounded = r => ({ ...r, x: Math.round(r.x * 10) / 10, z: Math.round(r.z * 10) / 10 });
const lookOf = (seed, n) => Math.floor(hash(seed, n, 52) * 16);

/** Heap of earth, wide enough that its sides lie at about 35 degrees */
function heapOf(seed, n, most = 26) {
  const long = 9 + (most - 9) * hash(seed, n, 53);
  const wide = long * (.55 + .3 * hash(seed, n, 54));
  return { long, wide, high: wide * (.2 + .1 * hash(seed, n, 55)) };
}

/** What each thing takes and has, by its kind */
function thing(kind, seed, n) {
  if (kind === 'heap') return heapOf(seed, n);
  const [long, wide] = SIZE[kind];
  if (kind === 'rig') return { long, wide, high: 24 + 9 * hash(seed, n, 56) };
  return { long, wide };
}

/** Keeps the way in open and puts the wheel wash on it. Answers its rows */
export function atGate(gate, room, ok) {
  const inward = gate.yaw + Math.PI;
  const [long, wide] = SIZE.wash;
  const out = [];
  for (const d of [11, 14, 9]) {
    const at = rounded({ ...ahead(gate, inward, d), yaw: gate.yaw + Math.PI / 2, long, wide });
    if (!room.fits(at, .5, EDGE) || !ok(at)) continue;
    out.push({ ...at, kind: 'wash' });
    break;
  }
  room.take({ ...ahead(gate, inward, 11), yaw: gate.yaw, long: DRIVE, wide: 22 }, .5);
  return out;
}

/** Offices as near to the gate as there is room, their doors to the yard */
export function offices(gate, room, size, seed, ok) {
  const count = size < 1500 ? 1 : size < 8000 ? 2 : 4;
  const floors = size > 3000 && hash(seed, 1, 57) < .7 ? 2 : 1;
  const [long, wide] = [count * CONTAINER.wide, CONTAINER.long + 1.6];
  for (let far = 8; far < 50; far += 4) {
    for (const side of [1, -1]) {
      for (const deep of [6, 12, 20, 30]) {
        const at = ahead(ahead(gate, gate.yaw + Math.PI, deep), gate.yaw + side * Math.PI / 2, far);
        const spot = rounded({ ...at, yaw: gate.yaw + Math.PI, long, wide });
        if (!room.fits(spot, CLEAR, EDGE) || !ok(spot)) continue;
        room.take(spot, 1.5);
        return [{ ...spot, kind: 'office', count, floors, look: lookOf(seed, 90) }];
      }
    }
  }
  return [];
}

const USUAL = {
  earth: ['heap', 'excavator', 'heap', 'dump', 'pipes', 'heap', 'excavator'],
  piles: ['rig', 'piles', 'excavator', 'heap', 'piles', 'dump'],
  foundation: ['rebar', 'excavator', 'forms', 'heap', 'dump', 'rebar', 'forms'],
  frame: ['rebar', 'forms', 'rebar', 'forms', 'heap'],
  shell: ['forms', 'pipes', 'heap', 'dump'],
};
const MACHINES = { excavator: 8, dump: 7 }; // types of the parked vehicles of the game that are the same thing

/** Things about one part of a site. parked: types of the vehicles that the game has there already, most: how many at most */
export function aboutYard(plot, { room, stage, area, seed, parked, most, ok }) {
  const out = [];
  const [s, c] = [Math.sin(plot.yaw), Math.cos(plot.yaw)];
  const want = Math.max(1, Math.min(most, USUAL[stage].length, Math.round(Math.sqrt(area) / 22)));
  USUAL[stage].slice(0, want).forEach((kind, n) => {
    if (MACHINES[kind] && parked.includes(MACHINES[kind])) return;
    const what = thing(kind, seed, n);
    for (let t = 0; t < TRIES; t++) {
      const [u, v] = [(hash(seed + n, t, 58) - .5) * plot.long, (hash(seed + n, t, 59) - .5) * plot.wide];
      const turn = Math.floor(hash(seed + n, t, 60) * 4) * Math.PI / 2 + (kind === 'excavator' || kind === 'dump' ? .5 * (hash(seed + n, t, 61) - .5) : 0);
      const at = rounded({ x: plot.x + c * u + s * v, z: plot.z - s * u + c * v, yaw: plot.yaw + turn, ...what });
      if (!room.fits(at, CLEAR, EDGE) || !ok(at)) continue;
      room.take(at, 1.2);
      out.push({ ...at, kind, look: lookOf(seed, n) });
      return;
    }
  });
  return out;
}

const ON_STRIP = ['heap', 'pipes', 'excavator', 'heap', 'dump', 'pipes'];

/** Things along the middle of a strip of earthworks */
export function alongStrip(ring, wide, { room, seed, parked, ok }) {
  const whole = sizeOf(ring) > 0 ? ring : [...ring].reverse();
  const inner = grow(whole, -wide / 2);
  const out = [];
  let [left, n] = [SPAN / 2, 0];
  for (let i = 0; i < inner.length; i++) {
    const [a, b] = [inner[i], inner[(i + 1) % inner.length]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; left < l; left += SPAN) {
      const kind = ON_STRIP[Math.floor(hash(seed, n, 62) * ON_STRIP.length)];
      const what = kind === 'heap' ? heapOf(seed, n, Math.max(9.5, Math.min(18, wide))) : thing(kind, seed, n);
      const lengthways = Math.atan2(a[1] - b[1], b[0] - a[0]);
      const yaw = lengthways + (kind === 'excavator' || kind === 'dump' ? Math.PI / 2 : 0);
      const at = rounded({ x: a[0] + (b[0] - a[0]) * left / l, z: a[1] + (b[1] - a[1]) * left / l, yaw, ...what });
      n++;
      if ((MACHINES[kind] && parked.includes(MACHINES[kind])) || !room.fits(at, CLEAR, EDGE) || !ok(at)) continue;
      room.take(at, 6);
      out.push({ ...at, kind, look: lookOf(seed, n) });
    }
    left -= l;
  }
  return out;
}
