// What the four west coast beaches share: a ribbon of ground with a frame at every step, and which spots on it are free.
import { X, Z, walk } from '../../props-ext/site-kit.js';

export const world = list => list.map(([lon, lat]) => [X(lon), Z(lat)]);

/** Frames every `step` metres along a line [[lon, lat], ...] whose sea lies to the right: { x, z, nx, nz (to the sea), yaw (facing the sea) } */
export function frames(line, step) {
  const pts = walk(world(line), step);
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l;
    const nz = (b[0] - a[0]) / l;
    return { x: p[0], z: p[1], nx, nz, yaw: Math.atan2(nx, nz) };
  });
}

/** A point `out` metres towards the sea of a frame */
export const off = (f, out) => [f.x + f.nx * out, f.z + f.nz * out];

function inside(P, x, z) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c;
  }
  return c;
}

/** free(x, z, r): no house of the game stands within r metres, for places within `reach` metres of the given points */
export function freeOf(streamer, points, reach = 80) {
  const houses = [];
  for (const list of streamer.collider?.byChunk?.values?.() || []) {
    for (const b of list) if (b.pts?.length > 5 && points.some(([x, z]) => Math.hypot(b.pts[0] - x, b.pts[1] - z) < reach)) houses.push(b);
  }
  const ring = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
  return (x, z, r = 1.5) => !houses.some(({ pts: P }) => Math.abs(P[0] - x) < 120 && Math.abs(P[1] - z) < 120 && ring.some(([u, v]) => inside(P, x + u * r, z + v * r)));
}

/** How far the houses of the game have arrived, so that a place is built again with them */
export const housesIn = ({ streamer }) => (streamer.collider?.byChunk?.size ? 1 : 0);

/** A strip along frames, from `a` to `b` metres towards the sea and `lift` above the ground, with a skirt on both sides. tones: two shades and a cross band */
export function* strip(K, ground, F, free, { a, b, lift = .07, tones, band = 6, edge }) {
  const at = (f, d, h) => { const [x, z] = off(f, d); return [x, ground(x, z) + h, z]; };
  for (let i = 1; i < F.length; i++) {
    if (i % 60 === 0) yield;
    const p = F[i - 1];
    const f = F[i];
    if (!free(...off(f, (a + b) / 2), 2) || !free(...off(p, (a + b) / 2), 2)) continue;
    K.quad(at(p, a, lift), at(p, b, lift), at(f, b, lift), at(f, a, lift), i % band === 0 ? tones[2] : tones[i & 1], 0, [0, 1, 0]);
    K.quad(at(p, b, lift), at(p, b + .05, -.5), at(f, b + .05, -.5), at(f, b, lift), edge);
    K.quad(at(f, a, lift), at(f, a - .05, -.4), at(p, a - .05, -.4), at(p, a, lift), edge);
  }
}

/** A wall to sit on, `d` metres towards the sea of the frames, open for one frame in `gate` */
export function* seatWall(K, ground, F, free, { d, h = .45, gate = 6, col }) {
  for (let i = 1; i < F.length; i++) {
    if (i % 60 === 0) yield;
    if (i % gate === 0) continue;
    const p = F[i - 1];
    const f = F[i];
    const [ax, az] = off(p, d);
    const [bx, bz] = off(f, d);
    const x = (ax + bx) / 2;
    const z = (az + bz) / 2;
    if (!free(x, z, 2)) continue;
    const len = Math.hypot(bx - ax, bz - az);
    K.at(x, ground(x, z), z, f.yaw, () => {
      K.box(0, -.4, 0, len + .06, h + .4, .46, col);
      K.block(0, 0, len, .46, h);
    });
  }
}

/** A lamp post with a head that glows at night */
export function lamp(K, h = 4.6, col = 0x6f757a) {
  K.cyl(0, -.2, 0, .07, h + .2, col, { n: 6, cap: false });
  K.box(0, h, .35, .16, .09, .9, col, { skip: '' });
  K.box(0, h - .03, .45, .13, .03, .6, 0xfff0d2, { g: .9, skip: 't' });
}
