// A cart on a luge track, and a car on the rails of a mountain coaster: speed from the slope, steering and brake. Pure.
//   READ from the data and the terrain of the game: the line and its heights. ESTIMATED: friction, air, brake, how a cart drifts outwards in a bend, what a kerb costs, that
//   the rider pushes with the feet where it is too flat.
const G = 9.81;
export const CART = { rub: .022, air: .0042, brake: 4.2, half: 1.18, drift: .088, steer: .26, top: 14 };
export const RAILS = { rub: .018, air: .0036, brake: 3.5, top: 11 }; // the cars of a mountain coaster hold themselves below 40 km/h
const KERB = 2.6;  // m/s2 lost while a fast cart rubs along a kerb
const LEAST = 2.2; // m/s below which the rider pushes, with so many m/s2
const PUSH = 1.6;
const { abs, max, min, sign } = Math;

/**
 * track: { total, slope(s): rise for each metre of way, bend(s): turn to the right for each metre }. rails: no steering.
 * The rider: { s, v, lat (metres to the right of the middle), t, top, hits, done }
 */
export function createRider(track, { rails = false } = {}) {
  const M = rails ? RAILS : CART;
  const r = { s: 0, v: rails ? 2 : 1.5, lat: 0, t: 0, top: 0, hits: 0, rubs: false, done: false };
  /** steer: -1 left to 1 right, brake: 0 to 1. Answers 'kerb' when it is hit, 'done' at the end, else '' */
  r.step = (dt, steer = 0, brake = 0) => {
    let what = '';
    for (let left = dt; left > 1e-9 && !r.done; left -= 1 / 60) {
      const h = min(left, 1 / 60);
      const rise = track.slope(r.s);
      const pull = -G * rise / Math.sqrt(1 + rise * rise);
      let a = pull - M.rub * G - M.air * r.v * r.v - brake * M.brake;
      if (!rails) {
        const turn = track.bend(r.s);
        r.lat += (steer * M.steer * r.v - turn * r.v * r.v * M.drift) * h;
        const over = abs(r.lat) - M.half;
        if (over >= 0) {
          if (!r.rubs) {
            r.hits++;
            r.v *= .88;
            what = 'kerb';
          }
          r.rubs = true;
          a -= KERB * min(1, r.v / 8);
          r.lat = sign(r.lat) * M.half;
        } else if (over < -.12) r.rubs = false;
      }
      const least = brake > .05 ? 0 : LEAST;
      const slow = min(least, r.v + PUSH * h); // with the feet
      r.v = max(0, slow, min(M.top, r.v + a * h));
      r.s += r.v * h;
      r.t += h;
      r.top = max(r.top, r.v);
      if (r.s >= track.total) {
        r.s = track.total;
        r.done = true;
        what = 'done';
      }
    }
    return what;
  };
  return r;
}

/** Slope and bend of a way from its points [x, y, z], evened over `over` metres */
export function trackOf(M, P, over = 5) {
  const y = s => {
    const { i, t } = M.at(s);
    return P[i][1] + ((P[i + 1] || P[i])[1] - P[i][1]) * t;
  };
  const way = s => {
    const { i } = M.at(s);
    const [a, b] = [P[i], P[min(P.length - 1, i + 1)]];
    return Math.atan2(b[0] - a[0], -(b[2] - a[2])); // grows as the way turns to the right
  };
  const span = (s, d) => [max(0, s - d), min(M.total, s + d)];
  return {
    total: M.total,
    slope(s) {
      const [a, b] = span(s, over);
      return (y(b) - y(a)) / max(.1, b - a);
    },
    bend(s) {
      const [a, b] = span(s, over);
      const d = way(b) - way(a);
      return Math.atan2(Math.sin(d), Math.cos(d)) / max(.1, b - a);
    },
  };
}
