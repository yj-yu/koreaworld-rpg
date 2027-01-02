// Outlines of pens: metres on the map of the game, simple polygons of any direction.
const { cos, hypot, max, min, PI, sin } = Math;

const HOME = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
export const toMap = ([lat, lon]) => [(lon - HOME.lon) * HOME.kx, (HOME.lat - lat) * HOME.kz];

export function inside(P, x, z) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [[a, b], [d, e]] = [P[i], P[j]];
    if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c;
  }
  return c;
}

/** Nearest point of a line [[x, z], ...] : { d, x, z, i, t }. closed: also the piece from its end to its start */
export function nearest(L, x, z, closed = false) {
  let best = { d: Infinity };
  for (let i = 0; i < L.length - (closed ? 0 : 1); i++) {
    const [[a, b], [c, e]] = [L[i], L[(i + 1) % L.length]];
    const [dx, dz] = [c - a, e - b];
    const t = max(0, min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
    const [px, pz] = [a + dx * t, b + dz * t];
    const d = hypot(x - px, z - pz);
    if (d < best.d) best = { d, x: px, z: pz, i, t };
  }
  return best;
}

/** Metres to the edge, below 0 outside */
export const depth = (P, x, z) => (inside(P, x, z) ? 1 : -1) * nearest(P, x, z, true).d;

export const middle = P => {
  let [a, x, z] = [0, 0, 0];
  P.forEach(([px, pz], i) => {
    const [qx, qz] = P[(i + 1) % P.length];
    const k = px * qz - qx * pz;
    a += k;
    x += (px + qx) * k;
    z += (pz + qz) * k;
  });
  return [x / (3 * a), z / (3 * a)];
};
export const area = P => Math.abs(P.reduce((s, [x, z], i) => s + x * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * z, 0)) / 2;

/** The place with the most room round it */
export function heart(P, step = 1) {
  const [xs, zs] = [P.map(p => p[0]), P.map(p => p[1])];
  let best = [0, 0, -Infinity];
  for (let x = min(...xs); x <= max(...xs); x += step) for (let z = min(...zs); z <= max(...zs); z += step) {
    const d = depth(P, x, z);
    if (d > best[2]) best = [x, z, d];
  }
  return best;
}

/** Uneven round outline for a pen that is only a point on the map */
export function roundish([x, z], r, seed, hash) {
  const n = 14;
  return Array.from({ length: n }, (_, i) => {
    const a = i / n * 2 * PI;
    const q = r * (.88 + .24 * hash(seed, i, 71));
    return [x + q * cos(a), z + q * sin(a)];
  });
}

/** Drops points that lie on the line between their neighbours, and points closer than `gap` */
export function simple(P, off = .15, gap = .8) {
  let out = P.filter(([x, z], i) => { const [a, b] = P[(i + P.length - 1) % P.length]; return hypot(a - x, b - z) >= gap; });
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < out.length && out.length > 4; i++) {
      const [a, p, b] = [out[(i + out.length - 1) % out.length], out[i], out[(i + 1) % out.length]];
      if (nearest([a, b], ...p).d < off) { out = out.filter((_, k) => k !== i); again = true; break; }
    }
  }
  return out;
}
