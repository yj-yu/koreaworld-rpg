// 독자 디자인의 2단 발사체 형상 (나로우주센터 발사대, 발사, 태양계 비행이 같이 씀). 실제 기체를 그대로 본뜨지 않고,
// 1단은 지름 2.9 m 액체 추진제 통, 2단은 지름 2.0 m 로 둔 단순화다. 1단 0 ~ 26.8 m, 2단 25.7(노즐) ~ 37.8 m, 가운데 x z 0, 위 +y.
import { mesh, skin, span, round, outline, lathe, tube, rbox, blob } from './smooth-mesh.mjs';
import { stage1Detail, stage2Detail } from './details.mjs';

const { sin, cos, PI, sqrt } = Math;
const W = 0xeef0f2, DK = 0x2b2f36, RD = 0xc8323c, BL = 0x1f4fa8, SEAM = 0xb4bac1, METAL = 0x9aa3ab, HOT = 0x6b625a, SOOT = 0x15120f;
/** 옆면: 높이마다 반지름 r(y). regions 는 [y, 둘레 0~1] 좌표 (0 은 +x, .25 는 +z) */
const barrel = (M, r, ys, base, regions = [], seg = 64) => skin(M, (y, v) => { const a = v * 2 * PI, q = typeof r === 'function' ? r(y) : r; return [cos(a) * q, y, sin(a) * q]; }, ys, span(0, 1, seg), base, regions);
const belt = (y0, y1, hex) => ({ poly: [[y0, 0], [y1, 0], [y1, 1], [y0, 1]], hex });
const plate = (y, v, h, w, r) => round([[y - h / 2, v - w / r / PI / 4], [y - h / 2, v + w / r / PI / 4], [y + h / 2, v + w / r / PI / 4], [y + h / 2, v - w / r / PI / 4]], .08, r * 2 * PI);
/** 종 모양 노즐: 목에서 출구로 넓어지고 안쪽은 그을림, 바깥에 냉각관 고리 */
function bell(M, y0, y1, r0, r1, hoops) {
  const f = t => r0 + (r1 - r0) * t ** .62, y = t => y1 + (y0 - y1) * t, ts = span(0, 1, 14);
  lathe(M, [...ts.map(t => [f(t), y(t)]), [r1 - .03, y0], ...[...ts].reverse().map(t => [f(t) - .035, y(t)]), [0, y1]], [...ts.slice(1).map(() => HOT), METAL, METAL, ...ts.slice(1).map(() => SOOT), SOOT], { seg: 40, crease: .5 });
  for (const t of span(.12, .94, hoops)) lathe(M, [[f(t) - .005, y(t) - .03], [f(t) + .03, y(t)], [f(t) - .005, y(t) + .03]], METAL, { seg: 40 });
}
export function stage1(fine = false) {
  const M = mesh(), R = 1.45, K = R * 2 * PI;
  bell(M, 0, 1.55, .42, 1.02, 5);
  // 엔진 위쪽: 연소실, 터보펌프, 배관
  lathe(M, [[.42, 1.55], [.5, 1.7], [.5, 2.2]], METAL, { seg: 28 });
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, x = cos(a), z = sin(a); tube(M, [[x * .45, 1.75, z * .45], [x * .85, 1.6, z * .85], [x * .95, 2.1, z * .95]], .07, 0x7d858d, { soft: true, seg: 10 }); bellSmall(M, x * 1.17, z * 1.17, 1.02); }
  // 뒤 치마, 1단 통, 위아래 연결부
  lathe(M, [[1.1, 1.62], [1.3, 1.5], [1.47, 1.6]], [SOOT, DK], { seg: 64 });
  barrel(M, y => (y < 2 ? 1.47 : R), [1.6, 1.8, 2, 2.02, 4, ...span(4, 25, 21).slice(1)], W, [
    belt(1.6, 4, DK), belt(15, 15.5, RD), belt(15.6, 16.1, BL), belt(9.2, 9.22, SEAM), belt(12.98, 13, SEAM), belt(18.4, 18.42, SEAM), belt(21.7, 21.72, SEAM), belt(24.3, 24.32, SEAM), belt(4.4, 4.42, SEAM),
    ...[.05, .62].flatMap(v => [...outline(plate(5.4, v, .9, .7, R), .025, METAL, K), { poly: plate(5.4, v, .1, .12, R), hex: METAL }]), ...[.4, .9].flatMap(v => outline(plate(22.8, v, .7, .55, R), .025, METAL, K)), { poly: plate(20.4, .5, .34, .34, R), hex: DK }, { poly: plate(3.2, .5, .5, .42, R), hex: METAL }]);
  // 통 사이 세로 골(보강재), 치마 볼트 고리
  for (let i = 0; i < 56; i++) { const a = i / 56 * 2 * PI; tube(M, [[cos(a) * R, 13.1, sin(a) * R], [cos(a) * R, 14.9, sin(a) * R]], .028, 0xdfe3e7, { seg: 6, cap: false }); }
  for (const y of [2.05, 3.95]) for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * PI; lathe(M, [[.034, 0], [.026, .026], [0, .03]], METAL, { at: [cos(a) * R, y, sin(a) * R], dir: [cos(a), 0, sin(a)], seg: 6, crease: 0 }); }
  for (const y of [13.05, 14.95, 24.98]) lathe(M, [[R, y - .05], [R + .03, y - .03], [R + .03, y + .03], [R, y + .05]], y > 20 ? DK : W, { seg: 64 });
  // 배선 덮개 두 줄, 연료 주입관, 꼬리날개 4장(작은 안정판)
  for (const a of [PI, 0]) { const x = cos(a) * (R + .05), z = sin(a); tube(M, [[x, 2.2, z], [x, 24.8, z]], .1, W, { seg: 12, flat: [.7, 1.2], up: [1, 0, 0] }); for (const y of span(4, 24, 10)) rbox(M, METAL, [x, y, z], [.18, .05, .3], .02); }
  tube(M, [[cos(2.5) * 1.4, 4.2, sin(2.5) * 1.4], [cos(2.5) * 1.56, 4.5, sin(2.5) * 1.56], [cos(2.5) * 1.56, 12.6, sin(2.5) * 1.56], [cos(2.5) * 1.4, 12.95, sin(2.5) * 1.4]], .085, METAL, { seg: 12 });
  // 단 사이 연결부: 위가 열린 통, 분리면 고리와 분리 볼트, 역추진 로켓
  barrel(M, 1.46, span(25, 26.8, 6), DK, [belt(25.86, 25.9, METAL), ...[0, .25, .5, .75].flatMap(v => outline(plate(25.45, v, .5, .5, 1.46), .02, METAL, K))]);
  lathe(M, [[1.46, 26.8], [1.38, 26.8], [1.38, 25.1], [0, 25.1]], [METAL, SOOT, 0x59626c], { seg: 64 });
  for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; rbox(M, METAL, [cos(a) * 1.44, 26.72, sin(a) * 1.44], [.09, .12, .09], .02); }
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; tube(M, [[cos(a) * 1.52, 25.25, sin(a) * 1.52], [cos(a) * 1.52, 26.2, sin(a) * 1.52]], .09, W, { seg: 12 }); lathe(M, [[.03, 0], [.08, .16]], HOT, { at: [cos(a) * 1.52, 26.2, sin(a) * 1.52], dir: [cos(a) * .3, 1, sin(a) * .3], seg: 12 }); }
  if (fine) stage1Detail(M, R);
  return M;
}
function bellSmall(M, x, z, y) { lathe(M, [[.07, .55], [.09, .4], [.15, .18], [.19, 0], [.17, 0], [.06, .4], [0, .42]], [HOT, HOT, HOT, METAL, SOOT, SOOT], { at: [x, y, z], seg: 18 }); tube(M, [[x, y + .5, z], [x * .95, y + 1, z * .95]], .05, 0x7d858d, { seg: 8 }); }
export function stage2(fine = false) {
  const M = mesh(), K = 2 * PI;
  bell(M, 25.7, 26.75, .2, .72, 4); lathe(M, [[.2, 26.75], [.3, 26.85], [.3, 27.1]], METAL, { seg: 24 });
  // 어댑터(아래가 넓음), 고체 모터 통, 장비칸
  lathe(M, [[1.38, 26.82], [1.45, 26.8], [1.46, 26.9], [1.02, 27.76], [1.0, 27.8]], [METAL, METAL, DK, METAL], { seg: 64 }); lathe(M, [[1.38, 26.82], [.95, 27.6], [0, 27.62]], [SOOT, 0x59626c], { seg: 48 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; tube(M, [[cos(a) * 1.44, 26.98, sin(a) * 1.44], [cos(a) * 1.04, 27.76, sin(a) * 1.04]], .022, 0x4a525b, { seg: 6 }); }
  barrel(M, 1, [27.8, ...span(28, 33, 10)], W, [belt(27.8, 27.95, METAL), belt(30.6, 30.62, SEAM), belt(30.75, 31.0, BL), belt(31.05, 31.12, RD), belt(32.9, 33, METAL),
    ...[.08, .58].flatMap(v => [...outline(plate(29.2, v, .6, .5, 1), .02, METAL, K), { poly: plate(29.2, v, .08, .1, 1), hex: METAL }]), { poly: plate(30.1, .33, .24, .24, 1), hex: DK }]);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, c = cos(a), s = sin(a); rbox(M, 0xc6ccd2, [c * 1.04, 28.35, s * 1.04], [.2, .36, .2], .04); for (const d of [-1, 1]) lathe(M, [[.02, 0], [.05, .1], [.035, .1], [0, .02]], [HOT, METAL, SOOT], { at: [c * 1.08, 28.35 + d * .18, s * 1.08], dir: [c * .4, d, s * .4], seg: 10 }); }
  // 위성 덮개: 부드러운 코, 두 쪽이 갈라지는 선과 걸쇠
  const top = y => { const t = Math.min(1, Math.max(0, (y - 33.6) / 4.16)); return Math.max(.0005, sqrt(Math.max(0, 1 - t ** 1.75)) * (1 - .08 * t * t)); }, ys = [33, 33.3, 33.6, ...span(0, 1, 22).slice(1).map(t => 33.6 + 4.16 * (1 - (1 - t) ** 1.7))];
  barrel(M, top, ys, W, [...[.115, .615].map(v => ({ poly: [[33.02, v - .0035], [33.02, v + .0035], [37.5, v + .0035], [37.5, v - .0035]], hex: METAL })), ...outline(plate(33.75, .37, .5, .45, 1), .02, METAL, K), belt(33.0, 33.04, METAL), belt(37.45, 37.76, DK)]);
  for (const y of span(33.3, 36, 5)) for (const v of [.115, .615]) { const a = v * 2 * PI, r = top(y); rbox(M, METAL, [cos(a) * r, y, sin(a) * r], [.09, .1, .09], .02); }
  if (fine) stage2Detail(M);
  return M;
}
