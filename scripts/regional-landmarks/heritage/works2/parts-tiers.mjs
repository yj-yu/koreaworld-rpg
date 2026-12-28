// Hall in two tiers: a painted timber hall under a tiled skirt roof, and over its middle a small upper storey with a hip and gable roof.
// Both storeys are the hall of ../halls-chungcheong/parts-hall.mjs; the lower roof is cut open where the upper walls rise through it.
import { roofLine, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { quad } from '../halls-chungcheong/parts-doors.mjs';
import { keep } from '../halls-south/parts-site.mjs';

const { abs, min } = Math, half = a => a.reduce((s, v) => s + v, 0) / 2;

/** low, up: options of timberHall (bx, bz, colH, over, rise, faces, set, between ...). sink: how far the upper storey starts below the
 *  line where the lower tiles meet its wall. Returns the sizes of both storeys, up.y is the foot of the upper one. */
export function twoTier(k, { low, up, sink = .25, p }) {
  const UX = half(up.bx), UZ = half(up.bz); let L;
  keep(k, (x, y, z) => y < low.colH + .6 || abs(x) > UX - .12 || abs(z) > UZ - .12, () => { L = timberHall(k, { kind: 'paljak', split: .97, p, ...low }); });
  const s = min((L.EZ - UZ) / L.EZ, (L.EX - UX) / L.EZ), y = roofLine(L.eave, L.rise)(s) - sink, f = k.at(0, 0, 0, y);
  // Flashing of ridge tiles round the foot of the upper walls hides the joint with the lower roof.
  for (const [g, u, d] of [[f, UX, UZ], [f.at(0, 0, Math.PI), UX, UZ], [f.at(0, 0, Math.PI / 2), UZ, UX], [f.at(0, 0, -Math.PI / 2), UZ, UX]]) g.box(-u - .3, u + .3, sink - .3, sink + .24, d, d + .3, '#3d4246', { skip: 'n' });
  return { L, U: { ...timberHall(f, { kind: 'paljak', bases: false, p, ...up }), y } };
}

/** Low upper wall: painted boards below, a row of upright bars above in front of dark paper, lit from inside. For the draw field of a bay. */
export const barred = ({ foot = .45, bars = 9, board = '#2f6e58', wood = '#8a3327', dark = '#2a2622', lit = false } = {}) => (k, w, y0, y1) => {
  const m = y0 + (y1 - y0) * foot, a = w / 2; quad(k, -a, a, y0, m, 0, board); quad(k, -a, a, m, y1, -.02, lit ? '#b08a4e' : dark, lit ? 2 : 0);
  for (let i = 0; i < 3; i++) quad(k, -a + w * (i + .12) / 3, -a + w * (i + .88) / 3, y0 + .12, m - .1, .012, '#3f8a6f');
  for (let i = 0; i < bars; i++) { const x = -a + w * (i + .5) / bars; quad(k, x - .025, x + .025, m, y1, .03, wood); } k.box(-a, a, m - .05, m + .05, 0, .07, wood, { skip: 'new' });
};

/** Bay with folded white blinds left and right of a dark entrance between green shutters, as the lower hall is furnished. */
export const blinds = ({ wood = '#8a3327', green = '#3f7d5f', cloth = '#ded9cb', dark = '#1b1714', glow = false } = {}) => (k, w, y0, y1) => {
  const a = w / 2, h = y1 - .42; k.box(-a, a, y0, y0 + .22, -.09, .11, wood, { skip: 'newb' }); quad(k, -a, a, h, y1, 0, '#2f6656'); k.box(-a, a, h - .06, h + .06, 0, .09, wood, { skip: 'new' });
  quad(k, -a, a, y0 + .22, h, -.03, dark); if (glow) quad(k, -w * .1, w * .1, y0 + .9, y0 + 1.5, -.02, '#b5823a', 2);
  for (const s of [-1, 1]) {
    const q = (u, v, c, d, z, hex) => quad(k, min(s * u, s * v), Math.max(s * u, s * v), c, d, z, hex);
    q(a * .56, a, y0 + .22, h, .0, green); q(a * .3, a * .64, y0 + .62, h, .02, cloth); q(a * .3, a * .64, y0 + .22, y0 + .62, .02, green); for (const u of [.3, .64]) q(a * u, a * u + .05, y0 + .22, h, .04, green);
    for (let i = 1; i < 4; i++) q(a * (.66 + .085 * i), a * (.66 + .085 * i) + .025, y0 + .3, h, .012, '#69a184');
  }
};
