import {element} from '../../directory-controls.js';
import {clock, finished, location, waitTime, walk} from './streets.js';
import {seals, stringLights} from './paper.js';

function minutes(t, n) {
  return n + ' ' + t('분', 'min');
}

function nextStop(t, map, current, names) {
  const stop = map.stops[current.stamped];
  if (!stop) return [t('도착문', 'Finish gate'), location(map, map.gate)].join(' ');
  return [current.stamped + 1, names[stop.lantern], location(map, stop.tile)].join(' ');
}

function landmark(view, map, current, tile, known) {
  const {t, names} = view;
  const symbol = known ? '✓' : '';
  const n = map.stops.findIndex(s => s.tile === tile);
  if (n !== -1) {
    const stop = map.stops[n];
    const text = (n + 1) + ' ' + names[stop.lantern];
    if (n < current.stamped) return ['✓' + (n + 1), text + ' ' + t('점등 완료', 'Already lit'), 'lp-trace'];
    return [(n + 1) + seals[stop.lantern], text, '', n === current.stamped ? 'lp-stop' : ''];
  }
  if (tile === map.gate) {
    return ['⚑', t('도착문', 'Finish gate'), '', current.stamped === map.stops.length ? 'lp-stop' : ''];
  }
  if (map.walls.includes(tile)) return ['×', t('막힌 골목', 'Closed lane'), '', 'lp-wall'];
  if (map.signals.includes(tile)) {
    const delay = waitTime(map, current.time);
    const status = delay ? t('신호 대기', 'Wait') + ' ' + minutes(t, delay) : t('파란불', 'Green light');
    return ['+' + delay, status, delay ? 'lp-signal' : 'lp-trace'];
  }
  if (map.wet.includes(tile)) return ['≈', t('젖은 골목', 'Wet lane')];
  if (tile === map.start) return ['◎', t('출발문', 'Start gate')];
  if (known) return [symbol, t('지나온 길', 'Visited'), 'lp-trace'];
  return [' ', t('골목길', 'Street')];
}

function stampLine(view, map, current) {
  const {root, names, t} = view;
  const stamps = map.stops.map(({tile, lantern}, i) => {
    const done = i < current.stamped ? '✓' : '';
    return done + (i + 1) + seals[lantern] + ' ' + location(map, tile);
  });
  const gate = '⚑ ' + location(map, map.gate);
  const list = element('p', root, [...stamps, gate].join(' → '));
  list.setAttribute('aria-label', [...map.stops.map(({tile, lantern}) =>
    names[lantern] + ' ' + location(map, tile)), t('도착문', 'Finish gate') + ' ' + location(map, map.gate)].join(', '));
}

function board(view, map, current, past) {
  const {root, t, press} = view;
  const grid = element('div', root, null, 'lp-road');
  grid.style.setProperty('--across', map.size);
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', t('등불 행렬 길찾기', 'Parade route'));
  const known = new Set(past.map(s => s.tile));
  for (let tile = 0; tile < map.size * map.size; tile++) {
    const move = walk(map, current, tile);
    const here = tile === current.tile;
    const [mark, info, tint, background] = landmark(view, map, current, tile, known.has(tile));
    const button = press(grid, '', {type:'step', tile}, 'block-' + tile);
    const where = location(map, tile);
    const label = [where, info];
    if (here) label.push(t('현재 위치', 'Current position'));
    if (move) label.push(minutes(t, move.time - current.time));
    button.setAttribute('aria-label', label.join(' / '));
    button.className = here ? 'lp-here' : background || '';
    button.disabled = !move;
    if (here) button.setAttribute('aria-current','location');
    element('span', button, where);
    element('span', button, here ? '◆' : mark, here ? '' : tint);
  }
}

function legend(view, map) {
  const {root, t} = view;
  const list = [
    t('◆ 현재 위치', '◆ Here'),
    t('× 통제', '× Closed'),
    t('≈ 2분', '≈ 2 min'),
    t('그 외 1분', 'Otherwise 1 min'),
  ];
  element('p', root, list.join(' / '));
  if (map.signals.length) {
    element('p', root, t('신호는 3분마다 바뀝니다. +숫자는 지금 그 칸으로 갈 때 추가되는 대기 시간입니다.',
      'Signals cycle every 3 min. A plus shows the extra wait if you move there now.'));
  }
}

function trace(view, show, run) {
  const {root, t} = view;
  const {map, startMinute} = show;
  const details = element('details', root);
  element('summary', details, t('걸음 기록 보기', 'Review steps') + ' / ' + run.past.length);
  const list = element('ol', details, null, 'lp-log');
  for (const [i, state] of [...run.past, run.current].entries()) {
    const prev = run.past[i - 1];
    const gained = prev && state.stamped > prev.stamped;
    const text = [clock(startMinute, state.time), location(map, state.tile)];
    if (gained) text.push('✓' + state.stamped);
    if (prev && state.time > prev.time + 1) text.push('+' + (state.time - prev.time - 1));
    element('li', list, text.join(' '));
  }
}

export function walkPage(view, show, run) {
  const {root, t, names} = view;
  const {map, startMinute} = show;
  const {current, past} = run;
  const stamp = current.stamped;
  const now = clock(startMinute, current.time);
  const deadline = clock(startMinute, map.deadline);
  if (!finished(map, current)) {
    element('p', root, t('옆 칸을 눌러 번호 순서대로 불을 켠 뒤 깃발로 가세요. 가상의 연습 지도입니다.',
      'Step to a neighbour. Light the numbered stops in order, then reach the flag. This is a practice map.'));
    stampLine(view, map, current);
    const target = nextStop(t, map, current, names);
    const status = [t('다음', 'Next') + ' ' + target, now + ' / ' + deadline];
    element('p', root, status.join(' / '), 'lp-status').setAttribute('role', 'status');
    board(view, map, current, past);
    legend(view, map);
    const prev = past.at(-1);
    if (prev) {
      const n = map.stops.findIndex(stop => stop.tile === current.tile);
      const early = current.tile === map.gate || n >= stamp;
      const note = prev.stamped !== stamp ? t('불을 켰어요.', 'Lantern lit.') :
        early ? t('아직 이곳 차례가 아니에요. 번호를 확인하세요.',
          'Too early for this stop. Check the order.') : t('한 구간 이동', 'One block travelled');
      element('p', root, note + ' / ' + minutes(t, current.time - prev.time));
    }
    if (current.time > map.deadline) {
      element('p', root, t('시각을 넘겨도 완주할 수 있어요. 한 걸음씩 되돌릴 수도 있어요.',
        'You can finish late or retrace your steps.'), 'lp-error');
    }
  } else {
    stringLights(root, show.train.order, show.train.order.map(id => names[id]).join(', '));
    element('p', root, t('마지막 등까지 골목을 돌아 도착했습니다.',
      'The last lantern has reached the gate.'), 'lp-ok');
    const arrival = t('도착 시각', 'Arrival') + ' ' + now;
    const goal = t('약속 시각', 'Due') + ' ' + deadline;
    element('p', root, arrival + ' / ' + goal);
    const record = t('걸린 시간', 'Elapsed') + ' ' + minutes(t, current.time);
    const fastest = t('최단 시간', 'Best possible') + ' ' + minutes(t, map.target);
    element('p', root, record + ' / ' + fastest);
    stampLine(view, map, current);
  }
  if (past.length) trace(view, show, run);
}

export function walkGuide(t, move, map, current, names) {
  const step = walk(map, current, move.tile);
  return [nextStop(t, map, current, names), t('한 걸음', 'One step'),
    location(map, move.tile), minutes(t, step.time - current.time)].join(' / ');
}
