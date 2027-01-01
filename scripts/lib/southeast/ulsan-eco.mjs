// Ecology hall in the wooded middle of Ulsan Grand Park. Place, turn and overall plan: OpenStreetMap (ODbL).
// Compared by eye with public aerial imagery (nothing stored): two wings in line, each with a flat pale roof on the
// path side and a long curved metal roof on the wood side, a round glazed drum with a white oval top light
// between them, white beams over the path in front of the lower wing.
// Estimated: every height, the slope of the curved roofs, walls, windows, entrance, deck. y = 0 is the ground at the middle.
import { createLeveled, surface, slab, walls, edge, ribbon, windowGrid, tube, lathe, GLASS, GLOW } from '../leveled-kit.mjs';

const { cos, sin, PI } = Math, TAU = PI * 2;
const WHITE = 0xd6d4cc, STONE = 0xa49d8e, STONE2 = 0x8f897c, WOOD = 0x93765a, FLAT = 0xb9b7ab, METAL = 0x66716f, METAL2 = 0x5c6765, STEEL = 0xc3c8c8, DARK = 0x565c5c;
const C = .8, S = .6, F = (u, y, w) => [u * C - w * S, y, u * S + w * C], P2 = (u, w) => { const [x, , z] = F(u, 0, w); return [x, z]; };
const FA = 1.2, FB = -2.6, RA = 8.4, RB = 4.6; // floors and flat roofs of the two wings
const flatA = [[-34.6, -9.2], [-5.6, -8.6], [1.6, -4], [1.8, 2.6], [10.6, 2.6], [11, 6.6], [3.6, 5.6], [-17, 6], [-37.6, 2.8]], flatB = [[11.6, 5.4], [38.4, 5.4], [36.6, 14.4], [12, 14.4]];
const D = [3.8, -6.6], DR = 8.6; // drum centre in u, w

