// What stands in an amusement park: ESTIMATED from its size, put where the ground of the game is free and level enough, close together near the way in.
import { hash } from '../../../../public/nature/kit.js';
import { KINDS } from '../../../../public/grounds/rides/format.js';
import { gateOf, maker, spots } from '../pits/plot.mjs';
import { smallestRect } from '../shapes.mjs';

export const thing = maker(KINDS);
const TURN = 2 * Math.PI;
const NEAR = 85;     // metres round the middle of the park in which its rides are looked for first,
const FAR = 230;     // and at most
const APART = 2.5;   // metres of way between two rides

// what a park has: [kind, its sizes, metres its ground may fall], the large ones first. size of a park: 0 a few rides, 3 a large one
const RIDES = [
  [
    ['ship', {}, 1.6], ['bumper', { long: 13, wide: 9 }, 1.3], ['carousel', { size: 8 }, 1.2],
  ],
  [
    ['ship', {}, 1.6], ['swing', { size: 11 }, 1.4], ['bumper', { long: 16, wide: 10 }, 1.4], ['carousel', { size: 10 }, 1.2], ['train', { long: 22, wide: 12 }, 2], ['cups', { size: 9 }, 1.2],
  ],
  [
    ['wheel', { size: 34 }, 2.6], ['drop', { high: 28 }, 1.4], ['ship', {}, 1.6], ['swing', { size: 14 }, 1.6], ['bumper', { long: 18, wide: 12 }, 1.6], ['train', { long: 30, wide: 16 }, 2.4],
    ['carousel', { size: 12 }, 1.4], ['cups', { size: 10 }, 1.3],
  ],
  [
    ['wheel', { size: 50 }, 3], ['drop', { high: 42 }, 1.5], ['swing', { size: 17 }, 1.8], ['ship', {}, 1.8], ['bumper', { long: 22, wide: 14 }, 1.8], ['train', { long: 38, wide: 18 }, 2.8],
    ['carousel', { size: 14 }, 1.5], ['ship', {}, 1.8], ['cups', { size: 12 }, 1.5], ['carousel', { size: 10 }, 1.3], ['bumper', { long: 16, wide: 10 }, 1.5],
  ],
];
const STALLS = [1, 3, 5, 8];
const STRINGS = [1, 3, 5, 7];
const GATE = [0, 9, 12, 16];

/** The middle of a park: open, level ground around, and not far from the way in */
function heart(plot, from) {
  let best = null;
  for (const p of spots(plot.ring, from, { step: 18, most: 260 })) {
    let open = 0;
    let all = 0;
    for (let u = -60; u <= 60; u += 15) {
      for (let v = -60; v <= 60; v += 15) {
        all++;
        if (!plot.open(p.x + u, p.z + v)) continue;
        const [a, b] = plot.relief.slope(p.x + u, p.z + v);
        open += Math.max(0, 1 - Math.hypot(a, b) * 5);
      }
    }
    const score = open / all - p.d / 900;
    if (!best || score > best.score) best = { ...p, score };
  }
  return best;
}

/** Things of a park. off: kinds that it must not have, for example its great wheel is a model of the game */
export function park({ plot, size, wheel = 1, seed }) {
  const gate = gateOf(plot.ring);
  const middle = plot.ring.reduce((s, p) => [s[0] + p[0] / plot.ring.length, s[1] + p[1] / plot.ring.length], [0, 0]);
  const from = gate || { x: middle[0], z: middle[1] };
  const centre = heart(plot, from);
  const out = [];
  if (!centre) return out;
  const base = smallestRect(plot.ring).yaw;
  const all = spots(plot.ring, centre, { step: 5, most: 1500 }).filter(p => p.d < FAR);
  let n = 0;
  const put = (kind, sizes, level, { list = all, yaws = [0, 1, 2, 3].map(k => base + k * TURN / 4), margin = APART / 2, look = Math.floor(hash(seed, n, 61) * 16) } = {}) => {
    n++;
    for (const p of list) {
      for (const yaw of yaws) {
        const t = thing(kind, Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10, ((typeof yaw === 'function' ? yaw(p) : yaw) + TURN) % TURN, { ...sizes, look });
        if (!plot.fits([t], { level, margin })) continue;
        plot.take(t);
        out.push(t);
        return t;
      }
    }
    return null;
  };
  // a great wheel and a tower may stand further out than the rides for children, which come first round the middle
  for (const [kind, sizes, level] of RIDES[size]) {
    if (kind === 'wheel' && !wheel) continue;
    const list = kind === 'wheel' || kind === 'drop' ? all.filter(p => p.d > 25) : all;
    put(kind, sizes, level, { list: list.some(p => p.d < NEAR) ? list : all });
  }
  if (!out.length) return out;
  const rides = [...out];
  if (GATE[size] && gate) {
    // on the way from the road into the park, across it
    const across = Math.atan2(gate.nx, gate.nz) + Math.PI; // its front looks out
    const list = Array.from({ length: 14 }, (_, i) => [0, -8, 8, -16, 16].map(s => ({ x: gate.x + gate.nx * (4 + 3 * i) + gate.nz * s, z: gate.z + gate.nz * (4 + 3 * i) - gate.nx * s }))).flat();
    put('gate', { long: GATE[size] }, 1.2, { list, yaws: [across], margin: 0 });
  }
  // stalls and strings of lamps along the ways between the rides: beside a ride, facing it
  const beside = (d, step) => rides.flatMap((r, k) => Array.from({ length: 8 }, (_, i) => {
    const t = (i * 3 + k) * TURN / 8;
    const reach = Math.hypot(r.w, r.d) / 2 * (Math.max(r.w, r.d) > 26 ? .8 : 1) + d + (i % 3) * step;
    return { x: r.x + Math.cos(t) * reach, z: r.z + Math.sin(t) * reach, of: r };
  }));
  const facing = p => Math.atan2(p.of.x - p.x, p.of.z - p.z);
  for (let i = 0; i < STALLS[size]; i++) put('stall', {}, .8, { list: beside(4, 2).filter((_, k) => k % STALLS[size] === i), yaws: [facing], margin: .3 });
  for (let i = 0; i < STRINGS[size]; i++) {
    const list = beside(3, 1.5).filter((_, k) => (k * 5) % STRINGS[size] === i);
    if (!put('lights', { long: 24 }, 2.5, { list, yaws: [p => facing(p), p => facing(p) + TURN / 4], margin: 0 })) put('lights', { long: 16 }, 2, { list, yaws: [p => facing(p), p => facing(p) + TURN / 4], margin: 0 });
  }
  return out;
}
