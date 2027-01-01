import { button, el, seconds } from '../transfer/views.js';
import { arrow, who } from './map.js';
import { signsAt, simulate } from './simulation.js';

const reasons = {
  unsigned: ['방향을 몰라 멈췄어요.', 'Waiting for a sign.'],
  loop: ['같은 지점으로 돌아왔어요.', 'Returned to the same point.'],
  closed: ['통로 문이 닫혔어요.', 'The gate has closed.'],
  stairs: ['유모차로 갈 수 없는 계단이에요.', 'Stairs block the stroller.'],
  wrong: ['다른 출구에 도착했어요.', 'Reached the wrong exit.'],
  late: ['기한을 넘겼어요.', 'Past the deadline.'],
  arrived: ['도착했어요.', 'Arrived.']
};

const errors = {
  mixed: ['공통 표지와 출구별 표지는 섞을 수 없어요. 이 갈림길의 표지를 먼저 지우세요.',
    'Clear this fork before changing between shared and exit-specific signs.'],
  empty: ['이곳에는 지울 표지가 없어요.', 'No signs to clear here.'],
  slots: ['이 갈림길의 자리가 꽉 찼어요. 앞에서 경로를 나눠 보세요.',
    'No more slots here. Split the routes earlier.'],
  same: ['이미 같은 표지가 있어요.', 'This sign is already in place.'],
  budget: ['표지를 모두 썼어요. 공통 표지로 공간을 아껴 보세요.',
    'All panels used. Try sharing one arrow.'],
  invalid: ['이 방향으로 연결된 통로가 없어요.', 'No corridor in that direction.']
};

export function explain(error, t) {
  return t(errors[error] || errors.invalid);
}

export function exitName(goal, t) {
  return goal === 'all' ? t(['모두', 'Everyone']) : t(['출구', 'Exit']) + ' ' + (goal + 1);
}

export function instruction(node, goal, to, t) {
  return (node + 1) + ' / ' + exitName(goal, t) + ' ' + arrow(node, to) + ' ' + (to + 1);
}

export function riderList(game, passenger, t) {
  const row = el('div', 'wf-riders');
  for (const path of game.report.paths) {
    const { rider, index } = path;
    const item = button('person-' + index, null);
    item.setAttribute('aria-pressed', String(index === passenger));
    const icon = path.reason === 'arrived' ? ' ✓' : '';
    const label = who(index) + ' → ' + exitName(rider.goal, t) + icon;
    const window = [seconds(path.start, t), seconds(rider.due, t)].join(' → ');
    item.append(el('strong', '', label), el('span', '', window));
    if (rider.stepFree) item.append(el('small', '', t(['계단 제외', 'No stairs'])));
    row.append(item);
  }
  return row;
}

export function outcome(path, t) {
  const state = el('div', 'wf-outcome');
  const line = [
    who(path.index),
    t(['위치', 'At']) + ' ' + (path.node + 1),
    seconds(path.time, t)
  ].join(' / ');
  state.append(el('strong', '', line));
  const color = path.reason === 'arrived' ? 'wf-ok' : path.reason === 'unsigned' ? 'wf-gold' : 'wf-error';
  state.append(el('p', color, t(reasons[path.reason])));
  if (path.reason === 'closed') {
    const delay = path.time - path.blocked.closes;
    state.append(el('p', 'wf-sub', t(['문이 닫힌 뒤 지난 시간', 'Gate missed by']) + ' ' + seconds(delay, t)));
  }
  return state;
}

export function editor(game, selected, scope, suggested, t) {
  const { board, signs } = game;
  const panel = el('div', 'wf-editor');
  const entries = signsAt(signs, selected);
  const head = el('div', 'wf-head');
  head.append(el('strong', '', t(['갈림길', 'Fork']) + ' ' + (selected + 1)),
    el('span', 'wf-sub', t(['자리', 'Slots']) + ' ' + entries.length + '/' + board.capacity[selected]));
  panel.append(head);
  if (entries.length) {
    for (const s of entries) panel.append(el('p', 'wf-gold', instruction(s.node, s.goal, s.to, t)));
  } else panel.append(el('p', 'wf-sub', t(['아직 표지가 없어요.', 'No sign yet.'])));
  if (board.goals.length > 1) {
    panel.append(el('span', 'wf-sub', t(['이 화살표를 따를 승객', 'Who should follow the arrow?'])));
    const scopes = el('div', 'wf-buttons');
    for (const goal of ['all', ...board.goals]) {
      const choice = button('scope-' + goal, exitName(goal, t));
      choice.setAttribute('aria-pressed', String(goal === scope));
      scopes.append(choice);
    }
    panel.append(scopes);
  }
  panel.append(el('span', 'wf-sub', t(['붙일 방향을 누르세요.', 'Tap a direction to place a sign.'])));
  for (const edge of board.outgoing[selected]) {
    const label = arrow(selected, edge.to) + ' ' + (edge.to + 1);
    const btn = button('point-' + edge.to, null, 'wf-choice');
    const details = [seconds(edge.duration, t)];
    if (edge.stairs) details.push(t(['계단', 'Stairs']));
    if (edge.closes != null) details.push(t(['입장 마감', 'Enter by']) + ' ' + seconds(edge.closes, t));
    btn.append(el('strong', '', label), el('span', '', details.join(' / ')));
    btn.setAttribute('aria-label', instruction(selected, scope, edge.to, t) + ' / ' + details.join(' / '));
    if (suggested?.to === edge.to) btn.classList.add('wf-suggested');
    panel.append(btn);
  }
  const clear = button('clear', t(['이 갈림길 표지 지우기', 'Clear this fork']));
  clear.disabled = !entries.length;
  panel.append(clear);
  return panel;
}

