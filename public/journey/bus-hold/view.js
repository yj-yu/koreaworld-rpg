import { SCENARIOS } from './scenarios.js';
import { createBook, evaluate, compareWithBaseline, frontier, choicesFor, formatTime } from './core.js';
import { styles } from './style.js';

export const words = {
  title: ['버스 출발 실험실', 'Bus dispatch lab'],
  close: ['실험실 닫기', 'Close dispatch lab'],
  back: ['노선 목록', 'Routes'],
  intro: ['세 정류장에서 출발 시각을 정해 지각하는 승객을 줄여 보세요.', 'Set departures at three stops to help more people arrive on time.'],
  fiction: ['가상 노선과 승객으로 계산한 실험입니다. 실제 운행 정보가 아닙니다.', 'This simulation uses fictional routes and passengers. It does not describe real services.'],
  temporary: ['이번 기록은 이 창에서만 유지됩니다.', 'New records last only in this tab.'],
  incompatible: ['다른 형식의 기록은 그대로 두고 이 창에서만 진행합니다.', 'An unfamiliar save was left intact. New progress stays in this tab.'],
  changed: ['다른 창에서 저장했습니다. 여기서 이어간 기록은 이 창에만 남습니다.', 'Another tab saved progress. Changes here stay in this tab.'],
  completed: ['마친 노선 {0} / {1}', 'Routes completed {0} / {1}'],
  start: ['첫 정류장으로', 'Go to first stop'],
  resume: ['{0}번째 정류장부터 계속', 'Resume at stop {0}'],
  review: ['지난 운행 보기', 'Review last run'],
  runs: ['완주 {0}회', 'Completed runs {0}'],
  discard: ['노선을 바꾸면 {0}에서 진행 중인 선택이 사라집니다. 완주 기록은 남습니다.', 'Switching routes clears the unfinished choices on {0}. Completed runs stay on file.'],
  keep: ['진행하던 운행으로', 'Resume current run'],
  switch: ['새 노선 열기', 'Switch routes'],
  step: ['출발 결정 {0} / {1}', 'Departure {0} / {1}'],
  undo: ['직전 출발 바꾸기', 'Change last departure'],
  retry: ['같은 노선 다시 운행', 'Retry this route'],
  forecast: ['이후 정류장에서 추가로 기다리지 않을 때의 예상 결과입니다.', 'Forecasts assume no extra hold at later stops.'],
  prompt: ['이 정류장에서 얼마나 더 기다릴까요?', 'How long will you hold here?'],
  schedule: ['시간표', 'Timetable'],
  predicted: ['지금 바로 출발할 때의 예상', 'Forecast if you leave now'],
  actual: ['출발 시각', 'Departure'],
  depart: ['대기 없이 출발', 'Leave now'],
  hold: ['{0}초 대기', 'Hold {0}s'],
  seconds: ['{0}초', '{0}s'],
  walk: ['하차 후 도보 {0}초', 'Walk {0}s after leaving the bus'],
  use: ['이 운행과 비교', 'Compare this plan'],
  change: ['다른 운행', 'Alternative'],
  samePlan: ['이번 운행과 같습니다.', 'Same plan as this run.'],
  totalHold: ['추가 대기 합계', 'Total hold'],
  noDue: ['도착 기한 없음', 'No deadline'],
  leaving: ['{0} 출발', 'Leave at {0}'],
  risk: ['지각 {0}명', 'Late {0}'],
  lose: ['환승 놓침 {0}명', 'Missed transfer {0}'],
  miss: ['승차 놓침 {0}명', 'Left behind {0}'],
  board: ['승차 {0}명, 하차 {1}명, 출발 시 {2}명', '{0} board, {1} get off, {2} on board at departure'],
  recover: ['다음 구간에서 만회할 수 있는 지연은 최대 {0}초입니다.', 'The next leg can make up at most {0} seconds.'],
  groups: ['승객별 일정', 'Rider schedules'],
  outcomes: ['승객별 도착 변화', 'Arrival changes by group'],
  already: ['이미 탑승 중', 'Already on board'],
  ready: ['{0}에 승차 준비', 'Ready at {0}'],
  transfer: ['{0} 환승, 도보 {1}초', 'Transfer at {0}, {1}s walk'],
  due: ['도착 기한 {0}', 'Due by {0}'],
  arrives: ['도착 {0}', 'Arrival {0}'],
  waits: ['버스 대기 {0}초, 환승 대기 {1}초', 'Wait for bus {0}s, for transfer {1}s'],
  missed: ['이번 버스 놓침', 'Missed this bus'],
  lost: ['첫 환승 놓침', 'Missed first transfer'],
  late: ['{0}초 지각', '{0}s late'],
  onTime: ['기한 내 도착', 'On time'],
  earlier: ['{0}초 단축', '{0}s earlier'],
  later: ['{0}초 늦어짐', '{0}s later'],
  same: ['도착 변화 없음', 'Same arrival'],
  result: ['운행 결과', 'Run report'],
  benchmark: ['기준은 모든 정류장에서 추가 대기 없이 출발한 운행입니다.', 'The baseline leaves every stop without an extra hold.'],
  ranking: ['위 항목부터 차례로 비교해 더 작은 값을 낸 운행을 최고 기록으로 남깁니다.', 'The best run wins on the first row that differs, with lower values preferred.'],
  item: ['비교 항목', 'Measure'],
  baseline: ['기준 운행', 'Baseline'],
  run: ['이번 운행', 'This run'],
  best: ['최고 기록', 'Best'],
  latePeople: ['지각 인원', 'Late riders'],
  missedConnection: ['환승 놓친 인원', 'Missed transfer'],
  missedBoard: ['승차 놓친 인원', 'Missed bus'],
  passengerSeconds: ['전체 승객 소요 시간 합계', 'Total rider time'],
  terminalDelay: ['종점 지연', 'Final delay'],
  worstLate: ['가장 긴 지각', 'Longest delay past deadline'],
  plan: ['정류장 순서대로 추가 대기', 'Extra holds in stop order'],
  other: ['다른 출발 전략', 'Other departure plans'],
  trade: ['어느 한 결과를 더 개선하려면 다른 결과를 양보해야 하는 운행들입니다.', 'In each of these plans, improving one measure would make another worse.'],
  busInterval: ['다음 버스 간격 {0}초', 'Bus interval {0}s'],
  onward: ['환승 간격 {0}초, 이후 이동 {1}초', 'Transfer interval {0}s, then a {1}s ride'],
};

