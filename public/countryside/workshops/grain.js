// Rice processing complex: a pair of steel silos and the bucket elevator between them, which lifts the grain into both. The bags beside it are those of the towns.
// ESTIMATED: sizes. Silos of 5 m across and 7 m to the eaves hold some 80 t of paddy each, those of a small cooperative.
import { tint } from '../../nature/kit.js';
import { CONCRETE, DARK, STEEL } from '../town/forms.js';
import { lathe } from '../yard/parts.js';

const ZINC = [.7, .73, .74];
const R = 2.35;
const EAVES = 7;
const SIDES = 12;

export function silos(h) {
  const { far, near } = h;
  for (const e of [-1, 1]) {
    const x = e * 2.95;
    lathe(far, x, 0, 0, [[R, .3], [R, EAVES], [.35, EAVES + 1.35], [.35, EAVES + 1.6], [0, EAVES + 1.62]], SIDES, [ZINC, tint(ZINC, .92), tint(ZINC, .8), ZINC]);
    far.bar([x, -h.drop - .1, 0], [x, .3, 0], R + .12, R + .12, SIDES, CONCRETE, 1);
    // rings that hold the corrugated sheet together, and the eaves
    for (const y of [1.6, 3, 4.4, 5.8]) near.bar([x, y, 0], [x, y + .08, 0], R + .06, R + .06, SIDES, tint(ZINC, .78));
    near.bar([x, EAVES - .05, 0], [x, EAVES + .05, 0], R + .14, R + .14, SIDES, tint(ZINC, .85), 2);
    // ladder up the front, door at its foot
    for (const s of [-.2, .2]) near.bar([x + s - e * .9, .4, R - .05], [x + s - e * .9, EAVES + .2, R - .05], .03, .03, 3, STEEL);
    for (let i = 0; i < 11; i++) near.box(x - e * .9, .7 + i * .58, R - .07, .4, .04, .04, STEEL, { bottom: true });
    near.box(x + e * .5, .32, R - .12, .8, 1.5, .2, [.3, .45, .4], { bottom: true });
    h.solid(x, 0, R + .15, EAVES);
    // the pipe from the head of the elevator down into the roof
    far.bar([e * .2, 10.1, -.9], [x - e * .1, EAVES + 1.45, 0], .13, .13, 5, tint(ZINC, .85), 2);
  }
  // elevator: two legs side by side between the silos, the drive in its head, a platform with a rail below
  for (const x of [-.24, .24]) far.box(x, -h.drop, -.9, .28, 9.9 + h.drop, .4, [.32, .5, .44]);
  far.box(0, 9.7, -.9, .95, .8, .6, [.28, .45, .4], { bottom: true, taper: .85 });
  near.box(0, 9.3, -.35, 1.3, .06, 1, DARK, { bottom: true });
  for (const x of [-.6, .6]) near.bar([x, 9.3, .1], [x, 10.2, .1], .03, .03, 3, [.86, .7, .16]);
  near.box(0, 10.15, .1, 1.24, .05, .05, [.86, .7, .16], { bottom: true });
  near.box(.62, 9.95, -.9, .4, .32, .32, DARK, { bottom: true }); // motor
  far.box(0, -h.drop, -.7, 1.1, .8 + h.drop, 1, [.3, .46, .42]);
  h.solid(0, -.7, .5, 9.5);
}
