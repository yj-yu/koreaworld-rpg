// The plain mark of a bath as it stands on maps and signs all over Korea: a round basin, open at the top, with three waves of steam. No firm owns it.
const { cos, sin, PI } = Math;
const WAVES = 4; // pieces of a wave

/** Drawn on a face that looks along +z, its middle at x, y, size metres high */
export function bathMark(S, x, y, z, size, col) {
  const k = size / 2;
  const strip = (a, b, half) => {
    // half: [x, y] of half the width at both ends
    S.quad([a[0] - half[0], a[1] - half[1], z], [a[0] + half[0], a[1] + half[1], z], [b[0] + half[0], b[1] + half[1], z], [b[0] - half[0], b[1] - half[1], z], col);
  };
  // the basin: a ring that is thicker below, from the upper right round the bottom to the upper left
  const n = 9;
  const ring = (i, r) => {
    const a = (.17 - i / n * 1.34) * PI;
    return [x + cos(a) * k * r, y - k * .28 + sin(a) * k * r * .66, z];
  };
  for (let i = 0; i < n; i++) S.quad(ring(i + 1, 1), ring(i, 1), ring(i, .78), ring(i + 1, .78), col);
  for (const e of [-1, 0, 1]) {
    const foot = y - k * .42;
    const tall = k * (e ? 1.12 : 1.38);
    const at = i => [x + e * k * .36 + sin(i / WAVES * 2 * PI) * k * .09, foot + tall * i / WAVES];
    for (let i = 0; i < WAVES; i++) strip(at(i), at(i + 1), [k * .075, 0]);
  }
}
