// Basketball at one basket: three against three (FIBA 3x3 is played on half a court like this), or one or two who practise their shot.
//   The attack goes round the arc, drives and shoots; the rebound is brought out beyond the arc before the next one, as street rules have it. ESTIMATED.
// Places are told from the ring: a metres out into the court, b across.
import { hash } from '../../../../../nature/kit.js';
import { pathOf } from '../../../sport/play.js';
import { beats, clamp, meet, relax, toward } from '../script.js';

const { hypot, min } = Math;
const RIM = 3.05;
const BEAT = 1.6;
const FAST = 3.4;

/** What happens on the beats: [who (0 to 2 attack, 3 to 5 defend), a, b, act, path, height], a and b in shares of the arc */
const ATTACK = [
  [0, 1.12, 0, 'dribble', 'dribble'], [0, 1.02, .3, 'chestPass', 'fly', .2], [1, .75, .85, 'chestPass', 'fly', .2], [0, 1.08, .1, 'chestPass', 'fly', .3],
  [2, .8, -.8, 'dribble', 'dribble'], [2, .34, -.22, 'jumpShot', 'fly', .7], null, [4, .22, .12, 'rebound', 'carry'],
  [4, .62, .5, 'dribble', 'dribble'], [4, 1.05, .62, 'chestPass', 'fly', .3], [3, 1.25, .1, 'chestPass', 'fly', .2], [0, 1.4, -.35, 'dribble', 'dribble'],
];
const PRACTICE = [
  [0, .8, .1, 'jumpShot', 'fly', 1.3], null, [0, .15, .2, 'rebound', 'carry'], [0, .3, .5, 'dribble', 'dribble'], [0, .6, .75, 'dribble', 'dribble'], [0, .72, .6, 'dribble', 'carry'],
  [0, .72, .6, 'jumpShot', 'fly', 1.3], null, [0, .15, -.2, 'rebound', 'carry'], [0, .35, -.45, 'dribble', 'dribble'], [0, .65, -.4, 'dribble', 'dribble'], [0, .8, .1, 'dribble', 'carry'],
];
/** Where the attackers wait, in the same shares */
const SPOTS = [[1.15, .05], [.8, .9], [.78, -.88]];

/** ring: [u, v] of the basket, way: the direction along u in which its end line lies, reach: metres from the ring to the end of the free court, wide: of the court */
export function hoops({ ring, way, reach, wide, seed, roles, alone = false }) {
  const arc = min(6.75, wide / 2 / .95, reach / 1.45);
  const mirror = hash(seed, 11) < .5 ? -1 : 1;
  const place = (a, b) => [ring[0] - way * a * arc, clamp(b * arc * mirror, -wide / 2 + .4, wide / 2 - .4)];
  const script = alone ? PRACTICE : ATTACK;
  const count = alone ? 1 : 6;
  const holder = beats(k => (script[k] ? script[k][0] : -1));
  const ways = Array.from({ length: count }, (_, i) => beats(k => {
    if (holder[k] === i) return place(script[k][1], script[k][2]);
    if (i < 3) return alone ? null : place(SPOTS[i][0] + .1 * (hash(seed, i, k) - .5), SPOTS[i][1] + .1 * (hash(seed, k, i) - .5));
    return null;
  }));
  if (alone) ways[0] = ways[0].map((p, k) => p || place(.4, [.2, -.2][+(k > 5)]));
  else {
    // each of the defenders stays between his man and the ring
    for (let i = 3; i < 6; i++) for (let k = 0; k < ways[i].length; k++) ways[i][k] ||= ways[i - 3][k].map((v, j) => ring[j] + (v - ring[j]) * (holder[k] === i - 3 ? .74 : .66));
  }
  relax(ways, FAST * BEAT, (i, k) => holder[k] === i, 1.05);
  const after = k => (k + 1) % ways[0].length;
  const looks = beats(k => {
    if (holder[k] < 0) return 0;
    const body = ways[holder[k]][k];
    if (script[k][3] === 'jumpShot' || script[k][3] === 'rebound') return toward(body, ring);
    const to = holder[after(k)];
    return to < 0 || to === holder[k] ? toward(body, ring) : toward(body, ways[to][after(k)]);
  });
  const at = beats(k => (holder[k] < 0 ? [ring[0], ring[1], RIM + .05] : meet(ways[holder[k]][k], looks[k], script[k][3])));
  const path = beats(k => (script[k] ? pathOf(script[k][4], script[k][5] || 0) : pathOf('fly')));
  const people = ways.map((w, i) => ({
    role: roles[i < 3 ? 0 : 1], at: w, side: +(i > 2), cycle: 1.4,
    yaw: beats(k => (holder[k] === i ? looks[k] : hypot(at[k][0] - w[k][0], at[k][1] - w[k][1]) > .3 ? toward(w[k], at[k]) : toward(w[k], ring))),
    act: beats(k => (holder[k] === i ? script[k][3] : i > 2 && holder[k] < 3 && holder[k] >= 0 ? 'guard' : 'hoopReady')),
  }));
  return { beat: BEAT, people, balls: [{ name: 'basketball', at, path }], still: [] };
}
