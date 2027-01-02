// Rails, sleepers and gravel between the houses of Gyeongam-dong, and what stands along the walls: painted boards, plants in tubs, benches, goods on tables,
// the stand with the coal briquette. No shop has its real name; the boards only say what there is. Everything beside the track is drawn by eye.
import { GAUGE, LENGTH, at } from './rules.js';

const { PI, sin, cos } = Math, RUST = 0x6b4a36, HEAD = 0x8f8a84, TIMBER = [0x5b4838, 0x67523f, 0x4f4034], GRAVEL = [0x8c877d, 0x817c73, 0x969086], LEAF = [0x4d6b3a, 0x5f7d42, 0x3f5a34], TUB = [0x9a4a32, 0x2f5c7a, 0xc7b48a, 0x6f6f6b];
const board = (title, back, head, w = 224, h = 56) => ({ w, h, title, back, head, frame: false });
export const BOARDS = {
  story: { w: 356, h: 224, title: '경암동 철길마을', head: '#33475a', lines: ['1944년 신문용지 원료를 나르려고 놓은 길', '공장에서 옛 군산역까지 2.5 km', '집 사이를 시속 10 km로 지나던 기차는', '2008년에 멈추었습니다', '사는 분들이 계시니 조용히 걸어 주세요'] },
  a: board('추억의 문방구', '#f1d36b', '#7a2320'), b: board('옛날 교복 빌려 드려요', '#22304a', '#f4ead0'), c: board('달고나 뽑기', '#c9502e', '#fff3d6'), d: board('쫀드기 구이', '#f4ead0', '#7a2320'), e: board('흑백 사진', '#1f1f1f', '#eeeeee'), f: board('철길 옆 찻집', '#4f6b52', '#f6f0dc'), g: board('딱지 구슬 팽이', '#3f7a8a', '#fff8e4'), price: { w: 160, h: 56, title: '달고나 3,000원', head: '#7a2320', frame: false }, slow: { w: 96, h: 96, title: '멈춤', lines: ['기차가 오면', '비켜 서세요'], back: '#f2c230', head: '#1c1c1c' },
};
export const STAND = { s: 160.5, off: -1.72 }, STORY = { s: 249, off: -1.35 };

