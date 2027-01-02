// The swing: two tall posts with a crossbar, ropes and a board, the pole with the bell, a board with the hours. Swings along z, forward is +z.
//   Its place is an estimate: the open ground between Wolmaejip (houses of the map at the south-west corner) and the pond.
import { BELL, BOARD, POSTS, ROPE, lift } from './rules.js';

export const SWING = [35352, 240079], BOARD_AT = [35355.4, 240074.5];
export const BOARDS = { swing: { w: 512, h: 300, title: '그네', head: '#7a2a3a', lines: ['발판이 가장 낮은 곳을 지날 때', '무릎을 굽혀 구르면 높이 올라갑니다', '앞에 달린 방울을 발로 차 보세요', '한 번에 한 사람씩'] }, open: { w: 448, h: 260, title: '광한루원', head: '#7a2a3a', lines: ['11월~3월 08:00 ~ 20:00', '4월~10월 08:00 ~ 21:00', '어른 4,000원', '2026년까지 저녁 6시부터 무료'] } };
const WOOD = 0x6d4527, ROPES = 0xd9c79a, IRON = 0x3a3a3c, RED = 0xb8322f, { PI, sin, cos } = Math;

export function build({ K, stage }) {
  const [x, z] = SWING, y = K.ground(x, z), top = y + BOARD + ROPE, bell = { x, y: y + BOARD + lift(BELL) + .25, z: z + ROPE * sin(BELL) + .35 };
  stage.still(S => {
    S.at(x, y, z); for (const s of [-1, 1]) { S.post(WOOD, s * 1.75, -.3, 0, .16, .12, POSTS + .3, 9); for (const k of [-1, 1]) S.add(new S.Rod(.07, .09, 3.3, 7), WOOD, s * 1.75, 1.5, k * .62, { rx: -k * .4 }); S.box(0x9a958b, s * 1.75, -.1, 0, .7, .24, .7); }
    S.add(new S.Rod(.1, .1, 4.1, 9), WOOD, 0, BOARD + ROPE + .06, 0, { rz: PI / 2 }); for (const s of [-1, 1]) S.add(new S.Hoop(.13, .025, 5, 10), IRON, s * .3, BOARD + ROPE, 0, { ry: PI / 2 });
    // sand below, and the pole that carries the bell over the way of the feet
    S.box(0xc8b68c, 0, -.03, .3, 2.6, .05, 5.4); S.at(x, y, bell.z); S.post(WOOD, -1.7, -.3, .1, .08, .05, bell.y - y + 1.3, 7).add(new S.Rod(.035, .045, 1.8, 6), WOOD, -.85, bell.y - y + .85, .1, { rz: PI / 2 });
    const [bx, bz] = BOARD_AT, by = K.ground(bx, bz); S.at(bx, by, bz, PI / 5); for (const s of [-1, 1]) S.box(WOOD, s * .7, 0, 0, .08, 1.7, .08); S.box(WOOD, 0, .8, 0, 1.44, .86, .05); S.board('swing', 0, 1.23, .03, 1.36, .78).board('open', 0, 1.23, -.03, 1.36, .78, { ry: PI });
  });
  // ropes and board hang from the middle of the crossbar; the bell from its string
  stage.piece('ropes', S => { for (const s of [-1, 1]) S.add(new S.Rod(.018, .018, ROPE, 5), ROPES, s * .3, -ROPE / 2, 0); S.box(WOOD, 0, -ROPE - .04, 0, .74, .05, .24); for (const s of [-1, 1]) S.add(new S.Rod(.024, .024, .3, 5), RED, s * .3, -ROPE + 1.35, 0); });
  stage.piece('bell', S => { S.add(new S.Rod(.006, .006, .5, 3), ROPES, 0, -.25, 0).add(new S.Ball(.085, 10, 7), 0xc79a35, 0, -.57, 0).add(new S.Hoop(.086, .012, 4, 12), 0x8d6a1e, 0, -.57, 0, { rx: PI / 2 }); for (let i = 0; i < 4; i++) S.box([RED, 0x2f5fa8][i % 2], (i - 1.5) * .035, -.95, 0, .02, .3, .004); });
  // Model the feet and tall posts separately so the 14 cm bases are a step.
  for (const side of [-1, 1]) {
    const px = x + side * 1.75;
    stage.wall(px, z, .7, .7, y + .14);
    stage.wall(px, z, .3, .3, y + POSTS, 0, { walkableRoof: true });
  }
  stage.wall(x, z, 4.1, .2, top + .16, 0, { low: top - .04, walkableRoof: true });
  stage.wall(x - 1.7, bell.z + .1, .16, .16, bell.y + 1, 0, { walkableRoof: true });
  stage.wall(x - .85, bell.z + .1, 1.8, .09, bell.y + .895, 0, { low: bell.y + .805, walkableRoof: true });
  stage.wall(...BOARD_AT, 1.48, .08, K.ground(...BOARD_AT) + 1.7, PI / 5);
  return { x, y, z, top, bell, foot: a => [y + BOARD + ROPE * (1 - cos(a)), z + ROPE * sin(a)] };
}
