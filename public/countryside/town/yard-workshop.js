import { element, tr } from '../../journey/directory-controls.js';
import { names } from './yard-quiz.js';
import { practice } from './yard-practice.js';

const metres = n => n.toLocaleString('en-US')+' m';
const labels = ['A','B','C','D'];
const codes = ids => ids.map(i=>labels[i]).join(' + ');

function instructions(order) {
  const pair = order.size===2;
  switch (order.task) {
    case 'near': return pair ? tr('이곳부터 두 임대소까지 직선거리의 합이 가장 짧아야 해요.')
      : tr('조건을 만족하는 가장 가까운 임대소를 골라요.');
    case 'recent': return pair ? tr('두 기준일 중 더 이른 날짜가 가장 최근인 조합을 찾아요.')
      : tr('조건을 만족하는 가장 최근 기록을 찾아요.');
    case 'spare': return tr('필요한 대수를 빼고 남는 대수의 합이 가장 작아야 해요.');
    case 'reserve': return order.columns.length===1 ? tr('필요한 대수를 빼고 가장 많이 남겨요.')
      : tr('두 항목에서 필요한 대수를 각각 빼고, 더 적게 남은 쪽의 값이 가장 커야 해요.');
  }
}

function comparison(task, stats) {
  switch (task) {
    case 'near': return metres(stats.distance);
    case 'recent': return stats.oldest;
    case 'spare': return tr('남은 대수 합계')+' '+stats.spare;
    case 'reserve': return tr('최소 여유 대수')+' '+stats.reserve;
  }
}

function breakdown(panel, order, ids, result) {
  // Show the arithmetic for the suggested allocation, including the
  // unused stock for each type. The metric is not always the sum.
  const details = element('details',panel);
  const summary = element('summary',details,tr('계산 과정 보기'));
  summary.style.cssText = 'cursor:pointer;line-height:44px';
  for (const [i,col] of order.columns.entries()) {
    const terms = ids.map(id => order.cards[id].stock[col]).join(' + ');
    const remainder = terms+' − '+order.minimum[i]+' = '+result.delta[i];
    element('div',details,tr(names[col])+' / '+remainder);
  }
  if (order.size===2 && order.task==='near') {
    const legs = ids.map(id => metres(order.cards[id].metres));
    element('div',details,legs.join(' + ')+' = '+metres(result.distance));
  }
  if (order.answers.length>1) {
    element('div',details,tr('같은 점수의 배정')+' / '+order.answers.map(codes).join(', '));
  }
}

function amounts(columns, values) {
  return columns.map((col,i)=>tr(names[col])+' '+values[i]).join(' / ');
}

// The guide supplies its existing guarded action function. Removed nodes
// cannot dispatch a second answer, even after a different yard opens.
export function workshop({rows,place,action,panel,areaName,reset}) {
  let run;
  function show() {
    run ||= practice(rows,place);
    const {order,index,length,total,review,reply,firstPass,missed} = run.current();
    reset();
    const title = element('strong',panel,review ? tr('틀린 배정 복습') : tr('농기계 배정 연습'));
    title.tabIndex = -1;
    title.focus({preventScroll:true});
    if (!total) {
      element('p',panel,tr('비교할 수 있는 기록이 부족해요.'));
      return;
    }
    if (!order) {
      element('p',panel,tr('첫 도전 점수')+' '+firstPass+' / '+total);
      if (review) element('small',panel,tr('복습을 마쳤어요. 첫 점수는 그대로예요.'));
      const actions = element('div',panel,null,'md-actions');
      if (!review && missed) action(actions,tr('틀린 배정 복습')+' '+missed,()=>{
        if (run.retry()) show();
      });
      action(actions,tr('새로운 배정표'),()=>{ run=null; show(); });
      return;
    }

    title.textContent += '  '+(index+1)+' / '+length;
    element('small',panel,tr('가상 연습입니다. 기재된 수만 비교하며 실제 예약은 하지 않아요.'));
    const request = element('article',panel);
    element('strong',request,tr('필요한 대수')+' / '+amounts(order.columns,order.minimum));
    const size = order.size===2 ? tr('두 곳을 골라 대수를 합쳐요.') : tr('한 곳을 골라요.');
    const selection = order.size===1 && (order.task==='near' || order.task==='recent')
      ? '' : size+' ';
    element('div',request,selection+instructions(order));
    const grid = element('div',panel,null,'md-filters');
    const buttons = order.cards.map((row,i) => {
      const b = action(grid,null,()=>{ if (run.pick(i)) update(); });
      b.style.cssText='text-align:left;line-height:1.4;overflow-wrap:anywhere';
      element('strong',b,labels[i]+'  '+areaName(row.area));
      element('small',b,row.date+' / '+metres(row.metres));
      for (const col of order.columns) element('div',b,tr(names[col])+' '+row.stock[col]);
      return b;
    });
    const status = element('div',panel);
    status.setAttribute('role','status');
    const bar = element('div',panel,null,'md-actions');
    const finish = action(bar,reply ? tr('다음') : tr('배정 확인'),()=>{
      if (reply) {
        if (run.next()) show();
      } else if (run.submit()) show();
    });
    if (reply) {
      const {selected} = run.current();
      const best = reply.correct ? selected : order.answers[0];
      const verdict = reply.correct ? tr('정답이에요') :
        reply.complete ? tr('조건은 맞지만 더 나은 배정이 있어요.') : tr('필요한 대수가 부족해요.');
      element('strong',status,verdict);
      if (!reply.correct) {
        const reason = reply.complete ? comparison(order.task,reply) :
          amounts(order.columns,reply.delta.map(n=>Math.max(0,-n)));
        element('small',status,(reply.complete ? tr('내 배정') : tr('부족한 대수'))+' '+codes(selected)+' / '+reason);
      }
      element('div',status,tr('정답 확인')+' '+codes(best)+' / '+comparison(order.task,reply.best));
      breakdown(status,order,best,reply.correct ? reply : reply.best);
      finish.textContent = index+1===length ? tr('결과 보기') : tr('다음 문제');
      finish.focus({preventScroll:true});
      finish.scrollIntoView({block:'nearest'});
    }
    function update() {
      const {selected,assigned} = run.current();
      buttons.forEach((b,i) => {
        const picked = selected.includes(i);
        b.setAttribute('aria-pressed',String(picked));
        b.style.backgroundColor = picked ? '#11635f' : '';
        b.style.borderColor = picked ? '#a1ffea' : '';
        b.disabled = !!reply || (!picked && order.size===2 && selected.length===2);
        if (reply) b.style.opacity='1';
      });
      if (!reply) {
        finish.disabled = selected.length!==order.size;
        status.textContent = selected.length ? codes(selected)+' / '+amounts(order.columns,assigned) :
          tr('각 항목의 필요한 대수 이상을 확보하세요.');
      }
    }
    update();
  }
  return show;
}
