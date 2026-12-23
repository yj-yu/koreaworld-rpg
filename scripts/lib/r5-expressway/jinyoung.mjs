// Jinyeong rest area, Busan-bound side of the Namhae Expressway (35.2775, 128.7172), rebuilt in 2021.
// Mapped (OSM, ODbL): a large round hall about 90 m across with notches on its east and west side,
// a round house of 37 m and the wedge-shaped wing between them. Reported (busan.com 2021-04-22,
// idomin.com 759462): soft round building shaped after the six golden eggs of King Suro.
// Estimated: heights (8 to 16 m; the 18 to 29 m in the map look too tall), the eggs as six golden
// shells on the round roofs, facades and colours.
import { edge, walls, slab, lathe, addBox, ribbon, ringArea, GLOW } from '../leveled-kit.mjs';
import { newModel, glazed, column, planter, lamp, surf, stall, place, GLASSES } from './parts.mjs';

const WHITE = 0xd2d0c9, GOLD = 0xb39a62, GOLD2 = 0xa38b57, ROOF = 0xa7a9a5, SOFT = 0xc4c1b8, STONE = 0x99948a;
const C = [76, -31], T = [-100.6, 3.6];
const arc = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; });

/** Curved wall of a round house: glass band per floor between soft white rims. */
function drum(L, c, r, a0, a1, n, floors, { lit = 4, doors = [] } = {}) {
  const { b, d } = L, pts = arc(c, r, a0, a1, n), turn = Math.sign(a1 - a0);
  const band = (o0, o1, y0, y1, hex) => surf(b, (u, v) => { const a = a0 + (a1 - a0) * u, q = r + o0 + (o1 - o0) * v; return [c[0] + Math.cos(a) * q, y0 + (y1 - y0) * v, c[1] + Math.sin(a) * q]; }, n, 1, hex, Math.abs(o1 - o0) > .3 ? [0, y1 > y0 || o1 < o0 ? 1 : -1, 0] : [Math.cos((a0 + a1) / 2), .01, Math.sin((a0 + a1) / 2)]);
  band(0, 0, -5, .35, STONE);
  floors.forEach(([y0, y1], f) => {
    for (let i = 0; i < n; i++) {
      const e = edge(pts[i], pts[i + 1], turn > 0 ? 1 : -1), on = (i * 5 + f * 3) % lit === 0;
      e.quad(b, 0, e.len, y0, y1, 0, on ? 0x77868c : GLASSES[(i * 7 + f) % 4], on ? GLOW : 0);
      for (const s of [0, e.len / 2]) e.quad(d, s, s + .1, y0, y1, .06, 0xb9bdbf);
      if (!f && doors.includes(i)) { e.bar(d, .6, e.len - .6, 2.6, 2.8, 0, 1.6, GOLD); for (const s of [.6, e.len / 2, e.len - .7]) e.quad(d, s, s + .1, y0, 2.6, .1, 0x6d7478); }
    }
  });
  return band;
}

/** Golden egg shell on a round roof. */
function egg({ b }, x, y, z, rx, ry, rz, turn = 0, seg = 16) {
  const at = (u, v, k = 1) => { const a = u * Math.PI * 2, t = v * Math.PI / 2, q = Math.cos(t) * k, ex = Math.cos(a) * q * rx * (1 + .12 * Math.cos(a)), ez = Math.sin(a) * q * rz; return [x + ex * Math.cos(turn) - ez * Math.sin(turn), y + Math.sin(t) * ry * k, z + ex * Math.sin(turn) + ez * Math.cos(turn)]; };
  surf(b, (u, v) => at(u, v), seg, 5, (u, v) => (Math.floor(u * seg + .01) % 2 ? GOLD : GOLD2));
}

