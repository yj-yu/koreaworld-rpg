// On the roof of a bath house: the chimney of the boiler, as every public bath had one, and the tower that cools the water of the air conditioning, with a tank.
//   ESTIMATED: that the chimney still stands, its height (5.5 to 8 m over the roof) and where on the roof it is.
import { hash, tint } from '../../nature/kit.js';

const BRICK = [.55, .3, .23];
const PLASTER = [.8, .78, .73];
const STEEL = [.68, .7, .71];
const DARK = [.2, .21, .22];
const SIDES = 7;

const inside = (x, z, P) => {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c;
  }
  return c;
};
/** Whether a circle lies on the roof */
export const onRoof = (P, x, z, r) => inside(x, z, P) && Array.from({ length: 8 }, (_, k) => k / 4 * Math.PI).every(a => inside(x + r * Math.cos(a), z + r * Math.sin(a), P));

/** Places of the chimney and the cooler on a roof, in world metres: { chimney: [x, z] or null, cooler: [x, z] or null, tall } */
export function roofPlan({ house, seed }, wall) {
  const along = [wall.nz, -wall.nx];
  const spot = (u, v, r) => {
    const [x, z] = [wall.x + along[0] * u - wall.nx * v, wall.z + along[1] * u - wall.nz * v];
    return onRoof(house.P, x, z, r) ? [x, z] : null;
  };
  const find = (r, order) => {
    for (const v of [9, 7, 5, 3.4, 12]) for (const u of order) {
      const p = spot(u, v, r);
      if (p) return p;
    }
    return null;
  };
  const side = hash(seed, 11) < .5 ? 1 : -1;
  const chimney = find(.9, [side * 5, side * 3, 0]);
  const cooler = find(1.5, [-side * 5, -side * 3, 0].filter(u => !chimney || Math.hypot(wall.x + along[0] * u - chimney[0], wall.z + along[1] * u - chimney[1]) > 2 || u));
  const apart = chimney && cooler && Math.hypot(chimney[0] - cooler[0], chimney[1] - cooler[1]) < 2.6;
  return { chimney, cooler: apart ? null : cooler, tall: 5.5 + 2.5 * hash(seed, 12) };
}

export function buildChimney(far, near, tall, seed) {
  const brick = hash(seed, 13) < .6;
  const col = brick ? BRICK : PLASTER;
  far.bar([0, -.2, 0], [0, tall, 0], .55, .4, SIDES, col);
  far.bar([0, tall - .35, 0], [0, tall, 0], .5, .5, SIDES, tint(col, .8), 2);
  far.bar([0, tall, 0], [0, tall + .02, 0], .3, .3, SIDES, DARK, 1);
  for (const y of [tall * .35, tall * .68]) near.bar([0, y, 0], [0, y + .1, 0], .55 - .15 * y / tall + .05, .55 - .15 * y / tall + .05, SIDES, STEEL, 2);
  for (let y = .5; y < tall - .5; y += .6) near.box(0, y, .55 - .15 * y / tall + .06, .4, .05, .05, DARK, { bottom: true });
}

export function buildCooler(far, near) {
  for (const [x, z] of [[-.9, -.7], [.9, -.7], [.9, .7], [-.9, .7]]) near.box(x, -.1, z, .12, .5, .12, DARK);
  far.box(0, .38, 0, 2.1, 1.5, 1.7, STEEL, { bottom: true });
  far.bar([0, 1.88, 0], [0, 2.2, 0], .66, .72, 8, tint(STEEL, .9)).bar([0, 2.1, 0], [0, 2.12, 0], .68, .68, 8, DARK, 1);
  // louvres on two sides
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) near.box(0, .55 + i * .3, e * .87, 1.8, .07, .05, tint(STEEL, .6), { bottom: true });
}