/** wall(s, side): metres from the middle of the track to the wall on that side (side -1 north), Infinity where it is open */
export function build({ K, stage }, wall) {
  const spots = {}, on = (S, s, off, yaw = 0) => { const p = at(s, off), y = K.ground(p.x, p.z); S.at(p.x, y, p.z, p.yaw + yaw); return { x: p.x, y, z: p.z, yaw: p.yaw + yaw }; };
  // Use the same local axes as S.at. Rail joints, tables and benches turn with the track.
  function top(p, x, z, w, d, h) {
    const c = cos(p.yaw), s = sin(p.yaw);
    stage.wall(p.x + c * x + s * z, p.z + c * z - s * x, w, d, p.y + h, p.yaw);
  }
  stage.still(S => {
    // gravel, sleepers every 65 cm (every other one sunk in it), two rails of five metre pieces
    for (let s = 2.5; s < LENGTH; s += 5) {
      const w = 2 * Math.min(1.35, wall(s, -1) - .08, wall(s, 1) - .08), p = on(S, s, 0);
      S.slab(GRAVEL[Math.round(s) % 3], 0, -.05, 0, 5.05, .075, w, true);
      for (const k of [-1, 1]) {
        const z = k * GAUGE / 2;
        S.slab(RUST, 0, .03, z, 5.02, .1, .06, true).slab(HEAD, 0, .13, z, 5.02, .018, .066, true);
        top(p, 0, z, 5.02, .066, .148);
      }
    }
    for (let i = 0, s = .4; s < LENGTH; i++, s += .65) { on(S, s, 0); S.slab(TIMBER[i % 3], 0, i % 2 ? -.02 : 0, 0, .2, .055, 2.05 + .1 * sin(i * 5)); }
    // along the walls: a thing every few metres where there is room for it and for a walker
    let shop = 0; for (let i = 0, s = 6; s < LENGTH - 5; i++, s += 3.4) for (const side of [-1, 1]) {
      const room = wall(s, side), r = .5 + .5 * sin(i * 12.9 + side * 4.7); if (room > 3.2 || Math.abs(s - STAND.s) < 3 && side < 0 || Math.abs(s - STORY.s) < 2 && side < 0) continue; const face = side < 0 ? 0 : PI;
      if (i % 4 === (side < 0 ? 0 : 2) && shop < 14) {
        const p = on(S, s, side * (room - .04), face);
        S.board('abdefg'[shop++ % 6], 0, 2.35, .03, 1.9, .475);
        S.box(0x3b332c, 0, 2.1, 0, 1.96, .5, .05);
        if (room > 1.5) {
          S.box(0x8a6a48, 0, .72, .26, 1.5, .04, .42);
          top(p, 0, .26, 1.5, .42, .76);
          for (const k of [-1, 1]) S.box(0x6b5038, k * .66, 0, .26, .05, .72, .36);
          for (let k = 0; k < 9; k++) S.box([0xd8463a, 0xf0c33c, 0x3468b8, 0x57a05a, 0xe58aa0][(k * 3 + i) % 5], -.62 + k * .155, .76, .18 + k % 2 * .16, .11, .05 + k % 3 * .04, .1);
        }
      } else if (room > 1.32 && r > .35) {
        const p = on(S, s, side * (room - .2), face), n = 1 + (i + (side > 0)) % 3;
        for (let k = 0; k < n; k++) {
          const x = (k - (n - 1) / 2) * .36;
          S.post(TUB[(i + k) % 4], x, 0, 0, .1, .14, .24, 8);
          S.add(new S.Rock(.15 + .04 * sin(k * 5 + i), 0), LEAF[(i + k) % 3], x, .36, 0, { ry: k, sy: 1.1 });
          top(p, x, 0, .28, .28, .24);
        }
      } else if (room > 1.45) {
        const p = on(S, s, side * (room - .24), face);
        S.box(0x7a5c40, 0, .4, 0, 1.3, .05, .34);
        for (const k of [-1, 1]) S.box(0x5d4630, k * .55, 0, 0, .06, .4, .3);
        top(p, 0, 0, 1.3, .34, .45);
      }
    }
    spots.story = on(S, STORY.s, STORY.off); for (const k of [-1, 1]) S.box(0x44484c, k * .62, 0, 0, .06, 1.9, .06); S.box(0x44484c, 0, 1.0, 0, 1.3, .82, .03); S.board('story', 0, 1.41, .02, 1.26, .78);
    const sign = on(S, 3, -1.3, PI / 2); S.post(0xe8e4da, 0, 0, 0, .03, .03, 2.1, 6); S.board('slow', 0, 2.1, .035, .56, .56).board('slow', 0, 2.1, -.035, .56, .56, { ry: PI }); spots.sign = sign;
    // the stand: a low table with a briquette stove, ladles, a board
    spots.stand = on(S, STAND.s, STAND.off); S.box(0x9a7a52, 0, .5, 0, 1.9, .04, .5); for (const k of [-1, 1]) S.box(0x6b5038, k * .85, 0, 0, .06, .5, .44);
    S.post(0x5d5f62, -.55, .54, 0, .15, .16, .2, 14);
    // The embers glow through the top of a briquette, below the ladle.
    S.post(0x302523, -.55, .734, 0, .123, .123, .011, 16);
    for (let i = 0; i < 7; i++) {
      const a = PI * i / 3, r = i ? .073 : 0;
      S.lamp(new S.Disc(.021, 7).rotateX(-PI / 2), -.55 + r * cos(a), .747, r * sin(a), i % 2 ? 0xfb601a : 0xff9139);
    }
    S.box(0xb9bdc0, .32, .54, 0, .62, .012, .36); S.post(0xf3f1ea, -.12, .54, -.12, .06, .07, .09, 10).post(0xf3f1ea, -.12, .54, .1, .05, .06, .07, 10); S.board('c', 0, 2.05, -.2, 1.7, .425).box(0x3b332c, 0, 1.82, -.24, 1.76, .46, .04).board('price', .72, .78, -.14, .5, .175); for (const k of [-1, 1]) S.box(0x6b5038, k * .82, .5, -.24, .05, 1.6, .05); for (const x of [-.6, .1, .8]) S.post(0x3d6a9a, x, 0, .62, .13, .13, .28, 10);
  });
  // what is made at the stand: the ladle, sugar in four states, foam, the flat sweet, the press, the star
  const ladle = S => S.add(new S.Ball(.075, 12, 6, 0, 2 * PI, PI / 2, PI / 2), 0xb87a4a, 0, .02, 0, { sy: .55 }).add(new S.Rod(.008, .008, .3, 5), 0x8a5a34, .2, .03, 0, { rz: PI / 2 });
  stage.piece('ladle', ladle); for (const [k, hex] of [['white', 0xf4f1e8], ['gold', 0xd9a23c], ['brown', 0x9a5a1e], ['black', 0x3a2114]]) stage.piece(k, S => S.add(new S.Disc(.066, 14), hex, 0, 0, 0, { rx: -PI / 2 }));
  stage.piece('foam', S => {
    S.add(new S.Ball(.066, 12, 7), 0xe0b060, 0, 0, 0, { sy: .7 });
    for (let i = 0; i < 7; i++) {
      const a = 2.4 * i, r = .019 * Math.sqrt(i), y = .046 * Math.sqrt(1 - (r / .066) ** 2);
      S.add(new S.Ball(.009 + .004 * (i % 2), 6, 3, 0, 2 * PI, 0, PI / 2), 0xf1c67a, r * cos(a), y - .002, r * sin(a), { sy: .74 });
    }
  });
  stage.piece('sweet', S => S.add(new S.Rod(.093, .095, .009, 20), 0xd59a3e, 0, 0, 0));
  stage.piece('press', S => S.add(new S.Rod(.11, .11, .015, 18), 0x9a9da0, 0, 0, 0)
    .add(new S.Rod(.018, .018, .08, 6), 0x3a3a3c, 0, .045, 0)
    .add(new S.Rod(.026, .029, .025, 8), 0x633c28, 0, .085, 0));
  // Ten connected edges cut into the caramel. All ten share the tray's mesh.
  stage.piece('star', S => {
    const vertex = i => {
      const r = i % 2 ? .031 : .069, a = i * PI / 5;
      return [sin(a) * r, -cos(a) * r];
    };
    for (let i = 0; i < 10; i++) {
      const [x, z] = vertex(i), [u, v] = vertex(i + 1);
      S.box(0x754015, (x + u) / 2, .0045, (z + v) / 2, .004, .002, Math.hypot(u - x, v - z) + .002, { ry: Math.atan2(u - x, v - z) });
    }
  });
  top(spots.stand, 0, 0, 1.9, .5, .54);
  top(spots.stand, -.55, 0, .32, .32, .745);
  top(spots.stand, .32, 0, .62, .36, .552);
  for (const x of [-.6, .1, .8]) top(spots.stand, x, .62, .26, .26, .28);
  top(spots.story, 0, 0, 1.3, .06, 1.9);
  top(spots.sign, 0, 0, .06, .06, 2.1);
  // Leave the player's .35 m radius clear of the nearest stool while reaching for the pan.
  spots.guest = at(STAND.s, STAND.off + 1.12); spots.keeper = at(STAND.s, STAND.off - .02); return spots;
}
