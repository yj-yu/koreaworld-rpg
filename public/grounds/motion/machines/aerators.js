// Paddle wheels that bring air into the ponds of fish farms (public/grounds/farms/pond.js): the rotors turn on their floats and throw up water behind them.
//   ESTIMATED: a turn in 0.65 s (some 90 in a minute, as such wheels are geared down to), the play of the water.
import { AXLE, rotors, running, spray } from '../../farms/pond.js';
import { sample } from '../clock.js';
import { frameOf, planOf } from '../plan.js';
import { aroundX, pose } from '../poses.js';

const { PI, sin } = Math;
const TURN = .65;
const TURNS = 4; // of a round, so that the water does not beat with the wheel

const waves = [0, 1, 2].map(k => (far, near) => spray(near, 31 * k + 7));

export const aerator = {
  reach: 130, fine: 34, idle: 'run', cost: { corners: 620, parts: 6, texels: 240 },
  mode: (site, clock) => (site.wheels && running(clock.day, clock.hour) ? 'run' : null),
  plan(site, mode, place) {
    return planOf({
      ...frameOf(place), cycle: TURN * TURNS, reach: site.r + 2,
      tracks: [
        { path: sample(TURN * TURNS, 48, t => pose([0, AXLE, 0], aroundX(2 * PI * t / TURN))) },
        { path: sample(TURN * TURNS, 24, t => pose([0, 0, 0], [0, 0, 0, 1], .85 + .1 * sin(2 * PI * t / TURN) + .05 * sin(2 * PI * t / TURN / TURNS * 3))) },
      ],
      parts: place.wheels.flatMap(({ u, v, yaw }, k) => [
        { draw: rotors, track: 0, at: [u, 0, v], turn: yaw, shift: k * .23 },
        { draw: waves[k % 3], track: 1, at: [u, 0, v], turn: yaw, shift: k * .37 },
      ]),
    });
  },
};
