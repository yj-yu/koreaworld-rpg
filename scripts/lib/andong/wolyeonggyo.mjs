// Wolyeonggyo: level timber footbridge, octagonal pavilion mid-span.
// The bridge is level; its east tail stops where the terrain data puts a hillside.
import { createLeveled, addBox, addStrut, addPolyFrustum, surface, tube, slab, GLOW, lathe } from '../leveled-kit.mjs';
import { C, place, strip, tone } from './hanok.mjs';

// Plan from an aerial view: three straight runs that meet at two kinks, each kink
// with a side spur and a round lookout, and the pavilion at the middle.
export const SPEC = { ry: -.636, deck: 8.6, half: 1.8, kink: 89.7, west: { x: -72.7, z: -53.7, ry: -.2097, a: -104, e: 0 }, east: { x: 71.6, z: 52.9, ry: -.1775, a: 0, e: 40 } };
const Y = SPEC.deck, H = SPEC.half, W = 0x80604a, WD = 0x604736, WL = 0x927455;

/** Railing from P to Q: posts, rails and a fret panel in the old lattice manner. */
function rail({ b, d }, P, Q, far = false) {
  const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]), n = Math.max(1, Math.round(l / 2.42)), q = t => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t];
  const nx = -(Q[1] - P[1]) / l, nz = (Q[0] - P[0]) / l;
  const flat = (B, t0, t1, y0, y1, w, c) => { const [u, v] = [q(t0), q(t1)]; for (const o of w ? [-w, w] : [0]) B.pushQuad(0, [u[0] + nx * o, y0, u[1] + nz * o], [v[0] + nx * o, y0, v[1] + nz * o], [v[0] + nx * o, y1, v[1] + nz * o], [u[0] + nx * o, y1, u[1] + nz * o], c);
    if (w) B.pushQuad(0, [u[0] - nx * w, y1, u[1] - nz * w], [v[0] - nx * w, y1, v[1] - nz * w], [v[0] + nx * w, y1, v[1] + nz * w], [u[0] + nx * w, y1, u[1] + nz * w], c, [0, 1, 0]); };
  flat(b, 0, 1, Y + 1.08, Y + 1.2, .08, W); flat(b, 0, 1, Y + .16, Y + .27, .045, W); flat(b, 0, 1, Y + .78, Y + .85, 0, W);
  for (let i = 0; i < n; i++) {
    const [x, z] = q(i / n), B = i % 2 ? d : b, f = [[-.075, -.075], [.075, -.075], [.075, .075], [-.075, .075]];
    f.forEach((p, k) => { const r = f[(k + 1) % 4]; B.pushQuad(0, [x + p[0], Y, z + p[1]], [x + r[0], Y, z + r[1]], [x + r[0], Y + 1.27, z + r[1]], [x + p[0], Y + 1.27, z + p[1]], WD); });
    if (far) continue;
    const u = 1 / n, a = i * u, w = .035 / l, y0 = Y + .27, y1 = Y + .78, h = y1 - y0;
    for (const k of [.35, .65]) flat(d, a + u * k - w, a + u * k + w, y0, y1, 0, W);
    flat(d, a + u * .1, a + u * .9, y0 + h * .45, y0 + h * .57, 0, W);
  }
}

/** Pier: two round shafts, a wall between them, cap beam and footing. */
function pier({ b }, x, z = 0, big = false) {
  const wide = big ? 4.6 : 2.3, len = big ? 2.2 : 1, out = big ? 12 : 8;
  for (const s of [-1, 1]) lathe(b, x, z + s * (wide - .3), [[len * .95, -6], [len * .95, Y - 3.1]], 0xa9a69e, { sides: out });
  for (const s of [-1, 1]) b.pushQuad(0, [x + s * len * .8, -6, z - wide + .3], [x + s * len * .8, -6, z + wide - .3], [x + s * len * .8, Y - 3.1, z + wide - .3], [x + s * len * .8, Y - 3.1, z - wide + .3], 0xa19e96);
  addBox(b, x - len - .25, x + len + .25, Y - 3.1, Y - 2.6, z - wide - .9, z + wide + .9, 0xb3b0a8, 0, { bottom: true });
  lathe(b, x, z, [[len + 1.5, -6], [len + 1.3, .9], [len + .9, 1.1]], 0x8f8c84, { sides: 10 });
}

