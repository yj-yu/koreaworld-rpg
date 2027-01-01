// Hamhwaru in Sangnim forest, Hamyang: once the south gate pavilion of the town wall, moved here in 1932.
// Three by two bays, two storeys, hip and gable roof, lower posts left in their natural bent shape,
// no ceiling, railing on all four sides: https://encykorea.aks.ac.kr/Article/E0062282 .
// Outline 12.4 x 7.5 m at the eaves, 7.5 m height and angle: OpenStreetMap (ODbL), the only building of that size
// inside the forest. Which side is the front, bay widths, the stair and the paving are estimated.
import { createLeveled, addBox, mulberry32 } from '../leveled-kit.mjs';
import { place, boxPts, tone } from './timber.mjs';
import { pavilion, plankStair, boulder } from './pavilion.mjs';

export const F = { ry: -.0725 };
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .86, metal: 0 }, seed: 65 });
  place(L, F, L => {
    const { b, d } = L, xs = [-4.05, -1.55, 1.55, 4.05], zs = [-2.05, 0, 2.05], yf = 2.85, rng = mulberry32(12);
    // Earth floor with a kerb of long stones, two low steps at the open middle bay.
    addBox(b, -5.1, 5.1, -.9, .16, -3.1, 3.1, 0xa1957c);
    for (const s of [-1, 1]) { let x = -5.3; while (x < 5.25) { const w = Math.min(5.3 - x, .9 + rng() * .7); addBox(b, x + .015, x + w - .015, -.9, .2 + rng() * .05, s * 3.2 - .19, s * 3.2 + .19, tone(0xa29b8e, .88 + rng() * .22)); x += w; } let z = -3; while (z < 2.98) { const w = Math.min(3 - z, .9 + rng() * .6); addBox(b, s * 5.12 - .18, s * 5.12 + .18, -.9, .2 + rng() * .05, z + .015, z + w - .015, tone(0xa29b8e, .88 + rng() * .22)); z += w; } }
    for (const s of [-1, 1]) addBox(b, -1.2, 1.2, -.7, .06, s * 3.65 - .28, s * 3.65 + .28, 0xa8a194);
    for (let i = 0; i < 9; i++) boulder(d, (rng() - .5) * 1.4, -2.7 + i * .68, .14, .3 + rng() * .12, .24 + rng() * .08, .07, { hex: 0xa19a8c, seed: i + 3, nu: 6, nv: 1, sink: .1, flat: .8 });
    pavilion(L, { xs, zs, foot: () => .42, ground: () => .16, yf, top: 2.3, X: 6.25, Z: 3.95, rise: 2.35, r: .19, bend: .24, seed: 29, props: 0, gap: .8, rafters: .8, H: .42, out: .5, lift: .55, board: [1.9, .72], lower: 0x74513c, wood: 0x84452f, floor: 0x80634a, over: .5, rail: .78, stone: 0x99948a });
    // Second name board on the back, and the stair in the end bay.
    b.pushQuad(0, [.8, yf + 2.2, -2.37], [-.8, yf + 2.2, -2.37], [-.8, yf + 2.8, -2.52], [.8, yf + 2.8, -2.52], 0x23211f, [0, -.2, -1]);
    place(L, { x: 4.7, z: 0, ry: Math.PI / 2 }, L => plankStair(L, 0, 1, 2.1, .1, .15, yf, 0x7b5d46, 8));
    // Low rope posts and a plain notice panel for visitors.
    addBox(d, -4.6, -4.5, -.4, 1.25, 4.6, 4.7, 0x5d4a3a); addBox(d, -3.3, -3.2, -.4, 1.25, 4.6, 4.7, 0x5d4a3a); addBox(b, -4.7, -3.1, .75, 1.5, 4.7, 4.76, 0x6b5643, 0, { bottom: true }); d.pushQuad(0, [-4.6, .82, 4.775], [-3.2, .82, 4.775], [-3.2, 1.43, 4.775], [-4.6, 1.43, 4.775], 0xc9c4b6, [0, 0, 1]);
  });
  return { L };
}
const box = (...a) => ({ pts: boxPts(F, ...a) });
export const patch = {
  id: 'hamyang-sangnim-hamhwaru', new: true, name: '함양 상림 함화루', nameEn: 'Hamhwaru Pavilion, Sangnim Forest', gu: '경남 함양군', at: [35.5245888, 127.7187978],
  poly: boxPts(F, -6.5, 7.2, -4.2, 5), dem: 178.4,
  meta: { r: 9, near: 800, coll: [...[-4.05, -1.55, 1.55, 4.05].flatMap(x => [-2.05, 0, 2.05].map(z => ({ ...box(x - .3, x + .3, z - .3, z + .3), h: 2.7 }))), { ...box(4.8, 6.8, -.55, .55), h: 1.6 }, { ...box(-4.7, -3.1, 4.6, 4.8), h: 1.5 }], plat: [{ ...box(-5.3, 5.3, -3.4, 3.4), h: .2 }] },
  notes: 'Three by two bays, two storeys, hip and gable roof, naturally bent lower posts, railing on four sides, moved from the south gate of the town wall in 1932: https://encykorea.aks.ac.kr/Article/E0062282 . Outline, height and angle from OpenStreetMap (ODbL), taken as the only building of that size in the forest. Front side, bay widths and stair are estimated.',
  note: '함양 상림 숲의 함화루가 휘어진 자연목 기둥 위에 네 면 난간을 두른 2층 누각으로 보이고, 아래로 걸어 지나갈 수 있습니다.',
};
