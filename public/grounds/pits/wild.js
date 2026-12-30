// Ground that waits for something new: weeds as high as a man, the broken floor of a hall that is gone, and the steel hoarding along the street.
//   ESTIMATED: what grows there, how much is left, sizes and colours.
import { hash, mix, tint } from '../../nature/kit.js';
import { levels, solid, strip } from '../barriers/lay.js';

const TURN = 2 * Math.PI;
const GREEN = [[.3, .37, .19], [.36, .41, .22], [.27, .34, .2], [.42, .43, .26]];
const DRY = [[.56, .48, .33], [.5, .42, .3], [.6, .53, .38], [.45, .38, .29]];
const FLOOR = [[.6, .59, .55], [.55, .54, .52]];
const SHEET = [[.78, .78, .74], [.6, .68, .7], [.7, .72, .66], [.62, .62, .6]];
const RUST = [.46, .3, .21];

/** Tufts of tall weeds. season as public/grounds/barriers/earth.js counts: 0 winter, 1 spring, 2 summer, 3 autumn */
export function* weeds({ size, look, seed, season }, f, out) {
  const tall = [.55, .6, 1.25, 1.15][season]; // laid by snow, young, grown, dry
  const dry = [1, .25, 0, .55][season];
  const tufts = Math.round(9 + size * 2.2);
  for (let k = 0; k < tufts; k++) {
    const a = hash(seed, k, 41) * TURN;
    const d = size * .92 * Math.sqrt(hash(seed, k, 42));
    const [u, v] = [d * Math.cos(a), d * Math.sin(a)];
    const g = f.ground(u, v) - .05;
    const kind = (look + k) % 4;
    const colour = mix(GREEN[kind], DRY[kind], Math.min(1, dry * (.7 + .5 * hash(seed, k, 43))));
    const high = tall * (.55 + .75 * hash(seed, k, 44));
    for (const [S, n] of [[out.far, 5], [out.near, 12]]) {
      f.put(S, u, v).mark(0, 0, high * 1.4);
      for (let i = 0; i < n; i++) {
        const [t, r] = [hash(seed + k, i, S === out.far ? 45 : 46) * TURN, .1 + .5 * hash(seed + k, i, 47)];
        const [x, z] = [r * Math.sin(t), r * Math.cos(t)];
        S.blade(x, g - f.ground(u, v), z, high * (.6 + .4 * hash(seed + k, i, 48)), S === out.far ? .2 : .07, t, high * .28, tint(colour, .8 + .4 * hash(seed + k, i, 49)));
      }
      S.mark();
    }
    if (k % 6 === 5) yield;
  }
}

/** What is left of a concrete floor: plates that have sunk and turned a little, gaps between them */
export function* slab({ long, wide, look, seed }, f, out) {
  const colour = FLOOR[look % 2];
  const [n, m] = [Math.max(1, Math.round(long / 4)), Math.max(1, Math.round(wide / 4))];
  const corner = (i, j) => {
    const [a, b] = [hash(seed, i * 9 + j, 51) - .5, hash(seed, i * 9 + j, 52) - .5];
    return [((i + (i % n ? a * .5 : 0)) / n - .5) * long, ((j + (j % m ? b * .5 : 0)) / m - .5) * wide];
  };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const q = k => hash(seed + 7, i * 9 + j, k);
      if (q(53) < .16) continue; // this one was taken up
      const P = [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)];
      const [cu, cv] = [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / 4);
      const up = p => f.ground(...p) + .1 + .1 * q(54) + (p[0] - cu) * .03 * (q(55) - .5) + (p[1] - cv) * .03 * (q(56) - .5);
      const T = P.map(([u, v]) => [cu + (u - cu) * .96, cv + (v - cv) * .96]).map(p => [p[0], up(p), p[1]]);
      const S = f.zero(out.far);
      const top = tint(colour, .85 + .2 * q(57));
      S.quad(T[3], T[2], T[1], T[0], top);
      T.forEach((p, k) => {
        const o = T[(k + 1) % 4];
        S.quad(p, o, [o[0], f.ground(o[0], o[2]) - .1, o[2]], [p[0], f.ground(p[0], p[2]) - .1, p[2]], tint(top, .7));
      });
      // cracks and stains
      const N = f.zero(out.near);
      const at = (s, t) => [0, 1, 2].map(k => (T[0][k] * (1 - s) + T[1][k] * s) * (1 - t) + (T[3][k] * (1 - s) + T[2][k] * s) * t + (k === 1 ? .035 : 0));
      let last = [q(58), 0];
      for (let k = 1; k <= 4; k++) {
        const next = [Math.max(.03, Math.min(.97, last[0] + (q(58 + k) - .5) * .5)), k / 4];
        N.quad(at(next[0] - .012, next[1]), at(next[0] + .012, next[1]), at(last[0] + .012, last[1]), at(last[0] - .012, last[1]), tint(colour, .4));
        last = next;
      }
      for (let k = 0; k < 4; k++) {
        const [u, v] = corner(i + (k & 1), j);
        f.put(N, u, v).blade((k - 1.5) * .12, 0, .05, .35 + .3 * q(70 + k), .06, q(74 + k) * TURN, .12, DRY[k]);
      }
    }
    yield;
  }
}

const PANEL = 2.4; // metres from post to post

/** Folded sheets between posts. site: a line of two points as the barriers have them, high */
export function* hoarding(site, env, out) {
  const { far, near } = out;
  const colour = SHEET[site.look % SHEET.length];
  let n = 0;
  for (const q of levels(site, env, PANEL)) {
    for (const S of [far, near]) S.at(q.x, q.low, q.z, q.yaw);
    const top = q.high - q.low + site.high;
    const worn = tint(mix(colour, RUST, .12 + .4 * hash(site.seed, n, 61) ** 3), .9 + .12 * hash(site.seed, n, 62));
    far.box(0, -.15, 0, q.long, top + .15, .05, worn);
    for (const y of [.45, top - .4]) far.box(0, y, -.09, q.long, .06, .06, tint(RUST, 1.1), { bottom: true });
    far.bar([-q.long / 2, -.3, -.12], [-q.long / 2, top, -.12], .04, .04, 4, tint(RUST, 1.1));
    for (let u = -q.long / 2 + .15; u < q.long / 2; u += .3) for (const e of [-1, 1]) strip(near, [u, 0, e * .065], [u, top, e * .065], .05, [1, 0, 0], tint(worn, .82));
    n++;
    yield;
  }
  solid(site, env, out);
}
