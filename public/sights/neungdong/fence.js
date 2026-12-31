// Local coordinates, +v towards the visitor. Both the containment wall
// and the visitor rail are part of the same collision outline.
const iron = [0.158, 0.221, 0.222],
  timber = [0.475, 0.312, 0.189],
  ash = [0.63, 0.613, 0.56],
  slate = [0.385, 0.382, 0.344];
const { ceil, hypot } = Math;

export function outline({ a, b, kind }) {
  const arc = kind === 'elephant' || kind === 'seal' || kind === 'otter';
  const meadow = ['kangaroo', 'alpaca', 'pony'].includes(kind);
  // The elephant yard follows the bend of the outer wall (629126209).
  // Leave a straight run behind the sign on every viewing terrace.
  const points = arc
    ? [
        [-0.76, 1],
        [0.76, 1],
        [0.94, 0.72],
        [1, 0.32],
        [1, -0.48],
        [0.81, -0.94],
        [0.45, -1],
        [-0.66, -1],
        [-1, -0.54],
        [-1, 0.29],
        [-0.91, 0.78],
      ]
    : meadow
      ? [
          [-0.88, 1],
          [0.85, 1],
          [1, 0.34],
          [0.81, -1],
          [-0.64, -1],
          [-1, -0.65],
          [-1, 0.56],
        ]
      : [
          [-0.84, 1],
          [0.86, 1],
          [1, 0.62],
          [1, -1],
          [-1, -1],
          [-1, 0.52],
        ];
  return points.map(([u, v]) => [u * a, v * b]);
}

export function barriers(S, y, rim, paint) {
  const { kind } = y;
  const net = ['bear', 'fox', 'gibbon', 'meerkat', 'otter'].includes(kind);
  const elephant = kind === 'elephant';
  const wood = !net && !elephant && kind !== 'seal';
  const height =
    { bear: 4.24, fox: 3.27, gibbon: 5.38, otter: 1.54, meerkat: 1.29, elephant: 1.72, seal: 1.13, kangaroo: 1.68 }[kind] || 1.34;
  for (let i = 0; i < rim.length; i++) {
    const [x, z] = rim[i],
      [X, Z] = rim[(i + 1) % rim.length];
    const span = hypot(X - x, Z - z),
      n = ceil(span / (elephant ? 2.45 : 2.21));
    const pt = (t, h) => [x + (X - x) * t, h, z + (Z - z) * t];
    const rail = (h, r, c) => S.bar(pt(0, h), pt(1, h), r, r, 4, c);
    // Continuous concrete toe, cap, and raised steel sockets.
    const curb = wood ? 0.142 : net ? 0.25 : 0.305;
    S.quad(pt(0, -1.12), pt(1, -1.12), pt(1, curb), pt(0, curb), slate);
    rail(curb, 0.118, ash);
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const w = elephant ? 0.134 : wood ? 0.097 : 0.074;
      S.bar(pt(t, 0.02), pt(t, height + 0.084), w, w, 6, wood ? timber : iron, 1);
      S.bar(pt(t, curb), pt(t, curb + 0.244), 1.57 * w, 1.37 * w, 4, wood ? slate : iron, 1);
      if (elephant || net) S.bar(pt(t, height), pt(t, height + 0.116), 1.31 * w, 1.1 * w, 6, iron, 1);
    }
    rail(height, wood ? 0.076 : 0.051, wood ? timber : iron);
    if (net) {
      paint(5, () => {
        S.quad(pt(0, curb), pt(1, curb), pt(1, height), pt(0, height), iron);
        S.quad(pt(0, height), pt(1, height), pt(1, curb), pt(0, curb), iron);
      });
      if (height > 3) {
        rail(height * 0.67, 0.034, iron);
        const a = pt(0, height),
          b = pt(1, height),
          o = [0, height, 0];
        paint(8, () => {
          S.tri(a, b, o, iron);
          S.tri(b, a, o, iron);
        });
        S.bar(a, o, 0.034, 0.034, 4, iron);
      }
    } else
      for (let k = 1; k < 4; k++)
        rail(curb + ((height - curb) * k) / 4, wood ? 0.064 : elephant ? 0.03 : 0.018, wood ? timber : iron);
  }
  return height;
}

export function viewing(S, y, rim, ground, base) {
  const { b } = y;
  const start = rim[0][0],
    end = rim[1][0],
    n = ceil((end - start) / 2.14),
    z = b + 0.76;
  for (let i = 0; i <= n; i++) {
    const u = start + (i * (end - start)) / n,
      next = u + (end - start) / n;
    const point = (x, h) => [x, ground(x, z) - base + h, z];
    S.bar(point(u, -0.14), point(u, 0.99), 0.054, 0.054, 4, iron);
    S.bar(point(u, -0.12), point(u, 0.14), 0.117, 0.108, 4, slate, 1);
    if (i < n)
      for (const h of [0.27, 0.51, 0.74, 1.01]) {
        const r = h === 1.01 ? 0.075 : 0.015;
        S.bar(point(u, h), point(next, h), r, r, 4, r > 0.05 ? timber : iron);
      }
  }
  return [[start, z], [end, z], ...rim.slice(1), rim[0]];
}
