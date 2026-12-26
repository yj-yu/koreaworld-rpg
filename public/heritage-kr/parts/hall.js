// One timber building put together from roof.js and timber.js: posts on stones, a floor or a stone terrace, walls bay by bay, a roof.
// Used by the pavilions, the shrine gates, the shelters over steles and the gates of schools. Generator: yields between pieces of work.
//   P: { far, near, out, at } of a kind's make(), with the sculpts already placed in the frame of the site
//   spec: { w, d         plan between the corner posts, metres
//           nx, nz       bays along the front and along the side
//           terrace      height of a stone terrace over the highest ground; without it the posts stand on single stones
//           floor        height of a wooden floor over the highest ground (0: none), tall floors get a stair at the back
//           high         from the floor to the beam
//           fill         (side, bay) => 'open' | 'rail' | 'door' | 'wall' | 'grille' ; side 0 front, 1 right, 2 back, 3 left
//           room         [x0, x1, z0, z1] of a room inside, or null
//           roof         { form: 'half' | 'gable' | 'hip' | 'thatch' | 'tent', over, rise, lift }
//           wood, trim   colours of the posts and of the boards along the eaves; square: square posts
//           wings        colour of the carved brackets, if any }
import { floor as boards, along, around, between, bracket, door, footing, grille, lintel, outline, plaster, polygon, post, railing, stair, WOOD } from './timber.js';
import { tentRoof, thatchRoof, tiledRoof } from './roof.js';
import { GRANITE, courses, worn } from '../stone.js';
import { tint } from '../../nature/kit.js';
const { PI, hypot, max, min, round } = Math;

/** Highest and lowest ground under a rectangle in the frame of the site, never under the frame's own zero. */
export function levels(at, w, d) {
  let high = 0, low = 1e9;
  for (const i of [-1, -.5, 0, .5, 1]) for (const j of [-1, 0, 1]) {
    const g = at.ground(i * w / 2, j * d / 2);
    high = max(high, g); low = min(low, g);
  }
  return { high, low };
}

/** Stone terrace with coursed faces, from below the ground to `top`, and a step of stone before it. */
export function terrace({ far, near, at }, w, d, top, seed) {
  const { low } = levels(at, w, d), foot = min(0, low) - .4;
  far.box(0, foot, 0, w, top - foot, d, worn(GRANITE, seed, 5), { top: tint(GRANITE, .95) });
  const face = top - at.ground(0, d / 2), rows = max(1, round((face + .3) / .32));
  courses(near, top - face - .3, face + .3, w, d / 2 + .012, rows, .9, GRANITE, seed);
  steps({ far, at }, 0, d / 2, top, 1.1, seed);
}

/** Stone steps from a height down to the ground in front of z. */
export function steps({ far, at }, x, z, top, wide, seed, most = 5) {
  const n = min(most, round((top - at.ground(x, z + .5)) / .24));
  for (let i = 1; i < n; i++) {
    const v = z + (i - .5) * .28, foot = min(at.ground(x, v), at.ground(x, v + .3)) - .3;
    far.box(x, foot, v, wide, max(.32, top - i * .24 - foot), .28, worn(GRANITE, seed, i + 30));
  }
}

/** The posts of a plan: its corners and the bay lines between them. */
function bays(corners, count) {
  const list = [];
  around(corners, (a, b, side) => {
    const n = count(side);
    for (let bay = 0; bay < n; bay++) list.push({ side, bay, a: between(a, b, bay / n), b: between(a, b, (bay + 1) / n) });
  });
  return list;
}

function fillBay({ far, near }, kind, { a, b }, y, top, wood, gap) {
  if (kind === 'rail') railing(far, a, b, y, { gap, col: wood });
  else if (kind === 'door') { door(far, near, a, b, y, top - .32, { leaves: hypot(b[0] - a[0], b[1] - a[1]) > 1.9 ? 4 : 2, col: wood }); along(far, a, b, top - .32, top - .2, .09, tint(wood, .8)); }
  else if (kind === 'wall') plaster(far, a, b, y, top - .2, { wood });
  else if (kind === 'grille') grille(far, a, b, y, top - .24);
}

