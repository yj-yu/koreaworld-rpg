// Skate ramps and archery targets. The map gives the place alone: which pieces stand there and where is ESTIMATED.
import { hash, tint } from '../../../nature/kit.js';
import { STEEL, WHITE } from '../colours.js';

const CONCRETE = [.68, .67, .64];
const WOOD = [.45, .36, .27];

/** A quarter pipe: a ramp whose slope grows, with a platform and a steel edge */
function quarter(S, wide, high) {
  const n = 5;
  const at = i => [high * 1.25 * Math.sin(i / n * 1.2), high * (1 - Math.cos(i / n * 1.2)) / (1 - Math.cos(1.2))];
  const [end] = at(n);
  for (let i = 0; i < n; i++) {
    const [[p, h], [q, k]] = [at(i), at(i + 1)];
    S.quad([-wide / 2, h, -p], [wide / 2, h, -p], [wide / 2, k, -q], [-wide / 2, k, -q], tint(CONCRETE, 1.05));
    for (const e of [-1, 1]) {
      const [a, b, c, d] = [[e * wide / 2, -.2, -p], [e * wide / 2, -.2, -q], [e * wide / 2, k, -q], [e * wide / 2, h, -p]];
      if (e > 0) S.quad(a, b, c, d, CONCRETE);
      else S.quad(d, c, b, a, CONCRETE);
    }
  }
  S.box(0, -.2, -end - .6, wide, high + .2, 1.2, CONCRETE);
  S.bar([-wide / 2, high, -end], [wide / 2, high, -end], .03, .03, 4, STEEL);
  return end + 1.2;
}

/** A low box with a ramp on both sides */
function funbox(S, wide, high) {
  S.box(0, -.2, 0, wide, high + .2, 1.8, CONCRETE, { top: tint(CONCRETE, 1.08) });
  const run = high * 3;
  for (const e of [-1, 1]) {
    const [a, b] = [e * .9, e * (.9 + run)];
    const top = [[-wide / 2, high, a], [wide / 2, high, a], [wide / 2, 0, b], [-wide / 2, 0, b]];
    if (e < 0) top.reverse();
    S.quad(top[3], top[2], top[1], top[0], tint(CONCRETE, 1.05));
    for (const s of [-1, 1]) {
      const side = [[s * wide / 2, high, a], [s * wide / 2, 0, b], [s * wide / 2, -.2, b], [s * wide / 2, -.2, a]];
      if (s * e < 0) side.reverse();
      S.quad(...side, CONCRETE);
    }
  }
}

function rail(S, long) {
  S.bar([-long / 2, .45, 0], [long / 2, .45, 0], .035, .035, 5, STEEL, 2);
  for (const x of [-long / 2 + .3, long / 2 - .3]) S.bar([x, -.1, 0], [x, .45, 0], .03, .03, 4, STEEL);
}

/** { u, v, turn, piece, seed } */
export function buildRamp(f, out, { u, v, turn, piece, seed }) {
  const S = f.put(out.far, u, v, turn);
  const high = 1 + .5 * hash(seed, 3);
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const block = (x, z, r, top) => f.solid(out, u + c * x + s * z, v - s * x + c * z, r, top);
  if (piece === 'quarter') {
    const deep = quarter(S, 4.8, high);
    for (let x = -1.8; x < 2; x += 1.2) block(x, -deep + 1, .6, high);
  } else if (piece === 'box') {
    funbox(S, 2.4, .5);
    for (const x of [-.6, .6]) block(x, 0, .6, .5);
  } else {
    rail(S, 4);
    for (const x of [-1.5, 0, 1.5]) block(x, 0, .2, .5);
  }
}

/**
 * gukgung: the large leaning board of Korean archery, white with a black square and a red disc (2 m wide, 2.67 m high, leaning 15 degrees).
 * Otherwise the round target of World Archery, 1.22 m, on a wooden stand
 */
export function buildTarget(f, out, { u, v, turn, gukgung }) {
  const { far, near } = out;
  for (const S of [far, near]) f.put(S, u, v, turn);
  const disc = (S, r, x, y, z, lean, colour, sides = 12) => {
    const at = i => [x + r * Math.cos(i / sides * 2 * Math.PI), y + r * Math.sin(i / sides * 2 * Math.PI), z - lean * r * Math.sin(i / sides * 2 * Math.PI)];
    for (let i = 0; i < sides; i++) S.tri([x, y, z], at(i), at(i + 1), colour);
  };
  if (gukgung) {
    const lean = Math.tan(15 * Math.PI / 180);
    const board = (S, w, y0, y1, z, colour) => S.quad([-w, y0, z - y0 * lean], [w, y0, z - y0 * lean], [w, y1, z - y1 * lean], [-w, y1, z - y1 * lean], colour);
    board(far, 1, 0, 2.67, 0, WHITE);
    far.quad([1, 0, -.08], [-1, 0, -.08], [-1, 2.67, -.08 - 2.67 * lean], [1, 2.67, -.08 - 2.67 * lean], WOOD);
    board(far, .67, .75, 1.95, .02, [.13, .13, .14]);
    disc(far, .42, 0, 1.3, .04 - 1.3 * lean, lean, [.78, .16, .13]);
    for (const e of [-.7, .7]) far.bar([e, 0, -1.4], [e, 2, -.1 - 2 * lean], .05, .05, 4, WOOD);
    for (const e of [-.6, .6]) f.solid(out, u + Math.cos(turn) * e - Math.sin(turn) * .3, v - Math.sin(turn) * e - Math.cos(turn) * .3, .5, 2.6);
    return;
  }
  for (const e of [-.45, .45]) far.bar([e, 0, .12], [e * .4, 1.95, -.12], .04, .04, 4, WOOD);
  far.bar([0, 0, -.9], [0, 1.9, -.14], .04, .04, 4, WOOD);
  far.box(0, .65, -.05, 1.3, 1.3, .14, [.75, .66, .45]);
  [[.61, WHITE], [.49, [.13, .13, .14]], [.37, [.2, .5, .75]], [.24, [.78, .16, .13]], [.12, [.92, .8, .2]]].forEach(([r, colour], i) => disc(i ? near : far, r, 0, 1.3, .03 + i * .006, 0, colour));
  f.solid(out, u, v, .5, 1.9);
}
