// Green boards: the exit board of a named junction, its advance board 1 km earlier, and direction boards where a ramp or a
// carriageway carries signed destinations but no junction name. Names, exit numbers and destinations are OpenStreetMap tags.
// The distances (60 m before the nose, 1 km advance) follow the usual order of Korean expressway signs and are estimates.
import { snap, along, distance, lengthOf, spacing } from './match.mjs';
import { beside, HALF } from '../../../public/props-ext/road-signs/boards.js';

export const BACK = 60, ADVANCE = 1000, ALONE = 1500, RAMP = 200;
const heading = (P, i, sgn) => { const a = P[i], b = P[i + sgn], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };

// Which through roads meet at a node: ends of every through road, and the inner points that a junction or a ramp needs
function nodeIndex(roads, wanted) {
  const ends = new Map(), inner = new Map(), put = (m, k, v) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };
  for (const r of roads) {
    if (r.link) continue;
    const n = r.keys.length - 1;
    put(ends, r.keys[0], [r, 0]); put(ends, r.keys[n], [r, n]);
    for (let i = 0; i <= n; i++) if (wanted.has(r.keys[i])) put(inner, r.keys[i], [r, i]);
  }
  return { ends, inner };
}

// From point i of a road, dist metres against the travel direction (sgn 1: travel runs along the points), across road joins.
// [x, z, ux, uz] with the travel heading there, or null when the road ends first.
export function walkBack(ends, road, i, sgn, dist) {
  for (let hops = 0; ;) {
    const j = i - sgn, P = road.xz;
    if (j < 0 || j >= P.length) {
      const h = heading(P, i, sgn);
      let best = null;
      for (const [c, e] of ends.get(road.keys[i]) || []) {
        const s = e ? 1 : -1;
        if (c === road || c.kind !== road.kind || (s < 0 && c.oneway)) continue;
        const g = heading(c.xz, e - s, s), cos = g[0] * h[0] + g[1] * h[1];
        if (cos > .5 && (!best || cos > best[3])) best = [c, e, s, cos];
      }
      if (!best || ++hops > 60) return null;
      [road, i, sgn] = best;
      continue;
    }
    const a = P[i], b = P[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (dist <= l) { const k = l ? dist / l : 0, u = heading(P, j, i - j); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, u[0], u[1]]; }
    dist -= l; i = j;
  }
}

export function placeBoards({ junctions, roads }, near, keep) {
  const links = new Map(), named = new Set(junctions.map(j => j.key));
  for (const r of roads) if (r.link) { const a = links.get(r.keys[0]); if (a) a.push(r); else links.set(r.keys[0], [r]); }
  const { ends, inner } = nodeIndex(roads, new Set([...named, ...links.keys()]));
  const out = [], apart = spacing(2000);
  // the strip the board stands on, beside its own road, must not lie on another road
  const clear = m => {
    const off = beside(m.hw), segs = near(m.x, m.z, 30);
    return [-HALF, 0, HALF].every(k => { const x = m.x - m.uz * (off + k), z = m.z + m.ux * (off + k); return ![...segs].some(s => distance(s, x, z) < s[4]); });
  };
  // place(d): the point d metres further back, or null. The nearest clear spot of six, 15 m apart, is taken
  // Boards without a junction name keep ALONE metres from each other in one direction (RAMP before a ramp), whatever they read:
  // the map repeats the destinations on every short piece of road
  const put = (place, max, row, gap, alone) => {
    let m = null;
    for (let d = 0; d <= 75 && !m; d += 15) { const at = place(d), hit = at && snap(near, at[0], at[1], at[2], at[3], max); if (hit && clear(hit)) m = hit; }
    const id = [row.name, row.ref, row.dest, row.km].join('|');
    if (!m || !keep(m.x, m.z) || !apart.far(m.x, m.z, m.ux, m.uz, id, gap) || (alone && !apart.far(m.x, m.z, m.ux, m.uz, '', alone))) return;
    apart.add(m.x, m.z, m.ux, m.uz, id);
    if (alone) apart.add(m.x, m.z, m.ux, m.uz, '');
    out.push({ x: m.x, z: m.z, ux: m.ux, uz: m.uz, hw: m.hw, ...row });
  };
  // the travel direction past a node of a two-way road is the side a ramp leaves on
  const travel = (road, i, ramps) => {
    if (road.oneway) return 1;
    const n = road.xz.length - 1, h = heading(road.xz, Math.min(i, n - 1), 1), r = ramps?.[0] && heading(ramps[0].xz, 0, 1);
    return r ? (r[0] * h[0] + r[1] * h[1] < 0 ? -1 : 1) : 0;
  };
  const approach = (key, ramps, visit) => {
    let seen = false;
    for (const [road, i] of inner.get(key) || []) {
      const sgn = travel(road, i, ramps);
      if (!sgn) continue;
      seen = true;
      const n = road.xz.length - 1, here = [...road.xz[i], ...heading(road.xz, sgn > 0 ? Math.min(i, n - 1) : Math.max(i, 1), sgn)];
      visit(d => walkBack(ends, road, i, sgn, d), here, road.kind);
    }
    // the through road is not in the data (it has no number): the ramp's own first metres give place and heading
    if (!seen && ramps?.[0]) visit(() => null, along(ramps[0].xz, 0), 'ramp');
  };
  for (const j of junctions) {
    const ramps = links.get(j.key), dest = [...new Set((ramps || []).flatMap(r => r.dest))].filter(d => !/(휴게소|쉼터)$/.test(d)).slice(0, 3).join(';');
    approach(j.key, ramps, (back, here, kind) => {
      const max = kind === 'motorway' ? 2 : 3;
      put(d => back(BACK + d) || (d ? null : here), max, { name: j.name, ref: j.ref, dest, km: 0 }, 150);
      if (kind === 'motorway' || kind === 'trunk') put(d => back(ADVANCE + d), max, { name: j.name, ref: j.ref, dest, km: 1 }, 150);
    });
  }
  for (const r of roads) {
    if (!r.dest.length) continue;
    const row = { name: '', ref: '', dest: r.dest.join(';'), km: 0 };
    if (!r.link) put(d => d < lengthOf(r.xz) / 2 ? along(r.xz, Math.min(30, lengthOf(r.xz) / 2) + d) : null, 3, row, 2000, ALONE);
    else if (!named.has(r.keys[0])) approach(r.keys[0], [r], (back, here) => put(d => back(BACK + d) || (d ? null : here), 3, row, 2000, RAMP));
  }
  return out;
}
