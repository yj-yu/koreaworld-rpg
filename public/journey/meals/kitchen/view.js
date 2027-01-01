import { button, element, select, tr } from '../../directory-controls.js';
import { amount } from '../text.js';
import { tariffs } from './recipes.js';
import { shifts } from './shifts.js';
import { openShift, report, step } from './service.js';
import { lastTurn, lineCook, provisions, purchase, reference, tickets, timeline } from './counter.js';

function receipt(parent,state) {
  const score = report(state);
  const title = !score.complete ? tr('놓친 상이 있습니다.') : score.perfect ? tr('남김없이 만점') : tr('모든 상을 냈습니다.');
  element('strong',parent,title,'meal-total');
  if (score.complete) element('p',parent,tr(state.shift.ending));
  const row = (key,value) => element('div',parent,tr(key)+' / '+value);
  row('가상 매출',amount(state.income));
  row('처음 재료와 추가 장보기',amount(state.spent));
  row('매출과 재료비 차액',amount(score.margin));
  row('폐기와 남은 음식',score.waste);
  row('쓰지 않은 재료',score.unused);
  if (state.shift.cash) row('장보기 잔액',amount(state.cash)+' / '+tr('목표 잔액')+' '+amount(state.shift.reserve));
  if (!score.perfect) element('small',parent,tr(state.shift.tip));
}

export function openKitchen(panel,rows,valid,back) {
  const prices = tariffs(rows);
  const host = element('section',panel,null,'meal-kitchen');
  const dialog = panel.closest('dialog');
  const records = new Map();
  let index = 0;
  let mode = 'cook';
  let history = [openShift(shifts[index],prices)];
  let guide = false;
  const active = area => valid() && panel.contains(host) && host.contains(area);

  function start(n) {
    index = n;
    mode = 'cook';
    guide = false;
    history = [openShift(shifts[index],prices)];
    draw();
  }

  function draw() {
    host.replaceChildren();
    const area = element('div',host);
    const state = history.at(-1);
    const add = (parent,label,run) => button(parent,label,() => {
      if (active(area)) run();
    });
    const act = (parent,label,command) => add(parent,label,() => {
      const next = step(state,command);
      if (next === state) return;
      history.push(next);
      mode = 'cook';
      if (next.closed) {
        const { perfect, complete } = report(next);
        if (complete) records.set(index,perfect || records.get(index) || false);
      }
      draw();
    });
    const top = element('div',area,null,'md-bar');
    const stages = shifts.map((s,i) => {
      const badge = records.get(i) ? tr('만점') : records.has(i) ? tr('성공') : '';
      return [i,(i+1)+'. '+tr(s.title)+(badge ? ' ('+badge+')' : '')];
    });
    const choice = select(top,stages);
    choice.setAttribute('aria-label',tr('영업 일정 선택'));
    choice.value = String(index);
    choice.onchange = () => {
      if (active(area) && shifts[choice.value]) start(Number(choice.value));
    };
    add(top,tr('목록으로'),back);
    const screen = element('div',area);
    const headline = [
      tr('시각')+' '+state.time+'/'+state.end,
      tr('제공한 상')+' '+state.served.length+'/'+state.shift.orders.length
    ];
    if (state.missed.length) headline.push(tr('놓친 상')+' '+state.missed.length);
    element('strong',screen,headline.join(' / '),'meal-total');
    const message = element('div',screen,lastTurn(state));
    message.tabIndex = -1;
    message.setAttribute('role','status');
    const shift = state.shift;
    if (state.closed) {
      receipt(screen,state);
      const more = element('div',screen,null,'md-actions');
      if (index+1 < shifts.length) add(more,tr('다음 영업'),() => start(index+1));
      element('small',screen,tr('성공한 영업')+' '+records.size+'/'+shifts.length);
    } else {
      tickets(screen,state);
      if (!state.time) element('small',screen,tr('한 칸에 한 번 조리하거나 기다리세요. 한 상이 갖춰지면 자동으로 나갑니다.'));
      if (shift.cash) {
        const tabs = element('div',screen,null,'md-actions');
        const shopping = mode === 'shop';
        add(tabs,shopping ? tr('조리로 돌아가기') : tr('장보기')+' '+amount(state.cash),() => {
          mode = shopping ? 'cook' : 'shop';
          draw();
        });
        element('small',screen,tr('목표 잔액')+' '+amount(shift.reserve));
        provisions(screen,state);
      }
      if (mode === 'cook') lineCook(screen,state,act);
      else purchase(screen,state,act);
    }

    const tools = element('div',area,null,'md-actions');
    if (!state.closed) act(tools,tr('한 칸 기다리기'),{ type: 'wait' });
    add(tools,tr('한 칸 되돌리기'),() => {
      if (history.length <= 1) return;
      history.pop();
      mode = 'cook';
      draw();
    }).disabled = history.length <= 1;
    add(tools,tr('다시 시작'),() => start(index)).disabled = !state.time && mode === 'cook';
    if (!state.closed) {
      const help = element('details',area);
      help.open = guide;
      help.ontoggle = () => { if (active(area)) guide = help.open; };
      element('summary',help,tr('주방장 힌트'));
      element('small',help,tr(shift.tip));
      if (!shift.cash) provisions(help,state);
    }
    reference(area,state);
    timeline(area,state);
    message.focus({ preventScroll:true });
    dialog.scrollTop = 0;
    window.__i18n?.releaseDetached?.();
  }
  draw();
}
