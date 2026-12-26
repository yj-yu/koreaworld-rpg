// Local axes: x along the hall toward the south east, z toward the front (south west). Turned by meta.ry.
import { addBox, ribbon, edge, slab } from '../leveled-kit.mjs';

const HX = 14.3, HZ = 6.5;           // hall footprint, from the map
const T = { x0: -11.6, x1: -.8, z0: -5.4, z1: 5.4 };
const WHITE = 0xdcd8cc, SOFFIT = 0xb4ab98, DARK = 0x2f3b42, METAL = 0x8b8f92, RAIL = 0xb9bdbf;

export function jinhaeTower({ b, d }) {
  const rnd = b.rng, tone = (h, a = .06) => { const k = 1 - a + rnd() * a * 2; return [16, 8, 0].reduce((s, n) => s | Math.min(255, Math.round((h >> n & 255) * k)) << n, 0); };
  // Granite plinth and ground floor of beige panels.
  addBox(b, -HX - .5, HX + .5, -2.5, .25, -HZ - .5, HZ + 1.6, 0x9d9a92);
  addBox(d, -10, -4.6, -.05, .1, HZ + 1.6, HZ + 2.1, 0xa8a59d);
  const ring = [[-HX, -HZ], [HX, -HZ], [HX, HZ], [-HX, HZ]], Y0 = .25, Y1 = 3.1, Y2 = 8.3, OUT = .8;
  ring.forEach((p, i) => {
    const e = edge(p, ring[(i + 1) % 4], 1), front = i === 2, n = Math.round(e.len / .95);
    // Glazed bays: [from, to, panes, door]; the front runs from the south east end.
    const bays = front ? [[4.4, 7.4, 4], [14.7, 19.3, 7], [19.9, 23.9, 4, 1], [24.5, 28.1, 4]].map(([a, c, k, q]) => [a - .3, c - .3, k, q])
      : i === 0 ? [[3, 5.4, 2], [11, 13.4, 2], [19, 21.4, 2]] : [[2.2, 4.4, 2], [8, 10.2, 2]];
    let s = 0;
    for (const [a, c, k, door] of bays) {
      e.quad(b, s, a, Y0, Y1, 0, 0xb3ada3); s = c;
      const lo = front ? Y0 + .12 : 1.5, hi = 2.8;
      if (lo > Y0 + .2) e.quad(b, a, c, Y0, lo, 0, 0xb3ada3);
      e.quad(b, a, c, hi, Y1, 0, door ? 0x6d5f57 : 0xa39d94);
      const w = (c - a) / k;
      for (let j = 0; j < k; j++) e.quad(b, a + j * w, a + (j + 1) * w, lo, hi, -.12, tone(j % 3 ? 0x35444c : 0x4a5a60, .12));
      for (let j = 0; j <= k; j++) e.quad(front ? b : d, a + j * w - .045, a + j * w + .045, lo, hi, -.05, 0xd4d5d2);
      e.quad(d, a, c, lo + .95, lo + 1.02, -.05, 0xd4d5d2); e.quad(d, a, c, lo - .02, lo + .07, -.04, 0xd4d5d2);
    }
    e.quad(b, s, e.len, Y0, Y1, 0, 0xb3ada3);
    for (let j = 1; j < n; j++) { const t = j / n * e.len; if (!bays.some(([a, c]) => t > a - .1 && t < c + .1)) e.quad(d, t - .02, t + .02, Y0, Y1, .012, 0x8f8a82); }
    // Metal cladding leaning outward up to the roof edge, one strip per sheet, with standing seams.
    const m = Math.round(e.len / .62), lean = (t, k) => { const q = t / e.len, off = OUT * k; return e.p(t + (q * 2 - 1) * off, Y1 + (Y2 - Y1) * k, off + .1); };
    for (let j = 0; j < m; j++) {
      const a = j / m * e.len, c = (j + 1) / m * e.len;
      b.pushQuad(0, lean(a, 0), lean(a, 1), lean(c, 1), lean(c, 0), tone(METAL, .05), [e.dz, -.22, -e.dx]);
      if (j) { const p = lean(a, 0), q = lean(a, 1), o = v => [v[0] + e.dz * .07, v[1], v[2] - e.dx * .07]; d.pushQuad(0, p, q, o(q), o(p), 0x5f6467); }
    }
    e.quad(b, 0, e.len, Y1 - .12, Y1, .1, 0x6a6c6c);
    const top = [lean(0, 1), lean(e.len, 1)];
    ribbon(b, top.map(p => [p[0], p[1] + .1, p[2]]), .24, 0xa9adaf);
    for (const [y, h] of [[.62, .04], [1.02, .07]]) ribbon(b, top.map(p => [p[0], p[1] + y, p[2]]), h, RAIL);
    const k = Math.round(e.len / 1.5);
    for (let j = 0; j < k; j++) { const p = lean(e.len * j / k, 1); ribbon(d, [[p[0], p[1] + .2, p[2]], [p[0], p[1] + 1.02, p[2]]], .06, RAIL, { across: [e.dx, 0, e.dz] }); }
  });
  { const x = HX + OUT + .1, z = HZ + OUT + .1; slab(b, [[-x, -z], [x, -z], [x, z], [-x, z]], Y2, 0x9a958d); }
  // Plaque over the door, without lettering.
  {
    const at = (x, y, o) => [x, y, HZ + .1 + OUT * (y - Y1) / (Y2 - Y1) + o], X = -7.3;
    const panel = (w, y0, y1, o, h) => {
      const p = [at(X - w, y0, o), at(X + w, y0, o), at(X + w, y1, o), at(X - w, y1, o)], q = [at(X - w, y0, 0), at(X + w, y0, 0), at(X + w, y1, 0), at(X - w, y1, 0)];
      b.pushQuad(0, ...p, h, [0, -.2, 1]);
      for (let i = 0; i < 4; i++) b.pushQuad(0, q[i], q[(i + 1) % 4], p[(i + 1) % 4], p[i], h, [[0, -1, 0], [1, 0, 0], [0, 1, 0], [-1, 0, 0]][i]);
    };
    panel(1.3, 4.5, 5.75, .16, 0xc3c3bd); panel(1, 4.75, 5.5, .19, 0x6f665c);
  }

  // Tower: seven storeys of deep white parapets round a set back core.
  const F = 2.85, { x0, x1, z0, z1 } = T, sq = g => [[x0 + g, z0 + g], [x1 - g, z0 + g], [x1 - g, z1 - g], [x0 + g, z1 - g]];
  for (let f = 0; f < 7; f++) {
    const y = Y2 + f * F, ph = f === 6 ? 1.5 : 1.18, out = sq(0), core = sq(1.55);
    if (f) slab(b, out, y - .05, tone(SOFFIT, .05), { holes: [sq(1.5)], down: true });
    out.forEach((p, i) => {
      const e = edge(p, out[(i + 1) % 4], 1);
      e.quad(b, 0, e.len, y - .05, y + .16, 0, 0xb9b3a5);           // weathered drip line
      e.quad(b, 0, e.len, y + .16, y + ph, 0, tone(WHITE, .03));
      // Coping and the thin rail that runs past the corners.
      b.pushQuad(0, e.p(0, y + ph, 0), e.p(.2, y + ph, -.2), e.p(e.len - .2, y + ph, -.2), e.p(e.len, y + ph, 0), 0xe2dfd5, [0, 1, 0]);
      ribbon(b, [e.p(-.35, y + ph + .2, .03), e.p(e.len + .35, y + ph + .2, .03)], .07, RAIL);
      for (let k = 0; k < 6; k++) ribbon(d, [e.p(1 + k * (e.len - 2) / 5, y + ph, .02), e.p(1 + k * (e.len - 2) / 5, y + ph + .2, .02)], .05, RAIL, { across: [e.dx, 0, e.dz] });
      // Short beams under each gallery and streaks below the drip line.
      if (f) for (const t of [.33, .67]) { const s = e.len * t; e.bar(d, s - .13, s + .13, y - .36, y - .05, -1.5, -.1, SOFFIT); }
      if (f) for (let k = 0; k < 3; k++) { const s = 1 + rnd() * (e.len - 2); e.quad(d, s, s + .12 + rnd() * .3, y + .16, y + .45 + rnd() * .5, .006, 0xc9c4b6); }
      const c = edge(core[i], core[(i + 1) % 4], 1), top = f === 6 ? y + 2.6 : y + F - .05, n = 4, w = c.len / n;
      for (let k = 0; k < n; k++) {
        const solid = (k + i) % 4 === 0;
        c.quad(b, k * w, (k + 1) * w, y + ph - .2, top, 0, solid ? 0xc9c4b6 : tone(DARK, .12));
        if (!solid) { c.quad(d, k * w - .06, k * w + .06, y + ph - .2, top, .03, 0xc9c8c2); c.quad(d, (k + .5) * w - .03, (k + .5) * w + .03, y + ph - .2, top, .03, 0xc9c8c2); }
      }
    });
  }
  // Roof deck of the tower, lift house and mast.
  const y = Y2 + 7 * F;
  slab(b, sq(1.2), y - .25, 0xa7ada6); sq(1.2).forEach((p, i, r) => edge(p, r[(i + 1) % 4], 1).quad(b, 0, x1 - x0 - 2.4, y - .55, y - .25, 0, WHITE));
  slab(b, sq(.2), Y2 + 6 * F + .3, 0x9b9a92, { holes: [sq(1.55)] });
  const cx = (x0 + x1) / 2 - .6, cz = -.6;
  addBox(b, cx - 2.6, cx + 2.6, y - .25, y + 2.1, cz - 2.4, cz + 2.4, 0xd2cec2);
  addBox(b, cx - 2.8, cx + 2.8, y + 2.1, y + 2.3, cz - 2.6, cz + 2.6, 0xbfbbb0);
  addBox(d, cx - .5, cx + .5, y - .25, y + 1.75, cz + 2.4, cz + 2.45, 0x7a7f80);
  for (const a of [[1, 0, 0], [0, 0, 1]]) ribbon(b, [[cx, y + 2.3, cz], [cx, y + 4.6, cz]], .14, 0xc8c9c6, { across: a });
}
