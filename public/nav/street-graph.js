// Map navigation. Autopilot plans its lanes separately. Roads are [class, width, x0, z0, x1, z1, ...].
// Classes: 0 motorway, 1-3 main, 4-5 small, 6-7 footways. ow: 1 forward, 2 reverse.
const { min, max, hypot, floor, sqrt, abs } = Math;
// Small integers across Korea, a separate namespace beyond the map.
const key = (a, b) => abs(a) < 16384 && abs(b) < 16384 ? a * 32768 + b : (a + 2097152) * 2097152 + b;
const SNAP = 4, PIN = .2; // 20 cm is the routed endpoint tolerance in the traffic graph.

function grid(size) {
  const cells = new Map();
  return {
    line(ax, az, bx, bz, v) {
      const i0 = floor(min(ax, bx) / size), i1 = floor(max(ax, bx) / size);
      const j0 = floor(min(az, bz) / size), j1 = floor(max(az, bz) / size);
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      // A cell centre within one cell of the chord has a closest point
      // in the column expanded by one cell on both sides. Bound its row
      // from that slice, then apply the original circle test. Keep the
      // unfiltered tail of small boxes and the exact insertion order.
      const clip = i1 - i0 > 2 && j1 - j0 > 2;
      for (let i = i0; i <= i1; i++) {
        const x = (i + .5) * size;
        let lo = j0, hi = j1;
        if (clip) {
          const a = az + dz * max(0, min(1, (x - size - ax) / dx));
          const b = az + dz * max(0, min(1, (x + size - ax) / dx));
          lo = max(j0, floor(min(a, b) / size) - 1);
          hi = min(j1, floor(max(a, b) / size) + 1);
        }
        for (let j = lo; j <= hi; j++) {
          if (i1 - i + j1 - j0 > 2) {
            const z = (j + .5) * size;
            const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l2));
            if (hypot(ax + t * dx - x, az + t * dz - z) > size) continue;
          }
          const k = key(i, j), a = cells.get(k);
          if (a === undefined) cells.set(k, v);
          else if (typeof a === 'number') cells.set(k, [a, v]);
          else a.push(v);
        }
      }
    },
    near(x, z, r, f) {
      const i1 = floor((x + r) / size), j0 = floor((z - r) / size), j1 = floor((z + r) / size);
      for (let i = floor((x - r) / size); i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const a = cells.get(key(i, j));
        if (typeof a === 'number') f(a);
        else if (a) for (let k = 0; k < a.length; k++) f(a[k]);
      }
    },
  };
}

// Chain nodes in fixed buckets. Source vertices bound the number of distinct nodes.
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

// Capture only coordinates so temporary junction indexes can be collected.
const projection = (X, Z) => (s, x, z) => {
  const dx = X[s.b] - X[s.a], dz = Z[s.b] - Z[s.a], t = max(0, min(1, ((x - X[s.a]) * dx + (z - Z[s.a]) * dz) / (dx * dx + dz * dz || 1)));
  return [t, X[s.a] + t * dx, Z[s.a] + t * dz];
};

