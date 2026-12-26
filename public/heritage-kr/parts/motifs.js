// What people of the Bronze Age pecked into river cliffs, as cut lines and filled shapes in the plane of a pen: ringed circles, shield shaped faces with
// rays like hair, sword hilt shapes, lozenges and waves, whales, deer, tigers and boats. Simplified after the well known Korean panels;
// where each one lies on a panel is not copied. Every motif stands on or round the point x, y and is about 2 s wide.
import { arc, circle, patch, ribbon, rings } from './line.js';

const W = .09; // width of a cut line as a share of s

export const sun = (P, x, y, s, col) => rings(P, x, y, s * .9, 3, s * W, col, .012);

/** Shield shaped face of the Goryeong type: narrow foot, curved sides, rays on the top and the sides. */
export function shield(P, x, y, s, col) {
  const side = [[.42, -.9], [.55, -.35], [.5, .15], [.72, .75]], all = [...side, ...side.map(([u, v]) => [-u, v]).reverse()].map(([u, v]) => [x + u * s, y + v * s]);
  const line = (pts, w = W) => ribbon(P, pts.map(([u, v]) => [x + u * s, y + v * s]), s * w, col, { z: .012 });
  ribbon(P, all, s * W, col, { closed: true, z: .012 });
  for (let i = -3; i <= 3; i++) line([[i * .2, .8], [i * .27, 1.08]], .055);
  for (const e of [-1, 1]) for (const v of [-.6, -.2, .2]) line([[e * .56, v], [e * .82, v + .1]], .055);
  for (const [u, v] of [[-.2, .4], [.2, .4], [-.15, -.1], [.15, -.1]]) patch(P, circle(x + u * s, y + v * s, s * .08, 6), col, .012);
  line([[-.5, .13], [.5, .13]]);
}

/** Sword hilt shape of the Chilpo-ri type: two bowls back to back with a narrow waist and cross lines. */
export function hilt(P, x, y, s, col) {
  const line = (pts, closed = false) => ribbon(P, pts.map(([u, v]) => [x + u * s, y + v * s]), s * W, col, { closed, z: .012 });
  line([[-.65, .8], [0, .68], [.65, .8], [.4, .3], [.2, 0], [.42, -.3], [.6, -.8], [0, -.7], [-.6, -.8], [-.42, -.3], [-.2, 0], [-.4, .3]], true);
  for (const v of [.42, 0, -.4]) line([[-.2 - Math.abs(v) * .55, v], [.2 + Math.abs(v) * .55, v]]);
}

export function lozenges(P, x, y, s, col) {
  for (const k of [1, .6, .25]) ribbon(P, [[x - .62 * s * k, y], [x, y - .95 * s * k], [x + .62 * s * k, y], [x, y + .95 * s * k]], s * W, col, { closed: true, z: .012 });
}

export function waves(P, x, y, s, col) {
  for (const v of [-.45, 0, .45]) ribbon(P, Array.from({ length: 8 }, (_, i) => [x + (i / 3.5 - 1) * s, y + (v + (i % 2 ? .16 : -.16)) * s]), s * W, col, { z: .012 });
}

/** Horseshoe marks of the Sugok-ri type. */
export const hoof = (P, x, y, s, col) => ribbon(P, arc(x, y, .5 * s, .7 * s, -2.5, 2.5, 8), s * .13, col, { z: .012 });

/** Whale seen from above, swimming up; calf: a small one on its back in the paler stone. */
export function whale(P, x, y, s, col, bare, calf = false) {
  const at = L => L.map(([u, v]) => [x + u * s, y + v * s]);
  patch(P, at([[0, 1], [-.2, .85], [-.32, .4], [-.26, -.2], [-.07, -.72], [.07, -.72], [.26, -.2], [.32, .4], [.2, .85]]), col, .012);
  patch(P, at([[0, -.62], [-.42, -1], [-.1, -.9], [.1, -.9], [.42, -1]]), col, .012);
  for (const e of [-1, 1]) { const fin = at([[e * .26, .35], [e * .68, -.02], [e * .3, .08]]); patch(P, e < 0 ? fin : fin.reverse(), col, .012); }
  if (calf) patch(P, at([[0, .5], [-.1, .3], [-.03, -.1], [.03, -.1], [.1, .3]]), bare, .018);
  else for (const u of [-.1, .1]) ribbon(P, at([[u, .8], [u, .1]]), s * .045, bare, { z: .018 });
}

/** Beast in side view looking left: a deer with antlers or a striped tiger. */
export function beast(P, x, y, s, col, bare, tiger = false) {
  const at = L => L.map(([u, v]) => [x + u * s, y + v * s]);
  patch(P, at([[0, .32], [-.6, .3], [-.62, -.02], [0, -.1], [.62, -.02], [.66, .22], [.5, .33]]), col, .012);
  patch(P, at(tiger ? [[-.55, .28], [-.8, .42], [-1, .3], [-.92, .1], [-.6, .05]] : [[-.45, .28], [-.72, .72], [-1, .66], [-.8, .5], [-.62, .1]]), col, .013);
  for (const u of [-.52, -.34, .4, .56]) ribbon(P, at([[u, .02], [u - .05, -.55]]), s * .09, col, { z: .012 });
  if (!tiger) { ribbon(P, at([[-.74, .66], [-.62, .95], [-.75, 1.2]]), s * .05, col, { z: .012 }); ribbon(P, at([[-.64, .9], [-.42, 1.1]]), s * .05, col, { z: .012 }); return; }
  ribbon(P, at([[.62, .2], [.9, .35], [.95, .65]]), s * .07, col, { z: .012 });
  for (const u of [-.4, -.15, .1, .35]) ribbon(P, at([[u, .24], [u + .04, .02]]), s * .05, bare, { z: .018 });
}

/** Long boat with its crew as short strokes. */
export function boat(P, x, y, s, col) {
  const at = L => L.map(([u, v]) => [x + u * s, y + v * s]);
  ribbon(P, at([[-1, .25], [-.8, -.05], [0, -.15], [.8, -.05], [1, .25]]), s * .13, col, { z: .012 });
  for (let i = -3; i <= 3; i++) ribbon(P, at([[i * .22, -.1], [i * .22, .25]]), s * .06, col, { z: .013 });
}
