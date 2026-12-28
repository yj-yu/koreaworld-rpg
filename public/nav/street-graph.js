// The streets as one network, for the line from the player to the place chosen on the map. Pure functions, run by
// street-route-worker.js and tests/street-route.mjs. The self driving car plans its own lanes (traffic-ext/autopilot.js).
// A road is [class, width, x0, z0, x1, z1, ...] like manifest.mapRoads: class 0 motorway, 1 to 3 main roads, 4 and 5 small
// streets, 6 and 7 footways. `ow` holds one letter for each road: '1' one way along the line, '2' against it.
const { min, max, hypot, floor, sqrt, abs } = Math;
const key = (a, b) => (a + 1048576) * 2097152 + b + 1048576;
const SNAP = 4, PIN = .2; // 20 cm is the routed endpoint tolerance in the traffic graph.

function grid(size) {
  const cells = new Map();
  return {
    line(ax, az, bx, bz, v) {
      const i1 = floor(max(ax, bx) / size), j0 = floor(min(az, bz) / size), j1 = floor(max(az, bz) / size), l2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
      for (let i = floor(min(ax, bx) / size); i <= i1; i++) for (let j = j0; j <= j1; j++) {
        // A motorway of the country atlas has pieces of several kilometres: leave out squares that its box covers and the line misses.
        if (i1 - i + j1 - j0 > 2) {
          const x = (i + .5) * size, z = (j + .5) * size, t = max(0, min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2));
          if (hypot(ax + t * (bx - ax) - x, az + t * (bz - az) - z) > size) continue;
        }
        const k = key(i, j), a = cells.get(k); if (a) a.push(v); else cells.set(k, [v]);
      }
    },
    near(x, z, r, f) {
      const i1 = floor((x + r) / size), j0 = floor((z - r) / size), j1 = floor((z + r) / size);
      for (let i = floor((x - r) / size); i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = cells.get(key(i, j)); if (a) for (const v of a) f(v); }
    },
  };
}

// One worker indexes the whole national atlas, plus the regional packs at both endpoints.
// Chain node numbers in fixed buckets instead of allocating a Map entry and array per snap
// cell. The total number of source vertices bounds the number of distinct nodes.
function pinIndex(sets, X, Z, only) {
  let count = 0;
  for (const { roads } of sets) for (const r of roads) count += max(1, (r.length - 2) >> 1);
  const heads = new Uint32Array(2 ** Math.ceil(Math.log2(count || 1))), next = new Uint32Array(count);
  const size = SNAP * 4, mask = heads.length - 1;
  const hash = (a, b) => (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) & mask;

  // Equal distances used to take the first 4 m cell in x,z order, then its first insertion.
  function earlier(i, j) {
    return (floor(X[i] / SNAP) - floor(X[j] / SNAP) || floor(Z[i] / SNAP) - floor(Z[j] / SNAP) || i - j) < 0;
  }
  return (x, z) => {
    let best = -1, bd = SNAP;
    const x1 = floor((x + SNAP) / size), z0 = floor((z - SNAP) / size), z1 = floor((z + SNAP) / size);
    for (let a = floor((x - SNAP) / size); a <= x1; a++) for (let b = z0; b <= z1; b++) {
      for (let i = heads[hash(a, b)] - 1; i >= 0; i = next[i] - 1) {
        const dx = X[i] - x, dz = Z[i] - z;
        if (abs(dx) >= SNAP || abs(dz) >= SNAP) continue;
        const d = hypot(dx, dz);
        if (d < bd || d === bd && best >= 0 && earlier(i, best)) { bd = d; best = i; }
      }
    }
    if (best >= 0) return best;
    const bucket = hash(floor(x / size), floor(z / size)), n = X.length;
    next[n] = heads[bucket]; heads[bucket] = n + 1;
    X.push(x); Z.push(z); only.push(0);
    return n;
  };
}

// The graph keeps this function during path finding. Capture only the coordinates,
// allowing temporary node and junction indexes to be collected.
const projection = (X, Z) => (s, x, z) => {
  const dx = X[s.b] - X[s.a], dz = Z[s.b] - Z[s.a], t = max(0, min(1, ((x - X[s.a]) * dx + (z - Z[s.a]) * dz) / (dx * dx + dz * dz || 1)));
  return [t, X[s.a] + t * dx, Z[s.a] + t * dz];
};

