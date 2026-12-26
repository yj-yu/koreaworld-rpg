// Places beside a way of env.road(): pure geometry.

/** The point beside a way next to (x, z), gap metres off its edge and on the same side: { x, z, yaw: towards the road, off: metres from (x, z) } */
export function beside(way, x, z, gap) {
  let best = null;
  for (let i = 0; i + 1 < way.pts.length; i++) {
    const [ax, az] = way.pts[i];
    const [bx, bz] = way.pts[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const l = Math.hypot(dx, dz);
    if (l < .5) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l)));
    const px = ax + dx * t;
    const pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (best && d >= best.d) continue;
    const side = (x - px) * -dz + (z - pz) * dx >= 0 ? 1 : -1;
    best = { d, px, pz, nx: -dz / l * side, nz: dx / l * side };
  }
  if (!best) return null;
  const off = way.w / 2 + gap;
  const at = { x: best.px + best.nx * off, z: best.pz + best.nz * off, yaw: Math.atan2(-best.nx, -best.nz) };
  return { ...at, off: Math.hypot(at.x - x, at.z - z) };
}

/** Points along a way every step metres: [x, z] */
function along(pts, step) {
  const out = [];
  let left = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const l = Math.hypot(bx - ax, bz - az);
    let t = left;
    for (; t < l; t += step) out.push([ax + (bx - ax) * t / l, az + (bz - az) * t / l]);
    left = t - l;
  }
  return out;
}

const STEP = 20;

/** Where a road crosses a ridge: the highest place that falls by drop metres within 120 m both ways, or null */
export function passOf(way, H, drop) {
  const P = along(way.pts, STEP);
  const h = P.map(([x, z]) => H(x, z));
  let top = null;
  for (let i = 1; i + 1 < P.length; i++) {
    if (top !== null && h[i] <= h[top]) continue;
    const falls = way => {
      for (let k = 1; k <= 120 / STEP; k++) {
        const y = h[i + k * way];
        if (y === undefined || y > h[i]) return false;
        if (h[i] - y >= drop) return true;
      }
      return false;
    };
    if (falls(1) && falls(-1)) top = i;
  }
  return top === null ? null : P[top];
}
