// Four-sided rock Buddha of Gulbulsa: one boulder about 3.5 m high. West: standing
// Amitabha with a separately carved head between two free-standing attendants. East:
// seated Medicine Buddha 2.06 m. South: standing figures 1.45 m. North: figures 1.61 m,
// one only engraved. Boulder width, paving and altar are estimated.
import { addBox, addBlob, surface, tube, GLOW, mulberry32 } from '../leveled-kit.mjs';
import { ball, block, both, kit, shades } from './parts.mjs';
import { form, head, seated, standing } from './figures.mjs';

export function build() {
  const L = kit({ matte: { rough: .95, metal: 0 }, emissive: [1, .72, .38], seed: 5 }), { b, d } = L, S = shades(27);
  const rock = 0x9c9180, light = 0xaba08e, dark = 0x7a7163, q = mulberry32(12), A = 1.42, C = 1.5, H = 3.35;
  // Boulder: a rough rounded block, wider at the foot, with chipped planes.
  const ph = [...Array(8)].map(() => q() * 6);
  surface(b, (u, v) => {
    const a = -u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), w = Math.max(0, (v - .72) / .28), y = -.6 + (v < .72 ? v / .72 * (H * .82 + .6) : (H * .82 + .6) + H * .2 * Math.sin(w * Math.PI / 2)) * (1 + .035 * Math.sin(a * 2 + 1) * v + .03 * Math.sin(a * 5 + 2) * v * (1 - w)), t = Math.max(0, y) / H;
    const sq = 1 / Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(s), 4), .25), close = w > 0 ? Math.cos(w * Math.PI / 2) * .93 + .001 : 1 - .1 * v;
    const n = 1 + .035 * Math.sin(a * 5 + ph[0] + y * 2) + .03 * Math.sin(a * 11 + ph[1] - y * 3.1) + .02 * Math.sin(a * 3 + ph[2] + y * 7);
    return [c * sq * A * (1.12 - .16 * t) * close * n, y, s * sq * C * (1.12 - .2 * t) * close * n];
  }, 44, 20, (u, v) => [rock, 0x938978, 0xa59a88, 0x8c8272][Math.floor((Math.sin(u * 31 + v * 9) + Math.sin(u * 13 - v * 17) + 2) * .99) % 4]);
  const at = (x, z, ry, o = {}) => both(L, { x, z, ry, ...o });
  // West: Amitabha in high relief, 3.5 m to the top of the separate head.
  const W = at(-A * 1.0, 0, -Math.PI / 2);
  standing(W, 3.62, light, { kind: 'buddha', flat: .8, dark });
  for (const s of [-1, 1]) { const P = at(-A - .5, s * 1.95, -Math.PI / 2); block(P.b, 0, -.8, 0, .95, 1.0, .8, S.stone()); standing(both(P, { y: .2 }), s < 0 ? 2.15 : 2.0, s < 0 ? 0xa89d8b : 0xb1a694, { kind: 'attendant', headless: s < 0, dark }); }
  // East: seated Medicine Buddha with a round halo.
  const E = at(A * 1.0, 0, Math.PI / 2, { y: .55 });
  const halo = [...Array(21)].map((_, i) => { const a = -1.1 + i * (Math.PI + 2.2) / 20; return [Math.cos(a) * .52, 1.62 + Math.sin(a) * .56, .02]; });
  tube(b, halo, .035, light, { sides: 4 });
  seated(E, 2.06, light, { dark, flat: .8 }); addBox(E.b, -.95, .95, -.22, .03, -.1, .42, 0x958b7a);
  // South: Buddha and one attendant in relief, the lost one leaves a chipped bed.
  const P = at(0, C * 1.0, 0, { y: .62 });
  standing(both(P, { x: -.35 }), 1.62, light, { kind: 'buddha', flat: .75, headless: true, dark }); standing(both(P, { x: .55 }), 1.45, light, { kind: 'attendant', flat: .75, dark });
  addBox(P.b, -.95, 1, -.12, .02, -.1, .3, 0x958b7a); surface(d, (u, v) => [-1.05 + u * .35, .3 + v * 1.1, .02 + .04 * Math.sin(u * 9 + v * 13)], 4, 6, dark);
  // North: attendant in relief, and the eleven-headed, six-armed figure as thin lines.
  const N = at(0, -C * 1.0, Math.PI, { y: .6 });
  standing(both(N, { x: -.5 }), 1.61, light, { kind: 'attendant', flat: .7, dark }); addBox(N.b, -.95, -.05, -.12, .02, -.1, .28, 0x958b7a);
  const eng = (pts, k = b) => tube(k, pts.map(([x, y]) => [.5 + x, y, .075]), .014, dark, { sides: 3 });
  const oval = (cx, cy, rx, ry, k) => eng([...Array(13)].map((_, i) => [cx + Math.cos(i / 6 * Math.PI) * rx, cy + Math.sin(i / 6 * Math.PI) * ry]), k);
  oval(0, 1.5, .12, .15); oval(0, 1.5, .24, .27, d); for (const x of [-.09, 0, .09]) oval(x, 1.7, .035, .04, d); oval(0, 1.79, .035, .04, d);
  eng([[-.1, 1.35], [-.24, 1.22], [-.22, .6], [-.28, .02]]); eng([[.1, 1.35], [.24, 1.22], [.22, .6], [.28, .02]]);
  for (const s of [-1, 1]) for (const [x, y] of [[.5, 1.5], [.52, 1.1], [.42, .7]]) eng([[s * .22, 1.2], [s * (x - .08), (y + 1.1) / 2], [s * x, y]], d);
  // Square pavement with an edge course, kneeling space and altars.
  const G = 4.6; addBox(b, -G, G, -3, .02, -G, G, 0x8a8475);
  for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { const s = 2 * G / 8, x = -G + i * s, z = -G + k * s; if (Math.max(Math.abs(x + s / 2), Math.abs(z + s / 2)) < 1.3) continue; addBox((i + k) % 2 ? d : b, x + .02, x + s - .02, 0, .09 + ((i * 3 + k) % 3) * .008, z + .02, z + s - .02, S.stone()); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { addBox(b, -G - .3 + i * 1.633, -G - .3 + (i + 1) * 1.633 - .03, -3, .2, s * (G - .05), s * (G + .3), S.stone()); addBox(b, s * (G - .05), s * (G + .3), -3, .19, -G - .3 + i * 1.633, -G - .3 + (i + 1) * 1.633 - .03, S.stone()); }
  // West offering table, candles in a glass-fronted case, incense bowl.
  const T = at(-3.5, 0, -Math.PI / 2);
  block(T.b, 0, .09, 0, 1.9, .62, .6, S.stone()); block(T.b, 0, .71, 0, 2.15, .12, .78, S.stone(), { bottom: true });
  form(T.b, [[.83, .1, .1], [.9, .16, .16], [1.03, .2, .2], [1.08, .17, .17]], 0x5d5140, { nu: 10, nv: 5 });
  for (const s of [-1, 1]) { block(T.b, s * .75, .83, 0, .34, .42, .3, 0x4a4a46); T.b.pushQuad(GLOW, [s * .75 - .13, .87, .156], [s * .75 + .13, .87, .156], [s * .75 + .13, 1.2, .156], [s * .75 - .13, 1.2, .156], 0xb0a184, [0, 0, 1]); }
  for (const s of [-1, 0, 1]) block(T.d, s * .3, .83, .2, .05, .16, .05, 0xc9b88f);
  return L;
}
