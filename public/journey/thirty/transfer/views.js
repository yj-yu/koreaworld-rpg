import { diagram, lines } from './diagram.js';
import { active, boardChoices, clock, fastest, initial } from './routing.js';

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

export function button(key, label, style) {
  const btn = el('button', style, label);
  btn.type = 'button';
  btn.dataset.action = key;
  return btn;
}

export const priorities = {
  early: ['빠른 도착', 'Early arrival'],
  walk: ['도보 최소', 'Less walking'],
  buffer: ['환승 여유', 'More slack']
};

const reasons = {
  missed: ['이미 출발했어요.', 'Already departed.'],
  full: ['다른 승객이 마지막 자리를 썼어요.', 'The other traveller took the last seat.'],
  stairs: ['계단이 있는 경로예요.', 'This route uses stairs.'],
  distance: ['실외 도보 한도를 넘어요.', 'Beyond the outdoor walking limit.'],
  rides: ['탑승 횟수를 넘어요.', 'Over the ride limit.'],
  task: ['경유지에 먼저 들러야 해요.', 'Visit the required stop first.'],
  late: ['도착 기한을 넘어요.', 'Past the deadline.'],
  unknown: ['현재 정류장에서 탈 수 없어요.', 'Not a departure from this stop.']
};

export function explain(code, t) {
  return t(reasons[code] || reasons.unknown);
}

export function seconds(n, t) {
  return n + t(['초', 's']);
}

function label(index) {
  return index === 0 ? 'A' : 'B';
}

export function lineName(edge, t) {
  return edge.metres ? t(lines.W.name) : edge.line;
}

export function routeName(board, edge, t) {
  return t(board.stops[edge.from].name) + ' → ' + t(board.stops[edge.to].name);
}

function colored(edge, text) {
  const node = el('span', 'tt-line', text);
  node.style.setProperty('--line', lines[edge.line[0]].color);
  return node;
}

export function overview(state, t) {
  const { board, plans, traveler } = state;
  const summary = el('div', 'tt-goals');
  board.riders.forEach((profile, i) => {
    const plan = plans[i];
    const row = el('div', traveler === i ? 'tt-current' : 'tt-other');
    const heading = el('div', 'tt-row');
    const name = plans.length === 2 ? label(i) + ' / ' : '';
    const destination = plan.stop === profile.goal ? ' ✓' : ' → ' + t(board.stops[profile.goal].name);
    heading.append(el('strong', '', name + t(board.stops[plan.stop].name) + destination));
    heading.append(el('span', 'tt-clock', clock(board, plan.time) + ' / ' + clock(board, profile.deadline)));
    const conditions = [
      t(['도보', 'Walk']) + ' ' + plan.walk + '/' + profile.metres + ' m',
      t(['탑승', 'Rides']) + ' ' + plan.rides + '/' + profile.rides
    ];
    if (profile.stepFree) conditions.push(t(['계단 제외', 'Step-free']));
    if (profile.via != null) {
      conditions.push(t(['경유', 'Via']) + ' ' + t(board.stops[profile.via].name)
        + (plan.task ? ' ✓' : ' +' + seconds(profile.task, t)));
    }
    row.append(heading, el('p', 'tt-sub', conditions.join(' / ')));
    summary.append(row);
  });
  return summary;
}

