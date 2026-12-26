// Prepare only the route worker's view. The national packs and atlas can
// still run straight through an island even when the streamed chunk is cut.
import { putRounds, stays } from '../structs/roundabouts/cut.js';
import { middle, ringLine, width } from '../structs/roundabouts/ring.js';

const { min, max, floor, hypot, abs } = Math;
const key = (x, z) => 4096 * x + z, cell = x => floor(x / 4000);

// A streamed circle may already include extra shared vertices, be rounded
// to decimetres and have passed through the phone's Float32 transfer.
function isRing(p, r) {
  if (p.length < 16 || hypot(p[2] - p.at(-2), p[3] - p.at(-1)) > .3) return false;
  const R = middle(r);
  for (let i = 2; i < p.length; i += 2)
    if (abs(hypot(p[i] - r.x, p[i+1] - r.z) - R) > .25) return false;
  return true;
}

export function routeRounds(sets, list) {
  if (!list?.length) return sets;
  const index = new Map(), circles = new Map();
  for (const r of list) {
    const pad = r.outer + 16;
    for (let x = cell(r.x-pad); x <= cell(r.x+pad); x++) for (let z = cell(r.z-pad); z <= cell(r.z+pad); z++) {
      const k = key(x,z);
      (index.get(k) || index.set(k, []).get(k)).push(r);
    }
  }

  function meets(p, flags) {
    if (stays(flags)) return;
    let hits;
    for (let i = 2; i + 3 < p.length; i += 2) {
      const x = p[i], z = p[i+1], u = p[i+2], v = p[i+3], dx = u - x, dz = v - z;
      for (let a = cell(min(x,u)); a <= cell(max(x,u)); a++) for (let b = cell(min(z,v)); b <= cell(max(z,v)); b++) {
        const nearby = index.get(key(a,b));
        if (!nearby) continue;
        for (const r of nearby) {
          const t = max(0, min(1, ((r.x-x)*dx + (r.z-z)*dz) / (dx*dx + dz*dz || 1)));
          const radius = p[0] > 5 ? r.outer + p[1]/2 : middle(r);
          if ((x+t*dx-r.x)**2 + (z+t*dz-r.z)**2 <= (radius + .25)**2) (hits ||= new Set()).add(r);
        }
      }
    }
    return hits;
  }

  const out = sets.map(set => {
    if (!set.regional) return set;
    let rows, directions;
    for (let i = 0; i < set.roads.length; i++) {
      const p = set.roads[i], flags = p.flags || 0, hits = meets(p, flags);
      if (!hits && !rows) continue;
      if (!rows) { rows = set.roads.slice(0, i); if (set.ow) directions = Array.from(set.ow.slice(0, i)); }
      const append = q => { rows.push(q); if (directions && i < set.ow.length) directions.push(set.ow[i]); };
      if (!hits) { append(p); continue; }
      const near = [...hits], existing = near.find(r => isRing(p, r));
      if (existing) {
        // Streamed ringLine is anticlockwise. Keep its existing vertices.
        circles.set(existing, p);
        continue;
      }
      const original = { c: p[0], w: p[1], flags, pts: p.slice(2) };
      const cut = putRounds([original], near, []);
      if (p[0] <= 5) for (const r of near) if (!circles.has(r)) circles.set(r, null);
      for (const q of cut) append(q === original ? p : Object.assign([p[0], p[1], ...q.pts], { flags }));
    }
    return rows ? { ...set, roads: rows, ow: directions?.join('') } : set;
  });
  // Insert each ring once, before the approaches are snapped to its nodes.
  if (circles.size) out.unshift({
    regional: true, circulating: true,
    roads: Array.from(circles, ([r, p]) => p || [r.c, width(r), ...ringLine(r)]),
    ow: '1'.repeat(circles.size),
  });
  return out;
}