/** One straight run along x with deck, trusses, rails, lamps and piers. */
function run(L, a, e, piers, { r0 = 0, r1 = 0, far = false } = {}) {
  const { b, d } = L, n = Math.round((e - a) / 2.4);
  for (let i = 0; i < n; i++) { const x0 = a + (e - a) * i / n, x1 = a + (e - a) * (i + 1) / n;
    b.pushQuad(0, [x0, Y, -H], [x0, Y, H], [x1, Y, H], [x1, Y, -H], tone(WL, .92 + (i * 7 % 5) * .035));
    d.pushQuad(0, [x1 - .02, Y + .008, -H], [x1 - .02, Y + .008, H], [x1 + .02, Y + .008, H], [x1 + .02, Y + .008, -H], WD); }
  for (const s of [-1, 1]) { b.pushQuad(0, [a, Y - .5, s * (H + .1)], [e, Y - .5, s * (H + .1)], [e, Y + .08, s * (H + .1)], [a, Y + .08, s * (H + .1)], W, [0, 0, s]);
    b.pushQuad(0, [a, Y + .08, s * (H + .1)], [e, Y + .08, s * (H + .1)], [e, Y + .08, s * (H - .1)], [a, Y + .08, s * (H - .1)], W, [0, 1, 0]);
    b.pushQuad(GLOW, [a, Y - .56, s * (H + .12)], [e, Y - .56, s * (H + .12)], [e, Y - .5, s * (H + .12)], [a, Y - .5, s * (H + .12)], 0xf2c981, [0, 0, s]); }
  b.pushQuad(0, [a, Y - .5, -H - .1], [e, Y - .5, -H - .1], [e, Y - .5, H + .1], [a, Y - .5, H + .1], WD, [0, -1, 0]);
  const ends = [a, ...piers.filter(x => x > a + 2 && x < e - 2), e];
  // Arched timber trusses between the piers, both faces.
  for (let i = 0; i + 1 < ends.length; i++) {
    const u = ends[i] + .9, v = ends[i + 1] - .9; if (v - u < 5) continue;
    const N = v - u > 16 ? 8 : 6, at = k => { const t = k / N; return [u + (v - u) * t, Y - 2.75 + (1 - (2 * t - 1) ** 2) * 1.7]; };
    for (const s of [-1, 1]) {
      const z = s * (H - .05), pts = Array.from({ length: N + 1 }, (_, k) => at(k));
      const bar = (x0, y0, x1, y1, w, o, c, B) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * w, ny = (x1 - x0) / l * w; if (l > .15) B.pushQuad(0, [x0 - nx, y0 - ny, z + s * o], [x1 - nx, y1 - ny, z + s * o], [x1 + nx, y1 + ny, z + s * o], [x0 + nx, y0 + ny, z + s * o], c); };
      for (let k = 0; k < N; k++) { const [p, q] = [pts[k], pts[k + 1]];
        b.pushQuad(0, [p[0], p[1] - .2, z + s * .12], [q[0], q[1] - .2, z + s * .12], [q[0], q[1] + .2, z + s * .12], [p[0], p[1] + .2, z + s * .12], W);
        b.pushQuad(0, [p[0], p[1] - .2, z - s * .12], [q[0], q[1] - .2, z - s * .12], [q[0], q[1] - .2, z + s * .12], [p[0], p[1] - .2, z + s * .12], WD);
        d.pushQuad(0, [p[0], p[1] + .2, z - s * .12], [q[0], q[1] + .2, z - s * .12], [q[0], q[1] + .2, z + s * .12], [p[0], p[1] + .2, z + s * .12], W);
        bar(p[0], p[1] + .15, p[0], Y - .45, .11, .06, WD, b);
        if (Math.abs(k - N / 2 + .5) > 1.1) { bar(p[0], p[1] + .15, q[0], Y - .5, .07, .02, W, b); bar(p[0], Y - .5, q[0], q[1] + .15, .07, -.01, WD, d); }
      }
    }
    for (let k = 1; k < N; k += 2) { const p = at(k); addBox(d, p[0] - .08, p[0] + .08, p[1] - .1, p[1] + .1, -H, H, WD); }
  }
  for (const s of [-1, 1]) rail(L, [a + r0, s * 1.7], [e - r1, s * 1.7], far);
  // Lamps set on the railing posts.
  const step = 12.1; for (let x = a + step / 2; x < e - 3; x += step) for (const s of [-1, 1]) { const z = s * 1.7;
    addBox(b, x - .06, x + .06, Y + 1.2, Y + 1.62, z - .06, z + .06, WD, 0, { top: false }); addBox(b, x - .13, x + .13, Y + 1.62, Y + 1.95, z - .13, z + .13, 0xf3dca6, GLOW, { top: false }); addPolyFrustum(b, { cx: x, cz: z, y0: Y + 1.95, y1: Y + 2.14, r0: .27, r1: 0, sides: 4, hex: C.tileDark, capBot: true }); }
}

