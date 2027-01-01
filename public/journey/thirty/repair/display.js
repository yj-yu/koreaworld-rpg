import { diagram } from '../transfer/diagram.js';
import { button, el, lineName, routeName, seconds } from '../transfer/views.js';
import { clock } from '../transfer/routing.js';
import { boarding, schedule, turnaround } from './fleet.js';

export function vehicleName(day, bus, t) {
  return '#' + (bus + 1) + ' ' + (day.fleet[bus].low ? t(['저상차', 'Low-floor']) : t(['일반차', 'Standard']));
}

export function slotName(day, key, t) {
  const [index, slot, bus] = key.split('.').map(Number);
  const route = day.routes[index];
  return [vehicleName(day, bus, t), route.code, routeName(day.base, route, t),
    clock(day.base, route.slots[slot])].join(' / ');
}

export function passengerName(index) {
  return String.fromCharCode(65 + index);
}

export function obstruction(day, error, t) {
  if (error.conflict) {
    const { run, earliest, margin } = error.conflict;
    return [run.route.code, t(['차량 준비', 'Vehicle ready']) + ' ' + clock(day.base, earliest),
      t(['부족한 시간', 'Short by']) + ' ' + seconds(-margin, t)].join(' / ');
  }
  if (error.error === 'duplicate') return t(['이미 배차한 출발편이에요.', 'This departure is already covered.']);
  if (error.error === 'limit') return t(['운행 한도에 도달했어요. 한 편을 되돌려 보세요.',
    'Run limit reached. Undo a departure to try another.']);
  return t(['다른 출발편을 선택하세요.', 'Choose another departure.']);
}

function breakdown(day, active, passenger, t) {
  const name = passengerName(passenger);
  const profile = day.riders[passenger];
  const from = t(day.base.stops[profile.start].name);
  const to = t(day.base.stops[profile.goal].name);
  const card = el('article', 'sr-passenger');
  card.append(el('h4', '', name + ' / ' + from + ' → ' + to));
  const start = profile.offset + (day.hold && profile.delay ? 30 : 0);
  const restrictions = [
    t(['출발', 'Start']) + ' ' + clock(day.base, start),
    t(['기한', 'Due']) + ' ' + clock(day.base, profile.deadline),
    t(['도보', 'Walk']) + ' ' + profile.metres + ' m',
    t(['탑승', 'Rides']) + ' ' + profile.rides
  ];
  if (profile.stepFree) restrictions.push(t(['계단 제외', 'No stairs']));
  if (profile.via != null) restrictions.push(t(['경유', 'Via']) + ' ' + t(day.base.stops[profile.via].name)
    + ' +' + seconds(profile.task, t));
  card.append(el('p', 'sr-dim', restrictions.join(' / ')));
  const route = active.chosen[passenger];
  if (route) {
    const list = el('ol', 'sr-log');
    for (const leg of route.legs) {
      const line = el('li', leg.edge.run ? 'sr-run' : '');
      line.append(el('span', '', lineName(leg.edge, t) + ' / ' + routeName(day.base, leg.edge, t)),
        el('span', 'sr-time', clock(day.base, leg.depart) + ' → ' + clock(day.base, leg.arrive)));
      list.append(line);
    }
    card.append(list);
  } else {
    const explanation = {
      steps: ['이 노선에는 저상차가 필요해요.', 'This route needs a low-floor bus.'],
      seat: ['같은 편의 마지막 자리를 두 사람이 원해요. 다른 출발편을 마련하세요.',
        'Two people need the same last seat. Provide a different departure.'],
      gap: ['기한에 맞는 연결이 없어요. 아래 후보의 출발 시각을 확인하세요.',
        'No on-time connection yet. Check the departure windows below.']
    };
    card.append(el('p', 'sr-warn', t(explanation[active.reasons[passenger]])));
    const options = new Set();
    for (const path of day.paths[passenger]) {
      const needed = path.legs.filter(leg => leg.edge.run)
        .map(leg => leg.edge.line + ' ' + clock(day.base, leg.depart)).join(' + ');
      if (needed) options.add(needed);
    }
    const details = el('details', 'sr-details');
    details.append(el('summary', '', t(['시간이 맞는 임시편 조합', 'Possible shuttle connections'])));
    for (const candidate of options) details.append(el('p', 'sr-time', candidate));
    details.append(el('p', 'sr-dim', t(['차량 배치와 다른 승객의 자리는 따로 확인하세요.',
      'Vehicle availability and other riders may rule out an option.'])));
    card.append(details);
  }
  return card;
}