function add(parent, tag, text, cls) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  parent.append(node);
  return node;
}

function button(parent, id, label, click) {
  const b = add(parent, 'button', label);
  b.type = 'button';
  b.dataset.bus = id;
  b.addEventListener('click', click);
  return b;
}

const block = (parent, cls = 'bh-tight') => add(parent, 'div', '', cls);
const measures = ['latePeople', 'missedConnection', 'missedBoard', 'passengerSeconds', 'terminalDelay', 'worstLate', 'totalHold'];

function routeList(ui) {
  const { page, t, tr, state, open } = ui;
  const intro = block(page);
  add(intro, 'h2', t('intro'));
  add(intro, 'p', t('fiction'), 'bh-note');
  const done = SCENARIOS.filter(s => state.records[s.id]).length;
  add(intro, 'strong', t('completed', done, SCENARIOS.length), 'bh-sky');
  const list = block(page, 'bh-list');
  SCENARIOS.forEach((s, i) => {
    const record = state.records[s.id];
    const n = state.current?.id === s.id ? state.current.holds.length : 0;
    const active = n > 0 && n < s.stops.length - 1;
    const card = button(list, 'start-' + i, '', () => open(s));
    const row = block(card, 'bh-row');
    add(row, 'strong', tr(s, 'title'));
    if (record) add(row, 'small', t('runs', record.attempts));
    add(card, 'span', tr(s, 'context'), 'bh-note');
    const review = record && (n > 0 || state.current?.id !== s.id);
    const action = active ? t('resume', n + 1) : t(review ? 'review' : 'start');
    add(card, 'span', action + ' →', 'bh-sky');
  });
}

function timetable(ui, s, run, step) {
  const { page, t, tr } = ui;
  const line = block(page, 'bh-line');
  s.stops.forEach((stop, i) => {
    const row = block(line);
    if (i === step) row.setAttribute('aria-current', 'step');
    add(row, 'strong', tr(stop, 'name'));
    add(row, 'small', t('schedule') + ' ' + formatTime(s, stop.at));
    add(row, 'span', formatTime(s, run.stops[i].departure));
    if (i < step) add(row, 'small', t(run.holds[i] ? 'hold' : 'depart', run.holds[i]));
  });
}

