// The board with what the state register says about the water, the sign of a hot spring on its pole and the lids of the warm water main.
// The mark is the old sign of the maps for a hot spring, a bowl with three wisps of steam (since 1981 the sign of hot springs under the Hot Spring Act), drawn plainly.
// Numbers: Ministry of the Interior and Safety, state of the hot springs of Korea 2025 and 2026. ESTIMATED: size and form of board and pole.
import { tint } from '../../nature/kit.js';
import { PAPER, STEEL, notice } from '../wood.js';
import { stand } from '../stand.js';

const RED = [.78, .14, .1];
const WHITE = [.95, .94, .9];
const IRON = [.2, .2, .21];
const pad = n => String(Math.floor(n)).padStart(2, '0');
const clock = h => `${pad(h)}:${pad(h % 1 * 60)}`;
const DAYS = { mon: '월', tue: '화' };

/** What stands on the board of a spring */
export function rowsOf(place, open) {
  const rows = [[place.name, .24, PAPER], [`온천수 ${place.degrees}℃`, .2, [1, .74, .45]]];
  rows.push([[place.depth && `깊이 ${place.depth}m`, `pH ${place.ph}`].filter(Boolean).join('  '), .13, PAPER], [place.chemistry, .13, PAPER]);
  if (!place.foot) return rows;
  if (place.hours) {
    const days = place.closed.split(' ').map(d => DAYS[d]).filter(Boolean).join(', ');
    rows.push([`족욕장 ${place.hours.map(clock).join('~')}${days ? ` ${days} 휴무` : ''}`, .13, PAPER]);
  }
  rows.push([open ? '지금 이용할 수 있습니다' : '지금은 쉽니다', .13, open ? [.7, .9, .6] : [1, .6, .5]]);
  return rows;
}

export function* board(piece, env, out, { open }) {
  const h = stand(env, out, piece, { half: [.95, .3], fall: 1 });
  if (!h) return;
  const rows = rowsOf(piece.place, open);
  notice(h, { w: 2.1, high: .45 + rows.length * .25, foot: .7, rows });
  yield;
}

/** One wisp: a wavy band from (x, y) upwards on the face at z */
function wisp(S, x, y, high, z, colour) {
  const at = k => x + Math.sin(k / 5 * 2 * Math.PI) * .05;
  for (let k = 0; k < 5; k++) {
    const [a, b] = [y + high * k / 5, y + high * (k + 1) / 5];
    const [p, q] = [at(k), at(k + 1)];
    S.quad([p - .035, a, z], [p + .035, a, z], [q + .035, b, z], [q - .035, b, z], colour);
  }
}

export function* mark(piece, env, out) {
  const h = stand(env, out, piece, { half: [.4, .4], fall: 1 });
  if (!h) return;
  const { far, near } = h;
  far.bar([0, -.3 - h.drop, 0], [0, 3, 0], .07, .06, 7, STEEL).bar([0, 3.6, -.09], [0, 3.6, .09], .78, .78, 20, WHITE, 2);
  yield;
  for (const turn of [0, Math.PI]) {
    near.at(h.x, h.y, h.z, h.yaw + turn);
    const z = .1;
    const bowl = i => { const a = Math.PI + i / 10 * Math.PI; return [Math.cos(a) * .48, 3.5 + Math.sin(a) * .36]; };
    for (let i = 0; i < 10; i++) {
      const [[x0, y0], [x1, y1]] = [bowl(i), bowl(i + 1)];
      near.quad([x0 * .82, 3.5 + (y0 - 3.5) * .78, z], [x0, y0, z], [x1, y1, z], [x1 * .82, 3.5 + (y1 - 3.5) * .78, z], RED);
    }
    for (const [x, high] of [[-.22, .5], [0, .66], [.22, .5]]) wisp(near, x, 3.36, high, z, RED);
  }
  near.at(h.x, h.y, h.z, h.yaw);
  h.solid(0, 0, .15, 3);
}

/** Lid of the main: a round iron cover with ribs, level with the road */
export function* drain(piece, env, out) {
  const y = env.H(piece.x, piece.z) + .03;
  out.near.at(piece.x, y, piece.z, piece.yaw).mark(1).bar([0, -.03, 0], [0, .012, 0], .36, .35, 14, IRON, 1);
  for (let i = -2; i <= 2; i++) {
    const half = Math.sqrt(.3 ** 2 - (i * .11) ** 2);
    out.near.quad([-half, .016, i * .11 + .02], [half, .016, i * .11 + .02], [half, .016, i * .11 - .02], [-half, .016, i * .11 - .02], tint(IRON, 1.9));
  }
  out.near.mark();
  yield;
}
