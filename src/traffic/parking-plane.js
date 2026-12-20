// Visual fit for YXZ traffic instances. The vehicle origin is between the
// axles at tyre level. Track and wheelbase are estimates from the body size.
// Keep the collision centre and the pose used by the impact solver intact.
export function parkingPlane(vehicle, heightAt, coll) {
  const m = vehicle.motion, x = m[4], y = m[5], z = m[6];
  const f = Math.sin(m[9]), g = Math.cos(m[9]);
  const a = Math.min(3.4, vehicle.len * .29), b = Math.min(1.06, vehicle.wid * .41);
  function support(s, t) {
    const u = x + f*s + g*t, v = z + g*s - f*t;
    // Prefer the same road deck. At the kerb one tyre can be on bare ground.
    const road = coll?.roadAt?.(u, v, y + .55*a + .45, y);
    return road > -1e8 ? road : heightAt(u, v);
  }
  const fl = support(a, -b), fr = support(a, b), bl = support(-a, -b), br = support(-a, b);
  const rise = (fl + fr - bl - br) / (4*a), bank = (fr + br - fl - bl) / (4*b);
  const lift = (fl + fr + bl + br) * .25 - y;
  // A missing deck or wall is not a ramp. Bound both the gradient and the
  // non-planar residual instead of tipping a vehicle across a discontinuity.
  if (!(Math.abs(lift) < .33 && Math.abs(rise) < .55 && Math.abs(bank) < .4 &&
      Math.abs(fl + br - fr - bl) < .8)) return null;
  const pitch = -Math.atan(rise);
  return { pitch, roll: Math.atan(bank * Math.cos(pitch)), lift: Math.max(-.08, Math.min(.15, lift)) };
}