/** `sets` are { roads, ow, reach }: an end that touches nothing is joined to a street within `reach` metres of its kerb. */
export function streetGraph(sets) {
  const X = [], Z = [], only = [], segs = [];
  let node = pinIndex(sets, X, Z, only);

  // A dangling arm can be present in the SKRR pack and in the streamed
  // tile. A positive entry keeps the sole eligible segment number plus one.
  // Other single ends use their existing reach. At a pair, try one tight T.
  const OTHER = -1, PAIR = -2, JOINED = -3, surface = [];
  function touch(n, index, r, eligible) {
    const prev = only[n];
    if (prev === JOINED) return;
    if (eligible && (index === 2 || index === r.length - 2) &&
        Math.fround(X[n]) === Math.fround(r[index]) && Math.fround(Z[n]) === Math.fround(r[index + 1])) {
      if (!prev) { only[n] = segs.length; return; }
      if (prev > 0 && sameArm(n, segs[prev - 1], segs[segs.length - 1])) { only[n] = PAIR; return; }
    }
    only[n] = prev ? JOINED : OTHER;
  }
  function sameArm(n, p, s) {
    if (p.c !== s.c || p.reach === s.reach || (p.a === n) !== (s.a === n)) return false;
    const a = p.a === n ? p.b : p.a, b = s.a === n ? s.b : s.a;
    if (a === b) return true;
    // The streamed road can have an extra vertex before the next junction.
    const x = X[a] - X[n], z = Z[a] - Z[n], u = X[b] - X[n], v = Z[b] - Z[n];
    return x * u + z * v > 0 && abs(x * v - z * u) < .5 * max(hypot(x, z), hypot(u, v));
  }
  // routeRounds inserts the one-way loops first. Keep their snapped node owners.
  const loop = [], links = [];
  for (const { roads, ow = '', reach = 4, circulating, regional } of sets) roads.forEach((r, k) => {
    // The streamed roads and the regional SKRR packs carry RFLAG_ONEWAY.
    // An explicit map direction (including '0' or '2') takes precedence.
    const dir = ow[k] ?? (regional && (r.flags & 2) ? '1' : '0');
    const way = dir === '1' ? 1 : dir === '2' ? -1 : 0;
    // street-route-worker passes a 25 m reach for packs and 4 m for live streets.
    const eligible = regional && !circulating && !r.flags && !way && r[0] >= 1 && r[0] <= 4 && (reach === 4 || reach === 25);
    for (let i = 4, a = node(r[2], r[3]); i + 1 < r.length; i += 2) {
      const b = node(r[i], r[i + 1]);
      if (a === b) continue;
      if (circulating) loop[a] = loop[b] = r;
      // Two consecutive approach vertices can snap to different points on one loop.
      // A second edge between them would also let a driver go the wrong way.
      else if (loop[a] && loop[a] === loop[b]) { a = b; continue; }
      // Keep one bit per segment during assembly, outside the long-lived graph.
      if (!(segs.length & 31)) surface.push(0);
      if (eligible) surface[segs.length >> 5] |= 1 << segs.length;
      const s = { a, b, c: r[0], w: r[1], way, reach, cut: null };
      // Keep the measured end chord of a regional ground ramp when a
      // nearby junction displaced a pin. 50 = REGIONAL_ROUTED | RFLAG_ONEWAY.
      if (regional && way === 1 && r[0] === 1 && r.flags === 50 &&
          (i === 4 && hypot(X[a] - r[2], Z[a] - r[3]) > PIN ||
           i + 2 === r.length && hypot(X[b] - r[i], Z[b] - r[i+1]) > PIN))
        s.ramp = r.slice(i - 2, i + 2);
      segs.push(s);
      touch(a, i - 2, r, eligible); touch(b, i, r, eligible); a = b;
    }
  });
  node = null; // Finished snapping before allocating the segment grid.
  const lines = grid(200);
  segs.forEach((s, i) => lines.line(X[s.a], Z[s.a], X[s.b], Z[s.b], i));
  const project = projection(X, Z);
  function joinCopy(n, own) {
    const x = X[n], z = Z[n];
    let best = null, bd = 1, bt = 0, blocked = false;
    lines.near(x, z, 1, i => {
      const s = segs[i];
      if (s.a === n || s.b === n) return;
      const [t, u, v] = project(s, x, z), d = hypot(u - x, v - z);
      if (d < 1 && !(surface[i >> 5] & 1 << i)) blocked = true;
      if (d < bd) { bd = d; best = s; bt = t; }
    });
    // Only extend a repeated tip across a plain street. Avoid parallel traces,
    // ambiguous levels and one-way ramps, even when a second line is nearby.
    if (!best || blocked || bt <= 0 || bt >= 1) return;
    const u = X[own.a] - X[own.b], v = Z[own.a] - Z[own.b], dx = X[best.a] - X[best.b], dz = Z[best.a] - Z[best.b];
    if (abs(u * dx + v * dz) > .985 * hypot(u, v) * hypot(dx, dz)) return;
    (best.cut ??= []).push([bt, n]);
  }
  // Many side streets end at the kerb of the larger road, without a point of that road there.
  for (const own of segs) for (const n of [own.a, own.b]) if (only[n] !== JOINED) {
    if (only[n] === PAIR) { only[n] = JOINED; joinCopy(n, own); continue; }
    const x = X[n], z = Z[n];
    let best = null, bd = Infinity, bt = 0;
    lines.near(x, z, own.reach + 20, i => {
      const s = segs[i];
      if (s.a === n || s.b === n) return;
      const [t, u, v] = project(s, x, z), d = hypot(u - x, v - z);
      if (d < bd && d < own.reach + s.w / 2) { bd = d; best = s; bt = t; }
    });
    if (best) {
      if (loop[best.a] && loop[best.a] === loop[best.b]) {
        // Join a loose end as a branch. Never pull the circulating lane out to it.
        const v = bt < .5 ? best.a : best.b;
        links.push(own.a === n ? [v, n, own] : [n, v, own]);
      } else (best.cut ??= []).push([bt, n]);
    }
  }
  const out = Array.from({ length: X.length }, () => []);
  const join = (a, b, s) => {
    if (a === b) return;
    const L = hypot(X[a] - X[b], Z[a] - Z[b]);
    out[a].push(b, L, s.c, s.way >= 0 ? 1 : 0); out[b].push(a, L, s.c, s.way <= 0 ? 1 : 0);
  };
  for (const s of segs) {
    let a = s.a;
    for (const [, n] of (s.cut || []).sort((p, q) => p[0] - q[0])) { join(a, n, s); a = n; }
    join(a, s.b, s);
  }
  for (const [a, b, s] of links) join(a, b, s);
  return { X, Z, out, segs, lines, project };
}

