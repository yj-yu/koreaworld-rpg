import { neighbours, requests, network, favours } from './neighbours.js';
import { advice, notebook, options, status, talks } from './encounter.js';
import { drawRoute } from './atlas.js';

const entries = new Map();
let selected = 0;
const entry = i => {
  if (!entries.has(i)) entries.set(i, {
    book: notebook(requests[i]), talk: 0, priority: 0, hint: false, wide: false, compare: 0,
  });
  return entries.get(i);
};

export const soloPort = {
  read(i) {
    const book = entries.get(i)?.book;
    if (!book) return null;
    const data = book.save();
    return data[0].length || data[2].length ? data : null;
  },
  install(i, restored) {
    entries.delete(i);
    entry(i).book = restored.book;
  },
};

export function visitSolo(index) {
  if (Number.isInteger(index) && requests[index]) selected = index;
}

export function soloPanel(ui) {
  const { main, tr, action, select, add, minute, signal } = ui;
  const item = entry(selected);
  const { book } = item;
  const request = requests[selected];
  const { state, redo, records } = book.snapshot();
  const count = state.path.length;
  const result = status(request, state);
  const text = pair => tr(...pair);
  const name = id => tr(neighbours[id].displayName, neighbours[id].en);
  const minutes = n => n + tr('분', ' min');
  const travel = ride => ride ? tr('자전거', 'Bike') : tr('도보', 'Walk');
  const cost = s => minute(s.time) + ' / ' + s.walk + ' m / 🚲 ' + (request.passes - s.passes);
  const bar = add(main, 'nav');
  let total = 0;
  const labels = requests.map((r, i) => {
    const solved = entries.get(i)?.book.snapshot().records.length;
    if (solved) total++;
    return (solved ? '✓ ' : '') + (i + 1) + '. ' + text(r.title);
  });
  select(bar, 'request', tr('이웃 의뢰', 'Neighbour requests'), labels, selected, i => { selected = i; });
  add(bar, 'strong', total + ' / ' + requests.length);
  add(main, 'p', text(request.story));
  const report = add(main, 'article');
  report.setAttribute('role', 'status');
  add(report, 'strong', name(state.at) + ' ' + minute(state.time) + ' → ' +
    name(request.target) + ' ' + minute(request.deadline));
  add(report, 'small', tr('남은 자전거 표 ', 'Bike passes left ') + state.passes +
    tr(' / 걸은 거리 ', ' / Walked ') + state.walk + ' m');
  request.errands.forEach((id, i) => {
    add(report, 'div', (i < state.next ? '✓ ' : '○ ') + name(id) + ' / ' + text(favours[id]),
      i < state.next ? 'ok' : id === state.at ? 'warn' : '');
  });
  const messages = {
    done: tr('전달 완료! 만난 순서대로 길을 그렸습니다.', 'Delivered! Your route is on the map.'),
    missed: tr('부탁받은 일이 남아 있습니다. 앞선 만남으로 돌아가세요.', 'Unfinished errand. Go back to an earlier meeting.'),
    lost: tr('이쪽으로는 목표에 닿지 않습니다.', 'This branch cannot reach your contact.'),
    late: tr('약속 시간을 넘겼습니다.', 'The appointment has passed.'),
  };
  if (result !== 'open') add(report, 'strong', messages[result], result === 'done' ? 'ok' : 'warn');
  ui.finishPanel(ui, main, 'solo', selected, result === 'done' ? state.path.map(l => l.key) : null);
  function after(fn) {
    return () => {
      fn();
      item.talk = 0;
      item.compare = 0;
      item.hint = false;
    };
  }
  const tools = add(main, 'nav');
  action(tools, 'previous', tr('한 걸음 전', 'Step back'), after(() => book.seek(count - 1)), !count);
  action(tools, 'forward', tr('다시 가기', 'Step forward'), after(() => book.seek(count + 1)), !redo);
  action(tools, 'restart', tr('처음부터', 'Restart'), after(book.reset), !count && !redo);
  if (result !== 'done') {
    action(tools, 'hint', item.hint ? tr('힌트 닫기', 'Hide tip') : tr('길 묻기', 'Ask the way'),
      () => { item.hint = !item.hint; });
    if (item.hint) {
      const guide = add(main, 'article');
      select(guide, 'priority', tr('길 선택 기준', 'Route preference'),
        [tr('빠른 도착', 'Earliest arrival'), tr('걷기 최소', 'Least walking'), tr('표 아끼기', 'Save passes')],
        item.priority, i => { item.priority = i; });
      const tip = advice(request, state, ['time', 'walk', 'passes'][item.priority]);
      if (tip?.back) {
        add(guide, 'p', tr('이 길에서는 늦거나 부탁을 놓칩니다. ', 'A deadline or errand blocks this route. ') +
          tr('돌아갈 단계 수 ', 'Steps to undo ') + tip.back);
        action(guide, 'rewind', tr('갈림길로 돌아가기', 'Return to fork'), after(() => book.seek(count - tip.back)));
      } else if (tip?.leg) {
        const leg = tip.leg;
        add(guide, 'p', text(talks[leg.talk].label) + ' → ' + name(leg.to) + ' / ' + travel(leg.ride));
        add(guide, 'small', tr('예상 도착 ', 'Projected finish ') + cost(tip.best));
      }
    }
  }
  if (result === 'open') {
    const pause = request.breaks?.[state.at];
    if (pause) add(main, 'p', tr('대화 중단 시간 ', 'Unavailable ') + minute(pause[0]) + ' ~ ' + minute(pause[1]), 'warn');
    add(main, 'p', tr('이야기를 듣거나 일을 도우면 더 먼 사람도 소개받습니다.',
      'Listen or help to unlock more distant introductions.'));
    const menu = add(main, 'section');
    talks.forEach((t, i) => {
      const label = i === 2 ? text(favours[state.at]) : text(t.label);
      const btn = action(menu, 'talk' + i, label + ' +' + minutes(t.minutes), () => { item.talk = i; });
      btn.setAttribute('aria-pressed', String(item.talk === i));
    });
    const choices = options(request, state);
    for (const edge of network[state.at]) {
      const card = add(main, 'article');
      const kind = edge.kind === 'f' ? tr('친구', 'Friend') :
        edge.kind === 'n' ? tr('이웃', 'Neighbour') : tr('동료', 'Colleague');
      add(card, 'strong', name(edge.id) + ' / ' + kind + ' / ' + edge.metres + ' m');
      if (item.talk < edge.trust) {
        add(card, 'small', tr('소개 조건 ', 'Requires ') +
          (edge.trust === 2 ? text(favours[state.at]) : text(talks[1].label)));
        continue;
      }
      const legs = choices.filter(c => c.leg.to === edge.id && c.leg.talk === item.talk);
      if (legs[0].leg.wait) add(card, 'small', tr('휴식 대기 ', 'Wait for break ') + minutes(legs[0].leg.wait));
      if (request.noBike?.includes(edge.id)) add(card, 'small', tr('보행 전용', 'Pedestrians only'));
      const row = add(card, 'section');
      for (const { leg } of legs) {
        const label = travel(leg.ride) + ' → ' + minute(leg.time);
        action(row, 'visit' + leg.key, label, after(() => book.move(leg.key))).setAttribute('aria-label', name(edge.id) + ' ' + label);
      }
    }
  } else if (result === 'done') {
    const controls = add(main, 'section');
    action(controls, 'zoom', item.wide ? tr('경로 확대', 'Zoom in') : tr('마포구 보기', 'Mapo view'),
      () => { item.wide = !item.wide; });
    const others = records.filter(r => r.path.some((l, i) => state.path[i].key !== l.key));
    if (others.length) {
      select(controls, 'compareRun', tr('기록 비교', 'Compare runs'),
        [tr('내 기록 비교', 'Compare a record'), ...others.map(cost)], item.compare, i => { item.compare = i; });
    }
    const previous = others[item.compare - 1];
    drawRoute(main, state, tr, signal, item.wide, previous);
    add(main, 'small', tr('초록은 도보, 노랑은 자전거입니다. 선은 만난 순서를 잇습니다.',
      'Green for walking, gold for biking. Lines connect meeting points in order.'));
    if (previous) {
      add(main, 'small', tr('점선 기록 ', 'Dashed route ') + previous.path.map(l => name(l.to)).join(' → '));
      const signed = n => n > 0 ? '+' + n : String(n);
      add(main, 'p', tr('기록과의 차이 ', 'Change from record ') + minutes(signed(state.time - previous.time)) +
        ' / ' + signed(state.walk - previous.walk) + ' m / 🚲 ' + signed(previous.passes - state.passes));
    }
    if (selected + 1 < requests.length) action(main, 'next', tr('다음 의뢰', 'Next request'), () => selected++).className = 'go';
  }
  if (count) {
    const log = add(main, 'article');
    add(log, 'strong', tr('만남 기록', 'Visit log'));
    state.path.forEach((leg, i) => {
      const row = add(log, 'section');
      action(row, 'back' + i, i + '. ' + name(leg.from), after(() => book.seek(i)));
      add(row, 'small', text(talks[leg.talk].label) + ' / ' + travel(leg.ride) + ' → ' + minute(leg.time) + ' ' + name(leg.to));
    });
  }
  add(main, 'small', tr('가상의 의뢰입니다. 기록은 이 탭에서만 유지됩니다.', 'Fictional requests. Records stay in this tab.'));
}