/** Kink of the bridge: joint platform, side spur along local z and round lookout. */
export const kinkRing = [[-2.4, -2.1], [2.4, -2.1], [3, 0], [2.4, 2.1], [-2.4, 2.1], [-3, 0]];
function kink(L, s) {
  const { b } = L, side = (p, q) => b.pushQuad(0, [p[0], Y - .5, p[1]], [q[0], Y - .5, q[1]], [q[0], Y + .06, q[1]], [p[0], Y + .06, p[1]], W);
  slab(b, kinkRing, Y + .012, WL); slab(b, kinkRing, Y - .52, WD, { down: true }); kinkRing.forEach((p, i) => side(p, kinkRing[(i + 1) % 6]));
  rail(L, [-2.2, -s * 2], [2.2, -s * 2]);
  const z0 = s * 2, z1 = s * 9.4;
  b.pushQuad(0, [-1.2, Y + .006, z0], [1.2, Y + .006, z0], [1.2, Y + .006, z1], [-1.2, Y + .006, z1], WL, [0, 1, 0]); b.pushQuad(0, [-1.2, Y - .5, z0], [1.2, Y - .5, z0], [1.2, Y - .5, z1], [-1.2, Y - .5, z1], WD, [0, -1, 0]);
  for (const x of [-1.2, 1.2]) { side([x, z0], [x, z1]); rail(L, [x * .93, z0 + s * .2], [x * .93, z1]); }
  const cz = s * 11.3, ring = Array.from({ length: 10 }, (_, i) => { const t = (i + .5) * Math.PI / 5 - s * Math.PI / 2; return [Math.cos(t) * 2.4, cz + Math.sin(t) * 2.4]; });
  slab(b, ring, Y + .01, tone(WL, 1.04)); slab(b, ring, Y - .5, WD, { down: true }); ring.forEach((p, i) => { const q = ring[(i + 1) % 10]; side(p, q); if (i !== 9) rail(L, p, q, true); });
  lathe(b, 0, cz, [[1.1, -6], [1.1, Y - 1.2], [1.9, Y - .5]], 0xa9a69e, { sides: 10 });
  pier(L, 0);
}

