// Soccer in the sizes amateurs play it: eleven a side on a full pitch, eight on a small one (KFA rules for eight a side: 62 to 68 m by 46 to 50 m), five on a
// futsal court, three on the smallest. One loop of twelve beats is an attack of each side: the keeper throws out, three passes, a shot, the other keeper has it.
//   In every second game the third touch is a throw-in. Everybody goes with the ball as a line does: ESTIMATED, a third of the way the ball goes.
import { hash } from '../../../../../nature/kit.js';
import { pathOf } from '../../../sport/play.js';
import { BEATS, beats, clamp, meet, relax, toward } from '../script.js';

const { abs, floor, hypot, sign } = Math;
const BEAT = 2.6; // seconds from touch to touch
const FAST = 4.2; // metres a second on the average of a beat: amateurs
const HALF = BEATS / 2;

/** Lines of a side from its goal: [share of the length from the middle, shares of the width] */
const LINES = {
  11: [[-.47, [0]], [-.27, [-.34, -.11, .11, .34]], [-.07, [-.38, -.13, .13, .38]], [.1, [-.13, .13]]],
  8: [[-.47, [0]], [-.26, [-.28, 0, .28]], [-.06, [-.32, 0, .32]], [.1, [.05]]],
  5: [[-.46, [0]], [-.24, [-.2, .2]], [.06, [-.25, .25]]],
  3: [[-.45, [0]], [-.12, [-.2]], [.06, [.22]]],
};
export const sideFor = long => (long >= 80 ? 11 : long >= 52 ? 8 : long >= 27 ? 5 : 3);

/** The ball on its way along the pitch, share of the length, in the first half of the loop; the other half is the same the other way */
const PROGRESS = [-.42, -.28, -.05, .16, .32, .42];
const LINE_OF = [0, 1, 2, 2, 3]; // who has it, by the lines above
const ballAt = k => (k < HALF ? PROGRESS[k] : -PROGRESS[k - HALF]);

/** roles: { sides: [role, role], keeper: role or null }, referee: role or null */
export function soccer({ long, wide, seed, roles, referee = null, name = 'soccerBall' }) {
  const lines = LINES[sideFor(long)];
  const draw = (...n) => hash(seed, ...n);
  const team = [0, 1].flatMap(side => lines.flatMap(([hu, row], line) => row.map(hv => ({ side, line, hu, hv }))));
  const holder = [];
  for (let k = 0; k < BEATS; k++) {
    const side = +(k >= HALF);
    const step = k % HALF;
    const able = step === HALF - 1
      ? team.map((_, i) => i).filter(i => team[i].side !== side && !team[i].line)
      : team.map((_, i) => i).filter(i => team[i].side === side && team[i].line === Math.min(LINE_OF[step], lines.length - 1) && i !== holder[k - 1]);
    const any = able.length ? able : team.map((_, i) => i).filter(i => team[i].side === side && team[i].line && i !== holder[k - 1]);
    holder.push(any[floor(draw(k, 3) * any.length)]);
  }
  const throwing = draw(1, 5) < .5 ? 2 : -9; // the beat at which the ball is out
  if (throwing > 0) holder[throwing + 1] = holder[throwing] = team.findIndex(p => p.side === 0 && p.line === Math.min(2, lines.length - 1) && abs(p.hv) > .15);
  const touch = sign(team[holder[2]].hv || 1);

  const [halfLong, halfWide] = [long / 2 - .5, wide / 2 - .5];
  const natural = ({ side, line, hu, hv }, i, k) => {
    const s = side ? -1 : 1;
    const attack = +(k >= HALF) === side;
    const u = line ? s * hu + .34 * ballAt(k) + (attack ? .04 * s : 0) : s * hu + .02 * ballAt(k);
    const shot = k % HALF === HALF - 2 && holder[k] === i;
    const across = s * hv + (line ? .05 * team[holder[k]].hv * (team[holder[k]].side ? -1 : 1) + .07 * (draw(i, k, 7) - .5) : 0);
    return [clamp((shot ? s * .34 : u) * long, -halfLong, halfLong), clamp(across * wide, -halfWide, halfWide)];
  };
  const ways = team.map((p, i) => beats(k => natural(p, i, k)));
  if (throwing > 0) for (const k of [throwing, throwing + 1]) ways[holder[k]][k] = [-.02 * long, touch * (wide / 2 + .35)];
  // the nearest of the other side goes to the one with the ball, between him and the goal
  for (let k = 0; k < BEATS; k++) {
    const has = team[holder[k]];
    if (!has.line || k === throwing || k === throwing + 1) continue;
    const [u, v] = ways[holder[k]][k];
    const goal = [(has.side ? -1 : 1) * long / 2, 0];
    const d = hypot(goal[0] - u, goal[1] - v) || 1;
    let best = -1;
    let least = Infinity;
    team.forEach((p, i) => {
      const away = hypot(ways[i][k][0] - u, ways[i][k][1] - v);
      if (p.side !== has.side && p.line && away < least) [best, least] = [i, away];
    });
    if (least < 14) ways[best][k] = [u + (goal[0] - u) / d * 2, v + (goal[1] - v) / d * 2];
  }
  if (referee) ways.push(beats(k => [clamp(.8 * ballAt(k) * long, -.4 * long, .4 * long), .17 * wide]));
  relax(ways, FAST * BEAT, (i, k) => holder[k] === i);

  const body = k => ways[holder[k]][k];
  const acts = beats(k => {
    if (k === throwing) return 'gather';
    if (k === throwing + 1) return 'throwIn';
    if (!team[holder[k]].line) return k % HALF ? 'clasp' : 'hurl';
    return k % HALF === HALF - 2 ? 'kick' : 'sidefoot';
  });
  const after = k => (holder[(k + 1) % BEATS] === holder[k] ? [0, 0] : body((k + 1) % BEATS));
  const looks = beats(k => (acts[k] === 'clasp' ? toward(body(k), body((k + BEATS - 1) % BEATS)) : k === throwing ? (touch > 0 ? Math.PI : 0) : toward(body(k), after(k))));
  const at = beats(k => meet(body(k), looks[k], acts[k]));
  const path = beats(k => {
    if (acts[k] === 'clasp' || acts[k] === 'gather') return pathOf('carry');
    if (acts[k] === 'hurl') return pathOf('fly', 2.4);
    if (acts[k] === 'throwIn') return pathOf('fly', 1.6);
    return pathOf('fly', acts[k] === 'kick' ? 1.2 : draw(k, 9) < .3 ? 2 : .1);
  });
  const people = ways.map((way, i) => {
    const p = team[i];
    const idle = p && !p.line ? 'keeperReady' : 'footReady';
    return {
      role: !p ? referee : p.line || !roles.keeper ? roles.sides[p.side] : roles.keeper, at: way, side: p?.side,
      yaw: beats(k => (holder[k] === i ? looks[k] : toward(way[k], at[k]))), act: beats(k => (holder[k] === i ? acts[k] : idle)),
    };
  });
  return { beat: BEAT, people, balls: [{ name, at, path }], still: [] };
}
