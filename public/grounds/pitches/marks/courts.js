// Lines of the courts: [{ points, closed }] round the middle of a court, its length along u.
//   Rules: ITF rule 1 with its plan, FIBA article 2, BWF law 1, FIVB rule 1. Jokgu and gateball: outline by the rules, the rest ESTIMATED.
import { arc } from '../../drape.js';
import { box, open, ring } from './fields.js';

const { PI } = Math;
const across = (u, wide) => open([u, -wide / 2], [u, wide / 2]);

function tennis(long, wide) {
  const single = 8.23 / 2;
  return [
    box(long, wide), open([-long / 2, -single], [long / 2, -single]), open([-long / 2, single], [long / 2, single]),
    across(-6.4, 8.23), across(6.4, 8.23), open([-6.4, 0], [6.4, 0]),
    open([long / 2, 0], [long / 2 - .1, 0]), open([-long / 2, 0], [-long / 2 + .1, 0]),
  ];
}

/** Metres from the end line to the middle of the ring of the basket */
export const BASKET = 1.575;

/** k: size against the full court. half: only one basket, at +u */
function basketball(long, wide, half) {
  const k = wide / 15;
  const at = long / 2 - BASKET * k;
  const [far, side] = [6.75 * k, wide / 2 - .9 * k];
  const turn = Math.asin(side / far);
  const end = [
    open([long / 2, -2.45 * k], [long / 2 - 5.8 * k, -2.45 * k], [long / 2 - 5.8 * k, 2.45 * k], [long / 2, 2.45 * k]),
    open(...arc(long / 2 - 5.8 * k, 0, 1.8 * k, PI / 2, PI * 1.5, 16)),
    open([long / 2, side], ...arc(at, 0, far, PI - turn, PI + turn, 26), [long / 2, -side]),
  ];
  if (half) return [box(long, wide), ...end];
  return [box(long, wide), across(0, wide), ring(0, 0, 1.8 * k, 16), ...end, ...end.map(m => ({ points: m.points.map(([u, v]) => [-u, -v]) }))];
}

function badminton(long, wide) {
  const single = 5.18 / 2;
  return [
    box(long, wide), open([-long / 2, -single], [long / 2, -single]), open([-long / 2, single], [long / 2, single]),
    ...[-1, 1].flatMap(e => [across(e * 1.98, wide), across(e * (long / 2 - .76), wide), open([e * 1.98, 0], [e * long / 2, 0])]),
  ];
}

const volleyball = (long, wide) => [box(long, wide), across(0, wide), across(-3, wide), across(3, wide)];
const beach = (long, wide) => [box(long, wide)];
const jokgu = (long, wide) => [box(long, wide), across(0, wide)];
/** The line of play and the outer line a metre outside it */
const gateball = (long, wide) => [box(long, wide), box(long + 2, wide + 2)];

export const COURT_MARKS = { tennis, basketball, badminton, volleyball, beach, jokgu, gateball };
/** Width of the lines by the same rules */
export const COURT_LINE = { tennis: .05, basketball: .05, badminton: .04, volleyball: .05, beach: .05, jokgu: .05, gateball: .04 };
/** A court that is too short for two baskets: a square of about half a court */
export const isHalf = (kind, long, wide) => kind === 'basketball' && long / wide < 1.35;
/** A net across the middle: [height at the posts, in the middle, foot of the net, metres of the posts outside the side line] */
export const NETS = {
  tennis: [1.07, .914, .05, .914], badminton: [1.55, 1.524, .79, 0], volleyball: [2.43, 2.43, 1.43, .7], beach: [2.43, 2.43, 1.43, .8],
  jokgu: [1.05, 1.05, .2, .5], // ESTIMATED
};
