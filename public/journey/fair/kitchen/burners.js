import {stations} from './pantry.js';
import {simulate,fire} from './stove.js';
import {el} from './view.js';

function timeline(parent,row,span) {
  const lane=el(parent,'div','','fk-timeline');
  lane.setAttribute('aria-hidden','true');
  for (const [turns,colour] of [
    [row.prepped,'transparent'],
    [row.ready-row.prepped,'#f9cb80'],
    [row.start-row.ready,'#7e8b9b'],
    [row.end-row.start,row.delay ? '#ff9c8a' : '#83dfbd']
  ]) {
    if (!turns) continue;
    const part=el(lane,'i');
    part.style.width=(100*turns/span)+'%';
    part.style.background=colour;
  }
}

export function burnerBoard(ui,tickets,optimum,order) {
  const {shell,t,name,press,action,route,advance}=ui;
  const full=order.length===tickets.length;
  const state=simulate(tickets,order);
  const ready=full && !state.late;
  el(shell,'p',t('한 명이 차례로 손질하고 조리대는 동시에 돌아갑니다. 같은 조리대는 앞 요리가 끝나야 해요.',
    'One cook preps in order. Stations run in parallel, but each takes one batch at a time.'));
  const board=el(shell,'div','','fk-note');
  el(board,'strong',t('주문표','Tickets')+' '+order.length+'/'+tickets.length);
  el(board,'p',t('손질 시각','Prep clock')+' '+state.prep+' / '+t('마지막 완성','Last ready')+' '+state.finish);
  el(board,'p',t('모두 제때 완성하면 통과합니다. 최단 기록','Meet every deadline. Fastest finish')+' '+optimum.best,'fk-tally');
  const status=el(board,'div','','fk-row');
  for (const [i,when] of state.tools.entries()) {
    if (tickets.some(ticket=>ticket.dish.station===i)) {
      el(status,'span',name(stations[i])+' '+Math.max(state.prep,when),'fk-chip');
    }
  }
  el(board,'p',t('조리대마다 비는 시각을 표시합니다.', 'Station labels show the next free turn.'),'fk-muted');
  if (state.late) {
    el(board,'p',t('마감을 넘겼어요. 마지막 주문을 취소해 순서를 바꿔요.',
      'Missed the deadline. Undo the last ticket and reorder.'),'fk-warn');
  }
  const title=id=>'#'+(id+1)+' '+name(tickets[id].dish.name);
  route(optimum.paths,order,id=>[
    'cook-'+id,
    t('이 주문을 지금 시작하면 다른 조리대와 병행해 가장 빨리 끝낼 수 있어요.',
      'Start this ticket now to keep the fastest parallel schedule possible.')+' / '+title(id)
  ]);
  const line=el(shell,'div','','fk-pair');
  for (const {id,due,dish} of tickets) {
    if (order.includes(id)) continue;
    const preview=fire(state,{dish,due});
    const btn=press(line,'cook-'+id,'',()=>action(id),'fk-card');
    btn.disabled=!!state.late;
    el(btn,'strong',title(id));
    el(btn,'span',t('손질','Prep')+' '+dish.prep+' + '+name(stations[dish.station])+' '+dish.heat,'fk-muted');
    el(btn,'span',t('지금 선택','If next')+' '+preview.end+' / '+t('마감','Due')+' '+due,
       preview.delay?'fk-warn':'fk-fine');
  }
  if (state.rows.length) {
    const chart=el(shell,'div','','fk-note');
    el(chart,'strong',t('손질과 조리 시간표','Prep and cooking timeline'));
    el(chart,'p',t('노랑은 손질, 회색은 대기, 초록은 조리, 빨강은 지각입니다.',
      'Gold for prep, grey for waiting, green for cooking and red for late dishes.'),'fk-muted');
    const span=Math.max(state.finish,...tickets.map(o=>o.due));
    for (const row of state.rows) {
      const ticket=tickets[row.id];
      el(chart,'p',title(row.id)+' / '+name(stations[ticket.dish.station])+' '+row.start+'→'+row.end+
        ' / '+t('마감','Due')+' '+ticket.due,row.delay?'fk-warn':'fk-muted');
      timeline(chart,row,span);
    }
  }
  advance(ready,state.finish===optimum.best,t('배식대 열기','Open the counter'));
}
