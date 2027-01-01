// The middle line of a surveyed tunnel, from its outline on the digital topographic map.
// N3A_A0110020 draws each tunnel as a long thin ring: down one wall, across the far mouth, back along the other wall.
// Walking the ring both ways from the middle of a mouth, the two walkers stay one tunnel width apart. That start is
// searched along the ring, so bent tunnels work the same as straight ones and no corner has to be guessed.
const { hypot, min, max, floor, ceil } = Math;

export function ringWalk(ring) {
  const R = ring.filter((p, i) => !i || hypot(p[0] - ring[i - 1][0], p[1] - ring[i - 1][1]) > .05);
  const end = R.at(-1);
  if (hypot(R[0][0] - end[0], R[0][1] - end[1]) > .05) R.push([...R[0]]);
  const D = [0];
  for (let i = 1; i < R.length; i++) D.push(D[i - 1] + hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]));
  const L = D.at(-1);
  const at = s => {
    s = ((s % L) + L) % L;
    let lo = 1, hi = D.length - 1;
    while (lo < hi) { const m = lo + hi >> 1; if (D[m] < s) lo = m + 1; else hi = m; }
    const t = (s - D[lo - 1]) / (D[lo] - D[lo - 1] || 1), a = R[lo - 1], b = R[lo];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  return { at, L };
}

export function boreAxis(ring, step = 10) {
  if (ring.length < 4) return null;
  const { at, L } = ringWalk(ring);
  if (!(L > 20)) return null;
  const gap = (s, n) => {
    let sum = 0;
    for (let i = 1; i <= n; i++) { const t = L / 2 * i / (n + 1), a = at(s + t), b = at(s - t); sum += hypot(a[0] - b[0], a[1] - b[1]); }
    return sum / n;
  };
  let best = Infinity, from = 0;
  const rough = max(1, L / 400);
  for (let s = 0; s < L / 2; s += rough) { const g = gap(s, 12); if (g < best) { best = g; from = s; } }
  for (let d = rough / 2; d > .1; d /= 2) for (const s of [from - d, from + d]) { const g = gap(s, 24); if (g < best) { best = g; from = s; } }
  // The walkers cover half a mouth before they turn into the bore. Leave that out of the length.
  const width = best, turn = width / 2, len = L / 2 - width;
  if (!(len > 8) || width > len) return null;
  const n = max(2, ceil(len / step)), axis = [];
  for (let i = 0; i <= n; i++) {
    const t = min(L / 2 - turn, turn + len * i / n), a = at(from + t), b = at(from - t);
    axis.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  }
  return { axis, width, length: len };
}

// Position along a line and signed distance to its right side.
export function project(P, x, z) {
  let best = Infinity, s = 0, side = 0, arc = 0;
  for (let i = 1; i < P.length; i++) {
    const ax = P[i - 1][0], az = P[i - 1][1], dx = P[i][0] - ax, dz = P[i][1] - az, l = hypot(dx, dz) || 1;
    const u = ((x - ax) * dx + (z - az) * dz) / l, c = max(i === 1 ? -Infinity : 0, min(i === P.length - 1 ? Infinity : l, u));
    const o = ((z - az) * dx - (x - ax) * dz) / l, e = hypot(u - c, o);
    if (e < best) { best = e; s = arc + c; side = o; }
    arc += l;
  }
  return { s, off: side, d: best };
}

export const lineLength = P => P.reduce((s, p, i) => i ? s + hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0, 0);

export function pointAt(P, s) {
  let i = 1, arc = 0;
  for (; i < P.length; i++) { const l = hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (arc + l >= s || i === P.length - 1) { const t = l ? max(0, min(1, (s - arc) / l)) : 0; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; } arc += l; }
  return P.at(-1);
}

// Drop vertices closer than tol to the line between the ones kept (Douglas and Peucker).
export function thin(P, tol = .25) {
  const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1;
  const go = (a, b) => {
    let far = 0, k = -1;
    const dx = P[b][0] - P[a][0], dz = P[b][1] - P[a][1], l = hypot(dx, dz) || 1;
    for (let i = a + 1; i < b; i++) { const t = max(0, min(1, ((P[i][0] - P[a][0]) * dx + (P[i][1] - P[a][1]) * dz) / l / l)), d = hypot(P[i][0] - P[a][0] - dx * t, P[i][1] - P[a][1] - dz * t); if (d > far) { far = d; k = i; } }
    if (far > tol) { keep[k] = 1; go(a, k); go(k, b); }
  };
  go(0, P.length - 1);
  return P.filter((_, i) => keep[i]);
}
export const cellOf = (x, size) => floor(x / size);
