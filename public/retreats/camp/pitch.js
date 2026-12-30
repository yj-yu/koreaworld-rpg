// One pitch as its guests have set it up, or the empty ground: gravel within a kerb of logs, or a deck of planks between the trees with its number.
// State words come from ../guests.js: '' nobody; else the hour of the day of the guests, with 'cold' when they heat.
import { hash, tint } from '../../nature/kit.js';
import { deck } from '../../countryside/stream/parts.js';
import { PAPER, PLANK } from '../wood.js';
import { stand } from '../stand.js';
import { fireBowl, firewood, flue, table, tarp } from './gear.js';
import { SIZE, kindOf, tent } from './tent.js';
import { car } from './vehicle.js';

/** Seat by the fire, also for ../live/seats.js: its place in the frame of the pitch */
export const STUMP = { u: -1.05, v: 3.55, high: .36 };

const GRAVEL = [.6, .58, .54];
const KERB = [.42, .33, .24];

/** The number on a short post and the box with the sockets */
function post(h, u, v, number) {
  const y = h.ground(u, v);
  h.near.box(u, y - .2, v, .16, 1, .12, KERB).box(u, y + .8, v, .24, .22, .04, PLANK);
  h.text(String(number), u, v + .024, .08, y + .84, .13, PAPER);
  h.near.box(u + .35, y - .1, v, .26, .8, .2, [.34, .42, .38]);
}

function gravel(h) {
  const { far, near } = h;
  const half = 3.9;
  const n = 3;
  const at = (i, j) => { const [u, v] = [(i / n * 2 - 1) * half, (j / n * 2 - 1) * half]; return [u, h.ground(u, v) + .035, v]; };
  far.mark(1);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) far.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), tint(GRAVEL, .93 + .14 * hash(h.seed, i, j)));
  far.mark();
  for (const [u0, v0, u1, v1] of [[-1, -1, 1, -1], [-1, -1, -1, 1], [1, -1, 1, 1]]) {
    const [a, b] = [[u0 * half, 0, v0 * half], [u1 * half, 0, v1 * half]];
    a[1] = h.ground(a[0], a[2]) + .06;
    b[1] = h.ground(b[0], b[2]) + .06;
    near.bar(a, b, .08, .08, 5, KERB);
  }
}

const tentOf = (seed, winter, onDeck) => (onDeck ? (hash(seed, 1, 415) < .7 ? 'dome' : 'bell') : kindOf(seed, winter));

/** The camp on it. v: the front, where they sit. Everything is laid at the height `y` of the ground or deck */
function camp(h, state, { deckOnly = false, fire }) {
  const { far, near, seed } = h;
  const winter = state.includes('cold');
  const kind = tentOf(seed, winter, deckOnly);
  const evening = state.startsWith('fire');
  const asleep = state.startsWith('sleep');
  const move = (u, v, turn = 0) => {
    const [x, z] = h.point(u, v);
    const y = deckOnly ? h.y : Math.max(h.env.H(x, z), h.y - .5);
    far.at(x, y, z, h.yaw + turn);
    near.at(x, y, z, h.yaw + turn);
  };
  const back = deckOnly ? -.2 : -1.6;
  const side = deckOnly ? 0 : -1.4;
  if (kind === 'tail') car(far, near, seed, side, -2.4, Math.PI, h);
  move(side, back, 0);
  tent(far, near, kind, seed, evening || asleep && hash(seed, 2, 415) < .15);
  h.solid(side, back, SIZE[kind].r * .7, 1.6);
  if (winter && SIZE[kind].flue) flue(far, SIZE[kind].flue);
  if (!deckOnly) {
    if (kind !== 'tail') car(far, near, seed, 2.7, -1.6, hash(seed, 3, 415) < .5 ? 0 : Math.PI, h);
    move(1.6, 2.2);
    if (state.startsWith('day') && !winter || evening && hash(seed, 4, 415) < .4) tarp(far, near, seed);
    if (!asleep) table(far, near, seed, { chairs: 2 + seed % 2, meal: evening || state.startsWith('morning'), lamp: evening });
    move(-1.9, 2.9);
    if (fire && !asleep) {
      fireBowl(far, near, seed, evening);
      move(-2.8, 2.6);
      firewood(near, seed);
      move(STUMP.u, STUMP.v);
      far.bar([0, -.05, 0], [0, STUMP.high - .02, 0], .2, .19, 9, tint(KERB, 1.2), 1);
    }
  } else if (!asleep) {
    move(1.05, 1);
    table(far, near, seed, { chairs: 1, lamp: evening });
  }
  move(0, 0);
}

/** Gravel pitch of a camp site */
export function* pitch(piece, env, out, { state, number, fire }) {
  const h = stand(env, out, piece, { half: [4, 4], fall: 1.1, move: false });
  if (!h) return;
  gravel(h);
  yield;
  post(h, 3.7, 4.1, number);
  yield;
  if (state) camp(h, state, { fire });
}

/** Deck in the wood of a recreational forest: 3.6 m square, on legs */
export function* platform(piece, env, out, { state, number }) {
  const h = stand(env, out, piece, { half: [1.8, 1.8], fall: 1.9, lift: .3 });
  if (!h) return;
  deck(h.far, h.near, 3.6, 3.6, 0, tint(PLANK, 1.1), h.ground);
  h.floor(-1.8, 1.8, 1.8, 0);
  yield;
  post(h, 2.1, 1.6, number);
  yield;
  if (state) camp(h, state, { deckOnly: true });
}

/** Where smoke and flames of a pitch rise, in its frame, for ../live/air.js */
export function airOf(piece, state, { deckOnly = false, fire = false }) {
  const { seed } = piece;
  const winter = state.includes('cold');
  const kind = tentOf(seed, winter, deckOnly);
  const list = [];
  const { flue: mouth } = SIZE[kind];
  if (state && winter && mouth) list.push(['smoke', (deckOnly ? 0 : -1.4) + mouth[0], mouth[1] + 1.25, (deckOnly ? -.2 : -1.6) + mouth[2]]);
  if (!deckOnly && fire && state.startsWith('fire')) list.push(['fire', -1.9, .35, 2.9]);
  return list;
}
