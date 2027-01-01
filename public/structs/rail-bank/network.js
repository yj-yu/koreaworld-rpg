// The regional tracks around the player as a network of places 10 m apart. Pieces share the place where they meet, and
// tracks side by side are tied together, because a line of two tracks lies on one bank.
const { ceil, floor, hypot, max, round } = Math;
export const STEP = 10;
const CELL = 12, BESIDE = 8.5, APART = 2.5, SHARE = 300;
const joint = p => round(p[0] * 10) + ',' + round(p[1] * 10), cell = (x, z) => floor(x / CELL) + ',' + floor(z / CELL);

// pieces: [[x, z, clearance, state], ...] each, state 1 on a bridge, 2 on a road, 3 not drawn.
// Returns { N: [{ x, z, deck, road, ground }], E: [[other, metres, ...]], at: Map(piece -> { ids, D }) }; ground: some piece
// there lies on the ground, beside: the place on the track next to it, or -1. Yields now and then, the caller looks at the clock.
export function* network(pieces) {
  const N = [], E = [], at = new Map(), joints = new Map();
  let next = SHARE;
  const place = (x, z, k) => {
    if (k !== undefined && joints.has(k)) return joints.get(k);
    N.push({ x, z, deck: false, road: false, ground: false, u: 0, v: 0, beside: -1 }); E.push([]);
    if (k !== undefined) joints.set(k, N.length - 1);
    return N.length - 1;
  };
  for (const p of pieces) {
    const ids = [place(p[0][0], p[0][1], joint(p[0]))], D = [0];
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) continue;
      const n = max(1, ceil(l / STEP)), deck = a[3] === 1 || b[3] === 1;
      for (let k = 1; k <= n; k++) {
        const t = k / n, m = place(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, k === n && i === p.length - 1 ? joint(b) : undefined), o = ids.at(-1);
        for (const q of [N[o], N[m]]) { if (deck) q.deck = true; else q.ground = true; if (!deck && (t < .5 ? a : b)[3] === 2) q.road = true; q.u = (b[0] - a[0]) / l; q.v = (b[1] - a[1]) / l; }
        E[o].push(m, l / n); E[m].push(o, l / n); ids.push(m); D.push(D.at(-1) + l / n);
      }
    }
    at.set(p, { ids, D });
    if (N.length > next) { next = N.length + SHARE; yield; }
  }
  yield* tie(N, E);
  return { N, E, at };
}

function* tie(N, E) {
  const cells = new Map();
  N.forEach((n, i) => { const k = cell(n.x, n.z); (cells.get(k) || cells.set(k, []).get(k)).push(i); });
  yield;
  for (let i = 0; i < N.length; i++) {
    const n = N[i];
    if (i % SHARE === SHARE - 1) yield;
    let best = Infinity, to = -1;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of cells.get(cell(n.x + a * CELL, n.z + b * CELL)) || []) {
      const o = N[j], dx = o.x - n.x, dz = o.z - n.z;
      if (j === i || Math.abs(n.u * o.u + n.v * o.v) < .98 || o.deck !== n.deck) continue;
      const side = Math.abs(dz * n.u - dx * n.v), along = Math.abs(dx * n.u + dz * n.v);
      if (side > APART && side < BESIDE && along < STEP * .6 && along < best) { best = along; to = j; }
    }
    if (to >= 0) { n.beside = to; E[i].push(to, 0); E[to].push(i, 0); }
  }
}

// Places of the network within r metres of a point or of a segment.
export function placesNear(N) {
  const size = 40, cells = new Map(), key = (x, z) => floor(x / size) + ',' + floor(z / size);
  N.forEach((n, i) => { const k = key(n.x, n.z); (cells.get(k) || cells.set(k, []).get(k)).push(i); });
  return function* (ax, az, r, bx = ax, bz = az) {
    const l2 = (bx - ax) ** 2 + (bz - az) ** 2, x0 = floor((Math.min(ax, bx) - r) / size), x1 = floor((max(ax, bx) + r) / size), z0 = floor((Math.min(az, bz) - r) / size), z1 = floor((max(az, bz) + r) / size);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) for (const k of cells.get(i + ',' + j) || []) {
      const n = N[k], t = l2 ? max(0, Math.min(1, ((n.x - ax) * (bx - ax) + (n.z - az) * (bz - az)) / l2)) : 0;
      if (hypot(n.x - ax - (bx - ax) * t, n.z - az - (bz - az) * t) <= r) yield k;
    }
  };
}