export function tracePanel(path, cursor, t) {
  const panel = el('div', 'wf-editor');
  const heading = who(path.index) + ' / ' + t(['지나온 길', 'Route trace']);
  panel.append(el('strong', '', heading));
  const travel = cursor ? path.steps[cursor - 1] : null;
  const node = travel ? travel.edge.to : path.rider.start;
  const time = travel ? travel.arrive : path.start;
  panel.append(el('p', 'wf-gold', t(['위치', 'At']) + ' ' + (node + 1) + ' / ' + seconds(time, t)));
  const controls = el('div', 'wf-buttons');
  const prev = button('prev', t(['이전', 'Previous']));
  const next = button('next', t(['다음', 'Next']));
  prev.disabled = cursor === 0;
  next.disabled = cursor === path.steps.length;
  controls.append(prev, next);
  panel.append(controls);
  const list = el('ol', 'wf-history');
  for (const [i, step] of path.steps.entries()) {
    const line = el('li', i + 1 === cursor ? 'wf-ok' : 'wf-sub');
    const { from, to, duration } = step.edge;
    const locations = (from + 1) + ' ' + arrow(from, to) + ' ' + (to + 1);
    line.append(el('span', '', locations), el('span', '', seconds(step.depart, t) + ' +' + seconds(duration, t)
      + ' = ' + seconds(step.arrive, t)));
    list.append(line);
  }
  panel.append(list);
  if (path.reason !== 'arrived') panel.append(button('locate', t(['멈춘 곳 안내하기', 'Edit the blocking fork']), 'wf-primary'));
  return panel;
}

export function finishPanel(game, t, custom) {
  const card = el('div', 'wf-editor');
  card.append(el('h3', '', t(['모두 제 출구에 도착했어요.', 'Everyone found their exit.'])));
  const report = game.report;
  card.append(el('strong', 'wf-ok', t(['마지막 도착', 'Last arrival']) + ' / ' + seconds(report.seconds, t)));
  for (const path of report.paths) {
    card.append(el('p', '', who(path.index) + ' → ' + exitName(path.rider.goal, t)
      + ' / ' + seconds(path.time, t)));
  }
  const alternate = simulate(game.board, game.signs, !game.hold);
  const condition = game.hold ? t(['같은 표지로 정시 출발', 'Same signs without holding'])
    : t(['같은 표지로 30초 지연', 'Same signs with a 30s hold']);
  const result = alternate.done ? seconds(alternate.seconds, t)
    : t(['도착 인원', 'Arrivals']) + ' ' + alternate.reached + '/' + alternate.paths.length;
  card.append(el('p', 'wf-sub', condition + ' / ' + result));
  if (!game.practice) card.append(button('finish', custom ? t(['설계실로 돌아가기', 'Return to studio']) : t(['안내판 확정', 'Confirm signs']), 'wf-primary'));
  return card;
}

export function help(board, t) {
  const info = el('details', 'wf-help');
  info.append(el('summary', '', t(['안내판 설치 규칙', 'Sign placement rules'])));
  for (const pair of [
    board.tip,
    ['승객 아래 숫자는 출발 시각과 도착 기한이에요. 모두 기준 시각부터 지난 초예요. 지연은 A에게만 적용돼요.',
      'Each traveller shows start and deadline in seconds from a common clock. Only A starts later when the bus is held.'],
    ['원은 통로, 네모는 갈림길 또는 출구예요. 색이 있는 갈림길을 눌러 화살표를 붙이세요.',
      'Circles mark passages. Squares mark forks or exits. Tap a fork button to place an arrow.'],
    ['한 방향뿐인 곳에서는 계속 걸어요. 갈림길에 맞는 표지가 없으면 그 자리에서 기다려요.',
      'People follow single corridors automatically. They stop at a fork if no sign applies.'],
    ['공통 표지는 한 장으로 모두를 안내해요. 다른 방향으로 나눌 때는 공통 표지를 지우고 출구별로 붙이세요.',
      'Everyone can follow a shared sign. For different directions clear it first, then place separate exit signs.'],
    ['빨간 선이 있는 통로는 마감 시각까지 들어가야 해요. 점선 계단으로는 유모차가 갈 수 없어요.',
      'Enter a red-bar gate by its closing time. Strollers cannot use dotted stairways.'],
    ['표지를 바꿀 때마다 모두 처음부터 다시 걸어요. 발자취에서 한 구간씩 확인하세요.',
      'Every edit sends all riders from their starts again. Inspect each leg in Trace.']
  ]) info.append(el('p', '', t(pair)));
  return info;
}