export function mapPanel(state, highlight, t) {
  const { board } = state;
  const side = el('div', 'tt-map');
  const legend = el('div', 'tt-legend');
  const modes = new Set(board.links.map(edge => edge.line[0]));
  for (const code of modes) {
    const line = lines[code];
    legend.append(colored({ line: code }, (code === 'W' ? '⋯ ' : code + ' ') + t(line.name)));
  }
  side.append(diagram(state, highlight, t), legend);
  const note = el('details', 'tt-info');
  note.append(el('summary', '', t(['지도와 시계 읽기', 'Reading the map and clock'])));
  for (const pair of [
    board.tip,
    ['원은 현재 위치, 마름모는 도착지나 경유지예요. 화살표 방향으로만 이동해요.',
      'The ring marks your position. Diamonds mark the goal or a required stop. Follow the arrows.'],
    ['시계는 현재 시각과 도착 기한을 보여 줘요. 이동을 선택할 때만 시간이 흘러요.',
      'The clock shows current time and deadline. Only choosing a leg moves time forward.'],
    ['지금 시각에 승강장 이동 시간을 더하세요. 그때부터 출발까지 남은 시간이 환승 여유예요.',
      'Add platform access to the current time. The gap from then until departure is transfer slack.'],
    ['점선은 실외 도보예요. 승강장 이동은 거리 한도에 포함되지 않아요.',
      'Dotted lines are outdoor walks. Platform access does not use your walking allowance.'],
    ['흰 선은 이미 간 길, 밝은 민트색 테두리는 미리 보는 길이에요.',
      'White lines trace completed legs. A mint border highlights a preview.']
  ]) note.append(el('p', '', t(pair)));
  side.append(note);
  return side;
}

function attributes(edge, t) {
  const tags = [];
  if (edge.stairs) tags.push(t(['계단', 'Stairs']));
  if (edge.seat) tags.push(t(['한 자리', 'One seat']));
  if (edge.metres) tags.push(edge.metres + ' m');
  else tags.push(t(['승강장까지', 'To platform']) + ' ' + seconds(edge.access, t));
  return tags.join(' / ');
}

function option(state, choice, suggested, t) {
  const { errors, leg } = choice;
  const { edge } = leg;
  const btn = button('go-' + leg.key, null, 'tt-option');
  if (errors.length) btn.classList.add('tt-blocked');
  if (suggested === leg.key) btn.classList.add('tt-selected');
  const when = clock(state.board, leg.depart) + ' → ' + clock(state.board, leg.arrive);
  let note;
  if (errors.length) {
    note = explain(errors[0], t);
    if (errors[0] === 'missed') note += ' −' + seconds(-leg.slack, t);
  } else if (edge.metres) note = t(['걷기', 'Walk']) + ' ' + seconds(edge.duration, t);
  else note = t(['여유', 'Slack']) + ' ' + seconds(leg.slack, t);
  if (leg.delay && !errors.length) note += ' / +' + seconds(leg.delay, t);
  btn.append(el('span', 'tt-clock', when), el('span', 'tt-tag', note));
  btn.setAttribute('aria-label', [lineName(edge, t), routeName(state.board, edge, t), attributes(edge, t), when, note].join(', '));
  return btn;
}

export function departures(state, suggested, t) {
  const box = el('div', 'tt-departures');
  const choices = boardChoices(state);
  for (const edge of state.board.outgoing[active(state).stop]) {
    const group = el('section', 'tt-stop');
    const heading = el('div', 'tt-row');
    heading.append(colored(edge, lineName(edge, t) + ' → ' + t(state.board.stops[edge.to].name)),
      el('span', 'tt-sub', attributes(edge, t)));
    group.append(heading);
    for (const choice of choices.filter(c => c.leg.edge === edge)) group.append(option(state, choice, suggested, t));
    box.append(group);
  }
  return box;
}

export function timetable(state, t) {
  const wrap = el('div', 'tt-timetable');
  wrap.append(el('p', 'tt-sub', t(['모든 시각은 출발 기준이에요. 도보는 언제든 시작해요.',
    'Times shown are departures. Walks can start at any time.'])));
  const { board } = state;
  for (const [i, edges] of board.outgoing.entries()) {
    if (!edges.length) continue;
    const entry = el('details', 'tt-info');
    entry.open = active(state)?.stop === i;
    entry.append(el('summary', '', t(board.stops[i].name) + ' / ' + edges.length));
    for (const edge of edges) {
      const line = el('div', 'tt-schedule');
      line.append(colored(edge, lineName(edge, t) + ' → ' + t(board.stops[edge.to].name)));
      line.append(el('span', 'tt-sub', attributes(edge, t) + ' / ' + t(['이동', 'Travel']) + ' ' + seconds(edge.duration, t)));
      if (!edge.metres) line.append(el('span', 'tt-clock', edge.departures.map(s => clock(board, s)).join(' / ')));
      entry.append(line);
    }
    wrap.append(entry);
  }
  return wrap;
}

