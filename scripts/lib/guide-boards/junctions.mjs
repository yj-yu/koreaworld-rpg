// Major junctions of the network (network.mjs) and the roads by which a driver reaches them.
// A junction is a group of nodes within CLUSTER metres of road: a divided road crosses another in two or four nodes.
// Major: the driver's road and a road to the side are both main roads (isMain) that go on for STUB metres or more.
import { along } from '../road-signs/match.mjs';

export const CLUSTER = 45, STUB = 150, REACH = 40, ON = 500, WIDE = 14, BACK = 90;
export const isMain = (e, numbered) => !e.ramp && e.c > 0 && (e.c === 1 || e.w >= WIDE || !!numbered(e));

// signed angle from heading (ux, uz) to (vx, vz) in degrees, right positive (x east, z south)
export const turn = (ux, uz, vx, vz) => Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz) * 180 / Math.PI;
// 0 ahead, -1 left, 1 right, null back
export const sideOf = a => Math.abs(a) <= 38 ? 0 : Math.abs(a) >= 145 ? null : Math.sign(a);

const pairs = pts => { const P = []; for (let i = 0; i < pts.length; i += 2) P.push([pts[i], pts[i + 1]]); return P; };
const heading = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };

// Straight on from edge e at its far end (dir 1) or its near end (dir -1): the same class of road within 40 degrees, or null
function onward({ out, into }, e, dir) {
  const end = dir > 0 ? e.pts.slice(-4) : e.pts.slice(0, 4), [ux, uz] = heading(end, end.slice(2));
  let best = null;
  for (const q of dir > 0 ? out[e.v] : into[e.u]) {
    if ((dir > 0 ? q.v === e.u : q.u === e.v) || q.ramp || q.c !== e.c) continue;
    const p = dir > 0 ? q.pts.slice(0, 4) : q.pts.slice(-4), [vx, vz] = heading(p, p.slice(2)), a = Math.abs(turn(ux, uz, vx, vz));
    if (a < 40 && (!best || a < best[1])) best = [q, a];
  }
  return best?.[0] || null;
}

// The line of a road from a junction outwards: its points in the order of travel, `want` metres or as far as the road goes
export function trace(net, e, dir, want, stop = null) {
  const edges = [e];
  let L = e.L;
  while (L < want && edges.length < 40) {
    const q = onward(net, dir > 0 ? edges.at(-1) : edges[0], dir);
    if (!q || edges.includes(q) || stop?.(dir > 0 ? q.u : q.v)) break;
    if (dir > 0) edges.push(q); else edges.unshift(q);
    L += q.L;
  }
  return { edges, L, line: edges.flatMap((q, i) => pairs(q.pts).slice(i ? 1 : 0)) };
}

// [{ nodes: Set, x, z }]: nodes where three roads or more meet on one level
export function clusters(net) {
  const { at, out, into } = net, ways = i => new Set([...out[i].filter(e => !e.ramp && e.c > 0).map(e => e.v), ...into[i].filter(e => !e.ramp && e.c > 0).map(e => e.u)]).size;
  const is = at.map((_, i) => ways(i) >= 3), seen = new Uint8Array(at.length), list = [];
  for (let i = 0; i < at.length; i++) {
    if (!is[i] || seen[i]) continue;
    const nodes = new Set([i]), queue = [i];
    seen[i] = 1;
    while (queue.length) {
      const n = queue.pop();
      for (const e of [...out[n], ...into[n]]) {
        const m = e.u === n ? e.v : e.u;
        if (e.L > CLUSTER || !is[m] || seen[m] || Math.hypot(at[m][0] - at[i][0], at[m][1] - at[i][1]) > CLUSTER * 1.6) continue;
        seen[m] = 1; nodes.add(m); queue.push(m);
      }
    }
    const P = [...nodes].map(n => at[n]);
    list.push({ nodes, x: P.reduce((a, p) => a + p[0], 0) / P.length, z: P.reduce((a, p) => a + p[1], 0) / P.length });
  }
  return list;
}

// Roads into a junction that deserve a sign: { x, z, ux, uz, edge, entry node, junction, exits: Map edge -> { side, edge, main } }
// back(d): the point d metres before the junction with the heading there, or null when the road begins later
export function approaches(net, junction, numbered) {
  const { nodes } = junction, exits = [];
  for (const n of nodes) for (const e of net.out[n]) {
    if (nodes.has(e.v)) continue;
    const t = trace(net, e, 1, ON), [x, z] = along(t.line, Math.min(REACH, t.L));
    const [ux, uz] = heading(t.line[0], [x, z]);
    exits.push({ edge: e, ux, uz, L: t.L, end: t.edges.at(-1).v, main: isMain(e, numbered) && t.L >= STUB });
  }
  const found = [];
  for (const n of nodes) for (const e of net.into[n]) {
    if (nodes.has(e.u) || !isMain(e, numbered)) continue;
    const t = trace(net, e, -1, BACK + 80), [, , ux, uz] = along(t.line, Math.max(0, t.L - 25));
    if (t.L < BACK - 20) continue;
    const sides = new Map();
    for (const q of exits) { const side = q.edge.v === e.u ? null : sideOf(turn(ux, uz, q.ux, q.uz)); if (side !== null) sides.set(q.edge, { side, ...q }); }
    if (![...sides.values()].some(q => q.side && q.main) || new Set([...sides.values()].map(q => q.side)).size < 2) continue;
    found.push({ edge: e, entry: n, ux, uz, junction, exits: sides, back: d => d <= t.L ? along(t.line, t.L - d) : null });
  }
  return found;
}