function groupList(ui, s, run, comparison) {
  const { page, t, tr } = ui;
  const time = sec => formatTime(s, sec);
  const list = block(page, 'bh-groups');
  add(list, 'h3', t(comparison ? 'outcomes' : 'groups'));
  s.groups.forEach((g, i) => {
    const item = run.groups[i];
    const card = block(list);
    const heading = block(card, 'bh-row');
    add(heading, 'strong', tr(g, 'label') + ' × ' + g.count);
    if (comparison) {
      const diff = comparison.groups[i].delta;
      const delta = diff === 0 ? 'same' : diff < 0 ? 'earlier' : 'later';
      add(heading, 'strong', t(delta, Math.abs(diff)), diff < 0 ? 'bh-good' : diff > 0 ? 'bh-cost' : 'bh-note');
    }
    const origin = g.from < 0 ? t('already') : tr(s.stops[g.from], 'name') + ' ' + t('ready', time(g.ready));
    add(card, 'p', origin + ' → ' + tr(s.stops[g.to], 'name'), 'bh-sky');
    const path = g.connection === null ? t('walk', g.walk) : t('transfer', time(g.connection), g.walk);
    add(card, 'p', path + ', ' + (g.deadline === null ? t('noDue') : t('due', time(g.deadline))));
    const status = block(card, 'bh-row');
    add(status, 'span', t('arrives', time(item.arrival)));
    if (!item.boarded) add(status, 'span', t('missed'), 'bh-cost');
    if (item.missedConnection) add(status, 'span', t('lost'), 'bh-cost');
    if (g.deadline !== null) add(status, 'span', item.late ? t('late', item.lateBy) : t('onTime'), item.late ? 'bh-cost' : 'bh-good');
    const notes = [];
    if (g.from >= 0) notes.push(t('busInterval', g.busHeadway));
    if (g.connection !== null) notes.push(t('onward', g.headway, g.ride));
    if (notes.length) add(card, 'small', notes.join(', '));
    if (comparison) add(card, 'small', t('waits', item.firstBusWait, item.connectionWait));
  });
}

function decision(ui, s, holds) {
  const { page, t, tr, book, draw } = ui;
  const step = holds.length;
  const choices = choicesFor(s, holds);
  const forecast = choices[0].result;
  const intro = block(page);
  const row = block(intro, 'bh-row');
  add(row, 'strong', t('step', step + 1, s.stops.length - 1) + ' / ' + tr(s, 'title'), 'bh-sky');
  if (step) button(row, 'undo', t('undo'), () => { if (book.undo()) draw(s); });
  add(intro, 'h2', tr(s.stops[step], 'name') + ' ' + formatTime(s, forecast.stops[step].arrival));
  add(intro, 'p', t('prompt'));
  add(intro, 'small', t('forecast'));
  const actions = block(page, 'bh-choices');
  for (const { hold, result } of choices) {
    const { metrics, stops } = result;
    const option = button(actions, 'hold-' + hold, '', () => { if (book.choose(hold)) draw(s); });
    add(option, 'strong', hold === 0 ? t('depart') : t('hold', hold), 'bh-sky');
    add(option, 'span', t('leaving', formatTime(s, stops[step].departure)));
    add(option, 'span', t('risk', metrics.latePeople), metrics.latePeople ? 'bh-cost' : 'bh-good');
    add(option, 'small', t('lose', metrics.missedConnection));
    add(option, 'small', t('miss', metrics.missedBoard));
  }
  const notes = block(page);
  add(notes, 'p', tr(s, 'context'));
  add(notes, 'p', t('recover', s.stops[step + 1].recover), 'bh-note');
  add(notes, 'h3', t('predicted'));
  timetable(ui, s, forecast, step);
  groupList(ui, s, forecast);
}

function scoreTable(ui, parent, columns) {
  const { t } = ui;
  const table = add(parent, 'table');
  const top = add(add(table, 'thead'), 'tr');
  for (const key of ['item', ...Object.keys(columns)]) add(top, 'th', t(key)).scope = 'col';
  const body = add(table, 'tbody');
  for (const key of measures) {
    const row = add(body, 'tr');
    add(row, 'th', t(key)).scope = 'row';
    for (const { metrics, holds } of Object.values(columns)) {
      const value = key === 'totalHold' ? holds.reduce((sum, h) => sum + h, 0) : metrics[key];
      add(row, 'td', ['latePeople', 'missedConnection', 'missedBoard'].includes(key) ? value : t('seconds', value));
    }
  }
}

