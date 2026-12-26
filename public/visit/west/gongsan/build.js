// Before the west gate of Gongsanseong: what the guards wear and carry, a big drum, a board, and in winter a cart with a pan of chestnuts over charcoal.
//   Dress after press photographs of the ceremony: red and blue robes, dark helmets with a tassel, long spears, flags. Cut and patterns are simplified.
import { GUARDS, MANY } from './rules.js';

const RED = 0xa82a26, BLUE = 0x27468a, IRON = 0x34363a, GOLD = 0xc49a3a, WOOD = 0x6b4426, { PI, sin, cos } = Math;
export const DRUM = [6.2, 6.4], BOARD = [6.4, 13.5], CART = [3, 20.5];
export const BOARDS = { guard: { w: 512, h: 320, title: '웅진성 수문병 근무교대식', head: '#5a1f1c', lines: ['4월 말부터 11월 초까지 (6월~8월 쉼)', '토요일, 일요일, 공휴일', '11시  13시  15시', '비 오는 날은 쉽니다'] }, open: { w: 384, h: 220, title: '공산성', head: '#5a1f1c', lines: ['백제의 왕성', '세계유산 백제역사유적지구'] }, cart: { w: 448, h: 150, title: '공주 군밤', head: '#fff3d6', back: '#7a3a1c', frame: false }, price: { w: 256, h: 120, title: '한 봉지 5,000원', head: '#7a3a1c' } };
export const world = (e, x, z) => [e.x + x * cos(e.ry) + z * sin(e.ry), e.z - x * sin(e.ry) + z * cos(e.ry)];

