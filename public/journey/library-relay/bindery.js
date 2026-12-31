import { element as el, select } from '../directory-controls.js';
import { condition, conservationDesk, prints } from './conservation.js';
import { packRun, handoff, terminal } from './run.js';
import { itinerary } from './sketch.js';

export function bindingLabel(route,id,en) {
  const print = prints(route) & (1<<id);
  if (print) return en ? 'Print, direct only' : '판화, 직송 전용';
  return en ? 'Sleeved book, one stop allowed' : '보호 커버, 한 곳 경유 가능';
}

export function conservationReport(parent,route,state,letters,en,label) {
  const info = condition(route,packRun(route,state));
  if (!info) return;
  const box = el('details',parent);
  const heading = info.success ? (en ? 'All books protected' : '모든 책 보호 성공') :
    info.damaged ? (en ? 'Handling limit exceeded' : '경유 한도 초과') :
    (en ? 'Book protection' : '책 보호 상태');
  el('summary',box,heading);
  el('p',box,en ? 'For this optional challenge, only confirmed handoffs at other branches count as stops.' :
    '선택 도전입니다. 다른 도서관에서 인계를 확정할 때만 경유로 셉니다.');
  for (const { index,to } of route.orders) {
    const bit = 1<<index;
    const row = el('article',box);
    el('strong',row,letters[index].title[en ? 1 : 0]);
    el('small',row,bindingLabel(route,index,en));
    if (info.damaged & bit) {
      const [at] = state.log[info.first.get(index)];
      el('div',row,(en ? 'Limit exceeded at ' : '한도 초과 지점 ') + label(route.stops[at]));
    } else if (state.delivered & bit) {
      el('div',row,en ? 'Delivered safely' : '안전하게 전달');
    } else if (state.bag & bit) {
      el('div',row,(info.urgent & bit ? (en ? 'Go directly to ' : '바로 전달할 곳 ') :
        (en ? 'One stop left before ' : '한 곳 경유 가능, 목적지 ')) + label(route.stops[to]));
    }
  }
}

