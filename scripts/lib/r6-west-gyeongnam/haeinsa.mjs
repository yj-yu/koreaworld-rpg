// Daejeokgwangjeon, main hall of Haeinsa, with its terrace, stair, courtyard pagoda and lantern.
// Position 35.801469, 128.098159 and form (five by four bays, hip and gable roof, double eaves, clustered
// brackets, finished 1818): dh.aks.ac.kr heritage wiki. Outline 33.5 x 23 m at the eaves: OpenStreetMap (ODbL).
// Bay widths, heights, terrace height, stair and the pagoda's and lantern's exact spots are estimated.
import { createLeveled, addStrut } from '../leveled-kit.mjs';
import { place, terrace, steps, boxPts, at, C } from './timber.mjs';
import { hall, squarePagoda, lantern, ramp } from './temple.mjs';

export const F = { ry: -.994 };
const T = 1.5, Y = 2.4;
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: 0 }, seed: 61 });
  place(L, F, L => {
    const { b } = L;
    terrace(b, -18.6, 18.6, -12.6, 15.4, -4.2, T, { course: .95, len: 2.3, hex: 0xa29b8e, cap: 0xb1aa9d, floor: 0xaea692 });
    terrace(b, -15.8, 15.8, -10.6, 10.8, T, Y, { course: .7, len: 2.6, hex: 0xaba497, cap: 0xb7b0a3, floor: 0xb0a998 });
    const stair = (x, w, z0, z1, y0, y1, n) => { steps(b, x - w, x + w, z0, z1, y0, y1, n, 0xaca598); for (const s of [-1, 1]) { const q = x + s * (w + .22); b.pushQuad(0, [q + s * .22, y0 - .8, z1 + .2], [q + s * .22, y0 - .8, z0], [q + s * .22, y1 + .1, z0], [q + s * .22, y0 + .15, z1 + .2], C.granite, [s, 0, 0]); addStrut(b, [q, y0 + .05, z1 + .15], [q, y1 + .05, z0 - .2], .22, 0xb1aa9d); } };
    stair(0, 2.6, 15.4, 22, -2.1, T, 15);
    for (const s of [-1, 1]) stair(s * 13.4, 1.1, 15.4, 21.4, -2.1, T, 13);
    stair(0, 2.4, 10.8, 12.3, T, Y, 4); for (const s of [-1, 1]) stair(s * 10.6, 1, 10.8, 12.3, T, Y, 4);
    const xs = [-13.9, -8.6, -3, 3, 8.6, 13.9], zs = [-8.6, -4.3, 0, 4.3, 8.6];
    hall(L, { xs, zs, y: Y, top: 4.7, r: .34, round: 7, X: 17, Z: 11.7, rise: 6.4, H: 1.3, out: 1.15, per: 2, tiers: 2, gap: 1.8, rafters: 2.6, opt: { bars: 1 }, lift: .75, ridgeLift: .35, ridgeH: .7, board: [3.6, 1.3], sides: { front: 'door', back: ['plaster', 'door', 'door', 'door', 'plaster'], left: ['plaster', 'plaster', 'plaster', 'door'], right: ['door', 'plaster', 'plaster', 'plaster'] } });
    // Courtyard: three storey pagoda of the ninth century (6 m) and the lantern before it.
    squarePagoda(L, 0, 31, -2.45, { base: [[1.9, .3], [1.45, .55], [1.6, .16], [1.2, .7], [1.34, .14]], tiers: [[.72, .85, 1.3, .62], [.6, .32, 1.1, .54], [.5, .28, .92, .5]], finial: 1.1, hex: 0xa59f93 });
    lantern(L, 0, 37.2, -3.1, 3.1, 0xa59f93, 6);
  });
  return { L };
}
const box = (...a) => ({ pts: boxPts(F, ...a) });
export const patch = {
  id: 'hapcheon-haeinsa-daejeokgwangjeon', new: true, name: '합천 해인사 대적광전', nameEn: 'Haeinsa Daejeokgwangjeon Hall', gu: '경남 합천군', at: [35.8013766, 128.0983083],
  poly: boxPts(F, -18.9, 18.9, -13, 23.5), dem: 643.7,
  meta: { r: 42, near: 1400, emissiveNight: 1, coll: [{ ...box(-14.2, 14.2, -8.9, 8.9), h: 15 }, { ...box(-1.9, 1.9, 29.1, 32.9), h: 3 }, { ...box(-.6, .6, 36.6, 37.8), h: .1 }],
    plat: [{ ...box(-18.6, 18.6, -12.6, 15.4), h: T }, { ...box(-15.8, 15.8, -10.6, 10.8), h: Y }, ramp(boxPts(F, -2.6, 2.6, 15.4, 22), at(F, [0, 22]), -2.1, at(F, [0, 15.4]), T), ...[-1, 1].map(s => ramp(boxPts(F, s * 13.4 - 1.1, s * 13.4 + 1.1, 15.4, 21.4), at(F, [s * 13.4, 21.4]), -2.1, at(F, [s * 13.4, 15.4]), T)), ramp(boxPts(F, -2.4, 2.4, 10.8, 12.3), at(F, [0, 12.3]), T, at(F, [0, 10.8]), Y)] },
  notes: 'Position and form (five by four bays, hip and gable roof, clustered brackets, 1818) from https://dh.aks.ac.kr/~heritage/wiki/index.php/%ED%95%A9%EC%B2%9C_%ED%95%B4%EC%9D%B8%EC%82%AC_%EB%8C%80%EC%A0%81%EA%B4%91%EC%A0%84 ; outline and angle from OpenStreetMap (ODbL). Bay widths, heights, terrace, stairs and the places of the courtyard pagoda and lantern are estimated.',
  note: '해인사 대적광전이 장경판전 아래 실제 터에 높은 축대와 돌계단, 다포 팔작지붕의 큰 법당으로 서고, 마당에는 삼층석탑과 석등이 보입니다.',
};
