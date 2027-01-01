// Geometry of a road line, without anything of the game: stations along it, how sharply it turns, and places beside it.
// x runs east and z south, so the right hand of a driver heading (ux, uz) is (-uz, ux). A side of 1 is that right hand, -1 the left one.

export const STEP = 6; // metres between stations
const ARM = 5; // stations before and after the one where a bend is measured

/** Points every STEP metres along a line [[x, z], ...] with the direction of the road there: { x, z, ux, uz } */
export function stations(pts, step = STEP) {
  const out = [];
  let carry = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const l = Math.hypot(bx - ax, bz - az);
    if (l < .01) continue;
    const ux = (bx - ax) / l;
    const uz = (bz - az) / l;
    let t = carry;
    for (; t <= l; t += step) out.push({ x: ax + ux * t, z: az + uz * t, ux, uz });
    carry = t - l;
  }
  return out;
}

/**
 * The bend at station i: { radius in metres, turn: 1 to the right, -1 to the left }, or null at the end of the line.
 * Measured over 30 m either way: map lines turn in kinks, and a shorter piece would take each kink for a hairpin.
 */
export function bendAt(S, i) {
  const a = S[i - ARM];
  const p = S[i];
  const b = S[i + ARM];
  if (!a || !b) return null;
  const [px, pz, qx, qz] = [p.x - a.x, p.z - a.z, b.x - p.x, b.z - p.z];
  const angle = Math.atan2(px * qz - pz * qx, px * qx + pz * qz);
  return { radius: ARM * STEP / Math.max(1e-6, Math.abs(angle)), turn: angle < 0 ? -1 : 1 };
}

/** A place off metres from the middle of the road, with the yaw at which +z of sculpt() looks back at the road */
export function beside(p, off, side) {
  const nx = -p.uz * side;
  const nz = p.ux * side;
  return { x: p.x + nx * off, z: p.z + nz * off, nx, nz, yaw: Math.atan2(-nx, -nz) };
}

/** The road m metres from the middle of a piece of stations */
export function along(line, m) {
  const t = m / STEP + (line.length - 1) / 2;
  const i = Math.max(0, Math.min(line.length - 2, Math.floor(t)));
  const [a, b] = [line[i], line[i + 1]];
  const k = t - i;
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, ux: a.ux, uz: a.uz };
}

/** Yaw of a sign for drivers who go along the line (way 1) or against it (way -1) */
export const towards = (p, way) => Math.atan2(-p.ux * way, -p.uz * way);

/** World place of (a, b) in a frame at (x, z) turned by yaw, as sculpt() does it */
export function local(x, z, yaw, a, b) {
  const s = Math.sin(yaw);
  const c = Math.cos(yaw);
  return [x + c * a + s * b, z - s * a + c * b];
}

/** Nearest station to a place and its distance */
export function nearest(S, x, z) {
  let i = -1;
  let d = Infinity;
  for (let k = 0; k < S.length; k++) {
    const e = Math.hypot(S[k].x - x, S[k].z - z);
    if (e < d) {
      d = e;
      i = k;
    }
  }
  return { i, d };
}
