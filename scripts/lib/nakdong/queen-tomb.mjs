// Tomb of the queen of King Suro, Gimhae. Published (encykorea.aks.ac.kr E0031327; wiki page
// at dh.aks.ac.kr): plain round turf mound about 16 m across and 5 m high, no stones at its
// foot, low square wall around it, front terrace of long dressed stones, spirit table and
// 1647 stele, Pasa stone pagoda in a pavilion beside the Sungbojae hall, red spike gate, south
// gate. Places and sizes of pavilion, hall and gate: OpenStreetMap (ODbL). Mound, the long
// tapering wall round it, stair and straight walk follow aerial views. Estimated: steps, gate choice, all heights, joinery and colours.
import { addBox, addBlob, surface, ribbon, tube } from '../leveled-kit.mjs';
import { kit, place, block, shades, terrain, turf, tileRoof } from './parts.mjs';

// Ground every 10 m from x -40, z -40 (terrain model); origin is the mound centre.
const G = [[45.9,47.3,48.4,49,49.7,50.6,51.1,50.8,49.7],[45.5,46.5,47.5,48.4,49.2,49.8,49.9,49.1,47.9],[44.4,45.1,46.2,47.5,48.2,48.5,48.5,47.4,46],[42.5,43.6,45.1,46.3,46.5,46.5,46.5,46,44.8],[40.6,41.8,43.4,44.6,45,45,44.6,44.1,43.3],[38.6,39.9,41.3,42.4,43.3,43.4,42.6,41.9,41.5],[36.7,38,39.1,39.9,40.8,40.9,40,39.7,39.6],[35.2,36.2,37.1,37.7,38.2,38.1,37.8,37.7,37.8],[33.9,34.5,35.3,35.8,35.9,35.8,35.8,35.8,35.9],[32.6,33.1,33.8,33.9,33.9,33.9,33.9,33.9,33.9],[32,32.2,32.5,32.3,32.3,32.3,32.3,32.3,32.3],[32,31.3,30.9,31.1,31.1,31,31,31,31.1],[31.5,30.3,29.5,29.7,29.7,29.7,29.7,29.6,29.9],[30.5,29.2,28.6,28.7,28.8,28.8,28.7,28.6,29],[29.3,28.4,28,28.1,28.1,28.1,28.1,28,28.3],[28,27.6,27.3,27,26.9,26.9,26.9,27.2,27.6],[26.7,26.8,26.6,25.8,25.7,25.8,25.8,26.4,26.9]];
export const DEM = 45;
export const ground = terrain(G, -40, -40, 10, DEM);
const RED = 0x8c3b2c, GREEN = 0x4c6e5e, TIM = 0x7a5a42;