// What a walker bumps into: the posts, the room, and a floor too low to pass under.
function block({ out, at }, S, posts, F, top) {
  const { w, d } = S, solid = (u, v, r, y) => out.solid(...at.at(u, v), r, at.y + y);
  for (const [x, z] of posts) solid(x, z, .18, top);
  const cover = (x0, x1, z0, z1, y) => {
    const r = min(x1 - x0, z1 - z0) / 2 * .72, n = max(1, round((x1 - x0) / (r * 2.2))), m = max(1, round((z1 - z0) / (r * 2.2)));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) solid(x0 + (x1 - x0) * (i + .5) / n, z0 + (z1 - z0) * (j + .5) / m, r, y);
  };
  if (S.room) cover(...S.room, top);
  if (S.closed) cover(-w / 2, w / 2, -d / 2, d / 2, top);
  else if (F.y - F.high < 1.6) cover(-w / 2, w / 2, -d / 2, d / 2, F.y);
}

/** Draws the building; returns { floor, top, beam, front }: heights over the frame's zero and the z of the front posts. */
export function* hall(P, spec) {
  const { far, near, at } = P, S = { nx: 1, nz: 1, high: 2.3, floor: 0, wood: WOOD, square: false, thick: .22, seed: 1, fill: () => 'open', ...spec };
  const tent = S.roof.form === 'tent', sides = S.sides || 4, corners = tent ? polygon(sides, S.r) : outline(S.w, S.d);
  if (tent) S.w = S.d = S.r * (sides === 4 ? Math.SQRT2 : 1.9);
  const { high } = levels(at, S.w, S.d), stage = S.terrace !== undefined ? high + S.terrace : null;
  const y = stage !== null ? stage + S.floor : high + S.floor, beam = y + S.high, list = bays(corners, side => tent ? 1 : side % 2 ? S.nz : S.nx);
  if (stage !== null) terrace(P, S.w + S.thick + 1, S.d + S.thick + 1, stage, S.seed);
  yield;
  for (const { a: [x, z] } of list) {
    const g = stage ?? at.ground(x, z), stone = stage !== null ? stage + .1 : g + .22;
    footing(far, x, z, g, stone, S.thick * 1.7, S.seed);
    post(far, x, z, stone, beam, S.thick, S.wood, S.square);
  }
  yield;
  if (S.floor) boards(far, corners.map(([x, z]) => [x * 1.04, z * 1.04]), y);
  const climb = S.floor > 1.2 && !S.closed, way = round((S.nx - 1) / 2);
  for (const b of list) {
    const kind = S.fill(b.side, b.bay), back = b.side === (tent ? sides >> 1 : 2) && b.bay === way;
    lintel(far, b.a, b.b, beam, .22, S.wood);
    fillBay(P, kind, b, S.floor ? y : (stage ?? min(at.ground(...b.a), at.ground(...b.b)) - .2), beam, S.wood, climb && back ? [.25, .75] : null);
  }
  if (climb) stair(near, 0, -(tent ? S.r * Math.cos(PI / sides) : S.d / 2), y, at.ground, { dir: -1 });
  else if (S.floor) steps(P, 0, corners[0][1], y, 1, S.seed);
  yield;
  if (S.room) {
    const [x0, x1, z0, z1] = S.room;
    around([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], (a, b, i) => { fillBay(P, i === 2 ? 'wall' : 'door', { a, b }, y, beam, S.wood); });
    yield;
  }
  if (S.wings) for (const { a: [x, z], side } of list) {
    const front = side % 2 === 0 || !tent && Math.abs(Math.abs(z) - S.d / 2) < .01;
    if (front) bracket(near, x, z, 0, Math.sign(z), beam, S.wings);
  }
  const plan = { w: S.w, d: S.d, r: S.r, sides, y: beam, trim: S.trim, ...S.roof };
  const top = tent ? tentRoof(far, near, plan) : S.roof.form === 'thatch' ? thatchRoof(far, plan) : tiledRoof(far, near, plan);
  block(P, S, list.map(b => b.a), { y, high }, beam);
  yield;
  return { floor: y, beam, top, front: S.d / 2, high, stage };
}