export function build({ K, stage }, e, { winter }) {
  const on = (S, [x, z], yaw = 0) => { const [a, b] = world(e, x, z), y = K.ground(a, b); S.at(a, y, b, e.ry + yaw); return { x: a, y, z: b }; }, spots = {};
  stage.still(S => {
    spots.board = on(S, BOARD); for (const s of [-1, 1]) S.box(WOOD, s * .8, 0, 0, .09, 1.9, .09); S.box(WOOD, 0, .82, 0, 1.66, 1.04, .05); S.board('guard', 0, 1.34, .03, 1.56, .96).board('open', 0, 1.34, -.03, 1.56, .9, { ry: PI });
    spots.drum = on(S, DRUM, PI / 2); if (!winter) { for (const s of [-1, 1]) S.box(WOOD, s * .62, 0, 0, .1, 1.35, .1).box(WOOD, s * .62, 0, 0, .12, .08, .8); S.add(new S.Rod(.48, .48, .62, 18, 1, true), RED, 0, 1.05, 0, { rx: PI / 2 }); for (const s of [-1, 1]) S.add(new S.Disc(.48, 18), 0xdcc8a0, 0, 1.05, s * .312, { ry: s < 0 ? PI : 0 }).add(new S.Hoop(.48, .025, 5, 18), GOLD, 0, 1.05, s * .3); }
    spots.cart = on(S, CART); if (winter) {
      S.box(0x8a5a30, 0, .5, 0, 1.7, .32, .85).box(0x6f4524, 0, .82, 0, 1.78, .05, .92); for (const s of [-1, 1]) S.add(new S.Hoop(.34, .035, 6, 16), IRON, s * .9, .36, 0, { ry: PI / 2 }).add(new S.Rod(.03, .03, 1.35, 6), WOOD, s * .8, 1.5, -.36).add(new S.Rod(.03, .03, 1.35, 6), WOOD, s * .8, 1.5, .36);
      S.box(0xa8322a, 0, 2.16, 0, 1.95, .05, 1.15); for (let i = 0; i < 6; i++) S.box(i % 2 ? 0xf2e6cc : 0xa8322a, -.8 + i * .32, 1.98, .58, .3, .2, .02); S.board('cart', 0, .66, .432, 1.4, .3).board('price', .5, 1.72, .5, .62, .29);
      // the brazier: an iron drum with glowing coals under the pan
      S.add(new S.Rod(.33, .3, .16, 16, 1, true), IRON, -.38, .93, 0).lamp(new S.Disc(.3, 14), -.38, .92, 0, 0xff6a24); for (let i = 0; i < 9; i++) S.add(new S.Rock(.05, 0), 0x3a2620, -.38 + sin(i * 2.4) * .2, .92, cos(i * 2.4) * .2, { ry: i });
      for (let i = 0; i < 5; i++) S.box(0xead9b4, .28 + i * .13, .87, .22, .1, .17, .07); for (let i = 0; i < 24; i++) S.add(new S.Ball(.026, 5, 4), 0x5a2c18, .5 + sin(i * 2.4) * .02 * Math.sqrt(i), .885 + (i < 9 ? .02 : 0), -.14 + cos(i * 2.4) * .02 * Math.sqrt(i), { sy: .75 });
    }
  });
  if (winter) {
    stage.piece('pan', S => { S.add(new S.Rod(.27, .25, .05, 16, 1, true), 0x26272a, 0, 0, 0).add(new S.Disc(.255, 16), 0x2d2e31, 0, -.018, 0, { rx: -PI / 2 }).add(new S.Rod(.014, .014, .5, 5), 0x8a6a48, .5, .02, 0, { rz: PI / 2 }); });
    for (let i = 0; i < MANY; i++) for (const [k, hex] of [['raw', 0x5a2c18], ['done', 0xa8662a], ['burnt', 0x1d1512]]) stage.piece(k + i, S => { S.add(new S.Ball(.031, 7, 5), hex, 0, 0, 0, { sy: .72 }); if (k === 'done') S.box(0xe9c25a, 0, .014, 0, .034, .012, .01); });
  } else for (let i = 0; i < GUARDS; i++) {
    const flag = i > 1 && i % 4 > 1, cloth = i % 4 < 2 ? RED : BLUE;
    stage.piece('held' + i, S => { S.add(new S.Rod(.016, .018, flag ? 2.9 : 2.4, 6), WOOD, 0, flag ? 1.45 : 1.2, 0); if (flag) S.box(cloth, .36, 2.02, 0, .68, .8, .012).box(GOLD, .36, 2.0, 0, .7, .03, .016).box(GOLD, .36, 2.8, 0, .7, .03, .016); else S.add(new S.Rod(.004, .036, .34, 5), 0xb8bdc2, 0, 2.56, 0).add(new S.Rod(.05, .02, .16, 6), RED, 0, 2.34, 0); });
    stage.piece('hat' + i, S => { S.add(new S.Ball(.128, 12, 6, 0, 2 * PI, 0, PI / 2), IRON, 0, 0, 0, { sy: 1.05, sz: 1.12 }).add(new S.Rod(.134, .17, .05, 12, 1, true), IRON, 0, 0, 0, { sz: 1.12 }).add(new S.Hoop(.131, .01, 4, 14), GOLD, 0, .02, 0, { rx: PI / 2, sy: 1.12 }).add(new S.Rod(.006, .01, .12, 5), GOLD, 0, .17, 0).add(new S.Ball(.03, 6, 4), RED, 0, .23, 0); });
  }
  stage.wall(spots.board.x, spots.board.z, 1.7, .2, spots.board.y + 1.8, e.ry); if (winter) stage.wall(spots.cart.x, spots.cart.z, 1.8, .95, spots.cart.y + .9, e.ry); else stage.wall(spots.drum.x, spots.drum.z, .7, 1.3, spots.drum.y + 1.5, e.ry);
  const [px, pz] = world(e, CART[0] - .38, CART[1]); spots.pan = { x: px, y: spots.cart.y + 1.03, z: pz }; const [cx, cz] = world(e, CART[0], CART[1] + 1); spots.buyer = { x: cx, z: cz }; const [sx, sz] = world(e, CART[0], CART[1] - .85); spots.seller = { x: sx, z: sz }; return spots;
}
