// The top of the wall as a path and as sloping floors. Pure: tests/visit-west-gochang.mjs. Data: public/data/sights/gochang-wall.json, corners in the frame
// of the landmark (metres, turned by its ry), heights over its ground.
const { cos, sin, hypot, min, max } = Math;
export const turned = (x, z, ry) => [x * cos(ry) + z * sin(ry), -x * sin(ry) + z * cos(ry)];
const middle = (p, i, j) => [(p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2];

/** floors for entry.plat of src/landmarks/index.js: { pts, slope: [y0, dy/dz, z shift, dy/dx, x shift] } */
export function floors({ pieces, decks }, ry) {
  const out = pieces.map(p => {
    const a = turned(...middle(p, 0, 6), ry), b = turned(...middle(p, 2, 4), ry), L = hypot(b[0] - a[0], b[1] - a[1]), k = (p[9] - p[8]) / L, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    return { pts: [0, 2, 4, 6].map(i => turned(p[i], p[i + 1], ry)), slope: [p[8], k * uz, -a[1], k * ux, -a[0]] };
  });
  for (const [x, z, w, d, yaw, h] of decks) out.push({ pts: [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => { const [c, e] = turned(a, b, yaw); return turned(x + c, z + e, ry); }), h });
  return out;
}

/** the middle line from the west side of the north gate round to its east side */
export function createPath({ pieces, decks }, ry, ox, oz, oy) {
  const P = [];
  for (const p of pieces) {
    const a = P.at(-1), b = [...middle(p, 0, 6), p[8]], gap = a ? hypot(b[0] - a[0], b[1] - a[1]) : 0;
    // at a gate the wall stops: the way goes over the deck of the pavilion, which stands a little inside
    if (gap > 5) for (const [x, z, w, , yaw, h] of decks) if (hypot(x - a[0], z - a[1]) < 12) { const [c, e] = turned(w - 1.8, 0, yaw), s = c * (a[0] - x) + e * (a[1] - z) > 0 ? 1 : -1; P.push([x + s * c, z + s * e, h], [x - s * c, z - s * e, h]); }
    if (!a || gap > 1) P.push(b); P.push([...middle(p, 2, 4), p[9]]);
  }
  const X = P.map(([x, z, h]) => { const [a, b] = turned(x, z, ry); return { x: ox + a, z: oz + b, y: oy + h }; }), S = [0]; for (let i = 1; i < X.length; i++) S.push(S[i - 1] + hypot(X[i].x - X[i - 1].x, X[i].z - X[i - 1].z));
  const length = S.at(-1);
  return {
    points: X, length,
    at(s) { s = max(0, min(length, s)); let i = 1; while (i < S.length - 1 && S[i] < s) i++; const k = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), a = X[i - 1], b = X[i]; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, y: a.y + (b.y - a.y) * k, ux: (b.x - a.x) / (S[i] - S[i - 1] || 1), uz: (b.z - a.z) / (S[i] - S[i - 1] || 1) }; },
    /** nearest place on the line: { s, d } */
    find(x, z) { let s = 0, d = Infinity; for (let i = 1; i < X.length; i++) { const a = X[i - 1], dx = X[i].x - a.x, dz = X[i].z - a.z, L = S[i] - S[i - 1] || 1, t = max(0, min(1, ((x - a.x) * dx + (z - a.z) * dz) / (L * L))), e = hypot(a.x + dx * t - x, a.z + dz * t - z); if (e < d) { d = e; s = S[i - 1] + L * t; } } return { s, d }; },
  };
}
