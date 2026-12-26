// Footways and cycle tracks (A4, subtype 3 and 4) of the NGII HD road map as plain rings in game metres.
import { cellMap } from '../regional-decks/road-net.mjs';

export const FOOT = 3, TRACK = 4;
const { hypot, abs, ceil, max, min } = Math;

// Rings of one A4 shape: [[x, z], ...], closed. The source stores centimetres as steps from the point before.
export function ringsOf(shape) {
  const out = [];
  for (const part of shape) for (const ring of part) {
    const P = []; let x = 0, z = 0;
    for (let i = 0; i < ring.length; i += 3) { x += ring[i]; z += ring[i + 1]; P.push([x / 100, z / 100]); }
    if (P.length < 3) continue;
    const a = P[0], b = P.at(-1); if (a[0] !== b[0] || a[1] !== b[1]) P.push(a);
    out.push(straighten(P));
  }
  return out;
}

// Drop vertices that lie within 3 cm of the line between the kept ones around them. The survey has one every 3 m.
export function straighten(P, tol = .03) {
  if (P.length < 5) return P;
  const keep = [P[0]]; let from = 0;
  for (let i = 2; i < P.length; i++) {
    const [ax, az] = P[from], dx = P[i][0] - ax, dz = P[i][1] - az, l = hypot(dx, dz) || 1;
    let bent = false;
    for (let k = from + 1; k < i && !bent; k++) bent = abs((P[k][0] - ax) * dz - (P[k][1] - az) * dx) / l > tol;
    if (bent) { keep.push(P[i - 1]); from = i - 1; }
  }
  keep.push(P.at(-1));
  return keep.length > 3 ? keep : P;
}

// Every wanted area once. Neighbouring extracts repeat some of them under another number, so the shape decides.
export function* walkAreas(reader, wanted = () => true) {
  const at = reader.index.layers.A4.fields.indexOf('subtype'), seen = new Set();
  for (const [id, meta] of Object.entries(reader.index.tiles)) {
    if (!meta.counts.A4 || !wanted(meta.bounds.map(v => v / 100))) continue;
    for (const line of reader.tile(id).split('\n')) {
      if (!line.startsWith('["A4"')) continue;
      const [, , bounds, , properties, shape] = JSON.parse(line), kind = Number(properties[at]);
      if (kind !== FOOT && kind !== TRACK) continue;
      const box = bounds.map(v => v / 100);
      if (!wanted(box)) continue;
      const same = kind + ':' + bounds + ':' + shape[0][0].length;
      if (seen.has(same)) continue;
      seen.add(same);
      const rings = ringsOf(shape);
      if (rings.length) yield { kind, box, rings };
    }
  }
}

export function inside({ box, rings }, x, z) {
  if (x < box[0] || x > box[2] || z < box[1] || z > box[3]) return false;
  let odd = false;
  for (const P of rings) for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i];
    if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) odd = !odd;
  }
  return odd;
}

// Edges by 16 m cell: near(x, z, r) gives [area, ax, az, bx, bz].
export function edgeIndex(areas) {
  const cells = cellMap(16);
  for (const a of areas) for (const P of a.rings) for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], n = max(1, ceil(hypot(bx - ax, bz - az) / 8)), e = [a, ax, az, bx, bz];
    let last;
    for (let k = 0; k <= n; k++) {
      const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, c = Math.floor(x / 16) + ',' + Math.floor(z / 16);
      if (c !== last) cells.add(x, z, e);
      last = c;
    }
  }
  return cells;
}

// Where a line from (x, z) toward (nx, nz) runs inside an area, over L metres: [kind, from, to], sorted by from.
export function spans(edges, x, z, nx, nz, L) {
  const seen = new Set(), hits = new Map(), out = [];
  for (let t = 0; t <= L + 4; t += 8) for (const e of edges.near(x + nx * min(t, L), z + nz * min(t, L), 5)) {
    if (seen.has(e)) continue;
    seen.add(e);
    const [area, ax, az, bx, bz] = e, ex = bx - ax, ez = bz - az, D = nx * ez - nz * ex;
    const list = hits.get(area) || hits.set(area, []).get(area);
    if (abs(D) < 1e-9) continue;
    const d = ((ax - x) * ez - (az - z) * ex) / D, u = ((ax - x) * nz - (az - z) * nx) / D;
    if (u >= 0 && u < 1 && d > 0 && d < L) list.push(d);
  }
  for (const [area, list] of hits) {
    list.sort((a, b) => a - b);
    if (inside(area, x, z)) list.unshift(0);
    for (let i = 0; i < list.length; i += 2) out.push([area.kind, list[i], list[i + 1] ?? L]);
  }
  return out.sort((a, b) => a[1] - b[1]);
}
