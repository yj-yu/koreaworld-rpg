// What stands at a mouth: a head wall, wing walls where no cutting leads to it, and the made earth over the first metres
// of the tube, where the ground of the game was taken away. Shapes follow common Korean railway practice, none is surveyed for the single tunnel.
import { FOOT, SHELL, onFace, vault } from './section.js';
const WALL = [.52, .52, .5], EDGE = [.62, .62, .6], TUBE = [.5, .505, .49], SHADE = [.3, .3, .29];
const EARTH = [.15, .125, .08];
const BESIDE = 4.2, OVER = 1.9, THICK = .9, WING = 8;

// draw: { quad(a, b, c, d, colour, uv...), conc(u, v) }, at(s, o, h): world point s metres into the hill, o to the right
export function drawPortal({ quad, conc }, at, { half, crown, cover, fine, wings = true, over }) {
  const parts = fine ? 12 : 8, inner = vault(half, crown, parts), outer = vault(half, crown, parts, SHELL);
  const face = (s, a, b, c, d, col) => quad(at(s, ...a), at(s, ...b), at(s, ...c), at(s, ...d), col, conc(a[0] + 40, a[1] + 1), conc(b[0] + 40, b[1] + 1), conc(c[0] + 40, c[1] + 1), conc(d[0] + 40, d[1] + 1));
  // the ring of the lining itself
  for (let i = 1; i < inner.length; i++) face(-.25, inner[i - 1], outer[i - 1], outer[i], inner[i], EDGE);
  for (let i = 1; i < inner.length; i++) quad(at(-.25, ...outer[i - 1]), at(.05, ...outer[i - 1]), at(.05, ...outer[i]), at(-.25, ...outer[i]), EDGE);
  const high = Math.max(crown + OVER, ...[0, 2, 4].flatMap(s => [-half, 0, half].map(o => over(s, o) + .5)));
  headWall(quad, face, at, outer, half, high, conc, wings);
  tube(quad, at, outer, cover + 4, conc, fine);
  backfill(quad, at, half, crown, cover + 2.2, over);
}

function headWall(quad, face, at, ring, half, high, conc, wings) {
  const wide = half + BESIDE;
  for (let i = 1; i < ring.length; i++) {
    const a = ring[i - 1], b = ring[i], p = onFace(a, wide, high), q = onFace(b, wide, high);
    face(0, a, p, q, b, WALL);
    // the corner of the rectangle lies between two rays
    if (Math.abs(p[0]) !== Math.abs(q[0]) && p[1] !== q[1]) { const c = [Math.sign(p[0] + q[0]) * wide, high]; face(0, p, c, c, q, WALL); }
  }
  // coping, and the sides and top behind it
  const bar = (o0, o1, h0, h1, s0, s1, col) => {
    quad(at(s0, o0, h0), at(s0, o1, h0), at(s0, o1, h1), at(s0, o0, h1), col);
    quad(at(s0, o0, h1), at(s0, o1, h1), at(s1, o1, h1), at(s1, o0, h1), col);
    quad(at(s0, o0, h0), at(s0, o1, h0), at(s1, o1, h0), at(s1, o0, h0), SHADE);
    for (const o of [o0, o1]) quad(at(s0, o, h0), at(s1, o, h0), at(s1, o, h1), at(s0, o, h1), col);
  };
  bar(-wide - .25, wide + .25, high, high + .45, -.3, THICK, EDGE);
  for (const sd of [-1, 1]) {
    quad(at(0, wide * sd, FOOT), at(THICK, wide * sd, FOOT), at(THICK, wide * sd, high), at(0, wide * sd, high), WALL);
    if (!wings) continue; // the walls of a cutting meet the face
    // wing wall: falls away from the face along the cutting
    const o0 = wide * sd, o1 = (wide + 2.6) * sd, t = .45 * sd, h = 1.4;
    const A = [0, o0, FOOT - 1], B = [-WING, o1, FOOT - 1], C = [-WING, o1, h], E = [0, o0, high];
    quad(at(...A), at(...B), at(...C), at(...E), WALL, conc(0, 0), conc(WING, 0), conc(WING, h + 1), conc(0, high + 1));
    const back = p => at(p[0], p[1] + t, p[2]);
    quad(back(A), back(B), back(C), back(E), SHADE);
    quad(at(...E), at(...C), back(C), back(E), EDGE);
    quad(at(...B), back(B), back(C), at(...C), WALL);
  }
}

// From the ground beside the opening up to the crown and down again, or level with the hill where that is higher.
function backfill(quad, at, half, crown, length, over) {
  const edge = half + .75, n = Math.max(2, Math.ceil(length / 4)), rows = [];
  for (let k = 0; k <= n; k++) {
    const s = length * k / n, top = Math.max(crown + SHELL + .15, over(s, 0) + .1);
    rows.push([[-edge, over(s, -edge) + .1], [-edge * .55, Math.max(crown + SHELL - .2, over(s, -edge * .55) + .1)], [0, top], [edge * .55, Math.max(crown + SHELL - .2, over(s, edge * .55) + .1)], [edge, over(s, edge) + .1]].map(p => at(s + .1, ...p)));
  }
  for (let k = 1; k <= n; k++) for (let i = 1; i < 5; i++) quad(rows[k - 1][i - 1], rows[k - 1][i], rows[k][i], rows[k][i - 1], EARTH);
}

function tube(quad, at, ring, length, conc, fine) {
  const step = fine ? 6 : 18, n = Math.max(1, Math.ceil(length / step));
  let run = 0;
  for (let i = 1; i < ring.length; i++) {
    const a = ring[i - 1], b = ring[i], w = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let k = 0; k < n; k++) {
      const s = length * k / n, e = length * (k + 1) / n;
      quad(at(s, ...a), at(e, ...a), at(e, ...b), at(s, ...b), TUBE, conc(s, run), conc(e, run), conc(e, run + w), conc(s, run + w));
    }
    run += w;
  }
}
