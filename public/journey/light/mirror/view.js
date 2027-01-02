import { center, gridArt } from './grid-art.js';
import { periscopeArt } from './scope-art.js';
import { coordinate } from './boards.js';

export function node(tag, cls, message) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (message != null) el.textContent = message;
  return el;
}

export function button(key, label, cls) {
  const btn = node('button', cls, label);
  btn.type = 'button';
  btn.dataset.action = key;
  return btn;
}

export const instruments = [
  ['윗거울 각도', 'Upper tilt'], ['아래 거울 각도', 'Lower tilt'],
  ['받침 좌우', 'Mount across'], ['받침 높이', 'Mount height']
];

const types = {
  socket: ['거울 자리', 'Socket'], mirror: ['거울', 'Mirror'], split: ['반투명 거울', 'Splitter'],
  cyan: ['청록 반사경', 'Cyan reflector'], amber: ['주황 반사경', 'Amber reflector']
};

const slopes = [['빈칸', 'Empty'], ['빗금', 'Slash'], ['역빗금', 'Backslash']];
const symbol = ['+', '╱', '╲'];

export function formatPower(amount) {
  return String(Number(amount.toFixed(3)));
}

function coordinates(id) {
  const { x, y } = coordinate(id);
  return '(' + (x + 1) + ', ' + (y + 1) + ')';
}

export function deviceText(board, values, i, t) {
  const item = board.controls[i];
  return [item.label, t(types[item.type]), coordinates(item.id), t(slopes[values[i]])].join(' / ');
}

export function guideText(game, action, t) {
  const { board, values } = game;
  if (board.mode === 2) {
    const i = Math.floor(action / 2);
    const change = action % 2 ? 1 : -1;
    return t(instruments[i]) + ' ' + formatDial(i, values[i]) + ' → ' + formatDial(i, values[i] + change);
  }
  const next = board.mode ? 3 - values[action] : (values[action] + 1) % 3;
  return board.controls[action].label + ' → ' + t(slopes[next]) + ' ' + symbol[next];
}

export function opticalMap(game, selected, hint, t) {
  const { board, result, values } = game;
  const plane = node('div', 'lm-plane');
  const names = board.controls.map((_, i) => deviceText(board, values, i, t));
  const label = t(['거울과 빛의 경로', 'Mirrors and beam paths']) + '. ' + names.join(', ');
  plane.append(gridArt(board, values, result, label, selected, hint));
  board.controls.forEach((item, i) => {
    const p = center(item.id);
    const btn = button('op-' + i, '', 'lm-spot');
    btn.style.left = p.x / 630 * 100 + '%';
    btn.style.top = p.y / 490 * 100 + '%';
    btn.setAttribute('aria-label', names[i]);
    btn.title = names[i];
    btn.disabled = result.complete;
    plane.append(btn);
  });
  return plane;
}

function seals(board, result, values, t) {
  const status = node('div', 'lm-card');
  const header = node('div', 'lm-header');
  header.append(node('strong', '', t(['소인 순서', 'Postmarks'])),
    node('span', 'lm-muted', t(['거울', 'Mirrors']) + ' ' + values.filter(Boolean).length + '/' + board.limit));
  const row = node('div', 'lm-stamps');
  board.stamps.forEach((id, i) => {
    const name = i + 1;
    const met = result.visits[i] === name;
    const mark = node('span', met ? 'lm-sealed' : '', name);
    mark.title = coordinates(id);
    mark.setAttribute('aria-label', name + ' ' + coordinates(id) + (met ? ' ✓' : ''));
    row.append(mark);
  });
  row.append(node('span', result.checks[0] ? 'lm-sealed' : '', '★'));
  status.append(header, row);
  const list = result.visits.length ? result.visits.join(' → ') : t(['아직 소인이 없어요.', 'No stamps yet.']);
  status.append(node('div', result.wrong ? 'lm-alert' : 'lm-muted', t(['지나온 순서', 'Visited']) + ' / ' + list));
  if (result.wrong) status.append(node('div', 'lm-alert', t(['번호를 하나씩 순서대로 지나세요.', 'Visit each number once, in order.'])));
  return status;
}

function powers(board, result, t) {
  const panel = node('div', 'lm-card');
  panel.append(node('strong', '', t(['수신량 / 목표량', 'Received / required'])));
  const table = node('table', 'lm-table');
  const headings = node('tr');
  headings.append(node('th','',t(['별', 'Star'])),node('th','lm-cyan',t(['청록', 'Cyan'])),node('th','lm-amber',t(['주황', 'Amber'])));
  table.append(headings);
  const row = (name, numbers, required) => {
    const line = node('tr');
    line.append(node('th','',name));
    numbers.forEach((n, i) => {
      const matches = required[i] === n;
      line.append(node('td', matches ? 'lm-met' : '', formatPower(n) + ' / ' + required[i] + (matches ? ' ✓' : '')));
    });
    table.append(line);
  };
  board.goals.forEach((goal, index) => row(String(index + 1), result.received[index], goal.required));
  row(t(['손실', 'Loss']), result.lost.map((n, i) => n + result.residual[i]), [0,0]);
  panel.append(table);
  if (result.residual.some(Boolean)) panel.append(node('div', 'lm-muted',
    t(['아주 약한 되돌이 빛은 손실에 포함해요.', 'Loss includes faint recirculating light.'])));
  return panel;
}

