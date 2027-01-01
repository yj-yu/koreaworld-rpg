// Shapes shared by the local features of the Busan beaches (busan-beach-*.js), drawn with site-kit.js.
// Sizes are ESTIMATES unless a file says otherwise.
import { rnd } from './site-kit.js';

const { PI, cos, sin, hypot, max, atan2, ceil, round } = Math;
const TIMBER = [0x94785e, 0x8a6f56, 0x9c8168];

/** Parasol of straw on a timber pole: two tiers of thatch with a ragged edge */
export function strawParasol(K, seed) {
  const N = 11, turn = rnd(seed, 3) * PI, straw = [0xb39a6b, 0xa98f60, 0xbda676];
  K.tube([[0, -.6, 0], [0, 2.7, 0]], .055, 0x84694c, { n: 5 });
  for (const [r0, y0, r1, y1, dark] of [[1.4, 1.98, .7, 2.42, 0], [.84, 2.34, .03, 2.88, 1]]) {
    for (let i = 0; i < N; i++) {
      const a = turn + i / N * 2 * PI, b = turn + (i + 1) / N * 2 * PI, sag = .07 * rnd(seed + i, dark);
      const p = (r, t, y) => [r * cos(t), y, r * sin(t)];
      K.quad(p(r0, b, y0 - sag), p(r0, a, y0 - sag), p(r1, a, y1), p(r1, b, y1), straw[(i + seed + dark) % 3]);
    }
  }
  K.near(() => {
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * 2 * PI, w = .1, d = .14 + .12 * rnd(i, seed), at = (r, t, y) => [r * cos(t), y, r * sin(t)];
      K.tri(at(1.39, a + w, 1.98), at(1.39, a - w, 1.98), at(1.46, a, 1.98 - d), straw[i % 3]);
    }
    for (let i = 0; i < 5; i++) { const a = turn + i / 5 * 2 * PI; K.tube([[0, 1.7, 0], [.8 * cos(a), 2.16, .8 * sin(a)]], .02, 0x84694c, { n: 3 }); }
  });
  K.block(0, 0, .16, .16, 2);
}

/** Timber walk laid on the sand from [x, z] to [x, z], w metres wide */
export function sandWalk(K, ground, [ax, az], [bx, bz], w) {
  const L = hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, n = round(L / .6), h = w / 2;
  const at = (s, o, y) => { const x = ax + ux * s - uz * o, z = az + uz * s + ux * o; return [x, ground(x, z) + y, z]; };
  for (let i = 0; i < n; i++) {
    const a = i / n * L, b = (i + .94) / n * L;
    K.quad(at(a, h, .1), at(b, h, .1), at(b, -h, .1), at(a, -h, .1), TIMBER[round(rnd(i, w) * 2)]);
  }
  for (const s of [-1, 1]) for (let i = 0; i < n; i += 4) {
    const a = i / n * L, b = Math.min(n, i + 4) / n * L, o = s * h;
    s > 0 ? K.quad(at(b, o, .11), at(a, o, .11), at(a, o, -.25), at(b, o, -.25), 0x6f5944) : K.quad(at(a, o, .11), at(b, o, .11), at(b, o, -.25), at(a, o, -.25), 0x6f5944);
  }
}

/** Fence of split bamboo that catches blown sand: panels of 2.4 m that run in and out along the line [[x, z], ...] */
export function sandFence(K, ground, line, seed = 0) {
  const pts = []; let left = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], dx = line[i][0] - a, dz = line[i][1] - b, L = hypot(dx, dz);
    for (let s = left; s < L; s += 1.75) pts.push([a + dx / L * s, b + dz / L * s, dx / L, dz / L]);
    left = (ceil((L - left) / 1.75) * 1.75 + left) - L;
  }
  const P = pts.map(([x, z, ux, uz], i) => { const o = i & 1 ? .85 : -.85, a = x - uz * o, b = z + ux * o; return [a, ground(a, b), b]; });
  const cane = [0x7c6a4d, 0x887556, 0x6f5f45, 0x927e5e];
  P.forEach((p, i) => {
    K.box(p[0], p[1] - .3, p[2], .08, 1.4, .08, 0x5f4f3a, { skip: 'b' });
    if (!i) return;
    const q = P[i - 1], m = (t, y) => [q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t + y, q[2] + (p[2] - q[2]) * t];
    // sand has drifted against the foot, so the canes start in the ground
    const top = k => .8 + .12 * rnd(i * 5 + k, seed); // the canes end unevenly
    for (let k = 0; k < 3; k++) K.quad(m(k / 3, -.15), m((k + 1) / 3, -.15), m((k + 1) / 3, top(k + 1)), m(k / 3, top(k)), cane[(i * 3 + k * 5 + seed) % 4]);
  });
}

/** Row of boulders along [[x, z], ...] */
export function boulders(K, ground, line, seed = 0) {
  let i = 0;
  for (let k = 1; k < line.length; k++) {
    const [a, b] = line[k - 1], [c, d] = line[k], L = hypot(c - a, d - b), ux = (c - a) / L, uz = (d - b) / L;
    for (let s = .6; s < L; s += 1.5) for (const o of [-.75, .75]) {
      const r = .75 + .45 * rnd(++i, seed), t = o + .4 * (rnd(i, seed + 2) - .5), x = a + ux * s - uz * t, z = b + uz * s + ux * t;
      K.rock(x, ground(x, z) + r * .18, z, r, [0x6f6e6b, 0x7c7a75, 0x62615f][i % 3], { n: 6, m: 3, h: .75, seed: seed + i });
      if (i % 2) K.block(x, z, r * 1.5, r * 1.5, max(0, ground(x, z)) + r * .8);
    }
  }
}

/** Yaw that turns +z of a part to the direction (dx, dz) */
export const facing = (dx, dz) => atan2(dx, dz);
