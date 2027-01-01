// How a barrier follows the ground: walls in level steps, fences and hedges with the slope. A piece is a line of points; every part of it is laid in the frame
// of its own stretch, +x along the line, +z to its right hand side.
const REACH = 2;    // metres between the places at which the ground is read
const STEP = .32;   // metres the ground may rise under one level stretch of a wall
const LEVEL = 1.9;  // metres of the shortest stretch, as long as the straight part allows
const CLIFF = 1.7;  // metres of fall in REACH that nothing is built on
const LEAST = .45;  // metres of height that stop a walker

/** Straight parts of the line: { x, z (start), ux, uz, long, yaw } */
export function straights({ points }) {
  const out = [];
  for (let i = 1; i < points.length; i++) {
    const [[ax, az], [bx, bz]] = [points[i - 1], points[i]];
    const long = Math.hypot(bx - ax, bz - az);
    if (long < .05) continue;
    out.push({ x: ax, z: az, ux: (bx - ax) / long, uz: (bz - az) / long, long, yaw: Math.atan2(az - bz, bx - ax) });
  }
  return out;
}

/** Places on a straight part at most `reach` metres apart: { t, x, z, y } */
export function stations(s, env, reach) {
  const n = Math.max(1, Math.ceil(s.long / reach - 1e-6));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = s.long * i / n;
    const [x, z] = [s.x + s.ux * t, s.z + s.uz * t];
    return { t, x, z, y: env.H(x, z) };
  });
}

/** Level stretches of a wall: { x, z (middle), yaw, long, low, high (ground), at (metres along the straight part) }. longest: metres of one, step: metres its ground may rise */
export function levels(site, env, longest = Infinity, step = STEP) {
  const out = [];
  for (const s of straights(site)) {
    const P = stations(s, env, REACH);
    let from = 0;
    const close = to => {
      const [a, b] = [P[from], P[to]];
      const ys = P.slice(from, to + 1).map(p => p.y);
      const [low, high] = [Math.min(...ys), Math.max(...ys)];
      if (high - low < CLIFF) out.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, yaw: s.yaw, long: b.t - a.t, low, high, at: a.t });
      from = to;
    };
    for (let i = 1; i < P.length; i++) {
      const ys = P.slice(from, i + 1).map(p => p.y);
      if (P[i - 1].t - P[from].t > LEVEL && (Math.max(...ys) - Math.min(...ys) > step || P[i].t - P[from].t > longest + .01)) close(i - 1);
    }
    close(P.length - 1);
  }
  return out;
}

/** Spans of a fence between posts: { a, b, yaw, long, first } with a and b as stations() gives them */
export function spans(site, env, reach) {
  return straights(site).flatMap(s => {
    const P = stations(s, env, reach);
    return P.slice(1).map((b, i) => ({ a: P[i], b, yaw: s.yaw, long: b.t - P[i].t, first: !i }));
  }).filter(q => Math.abs(q.b.y - q.a.y) < CLIFF * Math.max(1, q.long / REACH));
}

/**
 * A narrow strip between two places [x, y, z] of a frame, seen from both sides: a rail, wire or picket. half: half its width, across: the way it is wide.
 */
export function strip(S, a, b, half, across, colour) {
  const [p, q, r, s] = [[a, -1], [b, -1], [b, 1], [a, 1]].map(([o, e]) => o.map((v, k) => v + across[k] * half * e));
  return S.quad(p, q, r, s, colour).quad(s, r, q, p, colour);
}

/** What stops a walker or a car: one slab for each straight part, as long as it is. The world collider takes outlines (public/nature/index.js) */
export function solid(site, env, out) {
  if (site.high < LEAST) return;
  const half = Math.max(.12, site.wide / 2);
  for (const s of straights(site)) {
    const top = Math.max(...stations(s, env, REACH).map(p => p.y)) + site.high;
    const [ex, ez] = [s.x + s.ux * s.long, s.z + s.uz * s.long];
    const [nx, nz] = [-s.uz * half, s.ux * half];
    const pts = new Float32Array([s.x - nx, s.z - nz, ex - nx, ez - nz, ex + nx, ez + nz, s.x + nx, s.z + nz]);
    const [xs, zs] = [0, 1].map(k => pts.filter((_, i) => i % 2 === k));
    out.coll.push({ pts, x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs), top });
  }
}
