// The shapes of a paragliding launch: the notice board, a windsock on its pole, the cross on the landing field, a tandem wing with its
// lines, and the pilot who sits behind the passenger. Each is bound to one bone of the mesh (../../rig.js); z of a bone looks ahead.
// All are drawn from general knowledge of such things, not from the gear of one operator: sizes and colours are ESTIMATES.
import { WING } from './plan.js';
const STEEL = 0x8d969c, DARK = 0x2a3036, WOOD = 0x6d5238, WHITE = 0xf4f4ee, SOCK = [0xe8552d, 0xf4f4ee];
const { sin, cos, asin, atan2, hypot, PI } = Math, rgb = hex => [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255].map(c => c ** 2.2);

/** the board of the launch, on two posts */
export function board(T, b) {
  T.box(b, WOOD, -.8, .8, 0, .09, 1.6, .09).box(b, WOOD, .8, .8, 0, .09, 1.6, .09).box(b, 0x2c6e8f, 0, 1.5, 0, 1.8, .9, .07).box(b, WHITE, 0, 1.5, .04, 1.6, .7, .01).box(b, 0xe8552d, -.3, 1.6, .047, .7, .12, .004).box(b, 0x2c6e8f, .1, 1.4, .047, 1.1, .05, .004);
}
/** a windsock: the pole stands on the origin, the sock streams along +z from the top (turn the bone to the wind) */
export function sock(T, b) {
  T.box(b, STEEL, 0, 2.6, 0, .07, 5.2, .07);
  for (let i = 0; i < 5; i++) { const r = .26 - i * .035; T.box(b, SOCK[i % 2], 0, 5.05 - i * .05, .2 + i * .36, r * 2, r * 2, .36, { rx: .12 }); }
}
/** the mark of the landing field: a white cross flat on the grass */
export function cross(T, b) { T.box(b, WHITE, 0, .03, 0, 6, .02, .9).box(b, WHITE, 0, .03, 0, .9, .02, 6); }
/** a tandem wing over the origin (the carabiners of the harness): an arc of cells, two rows of lines, the risers.
    W: span and line length; N cells; deep: chord in the middle; taper: how much narrower the tips are (a parachute is nearly square) */
export function wing(T, b, hex = 0xe8552d, stripe = 0xf7c531, W = WING, N = 16, deep = 2.9, taper = .62) {
  const R = W.lines, half = asin(W.span / 2 / R), pos = [], nor = [], col = [], at = (i, r) => { const a = -half + 2 * half * i / N; return [sin(a) * r, cos(a) * r, a]; };
  const chord = i => deep * (1 - taper * Math.abs(i / N * 2 - 1) ** 2.2), tri = (p, n, c) => { for (const q of p) pos.push(...q); for (let k = 0; k < 3; k++) { nor.push(...n); col.push(...c); } };
  for (let i = 0; i < N; i++) {
    const [x0, y0, a0] = at(i, R), [x1, y1] = at(i + 1, R), [u0, v0] = at(i, R - .24), [u1, v1] = at(i + 1, R - .24), c0 = chord(i), c1 = chord(i + 1), am = a0 + half / N, n = [sin(am), cos(am), 0], m = [-n[0], -n[1], 0];
    const top = rgb(i === 2 || i === N - 3 || i === (N >> 1) - 1 || i === N >> 1 ? stripe : hex), low = rgb(WHITE), f0 = c0 * .36, f1 = c1 * .36, r0 = -c0 * .64, r1 = -c1 * .64;
    tri([[x0, y0, f0], [x1, y1, f1], [x1, y1, r1]], n, top); tri([[x0, y0, f0], [x1, y1, r1], [x0, y0, r0]], n, top);
    tri([[u0, v0, f0], [u1, v1, r1], [u1, v1, f1]], m, low); tri([[u0, v0, f0], [u0, v0, r0], [u1, v1, r1]], m, low);
    tri([[x0, y0, f0], [u0, v0, f0], [u1, v1, f1]], [0, 0, 1], top); tri([[x0, y0, f0], [u1, v1, f1], [x1, y1, f1]], [0, 0, 1], top); // the open nose of the cells
  }
  T.raw(b, pos, nor, col);
  // lines: from the two risers up to the under side, a front and a rear row
  const line = (ax, ay, az, bx, by, bz) => { const dx = bx - ax, dy = by - ay, dz = bz - az, L = hypot(dx, dy, dz); T.box(b, DARK, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, .012, L, .012, { rz: -asin(dx / L), rx: atan2(dz, dy) }); };
  for (const side of [-1, 1]) {
    T.box(b, DARK, side * .24, .28, 0, .035, .56, .035);
    for (let i = 1; i < N / 2; i += 2) { const k = side < 0 ? i : N - i, [x, y] = at(k, R - .24), c = chord(k); line(side * .24, .56, .04, x, y, c * .22); line(side * .24, .56, -.04, x, y, -c * .4); }
  }
}
/** the tandem pilot: seated behind and a little above the passenger, hands up on the brakes; the origin is the passenger's seat */
export function pilot(T, b) {
  T.box(b, 0x2f4d6b, 0, .52, -.42, .42, .56, .26).box(b, DARK, 0, .2, -.34, .5, .3, .5).box(b, 0xd9b08c, 0, .93, -.4, .2, .22, .2).box(b, 0xd8362c, 0, 1.0, -.41, .25, .16, .26);
  for (const s of [-1, 1]) T.box(b, 0x39424d, s * .13, .16, -.02, .14, .14, .5).box(b, 0x39424d, s * .13, -.06, .2, .12, .42, .13).box(b, 0x2f4d6b, s * .3, .92, -.34, .09, .5, .09, { rz: s * -.25 });
}
export { PI };
