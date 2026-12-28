// Fountains that rise and sink, boats and pontoons that rock at their moorings.
//   Fountains: public/grounds/standing/fountains.js says when they run. ESTIMATED: the play of the jets, how far a boat moves: a harbour is calm, more so than the sea outside.
import { hash } from '../../../nature/kit.js';
import { floats, moored } from '../../shore/float.js';
import { bow, jet, stateOf } from '../../standing/fountains.js';
import { sample } from '../clock.js';
import { frameOf, planOf } from '../plan.js';
import { about, aroundX, aroundZ, pose, times } from '../poses.js';

const { PI, max, round, sin } = Math;
const PLAY = 24;     // seconds of a figure
const RUNNING = 2;   // what stateOf() calls it

/** Height of the jets of a ring as a share, from ring to ring a little later */
const rising = (t, ring, k) => {
  const a = 2 * PI * t / PLAY - ring * .9;
  return max(.12, .66 + .24 * sin(a) + .1 * sin(3 * a + k));
};

export const fountain = {
  reach: 170, fine: 24, idle: 'run', cost: { corners: 1000, parts: 16, texels: 300 },
  mode: (_, clock) => (stateOf(clock.day, clock.hour) === RUNNING ? 'run' : null),
  plan(site, mode, place) {
    const { jets, bows } = place.water;
    const rings = [...new Set(jets.map(j => j.ring))];
    const draws = new Map();
    const drawOf = (high, thick) => {
      const key = `${high} ${thick}`;
      if (!draws.has(key)) draws.set(key, far => jet(far, 0, 0, 0, high, thick));
      return draws.get(key);
    };
    return planOf({
      ...frameOf(place), cycle: PLAY, reach: site.r + site.high + 1,
      tracks: [
        ...rings.map((ring, k) => ({ path: sample(PLAY, 48, t => pose([0, 0, 0], times(aroundX(.02 * sin(2 * PI * t / PLAY * 5)), aroundZ(.02 * sin(2 * PI * t / PLAY * 4))), rising(t, ring, k))) })),
        { path: sample(PLAY, 48, t => pose([0, 0, 0], [0, 0, 0, 1], .9 + .1 * sin(2 * PI * t / PLAY * 6))) },
      ],
      parts: [
        ...jets.map(({ at, high, thick, ring }) => ({ draw: drawOf(high, thick), track: rings.indexOf(ring), at })),
        // bows start at the height of the water
        ...(bows.length ? [{ track: rings.length, at: [0, bows[0].b[1], 0], draw: far => bows.forEach(({ a, b, high }) => bow(far, [a[0], a[1] - b[1], a[2]], [b[0], 0, b[2]], high)) }] : []),
      ],
    });
  },
};

const ROCK = { cycle: 28, roll: .028, pitch: .009, heave: .035 };

export const boat = {
  reach: 170, fine: 42, idle: 'float', cost: { corners: 480, parts: 1, texels: 130 },
  mode: () => 'float',
  plan(site, mode, place) {
    const { cycle, roll, pitch, heave } = ROCK;
    const middle = [site.long * .45, 0, 0];
    const small = Math.min(1.3, 6 / site.long); // a small one moves more
    return planOf({
      ...frameOf(place), cycle, reach: site.long + 6,
      tracks: [{
        path: sample(cycle, 56, t => {
          const a = 2 * PI * t / cycle;
          return about(middle, times(aroundX(roll * small * (.7 * sin(8 * a) + .3 * sin(7 * a))), aroundZ(pitch * small * sin(6 * a))), [0, heave * (.6 * sin(5 * a) + .4 * sin(3 * a)), 0]);
        }),
      }],
      parts: [{ draw: (far, near) => moored(far, near, site), shift: hash(round(site.x), round(site.z), 893) }],
    });
  },
};

const MOST = 9; // stretches of a pontoon that moves: a long one lies too still to be seen moving

export const pontoon = {
  reach: 120, fine: 60, idle: 'float', cost: { corners: 330, parts: 1, texels: 60 },
  mode: site => (site.stations.length <= MOST ? 'float' : null),
  plan(site, mode, place) {
    const { cycle } = ROCK;
    return planOf({
      ...frameOf(place), cycle, reach: site.r + 2,
      tracks: [{ path: sample(cycle, 28, t => pose([0, .02 * sin(2 * PI * t / cycle * 4) + .008 * sin(2 * PI * t / cycle * 3), 0])) }],
      parts: [{ draw: (far, near) => floats(far, near, site), shift: hash(round(site.x), round(site.z), 893) }],
    });
  },
};
