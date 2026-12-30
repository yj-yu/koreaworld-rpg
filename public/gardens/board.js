// The board at the entrance: name, the hours of today or that it is shut, admission, and how many theme gardens or kinds of animals there are to see here.
import { DARKWOOD, PAPER, notice } from '../retreats/wood.js';
import { stand } from '../retreats/stand.js';

const WARM = [1, .72, .55];

/** What a visitor can see, as a line for the board */
export const countLine = p => (p.kind === 'zoo' ? `동물 ${p.animals.length}종` : `주제원 ${p.themes.length + p.houses.length}곳`);

export function rowsOf(place, line) {
  const rows = [[place.name, .2, PAPER]];
  if (line) rows.push([line, .14, line.startsWith('오늘') ? WARM : PAPER]);
  if (place.fee !== null) rows.push([place.fee ? `입장료 어른 ${place.fee.toLocaleString('en-US')}원` : '입장료 무료', .13, PAPER]);
  rows.push([countLine(place), .13, [.85, .8, .62]]);
  return rows;
}

export function* board(piece, env, out, { line }) {
  const h = stand(env, out, piece, { half: [1.1, .3], fall: 1 });
  if (!h) return;
  yield;
  const rows = rowsOf(piece.place, line);
  notice(h, { w: 2.5, high: .4 + rows.length * .26, colour: DARKWOOD, rows });
}
