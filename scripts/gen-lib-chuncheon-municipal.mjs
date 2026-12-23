// Chuncheon Municipal Library (Useok-ro 100): a grey panelled box on a recessed glass ground floor, cut by rows of
// horizontal slots, with a sagging roof line and a court open to the east. -Z faces the car park and the entrance.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 2017, emissive: [0.98, 0.86, 0.62], rough: 0.7 });
const X = 25.6, Z = 25.2, CX = -7.2, C0 = -5.7, C1 = 9; // outer walls; the court between C0 and C1 opens east
const BOT = 3.9, IN = 2.6;
const PANEL = '#a3a5a6', LIGHT = '#c9cbca', SLOT = '#28323b', GLASS = '#3f525b', FRAME = '#4d5254', WOOD = '#a9693a', PLINTH = '#8b8a86';
// roof line: the north side rises to the west, the south side to the east
const north = t => 14.7 + (t > 0.3 ? 3.4 * ((t - 0.3) / 0.7) ** 1.55 : 0.25 * (0.3 - t));
const south = t => 15.4 + (t > 0.55 ? 1.9 * ((t - 0.55) / 0.45) ** 1.6 : 2.6 * ((0.55 - t) / 0.55) ** 1.5);
const T = (x, z) => { const t = (X - x) / (2 * X), v = (z + Z) / (2 * Z); return lerp(north(t), south(t), v); };
const under = (x, z) => BOT + (z < 0 ? 1.25 * Math.max(0, (-x - 14.5) / (X - 14.5)) ** 1.6 * (1 - Math.max(0, z + Z) / Z) : 0);

/** Panelled wall from p to q with slot windows on a regular grid. */
function screen(p, q, { cols, on = () => true, lo = under, lit = 0.2 }) {
  K.face(p, q, 0, w => {
    const cw = w / cols, at = u => [lerp(p[0], q[0], u / w), lerp(p[1], q[1], u / w)];
    for (let i = 0; i < cols; i++) {
      const a = i * cw, c = a + cw, ya = lo(...at(a)), yc = lo(...at(c)), ta = T(...at(a)), tc = T(...at(c));
      for (let j = 0; j < 3; j++) { const f = j / 3, g = (j + 1) / 3; K.q([a, lerp(ya, ta, f), 0], [c, lerp(yc, tc, f), 0], [c, lerp(yc, tc, g), 0], [a, lerp(ya, ta, g), 0], PANEL, 0.97 + 0.03 * j); }
      for (let r = 0; r < 12; r++) {
        const y = 5.15 + r * 0.96, u = (i + 0.5) / cols;
        if (!on(u, r, i) || y + 1.1 > Math.min(ta, tc) || y < Math.max(ya, yc) + 0.6) continue;
        const h = r > 2 && r < 8 ? 0.56 : 0.42, m = [a + cw * 0.12, c - cw * 0.12], g = [[m[0], y, 0.05], [m[1], y, 0.05], [m[1], y + h, 0.05], [m[0], y + h, 0.05]];
        if (K.rng() < lit) K.glow(...g, '#8f9a92', 0.35 + K.rng() * 0.35); else K.q(...g, SLOT, 0.75 + K.rng() * 0.6);
        K.q([m[0], y + h - 0.1, 0.09], [m[1], y + h - 0.1, 0.09], [m[1], y + h, 0.09], [m[0], y + h, 0.09], '#15191c'); // shade under the slot head
      }
    }
    for (let i = 0; i < 12; i++) { const a = w * i / 12, c = w * (i + 1) / 12, ta = T(...at(a)), tc = T(...at(c)); K.q([a, ta, 0.04], [c, tc, 0.04], [c, tc + 0.32, 0.04], [a, ta + 0.32, 0.04], LIGHT); K.q([a, ta + 0.32, 0.04], [c, tc + 0.32, 0.04], [c, tc + 0.32, -0.4], [a, ta + 0.32, -0.4], '#dcdedd'); K.q([c, tc, -0.4], [a, ta, -0.4], [a, ta + 0.32, -0.4], [c, tc + 0.32, -0.4], LIGHT, 0.8); }
  });
}
const nOn = (u, r) => r === 0 ? u < 0.73 : r === 1 ? u < 0.9 : r < 8 ? true : u > [0.38, 0.54, 0.7, 0.87][r - 8];
screen([X, -Z], [-X, -Z], { cols: 24, on: nOn });
screen([-X, -Z], [-X, Z], { cols: 20, on: (u, r) => r > 0 && r < 11 && !(u > 0.46 && u < 0.58) });
screen([-X, Z], [X, Z], { cols: 20, on: (u, r) => r > 0 && r < 9 });
const flat = () => BOT;
screen([X, Z], [X, C1], { cols: 6, on: (u, r, i) => i > 1 && r > 1 && r < 9, lo: flat }); screen([X, C0], [X, -Z], { cols: 8, on: (u, r, i) => i < 6 && r > 1 && r < 8, lo: flat });

