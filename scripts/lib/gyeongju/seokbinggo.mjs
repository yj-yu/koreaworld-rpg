// Seokbinggo ice store: turf mound over a stone vault that runs north to south, with a
// south door 2.01 m wide and 1.78 m high and three roof vents under reused pagoda roof
// stones. Mound size, retaining walls and stele are estimated.
import { addBox, addTaperedBox, surface, tube, hexToLinear } from '../leveled-kit.mjs';
import { block, both, kit, shades, stele, TURF } from './parts.mjs';

export function build() {
  const L = kit({ matte: { rough: .94, metal: 0 }, seed: 8 }), { b, d } = L, S = shades(12);
  const A = 9.6, C = 14.5, F = 11, H = 5.4, W = 3.3;
  const N = 2.4, half = z => A * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(z) / C, N)), 1 / N);
  const hill = (x, z) => { const k = Math.min(1, Math.pow(Math.pow(Math.abs(x) / A, N) + Math.pow(Math.abs(z) / C, N), 1 / N)); return H * Math.pow(1 - Math.pow(k, 2.1), .85) + .1 * Math.sin(x * .9 + z * .5) * k * (1 - k) * 3; };
  const grass = (u, v) => { const t = .5 + .3 * Math.sin(u * 23 + v * 7) + .2 * Math.sin(u * 11 - v * 25), p = hexToLinear(TURF[0]), q = hexToLinear(TURF[1]); return p.map((x, i) => x + (q[i] - x) * t); };
  // Turf skin: the main hill up to the front wall, then a shoulder on each side of the yard.
  const e = W + .5, zEnd = C * Math.pow(1 - Math.pow(e / A, N), 1 / N), ease = u => Math.sin((u - .5) * Math.PI) ;
  surface(b, (u, v) => { const z = -C * .999 + (F - .3 + C * .999) * (.5 - .5 * Math.cos(v * Math.PI * .62) ) / (.5 - .5 * Math.cos(Math.PI * .62)), x = -half(z) * ease(u); return [x, hill(x, z), z]; }, 18, 18, grass);
  for (const s of [-1, 1]) surface(b, (u, v) => { const q = s > 0 ? 1 - u : u, z = F - .3 + (zEnd - F + .28) * v, x = s * (e + (half(z) - e) * Math.sin(q * Math.PI / 2)); return [x, hill(x, z), z]; }, 6, 5, grass);
  // turf foot that follows the falling ground on the west and north
  surface(b, (u, v) => { const a = -u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), R = 1 / Math.pow(Math.pow(Math.abs(c) / A, N) + Math.pow(Math.abs(s) / C, N), 1 / N), k = 1.3 - .33 * v; return [c * R * k, -3.4 + (s > 0 && Math.abs(c * R) < W + .6 ? 3.35 : 3.62) * v, s * R * k]; }, 44, 2, grass);
  // Front wall in rough courses around the door.
  const wall = (x0, x1, y0, y1, n) => { for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, e = x0 + (x1 - x0) * (i + 1) / n, o = S.r() * .07; addBox(b, a + .012, e - .012, y0 + .01, y1 - .01, F - .6, F + .12 + o, S.stone()); } };
  addBox(b, -W - .3, W + .3, -2, 3.7, F - .7, F + .08, 0x837c6e);
  const rows = [0, .42, .88, 1.3, 1.78];
  for (let r = 0; r + 1 < rows.length; r++) { wall(-W - .35, -1.3, rows[r], rows[r + 1], 2 + r % 2); wall(1.3, W + .35, rows[r], rows[r + 1], 3 - r % 2); }
  for (const s of [-1, 1]) addBox(b, s * 1.005, s * 1.34, 0, 1.78, F - .6, F + .3, S.stone());
  addBox(b, -1.85, 1.85, 1.78, 2.22, F - .6, F + .34, S.stone(), 0, { bottom: true });
  wall(-W - .35, -1.85, 1.78, 2.22, 2); wall(1.85, W + .35, 1.78, 2.22, 2);
  wall(-W - .35, W + .35, 2.22, 2.72, 6); wall(-W - .1, W + .1, 2.72, 3.2, 5); wall(-W + .3, W - .3, 3.2, 3.66, 4);
  addBox(b, -W - .1, W + .1, 3.66, 3.9, F - .75, F + .28, S.stone(), 0, { bottom: true });
  // Door reveal, dark interior, iron grille.
  addBox(b, -1.0, 1.0, .02, 1.78, F + .085, F + .1, 0x26241f);
  for (let i = 0; i <= 10; i++) tube(b, [[-.95 + i * .19, .04, F + .2], [-.95 + i * .19, 1.76, F + .2]], .016, 0x3b3d3c, { sides: 4 });
  for (const y of [.12, .9, 1.68]) addBox(b, -1, 1, y - .025, y + .025, F + .175, F + .225, 0x3b3d3c);
  addBox(d, -.06, .12, .84, 1.02, F + .22, F + .28, 0x2c2d2c);
  // Wing walls stepping down along the yard, paving, threshold.
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = F + .1 + i * 1.02, h = 3.1 - i * .46; for (let r = 0; r * .46 < h - .05; r++) addBox(b, s * (W - .15 - (r % 2) * .04), s * (W + .75), r * .46 + (r ? 0 : -2), Math.min(h, r * .46 + .45), z + .01, z + 1.0, S.stone()); }
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) addBox(k % 2 ? d : b, -W + .15 + k * 1.58, -W + .15 + (k + 1) * 1.58 - .03, -2, .08 + S.r() * .03, F + .35 + i * 1, F + 1.32 + i * 1, S.stone());
  addBox(b, -W + .15, W - .15, -2, .05, F, F + 6.4, 0x8b8372); block(b, 0, .05, F + .42, 2.3, .16, .5, S.stone());
  // Three vents along the ridge.
  for (const z of [-7.2, -.6, 6]) {
    const y = hill(0, z) - .3, V = both(L, { y, z });
    for (const s of [-1, 1]) { addBox(V.b, s * .42, s * .62, 0, .92, -.62, .62, S.stone()); addBox(V.b, -.42, .42, 0, .92, s * .42, s * .62, S.stone()); }
    addBox(V.b, -.42, .42, .5, .52, -.42, .42, 0x1f1d19);
    for (const x of [-.5, .5]) for (const w of [-.5, .5]) block(V.b, x, .92, w, .2, .2, .2, S.stone());
    for (let i = 0; i < 3; i++) block(V.b, 0, 1.12 + i * .07, 0, 1.06 + i * .14, .07, 1.06 + i * .14, S.stone(), { bottom: true });
    for (let q = 0; q < 4; q++) { const R = both(V, { ry: q * Math.PI / 2 }).b, c = S.stone(); for (let i = 0; i < 4; i++) { const u = -1 + i / 2, v = u + .5, l = t => .07 * t * t * Math.abs(t), P = (t, k) => { const r = .82 - .48 * k; return [t * r, 1.45 + l(t) * (1 - k) + .27 * k, r]; }; R.pushQuad(0, [u * .82, 1.33, .82], [v * .82, 1.33, .82], P(v, 0), P(u, 0), c); R.pushQuad(0, P(u, 0), P(v, 0), P(v, 1), P(u, 1), c); } }
    V.b.pushQuad(0, [-.82, 1.33, -.82], [.82, 1.33, -.82], [.82, 1.33, .82], [-.82, 1.33, .82], S.stone(), [0, -1, 0]);
    block(V.b, 0, 1.72, 0, .62, .1, .62, S.stone()); block(V.d, 0, 1.82, 0, .4, .08, .4, S.stone());
  }
  stele(L, 6.4, F + 3.6, 0, 1.45, S, { w: .62, t: .22, roof: false });
  // blank information board
  for (const x of [-7.4, -5.9]) block(d, x, -2, F + 4.2, .07, 3.2, .07, 0x54504a); addBox(b, -7.45, -5.85, .75, 1.6, F + 4.16, F + 4.24, 0x6a5a48);
  return L;
}
