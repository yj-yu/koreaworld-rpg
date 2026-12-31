// East gate house in metres, +x out of the stadium, +z along the facade.
// Like the shell, these circulation paths are estimates for the game.
export const angle = 6.5 * Math.PI / 180, base = .18, lower = 7.0775;
const c = Math.cos(angle), s = Math.sin(angle);
const upper = 16.25 + .45 * (16.05 + 4.55 * Math.cos(Math.PI / 40) ** 2);
export const doors = [-12.15, -4.05, 4.05, 12.15];
export function plan(x, z) {
  return { x: c * (x - .5) - s * (z - 2.5), z: s * (x - .5) + c * (z - 2.5) };
}
export function local(x, z) {
  return { x: .5 + c * x + s * z, z: 2.5 - s * x + c * z };
}

// Two direct stairs and a return stair with three flights. Geometry and
// collision share every riser, including the flat rest halfway up each run.
function flight(x, z, dx, dz, y, top, half = 1.6) {
  const len = Math.hypot(dx, dz), n = 2 * Math.round((top - y) / .34);
  const width = t => half + (dx ? 1.09 * (1 - t) : 0);
  const steps = [];
  for (let i = 0; i <= n; i++) {
    const a = (i * (len - 1.6) / n + (i > n / 2 ? 1.6 : 0)) / len;
    const b = a + (i === n / 2 ? 1.6 : (len - 1.6) / n) / len;
    steps.push({ a, b, y: y + (top - y) * (i < n / 2 ? i + 1 : i) / n });
  }
  return { x, z, dx, dz, len, y, top, steps, width,
    point(t, h, w) { return [x + dx * t - dz / len * w, h, z + dz * t + dx / len * w]; } };
}
export const flights = [
  ...[-5.6, 5.6].map(z => flight(90.5, z, -17.25, 0, base, lower, 1.52)),
  flight(94, -15.3, 0, 25.7, base, 8.65),
  flight(97.8, 10.4, 0, -25.7, 8.65, 17.05),
  flight(101.6, -15.3, 0, 21.2, 17.05, upper)
];
// x and z limits, then walking height
export const landings = [
  [92.4, 99.4, 10.4, 13.8, 8.65],
  [96.2, 103.2, -18.7, -15.3, 17.05],
  [94.5, 103.2, 5.9, 9, upper],
  ...[-5.6, 5.6].map(z => [71.7, 73.25, z - 1.52, z + 1.52, lower])
];

function gate(x, z) {
  return x >= 101.5 && x <= 109 && doors.some(mid => Math.abs(z - mid) < 1.91);
}
function passage(x, z, h) {
  for (const [a,b,l,r,y] of landings) {
    if (x >= a && x <= b && z >= l && z <= r && Math.abs(h - y) < .32) return y;
  }
  for (const f of flights) {
    if (h < f.y - .24 || h > f.top + .24) continue;
    const t = ((x - f.x) * f.dx + (z - f.z) * f.dz) / (f.len * f.len);
    if (t < 0 || t > 1) continue;
    const across = ((z - f.z) * f.dx - (x - f.x) * f.dz) / f.len;
    if (Math.abs(across) > f.width(t) - .19) continue;
    const step = f.steps.find(q => t <= q.b + 1e-6);
    if (Math.abs(h - step.y) < .29) return step.y;
  }
  if (Math.abs(h - base) > .29) return;
  if (gate(x, z)) return base - .09 * Math.max(0, x - 103) / 6;
  if (x < 90.5 || x > 101.5 || z < -18.6 || z > 15.7) return;
  // Go round the foot of the upper stair until there is headroom below it.
  if (x > 92.25 && x < 95.75 && z >= -15.3 && z < -8.15) return;
  return base;
}

// Only a walk through a door replaces the solid landmark footprint. Keep
// the city collision for the pitch, the other facades, vehicles and roofs.
export function access(entry) {
  let foot;
  function surface(x, z, h) {
    const q = local(x, z);
    const deck = entry.seating?.floors?.at(q.x, q.z, h, foot);
    if (deck) return deck;
    const y = passage(x, z, h);
    if (y != null) return { y, hall: true };
  }
  function walk(p, oldX, oldZ) {
    const start = plan(oldX - entry.x, oldZ - entry.z);
    let { x, z } = start, h = p.y - entry.y;
    if (foot && (Math.abs(h - foot.y) > .7 || Math.hypot(x - foot.x, z - foot.z) > 2)) foot = null;
    const end = plan(p.x - entry.x, p.z - entry.z);
    if (!foot && (!gate(end.x, end.z) || end.x < 104 || Math.abs(h - base) > .65)) return;
    if (end.x > 109 || (end.x > 105.8 && !gate(end.x, end.z))) { foot = null; return; }
    // Follow the narrow footwell laterally without drifting over the
    // next row. Always leave through a stair or the cross aisle.
    if (foot?.seats && (x !== end.x || z !== end.z)) {
      const { front, start } = foot.seats;
      const q = local(end.x, end.z);
      const gap = (q.x - start.x) * front.x + (q.z - start.z) * front.z;
      const delta = Math.min(.07, Math.max(-.07, .215 - gap));
      const target = plan(q.x + front.x * delta, q.z + front.z * delta);
      const next = surface(target.x, target.z, h);
      if (next?.seats === foot.seats) { end.x = target.x; end.z = target.z; }
    }
    // Small probes keep even a long sprint frame on the correct flight.
    const n = Math.max(1, Math.ceil(Math.hypot(end.x - x, end.z - z) / .11));
    const dx = (end.x - x) / n, dz = (end.z - z) / n;
    function move(u, v) {
      if (u < 90.5 && u > 73.25 && h < lower && u < x) {
        const width = flights[0].width((90.5 - u) / 17.25) - .191;
        if (Math.abs(Math.abs(v) - 5.6) <= width + .012) {
          v = Math.sign(v) * Math.max(5.6 - width, Math.min(5.6 + width, Math.abs(v)));
        }
      }
      const next = surface(u, v, h);
      if (!next) return false;
      x = u; z = v; h = next.y;
      foot = next;
      return true;
    }
    for (let i = 0; i < n; i++) {
      if (!move(x + dx, z + dz) && !move(x + dx, z)) move(x, z + dz);
    }
    if (!foot) return;
    foot.x = x; foot.z = z;
    const q = local(x, z);
    p.x = entry.x + q.x; p.z = entry.z + q.z;
    return entry.y + h;
  }
  return { walk, get foot() { return foot; }, clear() { foot = null; } };
}