function itinerary(state, t) {
  const list = el('ol', 'tt-list');
  state.plans.forEach((plan, i) => {
    for (const leg of plan.legs) {
      const { edge } = leg;
      const row = el('li', '');
      const prefix = state.plans.length === 2 ? label(i) + ' / ' : '';
      row.append(colored(edge, prefix + lineName(edge, t) + ' / ' + routeName(state.board, edge, t)));
      let timing = clock(state.board, leg.depart) + ' → ' + clock(state.board, leg.arrive);
      if (leg.delay) timing += ' +' + seconds(leg.delay, t);
      row.append(el('span', 'tt-clock', timing));
      list.append(row);
    }
  });
  return list;
}

export function history(state, t) {
  const box = el('details', 'tt-info');
  box.append(el('summary', '', t(['이동 기록', 'Trip log'])));
  if (state.plans.some(p => p.legs.length)) box.append(itinerary(state, t));
  else box.append(el('p', 'tt-sub', t(['아직 출발하지 않았어요.', 'No legs planned yet.'])));
  return box;
}

export function comparison(game, index, t) {
  const panel = el('div', 'tt-comparison');
  const answers = game.alternatives();
  const result = answers[index];
  if (!result) {
    panel.append(el('p', 'tt-warn', t(['여기서는 기한에 맞출 수 없어요. 한 수 되돌려 보세요.',
      'No on-time journey remains. Undo one step.'])));
    return panel;
  }
  const sort = el('div', 'tt-buttons');
  for (const [key, name] of Object.entries(priorities)) {
    const choice = button('sort-' + key, t(name));
    choice.setAttribute('aria-pressed', String(key === game.priority));
    sort.append(choice);
  }
  const pager = el('div', 'tt-row');
  const back = button('prev', t(['이전', 'Prev']));
  const next = button('next', t(['다음', 'Next']));
  back.disabled = index === 0;
  next.disabled = index + 1 === answers.length;
  pager.append(back, el('strong', '', (index + 1) + ' / ' + answers.length), next);
  const headline = el('div', 'tt-summary');
  headline.append(el('strong', '', t(['도착', 'Arrival']) + ' ' + clock(result.state.board, result.end)));
  const stats = [t(['도보', 'Walk']) + ' ' + result.walk + ' m', t(['탑승', 'Rides']) + ' ' + result.rides];
  if (result.margin != null) stats.push(t(['최소 여유', 'Min slack']) + ' ' + seconds(result.margin, t));
  headline.append(el('p', 'tt-sub', stats.join(' / ')));
  panel.append(sort, pager, headline, button('take', t(['이 경로의 다음 구간 선택', 'Take the next leg of this route']), 'tt-primary'),
    itinerary(result.state, t));
  return panel;
}

export function report(game, t) {
  const { state } = game;
  const panel = el('div', 'tt-report');
  const { board } = state;
  const other = fastest(initial(board, !state.hold));
  const optimal = fastest(initial(board, state.hold));
  panel.append(el('h3', '', t(['모두 제시간에 도착했어요.', 'Everyone arrived on time.'])));
  const summary = el('div', 'tt-summary');
  summary.append(el('strong', '', clock(board, game.result.seconds)));
  const delta = game.result.seconds - optimal.end;
  summary.append(el('p', '', delta ? t(['최단 경로보다 더 걸린 시간', 'Extra time over fastest']) + ' ' + seconds(delta, t)
    : t(['가장 빠른 도착 시각이에요.', 'Earliest possible arrival.'])));
  panel.append(summary);
  if (other) {
    const label = state.hold ? t(['바로 출발했을 때 최단 도착', 'Earliest without holding'])
      : t(['30초 기다렸을 때 최단 도착', 'Earliest with a 30s hold']);
    panel.append(el('p', 'tt-sub', label + ' / ' + clock(board, other.end)));
  }
  if (!game.practice) panel.append(button('finish', t(['경로 확정', 'Confirm journey']), 'tt-primary'));
  panel.append(itinerary(state, t));
  return panel;
}
