// Things that several places at the water share: parasol, folding chair, deck on legs, cool box, board on posts. Metres, through the current frame of a sculpt().
// ESTIMATED: all sizes, within what is sold for camping and fishing. A parasol is 2 m high and wide.
import { hash, tint } from '../../nature/kit.js';
import { LAYER, oblong, plate, post } from '../roadside/signs.js';

const { PI, cos, sin } = Math;
export const STEEL = [.6, .62, .63];
export const DARK = [.15, .16, .17];
export const WOOD = [.55, .42, .29];
export const CONCRETE = [.62, .61, .57];
export const CLOTH = [[.2, .36, .56], [.3, .42, .27], [.62, .3, .18], [.72, .66, .5]];

/** Shade on a pole; closed: folded round it. The canopy leans back by tilt metres */
export function parasol(S, x, z, y, col, { open = true, tilt = 0, high = 2.05, wide = 1.05 } = {}) {
  S.bar([x, y - .1, z], [x, y + high, z], .022, .022, 4, STEEL);
  if (!open) {
    S.bar([x, y + .85, z], [x, y + high + .05, z], .1, .035, 6, col, 2);
    return;
  }
  const n = 8;
  const tip = [x, y + high + .12, z];
  const rim = i => {
    const a = i / n * 2 * PI;
    return [x + cos(a) * wide, y + high - .32 + tilt * sin(a), z + sin(a) * wide];
  };
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? col : tint(col, 1.18);
    S.tri(tip, rim(i + 1), rim(i), c);
    S.tri(tip, rim(i), rim(i + 1), tint(c, .7));
  }
}

/** Low folding chair of cloth on crossed legs, its back towards -z */
export function chair(far, near, x, z, y, col) {
  far.box(x, y + .38, z, .5, .05, .46, col, { bottom: true });
  const back = [[x - .25, y + .42, z - .2], [x + .25, y + .42, z - .2], [x + .25, y + .88, z - .34], [x - .25, y + .88, z - .34]];
  far.quad(...back, col).quad(back[1], back[0], back[3], back[2], tint(col, .75));
  for (const e of [-.23, .23]) {
    near.bar([x + e, y, z - .22], [x + e, y + .4, z + .2], .014, .014, 3, STEEL);
    near.bar([x + e, y, z + .22], [x + e, y + .4, z - .2], .014, .014, 3, STEEL);
  }
}

/** Flat deck with its top at y, on legs that go down to ground(dx, dz) of the frame */
export function deck(far, near, w, d, y, col, ground) {
  far.box(0, y - .08, 0, w, .08, d, tint(col, .8), { top: col, bottom: true });
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      const [x, z] = [a * (w / 2 - .08), b * (d / 2 - .08)];
      const foot = Math.min(y - .1, ground(x, z) - .1);
      far.bar([x, foot, z], [x, y - .06, z], .03, .03, 4, STEEL);
    }
  }
  for (let i = 1; i < 5; i++) {
    const x = i * w / 5 - w / 2;
    near.quad([x - .015, y + .008, d / 2], [x + .015, y + .008, d / 2], [x + .015, y + .008, -d / 2], [x - .015, y + .008, -d / 2], tint(col, .55));
  }
}

export function coolBox(S, x, z, y, col = [.75, .2, .15], yaw = 0) {
  S.box(x, y, z, .5, .28, .32, col, { yaw }).box(x, y + .28, z, .53, .07, .35, [.92, .92, .9], { yaw });
}

/** Lantern that shines when the street lamps do */
export function lantern(S, x, z, y) {
  S.box(x, y, z, .12, .05, .12, DARK).mark(0, 1).box(x, y + .05, z, .1, .14, .1, [1, .86, .58]).mark();
  S.box(x, y + .19, z, .13, .03, .13, DARK);
}

/** Board on two posts where the pen stands, its face towards +z. rows: [[text, height of the letters, colour], ...] from the top */
export function board(pen, { w, h, foot, col, border = null, rows }) {
  for (const x of [-w / 2 + .12, w / 2 - .12]) post(pen.far, foot + h - .04, { x });
  plate(pen.far, oblong(w, h, 0, foot + h / 2), .1, col, { border, inner: .92 });
  const gap = (h - rows.reduce((sum, [, size]) => sum + size, 0)) / (rows.length + 1);
  let y = foot + h;
  for (const [text, size, ink] of rows) {
    y -= gap + size;
    pen.text(text, 0, .1 + LAYER, Math.min(w * .42, text.length * size * .5), y, size, ink);
  }
}

/** A colour of the list for a place, by its number */
export const oneOf = (list, seed, q) => list[Math.floor(hash(seed, q, 7) * list.length)];
