// The approach of a recreational forest: a gate of logs over the road, the booth where admission is paid, the board and the bar over a forest road.
// ESTIMATED: form and size of all of them. The bar follows the usual gate of a forest road, a steel pipe with red and white rings, shut to cars.
import { tint } from '../../nature/kit.js';
import { DARKWOOD, GREEN, LOG, PAPER, SHINGLE, STEEL, STONE, lamp, notice, pane, saddle } from '../wood.js';
import { legs, stand } from '../stand.js';

const RED = [.75, .13, .1];
const WHITE = [.92, .92, .9];

/** Two pairs of posts beside the road, a beam and the name on both sides. The piece lies in the middle of the road */
export function* gate(piece, env, out) {
  const road = env.road(piece.x, piece.z, 6);
  const half = (road ? road.way.w / 2 : 2.5) + .9;
  if (half > 6) return;
  const h = stand(env, out, piece, { half: [half + .5, .4], fall: 3, move: false });
  if (!h) return;
  const top = 4.7; // lorries pass below 4.5 m
  for (const e of [-1, 1]) {
    const foot = h.ground(e * half, 0) - .4;
    h.far.box(e * half, foot, 0, .9, .95 - foot, .9, STONE, { taper: .85 });
    for (const z of [-.22, .22]) h.far.bar([e * half, .5, z], [e * half, top + .1, z], .17, .15, 7, LOG);
    h.solid(e * half, 0, .5, 4);
  }
  yield;
  const wide = half * 2 + 1.4;
  for (const [y, r] of [[top, .2], [top + .95, .16]]) h.far.bar([-wide / 2, y, 0], [wide / 2, y, 0], r, r, 7, tint(LOG, .92), 2);
  const board = [Math.min(wide - .8, 6.4), .7];
  h.far.box(0, top + .16, 0, board[0], board[1], .14, DARKWOOD, { bottom: true });
  saddle(h.far, wide - .3, .9, top + 1.15, .4, SHINGLE, { over: .3, gable: LOG });
  yield;
  const name = `${piece.place.name.replace(/\(.*\)/, '')} 자연휴양림`;
  for (const turn of [0, Math.PI]) h.text(name, 0, turn ? -.078 : .078, Math.min(board[0] * .46, name.length * .26), top + .28, .46, PAPER, turn);
}

/** Booth with a window to the road. open: somebody sits in it */
export function* booth(piece, env, out, { open, dark }) {
  const h = stand(env, out, piece, { half: [1.2, 1], fall: 1.4 });
  if (!h) return;
  legs(h, h.far, 2.3, 1.9, .1, .3, STONE);
  h.far.box(0, .05, 0, 2.3, .12, 1.9, STONE);
  h.far.box(0, .17, 0, 2.2, 1, 1.8, LOG);
  for (const [x, z] of [[-1, -.8], [1, -.8], [1, .8], [-1, .8]]) h.far.box(x, 1.17, z, .2, 1.2, .2, tint(LOG, .85));
  h.far.box(0, 1.17, 0, 1.98, 1.15, 1.58, open && dark ? [.95, .8, .55] : [.24, .3, .33]);
  yield;
  saddle(h.far, 2.3, 1.9, 2.35, .7, SHINGLE, { gable: LOG });
  h.near.box(0, 1.12, 1.02, 1.5, .05, .34, tint(LOG, 1.15), { bottom: true });
  pane(h.near, 0, 1.25, .8, 1.5, .85, { lit: open && dark });
  h.near.box(.45, 2.02, .86, .7, .22, .03, open ? GREEN : [.4, .4, .4]);
  h.text(open ? '매표소' : '근무 종료', .45, .88, .3, 2.06, .13, PAPER);
  lamp(h.near, -.9, 2.05, .98);
  h.solid(0, 0, 1.05, 2.4);
}

/** The board at the entrance: name, year, hours, day off and today's admission as far as they are known */
export function* board(piece, env, out, { fee, closed }) {
  const h = stand(env, out, piece, { half: [.9, .3], fall: 1 });
  if (!h) return;
  const { place } = piece;
  const rows = [[place.kind === 'grove' ? place.name : `${place.name.replace(/\(.*\)/, '')} 자연휴양림`, .2, PAPER]];
  if (place.opened) rows.push([`${place.opened}년 개장`, .12, [.85, .78, .6]]);
  if (place.national) rows.push([closed ? '오늘은 쉽니다' : '09:00~18:00 화요일 휴무', .13, closed ? [1, .6, .5] : PAPER]);
  if (fee !== null && fee !== undefined) rows.push([fee ? `입장료 어른 ${fee.toLocaleString('en-US')}원` : '입장료 무료', .13, PAPER]);
  if (place.number) rows.push([`${place.number.toLocaleString('en-US')}그루`, .14, PAPER]);
  yield;
  notice(h, { w: 2, high: .4 + rows.length * .24, rows });
}

/** Bar across a forest road, on a hinge post at one side and a fork at the other */
export function* barrier(piece, env, out) {
  const road = env.road(piece.x, piece.z, 5);
  const half = (road ? road.way.w / 2 : 2) + .4;
  if (half > 4) return;
  const h = stand(env, out, piece, { half: [half, .2], fall: 1.6, move: false });
  if (!h) return;
  const y = .95;
  for (const e of [-1, 1]) {
    const foot = h.ground(e * half, 0) - .3;
    h.far.bar([e * half, foot, 0], [e * half, 1.15, 0], .07, .07, 6, STEEL, 1);
  }
  const rings = 8;
  for (let i = 0; i < rings; i++) {
    const x = k => -half + 2 * half * k / rings;
    h.far.bar([x(i), y, 0], [x(i + 1), y, 0], .045, .045, 6, i % 2 ? RED : WHITE);
  }
  h.near.box(0, y - .5, .02, .9, .42, .02, WHITE, { bottom: true });
  h.text('차량 통행금지', 0, .034, .42, y - .24, .11, RED);
  h.text('산림 보호', 0, .034, .26, y - .43, .1, [.2, .2, .2]);
  yield;
  h.wall(-half, 0, half, 0, .3, 1);
}
