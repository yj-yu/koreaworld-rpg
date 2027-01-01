// Walls of this group with everything that sits in them: openings carry their own joinery, so a wall is one list of windows and
// doors. Frames are Kit frames (../../gangwon/wonju-hanok.mjs): x to the right seen from outside, y up, z out of the wall.
import { block, box, pierce, round_ } from '../churches-east/parts-walls.mjs';
import { leaves } from '../churches-east/parts-openings.mjs';
import { dress } from '../churches2/parts-openings.mjs';
import { bond } from '../industry/parts-brick.mjs';

/** Flat window, o: options of dress() in churches2/parts-openings.mjs. */
export const win = (u, y, w, h, o = {}) => Object.assign(box(u, y, w, h), { o });
/** Round headed window. */
export const arched = (u, y, w, h, o = {}) => Object.assign(round_(u, y, w, h, { n: 8 }), { o });
/** Doorway, o: options of leaves(), or null for an opening that stays empty. */
export const door = (u, y, w, h, o = {}) => Object.assign(box(u, y, w, h), { leaf: o, spot: [u, y, w, h] });
/** The same windows at several places along a wall. */
export const row = (us, y, w, h, o) => us.map(u => win(u, y, w, h, o));
/** n centres `step` apart around c. */
export const centres = (n, step, c = 0) => Array.from({ length: n }, (_, i) => c + (i - (n - 1) / 2) * step);

/** Joinery of the openings H. style: shared options of the windows, glow: every how manieth window is lit at night. */
export function fit(f, H, style = {}, glow = 4) {
  H.forEach((P, i) => {
    if (P.spot) { if (P.leaf) leaves(f, ...P.spot, { d: .2, ...P.leaf }); return; }
    dress(f, [P], { ...style, ...P.o, lit: glow && i % glow === 1 ? 1 : 0 });
  });
}
/** Rectangular body with its openings: holes = { s, e, n, w }. skin(f, outline, holes, side) lays bricks or stones on a wall. */
export function body(k, X, Z, Y, hex, { holes = {}, style, glow, skin, foot = 0, skip = '', ...o } = {}) {
  const F = block(k, X, Z, Y, hex, { holes, skip, top: false, ...o });
  for (const s of 'senw') if (!skip.includes(s)) { const H = holes[s] ?? []; skin?.(F[s], box(0, foot, F[s].half * 2, Y[1] - foot), H, s); fit(F[s], H, style, glow); }
  return F;
}
/** Skin of brick in stretches of a few courses. */
export const bricks = (tones, o = {}) => (f, P, H) => bond(f, P, H, { h: .42, w: 1.7, amt: .035, tones, ...o });
/** Brick piers from y0 to y1 at the places us. */
export const piers = (f, us, w, y0, y1, out, tones) => us.forEach((u, i) => f.box(u - w / 2, u + w / 2, y0, y1, 0, out, tones[i % tones.length], { skip: 'nb', amt: .05 }));
/** Gable triangle over a wall of half width w between heights y0 and y1, with the same skin as the wall. */
export function pediment(f, w, y0, y1, hex, { skin, holes = [], style, t = .2 } = {}) {
  const P = [[-w, y0], [w, y0], [0, y1]];
  if (!holes.length) f.poly(P.map(p => [...p, 0]), hex); else pierce(f, P, holes, hex, { t });
  skin?.(f, P, holes); fit(f, holes, style, 0);
}
