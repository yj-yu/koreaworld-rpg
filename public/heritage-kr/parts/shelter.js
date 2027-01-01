// Open shelter (bohogak) that many stone Buddhas stand in: four round posts on footings, a beam frame and a gabled roof with grey tiles.
// A plain type of the twentieth century; sizes are estimates.
import { tint } from '../../nature/kit.js';
import { DARK, worn } from '../stone.js';
const POST = [.45, .25, .17], BEAM = [.3, .42, .36], TILE = [.3, .31, .32], RAFTER = [.52, .34, .24];

/** w, d: distance of the posts; h: height of the eaves over y 0. */
export function shelter(S, near, at, { w, d, h, seed }) {
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    const x = i * w / 2, z = j * d / 2, g = at.ground(x, z);
    S.box(x, g - .45, z, .36, .57, .36, worn(DARK, seed, i + j * 2), { taper: .85 });
    S.bar([x, g + .1, z], [x, h, z], .085, .08, 6, POST);
  }
  for (const j of [-1, 1]) S.box(0, h - .16, j * d / 2, w + .3, .2, .13, BEAM, { bottom: true });
  for (const i of [-1, 1]) S.box(i * w / 2, h - .16, 0, .13, .2, d + .3, BEAM, { bottom: true });
  roof(S, near, w / 2 + .5, d / 2 + .6, h, Math.min(1.1, d * .36));
}

function roof(S, near, a, b, y, rise) {
  const N = 4, eave = i => y + .06 + .14 * Math.abs(i / N * 2 - 1) ** 2.5, down = p => [p[0], p[1] - .09, p[2]];
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) {
    const x0 = s * a * (i / N * 2 - 1), x1 = s * a * ((i + 1) / N * 2 - 1);
    const A = [x0, eave(i), s * b], B = [x1, eave(i + 1), s * b], E = [x1, y + rise, 0], F = [x0, y + rise, 0];
    S.quad(A, B, E, F, tint(TILE, 1 + .05 * (i & 1)));
    S.quad(down(A), down(B), B, A, tint(TILE, .75));
    S.quad(down(B), down(A), down(F), down(E), RAFTER);
  }
  for (const s of [-1, 1]) { // gable boards and the wall under the ridge
    const x = s * a, p = [[x, eave(0) - .09, b], [x, y + rise, 0], [x, eave(0) - .09, -b]];
    if (s > 0) S.tri(p[0], p[2], p[1], RAFTER); else S.tri(p[0], p[1], p[2], RAFTER);
  }
  S.box(0, y + rise - .03, 0, a * 2 + .06, .17, .2, tint(TILE, .85), { bottom: true });
  for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) near.bar([a * (i / 4 - 1) * .98, eave(i / 2) + .02, s * b], [a * (i / 4 - 1) * .98, y + rise + .02, 0], .04, .04, 4, tint(TILE, 1.15));
}
