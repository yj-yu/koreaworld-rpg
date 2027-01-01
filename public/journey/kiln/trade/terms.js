import { resources } from '../village/year.js';
import { clock, places } from './district.js';

const failures = {
  road: ['이어진 길이 없습니다.', 'No connecting road.'],
  home: ['장터에서만 거래할 수 있습니다.', 'Trade at a market.'],
  loaded: ['짐을 모두 건넨 뒤 돌아오세요.', 'Trade the whole load before returning.'],
  served: ['이달 거래를 마친 곳입니다.', 'Already served this month.'],
  shape: ['맨 위 그릇과 주문이 다릅니다.', 'The top piece does not match this order.'],
  shut: ['거래를 마치기 전에 문을 닫습니다.', 'This stall closes before you can finish.'],
  late: ['저녁 여섯 시를 넘깁니다.', 'Arrival after 18:00.'],
  over: ['가마터에 돌아왔습니다.', 'Back at the kiln.'],
};

export function terms(t, text) {
  const place = i => i + ' ' + t(...places[i]);
  const item = i => 'ABC'[i] + ' ' + text.shape(i);
  const goods = gains => Object.keys(resources).filter(k => gains[k])
    .map(k => t(...resources[k]) + ' +' + gains[k]).join(', ') || '-';
  const wait = count => count ? t(' / 대기 ', ' / Wait ') + count * 30 + t('분', ' min') : '';
  const failure = key => t(...failures[key]);
  function event(move, state) {
    if (move.stall) return clock(state.time) + ' / ' + place(move.stall.id) + ' / ' +
      item(move.stall.shape) + ' → ' + goods(move.stall.reward) + wait(move.wait);
    if (!move.link) return clock(state.time) + t(' 출발 대기', ' Wait at kiln');
    const road = move.link.kind === 'ferry' ? t('나룻배', 'Ferry') :
      move.link.kind === 'hill' ? t('고갯길', 'Pass') : t('들길', 'Path');
    return road + ' ' + clock(move.depart) + ' → ' + clock(state.time) + ' / ' + place(move.link.to) + wait(move.wait);
  }
  function sign(stall) {
    return place(stall.id) + ' / ' + clock(stall.open) + '-' + clock(stall.close) + ' / ' +
      item(stall.shape) + ' → ' + goods(stall.reward);
  }
  return { goods, place, item, wait, failure, event, sign };
}