// court walls: timber framed glass over three floors under a panelled band
for (const [p, q, n] of [[[X, C1], [CX, C1], 14], [[CX, C1], [CX, C0], 6], [[CX, C0], [X, C0], 14]].map(([p, q, n]) => [q, p, n])) K.face(p, q, 0, w => {
  const cw = w / n, at = u => [lerp(p[0], q[0], u / w), lerp(p[1], q[1], u / w)];
  for (let i = 0; i < n; i++) {
    const a = i * cw, c = a + cw, ta = T(...at(a)), tc = T(...at(c));
    for (let f = 0; f < 3; f++) { const y0 = 4.4 + f * 3.3, y1 = y0 + 2.7, g = [[a + 0.1, y0, 0], [c - 0.1, y0, 0], [c - 0.1, y1, 0], [a + 0.1, y1, 0]]; if (K.rng() < 0.35) K.glow(...g, '#c8b48a', 0.4 + K.rng() * 0.3); else K.q(...g, GLASS, 0.75 + K.rng() * 0.4); K.q([a, y1, 0.03], [c, y1, 0.03], [c, y1 + 0.6, 0.03], [a, y1 + 0.6, 0.03], LIGHT); }
    K.box(a - 0.1, a + 0.1, 4.4, 14, 0, 0.16, WOOD, 'sew'); K.q([a, 14, 0.03], [c, 14, 0.03], [c, tc + 0.3, 0.03], [a, ta + 0.3, 0.03], PANEL);
  }
});
// low court roof with skylights, one storey up
K.q([CX, 4.4, C1], [X, 4.4, C1], [X, 4.4, C0], [CX, 4.4, C0], '#6d5a4c');
for (let i = 0; i < 3; i++) { const x = CX + 3 + i * 5.2; K.box(x, x + 4.4, 4.4, 5.1, 0.2, 4.6, '#d5d7d5', 'nsew'); K.glow([x + 0.2, 5.12, 4.4], [x + 4.2, 5.12, 4.4], [x + 4.2, 5.12, 0.4], [x + 0.2, 5.12, 0.4], '#b9c6c4', 0.35); K.box(x + 2.1, x + 2.3, 5.1, 5.2, 0.2, 4.6, '#d5d7d5', 'ewt'); }
K.box(X - 0.3, X, -5, 4.7, C0, C1, LIGHT, 'ewt');

// roof: blue membrane following the curve, in a grid that leaves the court open
const gx = [-X, -20.5, -15, -11, CX, -2, 4, 10, 16, 21, X], gz = [-Z, -18.5, -12, C0, C1, 14.5, 20, Z];
for (let i = 0; i < gx.length - 1; i++) for (let j = 0; j < gz.length - 1; j++) {
  const a = gx[i], c = gx[i + 1], n = gz[j], s = gz[j + 1]; if (a >= CX && n === C0) continue;
  const y = (x, z) => T(x, z) - 0.25; K.q([a, y(a, s), s], [c, y(c, s), s], [c, y(c, n), n], [a, y(a, n), n], '#4a9ac0');
}
for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) { const x = -15.5 + i * 4.6, z = 11.6 + r * 2.35, y0 = T(x, z) - 0.05, y1 = T(x + 4.2, z) - 0.05; K.q([x, y0, z + 1.6], [x + 4.2, y1, z + 1.6], [x + 4.2, y1 + 0.75, z], [x, y0 + 0.75, z], '#26374c'); K.q([x + 4.2, y1, z], [x, y0, z], [x, y0 + 0.75, z], [x + 4.2, y1 + 0.75, z], '#7b8184'); }
{ const y = T(20, 18); K.box(18.4, 23.6, y, y + 1.7, 12, 23, '#cfd1cf'); K.cyl(20, 15, y + 1.7, y + 2.3, 1.1, 1.1, 10, '#b3b7b8'); K.cyl(20, 19, y + 1.7, y + 2.3, 1.1, 1.1, 10, '#b3b7b8'); K.box(-10.4, -7.8, T(-9, 2) - 0.2, T(-9, 2) + 2.2, 0, 3.6, '#d9dad8'); }

