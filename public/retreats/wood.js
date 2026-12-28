// Timber, roofs and small fittings that the houses, shelters and boards of the retreats share. Metres, through the current frame of a sculpt().
// ESTIMATED: all sizes and colours.
import { hash, tint } from '../nature/kit.js';

export const LOG = [.53, .42, .31];
export const PLANK = [.5, .42, .34];
export const DARKWOOD = [.31, .25, .2];
export const STONE = [.55, .54, .5];
export const STEEL = [.62, .64, .65];
export const SHINGLE = [.27, .25, .25];
export const PAPER = [.94, .92, .84];
export const GREEN = [.17, .31, .24];
export const GLASS = [.2, .25, .28];
const LAMP = [1, .82, .52];

/** Wall of round logs from (x0, z0) to (x1, z1), its outside to the right of that way */
export function logWall(S, x0, z0, x1, z1, y, high, seed, colour = LOG) {
  const n = Math.round(high / .3);
  const long = Math.hypot(x1 - x0, z1 - z0);
  const [ox, oz] = [-(z1 - z0) / long, (x1 - x0) / long];
  for (let i = 0; i < n; i++) {
    const [a, b] = [y + high * i / n, y + high * (i + 1) / n];
    const m = (a + b) / 2;
    const c = tint(colour, .86 + .26 * hash(seed, i, 401));
    const at = (x, z, h, out) => [x - ox * out, h, z - oz * out];
    S.quad(at(x0, z0, a, 0), at(x1, z1, a, 0), at(x1, z1, m, .07), at(x0, z0, m, .07), tint(c, .8));
    S.quad(at(x0, z0, m, .07), at(x1, z1, m, .07), at(x1, z1, b, 0), at(x0, z0, b, 0), c);
  }
}

/** Saddle roof over w (along x) by d with its ridge along x. y: eaves, rise: ridge above them */
export function saddle(S, w, d, y, rise, colour, { over = .45, thick = .12, gable = null } = {}) {
  const [a, b] = [w / 2 + over, d / 2 + over];
  const drop = rise * over / (d / 2);
  for (const e of [-1, 1]) {
    const low = [[-a, y - drop, e * b], [a, y - drop, e * b]];
    const top = [[a, y + rise, 0], [-a, y + rise, 0]];
    const up = p => [p[0], p[1] + thick, p[2]];
    const [p, q] = e > 0 ? low : [low[1], low[0]];
    const [r, s] = e > 0 ? top : [top[1], top[0]];
    S.quad(up(p), up(q), up(r), up(s), tint(colour, e > 0 ? 1.06 : .94));
    S.quad(q, p, s, r, tint(PLANK, .75));
    S.quad(p, q, up(q), up(p), tint(colour, .7));
    S.quad(q, r, up(r), up(q), tint(PLANK, .9)).quad(s, p, up(p), up(s), tint(PLANK, .9));
  }
  if (gable) for (const e of [-1, 1]) {
    const x = e * w / 2;
    const [p, q] = [[x, y, d / 2 * e], [x, y, -d / 2 * e]];
    S.tri(p, q, [x, y + rise, 0], gable);
  }
}

/** Window or door leaf on a face that looks to +z, lit from inside at night */
export function pane(S, x, y, z, w, high, { lit = false, frame = DARKWOOD, glass = GLASS } = {}) {
  S.box(x, y - .06, z, w + .14, high + .12, .05, frame);
  const f = z + .032;
  if (lit) S.mark(0, .8);
  S.quad([x - w / 2, y, f], [x + w / 2, y, f], [x + w / 2, y + high, f], [x - w / 2, y + high, f], lit ? LAMP : glass);
  if (lit) S.mark();
}

/** Lamp on a wall or post that shines when the street lamps do */
export function lamp(S, x, y, z, size = .16) {
  S.mark(0, 1).box(x, y, z, size, size * 1.3, size, LAMP).mark();
}

export function bench(far, near, x, z, long, yaw = 0, y = 0) {
  far.box(x, y + .4, z, long, .06, .38, PLANK, { yaw, bottom: true });
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  for (const e of [-1, 1]) near.box(x + e * c * (long / 2 - .2), y - .2, z - e * s * (long / 2 - .2), .1, .6, .32, DARKWOOD, { yaw });
}

/** Board under a small roof, its face to +z. rows: [[text, size, colour], ...] from the top */
export function notice(h, { w = 1.7, high = 1.25, foot = .85, colour = DARKWOOD, rows }) {
  for (const e of [-1, 1]) h.far.box(e * (w / 2 + .06), -.35 - h.drop, 0, .12, foot + high + .65 + h.drop, .12, tint(colour, .85));
  h.far.box(0, foot, 0, w, high, .06, colour, { bottom: true });
  saddle(h.far, w + .2, .3, foot + high + .16, .16, SHINGLE, { over: .16, thick: .05 });
  const gap = (high - rows.reduce((sum, [, size]) => sum + size, 0)) / (rows.length + 1);
  let y = foot + high;
  for (const [text, size, ink] of rows) {
    y -= gap + size;
    h.text(text, 0, .036, Math.min(w * .46, text.length * size * .48), y, size, ink);
  }
  h.solid(-w / 2, 0, .2, 2);
  h.solid(w / 2, 0, .2, 2);
}
