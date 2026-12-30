// Golf: four players and a caddie at a tee or a green, one plays after the other, and the people in the bays of a driving range.
//   Nearly all rounds in Korea are played by four with a caddie and an electric cart. ESTIMATED: where they wait, the seconds from one to the next.
// A tee looks along `dir` (a yaw in the frame of the world, u east, v south); a green has its pin at [u, v].
import { hash } from '../../../../../nature/kit.js';
import { pathOf } from '../../../sport/play.js';
import { beats, meet, sideOn, stand, toward } from '../script.js';

const { PI, cos, sin } = Math;
export const ROUND = 4;
const BEAT = 3.6;
const FLIGHT = 90;  // metres a ball is seen to fly in one beat
const HIGH = 24;

/** Everybody waits, goes to the ball a beat before the own one, plays and goes back. turns: [{ body, yaw, ball, to, path }] */
function taking(turns, homes, watch, act) {
  const at = beats(() => [0, 0, 0]);
  const path = beats(() => pathOf('gone'));
  const people = turns.map((t, j) => {
    const own = 1 + 3 * j;
    at[own - 1] = [...t.ball, t.lies];
    at[own] = [...t.ball, t.lies];
    at[own + 1] = [...t.to, t.lies];
    path[own - 1] = pathOf('fly');
    path[own] = t.path;
    return {
      role: 'golfer', at: beats(k => (k === own || k === own - 1 ? t.body : homes[j])), yaw: beats(k => (k === own || k === own - 1 ? t.yaw : toward(homes[j], watch))),
      act: beats(k => (k === own ? act : k === own - 1 ? 'putt' : 'clubRest')), cycle: 2.4,
    };
  });
  return { beat: BEAT, people, balls: [{ name: 'golfBall', at, path }] };
}

/** half: metres from the middle to a marker. They wait behind the tee on both sides, the caddie nearer */
export function teeing({ dir, seed }) {
  const [ahead, left] = [[sin(dir), cos(dir)], [cos(dir), -sin(dir)]];
  const at = (a, b) => [ahead[0] * a + left[0] * b, ahead[1] * a + left[1] * b];
  const yaw = sideOn(dir);
  const turns = Array.from({ length: ROUND }, (_, j) => {
    const ball = at(-.4 - .5 * hash(seed, j, 71), (hash(seed, j, 72) - .5) * 1.6);
    return { ball, body: stand(ball, yaw, 'drive'), yaw, lies: .05, to: at(FLIGHT, 6 * (hash(seed, j, 73) - .5)), path: pathOf('fly', HIGH) };
  });
  const homes = [at(-3.4, 2.4), at(-4, .9), at(-4.1, -.8), at(-3.3, -2.5)];
  const scene = taking(turns, homes, [0, 0], 'drive');
  const by = at(-2.2, 3.6);
  return { ...scene, still: [{ role: 'caddie', u: by[0], v: by[1], yaw: toward(by, [0, 0]) }], cart: [-7.5, 3.5] };
}

/** far(direction): metres from the pin to the edge of the green in a direction */
export function putting({ pin, far, seed }) {
  const around = (t, d) => [pin[0] + sin(t) * d, pin[1] + cos(t) * d];
  const from = hash(seed, 74) * 2 * PI;
  const turns = Array.from({ length: ROUND }, (_, j) => {
    const t = from + (j + .3 * hash(seed, j, 75)) * PI / 2;
    const ball = around(t, Math.min(1.8 + 3.4 * hash(seed, j, 76), far(t) - 1.2));
    const yaw = sideOn(toward(ball, pin));
    return { ball, body: stand(ball, yaw, 'putt'), yaw, lies: .022, to: pin, path: pathOf('swift') };
  });
  // they wait a step behind their own balls
  const homes = turns.map((t, j) => around(from + (j + .55) * PI / 2, Math.min(6.4, Math.max(3, far(from + (j + .55) * PI / 2) - .5))));
  const by = around(from + PI * .28, 1.3);
  return { ...taking(turns, homes, pin, 'putt'), still: [{ role: 'caddie', u: by[0], v: by[1], yaw: toward(by, pin) }] };
}

/** One bay: the ball lies on the mat at v = 1.2, the range is towards +v. Swings on every second or third beat */
export function practising(u, seed) {
  const yaw = sideOn(0);
  const ball = [u - .3, 1.2];
  const every = 2 + Math.floor(2 * hash(seed, 78));
  const own = Math.floor(12 * hash(seed, 79));
  const body = stand(ball, yaw, 'drive');
  return { role: 'golfer', at: beats(() => body), yaw: beats(() => yaw), act: beats(k => ((k + own) % every ? 'putt' : 'drive')), cycle: 2.5, ball: meet(body, yaw, 'drive') };
}
