// Pieces of a ruined stone building: broken walls with stones on both faces, stacks of dressed blocks, plaster left on a
// wall, fallen stones and tufts of grass.
import { both, pierce, spans } from '../churches-east/parts-walls.mjs';

const { PI, atan2, cos, hypot, max, min, round, sin } = Math;
const flip = P => P.map(([u, y]) => [-u, y]).reverse();

/** Unsquared stones in wavering rows: five or six cornered faces of very different size, sunk to different depth in the mortar. */
function wild(f, P, holes, { h, w, tones, d }) {
  const ys = P.map(p => p[1]), R = f.rng, end = max(...ys) - .08;
  for (let y = min(...ys), H; y < end; y += H) {
    H = min(end + .08 - y, h * (.7 + .7 * R())); const S = both(spans(P, y + .02, holes), spans(P, y + H - .02, holes));
    for (const [a, b] of S) for (let u = a, e; u < b - .06; u = e) {
      e = min(b, u + w * (.4 + 1.3 * R())); if (b - e < .12) e = b; const g = .02 + .025 * R(), W = e - u - 2 * g, V = H - 2 * g, j = s => (R() - .3) * s, z = d * (.3 + 1.1 * R()); if (W < .05 || V < .05) continue;
      const Q = [[.12 + j(.2), j(.12)], [.9 - j(.2), j(.12)], [1 - j(.06), .45 + j(.3)], [.86 - j(.25), 1 - j(.14)], [.15 + j(.25), 1 - j(.14)], [j(.06), .5 + j(.3)]].map(([m, n]) => [u + g + W * min(1, max(0, m)), y + g + V * min(1, max(0, n)), z]), c = f.v(tones[R() * tones.length | 0], .12), lo = c.map(v => v * .68); f.poly(Q, [lo, lo, c, c.map(v => v * 1.1), c.map(v => v * 1.1), c]);
    }
  }
}
/** Broken upper edge through [u, y] points: every step a jump of up to rough metres. */
export function ragged(k, line, { step = .55, rough = .3 } = {}) {
  const out = [];
  for (let i = 0; i + 1 < line.length; i++) { const [a, b] = line[i], [c, d] = line[i + 1], n = max(1, round((c - a) / step)); for (let j = 0; j < n; j++) { const s = j / n; out.push([a + (c - a) * s, b + (d - b) * s + (j ? (k.rng() - .5) * 2 * rough : 0)]); } }
  return [...out, line.at(-1)];
}
/**
 * Wall t thick from p to q ([x, z], outside on the right hand when walking from q to p). top = [[u, y], ...] along the wall from
 * its middle. holes are outlines in the same frame, gaps too. Returns the frame of the outer face and of the inner one.
 */
export function brokenWall(k, p, q, top, { t = .6, base = -3, from = -.3, holes = [], bed, tones, h = .36, w = .55, rough = .22, d = .07, inner = true } = {}) {
  const L = hypot(q[0] - p[0], q[1] - p[1]), f = k.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, atan2(-(q[1] - p[1]), q[0] - p[0])), g = f.at(0, -t, PI), T = ragged(k, top, { rough }), P = [[-L / 2, base], [L / 2, base], ...[...T].reverse()], lift = R => R.map(([u, y]) => [u, max(y, from)]);
  pierce(f, P, holes, bed, { t }); wild(f, lift(P), holes, { h, w, tones, d });
  pierce(g, flip(P), holes.map(flip), bed, { t: 0 }); if (inner) wild(g, lift(flip(P)), holes.map(flip), { h, w, tones, d });
  for (let i = 0; i + 1 < T.length; i++) { // stones of the core along the break, each a little hump
    const [a, b] = T[i], [c, e] = T[i + 1], m = [(a + c) / 2, max(b, e) + .05 + .1 * k.rng(), -t * (.35 + .3 * k.rng())], C = [[a, b, 0], [c, e, 0], [c, e, -t], [a, b, -t]], hex = f.v(tones[i % tones.length], .12); for (let j = 0; j < 4; j++) f.poly([C[j], C[(j + 1) % 4], m], hex.map(v => v * (j === 2 ? .7 : 1.05)));
  }
  for (const s of [-1, 1]) { const y = s < 0 ? T[0][1] : T.at(-1)[1], e = f.at(s * L / 2, -t / 2, s * PI / 2), E = [[-t / 2, base], [t / 2, base], [t / 2, y], [-t / 2, y]]; e.poly(E.map(([u, v]) => [u, v, 0]), bed); wild(e, lift(E), [], { h, w: t * .8, tones, d: d * .6 }); }
  return [f, g];
}
/** Stack of dressed blocks, courses = heights from the ground, each turned and shifted a little. */
export function stack(k, x, z, w, d, courses, tones, { slip = .03, base = -1.5 } = {}) {
  let y = base; courses.forEach((h, i) => { const g = k.at(x + (k.rng() - .5) * slip * 2, z + (k.rng() - .5) * slip * 2, (k.rng() - .5) * slip), y1 = (i ? y : 0) + h, s = 1 - .02 * (i % 2); g.box(-w / 2 * s, w / 2 * s, y, y1 - .018, -d / 2 * s, d / 2 * s, k.v(tones[i % tones.length], .07), { skip: 'b' }); g.box(-w * .47, w * .47, y1 - .02, y1, -d * .47, d * .47, '#6f6a60', { skip: 'bt' }); y = y1; });
  return y;
}
/** Plaster left on a wall: a patch with a broken outline between the points of P. */
export function plaster(f, P, hex, d = .1) { f.poly(P.map(([u, y]) => [u, y, d]), f.v(hex, .04)); P.forEach((p, i) => { const q = P[(i + 1) % P.length]; f.poly([[...p, d], [...p, 0], [...q, 0], [...q, d]], f.v(hex, .04).map(v => v * .7)); }); }
/** Fallen stones over an area. */
export function fallen(k, x0, x1, z0, z1, y, n, tones, { size = .4 } = {}) {
  for (let i = 0; i < n; i++) { const s = size * (.5 + .9 * k.rng()), g = k.at(x0 + (x1 - x0) * k.rng(), z0 + (z1 - z0) * k.rng(), k.rng() * PI, y), c = g.v(tones[k.rng() * tones.length | 0], .1), h = s * (.45 + .3 * k.rng()), lo = [[-s, s * .7], [s, s * .6], [s * .9, -s * .7], [-s * .8, -s * .6]].map(([a, b]) => [a * .6, -.2, b * .6]), hi = lo.map(([a, , b], j) => [a * .75, h * (j % 2 ? .8 : 1), b * .7]); for (let j = 0; j < 4; j++) { const m = (j + 1) % 4; g.poly([lo[j], lo[m], hi[m], hi[j]], c.map(v => v * (.72 + .1 * j))); } g.poly(hi, c.map(v => min(1, v * 1.12))); }
}
/** Tufts of tall grass, three blades each, seen from both sides. at(i) gives [x, z, y]. */
export function grass(k, n, at, { h = .5, tones = ['#6f8a3e', '#7f9a48', '#5e7a38', '#94a052'] } = {}) {
  for (let i = 0; i < n; i++) { const [x, z, y] = at(i); for (let j = 0; j < 3; j++) { const a = i * 1.7 + j * 2.1, H = h * (.6 + .8 * k.rng()), c = cos(a) * .09, s = sin(a) * .09, tip = [x + c * 2.2, y + H, z + s * 2.2], B = [[x - s, y - .1, z + c], [x + s, y - .1, z - c]], q = k.v(tones[(i + j) % 4], .08); k.poly([...B, tip], q); k.poly([B[1], B[0], tip], q); } }
}
