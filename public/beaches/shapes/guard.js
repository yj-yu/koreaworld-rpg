// Lifeguards: the tower with its flag, the post with ring and rope, the loudspeaker on its mast, the line of buoys before the bathing water.
// Sources: towers, buoys and signs belong to every beach that is open (Beach Safety Guidelines of the Ministry of Oceans and Fisheries,
//   https://www.law.go.kr/LSW/flDownload.do?flSeq=136245079).
// ESTIMATED: all sizes and colours. Platform 2.1 m high and 1.8 m wide, a flag of 0.9 by 0.6 m, a buoy every 4 m.
import { tint } from '../../nature/kit.js';
import { board } from '../../countryside/stream/parts.js';
import { CONCRETE, DARK, FLAGS, ORANGE, RED, STEEL, WHITE, YELLOW, cloth, ring } from './colours.js';

export const DECK = 2.1;

function frameOf(S, h) {
  for (const x of [-.85, .85]) for (const z of [-.85, .85]) S.bar([x * 1.18, -.3, z * 1.18], [x, h, z], .045, .045, 4, WHITE);
  S.box(0, h, 0, 1.9, .09, 1.9, [.75, .7, .6], { bottom: true });
}

/** flag: 'green', 'yellow', 'red' or null (nobody on duty); bare: the roof cloth is off for the winter */
export function tower(h, { flag = null, bare = false }) {
  const { far, near } = h;
  frameOf(far, DECK);
  const top = DECK + 2;
  for (const x of [-.88, .88]) for (const z of [-.88, .88]) far.bar([x, DECK, z], [x, top, z], .03, .03, 3, WHITE);
  if (!bare) {
    const rim = [[-1.2, top, 1.2], [1.2, top, 1.2], [1.2, top, -1.2], [-1.2, top, -1.2]];
    rim.forEach((p, i) => {
      const q = rim[(i + 1) % 4];
      const col = i % 2 ? RED : YELLOW;
      far.tri(p, q, [0, top + .55, 0], col).tri(q, p, [0, top + .5, 0], tint(col, .6));
    });
  }
  for (const y of [.45, .9]) {
    for (const x of [-.88, .88]) near.bar([x, DECK + y, -.88], [x, DECK + y, .88], .02, .02, 3, WHITE);
    near.bar([-.88, DECK + y, .88], [.88, DECK + y, .88], .02, .02, 3, WHITE);
  }
  // steps at the back
  for (const x of [-.32, .32]) near.bar([x, -.1, -2], [x, DECK, -.95], .03, .03, 4, STEEL);
  for (let i = 1; i < 7; i++) near.box(0, DECK * i / 7, -2 + 1.05 * i / 7, .62, .04, .14, STEEL, { bottom: true });
  if (!bare) {
    far.box(0, DECK + .5, .91, 1.1, .34, .03, RED);
    h.text('안전요원', 0, .97, .48, DECK + .58, .19, WHITE);
  }
  if (flag) {
    far.bar([.95, DECK, .95], [.95, top + 1.7, .95], .02, .015, 4, STEEL);
    cloth(far, .95, top + 1.35, .95, .95, .62, FLAGS[flag]);
  }
  h.solid(0, 0, 1.1, top);
}

/** Post with a ring, a throwing rope and life jackets: it stays all year */
export function lifePost(h) {
  const { far, near } = h;
  for (const x of [-.45, .45]) far.bar([x, -.25, 0], [x, 2, 0], .035, .035, 4, STEEL, 1);
  far.box(0, 1.76, 0, 1.05, .28, .07, RED, { bottom: true });
  ring(far, 0, 1.36, .08, .29, .055, ORANGE, WHITE, { up: true });
  near.box(-.02, .5, .02, .3, .42, .14, ORANGE, { bottom: true });
  near.bar([-.45, .95, 0], [.45, .95, 0], .018, .018, 3, STEEL);
  h.text('인명구조함', 0, .06, .46, 1.82, .16, WHITE);
  h.solid(0, 0, .45, 2);
}

/** Mast with two horns and a lamp */
export function speaker(h) {
  const { far, near } = h;
  far.bar([0, -.3, 0], [0, 5.2, 0], .07, .05, 5, STEEL, 1);
  for (const e of [-1, 1]) {
    far.bar([e * .08, 4.6, .05], [e * .42, 4.52, .4], .05, .2, 6, tint(WHITE, .92));
    near.bar([0, 4.6, 0], [e * .12, 4.6, .08], .025, .025, 3, DARK);
  }
  far.box(0, 5.2, .25, .16, .06, .62, DARK, { bottom: true });
  far.mark(0, 1).box(0, 5.17, .4, .12, .03, .26, [1, .93, .78], { bottom: true }).mark();
  near.box(0, 1.2, .1, .28, .4, .16, tint(STEEL, .85), { bottom: true });
  h.solid(0, 0, .14, 5);
}

const ROPE = [.9, .82, .4];
/** The rope with its floats in front of the bathing water. long: metres along the shore; lit floats at the ends show at night */
export function buoys(S, long) {
  const n = Math.round(long / 4);
  const at = i => -long / 2 + i * long / n;
  // it rises and falls with the swell: the sway of the shared mesh is sideways, small enough for a rope that is moored
  S.mark(0, 0, () => .3);
  for (let i = 0; i < n; i++) {
    S.bar([at(i), .03, 0], [at(i + 1), .03, 0], .02, .02, 3, ROPE);
    const big = i % 5 === 0;
    S.rock(at(i), 0, 0, big ? .26 : .13, big ? .3 : .13, big ? .26 : .13, i % 2 ? ORANGE : YELLOW, { rough: 0, sunk: .35, sides: 5, rows: big ? 2 : 1, smooth: true });
  }
  S.mark();
}

/** What is allowed and what is not, at the way to the beach */
export function rules(h, { name, hours, open }) {
  board(h, {
    w: 1.9, h: 1.35, foot: .9, col: WHITE, border: [.1, .3, .55],
    rows: [[name, .24, [.08, .2, .42]], ...(open ? [[`입수 가능 ${hours[0]}시부터 ${hours[1]}시까지`, .13, DARK]] : [['지금은 안전요원이 없습니다', .13, RED]]), ['불꽃놀이 취사 금지', .13, DARK], ['해수욕장법 제22조', .09, DARK]],
  });
  h.near.box(0, 0, 0, 2, .08, .3, CONCRETE);
  h.solid(0, 0, .8, 2.2);
}
