// Gimpo international terminal. Plan, roof tiers, the glazed ridge, roof plant and both gate piers follow the
// satellite photograph (Esri World Imagery, viewed December 2026). Heights and the facade pattern are estimates.
// d runs north-east along the frontage, k towards the public road. The walkable gate hall stands in the
// north-east pier, where the pier and its landside annex together are exactly one hall deep.
export const plan = { w: 622, door: 150, floor: [[-102, 52, 112, 52, 66], [128, 34, 172, 34, 26]] };
const concrete = 0xd3cec3, rib = 0xbfb9ad, coping = 0xe9e6de, brown = 0x6f5146, dark = 0x2f4350, pale = 0xe6e9ea, steel = 0x9ba6ac;

export function gimpoIntl(t, { box, pt, flat, trim, glass, light, label }) {
  const HALL = 11, D = plan.door;
  // One glazed body with a spandrel for each storey, ribs, a coping and a membrane roof.
  // `skip` names walls that stand against another body: n = towards the apron, s = the road, w and e = the ends.
  function body(d0, d1, k0, k1, y0, y1, { storey = 4.6, band = 2.1, bay = 6, skip = '', roof = brown, wall = concrete, solid = false } = {}) {
    const d = (d0 + d1) / 2, k = (k0 + k1) / 2, w = d1 - d0, l = k1 - k0;
    box(t, d, k, w, l, y0 - (y0 ? 0 : .2), y1 - y0 + (y0 ? 0 : .2), dark, glass, solid);
    const sides = [['s', w, k1, 1], ['n', w, k0, -1], ['e', l, d1, 1], ['w', l, d0, -1]].filter(s => !skip.includes(s[0]));
    for (const [side, len, at, out] of sides) {
      const along = side === 's' || side === 'n';
      const strip = (c, size, y, h, depth, col) => along ? box(t, d0 + c, at + out * depth / 2, size, depth, y, h, col) : box(t, at + out * depth / 2, k0 + c, depth, size, y, h, col);
      for (let y = y0; y < y1 - 1; y += storey) strip(len / 2, len + .5, y || .02, Math.min(band, y1 - y) * (y ? 1 : .3), .26, wall);
      strip(len / 2, len + .5, y1 - 1.1, 1.1, .3, wall);
      const n = Math.max(1, Math.round(len / bay));
      for (let i = 0; i <= n; i++) strip(i * len / n, .55, y0 || .02, y1 - y0, .48, rib);
      strip(len / 2, len + 1, y1, .75, .5, coping);
      strip(len / 2, len, y1, .75, -.35, coping);
    }
    flat(t, d, k, w, l, y1 + .03, roof);
  }
  // Main hall: a low tier, narrower on the road side, and the raised check-in hall on top of it.
  body(-97, 107, -43, 61, 0, 14, { solid: true });
  body(-78, 84, 61, 81, 0, 14, { skip: 'n', solid: true });
  body(-63, 79, -24, 49, 14, 20, { storey: 6, band: 1.6 });
  // Glazed ridge across the hall. It ends in a prow above the entrance.
  const R = 13, rise = 28.5, eave = 20.4, K0 = -21, K1 = 48.5, prow = 57;
  for (const [edge, c] of [[-23, 0x4c86a6], [37, 0x35627e]]) {
    const n = 14, end = i => K0 + (K1 - K0) * i / n, top = i => K0 + 3 + (prow - K0 - 3) * i / n;
    glass.quad(pt(t, edge, K0, eave), pt(t, edge, K1, eave), pt(t, R, prow, rise), pt(t, R, K0 + 3, rise), c);
    for (let i = 0; i <= n; i++) bar([edge, end(i), eave], [R, top(i), rise], .14);
    for (const f of [.33, .66]) bar([edge + (R - edge) * f, K0 + 3 * f, eave + (rise - eave) * f], [edge + (R - edge) * f, K1 + (prow - K1) * f, eave + (rise - eave) * f], .12);
    // End walls: the prow stands on the lower roof, the other end closes the ridge.
    glass.quad(pt(t, edge, K1, 14), pt(t, R, prow, 14), pt(t, R, prow, rise), pt(t, edge, K1, eave), 0x2f5b74);
    glass.quad(pt(t, edge, K0, 19.9), pt(t, R, K0 + 3, 19.9), pt(t, R, K0 + 3, rise), pt(t, edge, K0, eave), 0x2f5b74);
    for (let i = 1; i < 7; i++) {
      const f = i / 7, x = edge + (R - edge) * f, k = K1 + (prow - K1) * f;
      box(t, x, k + .12, .16, .16, 14, eave + (rise - eave) * f - 14, pale);
    }
    for (const y of [17, 20.2]) bar([edge, K1 + .15, y], [R, prow + .15, y], .14);
  }
  bar([R, K0 + 3, rise + .12], [R, prow + .2, rise + .12], .3);
  bar([R, prow + .2, 14], [R, prow + .2, rise], .3);
  // A thin square bar between two points, seen from outside only.
  function bar(p, q, s) {
    const steep = p[0] === q[0] && p[1] === q[1], o = steep ? [[s, 0, 0], [0, s, 0]] : Math.abs(p[0] - q[0]) > Math.abs(p[1] - q[1]) ? [[0, s, 0], [0, 0, s]] : [[s, 0, 0], [0, 0, s]];
    const at = (a, m, n) => pt(t, a[0] + o[0][0] * m + o[1][0] * n, a[1] + o[0][1] * m + o[1][1] * n, a[2] + o[0][2] * m + o[1][2] * n);
    trim.quad(at(p, -1, 1), at(q, -1, 1), at(q, 1, 1), at(p, 1, 1), pale);
    for (const m of [-1, 1]) trim.quad(at(p, m, 0), at(q, m, 0), at(q, m, 1), at(p, m, 1), pale);
  }
  // Sunken plant yards at both ends, with cooling units inside.
  for (const d of [-79, 93]) {
    for (const s of [-1, 1]) {
      box(t, d + s * 6.5, 19, .5, 16, 14, 2.4, coping);
      box(t, d, 19 + s * 8, 13.5, .5, 14, 2.4, coping);
    }
    flat(t, d, 19, 12.5, 15.5, 14.05, 0x3b3f41);
    for (let i = 0; i < 3; i++) for (const s of [-3, 3]) {
      box(t, d + s, 14.2 + i * 4.8, 4.4, 3.6, 14.1, 1.7, steel);
      box(t, d + s, 14.2 + i * 4.8, 2.6, 2.6, 15.8, .16, 0x40484c);
    }
  }
  // Small plant on the raised roof, vents on the low one, stair heads.
  for (const [d, k, w, l, h] of [[-42, -8, 5, 3, 1.6], [-46, 26, 4, 6, 1.4], [56, 4, 6, 3, 1.7], [62, 34, 3, 5, 1.5], [50, -14, 3, 3, 1.3]]) box(t, d, k, w, l, 20, h, steel);
  for (const [d, k, w, l, h] of [[70, -36, 9, 6, 3.4], [-70, -36, 7, 6, 3.2], [-88, 52, 6, 5, 3], [97, 50, 6, 5, 3], [-30, 68, 4, 2, 1.1], [42, 68, 4, 2, 1.1], [66, 72, 3, 3, 1.1], [-60, 72, 3, 3, 1.1]]) box(t, d, k, w, l, 14, h, h > 2 ? concrete : steel);
  // The two red roofs over the airside lounges.
  for (const [a, b] of [[-37, -8], [28, 48]]) {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const y = f => 14.3 + 2.2 * Math.sin(Math.PI * f / 2), x = f => a + (b - a) * f, f = i / n, g = (i + 1) / n;
      trim.quad(pt(t, x(f), -45, y(f)), pt(t, x(g), -45, y(g)), pt(t, x(g), -33, y(g)), pt(t, x(f), -33, y(f)), 0xa8494b);
      for (const k of [-45, -33]) trim.quad(pt(t, x(f), k, 14), pt(t, x(g), k, 14), pt(t, x(g), k, y(g)), pt(t, x(f), k, y(f)), 0x8d3e42);
    }
    box(t, b, -39, .3, 12, 14, 2.5, 0x8d3e42);
  }
  // Road front: door bays between deep columns, a canopy, the name above it.
  box(t, 3, 84.2, 124, 6.4, 5.1, .6, pale);
  for (let d = -57; d <= 63; d += 12) {
    // The way to the middle doors, where people walk in (hubs.js), stays clear.
    if (d !== 3) box(t, d, 86.4, .7, .7, 0, 5.1, coping, trim, true);
    box(t, d, 84.2, 9, .3, 5.02, .06, 0xfff0cc, light);
  }
  for (const d of [-45, -21, 3, 27, 51]) {
    box(t, d, 81.7, 8, 1.3, .02, 3.5, 0x6f97a8, glass);
    for (const x of [-4, -2, 0, 2, 4]) box(t, d + x, 82.42, .12, .14, .02, 3.5, pale);
    box(t, d, 82.42, 8.2, .16, 2.55, .14, pale);
    box(t, d, 81.7, 8.4, 1.6, 3.5, .3, pale);
  }
  box(t, 3, 81.55, 34, .3, 9.3, 3.2, 0x123553);
  label('국제선 International', [pt(t, -9.8, 81.74, 9.3), pt(t, 15.8, 81.74, 9.3), pt(t, 15.8, 81.74, 12.5), pt(t, -9.8, 81.74, 12.5)], true);
  // Gate piers. The north-east one is cut open for the gate hall.
  const pier = { storey: 5, band: 1.5, solid: true };
  body(-307, -97, -21, 2, 0, 9.6, { ...pier, skip: 'e', roof: 0x7d4038 });
  body(107, D - HALL, -19, -2, 0, 9.6, { ...pier, skip: 'we' });
  body(D + HALL, 311, -19, -2, 0, 9.6, { ...pier, skip: 'w' });
  body(124, D - HALL, -2, 18.5, 0, 9.2, { ...pier, skip: 'ne', roof: 0xd5dade });
  body(D + HALL, 195, -2, 18.5, 0, 9.2, { ...pier, skip: 'nw', roof: 0xd5dade });
  body(D - HALL, D + HALL, -18.5, 18.5, 7.95, 9.6, { storey: 5, band: 1.6, skip: 'we', roof: 0xd5dade });
  for (let d = -290; d < 300; d += 29) if ((d < -102 || d > 170)) {
    box(t, d, d < 0 ? -9 : -11, 3.4, 2.4, 9.6, 1.3, steel);
    box(t, d + 9, d < 0 ? -12 : -8, 1.2, 1.2, 9.6, .8, 0x55606a);
  }
  // Boarding bridges at the other stands: a fixed link, a rotunda on its column, the telescoping tunnel and its wheels.
  const link = (a, b, w, y, h, c) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / L * w / 2, z = (b[0] - a[0]) / L * w / 2;
    const p = [[a[0] + x, a[1] + z], [a[0] - x, a[1] - z], [b[0] - x, b[1] - z], [b[0] + x, b[1] + z]], q = (i, v) => pt(t, p[i][0], p[i][1], v);
    trim.quad(q(0, y + h), q(3, y + h), q(2, y + h), q(1, y + h), c); trim.quad(q(0, y), q(1, y), q(2, y), q(3, y), c);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; trim.quad(q(i, y), q(j, y), q(j, y + h), q(i, y + h), c); }
  };
  for (let i = -8; i <= 2; i++) if (i) {
    const d = D - 10 + i * 55 + 13, wall = d > -97 && d < 107 ? -43 : d < 0 ? -21 : -19;
    if (d < -300 || d > 305) continue;
    const r = [d, wall - 12], e = [d - 7.5, Math.min(wall - 30, -62)];
    link([d, wall], r, 3, 4, 2.8, 0xc9ced0);
    box(t, r[0], r[1], 4.2, 4.2, 3.8, 3.3, pale);
    box(t, r[0], r[1], 1.1, 1.1, 0, 3.8, steel, trim, true);
    link(r, [(r[0] + e[0]) / 2, (r[1] + e[1]) / 2], 3.1, 3.9, 2.9, 0xdadddd);
    link([(r[0] + e[0]) / 2, (r[1] + e[1]) / 2], e, 2.7, 4, 2.6, 0xc3cacd);
    box(t, e[0], e[1], 4, 3.4, 3.8, 3.1, 0x59666e);
    const m = [r[0] + (e[0] - r[0]) * .82, r[1] + (e[1] - r[1]) * .82];
    for (const s of [-1.3, 1.3]) box(t, m[0] + s, m[1], .4, .5, .9, 3.1, steel);
    box(t, m[0], m[1], 3.6, 1.1, .02, .95, 0x2c3033, trim, true);
  }
}