export function ulsanEco() {
  const L = createLeveled({ flat: true, emissive: [1, .84, .58], matte: { rough: .7, metal: .03 }, seed: 31 }), { b, d } = L;
  const ring = r => r.map(p => P2(...p)), dir = n => [n[0] * C - n[2] * S, n[1], n[0] * S + n[2] * C];
  const quad = (k, a, q, c, e, hex, n, m = 0) => k.pushQuad(m, F(...a), F(...q), F(...c), F(...e), hex, n && dir(n));
  const box = (k, u0, u1, y0, y1, w0, w1, hex, m = 0) => { const r = ring([[u0, w0], [u1, w0], [u1, w1], [u0, w1]]); walls(r, e => e.quad(k, 0, e.len, y0, y1, 0, hex, m)); slab(k, r, y1, hex, { bucket: m }); };
  const inset = (r, k) => { const c = r.reduce((a, p) => [a[0] + p[0] / r.length, a[1] + p[1] / r.length], [0, 0]); return r.map(p => { const l = Math.hypot(p[0] - c[0], p[1] - c[1]); return [c[0] + (p[0] - c[0]) * (1 - k / l), c[1] + (p[1] - c[1]) * (1 - k / l)]; }); };
  const flat = (r, y, up) => { const q = ring(r), i = ring(inset(r, .8)); slab(b, q, y + up, WHITE, { holes: [i] }); slab(b, i, y, FLAT); walls(q, e => e.quad(b, 0, e.len, y - .6, y + up, .25, WHITE)); walls(i, e => e.quad(b, 0, e.len, y, y + up, 0, WHITE)); };

  // Upper wing below the flat roof.
  walls(ring(flatA), (e, i) => {
    if (i > 1 && i < 4) return;
    e.quad(b, 0, e.len, -7, FA, .12, STONE); for (let y = FA - .7; y > -4; y -= .9) e.quad(d, 0, e.len, y - .02, y + .02, .13, 0x7b7468);
    if (i < 2) { e.quad(b, 0, e.len, FA, RA, 0, WHITE); return; }
    if (i === 5) { for (let c = 0; c < 4; c++) for (let r = 0; r < 2; r++) e.quad(b, c * e.len / 4 + .06, (c + 1) * e.len / 4 - .06, FA + .1 + r * 3.4, FA + 3.4 + r * 3.4, .04, !r && c % 3 ? 0xf0d8a8 : 0x54717b, !r && c % 3 ? GLOW : GLASS); e.quad(b, 0, e.len, FA, RA, 0, 0xb5b9b6); return; }
    windowGrid(L, e, { y0: FA + .15, y1: RA - .5, rows: 2, cols: Math.max(2, Math.round(e.len / 2.9)), wall: i === 8 ? 0xb9ab95 : WHITE, glass: 0x4f6872, frame: STEEL, spandrel: .34, pierW: .4, mullions: 1, lit: (c, r) => (c * 5 + r * 3 + i) % 7 === 1 });
  });
  flat(flatA, RA, .55); quad(b, [-19.4, RA + .3, -8.4], [-18.7, RA + .3, -8.4], [-18.7, RA + .3, 5.2], [-19.4, RA + .3, 5.2], WHITE, [0, 1, 0]); for (const u of [-19.4, -18.7]) quad(b, [u, RA, -8.4], [u, RA + .3, -8.4], [u, RA + .3, 5.2], [u, RA, 5.2], WHITE, [u < -19 ? -1 : 1, 0, 0]);
  // Lower wing.
  walls(ring(flatB), (e, i) => { e.quad(b, 0, e.len, -11, FB, .12, STONE2); for (let y = FB - .7; y > -8; y -= .9) e.quad(d, 0, e.len, y - .02, y + .02, .13, 0x6f695e); if (i !== 2) { e.quad(b, 0, e.len, FB, RB, 0, i ? WHITE : FLAT); return; } windowGrid(L, e, { y0: FB + .15, y1: RB - .6, rows: 2, cols: 9, wall: WHITE, glass: 0x55707a, frame: STEEL, spandrel: .22, pierW: .24, mullions: 1, lit: (c, r) => (c * 3 + r) % 5 === 2 }); });
  flat(flatB, RB, .5);

  // Curved metal roofs on the wood side: high beside the flat roof, bending down to a low glazed wall.
  const vault = (u0, u1, w0, w1, top, low, floor, base, bays, skew, glazed) => {
    const N = 8, at = (t, o = 0) => { const a = t * PI / 2, w = w1 + (w0 - w1) * sin(a) ** 1.0, y = low + (top - low) * cos(a) ** .9; return [w - o * sin(a), y + o * cos(a)]; }, ue = (u, t) => u + (u > (u0 + u1) / 2 ? skew * (1 - t) : 0);
    for (let i = 0; i < bays; i++) for (let k = 0; k < N; k++) { const a = u0 + (u1 - u0) * i / bays, c = u0 + (u1 - u0) * (i + 1) / bays, t = k / N, v = (k + 1) / N, [p, y] = at(t), [q, z] = at(v), g = glazed && i % 2 && k > 0 && k < 6;
      quad(b, [ue(a, t), y, p], [ue(c, t), y, p], [ue(c, v), z, q], [ue(a, v), z, q], g ? 0x6b838c : (i + (glazed ? 0 : k)) % 2 ? METAL : METAL2, [0, 1, -.6], g ? GLASS : 0); }
    for (let i = 1; i < bays * 2; i++) { const u = u0 + (u1 - u0) * i / bays / 2; for (let k = 0; k < N; k += 2) { const [p, y] = at(k / N, .07), [q, z] = at((k + 2) / N, .07), t = k / N, v = t + 2 / N; quad(i % 2 ? d : b, [ue(u - .06, t), y, p], [ue(u + .06, t), y, p], [ue(u + .06, v), z, q], [ue(u - .06, v), z, q], 0x7e8987, [0, 1, -.6]); } }
    // White end arcs with glazed gables, eave and low wall.
    for (const [u, n] of [[u0, -1], [u1, 1]]) for (let k = 0; k < N; k++) { const t = k / N, v = (k + 1) / N, [p, y] = at(t, .45), [q, z] = at(v, .45), [p1, y1] = at(t, -.25), [q1, z1] = at(v, -.25), x = ue(u, t) + n * .3, m = ue(u, v) + n * .3;
      quad(b, [x, y1, p1], [x, y, p], [m, z, q], [m, z1, q1], WHITE, [n, 0, 0]); quad(b, [x, y, p], [x - n * .5, y, p], [m - n * .5, z, q], [m, z, q], WHITE, [0, 1, -.5]);
      quad(b, [ue(u, t), floor + .1, p], [ue(u, t), y1, p], [ue(u, v), z1, q], [ue(u, v), floor + .1, q], k % 4 ? 0x5d7a82 : WHITE, [n, 0, 0], k % 4 ? GLASS : 0); if (k) ribbon(d, [F(ue(u, t) + n * .05, floor, p), F(ue(u, t) + n * .05, y1, p)], .1, WHITE, { across: [-S, 0, C] }); }
    quad(b, [u0 - .3, low - .35, w0 - .1], [u1 + .3, low - .35, w0 - .1], [u1 + .3, low + .2, w0 - .1], [u0 - .3, low + .2, w0 - .1], WHITE, [0, 0, -1]); quad(b, [u0, top, w1], [u1 + skew, top, w1], [u1 + skew, top - 3.8, w1], [u0, top - 3.8, w1], WHITE, [0, 0, 1]); quad(b, [u0 - .3, top + .45, w1 + .35], [u1 + skew + .3, top + .45, w1 + .35], [u1 + skew + .3, top, w1 + .35], [u0 - .3, top, w1 + .35], WHITE, [0, 0, 1]); quad(b, [u0 - .3, top + .45, w1 + .35], [u1 + skew + .3, top + .45, w1 + .35], [u1 + skew + .3, top + .1, w1 - .6], [u0 - .3, top + .1, w1 - .6], WHITE, [0, 1, 0]);
    const n = Math.round((u1 - u0) / 3); for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, c = u0 + (u1 - u0) * (i + 1) / n; quad(b, [a, floor + .5, w0], [c, floor + .5, w0], [c, low, w0], [a, low, w0], i % 5 === 2 ? 0x8a9a96 : 0x4f6872, [0, 0, -1], i % 5 === 2 ? GLOW : GLASS); quad(b, [a - .12, floor, w0 - .12], [a + .12, floor, w0 - .12], [a + .12, low, w0 - .12], [a - .12, low, w0 - .12], WHITE, [0, 0, -1]); }
    walls(ring([[u0, w0], [u1, w0], [u1 + skew, w1], [u0, w1]]), e => { e.quad(b, 0, e.len, base, floor + .5, .1, STONE); }); 
  };
  vault(-35.6, -5.4, -19.6, -8.8, 12.2, 5, FA, -7, 12, 1.4, false); vault(12.4, 38.4, -3, 5.4, 8.4, 1.6, FB, -11, 13, 0, true);

  // Round glazed drum with a low cone roof and an oval top light.
  const [cx, cz] = P2(...D), pt = (a, r) => [cx + cos(a) * r, cz + sin(a) * r], M = 24, oc = [3.3, -.3], oval = k => { const a = k / M * TAU; return [oc[0] + cos(a) * 3, oc[1] + sin(a) * 5.2]; };
  lathe(b, cx, cz, [[DR + .15, -7], [DR + .15, FA]], STONE, { sides: M });
  for (let k = 0; k < M; k++) {
    const a = k / M * TAU, c = (k + 1) / M * TAU, [x0, z0] = pt(a, DR), [x1, z1] = pt(c, DR), n = [cos((a + c) / 2), 0, sin((a + c) / 2)], p = oval(k), q = oval(k + 1);
    for (const [y0, y1] of [[FA, FA + 3.6], [FA + 3.9, RA + 1.4]]) b.pushQuad(k % 7 === 3 ? GLOW : GLASS, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], k % 7 === 3 ? 0x8a9a96 : 0x4f6b74, n);
    const o = r => [pt(a, r), pt(c, r)], [e0, e1] = o(DR + .25), [g0, g1] = o(DR - .5), T = RA + 1.4; b.pushQuad(0, [e0[0], T, e0[1]], [e1[0], T, e1[1]], [e1[0], T + .7, e1[1]], [e0[0], T + .7, e0[1]], WHITE, n); b.pushQuad(0, [e0[0], T + .7, e0[1]], [e1[0], T + .7, e1[1]], [g1[0], T + .7, g1[1]], [g0[0], T + .7, g0[1]], WHITE, [0, 1, 0]); b.pushQuad(0, [e0[0], FA + 3.6, e0[1]], [e1[0], FA + 3.6, e1[1]], [e1[0], FA + 3.9, e1[1]], [e0[0], FA + 3.9, e0[1]], WHITE, n);
    b.pushQuad(GLASS, [g0[0], T + .3, g0[1]], [g1[0], T + .3, g1[1]], [q[0], T + 2.2, q[1]], [p[0], T + 2.2, p[1]], k % 2 ? 0x44585c : 0x4d6266, [n[0], 1.5, n[2]]);
    ribbon(b, [[x0 * 1 + cos(a) * .06, FA, z0 + sin(a) * .06], [x0 + cos(a) * .06, T, z0 + sin(a) * .06]], .16, WHITE, { across: [-sin(a), 0, cos(a)] }); ribbon(d, [[g0[0], T + .38, g0[1]], [p[0], T + 2.28, p[1]]], .1, 0x9aa5a3, { across: [-sin(a), 0, cos(a)] });
    b.pushQuad(0, [p[0], T + 2.2, p[1]], [q[0], T + 2.2, q[1]], [q[0], T + 2.8, q[1]], [p[0], T + 2.8, p[1]], WHITE, n);
  }
  slab(b, Array.from({ length: M }, (_, k) => oval(k)), RA + 4.2, 0xdad9d2);

  // Entrance on the path side between the wings: canopy, posts, deck and steps.
  slab(b, ring([[-6, 5.6], [11.4, 5.6], [11.4, 13.6], [-6, 13.6]]), FA, 0xa7967f); walls(ring([[-6, 5.6], [11.4, 5.6], [11.4, 13.6], [-6, 13.6]]), e => e.quad(b, 0, e.len, -9, FA, 0, STONE)); for (let k = 1; k < 13; k++) quad(d, [-6, FA + .01, 5.8 + k * .58], [11.4, FA + .01, 5.8 + k * .58], [11.4, FA + .01, 5.84 + k * .58], [-6, FA + .01, 5.84 + k * .58], 0x7e6e5b, [0, 1, 0]);
  box(b, 1, 10.8, FA + 3.7, FA + 4.05, 6.2, 12, WHITE); slab(b, ring([[1, 6.2], [10.8, 6.2], [10.8, 12], [1, 12]]), FA + 3.7, WOOD, { down: true }); for (const u of [1.6, 5.9, 10.2]) box(b, u - .13, u + .13, FA, FA + 3.7, 11.2, 11.46, STEEL);
  for (const u of [3, 6, 9]) quad(b, [u, FA + 3.68, 9], [u + .9, FA + 3.68, 9], [u + .9, FA + 3.68, 9.3], [u, FA + 3.68, 9.3], 0xf3dcab, [0, -1, 0], GLOW);
  for (let k = 0; k < 10; k++) box(b, -4, 4, -8, FA - .32 * (k + 1), 13.6, 14 + k * .42, k % 2 ? 0xb0a897 : 0xa69e8d);
  for (const r of [[[-6, 5.8], [-6, 13.4], [-4.1, 13.4]], [[4.1, 13.4], [11.2, 13.4]]]) { const p = r.map(([u, w]) => F(u, FA, w)); for (const h of [.5, 1.08]) ribbon(h > 1 ? b : d, p.map(q => [q[0], q[1] + h, q[2]]), h > 1 ? .1 : .05, WOOD); for (let i = 0; i + 1 < p.length; i++) { const n = Math.ceil(Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][2] - p[i][2]) / 1.6); for (let k = 0; k <= n; k++) { const q = p[i].map((v, m) => v + (p[i + 1][m] - v) * k / n); ribbon(b, [q, [q[0], q[1] + 1.08, q[2]]], .07, DARK, { across: i ? [C, 0, S] : [-S, 0, C] }); } } }
  // White beams on posts over the path in front of the lower wing.
  for (const w of [15, 18.4]) box(b, 12, 35.4, FB + 3.1, FB + 3.5, w - .15, w + .15, WHITE); for (let k = 0; k <= 7; k++) { const u = 12.2 + k * 3.28; box(b, u - .2, u + .2, FB + 3.5, FB + 3.85, 14.4, 19, WHITE); box(b, u - .13, u + .13, -11, FB + 3.1, 18.27, 18.53, WHITE); }
  for (const [u0, u1] of [[12.4, 18.6], [22, 28.4]]) box(b, u0, u1, FB + 3.86, FB + 3.98, 14.8, 18.6, WHITE);
  slab(b, ring([[11.4, 14.4], [36, 14.4], [36, 19], [11.4, 19]]), FB, 0xa39a88); walls(ring([[11.4, 14.4], [36, 14.4], [36, 19], [11.4, 19]]), e => e.quad(b, 0, e.len, -11, FB, 0, STONE2));
  for (const u of [-5.2, 10.4]) { const p = F(u, 0, 12.6); tube(b, [[p[0], FA, p[2]], [p[0], FA + 3.2, p[2]]], .06, DARK, { sides: 5 }); box(b, u - .2, u + .2, FA + 3.2, FA + 3.45, 12.4, 12.8, 0xf3dcab, GLOW); }
  for (const u of [-5.4, 7.6]) { box(b, u, u + 2.6, FA, FA + .5, 6.6, 7.6, 0x7f654c); box(b, u + .15, u + 2.45, FA + .5, FA + .95, 6.75, 7.45, 0x6b7449); }
  const f2 = r => ring(r).map(p => p.map(v => +v.toFixed(2)));
  return { L, ring, coll: [{ pts: f2([[-37.6, -19.6], [-5, -19.6], [-4, 6], [-37.6, 3.5]]), h: 9 }, { pts: Array.from({ length: 10 }, (_, k) => pt(k / 10 * TAU, DR).map(v => +v.toFixed(2))), h: 11 }, { pts: f2([[11.6, -3], [38.4, -3], [38.4, 14.4], [11.6, 14.4]]), h: 6 }, { pts: f2([[-6, 5.6], [11.4, 5.6], [11.4, 13.6], [-6, 13.6]]), h: FA }] };
}
