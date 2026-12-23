// Bongjeongsa Daeungjeon, Andong. Published: 3 by 3 bays, multi-arm brackets of two steps, hip and
// gable roof with double eaves, an open wooden veranda with a railing along the front, four-leaf
// doors in the middle bay and two pairs of lattice doors in each side bay, high fieldstone base
// (Encyclopedia of Korean Culture E0024005). Roof outline from the map footprint of 14.5 by 12 m.
// Estimated: column spacing, all heights, bracket count between columns, stairs, colours.
import { createLeveled, addBox, ribbon, edge } from '../leveled-kit.mjs';
import { C, giwaRoof, body, terrace, steps, place, tone, outEdges, at, boxPts, masonry } from './hanok.mjs';
import { brackets, spread, nameBoard, gyeja } from './temple.mjs';

export const F = { ry: -.07 };
export function build() {
  const L = createLeveled({ flat: true, seed: 11, matte: { rough: .86, metal: 0 } });
  place(L, F, () => {
    const { b, d } = L, wood = 0x70493a, y = 2.1;
    const xs = [-5.2, -1.95, 1.95, 5.2], zs = [-4.1, -1.5, 1.5, 3.0], wall = 1.5, head = y + 3.35;
    // Base. The front face stands far above the lower yard.
    addBox(b, -6.66, 6.66, -5.2, -2.3, -5.46, 4.86, 0x8f887b, 0, { top: false });
    terrace(b, -6.7, 6.7, -5.5, 4.9, -2.3, y, { course: .62, len: 1.3, hex: 0x9d9587, vary: .16 });
    steps(b, -1.5, 1.5, 4.9, 9.7, -2.7, y - .02, 13, 0xa39b8d);
    for (const s of [-1, 1]) { addBox(b, s * 1.5, s * 1.86, -3.6, y - .1, 4.9, 5.7, 0x8f887b); for (let k = 0; k < 5; k++) addBox(b, s * 1.5, s * 1.86, -4.4, y - .9 - k * .8, 5.7 + k * .8, 6.5 + k * .8, tone(0x978f82, k % 2 ? 1 : .92)); }
    // Walls stand one narrow bay behind the front columns, the space before them is the veranda.
    const opt = { paper: 0xc9b48a, plaster: 0xcfc3a8, leaves: 4, bars: 3 };
    body(L, { xs, zs: [zs[0], zs[1], wall], y0: y, y1: head, r: .23, wood, opt, sides: { front: ['door', 'door', 'door'], back: ['plank', 'plank', 'plank'], left: ['door', 'plaster'], right: ['plaster', 'door'] }, round: 8 });
    body(L, { xs, zs: [wall, zs[3]], y0: y, y1: head, r: .23, wood, sides: {}, round: 8, head: .34 });
    // Veranda floor and its railing, open at the middle bay.
    addBox(b, -5.5, 5.5, y + .3, y + .42, wall, 3.75, 0x7f664d, 0, { bottom: true });
    for (let i = 1; i < 26; i++) d.pushQuad(0, ...[[-.012, 3.72], [.012, 3.72], [.012, wall + .1], [-.012, wall + .1]].map(([o, z]) => [-5.5 + i * 11 / 26 + o, y + .425, z]), 0x5f4935);
    for (const x of [-5.3, -2.2, 2.2, 5.3]) addBox(b, x - .09, x + .09, y, y + .3, 3.5, 3.68, wood);
    for (const s of [-1, 1]) {
      const run = s < 0 ? [[-5.5, y + .42, 1.7], [-5.5, y + .42, 3.72], [-1.75, y + .42, 3.72]] : [[1.75, y + .42, 3.72], [5.5, y + .42, 3.72], [5.5, y + .42, 1.7]];
      gyeja(L, run, { h: .7, wood: 0x7d5642, gap: .95, sides: -1 });
    }
    // Brackets, painted beams, roof.
    const all = { front: spread(xs, [2, 3, 2]), back: spread(xs, [2, 3, 2]), left: spread([zs[0], zs[1], wall, zs[3]], [1, 2, 1]), right: spread([zs[3], wall, zs[1], zs[0]], [1, 2, 1]) };
    const g = { X: 7.45, Z: 6.05, y: head + 1.22, h: 3.35, wx: 5.2, wz: 3.55 };
    const cz = -.55;
    brackets(L, { x0: -5.2, x1: 5.2, z0: zs[0], z1: zs[3], y0: head, y1: head + 1.3, out: .78, tiers: 3, spots: all, arm: 0x587a6b, panel: 0xb8a784, purlin: 0x7a4334, plate: 0x74452f, tip: 0xc2a76a });
    const pat = [0x4f7465, 0xb7603f, 0x4f7465];
    outEdges(-5.2, 5.2, zs[0], zs[3]).forEach((e, i) => { if (i === 2) return; const cut = all[['front', 'right', 'back', 'left'][i]], c = i ? [0, 1.5, 4.5, 7.1] : [0, 3.25, 7.15, 10.4];
      for (let k = 0; k < 3; k++) { const [p, q] = i === 1 ? [e.len - c[3 - k], e.len - c[2 - k]] : [c[k], c[k + 1]]; for (const s of [p + .3, q - .75]) pat.forEach((h, m) => e.quad(d, s + m * .15, s + m * .15 + .13, head - .3, head - .06, .125, h)); } });
    place(L, { z: cz }, () => giwaRoof(L, { ...g, g: .52, lift: .62, ridgeLift: .3, nu: 8, gap: .62, flat: true, rafters: .42, rafterR: .06, soffit: 0x6b5a49, rafter: 0x4c6a5d, gable: 0xa98a68, ridge: 0x3b3f44, ornament: .55, ridgeH: .5 }));
    nameBoard(L, { text: '大雄殿', w: 2.2, h: .85, face: (u, v, o) => [u, head - .12 + v, zs[3] + .95 + o + v * .3 - .25] });
    nameBoardStay(d, head, zs[3]);
  });
  return L;
}
const nameBoardStay = (d, head, z) => { for (const s of [-1, 1]) ribbon(d, [[s * .9, head + .7, z + .9], [s * .9, head + 1.1, z + .2]], .05, 0x3a322b); };
export const coll = [
  { pts: boxPts(F, -6.75, 6.75, -5.55, 4.95), h: 2.1 },
  { pts: boxPts(F, -5.4, 5.4, -4.3, 1.55), h: 10 },
  ...Array.from({ length: 6 }, (_, i) => ({ pts: boxPts(F, -1.5, 1.5, 4.9, 9.7 - i * .8), h: +(-2.3 + i * .75).toFixed(2) })),
  { pts: boxPts(F, -5.6, -1.75, 1.5, 3.8), h: 3.25 }, { pts: boxPts(F, 1.75, 5.6, 1.5, 3.8), h: 3.25 }, { pts: boxPts(F, -1.75, 1.75, 1.5, 3.8), h: 2.52 },
];
