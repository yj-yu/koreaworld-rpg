// Roof frame of a hall that stays visible: rafters with plaster between them seen from below, cross frames with a carved lotus
// board under the ridge, and gables without wind boards. Frames look along the depth of the hall: y up, z from the rear to the front.
const { abs, round, max, PI } = Math;

/** Underside of the tiles as a function of z. eave, rise and EZ as given to roof(). */
export const underside = ({ eave, rise, EZ }, depth = .3) => z => { const s = 1 - abs(z) / EZ; return eave + rise * (.62 * s + .38 * s * s) - depth; };

/** Plaster and rafters between the two long walls, from x0 to x1. */
export function rafterCeiling(k, { x0, x1, Z, top, plaster = '#ddd6c6', wood = '#5d4735', pitch = .42, w = .15 }) {
  const P = [-Z, -Z / 2, 0, Z / 2, Z], n = round((x1 - x0) / pitch), down = (a, b, za, zb, dy, c) => k.poly([[a, top(za) - dy, za], [b, top(za) - dy, za], [b, top(zb) - dy, zb], [a, top(zb) - dy, zb]], c);
  for (let j = 0; j < 4; j++) {
    down(x0, x1, P[j], P[j + 1], 0, k.v(plaster, .02).map(v => v * .7));
    for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + .5) / n; down(x - w / 2, x + w / 2, P[j], P[j + 1], .1, k.v(wood, .1)); }
  }
}
/** Purlins along the hall: under the ridge, over the middle and over both walls. ends stick out of the gables. */
export function purlins(k, { x0, x1, Z, top, wood = '#6d5540', size = .26 }) {
  for (const z of [-Z, -Z / 2, 0, Z / 2, Z]) { const y = top(z) - .1 - size / 2; k.beam([x0, y, z], [x1, y, z], size, size, wood, { ends: 'both', top: false }); k.beam([x0 + .25, y - size * .75, z], [x1 - .25, y - size * .75, z], size * .45, size * .55, wood, { ends: 'both', top: false }); }
}
// Outline of a lotus board, right half from its foot upwards: waves that end in a scroll under the ridge purlin.
const LOTUS = [[.62, 0], [.74, .1], [.6, .2], [.66, .34], [.46, .4], [.52, .56], [.32, .62], [.36, .78], [.2, .84], [.2, 1]];
/** Cross frame at x: main beam over the columns, two struts, collar beam, lotus board. sides: faces to draw, 1 and or -1. */
export function truss(k, x, { Z, H, top, wood = '#6a513d', carved = '#7d624a', sides = [1, -1], beam = [.34, .42] }) {
  const y0 = H + .12, y1 = y0 + beam[1], m = top(Z / 2) - .62, r = top(0) - .5, c = k.v(carved, .05), dark = c.map(v => v * .5);
  k.beam([x, y0 + beam[1] / 2, -Z - .35], [x, y0 + beam[1] / 2, Z + .35], beam[0], beam[1], wood, { ends: 'both' });
  k.beam([x, m, -Z / 2 - .3], [x, m, Z / 2 + .3], .24, .28, wood, { ends: 'both' });
  for (const s of [-1, 1]) k.box(x - .13, x + .13, y1, m - .14, s * Z / 2 - .14, s * Z / 2 + .14, carved, { skip: 'tb' });
  const h = r - m - .14, W = max(.7, h * 1.05), y = v => m + .14 + h * v;
  for (const s of sides) {
    const f = k.at(x, 0, s * PI / 2), d = .07;
    for (let i = 0; i + 1 < LOTUS.length; i++) { const [a, b] = [LOTUS[i], LOTUS[i + 1]]; f.poly([[-a[0] * W, y(a[1]), d], [a[0] * W, y(a[1]), d], [b[0] * W, y(b[1]), d], [-b[0] * W, y(b[1]), d]], c); }
    for (const q of [-1, 1]) for (const v of [.16, .42, .66]) { const z = q * W * (.4 - v * .32), e = .09; f.poly([[z - e, y(v), d + .012], [z, y(v) - e, d + .012], [z + e, y(v), d + .012], [z, y(v) + e, d + .012]], dark); }
    f.poly([[-.05, y(.08), d + .014], [.05, y(.08), d + .014], [.05, y(.9), d + .014], [-.05, y(.9), d + .014]], dark);
  }
}
/** Plaster of an open gable above y0 on the plane x, following the roof; s is the side it faces. inner draws the other face too. */
export function gablePlaster(k, x, s, { Z, y0, top, hex = '#e8e4da', inner = true }) {
  const P = [-Z, -Z / 2, 0, Z / 2, Z], c = k.v(hex, .03);
  for (let j = 0; j < 4; j++) for (const q of inner ? [1, -1] : [1]) { const [a, b] = [P[j], P[j + 1]], e = x - (q > 0 ? 0 : s * .06), F = [[e, y0, b], [e, y0, a], [e, top(a), a], [e, top(b), b]]; k.poly(s * q > 0 ? F : F.reverse(), q > 0 ? c : c.map(v => v * .8)); }
}
