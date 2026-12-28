// The board at the entrance: name of the hall, its craft, and what is being done today.
import { notice } from '../retreats/wood.js';
import { stand } from '../retreats/stand.js';

const INK = [.95, .92, .84];
const GOLD = [.95, .8, .45];
const CRAFTS = {
  kiln: '전통 장작가마', onggi: '전통 옹기가마', paper: '한지 뜨기', dye: '쪽 염색', ramie: '모시 짜기', hemp: '삼베 짜기', loom: '명주 짜기',
  bamboo: '대나무 공예', brass: '방짜 유기', jang: '전통 장 담그기', soju: '전통 소주 내리기', sogokju: '소곡주 빚기',
};
const FIRE = { fire: '오늘 가마에 불을 때는 중', cool: '가마를 식히는 중', open: '오늘 가마를 여는 날', load: '가마에 그릇을 쟁이는 중', make: '그릇을 빚고 말리는 중' };

/** Lines on the board: [text, size, colour] */
export function rowsOf(place, state) {
  const [open, phase] = [state.startsWith('open'), state.replace('open ', '')];
  return [
    [place.name, .19, INK],
    [place.crafts.map(c => CRAFTS[c]).join(', '), .13, GOLD],
    [FIRE[phase] || (open ? '작업장을 볼 수 있습니다' : '지금은 문을 닫았습니다'), .11, INK],
  ];
}

export function board(piece, env, out, state) {
  const h = stand(env, out, piece, { half: [.9, .1], fall: .6 });
  if (h) notice(h, { w: 2, high: .95, rows: rowsOf(piece.place, state) });
}
