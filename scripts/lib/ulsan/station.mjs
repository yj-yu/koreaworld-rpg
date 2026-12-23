// KTX Ulsan station hall: bowed glass front under a white roof spread like a crane's wings.
// Roof bays, dark wedges, glazed eave, middle gore, walkways, bus shelters and both platform roofs are read from
// aerial views (Esri World Imagery, viewed only). Heights and wall details are estimated.
import { slab, ribbon, tube, addStrut, addBox, walls, surface, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { ringWall, prism, parapet, grow } from './shared.mjs';

const WHITE = 0xd8d8d4, SOFF = 0xc4c6c4, GL = 0x5b7c8f, GREY = 0x9aa1a4, STONE = 0xa9a59b, PANEL = 0xb9bbb8, ROOF = 0x92948f;
// Street side of the hall (OSM outline), x east, z south. The rails lie to the west.
const ARC = [[24.4, -68], [26, -63.5], [27.9, -52.1], [29.3, -37.8], [30.3, -22.1], [30.3, -8], [29.6, 6.5], [28.2, 18.1], [26.3, 29.5], [24.1, 40.4], [19.9, 55.9], [18.6, 61]];
const front = z => { const i = Math.max(1, ARC.findIndex(p => p[1] >= z)), a = ARC[i - 1], c = ARC[i]; return a[0] + (c[0] - a[0]) * (z - a[1]) / (c[1] - a[1]); };
const Z0 = -63.5, Z1 = 55.9, ZC = -4, back = z => z < -9.5 ? -1 : z > 15.7 ? -4 : -5.9;
const s = z => (z - ZC) / 64, wing = z => 12.4 + 6.6 * Math.abs(s(z)) ** 1.7;
// Roof height: wings rise to the tips and dip to the rails side.
const roofY = (x, z) => wing(z) + Math.max(0, (x - 8) / 28) ** 1.6 * 2.2;

export function station(L) {
  const { b, d } = L;
  const N = 24, zs = Array.from({ length: N + 1 }, (_, i) => Z0 + (Z1 - Z0) * i / N);
  const F = zs.map(z => [front(z), z]), B = zs.map(z => [back(z), z]);
  // Floor plinth and apron along the front.
  const plan = [...F, ...B.slice().reverse()]; ringWall(b, grow(plan, .3), -4, .15, STONE); slab(b, grow(plan, .3), .15, STONE);
  // Glass front between slim columns: ground floor, transom band, tall upper glass.
  for (let i = 0; i < N; i++) {
    const e = edge(F[i], F[i + 1], 1), top = Math.min(roofY(...F[i]), roofY(...F[i + 1])) - 1;
    const y = (k, o) => roofY(F[k][0], F[k][1]) - .8;
    b.pushQuad(GLASS, e.p(0, .15), e.p(0, y(i)), e.p(e.len, y(i + 1)), e.p(e.len, .15), GL);
    e.quad(b, 0, e.len, 4.6, 5.3, .28, WHITE); b.pushQuad(0, e.p(0, 5.3, 0), e.p(0, 5.3, .28), e.p(e.len, 5.3, .28), e.p(e.len, 5.3, 0), WHITE, [0, 1, 0]);
    e.quad(b, .3, e.len - .3, 4.1, 4.55, .06, 0xe6e0cc, GLOW);
    if (i % 3 === 1) e.quad(b, .2, e.len - .2, 9, 9.35, .06, 0xe6e0cc, GLOW);
    for (const t of [.33, .67]) e.quad(d, e.len * t - .05, e.len * t + .05, .15, top, .13, GREY);
    for (const h of [2.6, 7.4, 9.6]) e.quad(d, 0, e.len, h, h + .1, .1, GREY);
    // Doors in five bays.
    if ([4, 9, 12, 15, 20].includes(i)) { e.quad(b, .9, e.len - .9, .16, 2.7, .1, 0x2f3e48, GLASS); e.bar(b, .7, e.len - .7, 2.7, 3, 0, 1.6, WHITE); for (const t of [.35, .5, .65]) e.bar(d, e.len * t - .04, e.len * t + .04, .16, 2.7, .1, .17, WHITE); }
  }
  F.forEach(([x, z], i) => { if (i % 2 === 0) tube(b, [[x + .35, -4, z], [x + .35, roofY(x, z) - .7, z]], .3, WHITE, { sides: 8 }); });
  // Rail side and end walls.
  for (let i = 0; i < N; i++) { const e = edge(B[i], B[i + 1], -1); b.pushQuad(0, e.p(0, .15), e.p(0, roofY(...B[i]) - .8), e.p(e.len, roofY(...B[i + 1]) - .8), e.p(e.len, .15), PANEL); if (i % 2) { e.quad(b, .6, e.len - .6, 6.2, 8.6, .05, GL, GLASS); e.bar(d, .5, e.len - .5, 6.08, 6.2, 0, .12, WHITE); } }
  for (const [k, o] of [[0, -1], [N, 1]]) {
    const p = B[k], q = F[k], n = 5;
    for (let i = 0; i < n; i++) { const m = t => p.map((v, j) => v + (q[j] - v) * t), a = m(i / n), c = m((i + 1) / n), glass = i > 1; const ya = roofY(...a) - .8, yc = roofY(...c) - .8;
      b.pushQuad(glass ? GLASS : 0, [a[0], .15, a[1]], [a[0], ya, a[1]], [c[0], yc, c[1]], [c[0], .15, c[1]], glass ? GL : PANEL);
      for (const h of [4.6, 9.6]) addStrut(b, [a[0], h, a[1] + o * .06], [c[0], h, c[1] + o * .06], .13, WHITE);
      addStrut(d, [a[0], .15, a[1] + o * .06], [a[0], ya, a[1] + o * .06], .1, WHITE); }
  }
  // Wing roof read from aerial views: 8.3 m bays, each a white leaf that widens to the front and a grey
  // panel that narrows to it, with a dark wedge between them, then a glazed eave strip with a white rim.
  const zr = v => Z0 - 5 + (Z1 - Z0 + 14) * v, clampZ = z => Math.max(-68, Math.min(61, z)), eave = z => front(clampZ(z)) + 4.6, inner = z => eave(z) - 5.2, bx = z => back(z) - .6;
  const top = (x, z, o = .25) => [x, roofY(x, z) + o, z], at = (u, z, o) => top(bx(z) + (inner(z) - bx(z)) * u, z, o);
  const M = 17, G = [6.6, 9]; // the gore over the doors takes the place of bays 7 and 8
  const PALE = [0xb3b8b5, 0xaab1af, 0xb8bab4];
  for (let i = 0; i < M; i++) {
    const z0 = zr(i / M), z1 = zr((i + 1) / M), w = z1 - z0; if (z1 > -11.5 && z0 < 3) continue;
    const e = at(.5, z0 + w * .3, 1.15), f = at(.82, z0 + .15, .5), g = at(0, z1 - .5);
    b.pushQuad(0, at(0, z0), at(.5, z0), at(.5, z0 + w * .3), g, PALE[i % 3], [0, 1, 0]);
    b.pushTri(0, at(.5, z0, .1), at(.82, z0, .1), at(.5, z0 + w * .3, .1), 0x3b4144, [0, 1, 0]); b.pushTri(0, at(.5, z0 + w * .3, .1), e, f, 0x2f3538, [0, 0, -1]);
    b.pushTri(0, g, at(0, z1), e, 0xd2d3cf, [0, 1, 0]); b.pushTri(0, at(0, z1), at(.5, z1), e, 0xdcdcd8, [0, 1, 0]);
    b.pushQuad(0, e, at(.5, z1), at(.82, z1), f, 0xe0e0dc, [0, 1, 0]); b.pushQuad(0, f, at(.82, z1), at(1, z1), at(1, z0), 0xe2e2de, [0, 1, 0]);
    b.pushQuad(GLASS, at(1, z0), at(1, z1), top(eave(z1) - .5, z1), top(eave(z0) - .5, z0), 0x8b9a9b, [0, 1, 0]);
    addStrut(b, at(1, z0, .32), top(eave(z0) - .3, z0, .32), .12, WHITE); ribbon(d, [at(0, z0, .3), at(.5, z0, .3)], .2, 0xd6d6d0, { across: [0, 0, 1] });
    for (const t of [.33, .67]) ribbon(d, [at(1, z0 + w * t, .3), top(eave(z0 + w * t) - .4, z0 + w * t, .3)], .14, WHITE, { across: [0, 0, 1] });
  }
  // Thick white rim along the front eave and the two ends, and a pale soffit.
  { const Q = Array.from({ length: 15 }, (_, i) => zr(i / 14));
    for (let i = 0; i < 14; i++) { const [p, q] = [Q[i], Q[i + 1]], P = (z, o, h) => top(eave(z) + o, z, h); b.pushQuad(0, P(p, 0, -.55), P(q, 0, -.55), P(q, 0, .4), P(p, 0, .4), WHITE, [1, 0, 0]); b.pushQuad(0, P(p, 0, .4), P(q, 0, .4), P(q, -.55, .4), P(p, -.55, .4), 0xe0e0dc, [0, 1, 0]); }
    surface(b, (u, v) => { const z = zr(v), x = bx(z) + (eave(z) - bx(z)) * u; return [x, roofY(x, z) - .5, z]; }, 4, 14, SOFF);
    for (const [v, o] of [[0, -1], [1, 1]]) { const z = zr(v), n = 5, X = i => bx(z) + (eave(z) - bx(z)) * i / n; for (let i = 0; i < n; i++) { b.pushQuad(0, top(X(i), z, -.5), top(X(i + 1), z, -.5), top(X(i + 1), z, .42), top(X(i), z, .42), WHITE, [0, 0, o]); b.pushQuad(0, top(X(i), z, .42), top(X(i + 1), z, .42), top(X(i + 1), z - o * 1.6, .42), top(X(i), z - o * 1.6, .42), 0xdcdcd8, [0, 1, 0]); } }
    for (let i = 0; i < 14; i += 2) { const [p, q] = [Q[i], Q[i + 2]]; b.pushQuad(0, top(bx(p), p, -.5), top(bx(q), q, -.5), top(bx(q), q, .25), top(bx(p), p, .25), 0xb9bcb8, [-1, 0, 0]); } }
  for (let i = 1; i < N; i += 2) { const [x, z] = F[i], t = eave(z) - .8; for (const o of [-1.7, 1.7]) addStrut(b, [x + .4, 5.2, z], [t, roofY(t, z) - .4, z + o], .13, WHITE); }
  // Body of the crane: a glazed gore that opens to the front between two white folds, over the main doors.
  { const zb = -5.4, xb = back(zb) - .6, xf = eave(ZC) + 1.6, y0 = roofY(xb, zb) + .5, y1 = roofY(xf, ZC) + 1.9, n = 6;
    const P = (t, k, o = 0) => { const x = xb + (xf - xb) * t, w = 1 + 4.6 * t; return [x, y0 + (y1 - y0) * t ** 1.4 + (1 - Math.abs(k)) * .8 * t + o, zb + (ZC - zb) * t + k * w]; };
    for (let i = 0; i < n; i++) for (const k of [-1, 1]) { const [p, q] = [i / n, (i + 1) / n];
      b.pushQuad(GLASS, P(p, 0), P(q, 0), P(q, k), P(p, k), 0x86a09d, [0, 1, 0]); addStrut(d, P(q, 0, .05), P(q, k, .05), .08, WHITE);
      const side = t => { const a = P(t, k), z = ZC + k * 7.6, x = a[0]; return [x, roofY(x, z) + .25, k < 0 ? Math.min(z, -11.4) : Math.max(z, 3)]; };
      b.pushQuad(0, P(p, k), P(q, k), side(q), side(p), k > 0 ? 0xe0e0dc : 0xd3d4d0, [0, 1, k * .5]); }
    for (const k of [-1, 1]) { const c = P(1, k), e = [c[0], roofY(c[0], ZC + k * 7.6) - .4, k < 0 ? -11.4 : 3], g = [c[0], e[1], c[2]]; b.pushTri(0, c, e, g, WHITE, [1, 0, 0]); b.pushQuad(GLASS, P(1, 0), c, g, [c[0], e[1], ZC], GL, [1, 0, 0]); addStrut(b, c, g, .16, WHITE); }
    addStrut(b, P(0, 0, .1), P(1, 0, .1), .16, WHITE); addStrut(b, P(1, 0, .1), P(1, 1, .1), .2, WHITE); addStrut(b, P(1, 0, .1), P(1, -1, .1), .2, WHITE); }
  // Glazed walkway from the doors to the bus and taxi stands, and the long white shelters between the lanes.
  const TEAL = 0x7f9793, GY = -5.2, post = (x, z, y, k = b) => tube(k, [[x, GY, z], [x, y, z]], .11, WHITE, { sides: 4 });
  const glassRoof = (x0, x1, z0, z1, y, step) => { addBox(b, x0, x1, y, y + .14, z0, z1, TEAL, 0, { bottom: true }); for (const z of [z0, z1]) addBox(b, x0, x1, y - .28, y + .18, z - .1, z + .1, WHITE, 0, { bottom: true });
    const n = Math.round((x1 - x0) / step); for (let i = 0; i <= n; i++) { const x = x0 + .3 + (x1 - x0 - .6) * i / n; ribbon(d, [[x, y + .17, z0], [x, y + .17, z1]], .14, 0xd0d3cf, { across: [1, 0, 0] }); if (i % 2 === 0) for (const z of [z0 + .7, z1 - .7]) post(x, z, y); } };
  glassRoof(31, 73.4, -7.2, 2.6, 5.4, 4); glassRoof(43.6, 73.4, -63, -55.6, 5.4, 4); glassRoof(45.4, 60.6, 48.4, 59.6, 5, 4);
  for (const [x, za, zb, k] of [[43.7, -55.6, -7.2, -.02], [53, -55.6, -7.2, -.02], [61.6, -55.6, -7.2, -.02], [71.8, -55.6, -7.2, -.02], [41.6, 2.6, 74, -.035], [51.4, 2.6, 48.4, -.035], [60, 2.6, 48.4, -.035]]) {
    const X = z => x + (z - za) * k, n = Math.round((zb - za) / 9), y = 4.3;
    for (const o of [-1, 1]) { b.pushQuad(0, [X(za), y - .25, za], [X(zb), y - .25, zb], [X(zb) + o * 1.4, y, zb], [X(za) + o * 1.4, y, za], 0xdededa, [0, 1, 0]); b.pushQuad(0, [X(za), y - .4, za], [X(zb), y - .4, zb], [X(zb) + o * 1.4, y - .15, zb], [X(za) + o * 1.4, y - .15, za], SOFF, [0, -1, 0]); b.pushQuad(0, [X(za) + o * 1.4, y - .17, za], [X(zb) + o * 1.4, y - .17, zb], [X(zb) + o * 1.4, y + .02, zb], [X(za) + o * 1.4, y + .02, za], WHITE, [o, 0, 0]); }
    for (let i = 0; i <= n; i++) { const z = za + .6 + (zb - za - 1.2) * i / n; post(X(z), z, y - .3); for (const o of [-1, 1]) ribbon(d, [[X(z), y - 1, z], [X(z) + o * 1.1, y - .25, z]], .12, WHITE); }
  }
  // Platform roofs over the two side platforms west of the hall: 10 m bays of white leaves with a dark
  // notch at every frame, open over the through tracks, where slender frames cross.
  { const K = -.0525, T = 34, zN = -81.5, zS = [241, 262], X = (x, z) => x + K * z, OUT = [-61.1, -17.4], IN = [-50.4, -32.6], y0 = 12.1, y1 = 13.5;
    for (const s of [0, 1]) { const o = s ? 1 : -1, n = s ? T : T - 2, za = zN, P = (a, z, y) => [X(OUT[s] + (IN[s] - OUT[s]) * a, z), y, z], yy = a => y0 + (y1 - y0) * a ** 1.5, base = s ? .5 : 3.5, wz = (zS[s] - za) / n;
      for (let i = 0; i < n; i++) { const p = za + i * wz, q = p + wz, m = p + wz * .24, ya = yy(.42);
        b.pushQuad(0, P(0, p, y0), P(0, q, y0), P(.42, q, ya), P(.42, p, ya), i % 2 ? 0xdfdfdb : 0xdbdbd7, [0, 1, 0]);
        b.pushTri(0, P(.42, p, ya), P(.42, q, ya), P(1, q, y1 - .5), 0xe0e0dc, [0, 1, 0]); b.pushQuad(0, P(.42, p, ya), P(1, q, y1 - .5), P(1, m, y1 + .35), P(.44, p + .9, ya + .1), 0xe4e4e0, [0, 1, 0]);
        b.pushTri(0, P(.42, p, ya), P(.95, p + .1, ya - .3), P(1, m, y1 + .35), 0x4a5053, [0, 0, -1]);
        b.pushQuad(0, P(0, p, y0 - .3), P(0, q, y0 - .3), P(1, q, y1 - .8), P(1, p + 1.6, y1 - .5), SOFF, [0, -1, 0]);
        b.pushQuad(0, P(1, m, y1 - .3), P(1, q, y1 - .8), P(1, q, y1 - .5), P(1, m, y1 + .35), WHITE, [-o, 0, 0]);
        b.pushQuad(0, P(0, p, y0 - .7), P(0, q, y0 - .7), P(0, q, y0), P(0, p, y0), WHITE, [o, 0, 0]);
        // Outer screen: low wall, glass, mid rail.
        if (!s || i < 7 || i > 10) b.pushQuad(0, P(.03, p, base - 5), P(.03, q, base - 5), P(.03, q, base + 4.2), P(.03, p, base + 4.2), 0xb4b6b1, [o, 0, 0]);
        b.pushQuad(GLASS, P(.03, p, base + 4.2), P(.03, q, base + 4.2), P(.03, q, y0 - .7), P(.03, p, y0 - .7), 0x8fa3a8, [o, 0, 0]);
        for (const t of [.33, .67]) ribbon(d, [P(.02, p + wz * t, base + 4.2), P(.02, p + wz * t, y0 - .5)], .14, WHITE, { across: [0, 0, 1] });
        if (i % 2) { const x = X(OUT[s] + (IN[s] - OUT[s]) * .5, p + 5), y = y0 + .02; b.pushQuad(GLOW, [x - .12, y, p + 3.4], [x + .12, y, p + 3.4], [x + .12, y, p + 6.6], [x - .12, y, p + 6.6], 0xe6e0cc, [0, -1, 0]); }
      }
      for (let i = 0; i <= n; i++) { const z = za + i * wz + (i ? i === n ? -.2 : 0 : .2), c = P(.03, z, 0), t = P(.4, z, 0), r = P(.98, z, 0);
        for (const [v] of [[-.2], [.2]]) b.pushQuad(0, [c[0], base - 6, z + v], [c[0], y0, z + v], [c[0] + o * .35, y0, z], [c[0] + o * .35, base - 6, z], WHITE, [o, 0, v * 4]); addStrut(i % 2 ? d : b, [t[0], base - 1, z], [t[0], yy(.4) - .35, z], .18, WHITE); ribbon(d, [[t[0], y0 - 2.6, z], [r[0], y1 - .75, z]], .2, WHITE); }
      for (const [z, k] of [[za, -1], [zS[s], 1]]) b.pushQuad(0, P(0, z, y0 - .7), P(1, z, y1 - .8), P(1, z, y1 - .3), P(0, z, y0), WHITE, [0, 0, k]);
    }
    for (let i = 0; i <= T - 2; i++) { const z = zN + i * 10.08; for (const o of [0, .9]) b.pushQuad(0, [X(IN[0], z), y1 - .75, z + o], [X(IN[1], z), y1 - .75, z + o], [X(IN[1], z), y1 - .35, z + o], [X(IN[0], z), y1 - .35, z + o], 0xd2d4cf, [0, 0, o ? 1 : -1]); b.pushQuad(0, [X(IN[0], z), y1 - .35, z], [X(IN[1], z), y1 - .35, z], [X(IN[1], z), y1 - .35, z + .9], [X(IN[0], z), y1 - .35, z + .9], 0xdadbd6, [0, 1, 0]); }
  }
  // Blank station name panel on the leading edge.
  { const z = 20, x = eave(z) + .1; addBox(b, x - .1, x + .15, roofY(x, z) - 1.1, roofY(x, z) - .1, z - 7, z + 7, 0x5a6a78); }
  // Rear block toward the platforms and the south service wing.
  for (const [r, h] of [[[[-15.4, 3.4], [-5.9, 3.8], [-5.9, 15.6], [-15.6, 15]], 10.5], [[[6.4, 53.4], [5.9, 64.9], [-5.2, 64.1], [-4.4, 53]], 9]]) { ringWall(b, r, -4, h + .7, PANEL); parapet(b, r, h, .7, .3, WHITE, ROOF);
    walls(r, e => { const n = Math.round(e.len / 3.2), w = e.len / n; for (let k = 0; k < n; k++) for (const y of [1.4, 5.4]) { e.quad(b, k * w + .6, (k + 1) * w - .6, y, y + 1.8, .05, GL, GLASS); e.bar(d, k * w + .5, (k + 1) * w - .5, y - .12, y, 0, .14, WHITE); } });
  }
  // Low north wing along the rails, two floors.
  const W = [[10.7, -83.3], [11.1, -64], [-.2, -64], [2.3, -139.9], [2.5, -143.5], [18, -143.1], [20.4, -119.9], [21.5, -103.9], [21.3, -86.2]], H = 8.6;
  ringWall(b, grow(W, .15), -4, .3, STONE); parapet(b, W, H, .8, .35, WHITE, ROOF);
  walls(W, (e, i) => {
    e.quad(b, 0, e.len, .3, H, 0, PANEL); if (i === 1 || e.len < 6) return;
    const n = Math.round(e.len / 4), w = e.len / n;
    for (let k = 0; k < n; k++) for (const y of [1.1, 5.2]) { e.quad(b, k * w + .35, (k + 1) * w - .35, y, y + 2.1, .05, GL, GLASS); e.quad(d, (k + .5) * w - .04, (k + .5) * w + .04, y, y + 2.1, .1, WHITE); }
    for (const y of [1.1, 5.2]) e.bar(d, .2, e.len - .2, y - .12, y, 0, .15, WHITE);
    e.bar(b, 0, e.len, 4.1, 4.4, 0, .12, WHITE);
  });
  for (const z of [-132, -120, -100, -92]) { prism(b, [[8, z], [12, z], [12, z + 3], [8, z + 3]], H, H + 1.7, GREY); }
}
