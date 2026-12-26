// Black goats on a slope by the village, mostly in the south: Jeonnam and Gwangju have 2,071 goat farms, more than any other province (Newsis, 15 July 2026).
// ESTIMATED: which village has some, the shares of the other provinces, how many there are and where on the slope they graze.
import { hash } from '../../nature/kit.js';
import { slopeAt } from '../grid.js';
import { grazing } from './calendar.js';
import { lean, open, roomFor, scatter } from './ground.js';
import { animal } from './member.js';

const { cos, PI, sin } = Math;
const SHARE = { 전남: .22, 광주: .15, 경남: .13, 전북: .11, 경북: .08, 충북: .06, 충남: .05, 강원: .05, 제주: .03 };
const APART = 2.9;
const TRIES = 16;

export const goatShare = town => SHARE[town?.sido] ?? .02;

/** The goats of a village, or null when it has none */
export function goatHerd(v, town) {
  const [i, j] = [Math.round(v.x), Math.round(v.z)];
  if (hash(i, j, 91) >= goatShare(town)) return null;
  const n = 5 + Math.floor(9 * hash(i, j, 92));
  const room = roomFor(n, APART);
  return {
    key: `goats:${v.key}`, x: v.x, z: v.z, r: v.r + 60 + room, seen: 220,
    state: (day, hour, sun) => (grazing('goat', day) && hour > sun.rise && hour < sun.set ? 'day' : ''),
    * place(_, put, env) {
      const turn = hash(i, j, 93) * 2 * PI;
      for (let k = 0; k < TRIES; k++) {
        const a = turn + k * 2.4;
        const d = v.r + room + 45 * (k / TRIES);
        const [x, z] = [v.x + d * cos(a), v.z + d * sin(a)];
        yield;
        const { rise } = slopeAt(env, x, z, 8);
        if (!(rise > .08 && rise < .36) || !open(env, x, z, room, [1, 2, 11, 12])) continue;
        for (const [gx, gz] of scatter(x, z, room, n, APART, i + j)) {
          const plane = open(env, gx, gz, 1, [1, 2, 11, 12]) && lean(env, gx, gz, 2.6, { steep: .42, off: .2 });
          if (plane) put(animal('goat', { x: gx, z: gz, ...plane }, i * 3 + Math.round(gx * 7 + gz * 13)));
          yield;
        }
        return [];
      }
      return [];
    },
  };
}
