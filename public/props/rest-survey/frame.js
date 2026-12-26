// Places of a surveyed rest area: u along the expressway beside it, n to the right of it, and the middle that says which chunk draws it.
export const STEP = 4; // metres of road per paving strip (scripts/lib/regional-rests/paving.mjs)
export const HALL = 0, TOILET = 1, SHELTER = 2, FUEL = 3, FRONT = 4, SIGN = 5;
export const CAR = 0, BIG = 1, EV = 2, ALONG = 3;
// Along the lane, away from the lane, as in scripts/lib/regional-rests/bays.mjs.
export const BAY = [[2.5, 5], [4, 12], [2.5, 5], [6, 2.3]];
export const worldOf = (s, u, n) => [s.x + s.ux * u - s.uz * n, s.z + s.uz * u + s.ux * n];
export const localOf = (s, x, z) => [(x - s.x) * s.ux + (z - s.z) * s.uz, -(x - s.x) * s.uz + (z - s.z) * s.ux];
export function middleOf(s) { if (!s.mid) { const xs = s.ring.map(p => p[0]), zs = s.ring.map(p => p[1]); s.mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2]; } return s.mid; }
// Every bay: { x, z, yaw (heading of a parked nose), kind, key }.
export function baysOf(s) {
  if (s.bays) return s.bays;
  s.bays = [];
  s.runs.forEach((r, j) => { const w = BAY[r.kind][0], yaw = r.kind === ALONG ? Math.atan2(r.dx, r.dz) : Math.atan2(-r.dz * r.side, r.dx * r.side); for (let i = 0; i < r.n; i++) s.bays.push({ x: r.x + r.dx * w * i, z: r.z + r.dz * w * i, yaw, kind: r.kind, key: j + ':' + i }); });
  return s.bays;
}
// Numbers from 0 to 1 that stay with a place.
export const chance = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
export const lotId = s => s.id >= 0 ? s.id : 1000 + Math.abs(Math.round(s.x * 7 + s.z * 13)) % 1e6;
