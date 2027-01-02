// All road tows use the truck's rear crossbar. Local +Z is forward.
// Leave room for the bumper and its outside corner as the truck turns.
const { sin, cos, atan2, hypot, abs, min, max } = Math;
export const BAR = -3.80;
export function extension(w) {
  const overhang = (w.len - w.base) / 2;
  return max(.65, hypot(overhang, w.wid / 2) + .18);
}

// A winch pulls the near axle towards the truck. A nearby bumper on the
// wrong side of the hook would instead push the vehicle back through it.
export function canPull(x, z, yaw, w, nose) {
  const u = sin(yaw), v = cos(yaw), a = sin(w.yaw) * nose, b = cos(w.yaw) * nose;
  const dx = x - w.x - a * w.base / 2, dz = z - w.z - b * w.base / 2;
  return a * u + b * v > .8 && dx * u + dz * v >= -.02 && abs(dx * v - dz * u) < 1.25;
}

export function axles(job) {
  const { w, nose } = job, x = sin(w.yaw) * nose * w.base / 2, z = cos(w.yaw) * nose * w.base / 2;
  job.N = { x: w.x + x, z: w.z + z };
  job.F = { x: w.x - x, z: w.z - z };
  job.lift = 0;
}

// F rolls on the road, N is pinned to the wheel lift. Limit articulation
// when backing up or turning across a short road-graph seam.
export function trail(F, x, z, D, yaw) {
  const dx = x - F.x, dz = z - F.z;
  let dir = atan2(dx, dz);
  if (yaw != null) {
    const angle = atan2(sin(dir - yaw), cos(dir - yaw));
    dir = yaw + max(-1.05, min(1.05, angle));
  }
  F.x = x - sin(dir) * D;
  F.z = z - cos(dir) * D;
  return dir;
}

export function followAxle(job, x, z, yaw) {
  const { w, F, N } = job;
  const dir = trail(F, x, z, w.base, yaw);
  N.x = x; N.z = z;
  w.x = (x + F.x) / 2; w.z = (z + F.z) / 2;
  w.yaw = job.nose > 0 ? dir : dir + Math.PI;
}
