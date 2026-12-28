// Constrained Delaunay triangles of an outline: the ears of three.js, turned until no corner lies in the circle round a neighbour. Between long shores such triangles
// lie across, from one shore to the other, so that the middles of their inner sides run along the middle of a pier (see axis.mjs).
import { ShapeUtils, Vector2 } from 'three';

const STIR = .002; // metres

const key = (a, b) => (a < b ? a * 65536 + b : b * 65536 + a);
const cross = (P, a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);

function inCircle(P, a, b, c, d) {
  const [q, r, s] = [a, b, c].map(i => [P[i][0] - P[d][0], P[i][1] - P[d][1]]);
  const [e, f, g] = [q, r, s].map(v => v[0] ** 2 + v[1] ** 2);
  return q[0] * (r[1] * g - f * s[1]) - q[1] * (r[0] * g - f * s[0]) + e * (r[0] * s[1] - r[1] * s[0]);
}

/** ring: [[x, z] ...] -> { tris: [[a, b, c] ...] of its points, next: for each triangle its neighbours [[triangle, a, b] ...] over the side a to b } */
export function triangulate(ring) {
  const [ox, oz] = ring[0];
  // the ears would leave out points that lie exactly on a straight side
  const P = ring.map((p, i) => [p[0] - ox + STIR * Math.sin(i * 2.4), p[1] - oz + STIR * Math.cos(i * 3.7)]);
  const tris = ShapeUtils.triangulateShape(P.map(p => new Vector2(...p)), []).map(t => (cross(P, ...t) < 0 ? [t[0], t[2], t[1]] : [...t]));
  const sides = new Map();
  const put = (t, on) => tris[t].forEach((a, i) => {
    const k = key(a, tris[t][(i + 1) % 3]);
    const list = sides.get(k) || [];
    if (on) list.push(t);
    else list.splice(list.indexOf(t), 1);
    sides.set(k, list);
  });
  tris.forEach((_, t) => put(t, true));
  const shore = new Set(P.map((_, i) => key(i, (i + 1) % P.length)));
  const open = [...sides.keys()];
  for (let turns = 0; open.length && turns < 40 * P.length; turns++) {
    const k = open.pop();
    const pair = sides.get(k);
    if (shore.has(k) || pair?.length !== 2) continue;
    const [a, b] = [Math.floor(k / 65536), k % 65536];
    const [t, u] = pair;
    const [c, d] = [t, u].map(i => tris[i].find(q => q !== a && q !== b));
    const [from, to] = cross(P, a, b, c) > 0 ? [a, b] : [b, a];
    if (inCircle(P, from, to, c, d) <= 1e-7 || cross(P, c, d, to) <= 1e-9 || cross(P, c, d, from) >= -1e-9) continue;
    put(t, false);
    put(u, false);
    tris[t] = [c, from, d];
    tris[u] = [d, to, c];
    put(t, true);
    put(u, true);
    open.push(key(from, d), key(d, to), key(to, c), key(c, from));
  }
  const next = tris.map((t, i) => t.flatMap((a, j) => {
    const b = t[(j + 1) % 3];
    if (shore.has(key(a, b))) return [];
    return sides.get(key(a, b)).filter(o => o !== i).slice(0, 1).map(o => [o, a, b]);
  }));
  return { tris, next };
}
