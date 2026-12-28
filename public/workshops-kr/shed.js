// Open working sheds: timber posts that reach the ground, tie beams and a saddle roof of tiles, bark shingles or straw. Work in them is seen from all sides.
// ESTIMATED: all sizes and colours.
import { tint } from '../nature/kit.js';
import { DARKWOOD, PLANK, saddle } from '../retreats/wood.js';

export const ROOFS = { tile: [.25, .27, .29], shingle: [.4, .34, .28], straw: [.66, .56, .36] };
export const POST = [.45, .33, .23];
export const EARTH = [.55, .45, .34];
export const CLAY = [.66, .49, .35];
export const PLASTER = [.82, .77, .67];

/** w along x, d along z, high: eaves. floor: metres of a beaten earth or stone base, 0 for none. walls: which sides are closed, of 'back', 'left', 'right' */
export function shed(h, w, d, { high = 2.3, rise = 1, roof = 'tile', floor = .12, walls = [] } = {}) {
  const S = h.far;
  const low = -h.drop - .2;
  if (floor) {
    S.box(0, low, 0, w + .5, floor - low, d + .5, tint(EARTH, .8), { top: EARTH });
    h.floor(-w / 2 - .25, w / 2 + .25, d / 2 + .25, floor);
  }
  const across = w > 4 ? [-1, 0, 1] : [-1, 1];
  for (const a of across) {
    for (const b of [-1, 1]) {
      if (!a && b > 0) continue; // the front stays open
      S.bar([a * w / 2, low, b * d / 2], [a * w / 2, high, b * d / 2], .085, .075, 6, POST);
      h.solid(a * w / 2, b * d / 2, .14, high);
    }
  }
  for (const b of [-1, 1]) S.box(0, high - .16, b * d / 2, w + .3, .16, .13, tint(POST, .9), { bottom: true });
  for (const a of [-1, 1]) h.near.box(a * w / 2, high - .14, 0, .12, .14, d, tint(POST, .85), { bottom: true });
  saddle(S, w, d, high, rise, ROOFS[roof], { over: .5, thick: roof === 'straw' ? .24 : .13, gable: roof === 'tile' ? PLASTER : PLANK });
  if (roof === 'tile') ridges(h.near, w, d, high, rise);
  for (const side of walls) {
    const back = side === 'back';
    const [x, z, sx, sz] = back ? [0, -d / 2, w, .1] : [side === 'left' ? w / 2 : -w / 2, 0, .1, d];
    S.box(x, low, z, sx, high - .1 - low, sz, PLASTER);
    h.near.box(x, 1.05, z, back ? w : .14, .1, back ? .14 : d, DARKWOOD, { bottom: true });
    h.wall(back ? -w / 2 : x, back ? z : -d / 2, back ? w / 2 : x, back ? z : d / 2, .2, high);
  }
}

/** Rows of round tiles and the ridge of a tiled roof */
function ridges(S, w, d, high, rise) {
  const [a, b] = [w / 2 + .5, d / 2 + .5];
  const drop = rise * .5 / (d / 2);
  const c = tint(ROOFS.tile, 1.25);
  const n = Math.round(w / .45);
  for (let i = 0; i <= n; i++) {
    const x = -a + 2 * a * i / n;
    for (const e of [-1, 1]) S.bar([x, high - drop + .15, e * b], [x, high + rise + .13, e * .06], .05, .05, 3, c);
  }
  S.box(0, high + rise + .08, 0, 2 * a + .1, .2, .24, tint(ROOFS.tile, .85));
}

/** Table or bench of planks: top at y, legs down to the floor */
export function table(S, x, z, long, deep, y, floor = .12, colour = PLANK) {
  S.box(x, y - .06, z, long, .06, deep, colour, { bottom: true });
  for (const a of [-1, 1]) for (const b of [-1, 1]) S.box(x + a * (long / 2 - .08), floor, z + b * (deep / 2 - .07), .07, y - .06 - floor, .07, tint(colour, .75));
}