function report(ui, s, holds) {
  const { t, tr, page, book, state, draw } = ui;
  const record = state.records[s.id];
  const comparison = compareWithBaseline(s, holds);
  const { baseline, actual } = comparison;
  const best = evaluate(s, record.best);
  const intro = block(page);
  const row = block(intro, 'bh-row');
  add(row, 'strong', t('result') + ' / ' + t('runs', record.attempts), 'bh-sky');
  button(row, 'restart', t('retry'), () => { if (book.restart(s.id)) draw(s); });
  add(intro, 'h2', tr(s, 'title'));
  add(intro, 'p', t('benchmark'));
  scoreTable(ui, page, { baseline, run: actual, best });
  const summary = block(page);
  add(summary, 'small', t('ranking'));
  const planText = plan => plan.holds.map(n => t('seconds', n)).join(' → ');
  add(summary, 'p', t('plan'));
  for (const [key, plan] of [['run', actual], ['best', best]]) {
    const line = block(summary, 'bh-row');
    add(line, 'span', t(key));
    add(line, 'strong', planText(plan), 'bh-sky');
  }
  const alternatives = add(page, 'details');
  add(alternatives, 'summary', t('other'));
  add(alternatives, 'p', t('trade'), 'bh-note');
  for (const plan of frontier(s)) {
    if (plan.holds.every((n, i) => n === holds[i])) {
      add(alternatives, 'p', planText(plan) + ' / ' + t('samePlan'), 'bh-good');
      continue;
    }
    const detail = add(alternatives, 'details');
    add(detail, 'summary', planText(plan) + ' / ' + t('use'));
    scoreTable(ui, detail, { run: actual, change: plan });
  }
  add(page, 'h3', t('actual'));
  timetable(ui, s, actual, holds.length);
  const log = block(page);
  actual.stops.forEach((stop, i) => add(log, 'small', tr(s.stops[i], 'name') + ' / ' + t('board', stop.boarded, stop.alighted, stop.onboard)));
  groupList(ui, s, actual, comparison);
}

// Keep a temporary session usable after closing the desk. A normal save is
// read again on reopen so another tab's finished routes become visible.
let temporary;
export function showBusHold() {
  const existing = document.getElementById('bus-hold');
  if (existing?.open) return existing;
  existing?.remove();
  const owner = document.activeElement;
  const book = temporary ?? createBook();
  const english = !!globalThis.__i18n?.on;
  const t = (key, ...args) => words[key][Number(english)].replace(/\{(\d+)\}/g, (_, n) => args[n]);
  const tr = (obj, key) => obj[english ? key + 'En' : key];
  const dialog = add(document.body, 'dialog');
  dialog.id = 'bus-hold';
  dialog.lang = english ? 'en' : 'ko';
  dialog.translate = false;
  dialog.setAttribute('aria-label', t('title'));
  add(dialog, 'style', styles);
  const header = block(dialog, 'bh-head');
  const heading = add(header, 'strong', t('title'));
  const back = button(header, 'back', '← ' + t('back'), () => draw(null, active));
  button(header, 'close', '×', () => dialog.close()).setAttribute('aria-label', t('close'));
  const status = add(dialog, 'p', '', 'bh-status');
  status.setAttribute('role', 'status');
  const panel = block(dialog, 'bh-page');
  panel.tabIndex = -1;
  let active;

  function begin(s) {
    if (book.begin(s.id)) draw(s);
  }

  function open(s) {
    const current = book.snapshot().current;
    if (!current || current.id === s.id || !current.holds.length || current.holds.length === 3) return begin(s);
    const previous = SCENARIOS.find(item => item.id === current.id);
    active = s;
    heading.hidden = true;
    back.hidden = false;
    panel.replaceChildren();
    const prompt = block(panel, 'bh-stack');
    add(prompt, 'h2', tr(s, 'title'));
    add(prompt, 'p', t('discard', tr(previous, 'title')));
    button(prompt, 'keep', t('keep'), () => begin(previous));
    button(prompt, 'switch', t('switch'), () => begin(s));
    panel.focus({ preventScroll: true });
  }

  function draw(s, focus) {
    active = s;
    back.hidden = !s;
    heading.hidden = !!s;
    const state = book.snapshot();
    status.textContent = book.status === 'saved' ? '' : t(book.status);
    panel.replaceChildren();
    const page = block(panel, 'bh-stack');
    const ui = { page, t, tr, book, state, draw, open };
    if (!s) routeList(ui);
    else {
      const { holds } = state.current;
      if (holds.length < s.stops.length - 1) decision(ui, s, holds);
      else report(ui, s, holds);
      add(page, 'small', t('fiction'));
    }
    const target = focus && page.querySelector('[data-bus="start-' + SCENARIOS.indexOf(focus) + '"]');
    panel.scrollTop = 0;
    (target || panel).focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'nearest' });
  }

  dialog.addEventListener('close', () => {
    if (book.status !== 'saved') temporary = book;
    dialog.remove();
    if (owner?.isConnected && !document.querySelector('dialog[open]')) owner.focus({ preventScroll: true });
  }, { once: true });
  for (const type of ['keydown', 'keyup', 'pointerdown', 'touchstart', 'wheel']) {
    dialog.addEventListener(type, event => event.stopPropagation());
  }
  try {
    dialog.showModal();
    draw(null);
    return dialog;
  } catch (error) {
    dialog.remove();
    throw error;
  }
}
