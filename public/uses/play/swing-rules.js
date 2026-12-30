// The swing of a playground as a pendulum, and the way down a slide. Pure.
//   READ from the drawing of the swing (public/nature/play-parks.js): beam 2.3 m high, chains 1.82 m. ESTIMATED: what one push of the legs adds, what the air takes,
//   how slippery a slide is.
const G = 9.81;
export const CHAIN = 1.82;
export const TOP = 2.24;                 // metres from the ground to where the chains hang
export const MOST = 68 * Math.PI / 180;  // beyond this the chains would go slack
const { abs, cos, max, min, sin, sign, hypot } = Math;

export function createSwing() {
  const s = { a: .1, v: 0, best: 0, pushes: 0, turned: 0, side: 0 };
  /** A push of the legs counts once at each turning point: 'good', or 'off' in between, where it slows the swing down */
  s.push = () => {
    const slow = abs(s.v) * Math.sqrt(CHAIN / G) < max(.06, abs(s.a) * .7);
    if (!slow) {
      s.v *= .92;
      return 'off';
    }
    const here = sign(s.a) || 1;
    if (s.side === here) return '';
    s.side = here;
    s.a = here * min(MOST, abs(s.a) + .07);
    s.pushes++;
    return 'good';
  };
  s.step = dt => {
    for (let left = dt; left > 1e-9; left -= 1 / 120) {
      const h = min(left, 1 / 120);
      s.v += (-G / CHAIN * sin(s.a) - .06 * s.v) * h;
      s.a += s.v * h;
      if (s.a * s.side < 0) s.side = 0;
    }
    s.best = max(s.best, abs(s.a));
  };
  return s;
}

/** Metres the seat rises over its lowest place */
export const riseOf = a => CHAIN * (1 - cos(a));

const RUB = .22;
/** path: [[height, metres out] ...] from the deck down. Answers a slider: step(dt) -> true at the end; at: { y, z, v } */
export function createSlide(path) {
  const parts = path.slice(1).map(([y, z], i) => {
    const [y0, z0] = path[i];
    const long = hypot(y - y0, z - z0);
    return { y0, z0, long, dy: (y - y0) / long, dz: (z - z0) / long };
  });
  const total = parts.reduce((s, p) => s + p.long, 0);
  const s = { d: 0, v: .5, t: 0, total, y: path[0][0], z: path[0][1], tilt: 0 };
  s.step = dt => {
    let d = s.d;
    let k = 0;
    while (k < parts.length - 1 && d > parts[k].long) d -= parts[k++].long;
    const p = parts[k];
    s.v = max(.45, s.v + G * (-p.dy - RUB * p.dz) * dt); // where it is too flat the slider helps with the hands
    s.d = min(total, s.d + s.v * dt);
    s.t += dt;
    s.y = p.y0 + p.dy * d;
    s.z = p.z0 + p.dz * d;
    s.tilt = Math.atan2(p.dy, p.dz);
    return s.d >= total;
  };
  return s;
}
