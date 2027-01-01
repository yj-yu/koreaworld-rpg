// Faces of the village guards: bulging round eyes, a broad nose and a wide mouth, bared in a grin with fangs or pressed shut. Drawn on the
// front of a stone whose shape is given as a stack of rings [y, half width, half depth, middle in depth], one unit tall.
import { tint } from '../../nature/kit.js';
import { ball, frontOf } from './skin.js';
import { arc, circle, patch, ribbon } from './line.js';

/** y: height of the eyes, r: half the distance between them. mouth: 'grin', 'fangs' or 'shut'. brow: angry slanting lines over the eyes. */
export function mask(far, near, stack, { y, r, eye = .4, mouth = 'grin', brow = false, beard = false, col }) {
  const front = frontOf(stack), z = (u, v) => front(u, v) + .006, dark = tint(col, .55), pale = tint(col, 1.18);
  for (const e of [-1, 1]) {
    const x = e * r, d = front(x, y);
    ball(far, [x, y, d - r * eye * .42], [r * eye, r * eye, r * eye * .85], 7, 4, tint(col, 1.1));
    ribbon(near, circle(x, y, r * eye * 1.35, 9), r * .12, dark, { closed: true, z });
    if (brow) ribbon(near, [[x - e * r * .75, y + r * .5], [x, y + r * .85], [x + e * r * .7, y + r * 1.05]], r * .2, dark, { z });
  }
  nose(far, front, y, r, col);
  const m = y - r * 1.75, w = r * (mouth === 'shut' ? .8 : 1.15);
  if (mouth === 'shut') ribbon(near, arc(0, m + r * .1, w, r * .14, -1.4, 1.4, 4), r * .13, dark, { z });
  else {
    const lip = [...arc(0, m, w, r * .3, -1.5, 1.5, 6), ...arc(0, m, w, -r * .34, 1.5, -1.5, 6)];
    ribbon(near, lip, r * .13, dark, { closed: true, z });
    for (const x of [-.6, -.2, .2, .6]) ribbon(near, [[x * w, m - r * .2], [x * w, m + r * .22]], r * .07, dark, { z });
  }
  if (mouth === 'fangs') for (const e of [-1, 1]) { const x = e * w * .72, d = z(x, m) + .012; patch(near, [[x - r * .11, m + r * .12], [x, m - r * .55], [x + r * .11, m + r * .12]], pale, d); }
  if (beard) for (const x of [-.35, 0, .35]) ribbon(near, [[x * r, m - r * .55], [x * r + .02, m - r * 1.2], [x * r + .055, m - r * 1.75]], r * .09, dark, { z });
}

function nose(P, front, y, r, col) {
  const top = [0, y + r * .25, front(0, y + r * .25)], low = y - r * 1.02, d = front(0, low), w = r * .46;
  const tip = [0, low + r * .14, d + r * .55], a = [-w, low, d - .004], b = [w, low, d - .004];
  P.tri(top, a, tip, tint(col, 1.06)); P.tri(top, tip, b, tint(col, .95)); P.tri(a, b, tip, tint(col, .65));
}
