// The traffic streamer has already joined the local Juso/OSM roads, including
// one-way restrictions. Borrow its directed graph only for the duration of this
// query. Rebuilds reuse edge ids, so never keep references in the returned leg.
const CELL = 250;
const MAX_COST = 4000;
const MAX_RELAXATIONS = 4096;
const MAX_POINTS = 1024;
const MAX_CANDIDATES = 4;

function usable(edge) {
  return edge && !edge.dead && !edge.cf && edge.c <= 4 && edge.w >= 3 &&
    edge.L > 0 && edge.pts?.length >= 4;
}

// Project onto the right-hand kerb of a directed street. Allow a small
// centreline tolerance for rounded stop coordinates. Keep several candidates
// when a side street, bus bay or divided road is just as close as the main road.
function candidates({ edgeBuckets, edges }, { x, z, tx, tz }) {
  const gx = Math.floor(x / CELL), gz = Math.floor(z / CELL);
  const result = [];
  let budget = 8192;
  for (let i = gx - 1; i <= gx + 1; i++) {
    for (let k = gz - 1; k <= gz + 1; k++) {
      const ids = edgeBuckets.get(i * 100003 + k);
      if (!ids) continue;
      for (const id of ids) {
        if (--budget < 0) return [];
        const edge = edges[id];
        if (!usable(edge) || edge.c === 0 || edge.ys) continue;
        const radius = Math.min(24, edge.w / 2 + 10);
        const reach = edge.L / 2 + radius;
        if (Math.abs(x - edge.mx) > reach || Math.abs(z - edge.mz) > reach) continue;
        const p = edge.pts;
        let best;
        for (let j = 0; j + 3 < p.length; j += 2) {
          if (--budget < 0) return [];
          const dx = p[j + 2] - p[j], dz = p[j + 3] - p[j + 1];
          const len = Math.sqrt(dx * dx + dz * dz);
          if (!len || (tx || tz) && dx * tx + dz * tz < 0.35 * len) continue;
          const rx = x - p[j], rz = z - p[j + 1];
          const side = (rz * dx - rx * dz) / len;
          if (side < -1) continue;
          const t = Math.min(1, Math.max(0, (rx * dx + rz * dz) / (len * len)));
          const dist = Math.hypot(rx - t * dx, rz - t * dz);
          if (dist > radius) continue;
          // Penalise stops projected beyond an endpoint, particularly at
          // junctions where a crossing road can be nearer than the bus lane.
          const penalty = 3 * dist + 5 * (dist - Math.abs(side)) + (edge.c === 4 ? 12 : 0);
          if (!best || best.penalty > penalty) {
            best = { edge, j, penalty, at: edge.cumLen[j / 2] + len * t,
              x: p[j] + t * dx, z: p[j + 1] + t * dz };
          }
        }
        if (!best) continue;
        let n = result.length;
        while (n && result[n - 1].penalty > best.penalty) n--;
        if (n >= MAX_CANDIDATES) continue;
        result.splice(n, 0, best);
        if (result.length > MAX_CANDIDATES) result.pop();
      }
    }
  }
  return result;
}

function push(queue, state) {
  let i = queue.length;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (queue[parent].rank <= state.rank) break;
    queue[i] = queue[parent];
    i = parent;
  }
  queue[i] = state;
}

function pop(queue) {
  const head = queue[0], tail = queue.pop();
  if (!queue.length) return head;
  let i = 0;
  while (2 * i + 1 < queue.length) {
    let child = 2 * i + 1;
    if (queue[child + 1]?.rank < queue[child].rank) child++;
    if (tail.rank <= queue[child].rank) break;
    queue[i] = queue[child];
    i = child;
  }
  queue[i] = tail;
  return head;
}