/** `sets` are { roads, ow, reach }: an end that touches nothing is joined to a street within `reach` metres of its kerb. */
export function streetGraph(sets) {
  const X = [], Z = [], only = [], segs = [];
  let node = pinIndex(sets, X, Z, only);

  // A positive entry is the sole eligible segment index + 1. Repeated tips try one tight T.
  const OTHER = -1, PAIR = -2, JOINED = -3, PACK_PAIR = -4, surface = [], exact = [];
  function touch(n, index, r, eligible) {
    const prev = only[n];
    if (prev === JOINED) return;
    if (eligible && (index === 2 || index === r.length - 2) &&
        Math.fround(X[n]) === Math.fround(r[index]) && Math.fround(Z[n]) === Math.fround(r[index + 1])) {
      if (!prev) { only[n] = segs.length; return; }
      if (prev > 0) { only[n] = sameArm(n, prev - 1, segs.length - 1); return; }
    }
    only[n] = prev ? JOINED : OTHER;
  }
  function sameArm(n, i, j) {
    const p = segs[i], s = segs[j];
    // Different SKRR classes may share an exact terminal chord. Snapping alone is insufficient.
    if (p.reach === 25 && s.reach === 25 && p.a === s.a && p.b === s.b &&
        (exact[i >> 5] & 1 << i) && (exact[j >> 5] & 1 << j)) return PACK_PAIR;
    if (p.c !== s.c || p.reach === s.reach || (p.a === n) !== (s.a === n)) return JOINED;
    const a = p.a === n ? p.b : p.a, b = s.a === n ? s.b : s.a;
    if (a === b) return PAIR;
    // The streamed road can have an extra vertex before the next junction.
    const x = X[a] - X[n], z = Z[a] - Z[n], u = X[b] - X[n], v = Z[b] - Z[n];
    return x * u + z * v > 0 && abs(x * v - z * u) < .5 * max(hypot(x, z), hypot(u, v)) ? PAIR : JOINED;
  }
  // routeRounds inserts the one-way loops first. Keep their snapped node owners.
  const loop = [], links = [];
  for (const { roads, ow = '', reach = 4, circulating, regional } of sets) roads.forEach((r, k) => {
    // Explicit map directions override regional RFLAG_ONEWAY.
    const dir = ow[k] ?? (regional && (r.flags & 2) ? '1' : '0');
    const way = dir === '1' ? 1 : dir === '2' ? -1 : 0;
    // street-route-worker passes a 25 m reach for packs and 4 m for live streets.
    const eligible = regional && !circulating && !r.flags && !way && r[0] >= 1 && r[0] <= 4 && (reach === 4 || reach === 25);
    for (let i = 4, a = node(r[2], r[3]); i + 1 < r.length; i += 2) {
      const b = node(r[i], r[i + 1]);
      if (a === b) continue;
      if (circulating) loop[a] = loop[b] = r;
      // Never bypass the one-way loop between two snapped approach vertices.
      else if (loop[a] && loop[a] === loop[b]) { a = b; continue; }
      // One surface bit per segment for routing. Exact tips are temporary.
      if (!(segs.length & 31)) { surface.push(0); exact.push(0); }
      if (eligible) surface[segs.length >> 5] |= 1 << segs.length;
      if (eligible && reach === 25 && (i === 4 || i + 2 === r.length) &&
          X[a] === r[i-2] && Z[a] === r[i-1] && X[b] === r[i] && Z[b] === r[i+1])
        exact[segs.length >> 5] |= 1 << segs.length;
      const s = { a, b, c: r[0], w: r[1], way, reach, cut: null };
      // Preserve the measured ramp chord for displaced pins (50 = REGIONAL_ROUTED | RFLAG_ONEWAY).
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
  function joinCopy(n, own, pack) {
    const x = X[n], z = Z[n];
    let best = null, bd = 1, bt = 0, blocked = false;
    lines.near(x, z, 1, i => {
      const s = segs[i];
      if (s.a === n || s.b === n) return;
      const [t, u, v] = project(s, x, z), d = hypot(u - x, v - z);
      if (d < 1 && (!(surface[i >> 5] & 1 << i) || (pack && best && s !== best))) blocked = true;
      if (d < bd) { bd = d; best = s; bt = t; }
    });
    // Avoid parallel traces, ambiguous levels and one-way ramps.
    if (!best || blocked || bt <= 0 || bt >= 1) return;
    const u = X[own.a] - X[own.b], v = Z[own.a] - Z[own.b], dx = X[best.a] - X[best.b], dz = Z[best.a] - Z[best.b];
    if (abs(u * dx + v * dz) > .985 * hypot(u, v) * hypot(dx, dz)) return;
    (best.cut ??= []).push([bt, n]);
  }
  // Many side streets end at the kerb of the larger road, without a point of that road there.
  for (const own of segs) for (let side = 0; side < 2; side++) {
    const n = side ? own.b : own.a;
    if (only[n] === JOINED) continue;
    if (only[n] === PAIR || only[n] === PACK_PAIR) {
      const pack = only[n] === PACK_PAIR;
      only[n] = JOINED; joinCopy(n, own, pack); continue;
    }
    const x = X[n], z = Z[n];
    let best = null, bd = Infinity, bt = 0;
    lines.near(x, z, own.reach + 20, i => {
      const s = segs[i];
      if (s.a === n || s.b === n) return;
      const ax = X[s.a], az = Z[s.a], dx = X[s.b] - ax, dz = Z[s.b] - az;
      const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const u = ax + t * dx - x, v = az + t * dz - z, limit = min(bd, own.reach + s.w / 2);
      if (abs(u) >= limit || abs(v) >= limit) return;
      const d = hypot(u, v);
      if (d < limit) { bd = d; best = s; bt = t; }
    });
    if (best) {
      if (loop[best.a] && loop[best.a] === loop[best.b]) {
        // Join a loose end as a branch. Never pull the circulating lane out to it.
        const v = bt < .5 ? best.a : best.b;
        links.push(own.a === n ? [v, n, own] : [n, v, own]);
      } else (best.cut ??= []).push([bt, n]);
    }
  }
  const out = adjacency(X, Z, segs, links, only, surface);
  return { X, Z, out, segs, lines, project, surface };
}

function adjacency(X, Z, segs, links, only, surface) {
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    // A short dead end B-C projected back to B turns A-B into A-C-B, duplicating B-C.
    // Remove this cut only when both arms have no other inferred junction.
    if (s.cut?.length === 1 && s.reach === 25 && s.c >= 3 && (surface[i >> 5] & 1 << i)) {
      const t = s.cut[0][0], n = s.cut[0][1], own = only[n] > 0 && segs[only[n] - 1];
      if (own && own.reach === 25 && own.c === s.c && !own.cut) {
        const shared = n === own.a ? own.b : own.a;
        if (t === 0 && s.a === shared || t === 1 && s.b === shared) s.cut = null;
      }
    }
    if (s.cut?.length > 1) s.cut.sort((p, q) => p[0] - q[0]);
  }
  return streetEdges(X, Z, segs, links);
}

// Compressed sparse rows preserve insertion order for equal-cost paths.
const DRIVE = 128;
const CLASS = DRIVE - 1;

function pieces(segs, links, visit) {
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    let a = s.a;
    if (s.cut) {
      for (let j = 0; j < s.cut.length; j++) {
        const b = s.cut[j][1];
        if (a !== b) visit(a, b, s, i);
        a = b;
      }
    }
    if (a !== s.b) visit(a, s.b, s, i);
  }
  for (const [a, b, s] of links) if (a !== b) visit(a, b, s, -1);
}

function streetEdges(X, Z, segs, links) {
  const offsets = new Uint32Array(X.length + 1);
  pieces(segs, links, (a, b) => {
    offsets[a + 1]++;
    offsets[b + 1]++;
  });

  // The write cursor offsets[n + 1] becomes the exclusive end of node n.
  let size = 0;
  for (let i = 1; i < offsets.length; i++) {
    const count = offsets[i];
    offsets[i] = size;
    size += count;
  }
  const targets = new Uint32Array(size);
  const lengths = new Float64Array(size);
  const flags = new Uint8Array(size);
  // Segment owners let live regional controls close only the affected street
  // without rebuilding the streamed graph.
  const owners = new Int32Array(size);
  owners.fill(-1);
  pieces(segs, links, (a, b, s, owner) => {
    const i = offsets[a + 1]++, j = offsets[b + 1]++;
    targets[i] = b;
    targets[j] = a;
    // Retain double precision even on long intercity routes.
    lengths[i] = lengths[j] = Math.hypot(X[a] - X[b], Z[a] - Z[b]);
    // Unknown road classes must never wrap around to a routable class.
    const c = Number.isInteger(s.c) && s.c >= 0 && s.c < CLASS ? s.c : CLASS;
    flags[i] = c | (s.way >= 0 ? DRIVE : 0);
    flags[j] = c | (s.way <= 0 ? DRIVE : 0);
    owners[i] = owners[j] = owner;
  });
  return { offsets, targets, lengths, flags, owners };
}

// Metres count for less on a large road in a car. On foot a motorway is closed.
const COST = { drive: [.75, .75, .88, 1, 1.25, 1.4], walk: [0, 1, 1, 1, 1, 1, .95, .95] };

// After exhausting the graph, stop on a reachable surface segment. Never draw the gap to the pin.
function approach(G, g, via, cost, to, B, limit, close, blocked = null) {
  const { X, Z, lines, segs, surface } = G, [x, z] = to;
  let best = hypot(X[close] - x, Z[close] - z), result = null;
  if (!surface || best < 5) return null;
  // A shorter final gap should not send the player on a long detour.
  const budget = g[close] + min(350, best) * 1.4;
  function piece(a, b, rate) {
    if (a === b || !via[a] || !via[b]) return;
    const dx = X[b] - X[a], dz = Z[b] - Z[a], L = hypot(dx, dz);
    const t = max(0, min(1, ((x - X[a]) * dx + (z - Z[a]) * dz) / (L * L)));
    const u = X[a] + dx * t, v = Z[a] + dz * t, d = hypot(u - x, v - z);
    if (d >= best || d > 350 || hypot(u - B.x, v - B.z) > limit) return;
    const left = g[a] + rate * t * L, right = g[b] + rate * (1 - t) * L;
    if (min(left, right) > budget) return;
    best = d;
    result = { node: left <= right ? a : b, point: [u, v] };
  }
  lines.near(x, z, min(350, best), i => {
    if (!(surface[i >> 5] & 1 << i)) return;
    const s = segs[i];
    if (blocked?.({ type: 'segment', segment: { a: [X[s.a], Z[s.a]], b: [X[s.b], Z[s.b]], source: s }, segmentIndex: i })) return;
    let a = s.a;
    if (s.cut) for (const cut of s.cut) { piece(a, cut[1], cost[s.c]); a = cut[1]; }
    piece(a, s.b, cost[s.c]);
  });
  return result;
}

/** The way as { pts: [[x, z], ...], len, end } or null. `end` is how far the last street stays from the place. */
export function findWay(G, from, to, { mode = 'drive', yaw = null, far = 2500, blocked = null } = {}) {
  const { X, Z, out, segs, lines, project } = G, cost = COST[mode] || COST.drive;
  const nearest = ([x, z], heading) => {
    let best = null, bd = Infinity;
    if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(far) || far < 0) return null;
    // Include the final partial ring, even when far is under 200 m.
    let r = min(200, far);
    const consider = i => {
      const s = segs[i];
      if (blocked?.({ type: 'segment', segment: { a: [X[s.a], Z[s.a]], b: [X[s.b], Z[s.b]], source: s }, segmentIndex: i })) return;
      if (!cost[s.c]) return;
      let [t, u, v] = project(s, x, z);
      // Keep a ramp pin on its measured chord even under a motorway.
      if (mode === 'drive' && s.ramp && !s.cut) {
        const [ax, az, bx, bz] = s.ramp, dx = bx - ax, dz = bz - az;
        const k = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz);
        if (k >= 0 && k <= 1 && hypot(ax + k * dx - x, az + k * dz - z) < PIN) {
          t = k; u = ax + k * dx; v = az + k * dz;
        }
      }
      let d = hypot(u - x, v - z);
      if (d > r) return;
      if (mode === 'drive' && Number.isFinite(heading) && s.way) { // the carriageway that runs our way, not the one across the median
        const L = hypot(X[s.b] - X[s.a], Z[s.b] - Z[s.a]) || 1;
        d += 12 * (1 - s.way * ((X[s.b] - X[s.a]) * -Math.sin(heading) + (Z[s.b] - Z[s.a]) * -Math.cos(heading)) / L);
      }
      if (d < bd) { bd = d; best = { s, t, x: u, z: v, d: hypot(u - x, v - z) }; }
    };
    for (;;) {
      lines.near(x, z, r, consider);
      if (r === far || best && bd <= r) break;
      r = min(far, r * 3.5);
    }
    return best;
  };
  const A = nearest(from, yaw), B = nearest(to), walk = mode === 'walk';
  if (!A || !B) return null;
  // Cuts are already ordered by adjacency(). Stop before the first tied cut.
  const ends = p => {
    let a = p.s.a;
    if (p.s.cut) for (const [t, b] of p.s.cut) { if (t >= p.t) return [a, b]; a = b; }
    return [a, p.s.b];
  };
  const [a0, a1] = ends(A), [b0, b1] = ends(B), same = a0 === b0 && a1 === b1;
  if (same && (walk || !A.s.way || (B.t - A.t) * A.s.way >= 0)) return finish([[A.x, A.z], [B.x, B.z]]);
  // Zero means unseen, -1 a start, positive values encode parent + 1.
  // Local trips need not touch every page of the national graph.
  const g = new Float64Array(X.length), via = new Int32Array(X.length);
  const h = n => hypot(X[n] - B.x, Z[n] - B.z) * .75;
  // Adjacent score and node slots. Move parents into the hole, preserving ties.
  const heap = [];
  function push(f, n) {
    let i = heap.push(f, n) - 2;
    while (i) {
      const p = 2 * floor((i - 2) / 4);
      if (heap[p] <= f) break;
      heap[i] = heap[p]; heap[i + 1] = heap[p + 1]; i = p;
    }
    heap[i] = f; heap[i + 1] = n;
  }
  // At a junction the pin can use any legal arm without travelling
  // against the direction of the road picked by the spatial index.
  const atNode = (p, n) => p.x === X[n] && p.z === Z[n];
  const start = (n, open) => { if (open || atNode(A, n)) { g[n] = hypot(X[n] - A.x, Z[n] - A.z) * cost[A.s.c]; push(g[n] + h(n), n); } };
  start(a1, walk || A.s.way >= 0); start(a0, walk || A.s.way <= 0);
  // The heap contains only the legal start nodes, including zero-cost pins.
  for (let i = 1; i < heap.length; i += 2) via[heap[i]] = -1;
  let found = -1, total = Infinity, close = -1, cd = Infinity;
  while (heap.length && heap[0] < total) {
    const f = heap[0], n = heap[1], tail = heap.pop(), score = heap.pop();
    if (heap.length) {
      let i = 0;
      for (let j = 2; j < heap.length; j = 2 * i + 2) {
        if (j + 2 < heap.length && heap[j + 2] < heap[j]) j += 2;
        if (heap[j] >= score) break;
        heap[i] = heap[j]; heap[i + 1] = heap[j + 1]; i = j;
      }
      heap[i] = score; heap[i + 1] = tail;
    }
    const estimate = h(n);
    if (f > g[n] + estimate + 1e-6) continue;
    const left = estimate / .75;
    if (left < cd) { cd = left; close = n; }
    if ((n === b0 && (walk || B.s.way >= 0 || atNode(B, n))) || (n === b1 && (walk || B.s.way <= 0 || atNode(B, n)))) {
      const distance = g[n] + hypot(X[n] - B.x, Z[n] - B.z) * cost[B.s.c];
      if (distance < total) { total = distance; found = n; }
    }
    for (let i = out.offsets[n]; i < out.offsets[n + 1]; i++) {
      const flags = out.flags[i], k = cost[flags & CLASS];
      if (!k || !walk && !(flags & DRIVE)) continue;
      const v = out.targets[i];
      const owner = out.owners?.[i] ?? -1, source = owner >= 0 ? segs[owner] : null;
      if (blocked?.({ type: 'edge', from: n, to: v, segment: source && { a: [X[source.a], Z[source.a]], b: [X[source.b], Z[source.b]], source }, segmentIndex: owner, flags })) continue;
      const c = g[n] + out.lengths[i] * k + (walk ? 0 : 1);
      if (!via[v] || c < g[v]) { g[v] = c; via[v] = n + 1; push(c + h(v), v); }
    }
  }
  const whole = found >= 0;
  const pts = whole ? [[B.x, B.z]] : [];
  if (!whole) {
    if (close < 0) return null;
    const limit = .4 * hypot(A.x - B.x, A.z - B.z);
    const end = approach(G, g, via, cost, to, B, limit, close, blocked);
    if (end) { close = end.node; pts.push(end.point); }
    else if (cd > limit) return null;
  }
  for (let n = whole ? found : close; n >= 0; n = via[n] - 1) pts.push([X[n], Z[n]]);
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

