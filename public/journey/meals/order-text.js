import { tr } from '../directory-controls.js';
import { amount } from './text.js';

export function requestText(round) {
  const goal = amount(round.goal);
  switch (round.rule) {
    case 'exact': return tr('두 장을 더해 맞추세요.')+' '+goal;
    case 'gap': return tr('두 메뉴의 가격 차이를 맞추세요.')+' '+goal;
    case 'twoShops': return tr('업소명이 다른 두 장으로 맞추세요.')+' '+goal;
    case 'envelope': return tr('두 장으로 이 금액을 넘지 않게 최대한 쓰세요.')+' '+amount(round.cash);
    case 'doubleLow': return tr('두 장 중 싼 메뉴를 한 번 더 주문한 합계예요.')+' '+goal;
    case 'doubleHigh': return tr('두 장 중 비싼 메뉴를 한 번 더 주문한 합계예요.')+' '+goal;
    case 'change': return tr('두 장을 주문하고 이만큼 거슬러 받으세요.')+' '+amount(round.cash-round.goal)+
      ' / '+tr('낸 돈')+' '+amount(round.cash);
    case 'closest': return tr('가격 차이가 가장 작은 두 장을 찾으세요.');
    case 'table': return tr('세 명이 한 장씩 골라 합계를 맞추세요.')+' '+goal;
    case 'guest': return tr('세 장 중 가장 비싼 메뉴는 친구가 내요. 나머지 두 장의 합계를 맞추세요.')+' '+goal;
    case 'topUp': return tr('세 장 중 가장 싼 메뉴를 한 번 더 주문한 합계예요.')+' '+goal;
    case 'spread': return tr('세 장 중 최고가와 최저가의 차이를 맞추세요.')+' '+goal;
  }
}

export function billText({result, rule, count, selected}) {
  const {result:state, sum, amount:value} = result;
  if (state === 'open') {
    return tr('고른 메뉴')+' '+selected.size+'/'+count+' / '+tr('합계')+' '+amount(sum);
  }
  const diff = ['gap','closest','spread'].includes(rule);
  const line = (diff ? tr('가격 차이') : tr('계산 금액'))+' '+amount(value);
  switch (state) {
    case 'won': return tr('정답이에요!')+' '+line;
    case 'same': return tr('서로 다른 업소를 골라 보세요.');
    case 'room': return tr('예산 안에서 더 쓸 수 있어요.')+' '+line;
    case 'closer': return tr('가격이 더 가까운 조합이 있어요.')+' '+line;
    case 'high': return tr('너무 커요.')+' '+line;
    case 'low': return tr('너무 작아요.')+' '+line;
  }
}
