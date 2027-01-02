// The bowls at the feet of the towers of Tapsa, the place for a small tower, a board. Local metres of the landmark; positions follow its towers, the bowls
// themselves are an estimate after press photographs (white bowls in rows on flat stones below the towers).
import { BOWLS, STONES, stoneSize } from './rules.js';

// towers of the lower yard in the model that stand clear of the mapped path: [x, z of the side that looks to the yard, width]
export const FEET = [[-.9, 16.95, 2.4], [1, 22.4, 2.0], [-3.4, 19.65, 1.8], [-1.8, 26.8, 2.1], [-2.6, 33.65, 1.8]];
export const OWN = [3.2, 24.6], CAIRN = [4.6, 29.2], BOARD = [2.2, 19.2];
export const BOARDS = { ice: { w: 512, h: 320, title: '역고드름', head: '#28465e', lines: ['추운 밤 그릇의 물은 가장자리부터 업니다', '얼음이 남은 물을 밀어 올려', '구멍으로 솟은 물이 대롱처럼 자랍니다', '영하 7도 안팎의 밤에 가장 잘 생깁니다'] }, open: { w: 384, h: 220, title: '마이산 탑사', head: '#28465e', lines: ['08:00 ~ 18:30', '어른 3,000원', '돌탑에 손대지 마세요'] } };
const GREY = [0x8d8982, 0x7a766f, 0x9b968c, 0x6f6c68], RIM = 0xf1efe8, ROW = 3;
export const turned = (e, x, z) => [e.x + x * Math.cos(e.ry) + z * Math.sin(e.ry), e.z - x * Math.sin(e.ry) + z * Math.cos(e.ry)];

export function build({ K, stage }, e) {
  const spot = (x, z) => { const [a, b] = turned(e, x, z); return { x: a, y: K.ground(a, b), z: b }; }, bowls = [];
  const bowl = (S, q, k) => { S.at(q.x, q.y, q.z).post(RIM, 0, 0, 0, .045, .105, .075, 12).add(new S.Disc(.092, 12), k ? 0xcfe0e6 : 0x31474d, 0, .068, 0, { rx: -Math.PI / 2 }); };
  stage.still(S => {
    FEET.forEach(([x, z, w], i) => {
      const n = BOWLS / FEET.length, slab = spot(x, z + .28); S.at(slab.x, slab.y, slab.z, e.ry).box(GREY[i % 4], 0, -.12, 0, w * .62, .2, .42);
      stage.wall(slab.x, slab.z, w * .62, .42, slab.y + .08, e.ry);
      for (let k = 0; k < n; k++) { const q = spot(x + (k % ROW - (ROW - 1) / 2) * w * .19, z + (k < ROW ? .18 : .38)); q.y = slab.y + .08; bowls.push(q); }
    });
    const own = spot(...OWN); S.at(own.x, own.y, own.z, e.ry).box(GREY[0], 0, -.1, 0, .7, .36, .5); own.y += .26; bowls.own = own;
    stage.wall(own.x, own.z, .7, .5, own.y, e.ry);
    const cairn = spot(...CAIRN); S.at(cairn.x, cairn.y, cairn.z, e.ry).box(GREY[2], 0, -.1, 0, .62, .42, .52); cairn.y += .32; bowls.cairn = cairn;
    stage.wall(cairn.x, cairn.z, .62, .52, cairn.y, e.ry);
    for (let i = 0; i < 14; i++) S.add(new S.Rock(.07 + i % 4 * .018, 0), GREY[i % 4], .55 + Math.sin(i * 2.4) * .22, -.28, Math.cos(i * 2.4) * .24, { ry: i, sy: .6 });
    const b = spot(...BOARD); S.at(b.x, b.y, b.z, e.ry); for (const s of [-1, 1]) S.box(0x4a3a2a, s * .66, 0, 0, .08, 1.7, .08); S.box(0x4a3a2a, 0, .78, 0, 1.36, .88, .05);
    S.board('ice', 0, 1.22, .03, 1.28, .8); S.board('open', 0, 1.22, -.03, 1.28, .8, { ry: Math.PI }); bowls.board = b;
  });
  const cold = K.G().weather?.liveData?.tempC < 1; stage.still(S => { for (const q of bowls) bowl(S, q, cold); });
  // moving pieces: spikes of ice (a metre tall, scaled), the bowl of the player, the stones of the small tower
  const spike = S => { let y = 0, x = 0; for (const [h, r0, r1, lean] of [[.34, .055, .04, .02], [.33, .04, .026, .05], [.33, .026, .006, .09]]) { S.add(new S.Rod(r1, r0, h, 7), 0xdcebf2, x, y + h / 2, 0, { rz: -lean }); y += h; x += h * lean; } };
  for (let i = 0; i < 3; i++) stage.piece('spike' + i, spike); stage.piece('ownSpike', spike);
  for (const [k, ice] of [['ownWater', 0], ['ownIce', 1]]) stage.piece(k, S => S.post(RIM, 0, 0, 0, .05, .12, .085, 12).add(new S.Disc(.106, 12), ice ? 0xd4e4ea : 0x2f4a52, 0, .077, 0, { rx: -Math.PI / 2 }));
  for (let i = 0; i < STONES; i++) stage.piece('stone' + i, S => S.add(new S.Rock(stoneSize(i), 1), GREY[i % 4], 0, stoneSize(i) * .36, 0, { sy: .4, sx: 1.1 + i % 3 * .1, ry: i }));
  stage.wall(bowls.board.x, bowls.board.z, 1.4, .08, bowls.board.y + 1.7, e.ry); return bowls;
}
