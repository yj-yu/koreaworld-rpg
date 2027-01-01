// Inside of an old railway tunnel: side walls of squared stone, a brick vault laid in long courses, a concrete floor, all of it darker the
// further in it lies. The bore runs along -z from its mouth at z 0, the frame is a Kit frame.
import { rockWall } from '../schools-east/parts-stone.mjs';
import { lerp, range } from '../works/parts-site.mjs';

const { PI, cos, max, min, round, sin } = Math;

/** Section of the bore: half width r, upright wall up to `wall`, vault of height rise. n + 1 points of the vault from right to left. */
export const vaultLine = ({ r, wall, rise }, n) => range(n + 1, i => { const a = PI * i / n; return [r * cos(a), wall + rise * sin(a)]; });

/**
 * Lining from z 0 to -L. floor(z): height of the floor. light(t): brightness at the share t of the length. patch(t): true where the vault is
 * repaired with the dark stone of the walls. joint: length of a stretch of bricks.
 */
export function lining(k, { r, wall, rise, L, floor, light = t => 1 - .8 * t, patch = () => false, joint = .56, courses = 28, brick, stone = 0x5a5954 }) {
  const S = vaultLine({ r, wall, rise }, courses), m = round(L / joint), dim = (c, t) => c.map(v => v * light(t));
  range(m, j => {
    const t0 = j / m, t1 = (j + 1) / m, z0 = -L * t0, z1 = -L * t1, t = (t0 + t1) / 2, y0 = floor(z0), y1 = floor(z1), dark = patch(t);
    range(courses, i => { const [p, q] = [S[i], S[i + 1]], s = i % 2 ? joint * .5 : 0, a = max(-L, z0 - s), b = max(-L, z1 - s); if (a > b) k.poly([[p[0], p[1] + floor(a), a], [q[0], q[1] + floor(a), a], [q[0], q[1] + floor(b), b], [p[0], p[1] + floor(b), b]].reverse(), dim(k.v(dark ? '#4a4944' : brick[(i * 7 + j * 3 + (k.rng() * 2 | 0)) % brick.length], .12), t)); });
    k.poly([[-r, y0, z0], [r, y0, z0], [r, y1, z1], [-r, y1, z1]], dim(k.v('#8f8a80', .06), t));
  });
  // First half brick of the shifted courses, so that no gap stays at the mouth.
  range(courses, i => { if (i % 2) { const [p, q] = [S[i], S[i + 1]], y = floor(0), z = -joint * .5; k.poly([[p[0], p[1] + y, 0], [q[0], q[1] + y, 0], [q[0], q[1] + floor(z), z], [p[0], p[1] + floor(z), z]].reverse(), k.v(brick[i % brick.length], .12)); } });
  const parts = 4;
  for (const s of [-1, 1]) range(parts, j => { // walls in four lengths that get darker
    const f = k.at(s * r, -L * (j + .5) / parts, -s * PI / 2), h = L / parts / 2, y = floor(-L * (j + .5) / parts), g = light((j + .5) / parts), ch = v => min(255, round(v * g ** .45));
    rockWall(k.b, (u, v, d) => f.w([u, v, d]), -h, h, y - .15, y + wall + .02, [], { hex: ch(stone >> 16) << 16 | ch(stone >> 8 & 255) << 8 | ch(stone & 255), row: .27, len: .42, rough: .03, tint: 0, amount: .3 });
  });
  const y = floor(-L); k.poly([[-r, y - .1, -L], [r, y - .1, -L], ...S.map(([x, v]) => [x, v + y, -L])], '#060606'); // where the light ends
}

/** Embankment that carries a path: deck half width w, surface top(z) from z0 to z1, side slopes down to ground(x, z). */
export function causeway(k, { w, z0, z1, top, ground, deck = '#a29d92', side = '#77784f', run = 1.5, step = 2.6 }) {
  const n = round((z1 - z0) / step), foot = (s, z) => { let d = .1; while (d < 9 && top(z) - d / run > ground(s * (w + d), z) - .35) d += .2; return [s * (w + d), top(z) - d / run, z]; };
  range(n, i => {
    const a = lerp(z0, z1, i / n), b = lerp(z0, z1, (i + 1) / n), A = top(a), B = top(b);
    k.poly([[-w, B, b], [w, B, b], [w, A, a], [-w, A, a]], k.v(deck, .05));
    k.poly([[w, B, b], foot(1, b), foot(1, a), [w, A, a]], k.v(side, .1)); k.poly([foot(-1, b), [-w, B, b], [-w, A, a], foot(-1, a)], k.v(side, .1));
  });
  k.poly([[-w, top(z1) - 1.5, z1], [w, top(z1) - 1.5, z1], [w, top(z1), z1], [-w, top(z1), z1]], deck);
}
