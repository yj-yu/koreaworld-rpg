// Daeungjeon, main hall of Ssanggyesa in Hadong, on its three step natural stone terrace.
// Five by three bays, clustered brackets, hip and gable roof, tall plain columns, props under the
// four corners, lattice doors: https://encykorea.aks.ac.kr/Article/E0034083 .
// Outline 21 x 14 m at the eaves and angle: OpenStreetMap (ODbL). Heights, bay widths, terrace steps and stair are estimated.
import { createLeveled, addStrut, edge } from '../leveled-kit.mjs';
import { place, masonry, terrace, steps, boxPts, at, C } from './timber.mjs';
import { hall, lantern, cornerProps, ramp } from './temple.mjs';

export const F = { ry: .148 };
const Y = 1.7, A = .75, B = -.95, G = -2.6, S0 = 11, S1 = 20.2, GY = -4.2;
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .84, metal: 0 }, seed: 62 });
  place(L, F, L => {
    const { b } = L, cap = 0xa8a192;
    // Three steps of rough field stone, each set back, then the dressed podium.
    const step = (w, z, back, y0, y1, seed) => {
      for (const [p, q] of [[[-w, z], [w, z]], [[w, z], [w, back]], [[-w, back], [-w, z]]]) masonry(b, edge(p, q, -1), { y0, y1: y1 - .02, course: .62, len: 1.15, hex: 0x99917f, vary: .2, seed, joint: 0x57524a });
      b.pushQuad(0, [-w, y1, back], [-w, y1, z], [w, y1, z], [w, y1, back], cap, [0, 1, 0]);
    };
    step(14.4, 17.4, 5, -9, G, 7); step(13.6, 14.2, 5, G, B, 8); step(12.8, 11, -8.2, B, A, 9);
    b.pushQuad(0, [-12.8, -4, -8.2], [12.8, -4, -8.2], [12.8, A, -8.2], [-12.8, A, -8.2], 0x8d8575, [0, 0, -1]);
    terrace(b, -9.7, 9.7, -6, 6.2, A, Y, { course: .4, len: 1.6, hex: 0xa59e91, cap: 0xb1aa9d, floor: 0xaca593 });
    // Long central stair over the steps, then the short one of the podium.
    steps(b, -2.1, 2.1, S0, S1, GY, A, 17, 0xaaa395); steps(b, -1.6, 1.6, 6.2, 7.7, A, Y, 4, 0xaaa395);
    for (const s of [-1, 1]) { const q = s * 2.32, up = s * 2.54; b.pushQuad(0, [up, GY - 2, S1 + .2], [up, GY - 2, S0], [up, A + .1, S0], [up, GY + .15, S1 + .2], C.granite, [s, 0, 0]); addStrut(b, [q, GY + .05, S1 + .2], [q, A + .05, S0 - .2], .22, 0xb1aa9d); addStrut(b, [s * 1.75, A + .05, 7.8], [s * 1.75, Y + .02, 6.1], .15, 0xb1aa9d); }
    const xs = [-7.9, -4.95, -1.75, 1.75, 4.95, 7.9], zs = [-4.4, -1.6, 1.6, 4.4];
    const R = hall(L, { xs, zs, y: Y, top: 4.05, r: .26, round: 7, X: 10.7, Z: 7.2, rise: 4.4, H: 1.15, out: .92, per: 1, tiers: 3, gap: .95, rafters: 1.1, lift: .72, ridgeLift: .28, ridgeH: .55, board: [2.5, .95], sides: { front: 'door', back: ['plaster', 'plank', 'plank', 'plank', 'plaster'], left: ['plaster', 'plaster', 'door'], right: ['door', 'plaster', 'plaster'] } });
    cornerProps(L, 9.15, 5.65, Y - .75, R.ye + .55);
    lantern(L, -5.2, 21.5, -5.6, 2.9, 0xa8a297);
  });
  return { L };
}
const box = (...a) => ({ pts: boxPts(F, ...a) });
export const patch = {
  id: 'hadong-ssanggyesa-daeungjeon', new: true, name: '하동 쌍계사 대웅전', nameEn: 'Ssanggyesa Daeungjeon Hall', gu: '경남 하동군', at: [35.2331827, 127.6496411],
  poly: boxPts(F, -14, 14, -8, 21), dem: 187.4,
  meta: { r: 27, near: 1200, emissiveNight: 1, coll: [{ ...box(-8.2, 8.2, -4.7, 4.7), h: 12 }],
    plat: [{ ...box(-12.8, 12.8, -8.2, 11), h: A }, { ...box(-9.7, 9.7, -6, 6.2), h: Y }, { ...box(-13.6, 13.6, 11, 14.2), h: B }, { ...box(-14.4, 14.4, 14.2, 17.4), h: G }, ramp(boxPts(F, -2.1, 2.1, S0, S1), at(F, [0, S1]), GY, at(F, [0, S0]), A), ramp(boxPts(F, -1.6, 1.6, 6.2, 7.7), at(F, [0, 7.7]), A, at(F, [0, 6.2]), Y)] },
  notes: 'Five by three bays, clustered brackets, hip and gable roof, corner props and a three step natural stone terrace: https://encykorea.aks.ac.kr/Article/E0034083 . Outline and angle from OpenStreetMap (ODbL). Heights, bay widths, terrace steps, stair and the lantern are estimated.',
  note: '하동 쌍계사 대웅전이 실제 터에 3단 자연석 축대와 긴 돌계단 위의 다포 팔작지붕 법당으로 서고, 추녀를 받친 활주와 단청까지 보입니다.',
};