// The existing live handoff remains authoritative. Here the reader can
// explore conflicting pickups without losing the delivery or spending a turn.
export function bindery({ route,start,letters,panel,en,label,metres,action,page,leave,apply,previous }) {
  const desk = conservationDesk(route);
  const lang = en ? 1 : 0;
  const stack = [start];
  const names = mask => letters.flatMap((letter,i)=>mask & (1<<i) ? [letter.title[lang]] : []).join(', ');
  const branch = at => (at+1) + '. ' + label(route.stops[at]);
  const original = packRun(route,start);
  const record = condition(route,previous);
  function show() {
    const current = stack.at(-1);
    const run = packRun(route,current);
    const info = desk.inspect(run);
    page(en ? 'Rare book delivery' : '희귀본 보호 운송');
    action(panel,en ? 'Exit challenge' : '도전 나가기',leave);
    el('p',panel,en ? 'Take prints straight to their destination. Sleeved books may pass one other branch. Only confirmed handoffs count.' :
      '판화는 목적지로 곧장 보내세요. 보호 커버가 있는 책은 다른 도서관 한 곳을 거쳐도 됩니다. 확정한 인계만 셉니다.');
    if (record?.success) {
      el('small',panel,(en ? 'Protected best ' : '보호 운송 최고 기록 ') + metres(record.state.metres));
      if (!start.log.length && stack.length === 1)
        action(panel,en ? 'Follow personal best' : '최고 기록 따라가기',()=>apply(previous));
    }
    if (!info?.shortest) {
      el('p',panel,info?.damaged ?
        (en ? 'A book has already exceeded its limit. Your ordinary delivery still counts.' :
          '이미 경유 한도를 넘은 책이 있습니다. 일반 운송 실적은 유지됩니다.') :
        (en ? 'These books cannot all reach their destinations in time. Finish normally and try again.' :
          '현재 가방으로는 모든 책의 경유 한도를 지킬 수 없습니다. 일반 운송을 마치고 다시 도전하세요.'),'relay-note');
      conservationReport(panel,route,current,letters,en,label);
      return;
    }
    itinerary(panel,route,current,en,label);
    const visited = current.log.map(([at])=>at+1);
    el('strong',panel,visited.join(' → ') || branch(0));
    el('small',panel,(en ? 'Shortest protected circuit from this choice ' : '현재 선택으로 가능한 최단 보호 운송 ') +
      metres(current.metres+info.shortest.metres));
    if (info.urgent) el('p',panel,(en ? 'Deliver next ' : '다음에 반드시 전달 ') + names(info.urgent),'relay-note');
    if (current.bag & ~info.urgent)
      el('p',panel,(en ? 'Sleeve available ' : '커버 사용 가능 ') + names(current.bag & ~info.urgent));
    if (terminal(route,current)) {
      el('p',panel,en ? 'Plan ready. Complete the handoffs in the game to earn the record.' :
        '계획이 완성됐습니다. 게임에서 실제로 인계를 마쳐야 기록이 남습니다.');
      action(panel,en ? 'Use protected plan' : '보호 계획 적용',()=>apply(run),'relay-main');
    } else {
      picker(current,info.choices);
      action(panel,en ? 'Complete safe plan' : '안전한 경로 채우기',()=>{
        const end = desk.finish(run);
        let next = current;
        for (const [at,take] of end.log.slice(current.log.length)) {
          next = handoff(route,next,route.stops[at],at,take);
          stack.push(next);
        }
        show();
      });
    }
    if (stack.length>1) {
      const bar = el('div',panel,null,'relay-footer');
      action(bar,en ? 'Undo trial' : '연습 되돌리기',()=>{ stack.pop(); show(); });
      action(bar,en ? 'Reset practice' : '연습 초기화',()=>{ stack.length = 1; show(); });
    }
    conservationReport(panel,route,current,letters,en,label);
    if (original.log.length) el('small',panel,en ? 'Confirmed steps stay in place.' : '이미 확정한 인계는 바뀌지 않습니다.');
  }
  function picker(current,choices) {
    const ids = [...new Set(choices.map(c=>c.at))];
    const selectStop = select(panel,ids.map(i=>[String(i),branch(i)]));
    selectStop.setAttribute('aria-label',en ? 'Trial stop' : '연습 도서관');
    const list = el('div',panel);
    function draw() {
      list.replaceChildren();
      const at = Number(selectStop.value);
      const combinations = choices.filter(c=>c.at === at).sort((a,b)=>a.metres-b.metres);
      const arrivals = combinations[0].arrivals;
      if (arrivals) el('div',list,(en ? 'Drop off ' : '전달 ') + names(arrivals));
      for (const choice of combinations) {
        const row = el('article',list);
        if (!choice.take) el('strong',row,en ? 'No pickup' : '수거 없이 인계');
        for (const {index,to} of route.orders) {
          if (!(choice.take & (1<<index))) continue;
          el('strong',row,letters[index].title[lang]);
          el('small',row,bindingLabel(route,index,en) + ' → ' + branch(to));
        }
        if (choice.broken) {
          el('div',row,(en ? 'Too many stops for ' : '경유 한도 초과 ') + names(choice.broken));
        } else if (!Number.isFinite(choice.metres)) {
          el('div',row,en ? 'These books need conflicting destinations. Choose fewer pickups.' :
            '다음에 꼭 들러야 할 목적지가 겹칩니다. 수거할 책을 줄여 보세요.');
        } else {
          el('div',row,(en ? 'Best possible total ' : '가능한 최단 완주 거리 ') + metres(current.metres+choice.metres));
          action(row,en ? 'Try this handoff' : '이 인계 연습',()=>{
            stack.push(handoff(route,current,route.stops[at],at,choice.take));
            show();
          });
        }
      }
    }
    selectStop.onchange = draw;
    draw();
  }
  show();
}