// Metres count for less on a large road in a car. On foot a motorway is closed.
const COST = { drive: [.75, .75, .88, 1, 1.25, 1.4], walk: [0, 1, 1, 1, 1, 1, .95, .95] };

/** The way as { pts: [[x, z], ...], len, end } or null. `end` is how far the last street stays from the place. */
export function findWay(G, from, to, { mode = 'drive', yaw = null, far = 2500 } = {}) {
  const { X, Z, out, segs, lines, project } = G, cost = COST[mode] || COST.drive;
  const nearest = ([x, z], heading) => {
    let best = null, bd = Infinity;
    for (let r = 200; r <= far && !best; r *= 3.5) lines.near(x, z, r, i => {
      const s = segs[i];
      if (!cost[s.c]) return;
      let [t, u, v] = project(s, x, z);
      // A pin on that chord should stay on the ramp even if a motorway
      // crosses above. Do not change the joins, direction or cut ordering.
      if (mode === 'drive' && s.ramp && !s.cut) {
        const [ax, az, bx, bz] = s.ramp, dx = bx - ax, dz = bz - az;
        const k = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz);
        if (k >= 0 && k <= 1 && hypot(ax + k * dx - x, az + k * dz - z) < PIN) {
          t = k; u = ax + k * dx; v = az + k * dz;
        }
      }
      let d = hypot(u - x, v - z);
      if (d > r) return;
      if (heading != null && s.way) { // the carriageway that runs our way, not the one across the median
        const L = hypot(X[s.b] - X[s.a], Z[s.b] - Z[s.a]) || 1;
        d += 12 * (1 - s.way * ((X[s.b] - X[s.a]) * -Math.sin(heading) + (Z[s.b] - Z[s.a]) * -Math.cos(heading)) / L);
      }
      if (d < bd) { bd = d; best = { s, t, x: u, z: v, d: hypot(u - x, v - z) }; }
    });
    return best;
  };
  const A = nearest(from, yaw), B = nearest(to);
  if (!A || !B) return null;
  const walk = mode === 'walk', N = X.length, g = new Float64Array(N).fill(Infinity), via = new Int32Array(N).fill(-1), heap = [];
  const h = n => hypot(X[n] - B.x, Z[n] - B.z) * .75;
  const push = (f, n) => { let i = heap.push([f, n]) - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= f) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) { heap[0] = last; for (let i = 0; ;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } }
    return top;
  };
  // A street that was cut at side streets is entered at the piece the player or the place is on.
  const ends = p => {
    const cuts = [[0, p.s.a], ...(p.s.cut || []), [1, p.s.b]].sort((a, b) => a[0] - b[0]);
    let i = 1; while (i < cuts.length - 1 && cuts[i][0] < p.t) i++;
    return [cuts[i - 1][1], cuts[i][1]];
  };
  const [a0, a1] = ends(A), [b0, b1] = ends(B), same = a0 === b0 && a1 === b1;
  if (same && (walk || !A.s.way || (B.t - A.t) * A.s.way >= 0)) return finish([[A.x, A.z], [B.x, B.z]]);
  const start = (n, open) => { if (open) { g[n] = hypot(X[n] - A.x, Z[n] - A.z) * cost[A.s.c]; push(g[n] + h(n), n); } };
  start(a1, walk || A.s.way >= 0); start(a0, walk || A.s.way <= 0);
  const last = new Map();
  if (walk || B.s.way >= 0) last.set(b0, hypot(X[b0] - B.x, Z[b0] - B.z) * cost[B.s.c]);
  if (walk || B.s.way <= 0) last.set(b1, hypot(X[b1] - B.x, Z[b1] - B.z) * cost[B.s.c]);
  let found = -1, total = Infinity, close = -1, cd = Infinity;
  while (heap.length) {
    const [f, n] = pop();
    if (f >= total) break;
    if (f > g[n] + h(n) + 1e-6) continue;
    const left = h(n) / .75;
    if (left < cd) { cd = left; close = n; }
    if (last.has(n) && g[n] + last.get(n) < total) { total = g[n] + last.get(n); found = n; }
    const o = out[n];
    for (let i = 0; i < o.length; i += 4) {
      const k = cost[o[i + 2]];
      if (!k || !walk && !o[i + 3]) continue;
      const v = o[i], c = g[n] + o[i + 1] * k + (walk ? 0 : 1);
      if (c < g[v]) { g[v] = c; via[v] = n; push(c + h(v), v); }
    }
  }
  const whole = found >= 0;
  // An island or a gap in the data: lead to the closest street that can be reached, if that is any help.
  if (!whole && (close < 0 || cd > .4 * hypot(A.x - B.x, A.z - B.z))) return null;
  const pts = whole ? [[B.x, B.z]] : [];
  for (let n = whole ? found : close; n >= 0; n = via[n]) pts.push([X[n], Z[n]]);
  pts.push([A.x, A.z]);
  return finish(pts.reverse());

  function finish(list) {
    const pts = [];
    let len = 0;
    for (const p of list) {
      const q = pts.at(-1), d = q && hypot(p[0] - q[0], p[1] - q[1]);
      if (q && d < .5) continue;
      len += d || 0; pts.push(p);
    }
    const e = pts.at(-1);
    return { pts, len, end: hypot(e[0] - to[0], e[1] - to[1]) };
  }
}

/** Where on the line the player is: { i: the next point, off: metres beside the line, left: metres still to go }. */
export function along(way, x, z, from = 0) {
  const P = way.pts;
  let best = 0, off = Infinity, left = 0, rest = 0;
  for (let i = P.length - 1; i > 0; i--) {
    const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, L2 = dx * dx + dz * dz || 1, L = sqrt(L2);
    const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / L2)), d = hypot(ax + t * dx - x, az + t * dz - z);
    // Where the line meets itself again, stay on the part that was being followed.
    const w = d + (abs(i - from) > 12 ? 15 : 0);
    if (w < off) { off = w; best = i; left = rest + L * (1 - t); }
    rest += L;
  }
  return { i: best, off: P.length > 1 ? off : hypot(P[0][0] - x, P[0][1] - z), left };
}
