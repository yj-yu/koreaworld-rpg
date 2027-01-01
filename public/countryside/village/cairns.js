// Stone cairns that guard a village: the cone of the mainland (돌탑) with a long stone on top, and the stout tower of Jeju (방사탑) of basalt with a wooden crow or a stone figure.
// Sources: Seoji-ri in Andong 3 m across and 1.8 m high (koreascience.kr JAKO201035356347610), Cheongma-ri in Okcheon 5 m and 5 m (Encyclopedia of Korean Culture E0038811);
//   bangsatap mostly 2 to 3 m high on a foot of 3 to 4 m, a cone or a blunt cone, filled with rubble (same, E0021704).
// ESTIMATED: that those beside a road are at the small end of this, the courses, colours, the figure on top.
import { hash, tint } from '../../nature/kit.js';
import { TURN, face, groundRange, strawRope } from './forms.js';

const { cos, sin } = Math;
const FIELD = [.55, .53, .48];
const BASALT = [.29, .29, .3];
const WOOD = [.45, .38, .3];

/** Rough courses from the ground up; profile(t): radius at the share t of the height */
function* courses(S, N, { h, n, sides, foot, profile, col, seed }) {
  const at = (i, j, y) => {
    const a = (j % sides + (i % 2) * .5) / sides * TURN;
    const r = profile(i / n) * (.95 + .1 * hash(seed, i * 17 + j % sides, 1));
    return [cos(a) * r, y + (i && i < n ? .1 * (hash(seed, i * 17 + j % sides, 2) - .5) : 0), sin(a) * r];
  };
  const level = i => (i ? h * i / n : foot);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < sides; j++) {
      const shade = q => tint(col, (.72 + .5 * hash(seed, i * 31 + j, q)) * (i ? 1 : .9));
      const low = at(i, j, level(i));
      const next = at(i, j + 1, level(i));
      // rows are set off by half a stone, so the triangles alternate
      const over = i % 2 ? at(i + 1, j + 1, level(i + 1)) : at(i + 1, j, level(i + 1));
      const beside = i % 2 ? at(i + 1, j + 2, level(i + 1)) : at(i + 1, j + 1, level(i + 1));
      face(S, [low, next, over], shade(3), [low[0] + next[0], .4, low[2] + next[2]]);
      face(S, [next, over, beside], shade(4), [over[0] + beside[0], .4, over[2] + beside[2]]);
    }
    yield;
  }
  for (let j = 0; j < sides; j++) face(S, [at(n, j, h), at(n, j + 1, h), [0, h + .05, 0]], tint(col, .95 + .2 * hash(seed, j, 5)), [0, 1, 0]);
  // single stones that stand out of the wall
  for (let k = 0; k < 34; k++) {
    const t = (k + .5) / 34 * .96;
    const a = k * 2.4;
    const r = profile(t) * .97;
    const s = (.42 - .16 * t) * (.8 + .4 * hash(seed, k, 7));
    N.box(cos(a) * r, h * t, sin(a) * r, s, s * .42, s * .7, tint(col, .7 + .6 * hash(seed, k, 6)), { taper: .82, yaw: Math.atan2(cos(a), sin(a)) + .5 * (hash(seed, k, 8) - .5), bottom: true });
    if (k % 12 === 11) yield;
  }
}

/** p: a piece of layGate, rope: { paper } at the time of the rite or null */
export function* cairn(env, out, p, rope) {
  const seed = Math.round(p.x) + Math.round(p.z) * 3;
  const jeju = p.kind === 'bangsatap';
  const { low, high } = groundRange(env.H, p.x, p.z, 1.5);
  const F = out.far.at(p.x, high, p.z);
  const N = out.near.at(p.x, high, p.z);
  const h = jeju ? 2.1 + .5 * hash(seed, 1) : 1.8 + .6 * hash(seed, 1);
  const r = 1.45 + .1 * hash(seed, 2);
  const blunt = jeju ? .62 : .26;
  const profile = t => r * (1 - (1 - blunt) * (jeju ? t : t ** 1.15));
  yield* courses(F, N, { h, n: 5, sides: 9, foot: low - high - .15, profile, col: jeju ? BASALT : FIELD, seed });
  if (!jeju) {
    F.rock(0, h, 0, .17, .42, .13, tint(FIELD, 1.1), { seed, sides: 6, rows: 3, sunk: .22, rough: .15 });
    if (rope) strawRope(N, profile(.62) + .1, h * .62, seed % 5, rope.paper);
  } else if (p.figure) {
    // a small stone man, a round head on a block
    F.rock(0, h, 0, .17, .34, .15, tint(BASALT, 1.25), { seed, sides: 7, rows: 3, sunk: .2, rough: .08, smooth: true });
    F.rock(0, h + .48, 0, .12, .14, .12, tint(BASALT, 1.35), { seed: seed + 1, sides: 7, rows: 3, sunk: .3, rough: .06, smooth: true });
  } else {
    F.bar([0, h - .1, 0], [0, h + .8, 0], .03, .025, 5, WOOD);
    F.bar([-.18, h + .83, 0], [.1, h + .86, 0], .03, .075, 6, tint(WOOD, .6), 2);
    F.bar([.1, h + .87, 0], [.24, h + .95, 0], .05, .04, 6, tint(WOOD, .6), 1);
    F.bar([.23, h + .95, 0], [.36, h + .93, 0], .025, .006, 4, tint(WOOD, .45), 1);
  }
  out.solid(p.x, p.z, r * .74, high + h);
}
