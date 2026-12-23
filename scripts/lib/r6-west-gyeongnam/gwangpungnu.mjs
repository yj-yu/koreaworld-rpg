// Gwangpungnu in Anui, Hamyang: long two storey pavilion by the stream road, five by two bays.
// Bays and storeys (moved about 10 m back from the road in 2014):
// dh.aks.ac.kr heritage wiki. Outline 18.6 x 9.9 m at the eaves, 9.5 m height and angle: OpenStreetMap (ODbL); place after the aerial view (viewed only).
// The roof form, side of the front, bay widths, stone posts, terrace and stairs are estimated.
import { createLeveled, addBox } from '../leveled-kit.mjs';
import { place, boxPts, at, steps, terrace } from './timber.mjs';
import { pavilion, plankStair } from './pavilion.mjs';
import { ramp } from './temple.mjs';

export const F = { ry: 2.145 };
const Y = .5;
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .85, metal: 0 }, seed: 67 });
  place(L, F, L => {
    const { b, d } = L, xs = [-7.1, -4.35, -1.5, 1.5, 4.35, 7.1], zs = [-2.7, 0, 2.7], yf = 3.5;
    terrace(b, -8.5, 8.5, -4.1, 4.1, -2.6, Y, { course: .5, len: 1.3, hex: 0xa39c8e, cap: 0xb1aa9d, floor: 0xa89e86 });
    steps(b, -1.6, 1.6, 4.1, 6.3, -1.1, Y, 8, 0xaaa395); for (const s of [-1, 1]) addBox(b, s * 1.78 - .16, s * 1.78 + .16, -2, Y + .06, 4.1, 5.1, 0xaaa395), addBox(b, s * 1.78 - .16, s * 1.78 + .16, -2, -.25, 5.1, 6.4, 0xaaa395);
    pavilion(L, { xs, zs, foot: () => Y + 1, ground: () => Y, dressed: true, yf, top: 2.5, X: 9.45, Z: 5.05, rise: 3, r: .21, bend: .03, seed: 17, props: 0, gap: .95, rafters: 1, H: .55, out: .65, lift: .7, ridgeLift: .3, board: [2.4, .85], lower: 0x84452f, wood: 0x84452f, floor: 0x80634a, over: .6, rail: .8, stone: 0xa7a094, nu: 10 });
    for (const x of [-5.7, 5.7]) place(L, { x, z: -5.5, ry: 0 }, L => plankStair(L, 0, 1.1, -.6, 2, Y - .1, yf, 0x7b5d46, 8));
    d.pushQuad(0, [1, yf + 2.4, -3.04], [-1, yf + 2.4, -3.04], [-1, yf + 3.05, -3.2], [1, yf + 3.05, -3.2], 0x23211f, [0, -.2, -1]);
  });
  return { L };
}
const box = (...a) => ({ pts: boxPts(F, ...a) });
export const patch = {
  id: 'hamyang-anui-gwangpungnu', new: true, name: '함양 안의 광풍루', nameEn: 'Gwangpungnu Pavilion, Anui', gu: '경남 함양군', at: [35.6290975, 127.8129367],
  poly: boxPts(F, -9.6, 9.6, -5.4, 5.4), dem: 196.5,
  meta: { r: 13, near: 1000, coll: [...[-7.1, -4.35, -1.5, 1.5, 4.35, 7.1].flatMap(x => [-2.7, 0, 2.7].map(z => ({ ...box(x - .3, x + .3, z - .3, z + .3), h: 3.3 }))), { ...box(-10.7, -10.1, -3.6, 2.6), h: 1 }],
    plat: [{ ...box(-8.5, 8.5, -4.1, 4.1), h: Y }, ramp(boxPts(F, -1.6, 1.6, 4.1, 6.3), at(F, [0, 6.3]), -1.1, at(F, [0, 4.1]), Y)] },
  notes: 'Two storeys, five by two bays, position, moved back from the road in 2014: https://dh.aks.ac.kr/~heritage/wiki/index.php/%ED%95%A8%EC%96%91_%EC%95%88%EC%9D%98_%EA%B4%91%ED%92%8D%EB%A3%A8 . Outline, height and angle from OpenStreetMap (ODbL). Roof form, front side, bay widths, stone posts, terrace, stairs and the row of tablets are estimated.',
  note: '함양 안의면 강변의 광풍루가 정면 다섯 칸, 측면 두 칸의 긴 2층 누각으로 실제 터에 서고, 돌기둥 받침과 계자난간, 단청까지 보입니다.',
};
