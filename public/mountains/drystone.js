// The three dry stone towers on Birobong of Chiaksan, round, in a row, from the south 용왕탑, 산신탑, 칠성탑, piled by one man from the 1960s (Korea National
//   Park Service, 치악산 경관자원). ESTIMATES: size and form of the towers, every stone.
import { hash, tint, mix } from '../nature/kit.js';
const { sin, cos, PI, max, min, round } = Math, T2 = 2 * PI, INK = [.12, .12, .11];
/** The three towers of Chiaksan in a row from south to north: s { x, z, tones } */
export const TOWERS = [['용왕탑', 0], ['산신탑', 1], ['칠성탑', 2]];
export function* tower(s, env, out) {
  const { H } = env, { far, near } = out, h = [3.6, 4.4, 3.8][s.n], r0 = 1.35, y0 = min(...[0, 1, 2, 3].map(i => H(s.x + sin(i * PI / 2) * r0, s.z + cos(i * PI / 2) * r0))) - .15, seed = 41 + s.n * 9;
  const R = t => r0 * (1 - .52 * t ** 1.4), rows = round(h / .3); far.at(s.x, y0, s.z); near.at(s.x, y0, s.z);
  far.bar([0, 0, 0], [0, h * .5, 0], R(0) * .95, R(.5) * .95, 14, tint(s.tones[1], .38)).bar([0, h * .5, 0], [0, h, 0], R(.5) * .95, R(1) * .93, 14, tint(s.tones[1], .38)); // the dark heart behind the open joints
  for (let r = 0; r < rows; r++) {
    yield; const a0 = r / rows, a1 = (r + 1) / rows, n = max(7, round(T2 * R(a0) / .52));
    for (let i = 0; i < n; i++) {
      const t0 = (i + (r & 1) * .5 + .6 * (hash(i, r, seed) - .5)) / n * T2, t1 = (i + 1 + (r & 1) * .5 + .6 * (hash((i + 1) % n, r, seed) - .5)) / n * T2, b = 1 + .05 * hash(i, r, seed + 1), p = (t, q, y) => [sin(t) * q * b, y + (y > .1 && y < h - .1 ? .04 * sin(t * 5 + y * 7) : 0), cos(t) * q * b];
      const col = tint(mix(s.tones[0], s.tones[1], hash(r, i, seed)), .72 + .36 * hash(i, r, seed + 2)); far.quad(p(t0 + .015, R(a0), a0 * h + .01), p(t1 - .015, R(a0), a0 * h + .01), p(t1 - .015, R(a1) + .02, a1 * h - .015), p(t0 + .015, R(a1) + .02, a1 * h - .015), col);
      if (i % 2 === r % 2) near.quad(p(t0, R(a1) + .05, a1 * h - .02), p(t1, R(a1) + .05, a1 * h - .02), p(t1, R(a1) - .12, a1 * h), p(t0, R(a1) - .12, a1 * h), tint(col, 1.1)); // ledges
    }
  }
  const top = Array.from({ length: 9 }, (_, i) => [sin(i / 9 * T2) * R(1), cos(i / 9 * T2) * R(1)]); far.slab(top, h - .02, h + .1, s.tones[1], { top: s.tones[0] });
  for (const [y, q, k] of [[.1, .38, .34], [.42, .26, .3], [.7, .15, .3]]) far.rock(0, h + y, 0, q, k * .6, q, tint(s.tones[0], .95 + y * .1), { seed, rough: .25, sunk: .1, sides: 7, rows: 2 });
  const [name] = TOWERS[s.n], z = s.z + 1.75, y = H(s.x, z); near.at(s.x, y, z).box(0, -.6, 0, .58, .95, .14, [.52, .51, .48], { taper: .92 }); out.text(name, s.x, z + .076, 0, 1, .2, y + .12, .15, INK);
  out.solid(s.x, s.z, r0 * .85, y0 + h);
}