export function assessment(day, active, focus, t) {
  const wrap = el('div', 'sr-assessment');
  const tabs = el('div', 'sr-buttons');
  active.chosen.forEach((path, index) => {
    const label = passengerName(index) + (path ? ' ✓' : ' ×');
    const item = button('person-' + index, label, path ? 'sr-ready' : 'sr-warn');
    item.setAttribute('aria-pressed', String(index === focus));
    item.setAttribute('aria-label', passengerName(index) + ' / '
      + (path ? t(['연결 성공', 'Connected']) : t(['미연결', 'Stranded'])));
    tabs.append(item);
  });
  wrap.append(tabs, breakdown(day, active, focus, t));
  return wrap;
}

export function map(day, runs, focus, selected, t) {
  const profile = day.riders[focus];
  const codes = new Set(runs.map(run => run.route.code));
  if (selected) codes.add(selected.code);
  const unique = day.routes.filter(route => codes.has(route.code));
  const extras = unique.map(route => ({
    ...route, line: route.code, index: day.base.links.length + route.index
  }));
  const replace = new Set(extras.map(route => route.from + '.' + route.to));
  const regular = day.base.links.filter(edge => !day.cancellations.includes(edge.index) ||
    !replace.has(edge.from + '.' + edge.to));
  const board = { ...day.base, links: [...regular, ...extras], riders: [profile] };
  const state = { board, traveler: 0, plans: [{ stop: profile.start, legs: [] }] };
  const path = selected ? [day.base.links.length + selected.index] : [];
  const wrap = el('div', 'sr-map');
  wrap.append(diagram(state, path, t, day.cancellations));
  const legend = el('div', 'sr-legend');
  legend.append(el('span', 'sr-warn', t(['× 운행 중단', '× Cancelled'])),
    el('span', 'sr-ready', t(['선택 노선', 'Selected line'])),
    el('span', 'sr-run', t(['배차 완료', 'Assigned'])));
  wrap.append(legend);
  return wrap;
}

export function guide(day, t) {
  const info = el('details', 'sr-details');
  info.append(el('summary', '', t(['운행 규칙과 중단 구간', 'Dispatch rules and closures'])));
  for (const item of [
    day.tip,
    ['정규 노선은 남은 구간만 운행해요. 임시편은 별도의 우회로를 사용해요.',
      'Unaffected services still run. Shuttles use a separate detour.'],
    ['각 임시편에는 예약되지 않은 마지막 자리 하나가 남았어요. 같은 시간의 같은 편에 두 대를 넣을 수 없어요.',
      'Each shuttle has one unbooked seat left. Only one vehicle can take a given departure.'],
    ['승객은 승강장까지 이동해야 해요. 차량은 운행이 끝나면 정리 시간이 필요해요.',
      'Passengers need time to board. Vehicles need turnaround time after each run.'],
    ['다음 출발지가 다르면 빈 차로 이동할 시간도 더하세요. 어느 순서로 배차해도 돼요.',
      'Add empty travel time if the next departure is elsewhere. You may schedule trips out of order.'],
    ['시험 배차는 저장되지 않아요. 연결되는 사람이 가장 많은 배정부터 찾고, 같은 수라면 마지막 도착 시각이 빠른 쪽을 골라요.',
      'Trials are unsaved. Assignments favour more people connected, then earlier final arrival.']
  ]) info.append(el('p', '', t(item)));
  const times = [
    t(['승강장 이동', 'Boarding']) + ' ' + seconds(boarding, t),
    t(['정리', 'Turnaround']) + ' ' + seconds(turnaround, t),
    t(['회송', 'Empty move']) + ' ' + seconds(day.reposition, t)
  ];
  info.append(el('p', 'sr-ready', times.join(' / ')));
  for (const edge of day.cancelled) {
    info.append(el('p', 'sr-warn', edge.line + ' / ' + routeName(day.base, edge, t)));
  }
  return info;
}

export function timelines(day, runs, t) {
  const group = el('div', 'sr-timelines');
  day.fleet.forEach((depot, index) => {
    const entry = el('div', 'sr-passenger');
    entry.append(el('strong', '', vehicleName(day, index, t) + ' / ' + t(day.base.stops[depot.stop].name)
      + ' ' + clock(day.base, depot.ready)));
    const grid = el('ol', 'sr-log');
    for (const { run, margin, relocation } of schedule(day, runs, index)) {
      const line = el('li', '');
      const description = [run.route.code, routeName(day.base, run.route, t)];
      const cost = [t(['여유', 'Slack']) + ' ' + seconds(margin, t)];
      if (relocation) cost.push(t(['회송', 'Empty move']) + ' ' + seconds(relocation, t));
      line.append(el('span', 'sr-run', description.join(' / ')),
        el('span', 'sr-time', clock(day.base, run.depart) + ' → ' + clock(day.base, run.arrive)),
        el('span', 'sr-dim', cost.join(' / ')));
      grid.append(line);
    }
    if (!grid.childElementCount) grid.append(el('li', 'sr-dim', t(['배차 대기', 'Standing by'])));
    entry.append(grid);
    group.append(entry);
  });
  return group;
}
