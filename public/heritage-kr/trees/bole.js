// The bole: a fluted, leaning or twisted body whose root collar follows the ground, whole, hollow or closed by a tree surgeon.
// Its outline at 1.2 m reads exactly the girth of the shape on a tape.
import { hash, mix, tint } from '../../nature/kit.js';
import { dir, skin, tape, tube } from './skin.js';
const { PI, sin, max, min, abs, round } = Math;

export const BREAST = 1.2;
const MOSS = [.36, .4, .25], HOLLOW = [.17, .13, .1], FILLING = [.5, .45, .38];

/** T: treeShape(); ground(u, v): height of the ground round the foot; cavity: null, 'hollow' or 'filled'. */
export function boleOf(T, ground, cavity = null) {
  const { F, r, seed, fork, neck, middle } = T, sides = T.light ? 9 : r > .9 ? 17 : r > .6 ? 14 : r > .25 ? 12 : 9;
  const phase = hash(seed, 1, 221) * 2 * PI, mouth = round(hash(seed, 2, 221) * sides) / sides * 2 * PI, half = 1.3 * PI / sides;
  const inMouth = (a, y) => cavity && y > .25 && y < min(1.9, fork * .85) && abs(sin((a - mouth) / 2)) < sin(half / 2);
  const profile = y => y < BREAST ? 1 + F.flare * (1 - max(0, y) / BREAST) ** 2 : 1 + (neck / r - 1) * min(1, (y - BREAST) / max(.1, fork - BREAST));
  const flutes = (a, y) => {
    const turn = phase + F.twist * y, deep = F.flute * (y < BREAST ? 1 + 1.2 * (1 - max(0, y) / BREAST) : max(.4, 1 - (y - BREAST) * .15));
    return deep * (.6 * sin(F.lobes * a + turn) + .4 * sin((F.lobes * 2 - 1) * a + turn * 1.7 + 2));
  };
  const raw = (a, y, over) => profile(y) * (1 + flutes(a, y)) * (!over && inMouth(a, y) ? cavity === 'hollow' ? .5 : .95 : 1);
  const angles = Array.from({ length: sides }, (_, j) => j / sides * 2 * PI);
  const scale = 2 * PI * r / tape(angles.map(a => dir(a).map(v => v * raw(a, BREAST))));
  /** Point of the bark at angle a and height y over the foot, `off` metres outside it; over: across the mouth of a cavity. Below breast height it follows the ground. */
  const at = (a, y, off = 0, over = false) => {
    const q = raw(a, y, over) * scale + off, [u, v] = dir(a), c = middle(y), x = c[0] + u * q, z = c[1] + v * q;
    return [x, y < BREAST ? y + min(ground(x, z), .7) * min(1, 1 - y / BREAST) : y, z];
  };
  return { at, sides, angles, inMouth, cavity };
}

/** Draws the bole into S (the far sculpture), closed by a low crotch between the limbs. */
export function drawBole(S, T, B) {
  const { F, seed, fork, neck } = T, steps = max(1, min(T.light ? 2 : 4, round((fork - BREAST) / 1.3)));
  const heights = [-.35, .1, .5, BREAST, ...Array.from({ length: steps }, (_, i) => BREAST + (fork - BREAST) * (i + 1) / steps)];
  const rings = heights.map(y => B.angles.map(a => B.at(a, y))), top = T.middle(fork);
  for (const [up, k] of [[.24, .8], [.4, .42]]) rings.push(B.angles.map(a => { const p = B.at(a, fork); return [top[0] + (p[0] - top[0]) * k, fork + up * neck, top[1] + (p[2] - top[1]) * k]; }));
  const north = hash(seed, 3, 221) * 6;
  skin(S, rings, (i, j) => {
    const a = (j + .5) / B.sides * 2 * PI, y = heights[min(i, heights.length - 1)], inside = i > 0 && i < 5 && (B.inMouth(a - PI / B.sides, max(y, .5)) || B.inMouth(a + PI / B.sides, max(y, .5)));
    if (inside && B.cavity === 'hollow') return tint(HOLLOW, .8 + .5 * hash(seed, j, 222));
    if (inside) return tint(FILLING, .95 + .08 * hash(seed, j, 222));
    const up = min(1, max(0, (y - BREAST) / max(.1, fork - BREAST))), bark = tint(mix(F.bark, F.upper, .8 * up * up), .84 + .24 * hash(seed, j, 223) + .08 * hash(seed, j * 9 + i, 224));
    return y < 1 ? mix(bark, MOSS, max(0, sin(a + north)) * .3) : bark;
  }, [top[0], fork + .45 * neck, top[1]]);
}

/** Surface roots that run out from the collar and dive into the ground, and the burls of a very old bole. S: the near sculpture. */
export function drawRoots(S, T, B, ground) {
  const { F, r, seed } = T, n = T.light ? 3 : r > .6 ? 6 : 4, pieces = r > .9 ? 4 : 3;
  for (let i = 0; i < n; i++) {
    let a = i / n * 2 * PI + hash(seed, i, 225) * .8; const long = r * (1 + .9 * hash(seed, i, 226)) + .4, thick = r * (.15 + .1 * hash(seed, i, 227)), start = B.at(a, .16, -thick * .4), path = [[...start, thick]];
    let [x, , z] = start;
    for (let k = 1; k <= pieces; k++) {
      a += (hash(seed, i * 9 + k, 228) - .5) * .6; const [u, v] = dir(a), q = thick * (1 - k / pieces * .76);
      x += u * long / pieces; z += v * long / pieces;
      path.push([x, ground(x, z) + (k === pieces ? -1.4 * q : .25 * q), z, q]);
    }
    tube(S, path, r > .9 ? 5 : 4, tint(F.bark, .82 + .24 * hash(seed, i, 229)));
  }
  if (r > .6 && !T.light) for (let i = 0; i < 2; i++) {
    const p = B.at(hash(seed, i, 230) * 6.28, min(T.fork * .8, 1.5 + hash(seed, i, 231)), -.06), q = r * (.16 + .12 * hash(seed, i, 232));
    S.rock(...p, q, q * 1.2, q, tint(F.bark, .92), { seed: seed + i, sides: 6, rows: 2, sunk: .5, rough: .2, smooth: true });
  }
}