// The worker returns a fresh polyline for each plan. Keep the index local
// to that array so replacing a route also releases its distance table.
const progress = new WeakMap();
const BLOCK = 32;
function indexRoute(P) {
  // Each group covers segments ending at 1 + k * BLOCK through (k + 1) * BLOCK.
  // Adjacent groups share the vertex on their boundary.
  const bounds = new Float64Array(Math.ceil((P.length - 1) / BLOCK) * 5);
  let rest = 0;
  for (let j = bounds.length - 5; j >= 0; j -= 5) {
    const start = j / 5 * BLOCK, end = min(start + BLOCK, P.length - 1);
    let x0 = P[end][0], z0 = P[end][1], x1 = x0, z1 = z0;
    bounds[j + 4] = rest;
    for (let i = end; i > start; i--) {
      const [x, z] = P[i - 1], dx = P[i][0] - x, dz = P[i][1] - z;
      rest += sqrt(dx * dx + dz * dz);
      x0 = min(x0, x); x1 = max(x1, x);
      z0 = min(z0, z); z1 = max(z1, z);
    }
    bounds[j] = x0; bounds[j + 1] = z0;
    bounds[j + 2] = x1; bounds[j + 3] = z1;
  }
  progress.set(P, { length: P.length, bounds });
  return bounds;
}

