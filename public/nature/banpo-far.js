// The Seorae Island paths are visible well beyond the flower boxes.
// The pooled park silhouettes fill a crossing only while the detailed
// bridge is absent from the actual draw list. No solid, trees or signs.
// OSM ways 320797964, 320797973, 320797974. Photos and estimates in
// docs/places/seorae.md. Both views use the same six slopes and piers.
export const id = 'banpo-far', R = 720, OWN = true, SHADED = true;
export const WY = 3.55;
export const BRIDGES = [[1244.9, 6404.3, 1269.5, 6431.3, '서래1교'], [1001.7, 6593.4, 1016.2, 6628.3, '서래2교'], [794.9, 6602.3, 780.8, 6643, '서래3교']];
const { min, max, hypot, atan2 } = Math;

export function crossing({ b }, { H, cover }) {
  const [x, z, u, v] = b, mx = (x + u) / 2, mz = (z + v) / 2;
  const m = H(mx, mz), a = H(x, z), c = H(u, v);
  if (min(a, c) - m < .8 && cover(mx, mz) !== 3) return;
  const lo = max(a, WY + 1) + .05, hi = max(c, WY + 1) + .05;
  const L = hypot(u - x, v - z), yaw = atan2(z - v, u - x);
  const P = Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    return [t * L, lo + (hi - lo) * t + .55 * 4 * t * (1 - t)];
  });
  return { x, z, L, yaw, P, foot: m - .5 };
}

const spans = BRIDGES.map((b, i) => ({
  k: 'bridge' + (i + 1), b, x: (b[0] + b[2]) / 2, z: (b[1] + b[3]) / 2, r: 22,
  terrainOnly: true, coveredBy: 'banpo:bridge' + (i + 1),
}));
export const sites = (_, x, z, r) => spans.filter(s => hypot(s.x - x, s.z - z) < r + s.r);

const EDGE = [.46, .31, .24], KERB = [.27, .28, .29], PIER = [.59, .57, .53];
const LIGHT = [.49, .40, .30], DARK = [.45, .30, .26];
export function* build(s, env, { far }) {
  const span = crossing(s, env);
  if (!span) return;
  const { x, z, yaw, P, foot } = span, F = far.at(x, 0, z, yaw);
  const board = s.b[4] === BRIDGES[2][4] ? DARK : LIGHT;
  for (let i = 1; i < P.length; i++) {
    const [a, p] = P[i - 1], [b, q] = P[i];
    const top = [[a, p, 2], [b, q, 2], [b, q, -2], [a, p, -2]];
    const base = top.map(([u, y, w]) => [u, y - .38, w]);
    F.quad(...top, board);
    for (const j of [0, 2]) F.quad(base[j], base[j + 1], top[j + 1], top[j], EDGE);
    F.quad(base[3], base[2], base[1], base[0], KERB);
  }
  for (const i of [2, 4]) {
    const [u, h] = P[i];
    F.bar([u, foot, 0], [u, h - .62, 0], .72, .69, 6, PIER);
    F.box(u, h - .67, 0, 1.5, .37, 3.72, PIER, { bottom: true });
  }
}
