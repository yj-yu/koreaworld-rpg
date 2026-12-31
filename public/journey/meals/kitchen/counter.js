import { element, tr } from '../../directory-controls.js';
import { amount } from '../text.js';
import { pantry, quantities, recipes, stations } from './recipes.js';
import { busyUntil, marketOpen, missing, restriction } from './service.js';

export function list(items,catalog) {
  return Object.entries(quantities(items))
    .map(([id,n]) => tr(catalog[id].name)+(n > 1 ? ' ×'+n : '')).join(', ');
}

const joined = values => values.join(' / ');
const dish = (id,count) => tr(recipes[id].name)+' ×'+count;

export function actionText(state,command) {
  if (command.type === 'wait') return tr('한 칸 기다리기');
  if (command.type === 'buy') return tr('장보기')+' '+list(state.market[command.index].items,pantry);
  return dish(command.id,command.count);
}

export function eventText(event) {
  if (event.type === 'missed') return '#'+(event.index+1)+' '+tr('시간 초과');
  if (event.type === 'served') return '#'+(event.index+1)+' '+tr('한 상 완성');
  if (event.type === 'expired') return tr(recipes[event.id].name)+' '+tr('품질 저하로 폐기');
  return dish(event.id,event.count)+' '+tr('조리 완료');
}

export function lastTurn(state) {
  const last = state.journal.at(-1);
  if (!last) return tr(state.shift.story);
  return joined([actionText(state,last.command),...last.events.map(eventText)]);
}

export function tickets(parent,state) {
  const section = element('section',parent);
  element('strong',section,tr('도착과 마감')+' / '+tr('한 상에 낼 음식'));
  for (const order of state.pending) {
    const line = element('div',section);
    element('b',line,'#'+(order.index+1)+'  '+order.arrive+' ~ '+order.due+'  ');
    element('span',line,list(order.meals,recipes));
    if (order.due === state.time+1) element('b',line,' / '+tr('다음 칸 마감'));
  }
  for (const job of state.cooking) {
    element('small',section,joined([tr('조리 중'),dish(job.id,job.count),tr('완성 시각')+' '+job.finish]));
  }
  for (const item of state.ready) {
    element('small',section,joined([tr('대기 중인 음식'),tr(recipes[item.id].name),tr('마지막 제공 시각')+' '+item.last]));
  }
}

function problem(state,command,reason) {
  const { id, count } = command;
  if (reason === 'late') return tr('영업 종료 후 완성');
  if (reason === 'short') return list(missing(state,id,count),pantry)+' '+tr('재료 부족');
  if (reason === 'busy') {
    const station = recipes[id].station;
    return tr(stations[station])+' / '+tr('사용 가능 시각')+' '+busyUntil(state,station);
  }
  return tr('완성 시각')+' '+(state.time+recipes[id].time);
}

export function lineCook(parent,state,act) {
  const grid = element('div',parent,null,'meal-pairs');
  for (const id of state.menu) {
    const recipe = recipes[id];
    for (let count=1; count<=recipe.capacity; count++) {
      const command = { type: 'cook', id, count };
      const reason = restriction(state,command);
      const btn = act(grid,dish(id,count),command);
      btn.disabled = !!reason;
      element('small',btn,problem(state,command,reason));
    }
  }
}

export function purchase(parent,state,act) {
  const closed = !marketOpen(state);
  const gaps = state.shift.noMarket || [];
  element('strong',parent,tr('장보기 잔액')+' '+amount(state.cash));
  if (gaps.length) element('small',parent,tr('배달이 끊기는 시각')+' '+gaps.join(', '));
  if (closed) element('b',parent,tr('지금은 장을 볼 수 없습니다.'));
  element('small',parent,tr('묶음마다 배달비 500원이 포함됩니다. 장을 보면 한 칸이 갑니다.'));
  const grid = element('div',parent,null,'meal-pairs');
  state.market.forEach((basket,index) => {
    const command = { type: 'buy', index };
    const btn = act(grid,list(basket.items,pantry),command);
    btn.disabled = !!restriction(state,command);
    element('b',btn,amount(basket.cost));
  });
}

export function provisions(parent,state) {
  const needs = Object.entries(state.stock).map(([key,n]) => tr(pantry[key].name)+' ×'+n);
  element('small',parent,tr('남은 재료')+' / '+needs.join(', '));
}

export function reference(parent,state) {
  const detail = element('details',parent);
  element('summary',detail,tr('조리표와 가게 규칙'));
  for (const id of state.menu) {
    const r = recipes[id];
    const row = element('article',detail);
    element('strong',row,joined([tr(r.name),tr(stations[r.station]),amount(state.prices.selling[id])]));
    element('small',row,tr('한 그릇 재료')+' / '+list(r.uses,pantry));
    const hold = r.hold ? tr('완성 후 여유')+' '+r.hold : tr('완성 즉시 제공');
    element('small',row,joined([tr('조리 시간')+' '+r.time,hold]));
  }
  element('p',detail,tr('한 칸마다 한 번 지시합니다. 조리 중에는 다른 조리 공간을 쓸 수 있습니다.'));
  element('p',detail,tr('준비된 음식은 마감이 빠른 상부터 함께 나갑니다. 마감이 같으면 번호순입니다.'));
  element('p',detail,tr('한 상이 덜 갖춰져도 다른 상이 준비되면 먼저 나갑니다. 제공 시각을 넘긴 음식은 버립니다.'));
  element('p',detail,tr('모든 상을 내면 성공입니다. 남는 재료나 버리는 음식 없이 목표 잔액도 지키면 만점입니다.'));
  element('p',detail,tr('완료 기록은 이 가게를 나가면 사라집니다.'));
  element('b',detail,tr('지역 메뉴 가격 중앙값')+' '+amount(state.prices.reference));
  element('small',detail,tr('2026년 3분기 지역 목록 전체를 씁니다. 중앙값을 8천 원과 비교해 가상 판매가를 최대 25% 조정합니다.'));
  element('small',detail,tr('가격과 재료비, 조리 시간은 퍼즐용입니다. 차액은 인건비와 임대료를 뺀 실제 수익이 아닙니다.'));
}

export function timeline(parent,state) {
  if (!state.time) return;
  const details = element('details',parent);
  element('summary',details,tr('주방 일지'));
  for (const [i,turn] of state.journal.entries()) {
    const row = element('article',details);
    element('b',row,i+' → '+(i+1)+' / '+actionText(state,turn.command));
    for (const event of turn.events) element('small',row,eventText(event));
  }
}
