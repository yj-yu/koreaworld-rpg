// Draws a cutting: ballast between the tracks, a retaining wall on either side with a coping, and a gutter at its foot.
const WALL = [.5, .5, .48], EDGE = [.6, .6, .58], BED = [.13, .118, .1], GUTTER = [.34, .34, .33];
const LOW = -.36, PROUD = .3, TOP_W = .35;
export const ROOM = 1.2; // metres from the wall of the tube to the wall of the cutting
const { hypot, max } = Math;

// C: [x, z, y] from the mouth outward (approach.js), ground(x, z) the uncut terrain
export function drawCutting({ quad, conc }, C, half, ground) {
  // a step into the tube, so no gap is left at the sill
  const a0 = C[0], b0 = C[1], l0 = hypot(b0[0] - a0[0], b0[1] - a0[1]) || 1;
  C = [[a0[0] - (b0[0] - a0[0]) / l0 * .4, a0[1] - (b0[1] - a0[1]) / l0 * .4, a0[2]], ...C.slice(1)];
  const wide = half + ROOM, side = C.map((p, i) => {
    const a = C[max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  });
  const at = (i, o, h) => [C[i][0] + side[i][0] * o, C[i][2] + h, C[i][1] + side[i][1] * o];
  const top = (i, sd) => { const q = at(i, wide * sd, 0), g = ground(q[0], q[2]); return max(.1, (g ?? q[1]) - q[1] + PROUD); };
  let s = 0;
  for (let i = 1; i < C.length; i++) {
    const e = s + hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]);
    quad(at(i - 1, -wide, LOW), at(i, -wide, LOW), at(i, wide, LOW), at(i - 1, wide, LOW), BED);
    for (const sd of [-1, 1]) {
      const o = wide * sd, t = o + TOP_W * sd, h0 = top(i - 1, sd), h1 = top(i, sd);
      quad(at(i - 1, o, LOW), at(i, o, LOW), at(i, o, h1), at(i - 1, o, h0), WALL, conc(s, 0), conc(e, 0), conc(e, h1), conc(s, h0));
      quad(at(i - 1, o, h0), at(i, o, h1), at(i, t, h1), at(i - 1, t, h0), EDGE);
      quad(at(i - 1, t, h0), at(i, t, h1), at(i, t, h1 - PROUD - .5), at(i - 1, t, h0 - PROUD - .5), WALL);
      quad(at(i - 1, o - .55 * sd, LOW + .04), at(i, o - .55 * sd, LOW + .04), at(i, o, LOW + .04), at(i - 1, o, LOW + .04), GUTTER);
    }
    s = e;
  }
}
