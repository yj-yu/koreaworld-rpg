// Forts and towers among the names of the pavilion kind: a stretch of a coastal gun fort (돈대, a ring of squared granite with gun openings and
// a parapet; the real ring is 30 to 40 m wide, here only the part with the gate), the stone watch towers of police stations of about 1950
// (round, with loopholes), the tower of a prison wall (square, white, with a cabin), and white harbour lighthouses.
import { hash, tint } from '../../nature/kit.js';
import { DARK, GRANITE, courses, turned, worn } from '../stone.js';
import { levels } from './hall.js';
import { railing, polygon, around, along } from './timber.js';
const { PI, cos, sin } = Math;
const WHITE = [.88, .87, .83], GLASS = [.2, .26, .3];

/** The gate stretch of a gun fort. */
export function* fort({ far, near, out, at }, { seed, size: [w, d] }) {
  const { high } = levels(at, w, d), top = high + 2.5, gate = 1.3, side = (w - gate) / 2;
  for (const e of [-1, 1]) {
    const x = e * (gate + side) / 2;
    far.box(x, -.4, 0, side, top + .4, d, worn(GRANITE, seed, e + 3), { top: [.45, .42, .33] });
    for (const u of [-.25, .25]) out.solid(...at.at(x + u * side, 0), side * .42, at.y + top);
    const [wx, wz] = at.at(x, 0);
    near.at(wx, at.y, wz, at.yaw);
    courses(near, -.2, top + .2, side, d / 2 + .02, 7, .9, GRANITE, seed + e);
    near.at(at.x, at.y, at.z, at.yaw);
    yield;
  }
  const door = high + 1.85;
  far.box(0, door, 0, gate + .5, top - door + .02, d + .04, worn(GRANITE, seed, 8), { bottom: true });
  far.box(0, -.4, 0, gate + .02, high + .45, d - .02, DARK);
  yield;
  // parapet with gaps for the guns
  for (let i = 0; i < 4; i++) {
    const u = (i - 1.5) * w / 4;
    far.box(u, top, d / 2 - .35, w / 4 - .4, .75, .6, worn(DARK, seed, i), { top: tint(DARK, 1.15) });
  }
}

/** Watch tower: round of field stones, or the square white one of a prison. */
export function* watchtower({ far, near, out, at }, { seed, name, size: [w] }) {
  const { high } = levels(at, w * .7, w * .7), base = high, r = 1.35;
  if (/형무소/.test(name)) {
    far.box(0, -.4, 0, 2.2, base + 5.4, 2.2, WHITE, { taper: .86 });
    yield;
    const y = base + 5;
    far.box(0, y - .15, 0, 2.8, .2, 2.8, tint(WHITE, .8), { bottom: true });
    far.box(0, y, 0, 1.9, 1.9, 1.9, GLASS);
    for (const i of [-1, 1]) for (const j of [-1, 1]) far.box(i * .92, y, j * .92, .16, 1.9, .16, WHITE);
    far.box(0, y, 0, 2, .8, 2, WHITE); far.box(0, y + 1.9, 0, 2.7, .18, 2.7, tint(WHITE, .9), { bottom: true });
    out.solid(at.x, at.z, 1.1, at.y + y);
    return;
  }
  const h = 5.6 + hash(seed, 51), sides = 12;
  turned(far, [[r * 1.15, -.4], [r, base + h * .7], [r * 1.02, base + h], [r * .8, base + h], [r * .78, base + h - .8], [0, base + h - .8]], sides, worn(DARK, seed, 1), { flat: true });
  yield;
  const at2 = (a, y, q) => [sin(a) * q, y, cos(a) * q];
  for (let k = 0; k < 90; k++) { // field stones: patches of other greys
    const row = k / 10 | 0, a = (k % 10 + (row % 2) / 2) / 10 * 2 * PI, y = base + .2 + row * h / 9.6, q = r * 1.165 - (y + .4) / (base + h * .7 + .4) * r * .15 + (y > base + h * .7 ? .02 : 0), t = .2;
    near.quad(at2(a - t, y, q), at2(a + t, y, q), at2(a + t * .93, y + .46, q - .008), at2(a - t * .93, y + .46, q - .008), worn(GRANITE, seed, k));
    if (k % 30 === 29) yield;
  }
  for (const [row, n] of [[.45, 4], [.78, 6]]) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, p = at2(a, base + h * row, r * 1.04); far.box(...p, .2, .42, .22, [.08, .08, .08], { yaw: a }); }
  far.box(...at2(0, base - .1, r * 1.1), .8, 1.75, .24, [.22, .16, .12]);
  out.solid(at.x, at.z, r, at.y + base + h);
}

/** White round lighthouse with a gallery and a lantern room. */
export function* lighthouse({ far, near, out, at }, { seed, size: [w] }) {
  const { high } = levels(at, w * .7, w * .7), h = 7 + 2 * hash(seed, 52), y = high + h;
  turned(far, [[1.45, -.4], [1.4, high + .3], [1.15, high + .3], [.85, y - .3], [1.25, y], [0, y]], 14, WHITE);
  yield;
  around(polygon(8, 1.15), (a, b) => railing(near, a, b, y, { high: .8, out: 0, col: WHITE }));
  turned(far, [[.62, y], [.62, y + .5]], 10, WHITE); turned(far, [[.56, y + .5], [.56, y + 1.4]], 10, GLASS);
  turned(far, [[.72, y + 1.36], [.7, y + 1.46], [.3, y + 1.85], [.06, y + 1.95], [.05, y + 2.3], [0, y + 2.32]], 10, [.6, .16, .12]);
  yield;
  along(far, [-.42, 1.22], [.42, 1.22], high - .1, high + 2, .2, [.3, .36, .38]);
  for (const k of [.45, .72]) far.box(0, high + h * k, 1.15 - .36 * k, .4, .6, .2, GLASS);
  out.solid(at.x, at.z, 1.3, at.y + y);
}