/** Where on the line the player is: { i: the next point, off: metres beside the line, left: metres still to go }. */
export function along(way, x, z, from = 0) {
  const P = way.pts;
  if (P.length === 1) return { i: 0, off: hypot(P[0][0] - x, P[0][1] - z), left: 0 };
  const cached = P.length > 2 * BLOCK && progress.get(P);
  const bounds = P.length > 2 * BLOCK && (cached?.length === P.length ? cached.bounds : indexRoute(P));
  let best = 0, off = Infinity, left = 0, score = Infinity;
  function scan(start, end, rest) {
    for (let i = end; i > start; i--) {
      const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az;
      const L2 = dx * dx + dz * dz, L = sqrt(L2);
      const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (L2 || 1)));
      const d = hypot(ax + t * dx - x, az + t * dz - z);
      // Continuity decides which arm to follow. It adds no physical distance.
      const w = d + (abs(i - from) > 12 ? 15 : 0);
      if (w < score || w === score && i > best) {
        score = w; off = d; best = i; left = rest + L * (1 - t);
      }
      rest += L;
    }
  }
  if (!bounds) scan(0, P.length - 1, 0);
  else {
    // Seed with the last known block, then rule out only boxes too far
    // away to win. A jump to another part of the route is still found.
    const seed = min(bounds.length - 5, max(0, floor((from - 1) / BLOCK) * 5));
    const visit = j => {
      const start = j / 5 * BLOCK;
      scan(start, min(start + BLOCK, P.length - 1), bounds[j + 4]);
    };
    visit(seed);
    for (let j = bounds.length - 5; j >= 0; j -= 5) {
      if (j === seed || x < bounds[j] - score || x > bounds[j + 2] + score ||
          z < bounds[j + 1] - score || z > bounds[j + 3] + score) continue;
      visit(j);
    }
  }
  return { i: best, off, left };
}
