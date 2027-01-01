import { company, propName, counts } from './company.js';
import { runningTimes } from './cues.js';

function duration(n,t) {
  return n + t('분', ' min');
}

function detail(id,t) {
  const act = company[id];
  return duration(act.minutes,t) + ' / ' + propName(act.prop,t) + ' / ' +
    (act.wing ? t('오른쪽 입장', 'Enter right') : t('왼쪽 입장', 'Enter left'));
}

export function book(ui) {
  const {frame, el, t, name, en, move, action, view, message} = ui;
  const {plan, data} = view;
  const used = counts(data);
  el('div',frame,t('공연 수, 출연자 수, 공연 시간이 모두 예매표와 맞아야 해요. 한 번 더 누르면 섭외를 취소해요.',
    'Match all three numbers on the booking. Tap a troupe again to release it.'),'df-note');
  const goals = [
    [t('공연 수','Shows'), data.length, plan.count],
    [t('출연자 수','People'), used.people, plan.people],
    [t('공연 시간','Minutes'), used.minutes, plan.minutes],
  ];
  const meta = el('div',frame,'','show-script');
  for (const [label,actual,target] of goals) {
    const line = el('div',meta,label + '  ' + actual + ' / ' + target);
    if (actual === target) el('strong',line,'  ✓');
    if (actual > target) el('strong',line,'  +' + (actual-target));
  }
  if (data.length === plan.count && !view.status.clear) {
    message(t('자리가 찼어요. 한 팀을 빼고 다른 팀과 바꿔 보세요.',
      'All slots are full. Release one troupe to try another.'));
  }
  const grid = el('div',frame,'','df-grid');
  for (const id of plan.pool) {
    const act = company[id];
    const selected = data.includes(id);
    const label = (selected ? '✓ ' : '') + name(id);
    const btn = action(grid,'act-'+id,label,() => move(id));
    btn.setAttribute('aria-pressed',String(selected));
    el('div',btn,act.people + t('명', ' people') + ' / ' + duration(act.minutes,t));
    btn.disabled = !selected && data.length >= plan.count;
  }
  if (data.length) {
    const card = el('div',frame,'','show-script');
    const last = company[data.at(-1)];
    el('strong',card,name(last.id));
    el('div',card,en ? last.storyEn : last.storyKo);
  }
}

export function cues(ui) {
  const {frame, el, t, name, action, move, view, message} = ui;
  const {plan, data, status} = view;
  el('div',frame,t('무대에 오를 순서대로 누르세요. 소품이 바뀌면 2분, 입장 방향이 같으면 1분이 더 걸려요. 두 조건이 겹치면 3분이에요.',
    'Pick the running order. Add 2 minutes to change props and 1 if both acts use the same wing. Add 3 if both apply.'),'df-note');
  if (plan.linked) {
    el('div',frame,t('먼저 공연할 팀', 'Must perform earlier') + '  ' +
      name(plan.first) + '  <  ' + name(plan.last),'show-plan');
  }
  const board = el('div',frame,'','show-blackout');
  el('strong',board,t('커튼이 닫힐 때까지','Curtain time') + '  ' +
    status.clock + ' / ' + duration(plan.deadline,t));
  if (data.length) {
    const line = el('div',board,'','show-timeline');
    line.setAttribute('aria-hidden','true');
    for (const [i,rep] of status.reps.entries()) {
      if (rep.wing + rep.prop) el('i',line).style.flex = String(rep.wing+rep.prop);
      el('span',line,String(i+1)).style.flex = String(rep.end-rep.start);
    }
    for (const [i,rep] of status.reps.entries()) {
      const reset = rep.prop+rep.wing;
      const text = (i+1) + '. ' + name(rep.id) + '  ' + rep.start + ' ~ ' + duration(rep.end,t);
      el('div',board,text + (reset ? ' (+' + duration(reset,t) + ')' : ''));
    }
  } else {
    el('div',board,t('첫 공연은 준비 시간이 들지 않아요.',
      'No setup is charged for the opening act.'));
  }
  if (status.badOrder) message(t('선후 관계를 바꿔 주세요.', 'Reverse the required pair.'));
  else if (status.complete && status.clock > plan.deadline) {
    message(t('교체 시간을 더 줄여야 해요.', 'Cut down on changes between acts.') +
      '  +' + duration(status.clock-plan.deadline,t));
  }
  el('div',frame,t('번호가 붙은 팀을 다시 누르면 순서에서 빠져요.',
    'Tap any numbered troupe to take it out of the line-up.'),'df-note');
  const grid = el('div',frame,'','df-grid');
  for (const id of plan.order) {
    const i = data.indexOf(id);
    const btn = action(grid,'slot-'+id,(i >= 0 ? (i+1) + '. ' : '') + name(id),() => move(id));
    btn.setAttribute('aria-pressed',String(i >= 0));
    el('div',btn,detail(id,t));
    if (i < 0) {
      const rep = runningTimes([...data,id]).at(-1);
      el('div',btn,t('교체', 'Setup') + '  +' + duration(rep.prop+rep.wing,t));
    }
  }
}
