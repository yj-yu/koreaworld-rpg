// The octagonal hall type of monk's stupa (palgak wondang): ground stone, base with lions or clouds, lotus below and above a short drum,
// an eight sided body with doors and guardian kings, and a roof stone cut like a tiled wooden roof. Typical whole height 2.5 to 3.5 m.
// Proportions are drawn after the common Silla and Goryeo examples as a whole, not measured from one of them.
import { hash, tint } from '../../nature/kit.js';
import { lotus, slab, turned, worn } from '../stone.js';
import { faceOf, facePlane, finial, flatOf, groundStone, plate, prism, rect, roofStone, stack } from './polygon.js';
import { ansang, cloud, door, guardian, lion } from './relief.js';

const BODY = .52;

/** Draws one with its foot at y. base: 'lions', 'clouds', 'dragon' or 'square' (the two tiers of a pagoda). k: size. Generator, returns the top. */
export function* hall(far, near, { y, k = 1, sides = 8, base = 'lions', rich = false, col, seed }) {
  let v = base === 'square' ? squareBase(far, near, y, k, col, seed) : yield* lotusBase(far, near, { y, k, sides, base, col, seed });
  yield;
  // seat of the body, body, reliefs
  stack(far, sides, [[.64 * k, v], [.62 * k, v + .05 * k], [.56 * k, v + .1 * k]], worn(col, seed, 8)); v += .1 * k;
  const h = .66 * k, d = flatOf(sides, BODY * k), w = faceOf(sides, BODY * k), half = sides / 2;
  prism(far, sides, BODY * k, v, h, worn(col, seed, 9));
  for (let i = 0; i < sides; i++) {
    const plane = facePlane(sides, i, d);
    if (i % half === 0) door(near, plane, v + h * .1, w * .62, h * .74, col);
    else if (sides === 8 && i % 2) guardian(near, plane, v + h * .06, h * .84, col, i < half ? 1 : -1);
    else plate(near, plane, rect(0, v + h * .1, w * .7, h * .78), .006, tint(col, .88), false);
  }
  v += h;
  yield;
  const roof = { sides, y: v + .06 * k, r: 1.02 * k, inner: .24 * k, h: .4 * k, lip: .08 * k, lift: .1 * k, neck: .6 * k, ridge: .085 * k, curl: rich ? .16 * k : .1 * k, col, seed };
  stack(far, sides, [[BODY * k, v], [.62 * k, v + .07 * k]], tint(col, .9));
  v = roofStone(far, roof);
  yield;
  tileRolls(near, roof, seed);
  return finial(far, v, .2 * k, col, { rich, sides: 8 });
}

// Rolls of round tiles down each face of the roof, as the fine ones have them.
function tileRolls(S, { sides, y, r, inner, h, lip, lift, col }, seed) {
  for (let i = 0; i < sides; i++) for (const t of [-.5, 0, .5]) {
    const low = facePlane(sides, i, flatOf(sides, r)), mid = facePlane(sides, i, flatOf(sides, r * .56 + inner * .3)), w = r * .035, u = t * faceOf(sides, r), q = u * .62, c = worn(col, seed, i * 3 + t * 2);
    const a = [low(u, y + lip + lift * .13, .004), low(u, y + lip + .03 + lift * .13, .004)], b = mid(q, y + lip + h * .4 + .028, .02);
    const left = low(u - w, a[0][1], .004), right = low(u + w, a[0][1], .004), up = [mid(q - w, y + lip + h * .4, .01), mid(q + w, y + lip + h * .4, .01)];
    S.tri(left, right, a[1], c); S.quad(right, up[1], b, a[1], c); S.quad(up[0], left, a[1], b, c);
  }
}