export function build() {
  const L = newModel(14), { b, d } = L, PI = Math.PI;
  // Core drum of the great hall, taller than the two crescents that wrap it.
  lathe(b, ...C, [[31, 7], [31, 11.6], [32.2, 12], [32.2, 12.7], [31.4, 12.7]], WHITE, { sides: 40 });
  for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2, e = edge(...[a, a + PI / 20].map(q => [C[0] + Math.cos(q) * 31, C[1] + Math.sin(q) * 31]), 1); e.quad(b, .15, e.len - .15, 9.2, 11.3, .06, i % 5 ? GLASSES[i % 4] : 0x77868c, i % 5 ? 0 : GLOW); }
  slab(b, arc(C, 31.4, 0, PI * 2, 40).slice(0, -1), 12.4, ROOF);
  egg(L, C[0], 12.3, C[1], 22, 5.2, 19, 0, 24);
  lathe(d, C[0], C[1], [[23.6, 12.42], [23.6, 12.75], [23, 12.75]], 0x8e918e, { sides: 32 });

  // Two crescents, 45 m out, round at the ends; entrances lie in the notches east and west.
  const crescents = [[.18, 2.3, 24], [PI * 1.13, 1.86 * PI, 22]];
  for (const [a0, a1, n] of crescents) {
    const R = 44.4, band = drum(L, C, R, a0, a1, n, [[.35, 3.7], [4.7, 7]], { doors: [Math.floor(n * .3), Math.floor(n * .7)] });
    band(.1, .55, 3.7, 3.9, WHITE); band(.55, .55, 3.9, 4.5, WHITE); band(.55, 0, 4.5, 4.7, WHITE);
    band(.2, 1.7, 7, 7.15, SOFT); band(1.7, 1.9, 7.15, 7.6, WHITE); band(1.9, 1.5, 7.6, 8.2, WHITE);
    surf(b, (u, v) => { const a = a0 + (a1 - a0) * u, q = 31 + (R + 1.5 - 31) * v; return [C[0] + Math.cos(a) * q, 8.2, C[1] + Math.sin(a) * q]; }, n, 1, ROOF);
    for (const [a, s] of [[a0, -Math.sign(a1 - a0)], [a1, Math.sign(a1 - a0)]]) { // end walls
      const m = [C[0] + Math.cos(a) * 30.5, C[1] + Math.sin(a) * 30.5], o = [C[0] + Math.cos(a) * R, C[1] + Math.sin(a) * R], q = [-Math.sin(a) * s, 0, Math.cos(a) * s];
      const P = (k, y, h = 0) => [m[0] + (o[0] - m[0]) * k + q[0] * h, y, m[1] + (o[1] - m[1]) * k + q[2] * h];
      const face = (k0, k1, y0, y1, h, hex, bk = 0) => b.pushQuad(bk, P(k0, y0, h), P(k0, y1, h), P(k1, y1, h), P(k1, y0, h), hex, q);
      face(0, 1.13, 7, 8.2, 0, WHITE); face(1, 1.04, 3.7, 4.7, 0, WHITE); face(0, 1, -5, 7, 0, WHITE); face(.12, .9, .4, 3.6, .05, 0x52697a); face(.12, .9, 4.7, 6.8, .05, 0x5a7282);
      for (let i = 0; i < 6; i++) { const k = .12 + i * .156; d.pushQuad(0, P(k - .005, .4, .1), P(k - .005, 6.8, .1), P(k + .005, 6.8, .1), P(k + .005, .4, .1), 0xc4c6c4, q); }
    }
    for (const k of [.28, .72]) { const a = a0 + (a1 - a0) * k; egg(L, C[0] + Math.cos(a) * 38.6, 8.15, C[1] + Math.sin(a) * 38.6, 7.2, 3.4, 5, a + PI / 2); }
  }
  // Notch fronts: the core shows as a tall glass drum with a round canopy over the doors.
  for (const [a0, a1] of [[2.3, PI * 1.13], [-.14 * PI, .18]]) {
    drum(L, C, 31, a0, a1, 9, [[.35, 4.1], [4.6, 7]], { doors: [3, 5], lit: 3 });
    const a = (a0 + a1) / 2, c = [C[0] + Math.cos(a) * 36, C[1] + Math.sin(a) * 36];
    if (Math.cos(a) > 0) {
      lathe(b, ...c, [[0, 4.35], [6.5, 4.35], [6.8, 4.55], [6.8, 4.9], [6.4, 5], [0, 5.15]], WHITE, { sides: 20 });
      for (let i = 0; i < 5; i++) { const t = a - 1 + i * .5; column(b, c[0] + Math.cos(t) * 5.6, c[1] + Math.sin(t) * 5.6, -4, 4.4, .16, 0xb9bdbf); }
      for (let i = 0; i < 6; i++) { const t = i * PI / 3, p = [c[0] + Math.cos(t) * 3.4, c[1] + Math.sin(t) * 3.4]; b.pushQuad(GLOW, [p[0] - .3, 4.33, p[1] - .3], [p[0] + .3, 4.33, p[1] - .3], [p[0] + .3, 4.33, p[1] + .3], [p[0] - .3, 4.33, p[1] + .3], 0xefe3c6, [0, -1, 0]); }
    }
  }

  // Small round house at the west end with the sixth egg.
  const small = drum(L, T, 18.4, 0, PI * 2, 36, [[.35, 3.7], [4.7, 7.6]], { doors: [22, 27], lit: 4 });
  small(.1, .5, 3.7, 3.9, WHITE); small(.5, .5, 3.9, 4.5, WHITE); small(.5, 0, 4.5, 4.7, WHITE);
  lathe(b, ...T, [[18.5, 7.6], [19.7, 7.75], [19.9, 8.3], [19.4, 9]], WHITE, { sides: 36 });
  slab(b, arc(T, 19.4, 0, PI * 2, 36).slice(0, -1), 8.95, ROOF);
  egg(L, T[0], 8.9, T[1], 13, 4.6, 11, .3, 20);

  // Wing between them: long glazed gallery toward the parking lot in the north.
  const wing = [[-82.5, 11], [-75.8, 10.4], [45.5, -21.5], [48, -8], [42.3, 9.2], [42, 31.6], [-90, 29.9], [-88, 20]];
  slab(b, wing, 6.5, ROOF);
  const side = ringArea(wing) > 0 ? 1 : -1;
  wing.forEach((p, i) => {
    const e = edge(p, wing[(i + 1) % wing.length], side), hidden = i === 2 || i === 3 || i === 7 || i === 0;
    if (hidden) return;
    e.quad(b, 0, e.len, -5, 7, 0, i === 1 ? WHITE : SOFT);
    e.bar(b, 0, e.len, 6.4, 7.2, 0, i === 1 ? 3.6 : .5, WHITE);
    if (i === 1) {
      const n = 26, w = (e.len - 2) / n;
      glazed(L, e, 1, e.len - 1, .15, 5.4, { cols: n, rows: 2, o: .06, doors: [4, 9, 14, 20], lit: (c, r) => (r ? c % 4 === 1 : c % 6 === 2) });
      e.quad(b, 0, e.len, 5.75, 6.3, .08, GOLD2);
      for (let k = 0; k <= n; k += 2) { const q = e.p(1 + k * w, 0, 3.2); column(b, q[0], q[2], -4, 6.4, .17, 0xc9cac5); }
      for (let k = 0; k < n; k++) { const q = [e.p(1 + (k + .4) * w, 6.38, 1.4), e.p(1 + (k + .6) * w, 6.38, 1.4), e.p(1 + (k + .6) * w, 6.38, 1.7), e.p(1 + (k + .4) * w, 6.38, 1.7)]; b.pushQuad(GLOW, ...q, 0xefe3c6, [0, -1, 0]); }
      const az = Math.atan2(e.p(0, 0, 1)[0] - e.p(0, 0)[0], e.p(0, 0, 1)[2] - e.p(0, 0)[2]);
      [0xa8553c, 0x7d8f6a, 0xc39a4a, 0x5f7f95, 0xa8553c, 0x7d8f6a].forEach((c, k) => { const s = newModel(1), q = e.p(1 + ([1.5, 6.5, 11.5, 17, 22, 24.5][k]) * w + w / 2, 0, .2); stall(s, 0, 0, 3.8, c); place(L, s, q[0], .12, q[2], az); });
      // Paved walk along the front.
      e.quad(b, -2, e.len - 1, -4, .1, 7.5, STONE);
      b.pushQuad(0, e.p(-2, .1, 0), e.p(e.len - 1, .1, 0), e.p(e.len - 1, .1, 7.5), e.p(-2, .1, 7.5), 0xa9a69d, [0, 1, 0]);
      for (let k = 0; k < 9; k++) { const q = e.p(8 + k * 13, 0, 5.6), g = newModel(1); addBox(g.d, -1.2, 1.2, .5, .58, -.25, .25, 0x9a7350); for (const m of [-.9, .9]) addBox(g.d, m - .08, m + .08, .1, .5, -.2, .2, 0x6b7074); place(L, g, q[0], 0, q[2], az); }
      for (const k of [20, 60, 100]) { const q = e.p(k, 0, 6.8); lamp(L, q[0], q[2], 7); }
    } else {
      const n = Math.round(e.len / 5.5), w = e.len / n;
      for (let k = 0; k < n; k++) {
        e.quad(b, k * w + 1, (k + 1) * w - 1, 4.2, 5.6, .05, k % 5 === 2 ? 0x77868c : 0x546a78, k % 5 === 2 ? GLOW : 0);
        if (k % 4 === 1) e.quad(b, k * w + 1.2, (k + 1) * w - 1.2, .1, 2.9, .06, 0x7a8286); else e.quad(b, k * w + 1, (k + 1) * w - 1, 1.2, 2.9, .05, 0x546a78);
        e.bar(d, k * w + .9, (k + 1) * w - .9, 4.08, 4.2, 0, .14, 0xdad9d3); e.quad(d, k * w - .03, k * w + .03, .3, 6.4, .04, 0xa5a49d);
      }
      e.quad(b, 0, e.len, -5, .5, .08, STONE);
    }
  });
  // Roof plant on the wing.
  for (const [x, z] of [[-40, 18], [-30, 20], [-12, 14], [6, 18], [20, 12], [28, 22]]) { addBox(b, x - 1.6, x + 1.6, 6.5, 8, z - 1.2, z + 1.2, 0xa9adab); addBox(d, x - 1.2, x + 1.2, 8, 8.06, z - .8, z + .8, 0x596064); }
  return L;
}
