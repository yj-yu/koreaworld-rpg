// Two lines of individually lit lettering on the folded glass corner.
// Draw the name in plain capitals with the trim and lamp materials.
const paths = {
  S: [[6, 9, 5, 10, 1, 10, 0, 9, 0, 6, 1, 5, 5, 5, 6, 4, 6, 1, 5, 0, 1, 0, 0, 1]],
  T: [[0, 10, 6, 10], [3, 10, 3, 0]],
  A: [[0, 0, 3, 10, 6, 0], [1.1, 3.7, 4.9, 3.7]],
  R: [[0, 0, 0, 10, 4, 10, 6, 8, 6, 6, 4, 5, 0, 5], [3, 5, 6, 0]],
  F: [[0, 0, 0, 10, 6, 10], [0, 5, 5, 5]],
  I: [[1, 0, 5, 0], [3, 0, 3, 10], [1, 10, 5, 10]],
  E: [[6, 0, 0, 0, 0, 10, 6, 10], [0, 5, 5, 5]],
  L: [[0, 10, 0, 0, 6, 0]],
  D: [[0, 0, 0, 10, 4, 10, 6, 8, 6, 2, 4, 0, 0, 0]],
  V: [[0, 10, 3, 0, 6, 10]],
  G: [[6, 9, 5, 10, 1, 10, 0, 9, 0, 1, 1, 0, 5, 0, 6, 1, 6, 4, 4, 4]],
};

export function nameOnGlass(L, e) {
  const { b, d } = L, { p, len } = e;
  const start = len / 2 + 4.18;
  function words(text, left, y, scale, width, colour, tint) {
    for (const [i, letter] of [...text].entries()) {
      for (const path of paths[letter]) {
        for (let k = 0; k + 3 < path.length; k += 2) {
          const x = path[k], h = path[k + 1];
          const dx = path[k + 2] - x, dy = path[k + 3] - h;
          const l = Math.hypot(dx, dy);
          function stroke(offset, radius) {
            const at = (s, r) => p(left - scale * (9 * i + x) - (dx * s - dy * r) / l,
              y + scale * h + (dy * s + dx * r) / l, offset);
            const lo = -radius * .6, hi = scale * l + radius * .6;
            return [at(lo, radius), at(lo, -radius), at(hi, -radius), at(hi, radius)];
          }
          d.pushQuad(0, ...stroke(1.276, width + .035), 0x242b2d);
          L.light(b, stroke(1.34, width), colour, tint);
        }
      }
    }
  }
  for (const y of [21.24, 22.28, 23.37])
    e.bar(d, start - 8.51, start + .11, y, y + .08, 1.13, 1.21, 0x3e4847);
  words('VILLAGE', start, 21.07, .139, .075, 'pearl', 0xfffbee);
  words('STARFIELD', start - 3.48, 22.91, .062, .047, 'red', 0xed4e32);
}
