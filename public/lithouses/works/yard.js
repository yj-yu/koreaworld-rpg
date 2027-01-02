// Things of a farmyard and a quay from the works: sauce jars, a treadle mill, sheaves of millet, stepping stones, a flag, a wooden horse, a loom. Real sizes in
// metres with the foot at y = 0; ESTIMATED: every shape, after how such things are built in general. The same shape stands in a garden and, small, on a table inside.
import { dice } from '../../museums/forms.js';
const { cos, PI, sin } = Math;
const CLAY = [.3, .18, .12], WOOD = [.45, .33, .22], DARK = [.3, .22, .16], STRAW = [.72, .6, .36], STONE = [.56, .55, .52], LINEN = [.9, .88, .82];

function jar(F, x, z, h, i) {
  const c = CLAY.map(v => v * (.85 + .4 * dice(i, 3))), b = h * .39;
  F.as('jade').on({ x, z }, () => F.lathe([[0, 0], [b * .62, 0, 1], [b * .86, h * .24], [b, h * .55], [b * .9, h * .78], [b * .66, h * .9], [b * .7, h * .95, 1]], c, { seg: 14 })
    .lathe([[b * .78, h * .94], [b * .8, h * .97], [b * .5, h * 1.02], [b * .12, h * 1.04], [b * .13, h * 1.09], [0, h * 1.1]], c, { seg: 14 }));
}
export function jars(F) {
  F.as('stone').box(0, -.4, 0, 2.9, .62, 1.9, STONE);
  for (let i = 0; i < 11; i++) F.box(-1.3 + i * .26, .2, .96, .25, .06, .1, STONE.map(v => v * (.8 + .3 * dice(i, 1)))); // a kerb of field stones
  const row = [[-1, -.5, .95], [-.2, -.52, .88], [.62, -.5, .92], [1.18, -.42, .6], [-1.05, .28, .5], [-.5, .3, .56], [.05, .32, .42], [.5, .34, .5], [.98, .3, .36]];
  F.on({ y: .22 }, () => row.forEach(([x, z, h], i) => jar(F, x, z, h, i)));
}

export function pestle(F) {
  F.as('wood').tube([[-1.15, .42, 0], [.1, .5, 0], [.9, .52, 0]], [.1, .11, .12], WOOD, { seg: 8 }); // a forked beam on its pivot, trodden by two
  for (const e of [-1, 1]) F.tube([[.8, .52, 0], [1.25, .4, e * .2], [1.75, .3, e * .3]], [.1, .08, .07], WOOD, { seg: 7 }).box(1.72, .32, e * .3, .34, .05, .2, WOOD);
  for (const e of [-1, 1]) F.box(.45, -.1, e * .26, .16, .72, .12, DARK);
  F.tube([[.45, .5, -.34], [.45, .5, .34]], .04, DARK, { seg: 6 }).tube([[-1.06, .5, 0], [-1.06, -.02, 0]], [.07, .09], DARK, { seg: 8 });
  F.as('stone').on({ x: -1.06 }, () => F.lathe([[.34, -.2], [.4, .02], [.36, .1, 1], [.2, .09], [.1, -.02], [0, -.04]], STONE, { seg: 14 }));
  F.as('wood').tube([[1.2, -.1, -.62], [1.2, 1.15, -.62]], .04, DARK, { seg: 6 }).tube([[1.2, -.1, .62], [1.2, 1.15, .62]], .04, DARK, { seg: 6 }).tube([[1.2, 1.1, -.66], [1.2, 1.1, .66]], .035, WOOD, { seg: 6 });
}

/** Millet stalks tied below the ears and spread at the foot; the first of them stands open to the front */
function stook(F, x, z, h, n, open, seed) {
  F.on({ x, z, ry: seed }, () => {
    for (let i = 0; i < n; i++) {
      const a = (open ? .55 : 0) + i / n * (2 * PI - (open ? 1.1 : 0)), r = .62 + .12 * dice(i, seed), t = .1 + .06 * dice(i, 5), k = h * (.94 + .1 * dice(i, 9)), g = STRAW.map(v => v * (.8 + .3 * dice(i, 2)));
      const foot = [sin(a) * r, 0, cos(a) * r], neck = [sin(a) * t, h * .72, cos(a) * t], out = .26 + .1 * dice(i, 7), tip = [sin(a) * out, k, cos(a) * out];
      F.as('cloth').tube([foot, neck, tip], .016, g, { seg: 3, caps: false }).ball(tip[0], tip[1], tip[2], [.045, .12, .045], [.42, .22, .13], { seg: 4, rows: 3 });
      for (const y of [.28, .52]) { const q = foot.map((v, e) => v + (neck[e] - v) * y / .72), w = a + 1.3 * (dice(i, y * 100) - .5); F.tri([q[0], q[1] * h / h, q[2]], [q[0] + sin(w) * .1, q[1] + .16, q[2] + cos(w) * .1], [q[0] + sin(w) * .34, q[1] - .1, q[2] + cos(w) * .34], g); }
    }
    F.lathe([[.15, h * .68], [.17, h * .71], [.15, h * .74]], STRAW.map(v => v * .7), { seg: 10 });
  });
}
export function sheaf(F) { stook(F, 0, .3, 1.95, 34, true, 1); stook(F, -1.45, -.75, 1.8, 26, false, 2); stook(F, 1.5, -.7, 1.75, 26, false, 3); }