export function build() {
  const L = kit({ matte: { rough: .93, metal: 0 }, seed: 48 }), { b, d } = L, S = shades(1647), q = S.r;
  const g = ground, W = [[-4.7, -21], [-15.7, -11], [-23.6, 33.3], [13.1, 37.2], [12.4, -21]], Y = g(0, 11.5) + .15;
  // Turf court on the slope inside the wall.
  const lx = z => z < -11 ? -4.7 + (z + 21) * -1.1 : -15.7 - (z + 11) * .178, rx = z => 12.4 + (z + 21) * .012;
  surface(b, (u, v) => { const z = -21 + 55.6 * v, x = lx(z) + (rx(z) - lx(z)) * u; return [x, g(x, z) + .16, z]; }, 7, 12, turf(0x94875c, 0x86805a));
  // Plain mound: its foot follows the slope.
  surface(b, (u, v) => { const a = -u * Math.PI * 2, k = 1 - v, r = 8.05 * k, x = Math.cos(a) * r, z = Math.sin(a) * r; return [x, g(x, z) * k + .05 + 5 * Math.pow(Math.max(0, 1 - Math.pow(k, 2.25)), .82), z]; }, 44, 11, turf(0x8c8154, 0x7b7a50));
  // Level place of long dressed stones for the offerings.
  addBox(b, -7.4, 7.4, Y - 2.6, Y - .04, 9.8, 13.6, 0x857f73); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const w = 15 / 6, o = r % 2 * .7, a = -7.5 + i * w - (i ? o : 0), e = i === 5 ? 7.5 : -7.5 + (i + 1) * w - o; addBox(b, a + .012, e - .012, Y - (r + 1) * .5 + .012, Y - r * .5, 13.2, 13.7 + r * .07, S.stone()); }
  surface(b, (u, v) => [-7.3 + 14.6 * u, Y + .01, 13.2 - 3.6 * v], 4, 1, turf(0x8c8154, 0x7b7a50));
  // Low field stone wall with a tiled top stepping down the slope, open at the stair.
  const wall = (p, r) => { const l = Math.hypot(r[0] - p[0], r[1] - p[1]), n = Math.max(1, Math.round(l / 3.4)), ux = (r[0] - p[0]) / l, uz = (r[1] - p[1]) / l;
    for (let i = 0; i < n; i++) { const s0 = l * i / n, s1 = l * (i + 1) / n, sm = (s0 + s1) / 2, h = g(p[0] + ux * sm, p[1] + uz * sm) + 1.25, P = (t, o, y) => [p[0] + ux * t - uz * o, y, p[1] + uz * t + ux * o];
      for (const k of [-1, 1]) { b.pushQuad(0, P(s0, k * .24, h - 2), P(s1, k * .24, h - 2), P(s1, k * .24, h), P(s0, k * .24, h), 0x958b78, [-uz * k, 0, ux * k]);
        for (let m = 0; m < 6; m++) { const t = s0 + .2 + q() * (s1 - s0 - .4), y = h - .15 - q() * 1.05, w = .15 + q() * .15, e = .09 + q() * .06; d.pushQuad(0, P(t - w, k * .26, y - e * .7), P(t + w * .9, k * .26, y - e), P(t + w, k * .26, y + e * .8), P(t - w * .8, k * .26, y + e), S.stone(), [-uz * k, 0, ux * k]); }
        b.pushQuad(0, P(s0, k * .44, h), P(s1, k * .44, h), P(s1, 0, h + .3), P(s0, 0, h + .3), 0x4d5156, [-uz * k, 1.4, ux * k]); b.pushQuad(0, P(s0, k * .44, h - .1), P(s1, k * .44, h - .1), P(s1, k * .44, h), P(s0, k * .44, h), 0x6a6e70, [-uz * k, 0, ux * k]); b.pushQuad(0, P(s0, k * .44, h - .1), P(s1, k * .44, h - .1), P(s1, k * .2, h - .1), P(s0, k * .2, h - .1), 0x55534e, [0, -1, 0]); }
      for (const [t, k] of [[s0, -1], [s1, 1]]) { b.pushQuad(0, P(t, -.24, h - 2), P(t, .24, h - 2), P(t, .24, h), P(t, -.24, h), 0x8a806e, [ux * k, 0, uz * k]); b.pushTri(0, P(t, -.44, h), P(t, .44, h), P(t, 0, h + .3), 0x55595d, [ux * k, 0, uz * k]); } } };
  const gx = -6, gz = 35.2; wall(W[0], W[4]); wall(W[0], W[1]); wall(W[1], W[2]); wall(W[4], W[3]); wall(W[2], [gx - 1.8, gz - .2]); wall([gx + 1.8, gz + .2], W[3]);
  // Stair through the gap, cheek stones, then the straight walk of slabs to the south gate.
  for (let i = 0; i < 11; i++) { const z = gz - 1.5 + i * .5; addBox(b, gx - 1.45, gx + 1.45, g(gx, z) - 1, g(gx, gz - 1.5) + .3 + (g(gx, gz + 4) - g(gx, gz - 1.5)) * i / 10, z, z + .52, S.stone()); }
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const z = gz - 1.6 + i * 1.4; addBox(b, gx + k * 1.7 - .22, gx + k * 1.7 + .22, g(gx, z) - 1.2, g(gx, z) + .75, z, z + 1.36, S.stone()); }
  const px = z => gx - (z - 39.5) * .158; for (let i = 0; i < 40; i++) { const z = 40.2 + i * 1.6, x = px(z); for (const [o, w, c] of [[-1.35, 1.25, 0xaba493], [0, 1.4, 0xbdb6a6], [1.35, 1.25, 0xaba493]]) addBox(o ? d : b, x + o - (o ? w / 2 : 2), x + o + (o ? w / 2 : 2), g(x, z) - 1, g(x, z) + (o ? .075 : .06), z - .78, z + .78, S.vary(c, .03), 0); }
  // Spirit table, incense stone, stele with capped roof stone.
  { const oz = 1.6, Q = z => z + oz; block(b, 0, Y - .1, Q(9.5), 2.4, .2, 1.5, S.stone()); for (const k of [-1, 1]) block(b, k * .75, Y + .1, Q(9.5), .4, .32, 1, S.stone()); block(b, 0, Y + .42, Q(9.5), 2.2, .26, 1.3, S.stone(), { bottom: true }); block(b, 0, Y, Q(10.8), .6, .5, .5, S.stone());
    const sx = 2.6, sz = 11.4; block(b, sx, Y - .1, sz, 1.35, .55, .7, S.stone()); block(b, sx, Y + .45, sz, .72, 1.62, .24, 0x8a857a);
    addBlob(b, { x: sx, y: Y + 2.07, z: sz, rx: .36, ry: .16, rz: .12, hex: 0x8a857a, jit: 0, sub: 1, flattenBottom: 1 });
    for (let e = -1; e <= 1; e++) for (let k = 0; k < 8; k++) { const x = sx + e * .2, y = Y + .6 + k * .17; d.pushQuad(0, [x - .055, y, sz + .126], [x + .055, y, sz + .126], [x + .055, y + .12, sz + .126], [x - .055, y + .12, sz + .126], 0x615d55, [0, 0, 1]); } }
  // Red spike gate on the walk.
  { const hz = 76, hx = px(76), hy = g(hx, hz); for (const k of [-1, 1]) { const x = hx + k * 2.3; tube(b, [[x, hy - .3, hz], [x, hy + 5.6, hz]], .16, RED, { sides: 8 }); block(b, x, hy - .8, hz, .7, 1.1, .7, S.stone()); }
    for (const y of [4.5, 5.1]) block(b, hx, hy + y, hz, 5.4, .16, .16, RED, { bottom: true });
    for (let i = 0; i < 11; i++) ribbon(b, [[hx - 1.8 + i * .36, hy + 4.4, hz], [hx - 1.8 + i * .36, hy + 6 + (i === 5 ? .4 : 0), hz]], .07, RED, { across: [1, 0, 0] });
    for (const k of [-1, 1]) ribbon(b, [[hx + k * .3, hy + 5.2, hz + .04], [hx - k * .3, hy + 6, hz + .04]], .07, RED, { across: [1, 0, 0] }); }
  // Pavilion over the Pasa pagoda: red posts, open rails, hip and gable roof.
  place(L, { x: 2.6, z: 55.4, y: ground(2.6, 55.4), ry: -.09 }, L => {
    const { b, d } = L, h = 3.1; addBox(b, -2.7, 2.7, -2.5, .42, -2.7, 2.7, 0x9d9688); for (let i = 0; i < 6; i++) for (const k of [-1, 1]) { block(d, -2.25 + i * .9, .02, k * 2.71, .86, .37, .03, S.stone()); block(d, k * 2.71, .02, -2.25 + i * .9, .03, .37, .86, S.stone()); }
    block(b, 0, -.6, 2.95, 1.5, .8, .55, S.stone());
    for (const x of [-1.85, 1.85]) for (const z of [-1.85, 1.85]) { tube(b, [[x, .55, z], [x, h, z]], .15, RED, { sides: 8 }); block(b, x, .4, z, .5, .17, .5, S.stone()); }
    for (const y of [2.72, 2.95]) for (const k of [-1, 1]) { block(b, 0, y, k * 1.85, 3.9, .19, .16, y > 2.8 ? RED : GREEN, { bottom: true }); block(b, k * 1.85, y, 0, .16, .19, 3.9, y > 2.8 ? RED : GREEN, { bottom: true }); }
    for (const [x0, z0, x1, z1] of [[-1.85, -1.85, 1.85, -1.85], [-1.85, -1.85, -1.85, 1.85], [1.85, -1.85, 1.85, 1.85], [-1.85, 1.85, -.7, 1.85], [.7, 1.85, 1.85, 1.85]]) { for (const y of [.75, 1.35]) ribbon(b, [[x0, y, z0], [x1, y, z1]], .1, RED); const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / .24); for (let i = 0; i <= n; i++) ribbon(d, [[x0 + (x1 - x0) * i / n, .45, z0 + (z1 - z0) * i / n], [x0 + (x1 - x0) * i / n, 1.38, z0 + (z1 - z0) * i / n]], .05, RED, { across: [x1 !== x0 ? 1 : 0, 0, z1 !== z0 ? 1 : 0] }); }
    // Weathered reddish stones of the pagoda, six uneven tiers.
    block(b, 0, .42, 0, 1.2, .25, 1.2, S.stone());
    let y = .67; [[.92, .24], [.78, .2], [.88, .16], [.66, .22], [.74, .15], [.5, .2], [.56, .13], [.34, .18]].forEach(([w, e], i) => { const R = .5 * w; const col = S.vary(i % 2 ? 0x8f7467 : 0x9b8274, .06), P = (a, k, t) => [Math.cos(a + i * .3) * R * (k + .09 * Math.sin(a * 3 + i)) * 1.15, y + t, Math.sin(a + i * .3) * R * (k + .08 * Math.cos(a * 2 + i))]; for (let j = 0; j < 7; j++) { const a = j / 7 * 6.283, z = (j + 1) / 7 * 6.283; b.pushQuad(0, P(a, 1, 0), P(z, 1, 0), P(z, .9, e), P(a, .9, e), col, [Math.cos((a + z) / 2 + i * .3), .1, Math.sin((a + z) / 2 + i * .3)]); b.pushTri(0, P(a, .9, e), P(z, .9, e), [0, y + e, 0], col, [0, 1, 0]); } y += e; });
    tileRoof(L, { X: 3.4, Z: 3.35, y: h + .3, h: 2, g: .55, wx: 1.85, wz: 1.85, lift: .42 });
  });
  // Halls: plaster walls, timber posts, paper lattice doors.
  const hall = (L, w, dz, h, o = {}) => { const { b, d } = L, X = w / 2, Z = dz / 2, bays = o.bays ?? 3;
    addBox(b, -X - .8, X + .8, -2.4, .4, -Z - .8, Z + .8, 0x9d9688); block(b, 0, -.5, Z + 1.05, 2.2, .7, .5, S.stone());
    addBox(b, -X, X, .4, h, -Z, Z, 0xd0c8b6, 0, { top: false }); addBox(b, -X - .02, X + .02, .4, .75, -Z - .02, Z + .02, 0x8b8373, 0, { top: false });
    for (let i = 0; i <= bays; i++) for (const k of [-1, 1]) { const x = -X + w * i / bays; block(b, x, .4, k * Z, .26, h - .4, .3, o.wood ?? TIM); }
    for (const k of [-1, 1]) { for (const y of [h - .28, 1.9]) block(b, 0, y, k * (Z + .04), w, .2, .12, o.wood ?? TIM); block(b, k * (X + .03), h - .28, 0, .12, .2, dz, o.wood ?? TIM); block(b, k * (X + .03), 1.6, 0, .1, .15, dz, o.wood ?? TIM); }
    for (let i = 0; i < bays; i++) { const x0 = -X + w * i / bays + .2, x1 = -X + w * (i + 1) / bays - .2, z = Z + .03; if (o.gate) { for (const zz of [Z + .03, -Z - .03]) { const k = Math.sign(zz); b.pushQuad(0, [x0, .45, zz], [x1, .45, zz], [x1, 2.35, zz], [x0, 2.35, zz], i === 1 ? 0x39322b : RED, [0, 0, k]); for (let j = 1; j < 5; j++) if (i !== 1) ribbon(d, [[x0 + (x1 - x0) * j / 5, .5, zz + k * .01], [x0 + (x1 - x0) * j / 5, 2.3, zz + k * .01]], .03, 0x5c2a21, { across: [1, 0, 0] }); } continue; }
      b.pushQuad(0, [x0, .62, z], [x1, .62, z], [x1, 1.9, z], [x0, 1.9, z], 0xd9cfb6, [0, 0, 1]);
      for (let j = 0; j <= 8; j++) ribbon(j % 4 ? d : b, [[x0 + (x1 - x0) * j / 8, .62, z + .015], [x0 + (x1 - x0) * j / 8, 1.9, z + .015]], j % 4 ? .025 : .07, TIM, { across: [1, 0, 0] }); for (const y of [.66, .95, 1.25, 1.55, 1.86]) ribbon(y === .66 || y > 1.8 ? b : d, [[x0, y, z + .015], [x1, y, z + .015]], .05, TIM); }
    tileRoof(L, { X: X + 1.15, Z: Z + 1.25, y: h + .2, h: o.rise ?? 1.9, wx: X, wz: Z, g: o.g ?? .45, lift: .3, gap: .42 }); };
  place(L, { x: 17.4, z: 69.4, y: ground(17.4, 69.4), ry: -.14 }, L => hall(L, 11, 4.6, 3.1));
  place(L, { x: -17.6, z: 106.3, y: ground(-17.6, 106.3), ry: -.134 }, L => hall(L, 8.2, 2.8, 3.3, { gate: true, wood: RED, g: 0, rise: 1.7 }));
  return L;
}
