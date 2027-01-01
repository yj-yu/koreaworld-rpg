// The local frame of a hillside site and the one shape everything here is laid with: a skin over rows of points that can follow the ground.
// u runs to the right, v to the front (+z of sculpt()), both in metres from the middle of the site.

export function frame(site, env) {
  const s = Math.sin(site.yaw);
  const c = Math.cos(site.yaw);
  const world = (u, v) => [site.x + c * u + s * v, site.z - s * u + c * v];
  const ground = (u, v) => env.H(...world(u, v));
  return {
    world,
    ground,
    /** Origin of a sculpt at a place of the site, on the ground there */
    put(S, u, v, turn = 0, lift = 0) {
      const [x, z] = world(u, v);
      return S.at(x, env.H(x, z) + lift, z, site.yaw + turn);
    },
    /** Origin in the middle of the site at height 0, for points that bring their own height */
    zero: S => S.at(site.x, 0, site.z, site.yaw),
    free: (u, v, r) => env.free(...world(u, v), r),
    solid(out, u, v, r, height) {
      const [x, z] = world(u, v);
      out.solid(x, z, r, env.H(x, z) + height);
    },
  };
}

const cross = (a, b, c) => {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
};
const unit = n => {
  const l = Math.hypot(...n) || 1;
  return n.map(v => v / l);
};
const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

/**
 * A skin over rows of points [x, y, z], seen from above whichever way the rows run. colour: a colour or (row, column) => colour.
 * closed: every row is a ring. flat: hard edges, for stone. A row whose points are all the same is a tip
 */
export function sheet(S, rows, colour, { closed = false, flat = false } = {}) {
  const wide = rows[0].length;
  const paint = typeof colour === 'function' ? colour : () => colour;
  const faces = [];
  let up = 0;
  for (let i = 0; i + 1 < rows.length; i++) {
    for (let j = 0; j < (closed ? wide : wide - 1); j++) {
      const k = (j + 1) % wide;
      for (const f of [[[i, j], [i + 1, j], [i + 1, k]], [[i, j], [i + 1, k], [i, k]]]) {
        const [a, b, c] = f.map(([p, q]) => rows[p][q]);
        if (same(a, b) || same(b, c) || same(a, c)) continue;
        const n = cross(a, b, c);
        up += n[1];
        faces.push({ f, n, col: paint(i, j) });
      }
    }
  }
  const turn = up < 0 ? -1 : 1;
  const sums = rows.map(row => {
    const tip = same(row[0], row[1]) ? [0, 0, 0] : null;
    return row.map(() => tip || [0, 0, 0]);
  });
  if (!flat) for (const { f, n } of faces) for (const [p, q] of f) for (let e = 0; e < 3; e++) sums[p][q][e] += n[e] * turn;
  for (const { f, col } of faces) {
    const order = turn < 0 ? [f[0], f[2], f[1]] : f;
    S.tri(...order.map(([p, q]) => rows[p][q]), col, flat ? null : order.map(([p, q]) => unit(sums[p][q])));
  }
  return S;
}