export function opticalPanel(game, selected, hint, t) {
  const { board, values, result } = game;
  const pane = node('div', 'lm-side');
  pane.append(board.mode ? powers(board, result, t) : seals(board, result, values, t));
  const box = node('div', 'lm-card');
  box.append(node('strong', '', t(['광학 장치', 'Optics'])));
  const controlRow = node('div', 'lm-keys');
  board.controls.forEach((item, i) => {
    const btn = button('key-' + i, item.label + ' ' + symbol[values[i]], 'lm-device lm-' + item.type);
    btn.setAttribute('aria-label', deviceText(board, values, i, t));
    if (selected === i) btn.classList.add('lm-chosen');
    if (hint === i) btn.classList.add('lm-hint');
    btn.disabled = result.complete;
    controlRow.append(btn);
  });
  box.append(controlRow);
  if (selected != null) box.append(node('div', 'lm-muted', deviceText(board, values, selected, t)));
  pane.append(box);
  return pane;
}

export function rayHistory(board, result, t) {
  const log = node('details', 'lm-notes');
  log.append(node('summary', '', t(['광선의 발자취', 'Ray history'])));
  const events = {
    edge: ['밖으로 나감', 'Escaped'], loop: ['되돌이', 'Loop'], goal: ['수신', 'Received'],
    split: ['반으로 나눔', 'Split in half'], pass: ['직진', 'Passed'], turn: ['반사', 'Reflected'],
    stamp: ['소인', 'Stamp'], wall: ['벽에서 멈춤', 'Wall'], source: ['광원에서 멈춤', 'Source'],
    residual: ['추적 한도', 'Tracking limit']
  };
  board.emitters.forEach(item => {
    const color = item.color ? t(['주황', 'Amber']) : t(['청록', 'Cyan']);
    const label = color + ' ' + coordinates(item.id) + ' ' + ['→','↓','←','↑'][item.dir];
    log.append(node('strong', item.color ? 'lm-amber' : 'lm-cyan', label));
    const list = node('ol', 'lm-events');
    for (const event of result.events.filter(e => e.color === item.color)) {
      const marker = event.kind === 'goal' ? event.index + 1 : event.kind === 'stamp' ? event.number
        : board.controls[event.index]?.label || '';
      const summary = t(events[event.kind]) + ' ' + marker + ' ' + coordinates(event.at);
      const row = node('li', '');
      row.append(node('span', '', summary), node('strong', '', formatPower(event.power)));
      list.append(row);
    }
    log.append(list);
  });
  return log;
}

function formatDial(i, value) {
  if (i < 2) return value + '°';
  const display = i === 3 ? -value : value;
  return (display > 0 ? '+' : '') + display;
}

export function scopeDiagram(game, hint, t) {
  const { values, board, result } = game;
  const plane = node('div','lm-plane');
  const label = t(['잠망경 단면', 'Periscope section']) + ' / A ' + values[0] + '° / B ' + values[1] + '°';
  plane.append(periscopeArt(board, values, result, label, hint == null ? -1 : Math.floor(hint / 2)));
  return plane;
}

export function scopeStatus(board, result, t) {
  const metrics = node('div', 'lm-card');
  const center = result.rays[1];
  const parts = [
    t(['입사 방향', 'Input']) + ' ' + board.incidence + '°',
    t(['통과', 'Aligned']) + ' ' + result.passed + '/3'
  ];
  if (center.angle != null) {
    parts.push(t(['출사 방향', 'Output']) + ' ' + Math.round(center.angle) + '°');
    parts.push(t(['중심 오차', 'Centre offset']) + ' ' + Math.round(center.error * 10) / 10);
  }
  metrics.append(node('div', 'lm-muted', parts.join(' / ')));
  if (result.bad) {
    const reasons = {
      upper: ['빛이 윗거울에 닿지 않아요.', 'The beam misses the upper mirror.'],
      gap: ['빛이 격벽에 막혔어요.', 'A baffle clips the beam.'],
      miss: ['빛이 아래 거울을 빗나갔어요.', 'The beam misses the lower mirror.'],
      angle: ['출사 방향을 0도로 맞추세요.', 'Set the output angle to 0°.'],
      height: ['빛줄기 전체를 접안 구멍에 맞추세요.', 'Fit the entire beam into the eyepiece.']
    };
    const number = result.bad.reason === 'gap' ? ' #' + (result.bad.index + 1) : '';
    metrics.append(node('strong', 'lm-amber', t(reasons[result.bad.reason]) + number));
  }
  return metrics;
}

export function scopePanel(game, hint, t) {
  const { board, values } = game;
  const panel = node('div','lm-side');
  board.ranges.forEach(([min,max], i) => {
    if (min === max) return;
    const row = node('div','lm-card');
    const title = t(instruments[i]);
    const head = node('div','lm-header');
    head.append(node('strong','', (i < 2 ? ['A','B'][i] + ' / ' : '') + title),
      node('span','lm-cyan',formatDial(i,values[i])));
    const bar = node('div','lm-dial');
    const labels = [['−','+'],['←','→'],['↑','↓']];
    const signs = labels[Math.max(0,i-1)];
    function control(delta, label) {
      const action = 2 * i + delta;
      const btn = button('op-' + action,label);
      btn.disabled = game.result.complete || values[i] === (delta ? max : min);
      btn.setAttribute('aria-label', title + ' ' + label);
      if (hint === action) btn.classList.add('lm-hint');
      return btn;
    }
    const scale = node('div','lm-scale');
    const pointer = node('div','lm-pointer');
    pointer.style.left = (values[i] - min) / (max - min) * 100 + '%';
    scale.append(pointer);
    bar.append(control(0, signs[0]), scale, control(1, signs[1]));
    row.append(head,bar);
    panel.append(row);
  });
  return panel;
}
