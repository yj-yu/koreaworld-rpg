// The stone furniture of Korean graves, each piece round the origin of the sculpture with its front to +z and its foot under the ground:
// offering table, incense stone, watching pillars, officials, lantern, headstone, guardian animals, railings. Sizes are typical ones of
// Joseon graves (a table of about 1.5 m, officials a little under life size), not surveys of single graves.
import { tint } from '../../nature/kit.js';
import { slab, turned, worn } from '../stone.js';
const { PI, cos, sin } = Math;

const DUG = -.35; // how far every foot goes into the ground

/** Offering table (sangseok) on two drum feet with the incense stone before it. */
export function table(S, col, seed, k = 1) {
  S.box(0, DUG, 0, 1.25 * k, .52, .75 * k, worn(col, seed, 1, .3));
  slab(S, .17, .24, 1.55 * k, .95 * k, worn(col, seed, 2), { bevel: .03 });
  S.box(0, DUG, .85 * k, .34, .62, .28, worn(col, seed, 3), { taper: .85 });
}

/** Watching pillar (mangjuseok): eight sided shaft on a base with a bud on top. */
export function pillar(S, col, seed, h = 1.75) {
  S.box(0, DUG, 0, .46, DUG * -1 + .16, .46, worn(col, seed, 4, .4));
  const shaft = [[.17, .16], [.14, h * .8], [.2, h * .83], [.1, h * .87], [.14, h * .94], [0, h]];
  turned(S, shaft, 6, worn(col, seed, 5), { flat: true });
}

/** Standing official. A civil one holds a tablet and wears a square court hat, a military one leans on his sword and wears a helmet. */
export function official(S, col, seed, { h = 1.7, soldier = false } = {}) {
  const c = worn(col, seed, 6, .15), y = v => v * h;
  turned(S, [[.32, DUG], [.29, y(.1)], [.24, y(.45)], [.31, y(.68)], [.13, y(.77)]], 7, c, { sz: .78 });
  turned(S, [[.11, y(.75)], [.16, y(.81)], [.15, y(.89)]], 7, tint(c, 1.06), { sz: .95 });
  for (const e of [-1, 1]) S.box(e * .2, y(.42), .1, .14, y(.21), .26, tint(c, .95));
  S.box(0, y(.52), .24, .38, .13, .16, tint(c, 1.03), { bottom: true });
  if (soldier) {
    turned(S, [[.19, y(.87)], [.16, y(.95)], [0, y(1.05)]], 7, tint(c, .92));
    S.box(0, DUG, .33, .08, y(.56) - DUG, .05, tint(c, .85));
    return;
  }
  S.box(0, y(.87), .01, .31, y(.05), .3, tint(c, .92));
  S.box(0, y(.92), -.05, .24, y(.08), .17, tint(c, .92));
  S.box(0, y(.55), .32, .08, y(.2), .03, tint(c, 1.1));
}

/** Grave lantern (jangmyeongdeung): thick base, light chamber with openings, hipped roof with a bud. It is not lit today. */
export function lantern(S, col, seed, h = 1.8) {
  const c = worn(col, seed, 7, .2);
  turned(S, [[.4, DUG], [.4, .14], [.24, .22], [.22, h * .36], [.38, h * .42], [.36, h * .48]], 8, c, { flat: true, twist: PI / 8 });
  S.box(0, h * .48, 0, .4, h * .2, .4, tint(c, 1.04));
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2;
    S.box(sin(a) * .2, h * .51, cos(a) * .2, .18, h * .13, .02, [.13, .12, .11], { yaw: a });
  }
  turned(S, [[.24, h * .66], [.44, h * .69], [.4, h * .74], [.12, h * .88], [.13, h * .94], [0, h]], 8, tint(c, .94), { flat: true, twist: PI / 8 });
}

