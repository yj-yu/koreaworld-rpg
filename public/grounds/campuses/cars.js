// The yellow bus of a kindergarten and an ambulance. ESTIMATED: shapes; no make is shown. +z is the way they drive.
// READ: school buses of children are yellow all over (도로교통법 시행규칙, the rule for 어린이통학버스); an ambulance is white with a green or red band.
import { tint } from '../../nature/kit.js';
import { DARK, GLASS, LAYER, WHITE, face, prism, rim, sideField, wheel } from '../../countryside/town/forms.js';
import { blockRect, level } from '../stand.js';

const YELLOW = [.88, .68, .12];
const RED = [.75, .16, .13];
const GREEN = [.12, .45, .3];
const RIM = [.72, .73, .72];

/** Body of a van: half its length and width, its height and where the bonnet begins */
function van({ far, near }, { l, w, h, colour, nose }) {
  prism(far, [[l, .38], [l, 1], [l - nose, 1.3], [l - nose - .62, h - .12], [l - nose - .95, h], [-l + .1, h], [-l, h - .25], [-l, .38]], -w, w, colour);
  const [z, y] = [l - nose + LAYER, 1.32];
  face(far, [[-w + .1, y, z], [w - .1, y, z], [w - .18, h - .2, z - .56], [-w + .18, h - .2, z - .56]], GLASS, [0, .5, 1]);
  for (const x of [-w + .08, w - .08]) for (const at of [l - .95, -l + 1.05]) {
    wheel(far, x, at, .36, .24, 8);
    rim(near, x * 1.02, at, .36, .24, .55, RIM);
  }
  for (const e of [-1, 1]) {
    near.box(e * (w - .3), .72, l + .005, .3, .2, .06, [.92, .92, .88], { bottom: true });
    near.box(e * (w - .14), .9, -l - .005, .16, .4, .06, RED, { bottom: true });
    near.box(e * (w + .13), 1.35, l - nose - .1, .16, .28, .08, DARK, { bottom: true });
  }
  near.box(0, .4, l + .02, 2 * w - .1, .2, .1, tint(DARK, 1.5), { bottom: true }).box(0, .4, -l - .02, 2 * w - .1, .2, .1, tint(DARK, 1.5), { bottom: true });
  near.box(0, .52, l + .075, .5, .11, .02, WHITE, { bottom: true }).box(0, .75, -l - .035, .5, .11, .02, WHITE, { bottom: true });
}

export function* bus(site, f, out) {
  const at = level(f, out, 1, 3.1);
  const [l, w, h] = [3.1, 1, 2.6];
  van(at, { l, w, h, colour: YELLOW, nose: .35 });
  yield;
  for (const e of [-1, 1]) {
    const x = e * (w + LAYER);
    sideField(at.far, x, 1.42, -.4, 4.4, .72, GLASS);
    sideField(at.far, x, 1.02, -.1, 5.7, .07, DARK);
    for (let k = 0; k < 4; k++) sideField(at.near, e * (w + 2 * LAYER), 1.42, -1.7 + k * 1.15, .09, .72, YELLOW);
    near4(at.near, e, h, l);
  }
  yield;
  sideField(at.near, w + 3 * LAYER, .5, 1.75, .75, 1.68, tint(GLASS, 1.35)); // the door is on the right side: +x of one who looks along +z is left, so -x is right
  sideField(at.near, -w - 3 * LAYER, .5, 1.75, .75, 1.68, tint(GLASS, 1.35));
  blockRect(f, out, 0, 0, 2, 6.2, at.high + h);
}
/** The lights of a school bus over windscreen and rear window */
function near4(S, e, h, l) {
  for (const z of [l - 1.15, -l + .3]) S.box(e * .7, h, z, .24, .13, .13, RED, { bottom: true }).box(e * .42, h, z, .2, .13, .13, [.9, .6, .15], { bottom: true });
}

export function* ambulance(site, f, out) {
  const at = level(f, out, 1, 2.7);
  const { far, near } = at;
  const [l, w, h] = [2.65, .98, 2.35];
  van(at, { l, w, h, colour: WHITE, nose: .75 });
  const band = site.look & 1 ? GREEN : RED;
  far.box(0, h, .7, 1.3, .16, .3, band, { bottom: true });
  yield;
  for (const e of [-1, 1]) {
    const x = e * (w + LAYER);
    sideField(far, x, .95, -.2, 4.7, .3, band);
    sideField(far, x, 1.42, .95, .95, .6, GLASS);
    sideField(near, x, 1.42, -1.1, 1.5, .55, tint(WHITE, .85));
    // a cross of green on both sides
    sideField(near, e * (w + 2 * LAYER), 1.6, -1.1, .42, .14, band);
    sideField(near, e * (w + 2 * LAYER), 1.46, -1.1, .14, .42, band);
    near.box(e * .48, h + .02, .7, .3, .17, .34, [.85, .2, .18], { bottom: true });
  }
  far.quad([w - .16, 1.35, -l - LAYER], [-w + .16, 1.35, -l - LAYER], [-w + .16, 1.95, -l - LAYER], [w - .16, 1.95, -l - LAYER], GLASS);
  blockRect(f, out, 0, 0, 2, 5.3, at.high + h);
}