export function wolyeonggyo() {
  const L = createLeveled({ matte: { rough: .78, metal: 0 }, emissive: [1, .74, .38], seed: 4 });
  const { kink: K, west, east } = SPEC;
  place(L, west, L => { const p = [-73, -48.7, -24.3]; for (const x of p) pier(L, x); run(L, west.a, west.e, p, { r0: 1, r1: 3 }); });
  place(L, east, L => { pier(L, 24.3); run(L, east.a, east.e, [24.3], { r0: 3, r1: 8 }); });
  for (const [q, s] of [[west, -1], [east, 1]]) place(L, { x: q.x, z: q.z, ry: s < 0 ? -.31 : -.35 }, L => kink(L, s));
  place(L, SPEC, L => {
    const { b, d } = L, outline = [[-6.6, -2.6], [-3.4, -6.2], [3.4, -6.2], [6.6, -2.6], [6.6, 2.6], [3.4, 6.2], [-3.4, 6.2], [-6.6, 2.6]];
    const P = [-67.2, -44.8, -22.4, 22.4, 44.8, 67.2]; pier(L, 0, 0, true); for (const x of P) pier(L, x);
    run(L, -K, -6.6, P, { r0: 3 }); run(L, 6.6, K, P, { r1: 3 });
    // Mid-span platform.
    slab(b, outline, Y + .005, WL); slab(b, outline, Y - .55, WD, { down: true });
    outline.forEach((p, i) => { const q = outline[(i + 1) % 8]; b.pushQuad(0, [p[0], Y - .55, p[1]], [q[0], Y - .55, q[1]], [q[0], Y + .1, q[1]], [p[0], Y + .1, p[1]], W);
      if (i !== 3 && i !== 7) rail(L, p, q); });
    for (const s of [-1, 1]) { rail(L, [s * 6.55, -2.6], [s * 6.55, -1.7]); rail(L, [s * 6.55, 1.7], [s * 6.55, 2.6]); }
    for (const x of [-4.4, 4.4]) for (const s of [-1, 1]) addStrut(b, [x * .3, Y - 2.8, s * 4.6], [x, Y - .5, s * 5], .18, WD);
    // Octagonal pavilion.
    const V = (r, i, y) => { const a = (i + .5) * Math.PI / 4; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, RED = 0x7d4032, R = 4.1, fl = Y + .25, top = Y + 3.75;
    addPolyFrustum(b, { cx: 0, cz: 0, y0: Y, y1: fl, r0: 4.75, r1: 4.75, sides: 8, hex: 0x967655, angleOff: Math.PI / 8 });
    for (let i = 0; i < 8; i++) {
      const p = V(R, i, fl), q = V(R, i + 1, fl);
      addPolyFrustum(b, { cx: p[0], cz: p[2], y0: fl, y1: fl + .3, r0: .32, r1: .27, sides: 8, hex: C.granite });
      tube(b, [[p[0], fl + .3, p[2]], [p[0], top, p[2]]], .19, RED, { sides: 8 });
      addStrut(b, [p[0], top - .2, p[2]], [q[0], top - .2, q[2]], .2, 0x476a5d); addStrut(b, [p[0], top + .14, p[2]], [q[0], top + .14, q[2]], .16, 0x8b4a39);
      for (const t of [0, .33, .67]) { const x = p[0] + (q[0] - p[0]) * t, z = p[2] + (q[2] - p[2]) * t, k = 1.1; addStrut(d, [x * .97, top + .1, z * .97], [x * k, top + .42, z * k], .11, t ? 0x55786a : 0x9a5a44); }
      // Low seat rail inside, open on the two walkway sides.
      if (i !== 3 && i !== 7) { addStrut(b, [p[0], fl + .95, p[2]], [q[0], fl + .95, q[2]], .07, RED); addStrut(b, [p[0], fl + .3, p[2]], [q[0], fl + .3, q[2]], .06, RED);
        for (let k = 1; k < 6; k++) { const x = p[0] + (q[0] - p[0]) * k / 6, z = p[2] + (q[2] - p[2]) * k / 6; addBox(d, x - .04, x + .04, fl + .3, fl + .95, z - .04, z + .04, RED); } }
      addBox(b, p[0] * .93 - .1, p[0] * .93 + .1, top - .75, top - .45, p[2] * .93 - .1, p[2] * .93 + .1, 0xf3dca6, GLOW, { bottom: true });
      // One roof face: steep at the finial, flat and lifted at the corners.
      const E = 6.2, rise = 3.0, y0 = top + .22, f = t => .5 * t + .5 * t * t;
      const face = (u, t, o = 0) => { const U = u * 2 - 1, r = E * (1 - t) + .32 * t, A = V(r, i, 0), B = V(r, i + 1, 0); return [A[0] + (B[0] - A[0]) * u, y0 + rise * f(t) + .5 * Math.abs(U) ** 3 * (1 - t) ** 1.4 + o, A[2] + (B[2] - A[2]) * u]; };
      surface(b, (u, v) => face(1 - u, v), 6, 5, C.tile);
      for (let k = 0; k < 6; k++) { const [u0, u1] = [k / 6, (k + 1) / 6], [a, c] = [face(u0, 0), face(u1, 0)], dn = (v, o) => [v[0], v[1] - o, v[2]], inn = u => [p[0] + (q[0] - p[0]) * u, top + .62, p[2] + (q[2] - p[2]) * u];
        b.pushQuad(0, dn(a, -.03), dn(c, -.03), dn(c, .13), dn(a, .13), C.rib); b.pushQuad(0, dn(a, .13), dn(c, .13), dn(c, .32), dn(a, .32), 0x7a4a39); b.pushQuad(0, dn(a, .32), dn(c, .32), inn(u1), inn(u0), 0x5d7d6d);
        for (const m of [.25, .75]) { const u = u0 + (u1 - u0) * m, w = face(u, 0); addStrut(d, dn([w[0] * .99, w[1], w[2] * .99], .38), dn(inn(u), .04), .07, 0x8b4a39); } }
      for (let k = 0; k < 11; k++) { const u = (k + .5) / 11, side = Math.abs(u * 2 - 1), tEnd = Math.min(.93, 1 - side), A = V(1, i, 0), B = V(1, i + 1, 0), dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz);
        if (tEnd < .08) continue; const m = tEnd > .5 ? 4 : 2, half = t => (E * (1 - t) + .32 * t), x0 = (u - .5) * half(0) * l;
        const pt = (t, o, h) => { const g = half(t) * l, uu = Math.max(0, Math.min(1, .5 + x0 / g)), w = face(uu, t); return [w[0] + dx / l * o, w[1] + h, w[2] + dz / l * o]; };
        for (let j = 0; j < m; j++) { const [t0, t1] = [tEnd * j / m, tEnd * (j + 1) / m]; d.pushQuad(0, pt(t0, -.09, .01), pt(t1, -.09, .01), pt(t1, 0, .1), pt(t0, 0, .1), C.rib); d.pushQuad(0, pt(t0, 0, .1), pt(t1, 0, .1), pt(t1, .09, .01), pt(t0, .09, .01), C.rib); } }
      strip(b, [1, .75, .5, .25, .02].map(t => { const w = face(0, t); return [w[0], w[1] - .04, w[2]]; }), .28, .3, C.tileDark);
    }
    const tip = top + .22 + 3;
    lathe(b, 0, 0, [[.55, tip - .15], [.5, tip + .2], [.28, tip + .3], [.42, tip + .55], [.2, tip + .75], [.26, tip + .92], [.02, tip + 1.25]], 0x5a5e62, { sides: 10 });
    slab(b, Array.from({ length: 8 }, (_, i) => { const p = V(R, i, 0); return [p[0], p[2]]; }), top + .6, 0x8a6a50, { down: true });
    addBox(d, -.9, .9, top - .1, top + .5, R * .93 + .1, R * .93 + .18, 0x2e2a26);
  });
  return { L };
}
