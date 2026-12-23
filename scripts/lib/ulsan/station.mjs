// KTX Ulsan station hall: bowed glass front under a white roof spread like a crane's wings.
import { slab, tube, addStrut, addBox, walls, surface, edge, GLASS, GLOW } from '../leveled-kit.mjs';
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
    e.bar(b, 0, e.len, 4.6, 5.3, 0, .28, WHITE);
    e.quad(b, .3, e.len - .3, 4.1, 4.55, .06, 0xe6e0cc, GLOW);
    if (i % 3 === 1) e.quad(b, .2, e.len - .2, 9, 9.35, .06, 0xe6e0cc, GLOW);
    for (const t of [.33, .67]) e.bar(d, e.len * t - .04, e.len * t + .04, .15, top, 0, .13, GREY);
    for (const h of [2.6, 7.4, 9.6]) e.bar(d, 0, e.len, h, h + .08, 0, .1, GREY);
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
  // Wing roof: skin, soffit and a thin leading edge. The wings narrow to their tips.
  const zr = v => Z0 - 9 + (Z1 - Z0 + 17) * v, over = z => 7.5 - 6 * Math.abs(s(z)) ** 3, fx = z => front(Math.max(-68, Math.min(61, z))) + over(z), bx = z => back(z) - 1 + 9 * Math.max(0, Math.abs(s(z)) - .8) / .3;
  const X = (u, z) => bx(z) + (fx(z) - bx(z)) * u, thick = (u, z) => .25 + .9 * Math.sin(Math.min(1, (1 - u) * 1.1) * Math.PI / 2);
  surface(b, (u, v) => { const z = zr(1 - v), x = X(u, z); return [x, roofY(x, z) + .25, z]; }, 10, 40, u => u > .93 ? 0xe0e0dc : WHITE);
  surface(b, (u, v) => { const z = zr(v), x = X(u, z); return [x, roofY(x, z) + .25 - thick(u, z), z]; }, 8, 40, SOFF);
  const rim = (f, k) => { for (let i = 0; i < 40; i++) { const [p, q] = [f(i / 40), f((i + 1) / 40)]; b.pushQuad(0, [p[0], p[1] - p[3], p[2]], [p[0], p[1], p[2]], [q[0], q[1], q[2]], [q[0], q[1] - q[3], q[2]], WHITE, k); } };
  const pt = (u, v) => { const z = zr(v), x = X(u, z); return [x, roofY(x, z) + .25, z, thick(u, z)]; };
  rim(v => pt(1, v), [1, 0, 0]); rim(v => pt(0, v), [-1, 0, 0]); rim(u => pt(u, 0), [0, 0, -1]); rim(u => pt(u, 1), [0, 0, 1]);
  // Feather ribs on the skin and raking props under the front eave.
  for (let i = 2; i < 40; i += 2) { const z = zr(i / 40); tube(i % 4 ? d : b, Array.from({ length: 11 }, (_, k) => { const x = X(k / 10, z); return [x, roofY(x, z) + .28, z]; }), .09, 0xb7bab8, { sides: 4 }); }
  for (let i = 1; i < N; i += 2) { const [x, z] = F[i], u = .93, t = X(u, z); for (const o of [-1.7, 1.7]) addStrut(b, [x + .4, 5.2, z], [t, roofY(t, z) - .1, z + o], .13, WHITE); }
  // Body and neck of the crane: a raised spine that runs out over the main doors.
  const neck = t => { const x = -5 + 47 * t, w = 8.5 - 6.3 * t ** 1.5, y = 15 + 3.4 * Math.sin(Math.min(1, t * 1.15) * Math.PI * .72); return [x, w, y]; };
  const sk = (o, h) => (u, v) => { const [x, w, y] = neck(v), k = u * 2 - 1; return [x, y + h * (1 - k * k) - .2, ZC + o * k * w]; };
  surface(b, sk(1, 1.7), 8, 18, 0xdcdcd8); surface(b, sk(-1, -.35), 6, 18, SOFF);
  { const n = 8, T = sk(1, 1.7), U = sk(-1, -.35); for (const v of [0, 1]) for (let i = 0; i < n; i++) b.pushQuad(0, U(1 - i / n, v), T(i / n, v), T((i + 1) / n, v), U(1 - (i + 1) / n, v), 0xdcdcd8, [v ? 1 : -1, 0, 0]); }
  for (const o of [-1, 1]) for (let i = 0; i < 12; i++) { // clerestory between spine and wings
    const p = neck(i / 18), q = neck((i + 1) / 18), g = ([x, w, y]) => [[x, Math.min(y - .25, roofY(x, ZC + o * w * .92) + .2), ZC + o * w * .92], [x, y - .1, ZC + o * w * .92]], [a, c] = g(p), [e, f] = g(q);
    b.pushQuad(GLASS, a, c, f, e, GL, [0, 0, o]); addStrut(d, a, c, .08, WHITE);
  }
  { const [x, , y] = neck(.86); for (const o of [-1, 1]) { addStrut(b, [x + .4, -4, ZC + o * 5.2], [x - .8, y - .35, ZC + o * 1.4], .32, WHITE); addBox(b, x - .5, x + 1.3, -4, .5, ZC + o * 5.2 - .9, ZC + o * 5.2 + .9, STONE); } }
  // Blank station name panel on the leading edge.
  { const z = 20, x = fx(z) + .12; addBox(b, x - .1, x + .15, roofY(x, z) - .95, roofY(x, z) - .05, z - 7, z + 7, 0x5a6a78); }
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
    for (let k = 0; k < n; k++) for (const y of [1.1, 5.2]) { e.quad(b, k * w + .35, (k + 1) * w - .35, y, y + 2.1, .05, GL, GLASS); e.bar(d, (k + .5) * w - .04, (k + .5) * w + .04, y, y + 2.1, .05, .11, WHITE); e.bar(d, k * w + .25, (k + 1) * w - .25, y - .12, y, 0, .15, WHITE); }
    e.bar(b, 0, e.len, 4.1, 4.4, 0, .12, WHITE);
  });
  for (const z of [-132, -120, -100, -92]) { prism(b, [[8, z], [12, z], [12, z + 3], [8, z + 3]], H, H + 1.7, GREY); }
}
