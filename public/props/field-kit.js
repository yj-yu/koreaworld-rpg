// Shared by the layers that lay a cut grid over a mapped area (tea-fields.js, bamboo-groves.js)
// Part of polygon P (flat x, z) inside the box
export function clipBox(P, x0, z0, x1, z1) {
  for (const [a, v, sg] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) {
    const out = [], n = P.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, p = [P[2 * i], P[2 * i + 1]], q = [P[2 * j], P[2 * j + 1]], ip = (p[a] - v) * sg >= 0, iq = (q[a] - v) * sg >= 0;
      if (ip) out.push(...p);
      if (ip !== iq) { const t = (v - p[a]) / (q[a] - p[a]); out.push(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t); }
    }
    P = out;
    if (P.length < 6) return [];
  }
  return P;
}

// Triangles (index triples) of a small simple polygon of [x, z] points, by cutting off ears
export function ears(P) {
  const I = P.map((_, i) => i), out = [], cr = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
  let A = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; }
  if (A < 0) I.reverse();
  while (I.length > 2) {
    let cut = -1;
    // Points on a line, also the seams where the outline leaves and enters the box, go without a triangle
    const n = I.length, flat = I.findIndex((b, k) => Math.abs(cr(I[(k + n - 1) % n], b, I[(k + 1) % n])) < 1e-4);
    if (flat >= 0) { I.splice(flat, 1); continue; }
    for (let k = 0; k < I.length && cut < 0; k++) {
      const a = I[(k + I.length - 1) % I.length], b = I[k], c = I[(k + 1) % I.length];
      if (cr(a, b, c) > 1e-6 && !I.some(q => q !== a && q !== b && q !== c && cr(a, b, q) > 1e-6 && cr(b, c, q) > 1e-6 && cr(c, a, q) > 1e-6)) cut = k;
    }
    if (cut < 0) break;
    out.push([I[(cut + I.length - 1) % I.length], I[cut], I[(cut + 1) % I.length]]); I.splice(cut, 1);
  }
  return out;
}

// GLSL: th(p) hash, tn(p) smooth noise, both 0 to 1
export const NOISE = `float th(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float tn(vec2 p) { vec2 g = floor(p), f = p - g; f = f * f * (3. - 2. * f); return mix(mix(th(g), th(g + vec2(1., 0.)), f.x), mix(th(g + vec2(0., 1.)), th(g + 1.), f.x), f.y); }
`;
