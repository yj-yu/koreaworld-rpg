// Where Seongbukcheon runs into the Cheonggyecheon, under the last bridge, after photographs a walker took there in December 2026 (not kept here):
// two orange steel arches with the deck between them, square stepping stones set left and right by turns in a trench of cobbles, concrete on both
// sides of it, a field of round stones down to the Cheonggyecheon, and boulders along the paths. All sizes are estimates. Kind 10 in the shader of
// cheonggye-stream.js, green says which: 0 orange steel, 64 concrete, 128 cobbles, 192 grey paint, or a lamp where red is full.
const { max, min, hypot, PI, cos, sin } = Math, KIND = 10, STEEL = 0, CONCRETE = 64, COBBLE = 128, GREY = 192;
// metres along the stream: upstream edge of the slab, rubble wall, trench, apron, kerb, start of the slope of round stones
export const FORD = { slab: 3612.9, wall: 3616, trench: 3616.4, row: 3617.5, apron: 3618.6, kerb: 3621.5, slope: 3621.8, y: .27 }, HALF = 8.05, RISE = 12;
// A flat face with its corners in order round it, turned so that it looks along n
function face(out, pts, n, mat, red = 200, uv = null) {
  const o = out.n, [a, b, c] = pts, u = [0, 1, 2].map(i => b[i] - a[i]), v = [0, 1, 2].map(i => c[i] - a[i]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], out1 = x[0] * n[0] + x[1] * n[1] + x[2] * n[2] > 0;
  pts.forEach((p, i) => out.put(...p, ...n, ...(uv ? uv[i] : [p[0] + p[2], p[1]]), red, KIND, mat));
  for (let i = 2; i < pts.length; i++) out.idx.push(o, ...(out1 ? [o + i - 1, o + i] : [o + i, o + i - 1]));
}
/** The two edges of the deck, west to east: [point at f 0..1 with its height, unit vector along, unit vector away from the deck]. Pure. */
export function edges(C) {
  const lines = C.D.street.deck.filter(d => d[0] >= 3600).map(d => { const p = []; for (let i = 1; i < d.length; i += 3) p.push([d[i], d[i + 1], d[i + 2]]); return p[0][0] > p.at(-1)[0] ? p.reverse() : p; }), z = p => (p[0][2] + p.at(-1)[2]) / 2;
  if (lines.length !== 2) return []; const mid = (z(lines[0]) + z(lines[1])) / 2;
  return lines.map(p => { const a = p[0], b = p.at(-1), l = hypot(b[0] - a[0], b[2] - a[2]), t = [(b[0] - a[0]) / l, (b[2] - a[2]) / l], s = Math.sign(z(p) - mid) * Math.sign(t[0]);
    const at = f => { let i = 1; while (i < p.length - 1 && p[i][0] < a[0] + (b[0] - a[0]) * f) i++; const u = p[i - 1], v = p[i], g = min(1, max(0, (a[0] + (b[0] - a[0]) * f - u[0]) / (v[0] - u[0]))); return [a[0] + (b[0] - a[0]) * f, u[1] + (v[1] - u[1]) * g, a[2] + (b[2] - a[2]) * f]; };
    return { at, l, t, n: [-t[1] * s, t[0] * s] }; });
}
/** Feet and crown of an arch beside a deck edge: point(u, side, y) with u -1..1 from foot to foot. Pure. */
export function arch(C, e, at) {
  const P = at(C, FORD.row), c = e.at(.5), q = (P.x - c[0]) * e.t[0] + (P.z - c[2]) * e.t[1], mid = [c[0] + e.t[0] * q, c[2] + e.t[1] * q], y0 = P.y + .1, y1 = e.at(.5 + q / e.l)[1] + .1, R = HALF + .75;
  return { y0, y1, R, point: (u, off, dy = 0) => [mid[0] + e.t[0] * R * u + e.n[0] * off, y0 + (y1 - y0) * (1 - u * u) + dy, mid[1] + e.t[1] * R * u + e.n[1] * off] };
}
export function mouth(C, out, { at, box, boulder, hash }, near = true) {
  const E = edges(C); if (!C.at || E.length !== 2) return out;
  for (const e of E) {
    // the arch: a box of steel, deeper at its feet
    const { point, y0, y1, R } = arch(C, e, at), n = [e.n[0], 0, e.n[1]], N = RISE;
    for (let i = 0; i < N; i++) {
      const u = [i, i + 1].map(k => k / N * 2 - 1), h = u.map(v => .62 + .3 * v * v), slope = -2 * (u[0] + u[1]) / 2 * (y1 - y0) / R, up = [-slope * e.t[0], 1, -slope * e.t[1]], X = (k, off, low) => point(u[k], off, low ? -h[k] : 0);
      face(out, [X(0, .75), X(1, .75), X(1, .75, 1), X(0, .75, 1)], n, STEEL, 215); face(out, [X(0, .15), X(1, .15), X(1, .15, 1), X(0, .15, 1)], n.map(v => -v), STEEL, 150);
      face(out, [X(0, .15), X(1, .15), X(1, .75), X(0, .75)], up, STEEL, 235); face(out, [X(0, .15, 1), X(1, .15, 1), X(1, .75, 1), X(0, .75, 1)], up.map(v => -v), STEEL, 120);
    }
    // the side of the deck
    for (let i = 0; i < 4; i++) { const p = [i / 4, (i + 1) / 4].map(e.at), o = (q, off, dy) => [q[0] + e.n[0] * off, q[1] + dy, q[2] + e.n[1] * off]; face(out, [o(p[0], .12, .04), o(p[1], .12, .04), o(p[1], .12, -1.45), o(p[0], .12, -1.45)], n, STEEL, 205); face(out, [o(p[0], .12, -1.45), o(p[1], .12, -1.45), o(p[1], -5.4, -1.5), o(p[0], -5.4, -1.5)], [0, -1, 0], STEEL, 120); }
  }
  // beams from one side of the deck to the other
  for (let i = 0; i < 7; i++) { const f = .07 + i * .143, a = E[0].at(f), b = E[1].at(f), t = E[0].t, y = min(a[1], b[1]), o = (p, w, dy) => [p[0] + t[0] * w, y + dy, p[2] + t[1] * w]; for (const s of [-1, 1]) face(out, [o(a, s * .16, -1.5), o(b, s * .16, -1.5), o(b, s * .16, -1.85), o(a, s * .16, -1.85)], [t[0] * s, 0, t[1] * s], STEEL, 150); face(out, [o(a, -.16, -1.85), o(a, .16, -1.85), o(b, .16, -1.85), o(b, -.16, -1.85)], [0, -1, 0], STEEL, 130); }
  // round posts, dark cloth between them and lamps at both ends of the deck
  for (const f of [0, 1]) {
    const [a, b] = E.map(e => { const p = e.at(f), k = (f ? -1 : 1) * .75; return [p[0] + e.t[0] * k - e.n[0] * 1.2, p[1], p[2] + e.t[1] * k - e.n[1] * 1.2]; }), t = E[0].t.map(v => f ? -v : v), y = at(C, FORD.row).y + .4, top = min(a[1], b[1]) - 1.5;
    for (const p of [a, b]) for (let i = 0; i < 8; i++) { const q = [i, i + 1].map(k => [cos(k * PI / 4) * .62, sin(k * PI / 4) * .62]), m = i + .5; face(out, [[p[0] + q[0][0], y, p[2] + q[0][1]], [p[0] + q[1][0], y, p[2] + q[1][1]], [p[0] + q[1][0], top, p[2] + q[1][1]], [p[0] + q[0][0], top, p[2] + q[0][1]]], [cos(m * PI / 4), 0, sin(m * PI / 4)], GREY, 105); }
    face(out, [[a[0], y, a[2]], [b[0], y, b[2]], [b[0], top, b[2]], [a[0], top, a[2]]], [t[0], 0, t[1]], GREY, 34);
    for (const g of [.2, .5, .8]) { const c = [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * g), l = hypot(b[0] - a[0], b[2] - a[2]), v = [(b[0] - a[0]) / l * .16, (b[2] - a[2]) / l * .16], o = (s, h) => [c[0] + t[0] * .3 + v[0] * s, top - h, c[2] + t[1] * .3 + v[1] * s]; face(out, [o(-1, .1), o(1, .1), o(1, .3), o(-1, .3)], [t[0], -.4, t[1]], GREY, 255); }
  }
  const p = (s, o, y) => { const P = at(C, s); return [P.x + P.nx * o, P.y + y, P.z + P.nz * o]; }, flat = (a, b, y, z, mat, red, w = HALF) => face(out, [p(a, -w, y), p(b, -w, z), p(b, w, z), p(a, w, y)], [0, 1, 0], mat, red, [[a, -w], [b, -w], [b, w], [a, w]]);
  const wall = (s, y, z, dir, mat, red) => { const P = at(C, s); face(out, [p(s, -HALF, y), p(s, HALF, y), p(s, HALF, z), p(s, -HALF, z)], [P.nz * dir, 0, -P.nx * dir], mat, red, [[0, 0], [HALF * 2, 0], [HALF * 2, z - y], [0, z - y]]); }, F = FORD;
  flat(F.slab, F.wall, F.y, F.y, CONCRETE, 205); wall(F.slab, -.25, F.y, -1, CONCRETE, 150);
  flat(F.wall, F.trench, .52, .52, COBBLE, 190); wall(F.wall, F.y, .52, -1, COBBLE, 150); wall(F.trench, .1, .52, 1, COBBLE, 130);
  flat(F.trench, F.apron, .15, .15, COBBLE, 85); wall(F.apron, .1, F.y, -1, CONCRETE, 130);
  flat(F.apron, F.kerb, F.y, F.y, CONCRETE, 190); wall(F.kerb, F.y, .44, -1, CONCRETE, 200); flat(F.kerb, F.slope, .44, .44, CONCRETE, 250);
  // round stones down to the water, as far as the line of the wall on each side
  const foot = C.D.mouth.map(m => m[0] + 3.6), ends = o => foot[1] + (foot[0] - foot[1]) * (o + HALF) / (2 * HALF), drop = [[0, .4], [.5, .3], [.82, .12], [1, -.2]];
  for (let k = 1; k < drop.length; k++) for (let j = 0; j < 4; j++) { const o = [j, j + 1].map(i => -HALF + i * HALF / 2), S = (i, g) => F.slope + (ends(o[i]) - F.slope) * drop[g][0], q = [[0, k - 1], [0, k], [1, k], [1, k - 1]]; face(out, q.map(([i, g]) => p(S(i, g), o[i], drop[g][1])), [-.08, 1, 0], COBBLE, 235, q.map(([i, g]) => [S(i, g), o[i]])); }
  // the stones people cross on
  const P = at(C, F.row), n = 18, w = (HALF * 2 - .3) / n; for (let i = 0; i < n; i++) { const o = -HALF + .15 + (i + .5) * w, a = (i & 1 ? .17 : -.17) + .04 * (hash(i, 7, 1) - .5); box(out, P, a - .52, a + .52, o - .29, o + .29, P.y + .05, P.y + .5 + .04 * hash(i, 7, 2), 8, .82, 31, .37 * i); }
  if (!near) return out;
  // boulders along both paths, rubble in the shallow water above the slab
  for (const g of [-1, 1]) for (let i = 0; i < 17; i++) { const s = 3607 + i * 1.32 + .4 * hash(i, g, 3); if (s > ends(g * HALF) + 1) break; const r = .56 + .28 * hash(i, g, 4), [x, y, z] = p(s, g * (HALF - .15 + .3 * hash(i, g, 5)), .24); boulder(out, x, y, z, r, r * .58, 900 + i * 7 + g, y + .1); }
  for (let i = 0; i < 18; i++) { const [x, y, z] = p(3604 + 8.4 * hash(i, 1, 6), (hash(i, 2, 6) - .5) * 15, -.12); boulder(out, x, y, z, .2 + .2 * hash(i, 3, 6), .4 + .16 * hash(i, 4, 6), 1300 + i * 5, y + .24); }
  return out;
}