// Multi-source A* search. A state is an incoming edge, since a bus can turn
// through a junction but cannot reverse onto the other kerb at that junction.
function connect({ nodes, edges }, starts, ends, target, limit) {
  const queue = [], seen = new Map();
  let winner = null, remaining = MAX_RELAXATIONS;

  function visit(edge, prev, start, cost) {
    const scale = edge.c === 4 ? 1.6 : 1;
    const begin = prev ? 0 : start.at;
    for (const end of ends) {
      if (end.edge !== edge || end.at <= begin) continue;
      const total = cost + (end.at - begin) * scale + end.penalty;
      if (total < limit) {
        winner = { start, end, prev };
        limit = total;
      }
    }
    const nextCost = cost + Math.max(0, edge.L - begin) * scale;
    if (nextCost >= limit || seen.get(edge.id) <= nextCost) return;
    // Each continuation pays for the tiny gap between joined endpoints.
    // End penalties already cover the final snap, so the straight-line
    // distance to the platform is a lower bound on the remaining cost.
    const p = edge.pts;
    const dx = p[p.length - 2] - target.x, dz = p[p.length - 1] - target.z;
    const rank = nextCost + Math.sqrt(dx * dx + dz * dz);
    if (rank >= limit) return;
    seen.set(edge.id, nextCost);
    push(queue, { edge, prev, start, cost: nextCost, rank });
  }

  for (const start of starts) visit(start.edge, null, start, start.penalty);
  while (queue.length && queue[0].rank < limit) {
    const state = pop(queue);
    const { edge, cost } = state;
    if (seen.get(edge.id) !== cost) continue;
    const outgoing = nodes[edge.v]?.[3];
    if (!outgoing) continue;
    for (const id of outgoing) {
      if (--remaining < 0) return null;
      const next = edges[id];
      if (!usable(next) || next.u !== edge.v || next.v === edge.u) continue;
      const p = edge.pts;
      const dx = p[p.length - 2] - next.pts[0], dz = p[p.length - 1] - next.pts[1];
      const gap = Math.sqrt(dx * dx + dz * dz);
      if (gap <= 8) visit(next, state, state.start, cost + gap);
    }
  }
  return winner;
}

// Trim the two terminal edges at their exact projections. A same-edge leg
// may either be direct or return to that edge after circling the block.
function geometry({ start, end, prev }) {
  const path = [end.edge];
  for (let state = prev; state; state = state.prev) {
    if (path.length >= MAX_POINTS) return null;
    path.push(state.edge);
  }
  const points = [[start.x, start.z]], distances = [0];
  let metres = 0;
  function add(x, z) {
    const last = points[points.length - 1];
    const step = Math.hypot(x - last[0], z - last[1]);
    if (step < 0.001) return;
    points.push([x, z]);
    distances.push(metres += step);
  }
  for (let i = path.length - 1; i >= 0; i--) {
    const p = path[i].pts;
    const first = i === path.length - 1 ? start.j + 2 : 0;
    const last = i === 0 ? end.j : p.length - 2;
    for (let j = first; j <= last; j += 2) {
      if (points.length >= MAX_POINTS - 1) return null;
      add(p[j], p[j + 1]);
    }
  }
  add(end.x, end.z);
  if (!(metres > 1 && metres <= MAX_COST)) return null;
  return { points, distances, metres, estimated: true };
}

/**
 * Match two consecutive calls in game metres. A null leg is a gap, not
 * evidence of a straight road. Do not remove a scheduled stop on a miss.
 */
export function matchRoadLeg(graph, from, to) {
  if (!graph?.edgeBuckets || !graph.nodes || !graph.edges || !from || !to) return null;
  const direct = Math.hypot(from.x - to.x, from.z - to.z);
  if (!(direct > 1 && direct <= MAX_COST)) return null;
  const starts = candidates(graph, from);
  if (!starts.length) return null;
  const ends = candidates(graph, to);
  if (!ends.length) return null;
  const match = connect(graph, starts, ends, to, Math.min(MAX_COST, 3 * direct + 400));
  return match && geometry(match);
}

// Constant ground speed across unevenly spaced road vertices. An optional
// caller-owned result avoids allocation on animation frames.
export function sampleRoadLeg(leg, fraction, out = {}) {
  if (!leg || !Number.isFinite(fraction)) return null;
  const { points, distances, metres } = leg;
  const target = Math.max(0, Math.min(1, fraction)) * metres;
  let lo = 0, hi = points.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (distances[mid] <= target) lo = mid;
    else hi = mid;
  }
  const a = points[lo], b = points[hi];
  const t = (target - distances[lo]) / (distances[hi] - distances[lo]);
  const dx = b[0] - a[0], dz = b[1] - a[1];
  out.x = a[0] + t * dx;
  out.z = a[1] + t * dz;
  out.yaw = Math.atan2(dx, dz);
  return out;
}
