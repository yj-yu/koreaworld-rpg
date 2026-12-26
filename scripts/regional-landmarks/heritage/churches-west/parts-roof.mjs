// Church roofs: tiled or sheet slopes with lapped rows, gables with verges, spires, domes and crosses.
import { addBox } from '../../../lib/heritage-park-kit.mjs';
import { lathe, tube } from '../../../lib/modern-kit.mjs';
import { facing } from './parts-wall.mjs';

const { PI, cos, sin, hypot, max, round } = Math;
const lerp3 = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);

// Slope a, b (eave, left to right from outside) to c, d (ridge, right to left) in lapped rows. tones are picked at random,
// the last one only shades the laps.
export function slope(b, a, c1, c, d, tones, { rows = 14, cols = 10, lap = .045 } = {}) {
  const u = c1.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...n), N = n.map(v => v / l);
  const at = (s, t, k = 0) => lerp3(lerp3(a, c1, s), lerp3(d, c, s), t).map((v, i) => v + N[i] * k);
  for (let j = 0; j < rows; j++) {
    const t0 = j / rows, t1 = (j + 1) / rows;
    for (let i = 0; i < cols; i++) b.pushQuad(0, at(i / cols, t0, lap), at((i + 1) / cols, t0, lap), at((i + 1) / cols, t1), at(i / cols, t1), tones[Math.floor(b.rng() * (tones.length - 1))]);
    b.pushQuad(0, at(0, t0, j ? 0 : -.05), at(1, t0, j ? 0 : -.05), at(1, t0, lap), at(0, t0, lap), tones.at(-1));
  }
}

// Gable roof with its ridge along z (or along x with axis 'x'). hw is half the wall width, over the eaves, ends the verges.
// Returns y(d), the roof height d metres from the ridge line.
export function gableRoof(b, { axis = 'z', c = 0, hw, from, to, eave, ridge, over = .45, ends = [.3, .3], tones, edge = '#6b5a4c', soffit = '#83786b', rows, cols, thick = .14, cap = edge }) {
  const pitch = (ridge - eave) / hw, y = d => ridge - pitch * d, W = hw + over, f = from - ends[0], t = to + ends[1];
  const P = axis === 'z' ? (d, v, h) => [c + d, h, v] : (d, v, h) => [v, h, c - d], O = axis === 'z' ? (d, v) => [d, 0, v] : (d, v) => [v, 0, -d];
  for (const s of [-1, 1]) {
    const E = v => P(s * W, v, y(W)), R = v => P(0, v, ridge), low = p => [p[0], p[1] - thick, p[2]];
    const [l, r] = s > 0 ? [t, f] : [f, t];
    slope(b, E(l), E(r), R(r), R(l), tones, { rows: rows ?? max(6, round(W * 2)), cols: cols ?? max(3, round((t - f) / 2.4)) });
    facing(b, [low(E(f)), low(E(t)), low(P(s * hw * .9, t, y(hw * .9))), low(P(s * hw * .9, f, y(hw * .9)))], soffit, [0, -1, 0]);
    facing(b, [low(E(f)), low(E(t)), E(t), E(f)], edge, O(s, 0));
    for (const [v, k, e] of [[f, -1, ends[0]], [t, 1, ends[1]]]) {
      const vi = v - k * (e + .02); // bargeboard, its underside reaches back to the gable wall
      facing(b, [low(low(E(v))), low(low(R(v))), P(0, v, ridge + .05), P(s * W, v, y(W) + .05)], edge, O(0, k));
      facing(b, [low(low(E(v))), low(low(R(v))), low(low(R(vi))), low(low(E(vi)))], soffit, [0, -1, 0]);
    }
  }
  tube(b, [P(0, f, ridge + .06), P(0, t, ridge + .06)], .12, cap, { sides: 6 });
  return y;
}

// Pointed roof with 4 or 8 sides over [radius, y] rings, seams along the hips and between them.
export function spire(b, x, z, rings, { sides = 4, tones, hip, seams = 0, under = hip }) {
  const a0 = PI / sides, at = (r, y, i) => { const a = a0 + i / sides * 2 * PI, k = r / cos(PI / sides); return [x + k * cos(a), y, z + k * sin(a)]; };
  lathe(b, x, z, rings.map(([r, y]) => [r / cos(PI / sides), y]), (k, i) => tones[(k * 3 + i) % tones.length], { sides, smooth: false, a0, a1: a0 + 2 * PI });
  for (let i = 0; i < sides; i++) {
    tube(b, rings.map(([r, y]) => at(r, y + .02, i)), .05, hip, { sides: 4 });
    for (let j = 1; j <= seams; j++) tube(b, rings.map(([r, y]) => lerp3(at(r, y + .01, i), at(r, y + .01, i + 1), j / (seams + 1))), .025, hip, { sides: 3 });
    const [r, y] = rings[0]; facing(b, [at(r, y, i), at(r, y, i + 1), [x, y + .05, z]], under, [0, -1, 0]);
  }
}
export const dome = (b, x, z, r, y, h, tones, sides = 16) => {
  const P = Array.from({ length: 7 }, (_, i) => { const t = i / 6 * PI / 2; return [max(.001, r * cos(t)), y + h * sin(t)]; });
  lathe(b, x, z, P, (k, i) => tones[(k + i * 3) % tones.length], { sides, smooth: true });
};

// Latin cross with its foot at y, its face to +z.
export function cross(b, x, y, z, h, hex, { w = h * .62, t = h * .07, d = t } = {}) {
  addBox(b, x - t, x + t, y, y + h, z - d, z + d, hex);
  addBox(b, x - w / 2, x + w / 2, y + h * .62 - t, y + h * .62 + t, z - d, z + d, hex, 0, { bottom: true });
}
// Thin cross on a ball, as spires carry it.
export function finial(b, x, y, z, h, hex) {
  lathe(b, x, z, [[.05, y - .3], [.06, y + .1], [.15, y + .2], [.15, y + .32], [.04, y + .42]], hex, { sides: 8 });
  cross(b, x, y + .4, z, h, hex, { t: .045 });
}
// Little triangular ventilator on a slope that falls towards +x (s 1) or -x (s -1): ridge runs back into the roof.
export function ventilator(b, s, x, z, y, { w = .8, h = .75, hex = '#4a4845', board = '#6e6a64' } = {}) {
  const front = [s * x, y(x) - .05], back = x - h / ((y(0) - y(1))) - .1, top = [s * back, y(back) + .02, z];
  const A = [front[0], front[1], z - w / 2], B = [front[0], front[1], z + w / 2], C = [front[0], front[1] + h, z];
  facing(b, [A, B, C], board, [s, 0, 0]);
  for (const t of [.25, .5, .75]) facing(b, [[0, 1], [1, 1], [1, 0], [0, 0]].map(([i, j]) => { const v = t + (j ? .1 : 0), p = lerp3(i ? B : A, C, v); return [p[0] + s * .02, p[1], p[2]]; }), '#2b2a28', [s, 0, 0]);
  const F = p => [p[0] + s * .12, p[1] + .04, p[2] + Math.sign(p[2] - z) * .1];
  facing(b, [F(A), F(C), top], hex, [0, .5, -1]); facing(b, [F(B), F(C), top], hex, [0, .5, 1]);
}
