import { buildDepot, street, yard } from '../jobs/refuse-depot.js';

// Use the traffic graph in both directions. A one-way street leading out of
// the streamed network is not a suitable transfer station for a round trip.
export function planTrip(g, graph, start, s, observer) {
  if (!graph?.nodes || !g?.heightAt || !g.streamer?.collider?.kindAt) return;
  const { edges, nodes } = graph, queue = [start], prev = new Map([[start, null]]);
  const incoming = new Map(), sites = [], metres = new Map([[start, -s]]);
  for (let i = 0; i < queue.length; i++) {
    const e = queue[i];
    for (const id of nodes[e.v]?.[3] || []) {
      const n = edges[id];
      if (!street(n) || n.u !== e.v || n.v === e.u || n.kr !== start.kr) continue;
      if (graph.tb?.has(e.id * 1048576 + n.id)) continue;
      if (!prev.has(n)) {
        if (queue.length >= 256 || Math.hypot(n.mx - start.mx, n.mz - start.mz) > 320) continue;
        // Keep the whole round trip within the active Seoul traffic radius.
        if (observer && Math.hypot(n.mx - observer.x, n.mz - observer.z) + n.L / 2 > 450) continue;
        metres.set(n, metres.get(e) + e.L);
        prev.set(n, e); queue.push(n);
      }
      if (!incoming.has(n)) incoming.set(n, []);
      incoming.get(n).push(e);
    }
  }
  const back = new Map([[start, null]]), reverse = [start], remaining = new Map([[start, 0]]);
  for (let i = 0; i < reverse.length; i++) {
    const e = reverse[i];
    for (const n of incoming.get(e) || []) if (!back.has(n)) {
      remaining.set(n, remaining.get(e) + n.L);
      back.set(n, e); reverse.push(n);
    }
  }
  for (const e of reverse) {
    if (e.w < 5 || e.w > 18 || !e.cumLen) continue;
    const a = e.pts;
    for (let k = 0; k + 3 < a.length; k += 2) {
      const u = a[k + 2] - a[k], v = a[k + 3] - a[k + 1], len = Math.hypot(u, v);
      const at = e.cumLen[k / 2] + len / 2;
      if (len < 10 || at < 15 || at > e.L - 9 || (e === start && at < s + 28)) continue;
      const x = a[k] + u / 2, z = a[k + 1] + v / 2;
      const score = (e.c < 2 ? 100 : 0) + Math.abs(metres.get(e) + at - 120) + Math.abs(e.w - 8) * 4 +
        (e === start ? 0 : (remaining.get(e) - at) * .35);
      sites.push({ e, at, x, z, dx: u / len, dz: v / len, w: e.w, score });
    }
  }
  sites.sort((a, b) => a.score - b.score);
  for (const road of sites.slice(0, 48)) {
    const bay = yard(g, road, [-1]); // enter from the right lane
    if (!bay) continue;
    const out = new Map(), home = new Map();
    for (let e = road.e; prev.get(e); e = prev.get(e)) out.set(prev.get(e), e);
    for (let e = road.e; back.get(e); e = back.get(e)) home.set(e, back.get(e));
    return { bay, road, out, home, start };
  }
}

// The normal traffic driver owns junctions and queues. Only the last turn
// off the road and the reverse back to the same lane use a local path.
export function transfer(T, scene, truck, kit, load, trip, g) {
  const { road, bay, out, home, start } = trip, m = truck.motion;
  const spawn = truck.spawnN;
  const height = (x, z) => g.surfaceAt?.(x, z, g.heightAt(x, z) + .5, .2) ?? g.heightAt(x, z);
  let state = 'outbound', time = 0, remove, entry;
  function route(way) {
    truck.way = way;
    truck.nf = truck.nx = truck.n2e = truck.n3e = truck.hl = null;
    truck.turn = truck.pt = 0;
  }
  route(out);
  function move(t) {
    // A cubic with the first tangent along the lane and the last along the intake.
    const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    const point = (p, q, h, k) => a * p + b * (p + 4 * h) + c * (q - 6 * k) + d * q;
    const tangent = (p, q, h, k) => u * u * 4 * h + 2 * u * t * (q - 6 * k - p - 4 * h) + t * t * 6 * k;
    const x = point(entry.x, bay.x, entry.dx, bay.dx), z = point(entry.z, bay.z, entry.dz, bay.dz);
    const yaw = Math.atan2(tangent(entry.x, bay.x, entry.dx, bay.dx), tangent(entry.z, bay.z, entry.dz, bay.dz));
    // Traffic holds the lane position during the manoeuvre. Roll the wheels
    // by the actual signed distance even though the road speed is zero.
    const radius = truck.im?.hi?.[1]?.wR || truck.im?.wR;
    if (radius) {
      const turn = Math.hypot(x - m[4], z - m[6]) / (2 * Math.PI * radius);
      truck.wp = ((truck.wp || 0) + (state === 'reverse' ? -turn : turn) + 1) % 1;
    }
    m[4] = x; m[5] = height(x, z); m[6] = z; m[7] = Math.sin(yaw); m[8] = Math.cos(yaw); m[9] = yaw;
    kit.place(m);
  }
  function release() {
    if (!entry) return;
    if (truck.edge === road.e && truck.active) move(0);
    entry = null;
    if (m[2] <= .6) { m[2] = 0; truck.sig = 0; }
  }
  return {
    get state() { return state; },
    dispose() {
      remove?.();
      if (truck.way !== out && truck.way !== home) return;
      if (truck.spawnN !== spawn) { truck.way = null; return; }
      release();
      route(null);
    },
    step(p, dt) {
      const edge = truck.edge;
      if (state === 'return') return edge === start || !home.has(edge) || home.get(edge).dead;
      if (entry && edge !== road.e) return true;
      if (edge.dead || road.e.dead || (edge !== road.e && (!out.has(edge) || out.get(edge).dead))) return true;
      if (!remove && Math.hypot(p.x - bay.x, p.z - bay.z) < 115)
        remove = buildDepot(T, scene, bay, height, g.streamer.collider.extra);
      if (state === 'outbound') {
        if (edge !== road.e || truck.cv) return;
        const left = road.at - 5 - m[0];
        if (left > 14) return;
        truck.sig = 2;
        m[1] = Math.min(m[1], Math.sqrt(Math.max(0, 3 * left)));
        if (left > .25) return;
        if (left < -2) return true;
        entry = { x: m[4], z: m[6], dx: m[7], dz: m[8] };
        state = 'enter';
      }
      m[1] = 0; m[2] = .6; truck.sig = 3;
      if (state === 'unload') {
        const f = Math.min(1, time += dt / 2.4);
        kit.draw(load, Math.sin(Math.PI * f), null, f);
        if (f === 1) { load.length = 0; kit.draw(load, 0); state = 'reverse'; time = 0; }
        return;
      }
      const t = Math.min(1, time += dt / (state === 'enter' ? 4 : 5));
      move(state === 'enter' ? t : 1 - t);
      if (t < 1) return;
      time = 0;
      if (state === 'enter') { state = 'unload'; return; }
      release(); route(home); state = 'return';
    }
  };
}
