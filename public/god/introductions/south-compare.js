import { directions, preferences, tally } from './south-guide.js';
import { day, limit } from './south-road.js';

export const priorities = {
  time: ['먼저 도착', 'Earliest arrival'],
  work: ['적게 일하기', 'Fewest shifts'],
  money: ['잔액 남기기', 'Most cash left'],
  friends: ['인연 모으기', 'Most friends'],
};
const exclusions = ['coach', 'rail', 'hike', 'room', 'bench'];
const cutoffs = [limit, 2 * day + 720, day + 1260, day + 840];
export const tripFilters = () => ({ deadline: limit, avoid: [] });

export function compareBox(ui, input) {
  const { tr, add, main, signal, action } = ui;
  const { s, via, when, word, won, city, line, pay, filters, choose } = input;
  const panel = add(main, 'details');
  panel.dataset.key = 'southCompare';
  add(panel, 'summary', tr('경로 비교와 조건 설정', 'Compare routes and set limits'));
  add(panel, 'small', tr('지금부터 적용합니다. 운반 수당을 빼고 계산하며, 같은 결과라면 먼저 도착하는 편을 고릅니다.',
    'Applies from here. Excludes future cargo bonuses. Earlier arrival breaks ties.'));
  const controls = add(panel, 'article');
  const select = add(controls, 'select');
  select.style.width = '100%';
  select.dataset.key = 'southCutoff';
  select.setAttribute('aria-label', tr('도착 기한', 'Arrive by'));
  for (const deadline of cutoffs) {
    const option = add(select, 'option', tr('도착 기한 ', 'Arrive by ') + when(deadline));
    option.value = String(deadline);
    option.selected = filters.deadline === deadline;
    option.disabled = s.time > deadline;
  }
  if (s.time > filters.deadline) {
    filters.deadline = limit;
    select.value = String(limit);
  }
  add(controls, 'p', tr('비교에서 제외할 항목', 'Exclude from comparison'));
  const buttons = add(controls, 'nav');
  const run = add(panel, 'button', tr('네 가지 경로 비교', 'Compare four routes'));
  run.type = 'button';
  run.dataset.key = 'southSearch';
  const progress = add(panel, 'p');
  progress.setAttribute('role', 'status');
  const list = add(panel, 'div');
  let request;
  function reset() {
    request?.abort();
    request = null;
    list.replaceChildren();
    progress.textContent = '';
    run.textContent = tr('네 가지 경로 비교', 'Compare four routes');
  }
  signal.addEventListener('abort', () => request?.abort(), { once: true });
  select.onchange = () => {
    reset();
    filters.deadline = Number(select.value);
  };
  for (const kind of exclusions) {
    const button = add(buttons, 'button', word(kind));
    button.type = 'button';
    button.dataset.key = 'southSkip-' + kind;
    const label = () => {
      const omit = filters.avoid.includes(kind);
      button.textContent = (omit ? '× ' : '') + word(kind);
      button.setAttribute('aria-pressed', String(omit));
    };
    button.onclick = () => {
      reset();
      if (filters.avoid.includes(kind)) filters.avoid = filters.avoid.filter(k => k !== kind);
      else filters.avoid.push(kind);
      label();
    };
    label();
  }
  function card(priority, journey) {
    const item = add(list, 'article');
    const label = add(item, 'strong', tr(...priorities[priority]));
    const { time, friends, money, work } = tally(journey);
    add(item, 'p', when(time) + ' / ' + won(money));
    add(item, 'small', tr('근무 ' + work + '회 / 인연 ' + friends + '명',
      work + ' shifts / ' + friends + ' friends'));
    const rest = journey.log.slice(s.log.length);
    add(item, 'p', [city(s.at), ...rest.filter(a => a.from !== a.to).map(a => city(a.to))].join(' → '));
    const details = add(item, 'details');
    add(details, 'summary', tr('상세 경로', 'Itinerary'));
    for (const a of rest) {
      const wait = a.depart - a.before;
      if (wait) add(details, 'small', city(a.from) + tr(' 대기 ' + wait + '분', ' wait ' + wait + ' min'), 'warn');
      add(details, 'p', when(a.depart) + ' / ' + line(a) + ' ' + pay(a));
    }
    const selectPlan = action(item, 'southUse-' + priority, tr('이 경로 따라가기', 'Follow this route'),
      () => choose(journey));
    selectPlan.setAttribute('aria-label', label.textContent + ' / ' + selectPlan.textContent);
    return label;
  }
  run.onclick = async () => {
    if (request) return reset();
    reset();
    request = new AbortController();
    const live = request.signal;
    const seen = new Map();
    run.textContent = tr('비교 중지', 'Cancel comparison');
    for (const priority of preferences) {
      progress.textContent = tr(...priorities[priority]) + ' ...';
      const result = await directions(s, via, live, undefined, { ...filters, priority });
      if (live.aborted) return;
      if (!result) break;
      const key = result.log.map(a => a.id).join('/');
      if (seen.has(key)) seen.get(key).textContent += ' / ' + tr(...priorities[priority]);
      else seen.set(key, card(priority, result));
    }
    progress.textContent = seen.size ? tr('서로 다른 경로 ' + seen.size + '개', 'Distinct routes ' + seen.size) :
      tr('조건에 맞는 경로가 없습니다. 도착 기한이나 제외 항목을 바꿔 보세요.',
        'No route matches. Relax the deadline or change the exclusions.');
    request = null;
    run.textContent = tr('다시 비교', 'Compare again');
  };
}