// overhang soffit in timber, ground floor glass set back behind round posts
const soffit = [[-X, -Z, X, -Z + IN], [-X, Z - IN, X, Z], [-X, -Z + IN, -X + IN, Z - IN]];
for (const [x0, z0, x1, z1] of soffit) for (let i = 0; i < 8; i++) { const a = lerp(x0, x1, i / 8), c = lerp(x0, x1, (i + 1) / 8); K.q([a, under(a, z0), z0], [c, under(c, z0), z0], [c, under(c, z1), z1], [a, under(a, z1), z1], WOOD, 0.62); }
const GF = [[X - 0.1, -Z + IN], [-X + 11, -Z + IN], [-X + 11, -Z + 11], [-X + IN, -Z + 11], [-X + IN, Z - IN], [X - 0.1, Z - IN]];
for (let e = 0; e < 5; e++) K.face(GF[e], GF[e + 1], 0, w => {
  const n = Math.max(2, Math.round(w / 1.9)), cw = w / n;
  for (let i = 0; i < n; i++) {
    const a = i * cw, c = a + cw, wood = e === 0 && i > n - 5; const g = [[a, 0.35, 0], [c, 0.35, 0], [c, 5.1, 0], [a, 5.1, 0]];
    if (!wood && K.rng() < 0.4) K.glow(...g, '#c6bb95', 0.32 + K.rng() * 0.25); else K.q(...g, wood ? WOOD : GLASS, 0.7 + K.rng() * 0.4);
    K.box(a - 0.05, a + 0.05, 0.35, 5.1, 0, 0.14, FRAME, 'sew');
  }
  K.box(0, w, 3, 3.12, 0, 0.12, FRAME, 'stb'); K.box(0, w, -6, 0.35, 0, 0.1, PLINTH, 'st');
});
K.prism([[-X + IN, -Z + 11], [-X + 11, -Z + 11], [-X + 11, -Z + IN], [-X + IN, -Z + IN]], 5.0, 5.0, WOOD, { sides: false, top: null, bottom: true });
for (const [x, z] of [[-24, -23.6], [-19.5, -23.6], [-24, -18.6], [-19.5, -18.6], [-15, -23.6], [-24, -9], [-24, 0], [-24, 9], [-24, 18], [-24, 24], [-14, 24], [-4, 24], [6, 24], [16, 24], [24, 24], [24, -23.6], [15, -23.6]]) K.cyl(x, z, -5, 5.2, 0.42, 0.42, 10, '#b9bab6', { cap: false });
// glazed entrance box, canopy and lettering on the car park side
K.in(2.5, 0, -Z + IN, Math.PI, () => {
  K.box(-4.4, 4.4, 0.1, 2.95, 0, 2.2, FRAME, 'ew'); for (let i = 0; i < 4; i++) { const a = -4.4 + i * 2.2; K.glow([a + 0.1, 0.12, 2.2], [a + 2.1, 0.12, 2.2], [a + 2.1, 2.8, 2.2], [a + 0.1, 2.8, 2.2], '#c9c3a4', 0.45); K.box(a - 0.06, a + 0.06, 0.1, 2.95, 2.2, 2.3, FRAME, 'sew'); }
  K.box(-6, 6, 2.95, 3.65, -0.2, 4.6, '#3c4143', 'nsewtb'); K.sign('춘천시립도서관', 0, 3.05, 0.5, 4.64, '#eceeec', { weight: 0.09 });
});
// paved apron
K.box(-X - 1, X + 1, -6, 0.1, -Z - 3.4, -Z + IN + 0.1, '#a9a69f', 'nsewt'); K.box(-X - 1.4, -X + IN + 0.1, -6, 0.08, -Z + IN, Z + 1.6, '#a39f97', 'swt'); K.box(-X, X, -6, 0.08, Z - IN - 0.1, Z + 1.6, '#a39f97', 'set');
K.box(X - 0.6, X - 0.1, -6, BOT, -Z + IN, C0, PANEL, 'e'); K.box(X - 0.6, X - 0.1, -6, BOT, C1, Z - IN, PANEL, 'e');
for (let i = 0; i < 9; i++) if (i !== 4) K.box(-20 + i * 4.9, -16.6 + i * 4.9, 0.1, 0.75, -Z - 3.2, -Z - 2.2, '#5f7d43', 'nsewt');
await K.save('lib-chuncheon-municipal');