/** Headstone: a slab on a base with a rounded head, or under a small hipped roof stone. */
export function headstone(S, col, seed, { h = 1.4, w = h * .4, roof = false, face = col } = {}) {
  const c = worn(face, seed, 8), d = w * .32, foot = .2;
  S.box(0, DUG, 0, w * 1.6, foot - DUG, d * 2.6, worn(col, seed, 9, .4), { taper: .94 });
  if (roof) {
    S.box(0, foot, 0, w, h * .76, d, c);
    S.box(0, foot + h * .76, 0, w * 1.5, h * .06, d * 2.6, tint(c, .9), { bottom: true });
    S.box(0, foot + h * .82, 0, w * 1.5, h * .15, d * 2.6, tint(c, .94), { taper: .45 });
    return;
  }
  const side = foot + h * .82, head = Array.from({ length: 7 }, (_, i) => [cos(i / 6 * PI) * w / 2, side + sin(i / 6 * PI) * h * .18]);
  const outline = [[-w / 2, foot], [w / 2, foot], ...head];
  for (let i = 1; i < outline.length - 1; i++) {
    const [a, b, e] = [outline[0], outline[i], outline[i + 1]], at = (p, z) => [p[0], p[1], z];
    S.tri(at(a, d / 2), at(b, d / 2), at(e, d / 2), c);
    S.tri(at(a, -d / 2), at(e, -d / 2), at(b, -d / 2), c);
    S.quad(at(b, d / 2), at(b, -d / 2), at(e, -d / 2), at(e, d / 2), tint(c, .95));
  }
  S.quad([-w / 2, foot, -d / 2], [-w / 2, foot, d / 2], [-w / 2, side, d / 2], [-w / 2, side, -d / 2], tint(c, .95));
}

/** Guardian animal of a royal tomb, looking to +z: a sheep with curled horns or a seated tiger. */
export function beast(S, col, seed, tiger) {
  const c = worn(col, seed, 10, .2);
  S.box(0, DUG, 0, .5, .45, 1.15, tint(c, .92));
  if (tiger) {
    S.bar([0, .12, -.4], [0, .72, .18], .27, .2, 6, c, 2);
    for (const e of [-1, 1]) S.bar([e * .13, .08, .4], [e * .12, .6, .2], .08, .09, 5, c);
    S.rock(0, .84, .3, .2, .19, .22, c, { rough: .05, sunk: .5, sides: 6, rows: 2, smooth: true });
    return;
  }
  S.box(0, .08, 0, .28, .3, .72, tint(c, .85));
  S.bar([0, .52, -.48], [0, .55, .36], .22, .2, 7, c, 2);
  S.rock(0, .78, .5, .13, .16, .21, c, { rough: .05, sunk: .5, sides: 6, rows: 2, smooth: true });
  for (const e of [-1, 1]) S.rock(e * .14, .82, .42, .05, .1, .1, tint(c, .9), { rough: 0, sunk: .5, sides: 5, rows: 1 });
}

/**
 * Stone railing round local (cx, cz): n posts with bud heads and an eight sided rail on a short prop between them. The sculpture must be at home().
 * has(i): whether post i still stands; a rail needs both its posts.
 */
export function railing(S, at, { cx = 0, cz = 0, r, n = 8, h = .95, col, seed, has = () => true }) {
  const spot = i => {
    const a = (i + .5) / n * 2 * PI, u = cx + sin(a) * r, v = cz + cos(a) * r;
    return [u, at.ground(u, v), v];
  };
  for (let i = 0; i < n; i++) {
    if (!has(i)) continue;
    const p = spot(i), yaw = (i + .5) / n * 2 * PI, c = worn(col, seed, 20 + i);
    S.box(p[0], p[1] + DUG, p[2], .2, h * .82 - DUG, .2, c, { yaw });
    turned(S, [[.07, p[1] + h * .82], [.12, p[1] + h * .9], [0, p[1] + h * 1.06]], 5, c, { cx: p[0], cz: p[2] });
    if (!has((i + 1) % n)) continue;
    const q = spot(i + 1), mid = [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2], up = v => [v[0], v[1] + h * .62, v[2]];
    S.bar(up(p), up(q), .07, .07, 5, tint(c, 1.04));
    const g = at.ground(...mid), rail = (p[1] + q[1]) / 2 + h * .56;
    S.box(mid[0], g + DUG, mid[1], .16, Math.max(.1, rail - g) - DUG, .13, tint(c, .94), { yaw: yaw + PI / n });
  }
  return S;
}
