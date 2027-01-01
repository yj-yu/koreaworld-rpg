// The notice that stands at a heritage site: a low granite post with a bronze coloured plate, or the brown road side sign with two posts.
// The wording is the official name and class of the register. The form of the board is a plain one of our own, sizes are estimates.
import { tint } from '../nature/kit.js';
const BRONZE = [.2, .17, .13], CREAM = [.93, .9, .8], GOLD = [.86, .74, .46], POST = [.6, .585, .55], WOOD = [.36, .25, .17];

/** Splits a name into at most two lines where a space allows it. */
export function lines(name, most = 12) {
  if (name.length <= most) return [name];
  const cut = [...name].map((c, i) => c === ' ' ? i : -1).filter(i => i > 0).sort((a, b) => Math.abs(a - name.length / 2) - Math.abs(b - name.length / 2))[0];
  return cut ? [name.slice(0, cut), name.slice(cut + 1)] : [name];
}

/** at: frame of place.js for the board, whose face looks to +z. rank: class of the register. */
export function board(S, out, at, name, rank, seed) {
  const wide = seed % 3 === 0, text = lines(name), size = wide ? .13 : .1, w = Math.max(...text.map(t => t.length)) * size * .56 + .25, face = wide ? WOOD : BRONZE;
  const g = at.ground(0, 0), y = at.y + g, half = Math.min(w, 1.7) / 2;
  S.at(at.x, y, at.z, at.yaw);
  if (wide) {
    for (const e of [-1, 1]) S.box(e * (half + .05), -.3, 0, .1, 2.05, .1, tint(face, .8));
    S.box(0, .75, 0, half * 2, .85, .06, face, { bottom: true }); S.box(0, 1.72, 0, half * 2 + .34, .07, .3, tint(face, .7), { bottom: true, taper: .92 });
  } else {
    S.box(0, -.3, -.02, half * 2 * .82, 1, .22, POST, { taper: .94 }); S.box(0, .7, 0, half * 2, .62, .05, face, { bottom: true });
  }
  const d = wide ? .036 : .031, [nx, nz] = at.normal(0, 1), [x, z] = at.at(0, d), top = y + (wide ? 1.36 : 1.1);
  text.forEach((t, i) => out.text(t, x, z, nx, nz, Math.min(half * .94, t.length * size * .29), top - i * size * 1.35, size, CREAM, 'near'));
  if (rank) out.text(rank, x, z, nx, nz, Math.min(half * .8, rank.length * size * .19), top - text.length * size * 1.35 - .02, size * .66, GOLD, 'near');
  out.solid(at.x, at.z, Math.min(half, .6), y + 1.4);
}
