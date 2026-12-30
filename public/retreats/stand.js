// The ground under one piece of a retreat. A spot was chosen on the flat map; how steep it is shows only here. The piece gets a frame whose foot is the highest
// ground below it, and says how far its legs may reach down. Where that is not enough it moves a few steps or is left out.
const STEPS = [[0, 0], [0, 3], [3, 0], [-3, 0], [0, -3], [3, 3], [-3, 3], [4, -4], [-4, -4]];

// The survey keeps this transform for seats and steam after the build.
// Give it its own scope so the frame's drawing callbacks cannot keep
// the sculptors, paths and collision buffers alive through piece.spot.
function transform(x, z, c, s) {
  return (u, v) => [x + c * u + s * v, z - s * u + c * v];
}

/** half: half sizes [u, v] of the footprint. fall: most metres between its highest and lowest ground. Answers the frame or null */
export function stand(env, out, piece, { half: [hu, hv], fall, move = true, lift = 0 }) {
  const { yaw } = piece;
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  for (const [mu, mv] of move ? STEPS : STEPS.slice(0, 1)) {
    const x = piece.x + c * mu + s * mv;
    const z = piece.z - s * mu + c * mv;
    if (move && Math.hypot(mu, mv) > 0 && !env.free(x, z, Math.min(hu, hv))) continue;
    const point = transform(x, z, c, s);
    const under = [];
    for (const u of [-hu, 0, hu]) for (const v of [-hv, 0, hv]) under.push(env.H(...point(u, v)));
    const top = Math.max(...under);
    const drop = top - Math.min(...under);
    if (!(drop <= fall)) continue;
    const y = top + lift;
    piece.spot = { x, y, z, yaw, point }; // where it ended up, for ./live
    return {
      x, y, z, yaw, drop: drop + lift, point, seed: piece.seed, env,
      far: out.far.at(x, y, z, yaw),
      near: out.near.at(x, y, z, yaw),
      out,
      /** Height of the ground at a place of the piece, measured from its foot */
      ground: (u, v) => env.H(...point(u, v)) - y,
      solid(u, v, r, high) { out.solid(...point(u, v), r, y + high); },
      /** A row of blocks along a wall from (u0, v0) to (u1, v1) */
      wall(u0, v0, u1, v1, r, high) {
        const n = Math.max(1, Math.round(Math.hypot(u1 - u0, v1 - v0) / (r * 2)));
        for (let i = 0; i <= n; i++) out.solid(...point(u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n), r, y + high);
      },
      /** Letters on an upright face that looks along +z of the piece turned by `turn` */
      text(str, u, v, wide, foot, size, colour, turn = 0) { out.text(str, ...point(u, v), Math.sin(yaw + turn), Math.cos(yaw + turn), wide, y + foot, size, colour); },
      /** Floor to walk on: from u0 to u1, v half wide, high over the foot */
      floor(u0, u1, v, high) { out.path(...point(u0, 0), y + high, yaw, [[0, 0], [u1 - u0, 0]], v); },
    };
  }
  return null;
}

/** Four legs from a floor at `high` down to the ground */
export function legs(h, S, wide, deep, high, thick, colour) {
  for (const u of [-1, 1]) {
    for (const v of [-1, 1]) {
      const [a, b] = [u * (wide / 2 - thick), v * (deep / 2 - thick)];
      const foot = Math.min(high - .05, h.ground(a, b)) - .15;
      S.box(a, foot, b, thick, high - foot, thick, colour);
    }
  }
}
