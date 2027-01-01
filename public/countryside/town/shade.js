// Where people wait and rest: the parasol at the crossing, the bench with a roof, the walking frames of old people.
// Sources: parasols at crossings are 2.5 to 5 m wide and 3 to 3.5 m high, fixed to the ground, folded outside the season and in strong wind (guideline of the Ministry of the
//   Interior and Safety, April 2021; asiae.co.kr 2023-03-30 on the small type of 2.5 by 3 m, the one drawn here).
// ESTIMATED: size of the shelter (2.6 by 1.3 m), colours, form of the walking frame, which old people in the country push instead of using a stick.
import { hash, tint } from '../../nature/kit.js';
import { DARK, LAYER, STEEL, WHITE, board, face, post, wheel } from './forms.js';

const { cos, sin, PI } = Math;
const CLOTH = [[.2, .42, .34], [.24, .38, .56], [.78, .5, .24], [.52, .3, .3]];
const SIDES = 8;

/** Point i of eight on a ring */
const ring = (i, r, y) => [cos((i + .5) / SIDES * 2 * PI) * r, y, sin((i + .5) / SIDES * 2 * PI) * r];

export function parasol(h, { open }) {
  const { far, near, seed } = h;
  const col = CLOTH[seed % CLOTH.length];
  post(far, 0, 0, open ? 3.05 : 2.9, .05, h.drop, STEEL, 6);
  near.box(0, 0, 0, .42, .05, .42, tint(STEEL, .75));
  h.solid(0, 0, .16, 2.4);
  if (!open) {
    // folded and laced into its cover
    far.bar([0, 1.25, 0], [0, 1.6, 0], .1, .15, 7, tint(col, .85)).bar([0, 1.6, 0], [0, 3, 0], .15, .07, 7, tint(col, .85), 1);
    for (const y of [1.6, 2.1, 2.55]) near.bar([0, y, 0], [0, y + .06, 0], .18 - .04 * (y - 1.6), .18 - .04 * (y - 1.6), 7, tint(col, .55), 2);
    return;
  }
  const rim = 1.25;
  for (let i = 0; i < SIDES; i++) {
    const [a, b] = [ring(i, rim, 2.5), ring(i + 1, rim, 2.5)];
    const out = [a[0] + b[0], 0, a[2] + b[2]];
    const c = i % 2 ? col : tint(col, 1.12);
    face(far, [a, b, [0, 3.05, 0]], c, [out[0], 3, out[2]]);
    face(near, [a, b, [0, 3, 0]], tint(c, .6), [0, -1, 0]);
    // valance, seen from both sides
    const low = [[a[0], 2.32, a[2]], [b[0], 2.32, b[2]]];
    face(near, [a, b, low[1], low[0]], tint(c, .9), out);
    face(near, [a, b, low[1], low[0]], tint(c, .65), [-out[0], 0, -out[2]]);
    near.bar([0, 2.2, 0], ring(i, rim * .55, 2.74), .02, .02, 3, STEEL);
  }
  near.bar([0, 2.12, 0], [0, 2.26, 0], .08, .08, 6, DARK, 2);
}

export function shelter(h, { sign }) {
  const { far, near, seed } = h;
  const col = CLOTH[(seed >> 2) % CLOTH.length];
  const [w, d] = [1.25, .6];
  for (const a of [-w, w]) {
    post(far, a, -d, 2.15, .05, h.drop, DARK, 4);
    post(far, a, d, 2.4, .05, h.drop, DARK, 4);
    for (const b of [-d, d]) h.solid(a, b, .12, 2.2);
  }
  const roof = y => [[-w - .15, y, -d - .15], [w + .15, y, -d - .15], [w + .15, y + .28, d + .3], [-w - .15, y + .28, d + .3]];
  face(far, roof(2.2), col, [0, 1, 0]);
  face(far, roof(2.13), tint(col, .6), [0, -1, 0]);
  board(far, 0, 2.3, d + .3, 2.8, .24, .06, tint(col, .75));
  h.text(sign, 0, d + .33 + LAYER, .7, 2.33, .17, WHITE);
  // back wall against the wind, bench along it
  board(far, 0, .35, -d, 2.4, 1.5, .05, [.7, .76, .77]);
  for (const x of [-.8, 0, .8]) near.box(x, .35, -d + .04, .05, 1.5, .06, DARK, { bottom: true });
  far.box(0, .4, -.28, 2.2, .06, .42, [.55, .4, .27], { bottom: true });
  for (const x of [-.95, 0, .95]) near.box(x, -h.drop, -.28, .07, .4 + h.drop, .36, DARK);
  for (const x of [-1.08, .02, 1.08]) near.bar([x, .46, -.12], [x, .66, -.12], .02, .02, 4, STEEL).bar([x, .66, -.12], [x, .66, -.42], .02, .02, 4, STEEL, 2);
  // knitted cushions
  for (let i = 0; i < 3; i++) if (hash(seed, i, 42) < .7) near.box(-.6 + i * .55, .46, -.27, .36, .05, .34, [[.72, .3, .34], [.36, .5, .66], [.82, .7, .36]][i]);
  // Keep the back wall solid. Standing up moves the walker .34 m forward
  // from the seat, clear of even a diagonal solid and the .35 m walk radius.
  for (const x of [-.7, 0, .7]) h.solid(x, -.5, .22, .5);
  h.out.bench = { x: h.x, y: h.y, z: h.z, yaw: h.yaw, s: Math.sin(h.yaw), c: Math.cos(h.yaw) };
}

/** A light frame on four small wheels with a box to sit on and carry things in */
export function walker(h) {
  const { far, near, seed } = h;
  const col = [[.56, .2, .26], [.24, .34, .52], [.34, .3, .4]][seed % 3];
  for (const x of [-.2, .2]) {
    for (const z of [-.2, .24]) wheel(near, x, z, .07, .04, 6);
    far.bar([x, .1, .24], [x * 1.05, .92, -.26], .018, .018, 3, STEEL);
    near.bar([x, .1, -.2], [x, .45, .02], .018, .018, 3, STEEL);
  }
  far.box(0, .28, .04, .38, .24, .36, col, { bottom: true, taper: 1.06 });
  near.box(0, .52, .04, .42, .04, .38, DARK);
  near.bar([-.21, .92, -.26], [.21, .92, -.26], .025, .025, 5, DARK, 2);
}
