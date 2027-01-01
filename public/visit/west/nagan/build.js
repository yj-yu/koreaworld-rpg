// The work on the thatch: the place for weaving beside the house, heaps of straw, a ladder, the mats that go up and lie on the roof row by row.
//   The roof below them is the one public/props/hanok-roofs.js draws. Heaps, ladder, spot and board are an estimate after press photographs of the work.
import { ROWS, over, roofHeight } from './rules.js';

const FRESH = [0xc7ab68, 0xb99c5a, 0xd2ba7c], ROPE = 0xb58f45, WOOD = 0x7b5a38, { sin, cos, PI, hypot, atan2 } = Math;
export const BOARDS = { work: { w: 512, h: 300, title: '이엉 잇기', head: '#5a4420', lines: ['해마다 추수가 끝나면 새 볏짚으로', '이엉을 엮어 지붕을 새로 입니다', '처마에서 용마루 쪽으로 한 줄씩', '마지막에 용마름을 덮습니다'] }, open: { w: 448, h: 260, title: '낙안읍성', head: '#5a4420', lines: ['11월~1월 09:00 ~ 17:30', '5월~9월 08:30 ~ 18:30', '그 밖의 달 09:00 ~ 18:00', '어른 4,000원'] } };

/** where the weavers sit: before the worked side, clear of the eaves */
export const yard = (r, side) => ({ mat: over(r, -1.2, side * (r.B + 1.9)), heap: over(r, r.long - 1, side * (r.B + 1.5)), board: over(r, -r.long + .3, side * (r.B + 1.6)), ladder: over(r, r.long * .35, side * (r.B + .45)) });

export function build({ K, stage }, r, side, top) {
  const spots = yard(r, side), at = (S, [x, z], yaw = 0) => { const y = K.ground(x, z); S.at(x, y, z, r.yaw + yaw); return y; }, turn = side > 0 ? 0 : PI;
  stage.still(S => {
    // the mat of old sacks to sit on, bundles of straw round it
    at(S, spots.mat); S.box(0x8d7a55, 0, -.02, 0, 3.2, .075, 1.9); for (let i = 0; i < 7; i++) S.add(new S.Rod(.12, .15, .95, 7), FRESH[i % 3], -1.9 - i % 2 * .32, .14 + (i > 4 ? .26 : 0), -.7 + (i % 5) * .34, { rz: PI / 2, ry: .1 * i });
    at(S, spots.heap); for (let i = 0; i < 16; i++) { const k = i < 7 ? 0 : i < 12 ? 1 : i < 15 ? 2 : 3; S.add(new S.Rod(.17, .2, 1.15, 7), FRESH[i % 3], 0, .18 + k * .3, (i - [0, 7, 12, 15][k] - (3 - k * .9)) * .36, { rz: PI / 2, ry: .06 * sin(i * 3) }).add(new S.Rod(.186, .186, .05, 7, 1, true), ROPE, .1, .18 + k * .3, (i - [0, 7, 12, 15][k] - (3 - k * .9)) * .36, { rz: PI / 2 }); }
    // the ladder leans on the eaves
    const [lx, lz] = spots.ladder, ly = K.ground(lx, lz), H = top - ly + .5, lean = .22; S.at(lx, ly, lz, r.yaw + turn); for (const s of [-1, 1]) S.add(new S.Box(.06, H / cos(lean), .06), WOOD, s * .24, H / 2, .32 - H * Math.tan(lean) / 2 + .1, { rx: -lean }); for (let i = 1; i < H / .32; i++) S.box(WOOD, 0, i * .32, .42 - i * .32 * Math.tan(lean), .46, .04, .04);
    at(S, spots.board, turn); for (const s of [-1, 1]) S.box(WOOD, s * .7, 0, 0, .08, 1.7, .08); S.box(WOOD, 0, .8, 0, 1.44, .86, .05); S.board('work', 0, 1.23, .03, 1.36, .78).board('open', 0, 1.23, -.03, 1.36, .78, { ry: PI });
  });
  // one piece for each row on the roof: a strip that follows the slope, with a ragged lower edge
  const v0 = r.B, step = r.B / ROWS;
  for (let i = 0; i < ROWS; i++) stage.piece('row' + i, S => {
    const lo = v0 - i * step, hi = lo - step * 1.12, half = r.A - (r.B - lo) - .06, n = Math.max(4, Math.round(half * 2 / .55)), w = half * 2 / n, y0 = roofHeight(r, 0, lo), y1 = roofHeight(r, 0, hi), L = hypot(lo - hi, y1 - y0), tip = atan2(y1 - y0, lo - hi);
    for (let k = 0; k < n; k++) { const long = L * (1.02 + .1 * sin(k * 7 + i)); S.add(new S.Box(w * .98, .075, long), FRESH[(k * 5 + i) % 3], -half + (k + .5) * w, (y0 + y1) / 2 + .1 + .012 * sin(k * 3), side * ((lo + hi) / 2 + (long - L) / 2), { rx: side * tip }); }
    S.add(new S.Rod(.014, .014, half * 2, 4), ROPE, 0, y0 + (y1 - y0) * .7 + .15, side * (lo - (lo - hi) * .7), { rz: PI / 2 });
  });
  // the mat that grows under the hands (a metre long, stretched), the roll, the roll that is carried up
  const weave = S => { for (let i = 0; i < 9; i++) S.add(new S.Rod(.03, .045, .62, 5), FRESH[i % 3], (i + .5) / 9, .04, .1, { rx: PI / 2 }); S.add(new S.Rod(.016, .016, 1, 4), ROPE, .5, .08, -.12, { rz: PI / 2 }); };
  stage.piece('mat', weave).piece('mat2', weave); const roll = S => { S.add(new S.Rod(.23, .23, .72, 10), FRESH[1], 0, 0, 0, { rz: PI / 2 }); for (const s of [-1, 1]) S.add(new S.Rod(.236, .236, .04, 10, 1, true), ROPE, s * .2, 0, 0, { rz: PI / 2 }).add(new S.Disc(.23, 10), FRESH[0], s * .361, 0, 0, { ry: s * PI / 2 }); };
  stage.piece('roll', roll).piece('lift', roll);
  const y = K.ground(...spots.mat);
  stage.wall(...spots.mat, 3.2, 1.9, y + .055, r.yaw);
  stage.wall(...spots.heap, 1.2, 2.4, K.ground(...spots.heap) + .8, r.yaw);
  stage.wall(...spots.board, 1.48, .08, K.ground(...spots.board) + 1.7, r.yaw + turn);
  return { ...spots, y };
}
