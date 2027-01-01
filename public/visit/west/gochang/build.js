// What stands at the north gate for the walk round the wall: the pile of stones, a board, two flights of steps up the earth bank behind the wall.
//   Local metres of the landmark (its pivot is the gate, +z outside). The steps are an estimate: visitors do go up beside the gate, their form is not surveyed.
import { turned } from './wall.js';

const STONES = [0x8b857a, 0x77726a, 0x9a9184, 0x6d6a66, 0xa39b8c], TOP = 4.43, FOOT = -8.6, HEAD = -2.35, WIDE = 2.3;
export const PILE = [7.4, -9.6], STAIRS = [-14.5, 14.5], BOARD = [5.1, -10.6];
export const BOARDS = { rules: { w: 512, h: 320, title: '답성놀이', head: '#23402f', lines: ['손바닥만 한 돌을 머리에 이고 성을 밟습니다', '한 바퀴 다릿병이 낫고', '두 바퀴 병 없이 오래 살고', '세 바퀴 극락에 간다고 전합니다', '다 돌면 돌을 성 입구에 쌓아 둡니다'] }, hours: { w: 320, h: 200, title: '고창읍성', head: '#23402f', lines: ['05:00 ~ 22:00', '어른 3,000원', '둘레 1,684 m'] } };

/** e: the landmark { x, y, z, ry }. ground(x, z): height of the terrain. Adds the shapes and gives the floors of the two flights */
export function build(stage, e, ground) {
  const at = (x, z) => { const [a, b] = turned(x, z, e.ry); return [e.x + a, e.z + b]; }, low = (x, z) => ground(...at(x, z)) - e.y, floors = [];
  stage.still(S => {
    S.at(e.x, e.y, e.z, e.ry);
    for (const x of STAIRS) {
      const y0 = Math.min(TOP - 1, low(x, FOOT)), n = Math.ceil((TOP - y0) / .2), rise = (TOP - y0) / n, run = (HEAD - FOOT) / n;
      for (let i = 0; i < n; i++) S.box(STONES[(i * 3 + (x > 0)) % 5], x, y0 + (i + 1) * rise - .34, FOOT + (i + .5) * run, WIDE, .34, run + .05);
      for (const s of [-1, 1]) S.add(new S.Box(.32, .5, Math.hypot(HEAD - FOOT, TOP - y0)), STONES[1], x + s * (WIDE / 2 + .14), (TOP + y0) / 2 - .05, (HEAD + FOOT) / 2, { rx: -Math.atan2(TOP - y0, HEAD - FOOT) });
      const [ax, az] = turned(x, FOOT, e.ry), [bx, bz] = turned(x, HEAD, e.ry), L = HEAD - FOOT, k = (TOP - y0) / L, w = WIDE / 2;
      floors.push({ pts: [[x - w, FOOT], [x + w, FOOT], [x + w, HEAD - .1], [x - w, HEAD - .1]].map(p => turned(...p, e.ry)), slope: [y0 + rise * .5, k * (bz - az) / L, -az, k * (bx - ax) / L, -ax] });
    }
    // the pile: about forty stones, larger ones below
    const py = low(...PILE); for (let i = 0; i < 40; i++) { const ring = i < 18 ? 0 : i < 30 ? 1 : i < 37 ? 2 : 3, a = i * 2.4, r = [.72, .5, .26, .08][ring] * (.8 + .2 * Math.sin(i * 5)), s = .15 - ring * .02; S.add(new S.Rock(s, 0), STONES[i % 5], PILE[0] + Math.sin(a) * r, py + .06 + ring * .13, PILE[1] + Math.cos(a) * r, { ry: i, rx: i * .7, sy: .62 }); }
    const by = low(...BOARD); for (const s of [-1, 1]) S.box(0x4a3526, BOARD[0] + s * .82, by, BOARD[1], .09, 1.95, .09); S.box(0x4a3526, BOARD[0], by + .82, BOARD[1], 1.72, 1.06, .05).box(0x4a3526, BOARD[0], by + 1.92, BOARD[1], 1.95, .07, .3);
    S.board('rules', BOARD[0], by + 1.35, BOARD[1] - .03, 1.6, 1.0, { ry: Math.PI }); S.board('hours', BOARD[0], by + 1.35, BOARD[1] + .03, 1.6, 1.0);
  });
  const [px, pz] = at(...PILE), [bx, bz] = at(...BOARD); stage.wall(px, pz, 1.3, 1.3, e.y + low(...PILE) + .5, e.ry).wall(bx, bz, 1.8, .2, e.y + low(...BOARD) + 1.9, e.ry);
  return { pile: { x: px, z: pz, y: e.y + low(...PILE) }, board: { x: bx, z: bz }, stairs: STAIRS.map(x => { const [a, b] = at(x, FOOT - .6); return { x: a, z: b }; }), floors };
}

/** one stone for the head, flat below */
export function headStone(S, i = 0) { S.add(new S.Rock(.105, 1), STONES[i % 5], 0, .04, 0, { sy: .5, sx: 1.1, ry: i }); }
