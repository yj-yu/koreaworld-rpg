// Small plane geometry shared by the toll and rest area bakes. Points are [x east, z south] in metres.
const { hypot, max, min, floor } = Math;

export const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
export const lengthOf = P => { let s = 0; for (let i = 1; i < P.length; i++) s += dist(P[i], P[i - 1]); return s; };

// Point and heading at a running length: [x, z, ux, uz]. The heading is taken over a few metres, the source has centimetre steps.
export function at(P, s, span = 2) {
  const p = place(P, s), a = place(P, max(0, s - span)), b = place(P, s + span), l = dist(a, b) || 1;
  return [p[0], p[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l];
}
function place(P, s) {
  for (let i = 1; i < P.length; i++) { const l = dist(P[i], P[i - 1]); if (s <= l && l) return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * s / l, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * s / l]; s -= l; }
  return P.at(-1);
}

// A frame on the ground: v along the heading (ux, uz), o to the right of it.
export const frame = (x, z, ux, uz) => ({ x, z, ux, uz,
  to: (px, pz) => [(px - x) * ux + (pz - z) * uz, -(px - x) * uz + (pz - z) * ux],
  from: (v, o) => [x + ux * v - uz * o, z + uz * v + ux * o] });

// Offsets at which a line crosses the cross section v of a frame.
export function* crossings(P, f, v) {
  let a = f.to(...P[0]);
  for (let i = 1; i < P.length; i++) { const b = f.to(...P[i]); if ((a[0] < v) !== (b[0] < v)) yield a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]); a = b; }
}

// Douglas and Peucker: the vertices that keep the line within tol metres.
export function thin(P, tol) {
  if (P.length < 3) return P;
  const [a, b] = [P[0], P.at(-1)], dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz;
  let far = 0, k = 0;
  for (let i = 1; i < P.length - 1; i++) { const t = l ? max(0, min(1, ((P[i][0] - a[0]) * dx + (P[i][1] - a[1]) * dz) / l)) : 0, d = hypot(P[i][0] - a[0] - dx * t, P[i][1] - a[1] - dz * t); if (d > far) { far = d; k = i; } }
  return far <= tol ? [a, b] : [...thin(P.slice(0, k + 1), tol).slice(0, -1), ...thin(P.slice(k), tol)];
}

// Groups of indices joined by a relation, tested only between items of neighbouring cells.
export function clusters(items, xz, reach, joined) {
  const up = items.map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, cells = new Map(), key = (i, j) => i + ',' + j;
  items.forEach((it, i) => {
    const [x, z] = xz(it), cx = floor(x / reach), cz = floor(z / reach);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of cells.get(key(cx + a, cz + b)) || []) if (find(i) !== find(j) && joined(it, items[j])) up[find(i)] = find(j);
    const k = key(cx, cz); if (cells.has(k)) cells.get(k).push(i); else cells.set(k, [i]);
  });
  const out = new Map();
  items.forEach((it, i) => { const r = find(i); if (out.has(r)) out.get(r).push(it); else out.set(r, [it]); });
  return [...out.values()];
}
