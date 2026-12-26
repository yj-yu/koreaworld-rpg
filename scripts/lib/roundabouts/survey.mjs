// What the NGII HD road map knows about roundabouts: lane nodes of type 10 (회전교차로), the lane links that run between two of
// them, and the painted lines and kerb edges around. Read tile by tile from survey-3d of the data-hdmap branch.
import { cellMap } from '../regional-decks/road-net.mjs';
import { ORDINARY } from '../regional-decks/survey-links.mjs';

export const flat = path => { const P = []; let x = 0, z = 0; for (let i = 0; i < path.length; i += 3) { x += path[i]; z += path[i + 1]; P.push([x / 100, z / 100]); } return P; };
export function* rows(reader, id, code) {
  const head = `["${code}"`;
  for (const line of reader.tile(id).split('\n')) if (line.startsWith(head)) { const [, , box, flags, p, shape] = JSON.parse(line); yield { box, flags, p, shape }; }
}
const NODE = '10', SNAP = .06;

// Lane links between two roundabout nodes, on the ground: [[x, z], ...] in the direction of travel. Object ids repeat between
// deliveries, so nodes are matched by place.
export function circleLinks(reader) {
  const { A1, A2 } = reader.index.layers, type = A1.fields.indexOf('nodetype'), road = A2.fields.indexOf('roadtype');
  const nodes = cellMap(1), tiles = new Set(), out = [];
  for (const [id, meta] of Object.entries(reader.index.tiles)) if (meta.counts.A1) {
    for (const { p, shape } of rows(reader, id, 'A1')) if (p[type] === NODE) { nodes.add(shape[0] / 100, shape[1] / 100, [shape[0] / 100, shape[1] / 100]); tiles.add(id); }
  }
  const [near] = [[...tiles].map(id => reader.index.tiles[id].bounds)];
  // On Route 29 a regular node divides the inner lane in two. Rejoin
  // only a unique pair through the same position on the same lane.
  // Both outer ends still have to be roundabout nodes. findCircles
  // then applies its normal curvature, direction and coverage tests.
  const into = new Map(), from = new Map(), number = A2.fields.indexOf('laneno');
  function half(map, point, path, lane) {
    const key = point.join();
    map.set(key, map.has(key) ? null : { path, lane });
  }
  const is = ([x, z]) => { for (const n of nodes.near(x, z, SNAP)) if (Math.hypot(n[0] - x, n[1] - z) <= SNAP) return true; return false; };
  for (const [id, meta] of Object.entries(reader.index.tiles)) {
    const b = meta.bounds; if (!meta.counts.A2 || !near.some(q => b[0] <= q[2] && b[2] >= q[0] && b[1] <= q[3] && b[3] >= q[1])) continue;
    for (const { p, shape } of rows(reader, id, 'A2')) if (Number(p[road]) === ORDINARY) for (const part of shape) {
      const P = flat(part);
      if (P.length < 2) continue;
      const u = is(P[0]), v = is(P.at(-1));
      if (u && v && P.length > 2) out.push(P);
      if (u !== v) half(u ? into : from, u ? P.at(-1) : P[0], P, Number(p[number]));
    }
  }
  for (const [point, a] of into) {
    const b = from.get(point);
    if (a && b && a.lane > 0 && b.lane === a.lane) out.push(a.path.concat(b.path.slice(1)));
  }
  return out;
}

// Painted lines near the given places, cut into their segments: centre line (501), edge line (505), no stopping line at the
// kerb (515) and safety zone (531).
const EDGES = new Set(['501', '505', '515', '531']);
export function edgeSegments(reader, places, reach) {
  const kind = reader.index.layers.B2.fields.indexOf('kind'), at = cellMap(reach), out = places.map(() => []);
  places.forEach((r, i) => at.add(r.x, r.z, [r, i]));
  for (const [id, meta] of Object.entries(reader.index.tiles)) {
    const [x0, z0, x1, z1] = meta.bounds.map(v => v / 100);
    if (!meta.counts.B2 || !places.some(r => r.x > x0 - reach && r.x < x1 + reach && r.z > z0 - reach && r.z < z1 + reach)) continue;
    for (const { p, shape } of rows(reader, id, 'B2')) if (EDGES.has(p[kind])) for (const part of shape) {
      const P = flat(part);
      for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; for (const [r, k] of at.near(x, z)) if (Math.hypot(x - r.x, z - r.z) < reach) out[k].push([...a, ...b]); }
    }
  }
  return out;
}
