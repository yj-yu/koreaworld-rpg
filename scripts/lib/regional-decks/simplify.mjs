// Fewest points of a deck that keep its line within flat metres and its height within rise metres.
const { hypot, abs, max, min } = Math;
export function simplify(places, Y, flat = .15, rise = .12) {
  const n = places.length, keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
  const go = (a, b) => {
    const [ax, az, , , sa] = places[a], [bx, bz, , , sb] = places[b], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1; let worst = 1, k = -1;
    for (let i = a + 1; i < b; i++) { const [x, z, , , s] = places[i], t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l)), e = max(hypot(x - ax - dx * t, z - az - dz * t) / flat, abs(Y[i] - Y[a] - (Y[b] - Y[a]) * (s - sa) / (sb - sa || 1)) / rise); if (e > worst) { worst = e; k = i; } }
    if (k > 0) { keep[k] = 1; go(a, k); go(k, b); }
  };
  go(0, n - 1);
  const at = places.map((_, i) => i).filter(i => keep[i]);
  return { P: at.map(i => [places[i][0], places[i][1]]), Y: at.map(i => Y[i]) };
}
// Lane medians jump by some centimetres where a lane begins or ends: a short running mean, ends kept.
export const smooth = (Y, rounds = 3) => { let a = Y.slice(); for (let k = 0; k < rounds; k++) a = a.map((y, i) => i && i < a.length - 1 ? (a[i - 1] + 2 * y + a[i + 1]) / 4 : y); return a; };

// Records of one structure share their end heights exactly. What is left between two readings of one joint is spread over
// the last metres of each record. Readings a metre apart are two levels, not one joint: false, the structure is left out.
const APART = 1, SPREAD = 60;
export function joinEnds(group) {
  const at = new Map(), key = p => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10);
  for (const d of group) for (const e of [0, 1]) { const k = key(d.P.at(e ? -1 : 0)); (at.get(k) || at.set(k, []).get(k)).push([d, e]); }
  const fix = [];
  for (const l of at.values()) {
    const Y = l.map(([d, e]) => d.Y.at(e ? -1 : 0)), y = Y.reduce((a, b) => a + b, 0) / Y.length;
    if (max(...Y) - min(...Y) > APART) return false;
    l.forEach(([d, e], i) => fix.push([d, e, y - Y[i]]));
  }
  for (const [d, e, by] of fix) { const L = d.P.at(-1)[4], r = min(SPREAD, L); d.P.forEach((p, i) => { d.Y[i] += by * max(0, 1 - (e ? L - p[4] : p[4]) / r); }); }
  return true;
}
