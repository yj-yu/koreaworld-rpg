// The ground of a place in a town. It is looked at once, before anything of this theme stands on it: later the things of yesterday would count as taken ground
// when those of today are set. Then every piece gets a hand to draw with, at its own height, or none where it does not fit.
const STEP = 1; // metres between the points looked at
const UNEVEN = .34; // metres of height under one piece

/** Which points of a grid over the place are free, kept with the place */
export function* survey(place, env) {
  if (place.grid) return place.grid;
  const n = Math.ceil(place.r / STEP);
  const side = 2 * n + 1;
  const free = new Uint8Array(side * side);
  const [s, c] = [Math.sin(place.yaw), Math.cos(place.yaw)];
  for (let j = -n; j <= n; j++) {
    for (let i = -n; i <= n; i++) {
      const u = i * STEP;
      const v = j * STEP;
      if (Math.hypot(u, v) > place.r + STEP) continue;
      free[(j + n) * side + i + n] = env.free(place.x + c * u + s * v, place.z - s * u + c * v, STEP / 2) ? 1 : 0;
    }
    yield;
  }
  place.grid = { n, side, free };
  return place.grid;
}

/** Whether a circle of the place is free: all points of the grid inside it, and the one next to its middle */
export function isOpen({ n, side, free }, u, v, r) {
  const at = (i, j) => Math.abs(i) <= n && Math.abs(j) <= n && free[(j + n) * side + i + n] === 1;
  if (!at(Math.round(u / STEP), Math.round(v / STEP))) return false;
  for (let i = Math.ceil((u - r) / STEP); i <= (u + r) / STEP; i++) {
    for (let j = Math.ceil((v - r) / STEP); j <= (v + r) / STEP; j++) if (Math.hypot(i * STEP - u, j * STEP - v) < r && !at(i, j)) return false;
  }
  return true;
}

/** The hand for a piece: far and near stand in its frame with the foot at the highest ground under it, or null */
export function hand(place, grid, piece, env, out) {
  if (!isOpen(grid, piece.u, piece.v, piece.r)) return null;
  const s0 = Math.sin(place.yaw);
  const c0 = Math.cos(place.yaw);
  const x = place.x + c0 * piece.u + s0 * piece.v;
  const z = place.z - s0 * piece.u + c0 * piece.v;
  const yaw = place.yaw + piece.turn;
  const s = Math.sin(yaw);
  const c = Math.cos(yaw);
  const point = (a, b) => [x + c * a + s * b, z - s * a + c * b];
  const k = piece.r * .75;
  const heights = [[0, 0], [k, 0], [-k, 0], [0, k], [0, -k]].map(([a, b]) => env.H(...point(a, b)));
  const y = Math.max(...heights);
  const low = Math.min(...heights);
  if (y - low > UNEVEN) return null;
  return {
    x, y, z, yaw, point,
    seed: piece.seed,
    drop: y - low, // feet reach this far below 0
    far: out.far.at(x, y, z, yaw),
    near: out.near.at(x, y, z, yaw),
    out,
    solid(a, b, r, top) { out.solid(...point(a, b), r, y + top); },
    /** Letters on an upright face that looks along +z of the piece turned by `turn` */
    text(str, a, b, half, foot, size, col, turn = 0) { out.text(str, ...point(a, b), Math.sin(yaw + turn), Math.cos(yaw + turn), half, y + foot, size, col); },
  };
}