export function stones(F) {
  for (let i = 0; i < 46; i++) F.as('stone').on({ x: -2.2 + 4.4 * dice(i, 1), z: -.5 + 1 * dice(i, 2), ry: i }, () => F.box(0, -.1, 0, .16 + .1 * dice(i, 3), .13, .12 + .1 * dice(i, 4), STONE.map(v => v * (.75 + .4 * dice(i, 5))), { top: .8 }));
  for (let i = 0; i < 6; i++) F.on({ x: .1 * sin(i * 2.3), z: -1.9 + i * .76 }, () => F.lathe([[.36, -.25], [.34, .12], [.3, .19, 1], [0, .2]], STONE.map(v => v * (.9 + .15 * dice(i, 6))), { seg: 9, shape: (a, y, r) => r * (1 + .12 * sin(a * 2 + i) + .06 * sin(a * 3 + i * 2)), flat: .82 }));
}

export const POLE = 6.5;
/** cloth(make): what is drawn inside it moves in the wind where the mesh knows how (garden.js) */
export function flag(F, { cloth = f => f(() => 0) } = {}) {
  F.as('stone').box(0, -.4, 0, .9, .75, .9, STONE, { top: .85 }).as('plain').tube([[0, .3, 0], [0, POLE, 0]], [.05, .03], [.86, .86, .84], { seg: 8 }).ball(0, POLE + .05, 0, .07, [.75, .66, .4], { seg: 8 });
  cloth(() => {
    const at = i => i / 12 * 1.8, w = [.93, .93, .9];
    for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { const [y0, y1] = [POLE - .2 - j * .4, POLE - .6 - j * .4], P = [[at(i), y1, 0], [at(i + 1), y1, 0], [at(i + 1), y0, 0], [at(i), y0, 0]]; F.quad(...P, w).quad(P[1], P[0], P[3], P[2], w); }
  });
}

export function horse(F) {
  const B = [.62, .4, .24], P = [.72, .5, .32];
  for (const e of [-1, 1]) {
    F.as('wood').tube([[-.62, .16, e * .17], [-.36, .05, e * .19], [0, .02, e * .2], [.36, .05, e * .19], [.62, .16, e * .17]], .025, DARK, { seg: 6 });
    F.tube([[-.28, .5, e * .08], [-.36, .05, e * .19]], [.045, .03], P, { seg: 7 }).tube([[.26, .5, e * .08], [.36, .05, e * .19]], [.045, .03], P, { seg: 7 });
  }
  F.tube([[-.38, .58, 0], [-.2, .6, 0], [.1, .58, 0], [.32, .6, 0]], [.09, .14, .135, .1], B, { seg: 12 }).tube([[.26, .62, 0], [.4, .8, 0], [.46, .92, 0]], [.1, .075, .06], B, { seg: 10 });
  F.tube([[.42, .95, 0], [.56, .88, 0], [.64, .82, 0]], [.07, .055, .04], B, { seg: 10 }).tube([[-.4, .6, 0], [-.52, .5, 0], [-.55, .32, 0]], [.02, .035, .012], DARK, { seg: 6 });
  for (const e of [-1, 1]) F.tube([[.42, 1, e * .035], [.41, 1.08, e * .045]], [.02, .006], B, { seg: 5 });
  for (let i = 0; i < 6; i++) F.box(.27 + i * .032, .74 + i * .045, 0, .05, .07, .03, DARK);
  F.as('cloth').box(-.05, .7, 0, .26, .045, .22, [.5, .2, .17], { top: .8 }).as('wood').tube([[.42, .9, -.16], [.42, .9, .16]], .012, DARK, { seg: 6 });
}

export function loom(F) {
  for (const e of [-1, 1]) F.as('wood').box(0, .5, e * .36, 1.75, .09, .08, WOOD).box(-.62, 0, e * .36, .08, .52, .08, WOOD).box(.72, 0, e * .36, .08, .52, .08, WOOD).box(.3, .55, e * .36, .07, .72, .06, WOOD).tube([[.3, 1.25, e * .3], [-.25, 1.36, e * .16]], .018, DARK, { seg: 5 });
  F.box(-.66, .5, 0, .26, .04, .7, WOOD).box(.3, 1.24, 0, .08, .06, .82, WOOD).tube([[.82, .66, -.42], [.82, .66, .42]], .06, DARK, { seg: 8 }).tube([[-.42, .64, -.24], [-.42, .64, .24]], .035, DARK, { seg: 8 });
  for (let i = 0; i < 26; i++) { const z = -.17 + i * .0136; F.as('cloth').tube([[.82, .72, z], [.28, .82, z], [-.02, .7, z]], .0022, LINEN, { seg: 3, caps: false }); }
  F.box(-.22, .672, 0, .4, .004, .36, LINEN).as('wood').box(.0, .6, 0, .03, .22, .46, DARK).box(.16, .68, 0, .015, .26, .42, DARK).tube([[-.1, .7, -.05], [-.1, .7, .16]], [.006, .02], DARK, { seg: 6 });
  F.tube([[-.25, 1.34, 0], [.5, .1, .1]], .012, DARK, { seg: 5 });
}
