// Optional drop-offs for rural towing. A destination is the road beside
// a mapped repair sign. It does not claim the business is currently open.
const MAX_SITES = 1024, MAX_EDGES = 256, MAX_NEAR = 6;

export function decodeGarages(bytes) {
  if (!bytes || bytes.byteLength < 8 || bytes.byteLength > 8 * (MAX_SITES + 1)) return;
  const data = new DataView(bytes);
  if (data.getUint32(0, true) !== 0x31574f54 ||
      data.getUint32(4, true) * 8 + 8 !== bytes.byteLength) return;
  return data;
}

// One small read while the player operates the winch. No polling or wait
// at departure. Failed and late responses leave the original choice intact.
export function garageRequest(edge) {
  if (!road(edge)) return;
  const { id, pts } = edge;
  const controller = new AbortController();
  let sites;
  void Promise.resolve().then(() => {
    if (controller.signal.aborted) return;
    return fetch(new URL('./tow-garages.bin', import.meta.url), { signal: controller.signal });
  })
    .then(response => response?.ok ? response.arrayBuffer() : null)
    .then(bytes => { if (!controller.signal.aborted) sites = decodeGarages(bytes); })
    .catch(() => {});
  return {
    take(game, truck, banned) {
      controller.abort();
      const result = sites;
      sites = undefined;
      const graph = game?.traffic?.graph, pickup = graph?.edges?.[id];
      // Traffic can recycle the disabled car or replace the regional
      // graph during winching. Edge IDs alone do not identify a road.
      if (result && pickup?.pts === pts) return reachableGarage(result, graph, pickup, truck, banned);
    }
  };
}

function nearby(data, x, z) {
  const list = [];
  for (let i = 8; i < data.byteLength; i += 8) {
    const u = data.getInt32(i, true);
    if (Math.abs(u - x) >= 3500) continue;
    const v = data.getInt32(i + 4, true);
    const d = Math.hypot(u - x, v - z);
    if (!(d > 250 && d < 3500)) continue;
    let k = list.length;
    while (k && list[k - 1].d > d) k--;
    if (k < MAX_NEAR) {
      list.splice(k, 0, { x: u, z: v, d });
      if (list.length > MAX_NEAR) list.pop();
    }
  }
  return list;
}

function road(e) {
  return e?.kr && !e.dead && !e.cf && !e.ys && !e.tun && e.c >= 1 && e.c <= 4 && e.L > 0;
}

// Metres along the directed polyline. A start must match the tow truck's
// heading. At the destination tolerate only rounding and graph snapping.
function offset(e, p, radius, heading) {
  const a = e.pts;
  let best = radius * radius, s;
  for (let i = 0; i + 3 < a.length; i += 2) {
    const dx = a[i + 2] - a[i], dz = a[i + 3] - a[i + 1];
    const l = dx * dx + dz * dz;
    if (!l || (heading && dx * heading.x + dz * heading.z < .7 * Math.sqrt(l))) continue;
    const u = p.x - a[i], v = p.z - a[i + 1];
    const t = Math.min(1, Math.max(0, (u * dx + v * dz) / l));
    const d = (u - t * dx) ** 2 + (v - t * dz) ** 2;
    if (d > best) continue;
    best = d;
    s = e.cumLen[i >> 1] + t * Math.sqrt(l);
  }
  return s;
}

// Visit only currently connected roads, once per job. State is per edge
// because a prohibited turn depends on the incoming road. On an incomplete
// streamed graph, taking the fallback is safer than targeting an island.
export function reachableGarage(data, graph, start, truck, banned) {
  if (!data || !graph?.edges || !graph.nodes || !road(start) || graph.edges[start.id] !== start) return;
  const candidates = nearby(data, truck.x, truck.z);
  if (!candidates.length || !Number.isFinite(truck.yaw)) return;
  const s = offset(start, truck, Math.min(14, start.w / 2 + 4),
    { x: Math.sin(truck.yaw), z: Math.cos(truck.yaw) });
  if (s === undefined) return;
  const queue = [start], distance = [-s], seen = new Set(queue);
  let best;
  for (let i = 0; i < queue.length; i++) {
    const edge = queue[i];
    if (edge.c >= 2 && !edge.ring && !edge.bridge && edge.w >= 5) {
      for (const p of candidates) {
        if (best && p.d >= best.d) break;
        // Any point is within half the polyline length of the midpoint
        // of the two endpoints. Skip detailed projections on other blocks.
        if (Math.abs(edge.mx - p.x) > edge.L / 2 + 3 || Math.abs(edge.mz - p.z) > edge.L / 2 + 3) continue;
        const at = offset(edge, p, 3);
        if (at === undefined || distance[i] + at <= 0 || distance[i] + at > 5000) continue;
        best = p;
        if (p === candidates[0]) return p;
        break;
      }
    }
    const travelled = distance[i] + edge.L;
    if (travelled >= 5000 || queue.length >= MAX_EDGES) continue;
    for (const id of graph.nodes[edge.v]?.[3] || []) {
      const next = graph.edges[id];
      if (!road(next) || seen.has(next) || next.u !== edge.v || next.v === edge.u ||
          edge.dx1 * next.dx0 + edge.dz1 * next.dz0 < -.6 || banned?.(edge, next) ||
          edge.laneRoutes && !edge.laneRoutes.some(r => r?.[0] === next)) continue;
      seen.add(next);
      queue.push(next);
      distance.push(travelled);
      if (queue.length === MAX_EDGES) break;
    }
  }
  return best;
}