function* lotusBase(far, near, { y, k, sides, base, col, seed }) {
  groundStone(far, 1.02 * k, y, .14 * k, worn(col, seed, 1, .4)); let v = y + .14 * k;
  const low = .32 * k, r = .92 * k, plane = (i, radius) => facePlane(sides, i, flatOf(sides, radius));
  if (base === 'dragon') stack(far, sides, [[r * .98, v], [r, v + low * .5], [r * .88, v + low]], worn(col, seed, 2, .3));
  else prism(far, sides, r, v, low, worn(col, seed, 2, .3));
  for (let i = 0; i < sides; i++) {
    const w = faceOf(sides, r), face = plane(i, r);
    if (base === 'lions') { ansang(near, face, v + low * .08, w * .86, low * .86, col); lion(near, face, v + low * .1, w * .66, low * .72, col, hash(seed, i, 5) < .5 ? 1 : -1); }
    else cloud(near, plane(i, r * .97), v + low * .08, w * .8, low * .8, col);
  }
  v += low;
  yield;
  // lying lotus, drum, standing lotus
  const down = .2 * k, drum = .34 * k, up = .26 * k;
  stack(far, sides, [[.84 * k, v], [.84 * k, v + .03 * k], [.6 * k, v + down]], worn(col, seed, 3, .2));
  lotus(near, v + down, .58 * k, 16, -down * .92, .24 * k, col); v += down;
  if (base === 'dragon') {
    turned(far, [[.5 * k, v], [.6 * k, v + drum * .3], [.6 * k, v + drum * .7], [.5 * k, v + drum]], 12, worn(col, seed, 4));
    coils(near, v, drum, .6 * k, col);
  } else {
    prism(far, sides, .5 * k, v, drum, worn(col, seed, 4));
    for (let i = 0; i < sides; i++) ansang(near, plane(i, .5 * k), v + drum * .14, faceOf(sides, .5 * k) * .72, drum * .7, col);
  }
  v += drum;
  stack(far, sides, [[.5 * k, v], [.7 * k, v + up * .55], [.8 * k, v + up], [.82 * k, v + up + .06 * k]], [col, worn(col, seed, 5), worn(col, seed, 6), col]);
  lotus(near, v + .01, .54 * k, 16, up * .94, .2 * k, col);
  return v + up + .06 * k;
}

// A dragon winding through clouds round the drum: a thick wavy roll with a head.
function coils(S, y, h, r, col) {
  const at = i => { const a = i / 14 * 2 * Math.PI; return [Math.sin(a) * r, y + h * (.5 + .26 * Math.sin(a * 3)), Math.cos(a) * r]; };
  for (let i = 0; i < 14; i++) S.bar(at(i), at(i + 1), h * .16, h * .16, 5, tint(col, i % 2 ? 1.05 : 1.12));
  S.rock(0, y + h * .35, r + h * .1, h * .3, h * .3, h * .3, tint(col, 1.12), { rough: .3, sunk: 0, sides: 6, rows: 2 });
}

// The square base in two tiers with corner posts, as under a pagoda, and a low lotus seat on it.
function squareBase(far, near, y, k, col, seed) {
  groundStone(far, 1.12 * k, y, .1 * k, worn(col, seed, 1, .4)); let v = y + .1 * k;
  for (const [i, [w, h]] of [[1.9, .36], [1.44, .6]].entries()) {
    slab(far, v, h * k, w * k, w * k, worn(col, seed, 2 + i, .3 - i * .2));
    for (let f = 0; f < 4; f++) {
      const face = facePlane(4, f, w * k / 2);
      for (const u of [-.46, 0, .46]) plate(near, face, rect(u * w * k, v, .1 * k, h * k), .015, tint(col, 1.05));
      for (const u of [-.23, .23]) guardian(near, face, v + h * k * .1, h * k * .8, col, Math.sign(u));
    }
    v += h * k;
    slab(far, v, .1 * k, (w + .16) * k, (w + .16) * k, worn(col, seed, 4 + i), { bevel: .04 * k }); v += .1 * k;
  }
  stack(far, 8, [[.52 * k, v], [.72 * k, v + .2 * k], [.72 * k, v + .24 * k]], worn(col, seed, 6));
  lotus(near, v, .54 * k, 16, .2 * k, .14 * k, col);
  return v + .24 * k;
}
