// Plane geometry of rings and lines [[x, z] ...] in metres, for the bakes of the open grounds
export const area = P => {
  let s = 0;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j][0] * P[i][1] - P[i][0] * P[j][1];
  return s / 2;
};

export function centroid(P) {
  const a = area(P);
  if (Math.abs(a) < 1e-6) return [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length);
  let [x, z] = [0, 0];
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const w = P[j][0] * P[i][1] - P[i][0] * P[j][1];
    x += (P[j][0] + P[i][0]) * w;
    z += (P[j][1] + P[i][1]) * w;
  }
  return [x / (6 * a), z / (6 * a)];
}

export function inside(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [[ax, az], [bx, bz]] = [P[i], P[j]];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
  }
  return c;
}

export function fromSegment(x, z, [ax, az], [bx, bz]) {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
}

export const lengthOf = P => P.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);

/** Convex hull, in order */
export function hull(points) {
  const P = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = Q => {
    const out = [];
    for (const p of Q) {
      while (out.length > 1) {
        const [a, b] = out.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    out.pop();
    return out;
  };
  return P.length < 3 ? P : [...half(P), ...half(P.reverse())];
}

/**
 * The smallest rectangle round a shape: { x, z, yaw, long, wide, fill }.
 * yaw turns +x of sculpt() onto the long side: world = [x + u cos + v sin, z - u sin + v cos] for u along and v across. fill: share of it that the ring covers
 */
export function smallestRect(P) {
  const H = hull(P);
  let best = null;
  for (let i = 0; i < H.length; i++) {
    const [a, b] = [H[i], H[(i + 1) % H.length]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < .05) continue;
    const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const us = H.map(p => p[0] * ux + p[1] * uz);
    const vs = H.map(p => -p[0] * uz + p[1] * ux);
    const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
    const size = (u1 - u0) * (v1 - v0);
    if (!best || size < best.size - 1e-6) best = { size, ux, uz, u: (u0 + u1) / 2, v: (v0 + v1) / 2, du: u1 - u0, dv: v1 - v0 };
  }
  if (!best) return null;
  const { ux, uz, u, v, du, dv, size } = best;
  const turned = dv > du;
  const [lx, lz] = turned ? [-uz, ux] : [ux, uz];
  // a rectangle looks the same turned by half a circle: keep the yaw between 0 and that
  const yaw = (Math.atan2(-lz, lx) + 2 * Math.PI) % Math.PI;
  return { x: u * ux - v * uz, z: u * uz + v * ux, yaw, long: Math.max(du, dv), wide: Math.min(du, dv), fill: Math.abs(area(P)) / size };
}

/** World places of a rectangle: at(u, v) in metres from its middle */
export const placer = ({ x, z, yaw }) => {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return (u, v) => [x + c * u + s * v, z - s * u + c * v];
};
