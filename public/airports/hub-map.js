// Floor plan of a big terminal for the minimap (ui/indoor-map.js): the level the walker is on, its counters, halls and gates,
// the way to the next stop, and the gate printed on the boarding pass.
import { GROUND, UPPER } from './hubs.js';
const { abs, cos, sin, hypot, ceil, PI } = Math;

export function hubMap() {
  const levels = new Map();
  function level(h, view, y) {
    const key = h.key + y; let m = levels.get(key); if (m?.view === view) return m;
    const at = (f, s, t) => h.world(...f.to(s, t)), box = (f, s0, t0, s1, t1) => [at(f, s0, t0), at(f, s1, t0), at(f, s1, t1), at(f, s0, t1)], put = (list, pts) => { let x = 0, z = 0; for (const p of pts) { x += p[0]; z += p[1]; } x /= pts.length; z /= pts.length; list.push({ pts, x, z, r: Math.max(...pts.map(p => hypot(p[0] - x, p[1] - z))) }); };
    m = { view, floors: [], holes: [], blocks: [], steps: [], marks: [] };
    for (const z of h.plan.zones) {
      if (z.escalator || z.door) continue; if (abs(z.y - y) > .6) continue;
      if (z.r) put(m.floors, Array.from({ length: 24 }, (_, i) => h.world(z.d + z.r * cos(i * PI / 12), z.k + z.r * sin(i * PI / 12))));
      else { const n = z.f.R ? ceil((z.s1 - z.s0) / 9) : ceil((z.s1 - z.s0) / 60); for (let i = 0; i < n; i++) { const a = z.s0 + (z.s1 - z.s0) * i / n, b = z.s0 + (z.s1 - z.s0) * (i + 1) / n; put(m.floors, box(z.f, a, z.t0, b, z.t1)); } }
      for (const q of z.holes) put(m.holes, box(q.f, q.s0, q.t0, q.s1, q.t1));
    }
    for (const e of h.plan.escalators) if (abs(e.y - y) < .6 || abs(e.y + e.rise - y) < .6) for (let q = 0; q <= e.run; q += 1.2) m.steps.push([at(e.f, -1.8, q), at(e.f, 1.8, q)]);
    const seen = new Set(); for (const list of view.K.solids.values()) for (const o of list) if (!seen.has(o) && abs(o.y - y) < 1) { seen.add(o); if (o.hs * o.ht < .06) continue; put(m.blocks, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => h.world(o.d + o.c * o.hs * i + o.n * o.ht * j, o.k + o.n * o.hs * i - o.c * o.ht * j))); }
    if (y === UPPER) {
      for (const g of h.plan.gates) m.marks.push({ kind: 'gate', text: String(g.no), color: '#24435c', p: at(g.f, 0, -1.6), no: g.no });
      for (const c of h.plan.counters) m.marks.push({ kind: 'gate', text: c.letter, color: '#1f7a63', p: at(c.f, 0, c.length ? c.length / 2 : 2) });
      for (const c of h.plan.clear) m.marks.push({ kind: 'gate', text: String(c.no || 'S'), color: '#8a3f86', p: at(c.f, 0, 6) });
    }
    if (y === GROUND) m.marks.push({ kind: 'door', p: h.world(...h.plan.door.to(0, 1)) });
    levels.set(key, m); return m;
  }
  return {
    /** The plan as indoor-map.js draws it, or null outside. size: a big canvas shows more of the building. */
    plan(walker, view, st, size) {
      const h = walker.on; if (!h) return null; const y = walker.at.y > (GROUND + UPPER) / 2 ? UPPER : GROUND, m = level(h, view, y), radius = size > 560 ? 120 : 42, near = q => hypot(q.x - st.pos.x, q.z - st.pos.z) < q.r + radius * 1.5;
      const pick = l => l.filter(near).map(q => q.pts), next = walker.next, J = walker.trip, marks = m.marks.map(q => q.no && q.no === J?.flight?.gate && !J.arrived ? { ...q, on: true, kind: 'exit', color: '#ffd33d' } : q);
      if (next && abs(next.goal[2] - y) < .6 && !next.key.startsWith('gate')) marks.unshift({ kind: 'exit', on: true, text: '', p: h.world(next.goal[0], next.goal[1]) });
      const path = walker.path?.points.filter(p => abs(p[2] - y) < 3.6).map(p => h.world(p[0], p[1]));
      return { floors: pick(m.floors), holes: pick(m.holes), blocks: pick(m.blocks), steps: m.steps, walls: [], rails: [], marks, path, radius, north: true, label: y === UPPER ? J?.stage >= 3 ? '탑승 구역' : '출발층' : '도착층' };
    },
    clear(view) {
      if (!view) levels.clear();
      else for (const [key, level] of levels) if (level.view === view) levels.delete(key);
    },
  };
}
