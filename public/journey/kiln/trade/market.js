import { signal } from './signal.js';
import { button, element, select } from '../../directory-controls.js';
import { clock, closing, places, crossing } from './district.js';
import { desk } from './desk.js';
import { advance } from './round.js';
import { chart, locate } from './chart.js';
import { terms } from './terms.js';
import { loading } from './loading.js';
import { record } from './record.js';

export function market(root, t, refresh) {
  const work = element('div', root, null, 'kc-trade-work');
  const closed = element('p', root, t('담아 둔 일정을 확정하거나 마지막 일정을 빼면 새 길을 짤 수 있어요.',
    'Commit the schedule or drop its last shift to plan another route.'));
  const report = element('output', root);
  const ledger = record(root, t);
  signal(root, t);
  const drafts = new WeakMap();
  let log, office, words;
  element('p', work, t('해가 지기 전에 짐을 모두 거래하고 가마터로 돌아오세요. 한 달에 장터마다 한 번, 거래에는 30분이 걸립니다. 귀환한 길 하나가 일손 한 번입니다.',
    'Trade the entire load and return before dusk. Each stall trades once per month. A sale takes 30 minutes. A round trip costs one shift.'));
  element('small', work, t('출발 뒤에는 짐을 바꿀 수 없습니다. 이동을 처음으로 돌리면 다시 실을 수 있어요. 계획 중인 길은 일정을 바꾸거나 공방을 닫으면 사라집니다.',
    'Reset your route to repack after departure. Changing the schedule or closing the studio clears an unqueued route.'));
  const load = loading(work, t, render);
  const figure = element('div', work, null, 'kc-trade-map');
  const time = element('strong', figure);
  const canvas = element('canvas', figure);
  canvas.setAttribute('role', 'img');
  canvas.onclick = event => {
    const id = locate(canvas, event);
    if (id === -1) return;
    destination.value = String(id);
    inspect();
  };
  element('small', figure, t('주황색은 이동한 길, 점선은 나룻배입니다. 지도에서 장터를 누르면 주문을 볼 수 있어요.',
    'Orange shows your path. Dotted lines are ferries. Select a market on the map to see its order.'));
  const cargo = element('output', figure);
  const tools = element('div', figure, null, 'kc-tools kc-merchant-edits');
  const back = button(tools, t('무르기', 'Undo'), () => { if (office.back()) render(); });
  const forward = button(tools, t('다시 진행', 'Redo'), () => { if (office.forward()) render(); });
  const clear = button(tools, t('길 지우기', 'Reset route'), () => { office.reset(); render(); });
  const wait = button(tools, t('30분 뒤 출발', 'Leave 30 min later'), () => move('w'));
  const route = element('div', work, null, 'kc-merchant-drive');
  const tip = element('output', route);
  const help = button(route, t('다음 길 추천', 'Suggest next step'), () => {
    const advice = office.hint();
    if (!advice) {
      tip.textContent = t('이 순서로는 제때 돌아오지 못합니다. 짐 조합을 바꿔 보세요.',
        'No timely return for this stack. Try a different load.');
      return;
    }
    const key = advice.path[0];
    const step = key === 'x' ? t('여기서 거래', 'Trade here') : words.place(Number(key));
    tip.textContent = (advice.undo ? t('먼저 무를 횟수 ', 'Undo first ') + advice.undo : step) +
      t(' / 귀환 ', ' / Return ') + clock(advice.time) + ' / ' + words.goods(advice.gains);
    const target = advice.undo ? back : key === 'x' ? trade : paths.querySelector('[data-stop="' + key + '"]');
    target.classList.add('kc-road-hint');
  });
  const trade = button(route, t('여기서 거래', 'Trade here'), () => move('x'));
  const local = element('small', route);
  const paths = element('div', route, null, 'kc-merchant-paths');
  const gains = element('output', work);
  const send = button(work, t('교역을 일정에 담기', 'Queue trading round'), () => {
    if (!office.submit(log)) {
      report.textContent = t('일정이 바뀌었습니다. 출발 조건을 다시 확인하세요.', 'Schedule changed. Recheck the departure conditions.');
      return;
    }
    drafts.delete(log.plan);
    refresh();
    report.textContent = t('일정에 담았습니다. 마을에서 일정을 확정하면 반영됩니다.',
      'Queued. Commit the village schedule to settle this trade.');
    report.scrollIntoView({ block: 'center' });
  });
  send.className = 'kc-market-submit';
  const inspector = element('div', work, null, 'kc-card kc-market-order');
  const destination = select(inspector, places.map((pair, i) => [String(i), i + ' ' + t(...pair)]));
  destination.setAttribute('aria-label', t('장터 주문 확인', 'Inspect market order'));
  destination.value = '1';
  destination.onchange = inspect;
  const sign = element('strong', inspector);
  const letter = element('p', inspector);
  const roads = element('div', inspector);
  const trip = element('details', work);
  element('summary', trip, t('경로와 대기 시간', 'Route and waiting times'));
  const list = element('ol', trip);
  const placeholder = { at: 0, mask: 0, time: 0 };
  function inspect() {
    const target = Number(destination.value);
    const { map } = office;
    const stall = map.stalls[target];
    const run = office.run;
    const state = run?.state ?? placeholder;
    chart(canvas, map, run?.frames ?? [placeholder], target);
    sign.textContent = stall ? words.sign(stall) : words.place(0) + ' / ' + clock(0) + '-' + clock(closing);
    letter.textContent = stall ? ((map.closed | state.mask) & (1 << target) ? words.failure('served') : t(...stall.request)) :
      t('짐을 모두 비우고 여기로 돌아오세요.', 'Return here with an empty rack.');
    roads.replaceChildren();
    for (const link of map.links[target]) {
      const timetable = link.period > 1 ? t(' / 첫배 ', ' / First ferry ') + clock(link.first) +
        t(' / 배차 간격 ', ' / Interval ') + link.period * 30 + t('분', ' min') : '';
      element('small', roads, '→ ' + words.place(link.to) + ' / ' + link.time * 30 + t('분', ' min') + timetable);
    }
  }
  function move(key) {
    if (office.move(key)) {
      destination.value = String(office.run.state.at);
      render();
    }
  }
  function render() {
    report.textContent = tip.textContent = '';
    back.classList.remove('kc-road-hint');
    trade.classList.remove('kc-road-hint');
    load(office, words);
    const { map, run } = office;
    const state = run?.state ?? placeholder;
    time.textContent = words.place(state.at) + ' / ' + clock(state.time) + ' → ' + clock(closing);
    canvas.setAttribute('aria-label', time.textContent);
    cargo.textContent = !run ? '' : state.rack.length ?
      t('내릴 순서 ', 'Unload order ') + state.rack.slice().reverse().map(words.item).join(' → ') :
      state.done ? words.failure('over') : t('빈 짐칸 / 가마터로 돌아오세요.', 'Empty rack / Return to the kiln.');
    back.disabled = clear.disabled = !office.path;
    forward.disabled = !office.redoable;
    wait.disabled = !run || !advance(map, state, 'w').next;
    help.disabled = !run || state.done;
    const deal = run && advance(map, state, 'x');
    trade.disabled = !deal?.next;
    local.textContent = !run ? '' : deal.reason ? words.failure(deal.reason) : words.event(deal.event, deal.next);
    paths.replaceChildren();
    if (!state.done) {
      for (const link of map.links[state.at]) {
        const key = String(link.to);
        const { arrival, wait } = crossing(link, state.time);
        const step = run && advance(map, state, key);
        const entry = element('div', paths);
        const go = button(entry, words.place(link.to) + ' ' + clock(arrival), () => move(key));
        go.disabled = !step?.next;
        go.dataset.stop = key;
        const label = step?.reason ? words.failure(step.reason) : words.wait(wait);
        if (label) element('small', entry, label);
      }
    }
    gains.textContent = run ? words.goods(state.gains) : '';
    send.disabled = !state.done;
    list.replaceChildren();
    trip.hidden = !office.path;
    run?.events.forEach((event, i) => element('li', list, words.event(event, run.frames[i + 1])));
    inspect();
  }
  return (record, text) => {
    log = record;
    words = terms(t, text);
    ledger(record, text, words);
    report.textContent = '';
    const { past, draft } = log.current();
    work.hidden = draft.state.month >= 12 || draft.state.month !== past.state.month;
    closed.hidden = !work.hidden || past.state.month >= 12;
    if (work.hidden) return;
    const key = log.page.turns.slice(0, log.page.cursor).concat(log.page.queue).join('/');
    let entry = drafts.get(log.plan);
    if (!entry || key !== entry.key) {
      entry = { key, office: desk(log.plan, draft.state) };
      drafts.set(log.plan, entry);
    }
    office = entry.office;
    render();
  };
}
