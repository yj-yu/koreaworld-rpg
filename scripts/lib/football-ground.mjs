// Field coordinates in metres. Apply the stadium's own bearing to every point,
// including the goal returns. Keep the white paint flat on the playing surface.
import { tube, ribbon } from './leveled-kit.mjs';

export function footballGround({ b, d }, project, level) {
  const white = 0xf1f0e7, y = level + .037;
  const mark = (x, z) => project(x, y, z);
  const line = (x0, z0, x1, z1) => {
    const k = .06 / Math.hypot(x1 - x0, z1 - z0);
    const dx = (z1 - z0) * k, dz = (x0 - x1) * k;
    b.pushQuad(0, mark(x0 - dx, z0 - dz), mark(x1 - dx, z1 - dz),
      mark(x1 + dx, z1 + dz), mark(x0 + dx, z0 + dz), white, [0, 1, 0]);
  };
  const arc = (x, z, r, start, end, n) => {
    const pt = (k, radius) => {
      const a = start + (end - start) * k / n;
      return mark(x + radius * Math.cos(a), z + radius * Math.sin(a));
    };
    for (let k = 0; k < n; k++) b.pushQuad(0, pt(k, r - .06), pt(k + 1, r - .06),
      pt(k + 1, r + .06), pt(k, r + .06), white, [0, 1, 0]);
  };
  line(-34, 0, 34, 0);
  arc(0, 0, 9.15, 0, 2 * Math.PI, 40);
  for (const z of [-41.5, 0, 41.5]) line(-.12, z, .12, z);
  for (const s of [-1, 1]) {
    line(34 * s, -52.5, 34 * s, 52.5);
    line(-34, 52.5 * s, 34, 52.5 * s);
    for (const [width, z] of [[20.16, 36], [9.16, 47]]) {
      line(-width, z * s, width, z * s);
      for (const x of [-width, width]) line(x, z * s, x, 52.5 * s);
    }
    const half = Math.acos(5.5 / 9.15), a = -s * Math.PI / 2;
    arc(0, 41.5 * s, 9.15, a - half, a + half, 14);
    for (const t of [-1, 1]) {
      const angle = Math.atan2(-s, -t);
      arc(34 * t, 52.5 * s, 1, angle - Math.PI / 4, angle + Math.PI / 4, 5);
      const flag = (u, h) => project(t * (34 + u), level + h, 52.5 * s);
      tube(d, [flag(0, 0), flag(0, 1.6)], .03, white, { sides: 4 });
      d.pushTri(0, flag(0, 1.6), flag(.51, 1.43), flag(0, 1.27), 0xffba36);
    }
    const g = (x, h, depth = 0) => project(x, level + h, s * (52.5 + depth));
    tube(b, [g(-3.66, 0), g(-3.66, 2.44), g(3.66, 2.44), g(3.66, 0)], .064, white, { sides: 6 });
    // A coarse weave keeps the net readable from the stands.
    const thread = 0xb8c7c7;
    for (const x of [-3.66, 3.66]) {
      tube(d, [g(x, 2.44), g(x, 2.35, 1.2), g(x, 0, 2), g(x, 0)], .033, white, { sides: 4 });
      for (let k = 1; k < 6; k++) {
        const t = k / 6;
        ribbon(d, [g(x, 2.44 * t), g(x, 2.35 * t, 2 - .8 * t)], .028, thread);
      }
    }
    for (let k = 1; k < 20; k++) {
      const x = -3.66 + k * .366;
      ribbon(d, [g(x, 0, 2), g(x, 2.35, 1.2), g(x, 2.44)], .028, thread, { across: project(1, 0, 0) });
    }
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      ribbon(d, [-3.66, 3.66].map(x => g(x, 2.35 * t, 2 - .8 * t)), .028, thread);
    }
  }
}
